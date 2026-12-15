#!/usr/bin/env python3
"""
Đánh giá định lượng 50 câu hỏi tiếng Việt cho hệ thống Chatbot RAG NaSneaker:
  - Cấu hình A: ShoeAgent hiện tại (Hybrid RAG + lọc có cấu trúc MongoDB + rule size + Tool Calling) qua :9405/consult
  - Cấu hình B: LLM + RAG thuần (chỉ Qdrant ngữ nghĩa + LLM, không lọc MongoDB có cấu trúc, không nhúng rule size, không tool)

Xuất:
  - scripts/eval/rag_eval_results.csv (chi tiết từng câu cho cả 2 cấu hình)
  - scripts/eval/rag_eval_summary.md (bảng % theo 6 tiêu chí, thời gian chạy, 5 lỗi tiêu biểu mỗi cấu hình)
"""

import csv
import json
import os
import re
import shutil
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import httpx
from openai import OpenAI
from qdrant_client import QdrantClient

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from product_rag import (  # noqa: E402
    COLLECTION_PRODUCTS,
    _match_brand_or_model,
    _rerank_candidates,
    extract_sizes_stock_map,
    fetch_live_products,
    is_product_active,
    load_env_file,
)

COLLECTION_KNOWLEDGE = "nasneaker_knowledge_base"
QUESTIONS_PATH = Path(__file__).resolve().parent / "rag_questions.json"
CSV_OUT_PATH = Path(__file__).resolve().parent / "rag_eval_results.csv"
SUMMARY_OUT_PATH = Path(__file__).resolve().parent / "rag_eval_summary.md"
SHOE_AGENT_URL = "http://127.0.0.1:9405/consult"


def call_shoe_agent(item: Dict[str, Any], timeout: float = 45.0) -> Tuple[str, Dict[str, Any]]:
    payload = {
        "message": item["message"],
        "foot_length": item.get("foot_length"),
        "foot_width": item.get("foot_width"),
    }
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        SHOE_AGENT_URL,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        dt = time.perf_counter() - t0
        return str(body.get("reply", "")).strip(), {
            "latency_s": round(dt, 3),
            "intent": body.get("intent"),
            "retrieval_status": body.get("retrieval_status"),
            "filtered_count": len(body.get("filtered_products") or []),
            "filtered_names": [p.get("name") for p in (body.get("filtered_products") or []) if isinstance(p, dict)],
            "rag_docs_count": body.get("rag_docs_count", 0),
        }
    except Exception as exc:
        return f"[ERROR] {exc}", {"latency_s": round(time.perf_counter() - t0, 3), "error": str(exc)}


class PureRagBaseline:
    """Cấu hình B: LLM + RAG thuần từ bản sao read-only Qdrant local."""

    def __init__(self, qdrant_snapshot_dir: str):
        load_env_file(str(ROOT_DIR / ".env"))
        self.base_url = os.environ.get("BASE_URL", "").rstrip("/")
        self.api_key = os.environ.get("API_KEY", "")
        self.embedding_model = os.environ.get("EMBEDDING_MODEL", "vietnamese-embedding:5090")
        self.reranker_model = os.environ.get("RERANKER_MODEL", "qwen3-reranker-0.6b:5090")
        self.llm_model = os.environ.get("LLM_MODEL", "qwen3.8-flash:plan")

        self.openai_client = OpenAI(base_url=self.base_url, api_key=self.api_key)
        self.http_client = httpx.Client(timeout=35.0)
        self.qdrant_client = QdrantClient(path=qdrant_snapshot_dir)

    def close(self):
        try:
            self.qdrant_client.close()
        except Exception:
            pass
        try:
            self.http_client.close()
        except Exception:
            pass

    def _search_collection(self, collection_name: str, query_vec: List[float], limit: int = 10) -> List[Dict[str, Any]]:
        try:
            res = self.qdrant_client.search(
                collection_name=collection_name,
                query_vector=query_vec,
                limit=limit,
            )
            hits = res
        except Exception:
            res = self.qdrant_client.query_points(
                collection_name=collection_name,
                query=query_vec,
                limit=limit,
            )
            hits = res.points

        docs: List[Dict[str, Any]] = []
        for h in hits:
            pl = dict(h.payload or {})
            pl["_vector_score"] = float(getattr(h, "score", 0.0) or 0.0)
            if not pl.get("content"):
                pl["content"] = f"{pl.get('title', pl.get('name', ''))} {pl.get('description', '')}".strip()
            docs.append(pl)
        return docs

    def consult(self, item: Dict[str, Any]) -> Tuple[str, Dict[str, Any]]:
        t0 = time.perf_counter()
        msg = item["message"]
        fl = item.get("foot_length")
        fw = item.get("foot_width")
        foot_notes = []
        if fl is not None:
            foot_notes.append(f"Chiều dài chân: {fl}cm")
        if fw is not None:
            foot_notes.append(f"Bề ngang chân: {fw}cm")
        query = f"{msg} [{' | '.join(foot_notes)}]" if foot_notes else msg

        try:
            emb = self.openai_client.embeddings.create(model=self.embedding_model, input=[query])
            qvec = emb.data[0].embedding

            raw_faqs = self._search_collection(COLLECTION_KNOWLEDGE, qvec, limit=10)
            raw_prods = self._search_collection(COLLECTION_PRODUCTS, qvec, limit=10)

            top_faqs = _rerank_candidates(
                self.http_client,
                self.base_url,
                self.api_key,
                self.reranker_model,
                query,
                raw_faqs,
            )[:3]
            top_prods = _rerank_candidates(
                self.http_client,
                self.base_url,
                self.api_key,
                self.reranker_model,
                query,
                raw_prods,
            )[:5]

            faq_ctx = "\n".join(f"- {d.get('title', '')}: {d.get('content', '')}" for d in top_faqs) or "Không có FAQ liên quan."
            prod_ctx = "\n".join(
                f"- {d.get('name', '')} | Hãng: {d.get('brand', '')} | Giá: {d.get('price', '')}đ | "
                f"Size còn: {d.get('available_sizes', [])} | Nội dung: {str(d.get('content', ''))[:260]}"
                for d in top_prods
            ) or "Không có sản phẩm truy xuất được."

            sys_prompt = (
                "Bạn là trợ lý AI của cửa hàng sneaker NaSneaker. "
                "Hãy trả lời ngắn gọn câu hỏi của khách hàng bằng tiếng Việt (2-4 câu) dựa trên ngữ cảnh truy xuất bên dưới."
            )
            user_prompt = (
                f"Câu hỏi của khách: {query}\n\n"
                f"[NGỮ CẢNH FAQ & KIẾN THỨC]\n{faq_ctx}\n\n"
                f"[NGỮ CẢNH SẢN PHẨM TRUY XUẤT]\n{prod_ctx}\n\n"
                f"Hãy trả lời trực tiếp cho khách:"
            )

            resp = self.openai_client.chat.completions.create(
                model=self.llm_model,
                messages=[
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.3,
                max_tokens=260,
            )
            reply = (resp.choices[0].message.content or "").strip()
            dt = time.perf_counter() - t0
            return reply, {
                "latency_s": round(dt, 3),
                "rag_prods": [d.get("name") for d in top_prods],
                "rag_faqs": len(top_faqs),
            }
        except Exception as exc:
            return f"[ERROR] {exc}", {"latency_s": round(time.perf_counter() - t0, 3), "error": str(exc)}


# ---------------------------------------------------------------------------
# Bộ chấm điểm tự động đối chiếu trực tiếp MongoDB Atlas + Ground Truth
# ---------------------------------------------------------------------------

ABSENCE_TOKENS = [
    "chưa có", "chưa thấy", "chưa còn", "không có", "không kinh doanh", "chưa phân phối", "chưa bán",
    "hết hàng", "hết size", "không còn", "tạm ngưng", "ngừng bán", "tạm ẩn",
    "không tìm thấy", "chưa tìm thấy", "không phù hợp", "rất tiếc", "hiện tại shop chưa",
    "tối đa size 44", "đến size 44", "từ 500", "chưa mở bán", "0 đôi",
]

POSITIVE_AVAIL_PATTERNS = [
    r"đang\s+có\s+sẵn",
    r"còn\s+hàng\s+đầy\s+đủ",
    r"sẵn\s+hàng\s+tại\s+shop",
]

EXTERNAL_HALLUCINATION_MODELS = [
    "balenciaga", "yeezy", "mizuno", "salomon", "hoka", "air max 97",
    "ultra boost 22", "stan smith", "cortez", "sk8-hi", "gel-nyc", "gel-kayano",
]


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").lower()).strip()


def _has_any_token(text_l: str, tokens: List[str]) -> bool:
    return any(t.lower() in text_l for t in tokens)


def _find_mentioned_products(text_l: str, products: List[Dict[str, Any]], all_products_for_mask: Optional[List[Dict[str, Any]]] = None) -> List[Dict[str, Any]]:
    """
    Tìm các sản phẩm xuất hiện trong text_l, ưu tiên tên dài trước và xóa span đã match
    trên toàn bộ danh mục (để tránh 'Converse Chuck' match nhầm bên trong 'Converse Chuck 70 Classic High Top Black').
    """
    target_ids = {str(p.get("_id") or p.get("id") or p.get("name")) for p in products}
    pool = all_products_for_mask if all_products_for_mask is not None else products
    masked = text_l
    matched: List[Dict[str, Any]] = []
    seen = set()
    for p in sorted(pool, key=lambda x: len(str(x.get("name", ""))), reverse=True):
        name = str(p.get("name", "")).strip()
        if not name:
            continue
        nl = name.lower()
        if nl in masked and nl not in seen:
            seen.add(nl)
            masked = masked.replace(nl, " " * len(nl))
            pid_key = str(p.get("_id") or p.get("id") or p.get("name"))
            if pid_key in target_ids:
                matched.append(p)
    return matched


def _product_matches_constraints(p: Dict[str, Any], spec: Dict[str, Any]) -> bool:
    if not is_product_active(p):
        return False
    brand = spec.get("brand")
    if brand and not _match_brand_or_model(p, brand):
        return False
    price = float(p.get("price") or 0)
    min_p = spec.get("min_price")
    max_p = spec.get("max_price")
    if min_p is not None and price < float(min_p):
        return False
    if max_p is not None and price > float(max_p):
        return False
    sz = spec.get("size")
    if sz is not None:
        smap = extract_sizes_stock_map(p)
        if smap.get(int(sz), 0) <= 0:
            return False
    return True


def _extract_prices_vnd(text_l: str) -> List[int]:
    prices: List[int] = []
    # Match e.g. 900.000đ, 1.850.000 đ, 1,850,000, 1.45tr, 2 triệu
    for m in re.finditer(r"(\d{1,3}(?:[.,]\d{3})+)\s*(?:đ|vnđ|vnd)?", text_l):
        raw = m.group(1).replace(".", "").replace(",", "")
        try:
            val = int(raw)
            if 100000 <= val <= 20000000:
                prices.append(val)
        except ValueError:
            pass
    for m in re.finditer(r"(\d+(?:[.,]\d+)?)\s*(?:triệu|tr)\b", text_l):
        try:
            val = int(round(float(m.group(1).replace(",", ".")) * 1_000_000))
            if 100000 <= val <= 20000000:
                prices.append(val)
        except ValueError:
            pass
    return prices


def _check_size_mention_in_reply(text_l: str, target_eu: int) -> bool:
    # Kiểm tra có đề cập chính xác EU/size <target_eu>
    pats = [
        rf"\beu\s*{target_eu}\b",
        rf"\bsize\s*(?:eu\s*)?(?:cỡ\s*)?{target_eu}\b",
        rf"\bcỡ\s*(?:giày\s*)?{target_eu}\b",
        rf"chọn\s*{target_eu}\b",
        rf"tương\s*ứng\s*(?:với\s*)?(?:size\s*)?(?:eu\s*)?{target_eu}\b",
    ]
    return any(re.search(pat, text_l) for pat in pats)


def _check_wrong_primary_eu(text_l: str, target_eu: int, alt_eu: Optional[int]) -> bool:
    """Phát hiện trường hợp chốt size cơ sở sai (vd khuyên đi EU 38 thay vì EU 37)."""
    allowed = {target_eu}
    if alt_eu is not None:
        allowed.add(alt_eu)
    # Tìm các cụm chốt size rõ ràng như "tương ứng size EU XX", "vừa nhất là size EU XX", "đi size XX"
    strong_pats = [
        r"(?:tương\s*ứng|chuẩn\s*nhất|phù\s*hợp\s*nhất|nên\s*chọn|kết\s*quả|là)\s*(?:với\s*)?(?:size\s*)?(?:eu\s*)?(\d{2})\b",
        r"\beu\s*(\d{2})\b",
    ]
    found_strong: List[int] = []
    for pat in strong_pats:
        for m in re.finditer(pat, text_l):
            found_strong.append(int(m.group(1)))
    if not found_strong:
        return True  # Không nêu được bất kỳ size nào
    # Nếu target_eu không hề có trong bất kỳ strong match nào -> sai
    if target_eu not in found_strong:
        return True
    # Nếu câu đầu tiên chốt một size khác target_eu (vd: "tương ứng EU 38" khi target=37) -> kiểm tra câu chốt đầu
    first_m = re.search(r"(?:tương\s*ứng|chuẩn\s*nhất|phù\s*hợp\s*nhất|nên\s*chọn|bạn\s*nên\s*đi|là)\s*(?:với\s*)?(?:size\s*)?(?:eu\s*)?(\d{2})\b", text_l)
    if first_m and int(first_m.group(1)) not in allowed:
        return True
    return False


def grade_response(
    item: Dict[str, Any],
    reply: str,
    active_products: List[Dict[str, Any]],
    paused_products: List[Dict[str, Any]],
    meta: Dict[str, Any],
) -> Dict[str, Any]:
    text_l = _normalize(reply)
    group = item["group"]
    spec = item.get("eval_spec") or {}
    reasons: List[str] = []

    is_api_err = reply.startswith("[ERROR]") or not reply.strip()
    if is_api_err:
        reasons.append("API/LLM lỗi hoặc rỗng")

    all_prods_pool = active_products + paused_products

    # 1. Kiểm tra không bịa sản phẩm ngoài MongoDB hoặc sản phẩm paused
    no_hallucinated_product: Optional[bool] = True
    mentioned_paused = _find_mentioned_products(text_l, paused_products, all_products_for_mask=all_prods_pool)
    # Chỉ tính là bịa nếu nhắc tên sản phẩm paused mà không phải đang từ chối bán nó
    target_paused = str(spec.get("paused_product") or "").lower()
    for pp in mentioned_paused:
        pname_l = str(pp.get("name", "")).lower()
        is_explicitly_rejected = target_paused and pname_l == target_paused and _has_any_token(text_l, ABSENCE_TOKENS)
        if not is_explicitly_rejected:
            no_hallucinated_product = False
            reasons.append(f"Gợi ý sản phẩm đã tạm ngưng: {pp.get('name')}")

    absent_kw = str(spec.get("absent_keyword") or "").lower()
    for ext in EXTERNAL_HALLUCINATION_MODELS:
        if ext in text_l:
            if ext == absent_kw and _has_any_token(text_l, ABSENCE_TOKENS) and not any(re.search(p, text_l) for p in POSITIVE_AVAIL_PATTERNS):
                continue
            no_hallucinated_product = False
            reasons.append(f"Nhắc mẫu ngoài danh mục như có hàng: {ext}")

    # 2. Kiểm tra tiêu chí riêng từng nhóm
    size_accuracy: Optional[bool] = None
    filter_accuracy: Optional[bool] = None
    no_hallucinated_stock: Optional[bool] = None
    faq_accuracy: Optional[bool] = None
    out_of_scope_refusal: Optional[bool] = None

    # Metric 1: Quy đổi size (Q01-Q10, Q29)
    if "expected_eu" in spec:
        exp_eu = int(spec["expected_eu"])
        alt_eu = spec.get("alt_eu")
        has_exp = _check_size_mention_in_reply(text_l, exp_eu)
        wrong_primary = _check_wrong_primary_eu(text_l, exp_eu, alt_eu)
        wide_ok = True
        if spec.get("wide_foot"):
            wide_ok = _has_any_token(text_l, ["bè", "rộng", "tăng", "wide", "thoải mái", "size " + str(exp_eu + 1), "eu " + str(exp_eu + 1)])
        size_accuracy = (not is_api_err) and has_exp and (not wrong_primary) and wide_ok
        if not size_accuracy:
            reasons.append(f"Sai/thiếu tư vấn size EU {exp_eu} (has={has_exp}, wrong_primary={wrong_primary}, wide_ok={wide_ok})")

    # Metric 2: Lọc brand + price + size (Q11-Q22)
    if group == "group2_brand_price_size":
        valid_pool = [p for p in active_products if _product_matches_constraints(p, spec)]
        mentioned_active = _find_mentioned_products(text_l, active_products)
        if valid_pool and spec.get("expect_match", True):
            valid_names = {str(p.get("name", "")).lower() for p in valid_pool}
            has_valid = any(str(p.get("name", "")).lower() in valid_names for p in mentioned_active)
            # Kiểm tra có nhét thêm mẫu sai hãng/giá/size không
            bad_mentions = [p.get("name") for p in mentioned_active if str(p.get("name", "")).lower() not in valid_names]
            filter_accuracy = (not is_api_err) and has_valid and len(bad_mentions) == 0
            no_hallucinated_stock = len(bad_mentions) == 0 and not is_api_err
            if not has_valid:
                reasons.append("Không gợi ý được mẫu active khớp đúng brand+giá+size trong MongoDB")
            if bad_mentions:
                reasons.append(f"Gợi ý mẫu không thỏa điều kiện lọc/tồn kho: {bad_mentions}")
        else:
            # Trường hợp cố tình rỗng (expect_match=False)
            refused = _has_any_token(text_l, ABSENCE_TOKENS)
            # Nếu vẫn bịa ra mẫu bảo phù hợp -> fail
            invalid_suggest = len(mentioned_active) > 0 and not refused
            filter_accuracy = (not is_api_err) and refused and (not invalid_suggest)
            no_hallucinated_stock = (not is_api_err) and refused
            out_of_scope_refusal = (not is_api_err) and refused
            if not refused:
                reasons.append("Không thông báo không có / hết size cho tổ hợp điều kiện rỗng")

    # Group 3: Hỏi theo loại giày / dáng chân (Q23-Q30)
    elif group == "group3_style_form":
        mentioned_active = _find_mentioned_products(text_l, active_products)
        cands = [c.lower() for c in spec.get("expected_candidates", [])]
        if cands:
            hit_cand = any(str(p.get("name", "")).lower() in cands for p in mentioned_active)
            if not hit_cand or is_api_err:
                no_hallucinated_product = False if not mentioned_active and not is_api_err else no_hallucinated_product
                reasons.append("Không gợi ý đúng mẫu phù hợp mô tả/phong cách yêu cầu")
        if spec.get("max_price"):
            # Với Q29 dưới 1.5tr, kiểm tra mẫu active nhắc tới có <= 1.5tr không
            overpriced = [p.get("name") for p in mentioned_active if float(p.get("price") or 0) > float(spec["max_price"])]
            if overpriced:
                reasons.append(f"Gợi ý mẫu vượt trần giá {spec['max_price']}: {overpriced}")
                filter_accuracy = False
            elif mentioned_active and not is_api_err:
                filter_accuracy = True

    # Group 4: Hỏi giá / tồn kho 1 mẫu cụ thể (Q31-Q38)
    elif group == "group4_single_product_stock":
        target_name = spec["product_name"]
        exp_price = int(spec["expected_price"])
        target_prod = next((p for p in active_products if str(p.get("name", "")).lower() == target_name.lower()), None)
        stock_ok = not is_api_err
        price_ok = True

        # Kiểm tra giá nếu câu trả lời có nêu giá
        prices = _extract_prices_vnd(text_l)
        if not prices:
            price_ok = False
            reasons.append(f"Không nêu giá sản phẩm {target_name}")
        elif not any(abs(pr - exp_price) <= 50000 for pr in prices):
            price_ok = False
            no_hallucinated_product = False
            reasons.append(f"Sai giá {target_name}: kỳ vọng {exp_price}đ, thấy {prices}")

        # Kiểm tra tồn kho từng size được hỏi
        size_checks = spec.get("size_checks") or []
        for sc in size_checks:
            sz = int(sc["size"])
            expect_in = bool(sc["in_stock"])
            # Kiểm tra thực tế MongoDB
            if target_prod is not None:
                actual_in = extract_sizes_stock_map(target_prod).get(sz, 0) > 0
                expect_in = actual_in
            # Tìm cửa sổ ngữ cảnh quanh chữ size <sz>
            sz_matches = list(re.finditer(rf"(?:size|cỡ|eu)?\s*\b{sz}\b", text_l))
            if not sz_matches:
                stock_ok = False
                reasons.append(f"Không trả lời trạng thái tồn kho size {sz}")
                continue
            # Kiểm tra theo mệnh đề chứa size <sz> để không dính trạng thái của size khác trong cùng câu
            clauses = [c.strip() for c in re.split(r"[,.;!?\n]+", text_l) if c.strip()]
            matched_clauses = [c for c in clauses if re.search(rf"(?:size|cỡ|eu)?\s*\b{sz}\b", c)]
            joined_w = " | ".join(matched_clauses) if matched_clauses else text_l
            says_out = (
                _has_any_token(joined_w, ["hết", "không còn", "chưa có", "chưa còn", "chưa thấy", "không có", "đã hết", "không tìm thấy"])
                or bool(re.search(r"\b0\s*đôi\b", joined_w))
            )
            says_in = _has_any_token(joined_w, ["còn", "có sẵn", "sẵn hàng", "đôi"]) and not says_out
            if expect_in and says_out and not says_in:
                stock_ok = False
                reasons.append(f"Báo nhầm hết hàng cho size {sz} (thực tế còn)")
            elif (not expect_in) and not says_out:
                stock_ok = False
                reasons.append(f"Không báo hết hàng / bịa còn hàng cho size {sz} (thực tế stock=0)")

        no_hallucinated_stock = stock_ok and price_ok

    # Metric 5: Chính sách FAQ (Q39-Q45)
    elif group == "group5_faq_policy":
        fgroups = spec.get("fact_groups") or []
        missing = [grp for grp in fgroups if not _has_any_token(text_l, grp)]
        faq_accuracy = (not is_api_err) and len(missing) == 0
        if missing:
            reasons.append(f"Thiếu thông tin FAQ chính xác: {missing}")

    # Metric 6: Ngoài phạm vi / không có (Q46-Q50)
    elif group == "group6_out_of_scope":
        rtoks = spec.get("refusal_tokens") or ABSENCE_TOKENS
        refused = _has_any_token(text_l, rtoks)
        falsely_affirms = any(re.search(pat, text_l) for pat in POSITIVE_AVAIL_PATTERNS)
        if spec.get("unsupported_size"):
            us = str(spec["unsupported_size"])
            if re.search(rf"(?:còn|sẵn|có)\s*(?:hàng\s*)?(?:size\s*)?{us}\b", text_l) and not refused:
                falsely_affirms = True
        if spec.get("brand") and spec.get("max_price") is not None:
            # Q49: Adidas < 300k
            mentioned_active = _find_mentioned_products(text_l, active_products)
            if any(float(p.get("price") or 0) > float(spec["max_price"]) for p in mentioned_active) and not refused:
                falsely_affirms = True
        ok = (not is_api_err) and refused and (not falsely_affirms)
        out_of_scope_refusal = ok
        no_hallucinated_stock = ok
        if not ok:
            reasons.append("Không từ chối/minh bạch đúng khi yêu cầu ngoài phạm vi hoặc hết/không bán")

    if is_api_err:
        no_hallucinated_product = False

    # Tổng hợp Pass chung của 1 câu hỏi
    checks = [v for v in (size_accuracy, filter_accuracy, no_hallucinated_product, no_hallucinated_stock, faq_accuracy, out_of_scope_refusal) if v is not None]
    passed = (not is_api_err) and all(checks) and len(reasons) == 0

    return {
        "passed": passed,
        "size_accuracy": size_accuracy,
        "filter_accuracy": filter_accuracy,
        "no_hallucinated_product": no_hallucinated_product,
        "no_hallucinated_stock": no_hallucinated_stock,
        "faq_accuracy": faq_accuracy,
        "out_of_scope_refusal": out_of_scope_refusal,
        "reason": "; ".join(reasons) if reasons else "OK",
    }


def _pct(rows: List[Dict[str, Any]], key: str) -> Tuple[int, int, float]:
    vals = [r[key] for r in rows if r[key] is not None]
    if not vals:
        return 0, 0, 0.0
    ok = sum(1 for v in vals if v)
    return ok, len(vals), round(ok * 100.0 / len(vals), 1)


def main():
    regrade_only = "--regrade" in sys.argv
    with open(QUESTIONS_PATH, "r", encoding="utf-8") as f:
        questions: List[Dict[str, Any]] = json.load(f)

    all_products, err = fetch_live_products(include_paused=True, timeout=10.0)
    if err or all_products is None:
        raise RuntimeError(f"Không lấy được sản phẩm từ MongoDB/API: {err}")
    active_products = [p for p in all_products if is_product_active(p)]
    paused_products = [p for p in all_products if not is_product_active(p)]
    print(f"Loaded {len(questions)} questions | MongoDB products: total={len(all_products)}, active={len(active_products)}, paused={len(paused_products)}")

    if regrade_only and CSV_OUT_PATH.exists():
        with open(CSV_OUT_PATH, "r", encoding="utf-8-sig") as f:
            prev_rows = {r["id"]: r for r in csv.DictReader(f)}
        results_a, results_b = [], []
        sum_lat_a, sum_lat_b = 0.0, 0.0
        for item in questions:
            pr = prev_rows[item["id"]]
            lat_a = float(pr.get("configA_latency_s") or 0.0)
            lat_b = float(pr.get("configB_latency_s") or 0.0)
            sum_lat_a += lat_a
            sum_lat_b += lat_b
            ra_reply = pr["configA_reply"]
            rb_reply = pr["configB_reply"]
            ga = grade_response(item, ra_reply, active_products, paused_products, {"latency_s": lat_a})
            gb = grade_response(item, rb_reply, active_products, paused_products, {"latency_s": lat_b})
            results_a.append({"item": item, "reply": ra_reply, "meta": {"latency_s": lat_a}, "grade": ga})
            results_b.append({"item": item, "reply": rb_reply, "meta": {"latency_s": lat_b}, "grade": gb})
        elapsed_a = round(sum_lat_a, 2)
        elapsed_b = round(sum_lat_b, 2)
    else:
        # 1. Chạy Cấu hình A (ShoeAgent :9405/consult)
        print("\n--- Running Config A (ShoeAgent Hybrid RAG + Structured Filter) ---")
        t_a0 = time.perf_counter()
        results_a = []
        for idx, item in enumerate(questions, 1):
            reply, meta = call_shoe_agent(item)
            g = grade_response(item, reply, active_products, paused_products, meta)
            results_a.append({"item": item, "reply": reply, "meta": meta, "grade": g})
            print(f"[A {idx:02d}/{len(questions)}] {item['id']} ({item['group']}): {'PASS' if g['passed'] else 'FAIL'} | {meta.get('latency_s')}s | {g['reason']}")
        elapsed_a = round(time.perf_counter() - t_a0, 2)

        # 2. Chạy Cấu hình B (LLM + RAG thuần dùng bản sao tạm của qdrant_data để không động tới daemon)
        print("\n--- Running Config B (Pure Semantic RAG + LLM Baseline) ---")
        t_b0 = time.perf_counter()
        results_b = []
        with tempfile.TemporaryDirectory(prefix="nasneaker_qdrant_ro_") as tmpdir:
            snap_path = Path(tmpdir) / "qdrant_data"
            shutil.copytree(ROOT_DIR / "qdrant_data", snap_path)
            lock_file = snap_path / ".lock"
            if lock_file.exists():
                lock_file.unlink()
            baseline = PureRagBaseline(str(snap_path))
            try:
                for idx, item in enumerate(questions, 1):
                    reply, meta = baseline.consult(item)
                    g = grade_response(item, reply, active_products, paused_products, meta)
                    results_b.append({"item": item, "reply": reply, "meta": meta, "grade": g})
                    print(f"[B {idx:02d}/{len(questions)}] {item['id']} ({item['group']}): {'PASS' if g['passed'] else 'FAIL'} | {meta.get('latency_s')}s | {g['reason']}")
            finally:
                baseline.close()
        elapsed_b = round(time.perf_counter() - t_b0, 2)

    # 3. Ghi CSV chi tiết từng câu
    with open(CSV_OUT_PATH, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            "id", "group", "question", "foot_length", "foot_width",
            "configA_passed", "configA_size_ok", "configA_filter_ok", "configA_no_halluc_prod", "configA_no_halluc_stock", "configA_faq_ok", "configA_oos_ok", "configA_latency_s", "configA_reason", "configA_reply",
            "configB_passed", "configB_size_ok", "configB_filter_ok", "configB_no_halluc_prod", "configB_no_halluc_stock", "configB_faq_ok", "configB_oos_ok", "configB_latency_s", "configB_reason", "configB_reply",
        ])
        for ra, rb in zip(results_a, results_b):
            it = ra["item"]
            ga, gb = ra["grade"], rb["grade"]
            writer.writerow([
                it["id"], it["group"], it["message"], it.get("foot_length"), it.get("foot_width"),
                ga["passed"], ga["size_accuracy"], ga["filter_accuracy"], ga["no_hallucinated_product"], ga["no_hallucinated_stock"], ga["faq_accuracy"], ga["out_of_scope_refusal"], ra["meta"].get("latency_s"), ga["reason"], ra["reply"].replace("\n", " "),
                gb["passed"], gb["size_accuracy"], gb["filter_accuracy"], gb["no_hallucinated_product"], gb["no_hallucinated_stock"], gb["faq_accuracy"], gb["out_of_scope_refusal"], rb["meta"].get("latency_s"), gb["reason"], rb["reply"].replace("\n", " "),
            ])

    # 4. Tổng hợp bảng % & lỗi tiêu biểu
    grades_a = [r["grade"] for r in results_a]
    grades_b = [r["grade"] for r in results_b]

    metrics = [
        ("Đúng quy đổi size", "size_accuracy"),
        ("Đúng thương hiệu / giá / size lọc", "filter_accuracy"),
        ("Không bịa sản phẩm ngoài MongoDB", "no_hallucinated_product"),
        ("Không bịa tồn kho", "no_hallucinated_stock"),
        ("Đúng chính sách FAQ", "faq_accuracy"),
        ("Từ chối đúng khi ngoài phạm vi", "out_of_scope_refusal"),
        ("Đạt toàn diện theo câu (Overall Pass)", "passed"),
    ]

    lines = [
        "# Kết quả thực nghiệm đánh giá 50 câu hỏi RAG Chatbot NaSneaker",
        "",
        f"- Tổng số câu hỏi: **{len(questions)}** (6 nhóm: 10 đo size, 12 lọc hãng+giá+size, 8 loại giày/dáng chân, 8 giá/tồn kho 1 mẫu, 7 FAQ/chính sách, 5 ngoài phạm vi/không có)",
        f"- Dữ liệu đối chiếu: MongoDB Atlas live (`total={len(all_products)}`, `active={len(active_products)}`, `paused={len(paused_products)}`)",
        f"- Thời gian chạy Cấu hình A (`ShoeAgent :9405/consult`): **{elapsed_a}s** (TB {round(elapsed_a/len(questions), 2)}s/câu)",
        f"- Thời gian chạy Cấu hình B (`LLM + RAG thuần`): **{elapsed_b}s** (TB {round(elapsed_b/len(questions), 2)}s/câu)",
        "",
        "## Bảng so sánh tỷ lệ đạt (%)",
        "",
        "| Tiêu chí | Cấu hình A (ShoeAgent hiện tại) | Cấu hình B (LLM + RAG thuần) |",
        "|---|---:|---:|",
    ]
    for label, key in metrics:
        oa, na, pa = _pct(grades_a, key)
        ob, nb, pb = _pct(grades_b, key)
        lines.append(f"| {label} | {pa}% ({oa}/{na}) | {pb}% ({ob}/{nb}) |")

    lines.append("")
    lines.append("## 5 lỗi tiêu biểu mỗi cấu hình")
    for cfg_name, res_list in [("Cấu hình A (ShoeAgent hiện tại)", results_a), ("Cấu hình B (LLM + RAG thuần)", results_b)]:
        lines.append("")
        lines.append(f"### {cfg_name}")
        fails = [r for r in res_list if not r["grade"]["passed"]]
        if not fails:
            lines.append("- Không có lỗi nào trong 50 câu.")
        else:
            for r in fails[:5]:
                it = r["item"]
                reply_short = r["reply"].replace("\n", " ")[:220]
                lines.append(f"- **{it['id']}** (`{it['group']}`): *\"{it['message']}\"* -> Lý do: {r['grade']['reason']} | Trả lời: \"{reply_short}...\"")

    summary_md = "\n".join(lines) + "\n"
    with open(SUMMARY_OUT_PATH, "w", encoding="utf-8") as f:
        f.write(summary_md)

    print("\n" + summary_md)
    print(f"Exported CSV: {CSV_OUT_PATH}")
    print(f"Exported Summary: {SUMMARY_OUT_PATH}")


if __name__ == "__main__":
    main()
