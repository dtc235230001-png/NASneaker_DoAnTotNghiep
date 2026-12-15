#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
=============================================================================
MODULE RAG SẢN PHẨM & LỌC CÓ CẤU TRÚC - NASNEAKER (product_rag.py)
=============================================================================
1. Đồng bộ mô tả sản phẩm từ Express Backend (MongoDB Atlas) -> Qdrant collection
   'nasneaker_products' (tách biệt hoàn toàn với 'nasneaker_knowledge_base' FAQ).
2. Phân tích ý định câu hỏi (faq / product_search / hybrid) và trích xuất
   điều kiện lọc có cấu trúc (hãng, khoảng giá, kích cỡ, còn hàng).
3. Quy trình xử lý truy vấn sản phẩm do Backend kiểm soát:
   Nhu cầu khách -> Embedding + Vector Search ('nasneaker_products')
   -> Rerank ('qwen3-reranker-0.6b:5090')
   -> Đối chiếu dữ liệu thật mới nhất từ MongoDB Atlas (qua /api/products)
   -> Lọc cứng theo trạng thái kinh doanh, giá, size và số lượng tồn kho > 0
   -> Trả danh sách đã lọc cho LLM xếp hạng và giải thích.
=============================================================================
"""

import os
import re
import time
import uuid
import json
import logging
import argparse
import threading
from collections import OrderedDict
from typing import Any, Dict, List, Optional, Tuple

import httpx
from openai import OpenAI
from qdrant_client import QdrantClient
from qdrant_client.http import models

logger = logging.getLogger("ProductRAG")

# Thread-safe LRU/TTL cache cho query embedding & HTTP keep-alive client gọi API nội bộ
_EMBED_CACHE_LOCK = threading.Lock()
_EMBED_CACHE: "OrderedDict[Tuple[str, str], Tuple[float, List[float]]]" = OrderedDict()
_EMBED_CACHE_MAX = 512
_EMBED_CACHE_TTL_SEC = 3600.0

_API_HTTP_LOCK = threading.Lock()
_API_HTTP_CLIENT: Optional[httpx.Client] = None


def _get_api_http_client(timeout: float = 3.0) -> httpx.Client:
    global _API_HTTP_CLIENT
    with _API_HTTP_LOCK:
        if _API_HTTP_CLIENT is None:
            _API_HTTP_CLIENT = httpx.Client(
                timeout=timeout,
                limits=httpx.Limits(max_connections=20, max_keepalive_connections=10),
            )
        return _API_HTTP_CLIENT


def get_cached_embedding(
    openai_client: OpenAI,
    embedding_model: str,
    text: str,
) -> List[float]:
    """Lấy embedding có cache bộ nhớ đệm LRU/TTL để giảm độ trễ lặp lại."""
    norm = " ".join((text or "").lower().strip().split())
    cache_key = (embedding_model, norm)
    now = time.monotonic()

    with _EMBED_CACHE_LOCK:
        entry = _EMBED_CACHE.get(cache_key)
        if entry is not None:
            ts, vec = entry
            if now - ts <= _EMBED_CACHE_TTL_SEC:
                _EMBED_CACHE.move_to_end(cache_key)
                return vec
            _EMBED_CACHE.pop(cache_key, None)

    emb_res = openai_client.embeddings.create(model=embedding_model, input=[text])
    vec = emb_res.data[0].embedding

    with _EMBED_CACHE_LOCK:
        _EMBED_CACHE[cache_key] = (time.monotonic(), vec)
        _EMBED_CACHE.move_to_end(cache_key)
        while len(_EMBED_CACHE) > _EMBED_CACHE_MAX:
            _EMBED_CACHE.popitem(last=False)

    return vec

COLLECTION_PRODUCTS = "nasneaker_products"
DEFAULT_API_BASE = os.environ.get("NASNEAKER_API_BASE", "http://127.0.0.1:9400").rstrip("/")

# Bảng quy đổi size chính thức của Backend (apps/api/server.js)
SIZE_CHART = [
    {"size": 36, "foot_length_cm": 22.5},
    {"size": 37, "foot_length_cm": 23.0},
    {"size": 38, "foot_length_cm": 23.8},
    {"size": 39, "foot_length_cm": 24.5},
    {"size": 40, "foot_length_cm": 25.0},
    {"size": 41, "foot_length_cm": 25.8},
    {"size": 42, "foot_length_cm": 26.5},
    {"size": 43, "foot_length_cm": 27.2},
    {"size": 44, "foot_length_cm": 28.0},
]

BRAND_ALIASES = {
    "Nike": ["nike", "air force", "af1", "dunk", "air max", "superstar"],
    "Adidas": ["adidas", "samba", "spezial", "adidad"],
    "Jordan": ["jordan", "jd", "air jordan"],
    "New Balance": ["new balance", "nb", "nb530", "nb550", "530", "550"],
    "Converse": ["converse", "chuck 70", "chuck"],
    "Vans": ["vans", "old skool", "old school", "knu"],
    "ASICS": ["asics", "kayano", "kay14"],
    "Puma": ["puma", "taclike", "speed"],
}

FAQ_KEYWORDS = [
    "đổi trả", "đổi size", "bảo hành", "ship", "vận chuyển", "giao hàng",
    "cod", "thanh toán", "chuyển khoản", "kiểm hàng", "đồng kiểm", "xỏ thử",
    "địa chỉ", "ở đâu", "chi nhánh", "hotline", "sđt", "số điện thoại", "zalo",
    "mấy giờ", "mở cửa", "đo chân", "quét chân", "thẻ cccd", "thẻ atm", "id-1",
    "ai scanner", "bảng size", "quy đổi", "chính sách", "cam kết", "bảo hiểm size",
    "chính hãng", "phân biệt", "bảo quản", "vệ sinh", "giặt giày", "chiều dài chân",
    "bàn chân dài", "nữ chân dài", "nam chân dài",
]

PRODUCT_INTENT_KEYWORDS = [
    "tìm", "gợi ý", "đề xuất", "tư vấn mẫu", "tư vấn đôi", "chọn mẫu", "chọn đôi",
    "mua", "đặt", "mẫu nào", "đôi nào", "giày nào", "sản phẩm nào", "loại nào",
    "giá", "bao nhiêu tiền", "tầm tiền", "khoảng", "dưới", "trên", "từ",
    "còn hàng", "còn size", "còn cỡ", "tồn kho", "có size", "có bán", "còn không",
    "chạy bộ", "bóng rổ", "streetwear", "retro", "vintage", "classic", "canvas",
    "thoáng khí", "êm", "đi học", "đi làm", "thể thao", "sneaker",
    "nike", "adidas", "jordan", "new balance", "converse", "vans", "asics", "puma",
    "af1", "air force", "samba", "dunk", "530", "550", "old skool", "chuck 70",
]


def load_env_file(env_path: str = ".env") -> Dict[str, str]:
    """Nạp biến môi trường từ file .env nếu chưa có trong os.environ."""
    env_vars: Dict[str, str] = {}
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                s = line.strip()
                if not s or s.startswith("#") or "=" not in s:
                    continue
                k, v = s.split("=", 1)
                k = k.strip()
                v = v.strip().strip("'\"")
                env_vars[k] = v
                if k not in os.environ:
                    os.environ[k] = v
    return env_vars


def size_from_foot_length(length_cm: float) -> int:
    """Quy đổi chiều dài bàn chân (cm) sang size EU theo bảng chính thức của Backend."""
    for entry in SIZE_CHART:
        if entry["foot_length_cm"] >= length_cm:
            return int(entry["size"])
    return int(SIZE_CHART[-1]["size"])


def product_point_id(product_id: str) -> str:
    """Sinh UUIDv5 cố định cho từng sản phẩm trong Qdrant."""
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, f"product_{product_id}"))


def is_product_active(product: Dict[str, Any]) -> bool:
    """Kiểm tra sản phẩm có đang kinh doanh hợp lệ theo quy tắc productController."""
    if product.get("isDeleted") is True:
        return False
    if product.get("isActive") is False:
        return False
    status = str(product.get("status", "active")).lower()
    if status in ("paused", "inactive"):
        return False
    if product.get("in_stock") is False:
        return False
    return True


def extract_sizes_stock_map(product: Dict[str, Any]) -> Dict[int, int]:
    """Chuẩn hóa tồn kho theo từng size EU từ trường sizes và size_stock của MongoDB."""
    stock_map: Dict[int, int] = {}
    raw_sizes = product.get("sizes") or []
    for item in raw_sizes:
        if isinstance(item, dict) and item.get("size") is not None:
            try:
                sz = int(item["size"])
                stk = int(item.get("stock", 0))
                stock_map[sz] = max(0, stk)
            except (TypeError, ValueError):
                continue
        elif isinstance(item, (int, float)):
            stock_map[int(item)] = stock_map.get(int(item), 5)

    # Bổ sung từ size_stock nếu sizes chưa có chi tiết
    raw_map = product.get("size_stock")
    if isinstance(raw_map, dict) and not stock_map:
        for k, v in raw_map.items():
            try:
                stock_map[int(k)] = max(0, int(v))
            except (TypeError, ValueError):
                continue

    return stock_map


def build_product_embedding_text(product: Dict[str, Any]) -> str:
    """
    Tạo văn bản phục vụ embedding chỉ từ các trường mô tả sản phẩm thực có trong MongoDB.
    Không tự tạo thuộc tính không tồn tại.
    """
    parts = [
        f"Tên sản phẩm: {product.get('name', '').strip()}",
        f"Thương hiệu: {product.get('brand', '').strip()}",
    ]
    if product.get("tag"):
        parts.append(f"Nhãn nổi bật: {str(product['tag']).strip()}")
    if product.get("fit_type"):
        parts.append(f"Kiểu dáng / Form giày: {str(product['fit_type']).strip()}")
    if product.get("suitable_foot_shape"):
        parts.append(f"Dáng bàn chân phù hợp: {str(product['suitable_foot_shape']).strip()}")
    if product.get("description"):
        parts.append(f"Mô tả chi tiết: {str(product['description']).strip()}")
    return "\n".join(parts)


def fetch_live_products(
    api_base: str = DEFAULT_API_BASE,
    include_paused: bool = True,
    timeout: float = 3.0
) -> Tuple[Optional[List[Dict[str, Any]]], Optional[str]]:
    """
    Lấy danh sách sản phẩm thực tế từ Backend Express API (kết nối MongoDB Atlas).
    Trả về (products, None) hoặc (None, error_message). Không dùng mock fallback.
    """
    suffix = "/api/products?all=true" if include_paused else "/api/products"
    url = f"{api_base.rstrip('/')}{suffix}"
    try:
        client = _get_api_http_client(timeout=timeout)
        resp = client.get(
            url,
            headers={"User-Agent": "NaSneaker-ProductRAG/1.0"},
            timeout=timeout,
        )
        if resp.status_code != 200:
            return None, f"API sản phẩm trả về mã HTTP {resp.status_code}"
        data = resp.json()
        if not isinstance(data, list):
            return None, "Định dạng dữ liệu từ API sản phẩm không hợp lệ"
        return data, None
    except Exception as exc:
        return None, f"Không thể truy vấn cơ sở dữ liệu sản phẩm ({exc})"


def ensure_product_collection(
    qdrant_client: QdrantClient,
    openai_client: OpenAI,
    embedding_model: str,
    collection_name: str = COLLECTION_PRODUCTS,
) -> int:
    """Tạo collection sản phẩm trong Qdrant nếu chưa tồn tại mà không ảnh hưởng collection FAQ."""
    if qdrant_client.collection_exists(collection_name):
        info = qdrant_client.get_collection(collection_name)
        return int(info.config.params.vectors.size)

    probe = openai_client.embeddings.create(
        model=embedding_model,
        input=["NaSneaker sneaker product embedding dimension probe"],
    )
    dim = len(probe.data[0].embedding)
    qdrant_client.create_collection(
        collection_name=collection_name,
        vectors_config=models.VectorParams(size=dim, distance=models.Distance.COSINE),
    )
    logger.info(f"[ProductRAG] Đã tạo collection mới '{collection_name}' (dim={dim}, COSINE)")
    return dim


def _build_product_point_struct(product: Dict[str, Any], vector: List[float]) -> models.PointStruct:
    pid = str(product.get("id") or product.get("_id"))
    stock_map = extract_sizes_stock_map(product)
    avail_sizes = sorted([sz for sz, stk in stock_map.items() if stk > 0])
    content = build_product_embedding_text(product)
    return models.PointStruct(
        id=product_point_id(pid),
        vector=vector,
        payload={
            "product_id": pid,
            "mongo_id": str(product.get("_id", "")),
            "name": product.get("name", ""),
            "brand": product.get("brand", ""),
            "price": product.get("price", 0),
            "original_price": product.get("original_price", 0),
            "tag": product.get("tag", ""),
            "fit_type": product.get("fit_type", ""),
            "suitable_foot_shape": product.get("suitable_foot_shape", ""),
            "description": product.get("description", ""),
            "status": product.get("status", "active"),
            "isActive": bool(product.get("isActive", True)),
            "isDeleted": bool(product.get("isDeleted", False)),
            "in_stock": bool(product.get("in_stock", True)),
            "available_sizes": avail_sizes,
            "content": content,
        },
    )


def sync_products_to_qdrant(
    qdrant_client: QdrantClient,
    openai_client: OpenAI,
    embedding_model: str,
    api_base: str = DEFAULT_API_BASE,
    collection_name: str = COLLECTION_PRODUCTS,
    batch_size: int = 20,
) -> Dict[str, Any]:
    """
    Đồng bộ toàn bộ sản phẩm từ MongoDB (qua API /api/products?all=true) vào collection
    'nasneaker_products'. Sản phẩm ngừng bán/xóa sẽ bị loại khỏi collection; giữ nguyên
    tuyệt đối collection FAQ 'nasneaker_knowledge_base'.
    """
    products, err = fetch_live_products(api_base=api_base, include_paused=True, timeout=5.0)
    if err or products is None:
        return {"success": False, "error": err or "Không lấy được danh sách sản phẩm"}

    ensure_product_collection(qdrant_client, openai_client, embedding_model, collection_name)

    active_products = [p for p in products if is_product_active(p) and (p.get("id") or p.get("_id"))]
    active_point_ids = {product_point_id(str(p.get("id") or p.get("_id"))) for p in active_products}

    # Xóa các point cũ không còn active hoặc đã bị xóa khỏi MongoDB
    existing_ids: set[str] = set()
    next_offset = None
    while True:
        pts, next_offset = qdrant_client.scroll(
            collection_name=collection_name,
            limit=200,
            offset=next_offset,
            with_payload=False,
            with_vectors=False,
        )
        for pt in pts:
            existing_ids.add(str(pt.id))
        if next_offset is None:
            break

    stale_ids = sorted(existing_ids - active_point_ids)
    if stale_ids:
        qdrant_client.delete(
            collection_name=collection_name,
            points_selector=models.PointIdsList(points=stale_ids),
        )
        logger.info(f"[ProductRAG] Đã xóa {len(stale_ids)} vector sản phẩm ngừng bán/đã xóa khỏi '{collection_name}'.")

    # Embed & upsert theo batch cho toàn bộ sản phẩm active
    upserted = 0
    for i in range(0, len(active_products), batch_size):
        batch = active_products[i : i + batch_size]
        texts = [build_product_embedding_text(p) for p in batch]
        resp = openai_client.embeddings.create(model=embedding_model, input=texts)
        vectors = [it.embedding for it in sorted(resp.data, key=lambda x: x.index)]
        points = [_build_product_point_struct(prod, vec) for prod, vec in zip(batch, vectors)]
        qdrant_client.upsert(collection_name=collection_name, points=points)
        upserted += len(points)

    info = qdrant_client.get_collection(collection_name)
    return {
        "success": True,
        "collection": collection_name,
        "total_mongodb_products": len(products),
        "active_synced": upserted,
        "deleted_stale": len(stale_ids),
        "qdrant_points_count": info.points_count,
    }


def sync_single_product_to_qdrant(
    qdrant_client: QdrantClient,
    openai_client: OpenAI,
    embedding_model: str,
    product: Optional[Dict[str, Any]] = None,
    product_id: Optional[str] = None,
    action: str = "upsert",
    collection_name: str = COLLECTION_PRODUCTS,
) -> Dict[str, Any]:
    """Đồng bộ tức thì 1 sản phẩm khi Admin thêm/sửa/xóa trên Backend."""
    ensure_product_collection(qdrant_client, openai_client, embedding_model, collection_name)
    pid = str(product_id or (product or {}).get("id") or (product or {}).get("_id") or "").strip()
    if not pid:
        return {"success": False, "error": "Thiếu mã định danh sản phẩm"}

    pt_id = product_point_id(pid)
    # Nếu là xóa hoặc sản phẩm không còn active -> xóa khỏi Qdrant
    if action == "delete" or not product or not is_product_active(product):
        qdrant_client.delete(
            collection_name=collection_name,
            points_selector=models.PointIdsList(points=[pt_id]),
        )
        logger.info(f"[ProductRAG] Đã loại bỏ vector sản phẩm '{pid}' khỏi Qdrant (action={action}).")
        return {"success": True, "action": "deleted", "product_id": pid}

    text = build_product_embedding_text(product)
    resp = openai_client.embeddings.create(model=embedding_model, input=[text])
    vec = resp.data[0].embedding
    point = _build_product_point_struct(product, vec)
    qdrant_client.upsert(collection_name=collection_name, points=[point])
    logger.info(f"[ProductRAG] Đã cập nhật vector sản phẩm '{pid}' ({product.get('name')}) vào Qdrant.")
    return {"success": True, "action": "upserted", "product_id": pid}


# -----------------------------------------------------------------------------
# PHÂN TÍCH Ý ĐỊNH & ĐIỀU KIỆN CÓ CẤU TRÚC
# -----------------------------------------------------------------------------
def _parse_amount_vnd(num_str: str, unit_str: str) -> Optional[int]:
    """Chuyển số + đơn vị tiếng Việt (triệu/tr/m/củ/k/nghìn/đ) sang đồng (VND)."""
    s = num_str.strip()
    if re.fullmatch(r"\d{1,3}(?:[.,]\d{3})+", s):
        val = float(s.replace(".", "").replace(",", ""))
    else:
        try:
            val = float(s.replace(",", "."))
        except ValueError:
            return None
    u = (unit_str or "").lower().strip()
    if u in ("triệu", "trieu", "tr", "m", "củ", "cu"):
        return int(round(val * 1_000_000))
    if u in ("k", "nghìn", "nghin", "ngàn", "ngan"):
        return int(round(val * 1_000))
    if u in ("đ", "d", "vnd", "vnđ"):
        return int(round(val))
    if val >= 100_000:
        return int(round(val))
    if val >= 100:
        return int(round(val * 1_000))
    return None


def _extract_price_range(text_lower: str) -> Tuple[Optional[int], Optional[int]]:
    """Trích xuất (min_price, max_price) VND từ câu hỏi tự nhiên."""
    cleaned = re.sub(r"\d+(?:[.,]\d+)?\s*(?:cm|mm)\b", " ", text_lower)
    cleaned = re.sub(r"(?:size|cỡ|số|eu)\s*\d{2}\b", " ", cleaned)
    # Chuẩn hóa dạng "1tr5", "2củ3" -> "1.5 triệu", "2.3 triệu"
    cleaned = re.sub(r"(\d+)\s*(?:triệu|trieu|tr|củ)\s*(\d)\b", r"\1.\2 triệu", cleaned)

    unit_pat = r"(triệu|trieu|tr|củ|cu|m|k|nghìn|nghin|ngàn|ngan|vnđ|vnd|đ|d)"
    num_pat = r"(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)"

    # 1. Khoảng "từ X [đv] đến/tới/- Y đv"
    m_range = re.search(
        rf"(?:từ\s*)?{num_pat}\s*{unit_pat}?\s*(?:đến|tới|->|-|~)\s*{num_pat}\s*{unit_pat}\b",
        cleaned,
    )
    if m_range:
        n1, u1, n2, u2 = m_range.group(1), m_range.group(2), m_range.group(3), m_range.group(4)
        min_p = _parse_amount_vnd(n1, u1 or u2)
        max_p = _parse_amount_vnd(n2, u2)
        if min_p is not None and max_p is not None:
            if min_p > max_p:
                min_p, max_p = max_p, min_p
            return min_p, max_p

    min_price: Optional[int] = None
    max_price: Optional[int] = None

    # 2. Giá tối đa: "dưới / không quá / tối đa / tầm dưới / <= / < X đv"
    m_max = re.search(rf"(?:dưới|tầm dưới|không quá|tối đa|<=|<)\s*{num_pat}\s*{unit_pat}\b", cleaned)
    if m_max:
        max_price = _parse_amount_vnd(m_max.group(1), m_max.group(2))

    # 3. Giá tối thiểu: "trên / từ ... trở lên / tối thiểu / >= / > X đv"
    m_min = re.search(rf"(?:trên|tối thiểu|>=|>)\s*{num_pat}\s*{unit_pat}\b", cleaned)
    if not m_min:
        m_min = re.search(rf"từ\s*{num_pat}\s*{unit_pat}\s*(?:trở lên|đi)\b", cleaned)
    if m_min:
        min_price = _parse_amount_vnd(m_min.group(1), m_min.group(2))

    # 4. Giá ước lượng: "khoảng / tầm / loanh quanh X đv" (+/- 20%)
    if min_price is None and max_price is None:
        m_approx = re.search(rf"(?:khoảng|tầm|loanh quanh|giá)\s*{num_pat}\s*{unit_pat}\b", cleaned)
        if m_approx:
            center = _parse_amount_vnd(m_approx.group(1), m_approx.group(2))
            if center is not None:
                min_price = int(round(center * 0.8))
                max_price = int(round(center * 1.2))

    return min_price, max_price


def _extract_brand(text_lower: str) -> Optional[str]:
    """Nhận diện thương hiệu nếu người dùng nêu rõ trong câu hỏi."""
    for canonical, aliases in BRAND_ALIASES.items():
        for alias in aliases:
            if re.search(rf"(?<![a-z0-9]){re.escape(alias)}(?![a-z0-9])", text_lower):
                return canonical
    return None


def _extract_size(text_lower: str) -> Optional[int]:
    """Trích xuất kích cỡ giày người dùng nêu rõ (ví dụ: size 41, cỡ 42, EU 39)."""
    m = re.search(r"(?:size|cỡ|eu|số)\s*(?:giày\s*)?(?:là\s*)?(\d{2})\b", text_lower)
    if m:
        return int(m.group(1))
    return None


def analyze_user_query(
    message: str,
    foot_length: Optional[float] = None,
    foot_width: Optional[float] = None,
) -> Dict[str, Any]:
    """
    Phân loại ý định (faq / product_search / hybrid) và trích xuất bộ lọc có cấu trúc.
    """
    lower = " ".join((message or "").lower().strip().split())

    has_faq = any(kw in lower for kw in FAQ_KEYWORDS)
    has_product_kw = any(
        re.search(rf"(?<![a-z0-9]){re.escape(kw)}(?![a-z0-9])", lower) if kw.isascii() else (kw in lower)
        for kw in PRODUCT_INTENT_KEYWORDS
    )

    min_price, max_price = _extract_price_range(lower)
    brand = _extract_brand(lower)
    explicit_size = _extract_size(lower)

    # Nếu hỏi thuần bảng size cho số đo cm (vd "chân dài 24.0cm đi size bao nhiêu") mà không hỏi tìm/mua mẫu giày -> FAQ
    asking_size_only = bool(
        re.search(r"(?:dài|chân)\s*\d+(?:[.,]\d+)?\s*cm", lower)
        and any(w in lower for w in ("size mấy", "size bao nhiêu", "size nào", "cỡ nào", "đi size"))
        and not any(w in lower for w in ("tìm", "gợi ý", "đề xuất", "mua", "còn hàng", "giá", "mẫu nào", "đôi nào"))
        and brand is None
        and min_price is None
        and max_price is None
    )

    has_product_signal = (not asking_size_only) and (
        has_product_kw or brand is not None or min_price is not None or max_price is not None
    )

    if has_product_signal and has_faq:
        intent = "hybrid"
    elif has_product_signal:
        intent = "product_search"
    else:
        intent = "faq"

    requested_size = explicit_size
    size_source = "explicit" if explicit_size is not None else None
    if requested_size is None and foot_length is not None and intent in ("product_search", "hybrid"):
        requested_size = size_from_foot_length(float(foot_length))
        size_source = "foot_measurement"

    foot_shape_pref = None
    if "bè" in lower or (foot_width is not None and (foot_width >= 100 or 10.0 <= foot_width < 25.0)):
        foot_shape_pref = "chân bè"
    elif "thon" in lower:
        foot_shape_pref = "chân thon"

    return {
        "intent": intent,
        "brand": brand,
        "min_price": min_price,
        "max_price": max_price,
        "requested_size": requested_size,
        "size_source": size_source,
        "require_in_stock": True,
        "foot_shape_pref": foot_shape_pref,
        "semantic_query": message.strip(),
    }


def _match_brand_or_model(product: Dict[str, Any], target_brand: str) -> bool:
    """
    Khớp thương hiệu trên dữ liệu thực tế (xử lý thực tế catalog có mẫu Jordan gắn brand Nike
    hoặc Adidas gắn brand Nike ở name như 'adidas Spezial').
    """
    p_brand = str(product.get("brand", "")).lower()
    p_name = str(product.get("name", "")).lower()
    t = target_brand.lower()

    if p_brand == t:
        return True
    if t == "jordan":
        return "jordan" in p_name or re.search(r"\bjd\b", p_name) is not None
    if t == "new balance":
        return "new balance" in p_name or "nb" in p_name
    return re.search(rf"(?<![a-z0-9]){re.escape(t)}(?![a-z0-9])", p_name) is not None


def _rerank_candidates(
    http_client: httpx.Client,
    base_url: str,
    api_key: str,
    reranker_model: str,
    query: str,
    candidates: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Xếp hạng lại ứng viên sản phẩm qua endpoint /rerank; giữ nguyên thứ tự nếu reranker lỗi."""
    if len(candidates) <= 1:
        return candidates
    try:
        rerank_url = f"{base_url.rstrip('/')}/rerank"
        headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
        payload = {
            "model": reranker_model,
            "query": query,
            "documents": [c["content"] for c in candidates],
        }
        r = http_client.post(rerank_url, headers=headers, json=payload)
        if r.status_code == 200:
            results = r.json().get("results", [])
            scored_indices = set()
            ranked: List[Dict[str, Any]] = []
            for item in sorted(results, key=lambda x: x.get("relevance_score", 0), reverse=True):
                idx = item.get("index")
                if isinstance(idx, int) and 0 <= idx < len(candidates) and idx not in scored_indices:
                    scored_indices.add(idx)
                    c = dict(candidates[idx])
                    c["rerank_score"] = float(item.get("relevance_score", 0.0))
                    ranked.append(c)
            for idx, c in enumerate(candidates):
                if idx not in scored_indices:
                    ranked.append(c)
            return ranked
    except Exception as exc:
        logger.warning(f"[ProductRAG] Reranker gặp sự cố ({exc}), giữ nguyên thứ tự vector search.")
    return candidates


def _model_match_score(product: Dict[str, Any], semantic_query: str) -> int:
    """Ưu tiên sản phẩm khớp trực tiếp tên dòng giày người dùng nhắc tới (vd: AF1 -> Air Force 1)."""
    q_lower = " ".join((semantic_query or "").lower().split())
    p_name = str(product.get("name", "")).lower()
    score = 0
    alias_groups = [
        (["af1", "air force 1", "air force"], ["air force", "af1"]),
        (["samba"], ["samba"]),
        (["spezial"], ["spezial"]),
        (["dunk"], ["dunk"]),
        (["jordan", "jd1", "jd"], ["jordan"]),
        (["nb530", "nb 530", "530"], ["530"]),
        (["nb550", "nb 550", "550"], ["550"]),
        (["old skool", "old school"], ["old skool"]),
        (["chuck 70", "chuck"], ["chuck"]),
        (["kayano", "kay14"], ["kayano"]),
        (["superstar"], ["superstar"]),
        (["air max"], ["air max"]),
    ]
    for q_terms, p_terms in alias_groups:
        if any(t in q_lower for t in q_terms) and any(t in p_name for t in p_terms):
            score += 2
    return score


def retrieve_and_filter_products(
    qdrant_client: Optional[QdrantClient],
    openai_client: OpenAI,
    http_client: httpx.Client,
    base_url: str,
    api_key: str,
    embedding_model: str,
    reranker_model: str,
    parsed_query: Dict[str, Any],
    api_base: str = DEFAULT_API_BASE,
    collection_name: str = COLLECTION_PRODUCTS,
    top_k_qdrant: int = 40,
    max_results: int = 3,
    qdrant_lock: Optional[Any] = None,
    precomputed_vector: Optional[List[float]] = None,
    preloaded_live_products: Optional[List[Dict[str, Any]]] = None,
    rerank_top_k: int = 5,
) -> Dict[str, Any]:
    """
    Luồng bắt buộc cho mọi yêu cầu tìm/tư vấn sản phẩm:
    1. Truy xuất ngữ nghĩa từ Qdrant ('nasneaker_products') (tái sử dụng vector cache).
    2. Đối chiếu dữ liệu thật mới nhất từ MongoDB Atlas (qua Express /api/products?all=true).
    3. Lọc cứng có cấu trúc trước (trạng thái, hãng, giá, size & tồn kho > 0).
    4. Chỉ đưa tối đa top_k = 5 ứng viên hợp lệ vào Rerank -> giữ lại top 3 tốt nhất.
    Trả về status: 'ok' | 'empty' | 'error'. Không bao giờ trả sản phẩm giả.
    """
    filters_applied = {
        "brand": parsed_query.get("brand"),
        "min_price": parsed_query.get("min_price"),
        "max_price": parsed_query.get("max_price"),
        "size": parsed_query.get("requested_size"),
        "size_source": parsed_query.get("size_source"),
        "require_in_stock": True,
        "require_active": True,
    }

    if qdrant_client is None:
        return {
            "status": "error",
            "error_message": "Dịch vụ Vector Database (Qdrant) hiện chưa sẵn sàng để tìm kiếm sản phẩm.",
            "filters_applied": filters_applied,
            "products": [],
        }

    # 1. Truy xuất ngữ nghĩa từ Qdrant (tái sử dụng vector nếu đã embed song song)
    try:
        q_vec = precomputed_vector
        if q_vec is None:
            q_vec = get_cached_embedding(openai_client, embedding_model, parsed_query["semantic_query"])

        def _run_qdrant_search():
            if not qdrant_client.collection_exists(collection_name):
                raise RuntimeError(f"Collection '{collection_name}' chưa được tạo hoặc chưa đồng bộ dữ liệu sản phẩm.")
            try:
                hits = qdrant_client.search(
                    collection_name=collection_name,
                    query_vector=q_vec,
                    limit=top_k_qdrant,
                )
            except AttributeError:
                hits = qdrant_client.query_points(
                    collection_name=collection_name,
                    query=q_vec,
                    limit=top_k_qdrant,
                ).points
            return hits

        if qdrant_lock is not None:
            with qdrant_lock:
                hits = _run_qdrant_search()
        else:
            hits = _run_qdrant_search()
    except Exception as exc:
        logger.error(f"[ProductRAG] Lỗi truy xuất Qdrant '{collection_name}': {exc}")
        return {
            "status": "error",
            "error_message": f"Hệ thống tìm kiếm ngữ nghĩa Qdrant đang gặp sự cố ({exc}).",
            "filters_applied": filters_applied,
            "products": [],
        }

    qdrant_candidates: List[Dict[str, Any]] = []
    for h in hits:
        payload = getattr(h, "payload", {}) or {}
        pid = str(payload.get("product_id", "")).strip()
        if not pid:
            continue
        qdrant_candidates.append({
            "product_id": pid,
            "score": float(getattr(h, "score", 0.0)),
            "content": payload.get("content", ""),
        })

    if not qdrant_candidates:
        return {
            "status": "empty",
            "error_message": "",
            "filters_applied": filters_applied,
            "products": [],
        }

    # 2. Lấy dữ liệu có cấu trúc mới nhất từ MongoDB Atlas qua API (hoặc dùng bản đã fetch song song)
    if preloaded_live_products is not None:
        live_products, db_err = preloaded_live_products, None
    else:
        live_products, db_err = fetch_live_products(api_base=api_base, include_paused=True, timeout=3.0)

    if db_err or live_products is None:
        logger.error(f"[ProductRAG] Lỗi lấy dữ liệu MongoDB qua API: {db_err}")
        return {
            "status": "error",
            "error_message": db_err or "Không thể kết nối dữ liệu sản phẩm từ MongoDB.",
            "filters_applied": filters_applied,
            "products": [],
        }

    live_by_id: Dict[str, Dict[str, Any]] = {}
    for p in live_products:
        if p.get("id"):
            live_by_id[str(p["id"])] = p
        if p.get("_id"):
            live_by_id[str(p["_id"])] = p

    # 3. Lọc có cấu trúc phía Backend TRƯỚC KHI rerank để không lãng phí CPU reranker
    matched_entries: List[Tuple[int, float, Dict[str, Any], str]] = []
    seen_ids: set[str] = set()

    target_brand = parsed_query.get("brand")
    min_price = parsed_query.get("min_price")
    max_price = parsed_query.get("max_price")
    req_size = parsed_query.get("requested_size")
    semantic_query = parsed_query.get("semantic_query", "")

    for cand in qdrant_candidates:
        pid = cand["product_id"]
        if pid in seen_ids:
            continue
        live = live_by_id.get(pid)
        if not live:
            continue

        # 3a. Trạng thái kinh doanh
        if not is_product_active(live):
            continue

        # 3b. Thương hiệu
        if target_brand and not _match_brand_or_model(live, target_brand):
            continue

        # 3c. Khoảng giá
        try:
            price = int(live.get("price", 0))
        except (TypeError, ValueError):
            continue
        if min_price is not None and price < min_price:
            continue
        if max_price is not None and price > max_price:
            continue

        # 3d. Kích cỡ & Số lượng tồn kho > 0
        stock_map = extract_sizes_stock_map(live)
        available_sizes = sorted([sz for sz, stk in stock_map.items() if stk > 0])
        if not available_sizes:
            continue

        req_size_stock = None
        if req_size is not None:
            req_size_stock = stock_map.get(int(req_size), 0)
            if req_size_stock <= 0:
                continue

        seen_ids.add(pid)
        item_dict = {
            "id": str(live.get("id") or live.get("_id")),
            "name": live.get("name", ""),
            "brand": live.get("brand", ""),
            "price": price,
            "formatted_price": f"{price:,.0f}đ".replace(",", "."),
            "requested_size": req_size,
            "requested_size_stock": req_size_stock,
            "available_sizes": [{"size": sz, "stock": stock_map[sz]} for sz in available_sizes],
            "total_stock": sum(stock_map[sz] for sz in available_sizes),
            "fit_type": live.get("fit_type", ""),
            "suitable_foot_shape": live.get("suitable_foot_shape", ""),
            "tag": live.get("tag", ""),
            "description": live.get("description", ""),
            "vector_score": round(cand["score"], 4),
            "rerank_score": None,
        }
        model_boost = _model_match_score(live, semantic_query)
        matched_entries.append((model_boost, cand["score"], item_dict, cand.get("content") or build_product_embedding_text(live)))

    if not matched_entries:
        return {
            "status": "empty",
            "error_message": "",
            "filters_applied": filters_applied,
            "products": [],
        }

    # Sắp xếp ưu tiên khớp tên dòng giày -> vector score
    matched_entries.sort(key=lambda x: (x[0], x[1]), reverse=True)

    # 4. Chỉ rerank khi số ứng viên vượt quá max_results (tối đa top_k = 5 đưa vào CPU reranker)
    if len(matched_entries) > max_results and rerank_top_k > 1:
        rerank_slice = matched_entries[:rerank_top_k]
        rerank_inputs = [
            {"idx": i, "content": entry[3], "item": entry[2], "boost": entry[0]}
            for i, entry in enumerate(rerank_slice)
        ]
        reranked = _rerank_candidates(
            http_client=http_client,
            base_url=base_url,
            api_key=api_key,
            reranker_model=reranker_model,
            query=semantic_query,
            candidates=rerank_inputs,
        )
        # Giữ ưu tiên cao nhất nếu khớp tên dòng giày cụ thể, còn lại theo rerank_score
        reranked.sort(key=lambda c: (c["boost"], c.get("rerank_score", 0.0)), reverse=True)
        filtered = []
        for c in reranked[:max_results]:
            prod = dict(c["item"])
            if "rerank_score" in c:
                prod["rerank_score"] = round(c["rerank_score"], 4)
            filtered.append(prod)
    else:
        filtered = [entry[2] for entry in matched_entries[:max_results]]

    return {
        "status": "ok",
        "error_message": "",
        "filters_applied": filters_applied,
        "products": filtered,
    }


def format_no_match_message(filters_applied: Dict[str, Any]) -> str:
    """Thông báo rõ ràng khi lọc có cấu trúc trả về 0 sản phẩm."""
    conds: List[str] = []
    if filters_applied.get("brand"):
        conds.append(f"thương hiệu {filters_applied['brand']}")
    if filters_applied.get("min_price") is not None and filters_applied.get("max_price") is not None:
        conds.append(
            f"giá từ {filters_applied['min_price']:,}đ đến {filters_applied['max_price']:,}đ".replace(",", ".")
        )
    elif filters_applied.get("max_price") is not None:
        conds.append(f"giá dưới {filters_applied['max_price']:,}đ".replace(",", "."))
    elif filters_applied.get("min_price") is not None:
        conds.append(f"giá từ {filters_applied['min_price']:,}đ trở lên".replace(",", "."))
    if filters_applied.get("size") is not None:
        conds.append(f"size EU {filters_applied['size']} còn hàng")

    cond_text = ", ".join(conds) if conds else "tiêu chí bạn yêu cầu"
    return (
        f"Dạ hiện tại trong kho của NaSneaker không tìm thấy mẫu giày đang kinh doanh nào "
        f"đáp ứng đồng thời điều kiện ({cond_text}). Bạn thử nới nhẹ khoảng giá hoặc chọn size/mẫu khác để shop kiểm tra lại giúp bạn nhé!"
    )


def main():
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
    load_env_file(".env")
    parser = argparse.ArgumentParser(description="Đồng bộ & kiểm thử Vector DB sản phẩm Qdrant")
    parser.add_argument("--sync", action="store_true", help="Đồng bộ sản phẩm MongoDB -> Qdrant nasneaker_products")
    parser.add_argument("--query", "-q", type=str, help="Chạy thử truy vấn + lọc có cấu trúc")
    parser.add_argument("--foot_length", type=float, default=None)
    parser.add_argument("--qdrant_path", type=str, default="./qdrant_data")
    args = parser.parse_args()

    base_url = os.environ.get("BASE_URL", "https://ai.expsolution.io/v1").rstrip("/")
    api_key = os.environ.get("API_KEY", "")
    embedding_model = os.environ.get("EMBEDDING_MODEL", "vietnamese-embedding:5090")
    reranker_model = os.environ.get("RERANKER_MODEL", "qwen3-reranker-0.6b:5090")

    if not api_key:
        raise RuntimeError("Thiếu API_KEY trong .env hoặc biến môi trường")

    openai_client = OpenAI(base_url=base_url, api_key=api_key)
    http_client = httpx.Client(timeout=30.0)
    try:
        qdrant = QdrantClient(path=args.qdrant_path)
    except Exception as exc:
        print(f"LỖI MỞ QDRANT ({args.qdrant_path}): {exc}")
        print("Gợi ý: Nếu ShoeAgent đang chạy cổng 9405 giữ lock, hãy gọi POST http://127.0.0.1:9405/sync_products")
        return

    try:
        if args.sync:
            res = sync_products_to_qdrant(qdrant, openai_client, embedding_model)
            print(json.dumps(res, ensure_ascii=False, indent=2))
        elif args.query:
            parsed = analyze_user_query(args.query, foot_length=args.foot_length)
            res = retrieve_and_filter_products(
                qdrant_client=qdrant,
                openai_client=openai_client,
                http_client=http_client,
                base_url=base_url,
                api_key=api_key,
                embedding_model=embedding_model,
                reranker_model=reranker_model,
                parsed_query=parsed,
            )
            print("PARSED:", json.dumps(parsed, ensure_ascii=False))
            print("RESULT:", json.dumps(res, ensure_ascii=False, indent=2))
    finally:
        qdrant.close()
        http_client.close()


if __name__ == "__main__":
    main()
