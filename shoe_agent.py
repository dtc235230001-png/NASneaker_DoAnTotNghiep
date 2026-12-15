#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
=============================================================================
HỆ THỐNG AGENT TƯ VẤN SNEAKER - NASNEAKER (shoe_agent.py)
Backend Core: RAG + Tool Calling (OpenAI Function Calling)
=============================================================================
1. Pipeline RAG:
   - Truy vấn Top 10 tài liệu từ Qdrant (nasneaker_knowledge_base).
   - Reranking qua model 'qwen3-reranker-0.6b:5090' lấy Top 3 tài liệu sát nghĩa nhất.
2. Tool Calling:
   - Tool `check_product_inventory(product_name, size)` tra cứu tồn kho, giá bán thời gian thực
     kết nối dữ liệu live từ hệ thống shop NaSneaker (MongoDB/API) kèm fallback mẫu.
3. Điều phối qua 'qwen3.8-flash:plan':
   - Tư vấn size theo phom chân (bè ngang >100mm, mu dày, chân chuẩn).
   - Giải thích chính sách (đồng kiểm xỏ thử khi nhận COD, đổi size 7 ngày).
   - Tự động kích hoạt Tool Calling khi khách hỏi giá bán / tình trạng tồn kho.
4. Tích hợp Microservice HTTP (cổng 9405):
   - Cung cấp endpoint POST /consult cho backend Express (apps/api) kết nối thời gian thực.
=============================================================================
"""

import os
import sys
import json
import time
import asyncio
import argparse
import logging
import threading
from concurrent.futures import ThreadPoolExecutor
from typing import List, Dict, Any, Optional
import urllib.request
import urllib.parse
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn

import httpx
from openai import OpenAI
from qdrant_client import QdrantClient

from product_rag import (
    COLLECTION_PRODUCTS,
    FAQ_KEYWORDS,
    analyze_user_query,
    fetch_live_products,
    get_cached_embedding,
    retrieve_and_filter_products,
    sync_products_to_qdrant,
    sync_single_product_to_qdrant,
    format_no_match_message,
)

# -----------------------------------------------------------------------------
# CẤU HÌNH LOGGING
# -----------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stderr)]
)
logger = logging.getLogger("ShoeAgent")


# -----------------------------------------------------------------------------
# 1. ĐỌC CẤU HÌNH BIẾN MÔI TRƯỜNG (.env)
# -----------------------------------------------------------------------------
def load_env_file(env_path: str = ".env") -> Dict[str, str]:
    env_vars = {}
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if "=" in line:
                    k, v = line.split("=", 1)
                    k = k.strip()
                    v = v.strip().strip("'\"")
                    env_vars[k] = v
                    if k not in os.environ:
                        os.environ[k] = v
    return env_vars


# -----------------------------------------------------------------------------
# 2. TRA CỨU TỒN KHO THỜI GIAN THỰC TỪ BACKEND API (KHÔNG DÙNG DỮ LIỆU MẪU GIẢ)
# -----------------------------------------------------------------------------
def check_product_inventory(product_name: str, size: Optional[int] = None) -> Dict[str, Any]:
    """
    Tool function: Tra cứu giá bán và số lượng tồn kho theo thời gian thực qua Express API (/api/products).
    Không sử dụng dữ liệu mẫu giả lập nếu API lỗi hoặc không có sản phẩm.
    """
    logger.info(f"[Tool Execution] check_product_inventory(product_name='{product_name}', size={size})")
    clean_pname = (product_name or "").strip().lower()
    if not clean_pname:
        return {"found": False, "message": "Chưa có tên sản phẩm để tra cứu."}

    api_base = os.environ.get("NASNEAKER_API_BASE", "http://127.0.0.1:9400").rstrip("/")
    try:
        req = urllib.request.Request(
            f"{api_base}/api/products?q={urllib.parse.quote(clean_pname)}",
            headers={"User-Agent": "NaSneaker-Agent/1.0"}
        )
        with urllib.request.urlopen(req, timeout=2.5) as resp:
            if resp.status != 200:
                return {"found": False, "error": f"HTTP {resp.status}", "message": "Không thể kết nối API sản phẩm."}
            data = json.loads(resp.read().decode("utf-8"))
            if isinstance(data, list) and len(data) > 0:
                matched = None
                for prod in data:
                    p_low = prod.get("name", "").lower()
                    if clean_pname in p_low or any(w in p_low for w in clean_pname.split() if len(w) > 2):
                        matched = prod
                        break
                if not matched:
                    for prod in data:
                        if prod.get("brand", "").lower() in clean_pname:
                            matched = prod
                            break

                if matched:
                    p_name = matched.get("name", product_name)
                    p_price = matched.get("price", 0)
                    p_formatted_price = f"{p_price:,.0f}đ".replace(",", ".")
                    sizes_list = matched.get("sizes", [])

                    sizes_stock_map: Dict[int, int] = {}
                    for s_item in sizes_list:
                        if isinstance(s_item, dict) and s_item.get("size") is not None:
                            s_val = int(s_item.get("size", 0))
                            s_stk = int(s_item.get("stock", 0))
                            sizes_stock_map[s_val] = max(0, s_stk)

                    available_sizes = sorted([s for s, stk in sizes_stock_map.items() if stk > 0])

                    if size is not None:
                        size_num = int(size)
                        stk_for_size = sizes_stock_map.get(size_num, 0)
                        status_str = (
                            f"Còn hàng ({stk_for_size} đôi size {size_num})"
                            if stk_for_size > 0
                            else f"Tạm hết size {size_num}"
                        )
                        return {
                            "found": True,
                            "product_name": p_name,
                            "price": p_price,
                            "formatted_price": p_formatted_price,
                            "requested_size": size_num,
                            "stock": stk_for_size,
                            "status": status_str,
                            "available_sizes": available_sizes,
                            "fit_type": matched.get("fit_type", ""),
                            "suitable_foot_shape": matched.get("suitable_foot_shape", ""),
                        }
                    return {
                        "found": True,
                        "product_name": p_name,
                        "price": p_price,
                        "formatted_price": p_formatted_price,
                        "status": "Còn hàng" if available_sizes else "Tạm hết hàng",
                        "available_sizes": available_sizes,
                        "fit_type": matched.get("fit_type", ""),
                        "suitable_foot_shape": matched.get("suitable_foot_shape", ""),
                    }
    except Exception as e:
        logger.error(f"Lỗi truy vấn API tồn kho thực tế: {e}")
        return {
            "found": False,
            "error": str(e),
            "message": "Không thể kết nối cơ sở dữ liệu sản phẩm để kiểm tra tồn kho lúc này."
        }

    return {
        "found": False,
        "product_name": product_name,
        "message": f"Không tìm thấy sản phẩm '{product_name}' đang kinh doanh trong cơ sở dữ liệu."
    }


# -----------------------------------------------------------------------------
# 3. ĐỊNH NGHĨA TOOL SCHEMA THEO CHUẨN OPENAI FUNCTION CALLING
# -----------------------------------------------------------------------------
AGENT_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "check_product_inventory",
            "description": "Tra cứu thông tin giá bán và số lượng tồn kho theo thời gian thực của các mẫu giày thể thao và kích cỡ size tại shop NaSneaker.",
            "parameters": {
                "type": "object",
                "properties": {
                    "product_name": {
                        "type": "string",
                        "description": "Tên dòng giày hoặc mẫu giày khách đang hỏi (ví dụ: 'Nike Air Force 1', 'AF1', 'Dunk Low Panda', 'New Balance 530', 'Samba OG', 'Jordan 1 Low', 'Vans')."
                    },
                    "size": {
                        "type": "integer",
                        "description": "Kích cỡ size giày EU cụ thể mà khách cần hỏi tồn kho (ví dụ: 38, 39, 40, 41, 42, 43, 44)."
                    }
                },
                "required": ["product_name"]
            }
        }
    }
]


# -----------------------------------------------------------------------------
# 4. CLASS ĐIỀU PHỐI SHOE AGENT (RAG + TOOL CALLING)
# -----------------------------------------------------------------------------
class ShoeAgent:
    def __init__(
        self,
        base_url: Optional[str] = None,
        api_key: Optional[str] = None,
        embedding_model: Optional[str] = None,
        reranker_model: Optional[str] = None,
        llm_model: Optional[str] = None,
        qdrant_path: str = "./qdrant_data",
        collection_name: str = "nasneaker_knowledge_base"
    ):
        load_env_file(".env")
        self.base_url = (base_url or os.environ.get("BASE_URL", "https://ai.expsolution.io/v1")).rstrip("/")
        self.api_key = api_key or os.environ.get("API_KEY", "YOUR_API_KEY")
        self.embedding_model = embedding_model or os.environ.get("EMBEDDING_MODEL", "vietnamese-embedding:5090")
        self.reranker_model = reranker_model or os.environ.get("RERANKER_MODEL", "qwen3-reranker-0.6b:5090")
        self.llm_model = llm_model or os.environ.get("LLM_MODEL", "qwen3.8-flash:plan")

        self.collection_name = collection_name
        self.product_collection_name = COLLECTION_PRODUCTS
        self.qdrant_path = qdrant_path
        self.qdrant_lock = threading.Lock()
        self.executor = ThreadPoolExecutor(max_workers=8, thread_name_prefix="shoe-rag")

        self.openai_client = OpenAI(base_url=self.base_url, api_key=self.api_key)
        self.http_client = httpx.Client(
            timeout=15.0,
            limits=httpx.Limits(max_connections=20, max_keepalive_connections=10),
        )

        try:
            self.qdrant_client = QdrantClient(path=self.qdrant_path)
        except Exception as e:
            logger.warning(f"Lỗi khởi tạo QdrantClient tại {self.qdrant_path}: {e}")
            self.qdrant_client = None

    def sync_products(self) -> Dict[str, Any]:
        if not self.qdrant_client:
            return {"success": False, "error": "QdrantClient chưa sẵn sàng"}
        with self.qdrant_lock:
            return sync_products_to_qdrant(
                qdrant_client=self.qdrant_client,
                openai_client=self.openai_client,
                embedding_model=self.embedding_model,
                collection_name=self.product_collection_name,
            )

    def sync_single_product(self, product: Optional[Dict[str, Any]] = None, product_id: Optional[str] = None, action: str = "upsert") -> Dict[str, Any]:
        if not self.qdrant_client:
            return {"success": False, "error": "QdrantClient chưa sẵn sàng"}
        with self.qdrant_lock:
            return sync_single_product_to_qdrant(
                qdrant_client=self.qdrant_client,
                openai_client=self.openai_client,
                embedding_model=self.embedding_model,
                product=product,
                product_id=product_id,
                action=action,
                collection_name=self.product_collection_name,
            )

    def search_products(self, message: str, foot_length: Optional[float] = None, foot_width: Optional[float] = None) -> Dict[str, Any]:
        parsed = analyze_user_query(message, foot_length, foot_width)
        result = retrieve_and_filter_products(
            qdrant_client=self.qdrant_client,
            openai_client=self.openai_client,
            http_client=self.http_client,
            base_url=self.base_url,
            api_key=self.api_key,
            embedding_model=self.embedding_model,
            reranker_model=self.reranker_model,
            parsed_query=parsed,
            collection_name=self.product_collection_name,
            qdrant_lock=self.qdrant_lock,
        )
        return {"parsed": parsed, "result": result}

    def close(self):
        if self.qdrant_client:
            try:
                self.qdrant_client.close()
            except Exception:
                pass
        try:
            self.http_client.close()
        except Exception:
            pass
        try:
            self.executor.shutdown(wait=False)
        except Exception:
            pass

    def retrieve_rag_context(
        self,
        query: str,
        precomputed_vector: Optional[List[float]] = None,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        """Truy xuất Top 5 từ Qdrant -> Rerank Top 3 tài liệu sát nghĩa nhất."""
        if not self.qdrant_client:
            return []

        try:
            # 1. Embedding câu hỏi (tái sử dụng cache nếu có)
            q_vector = (
                precomputed_vector
                if precomputed_vector is not None
                else get_cached_embedding(self.openai_client, self.embedding_model, query)
            )

            # 2. Vector search toàn bộ KB cục bộ (<2ms) -> ưu tiên khớp từ khóa FAQ/chính sách rồi đưa Top 5 qua Reranker
            local_limit = max(120, top_k)
            with self.qdrant_lock:
                try:
                    search_res = self.qdrant_client.search(
                        collection_name=self.collection_name,
                        query_vector=q_vector,
                        limit=local_limit
                    )
                except AttributeError:
                    search_res = self.qdrant_client.query_points(
                        collection_name=self.collection_name,
                        query=q_vector,
                        limit=local_limit
                    ).points

            q_lower = query.lower()
            matched_faq_kws = [kw for kw in FAQ_KEYWORDS if kw in q_lower]
            if "thử" in q_lower and "thử" not in matched_faq_kws:
                matched_faq_kws.append("thử")
            q_tokens = [w for w in q_lower.split() if len(w) >= 2]
            scored_docs = []
            for item in search_res:
                payload = getattr(item, "payload", {})
                content = payload.get("content", "")
                if content:
                    title = payload.get("title", "")
                    haystack = f"{title} {content}".lower()
                    faq_kw_hits = sum(1 for kw in matched_faq_kws if kw in haystack)
                    kw_hits = sum(1 for t in q_tokens if t in haystack)
                    vec_score = float(getattr(item, "score", 0.0))
                    scored_docs.append((
                        faq_kw_hits,
                        kw_hits,
                        vec_score,
                        {
                            "content": content,
                            "title": title,
                            "category": payload.get("category", ""),
                            "source": payload.get("source", ""),
                            "_faq_kw_hits": faq_kw_hits,
                        }
                    ))

            scored_docs.sort(key=lambda x: (x[0], x[1], x[2]), reverse=True)
            candidate_docs = [entry[3] for entry in scored_docs[:top_k]]

            if not candidate_docs:
                return []

            if len(candidate_docs) <= 3:
                return candidate_docs

            # 3. Reranking Top 5 -> lấy Top 3 qua endpoint /rerank (giữ ít nhất 1 doc khớp từ khóa chính sách nếu có)
            try:
                rerank_url = f"{self.base_url}/rerank"
                headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
                payload = {
                    "model": self.reranker_model,
                    "query": query,
                    "documents": [d["content"] for d in candidate_docs]
                }
                r = self.http_client.post(rerank_url, headers=headers, json=payload)
                if r.status_code == 200:
                    rerank_results = r.json().get("results", [])
                    sorted_res = sorted(rerank_results, key=lambda x: x.get("relevance_score", 0), reverse=True)
                    top3 = []
                    used_indices = set()
                    if candidate_docs[0].get("_faq_kw_hits", 0) > 0:
                        top3.append(candidate_docs[0])
                        used_indices.add(0)
                    for item in sorted_res:
                        if len(top3) >= 3:
                            break
                        idx = item.get("index")
                        if idx in used_indices:
                            continue
                        used_indices.add(idx)
                        doc = candidate_docs[idx]
                        doc["rerank_score"] = float(item.get("relevance_score", 0))
                        top3.append(doc)
                    return top3
            except Exception as rerank_err:
                logger.warning(f"Reranker gặp sự cố: {rerank_err}. Dùng Top 3 từ Vector Search.")

            return candidate_docs[:3]

        except Exception as e:
            logger.error(f"Lỗi quy trình RAG: {e}")
            return []

    def _parallel_pre_retrieve(
        self,
        clean_msg: str,
        query_for_rag: str,
        parsed_query: Dict[str, Any],
    ):
        """Chạy song song Embedding/Cache + MongoDB live API + Qdrant FAQ/Product + Rerank."""
        intent = parsed_query["intent"]

        async def _run():
            loop = asyncio.get_running_loop()

            async def _get_vec():
                return await loop.run_in_executor(
                    self.executor,
                    get_cached_embedding,
                    self.openai_client,
                    self.embedding_model,
                    clean_msg,
                )

            async def _get_live():
                if intent not in ("product_search", "hybrid"):
                    return (None, None)
                return await loop.run_in_executor(
                    self.executor,
                    lambda: fetch_live_products(include_paused=True, timeout=3.0),
                )

            q_vector, (live_products, db_err) = await asyncio.gather(_get_vec(), _get_live())

            async def _get_faq():
                if intent not in ("faq", "hybrid"):
                    return []
                return await loop.run_in_executor(
                    self.executor,
                    lambda: self.retrieve_rag_context(
                        query_for_rag,
                        precomputed_vector=q_vector,
                        top_k=5,
                    ),
                )

            async def _get_products():
                if intent not in ("product_search", "hybrid"):
                    return None
                if db_err or live_products is None:
                    return {
                        "status": "error",
                        "error_message": db_err or "Không thể kết nối dữ liệu sản phẩm từ MongoDB.",
                        "filters_applied": {
                            "brand": parsed_query.get("brand"),
                            "min_price": parsed_query.get("min_price"),
                            "max_price": parsed_query.get("max_price"),
                            "size": parsed_query.get("requested_size"),
                            "size_source": parsed_query.get("size_source"),
                            "require_in_stock": True,
                            "require_active": True,
                        },
                        "products": [],
                    }
                return await loop.run_in_executor(
                    self.executor,
                    lambda: retrieve_and_filter_products(
                        qdrant_client=self.qdrant_client,
                        openai_client=self.openai_client,
                        http_client=self.http_client,
                        base_url=self.base_url,
                        api_key=self.api_key,
                        embedding_model=self.embedding_model,
                        reranker_model=self.reranker_model,
                        parsed_query=parsed_query,
                        collection_name=self.product_collection_name,
                        max_results=3,
                        rerank_top_k=5,
                        qdrant_lock=self.qdrant_lock,
                        precomputed_vector=q_vector,
                        preloaded_live_products=live_products,
                    ),
                )

            return await asyncio.gather(_get_faq(), _get_products())

        return asyncio.run(_run())

    def consult_stream(
        self,
        message: str,
        foot_length: Optional[float] = None,
        foot_width: Optional[float] = None,
        history: Optional[List[Dict[str, str]]] = None
    ):
        """
        Generator stream các chunk trả lời qua SSE trong 1 lượt gọi LLM duy nhất.
        Tất cả bước truy xuất Qdrant FAQ / Sản phẩm / MongoDB live chạy song song trước khi gọi LLM.
        """
        clean_msg = message.strip()

        foot_notes = []
        if foot_length is not None:
            foot_notes.append(f"Chiều dài chân: {foot_length}cm")
        if foot_width is not None:
            w_str = f"{foot_width}mm" if foot_width > 30 else f"{foot_width}cm"
            foot_notes.append(f"Bề ngang chân: {w_str}")

        query_for_rag = clean_msg
        if foot_notes:
            query_for_rag = f"{clean_msg} [{' | '.join(foot_notes)}]"

        # 0. Phân tích ý định & trích xuất điều kiện lọc có cấu trúc (0ms)
        parsed_query = analyze_user_query(clean_msg, foot_length, foot_width)
        intent = parsed_query["intent"]

        # 1 & 2. Truy xuất song song Embedding (cache) + MongoDB live + Qdrant + Rerank (top_k=5 -> top 3)
        top3_docs, product_result = self._parallel_pre_retrieve(
            clean_msg=clean_msg,
            query_for_rag=query_for_rag,
            parsed_query=parsed_query,
        )
        context_str = "\n".join([f"- {d.get('title', '')}: {d.get('content', '')}" for d in top3_docs])

        filtered_products: List[Dict[str, Any]] = []
        filters_applied: Dict[str, Any] = {}
        retrieval_status = "skipped"
        tools_called: List[Dict[str, Any]] = []

        if intent in ("product_search", "hybrid") and product_result is not None:
            retrieval_status = product_result["status"]
            filtered_products = product_result.get("products", [])[:3]
            filters_applied = product_result.get("filters_applied", {})
            tools_called.append({"name": "product_rag_filter", "args": filters_applied})
            yield {"type": "tool_call", "name": "product_rag_filter", "args": filters_applied}

        yield {
            "type": "meta",
            "intent": intent,
            "rag_docs_count": len(top3_docs),
            "rag_docs": top3_docs,
            "retrieval_status": retrieval_status,
            "filters_applied": filters_applied,
            "filtered_products_count": len(filtered_products),
            "filtered_products": filtered_products,
        }

        def _stream_text_immediate(text: str):
            yield {"type": "content", "delta": text}

        # Xử lý minh bạch khi tìm sản phẩm gặp lỗi hoặc 0 kết quả (không để LLM tự bịa)
        if intent == "product_search" and product_result is not None:
            if retrieval_status == "error":
                err_reply = (
                    f"Dạ hiện tại hệ thống tra cứu sản phẩm đang gặp sự cố ({product_result.get('error_message', 'lỗi kết nối')}). "
                    f"Shop chưa thể kiểm tra chính xác giá bán và tồn kho lúc này, bạn vui lòng thử lại sau nhé!"
                )
                for ev in _stream_text_immediate(err_reply):
                    yield ev
                yield {
                    "type": "done",
                    "reply": err_reply,
                    "intent": intent,
                    "retrieval_status": retrieval_status,
                    "filters_applied": filters_applied,
                    "filtered_products": [],
                    "tools_called": tools_called,
                    "rag_docs_count": len(top3_docs),
                }
                return

            if retrieval_status == "empty":
                empty_reply = format_no_match_message(filters_applied)
                for ev in _stream_text_immediate(empty_reply):
                    yield ev
                yield {
                    "type": "done",
                    "reply": empty_reply,
                    "intent": intent,
                    "retrieval_status": retrieval_status,
                    "filters_applied": filters_applied,
                    "filtered_products": [],
                    "tools_called": tools_called,
                    "rag_docs_count": len(top3_docs),
                }
                return

        if intent == "hybrid" and retrieval_status == "error" and not top3_docs:
            err_reply = (
                f"Dạ hiện tại hệ thống tra cứu dữ liệu đang gặp sự cố ({(product_result or {}).get('error_message', 'lỗi kết nối')}). "
                f"Bạn vui lòng thử lại sau ít phút nhé!"
            )
            for ev in _stream_text_immediate(err_reply):
                yield ev
            yield {
                "type": "done",
                "reply": err_reply,
                "intent": intent,
                "retrieval_status": retrieval_status,
                "filters_applied": filters_applied,
                "filtered_products": [],
                "tools_called": tools_called,
                "rag_docs_count": 0,
            }
            return

        # 3. System Prompt tinh gọn để sinh câu trả lời trực diện, tối đa 3 mẫu + giải thích size ngắn gọn
        system_prompt = (
            "Bạn là Tư vấn viên NaSneaker.\n"
            "QUY TẮC:\n"
            "- Trả lời THẬT NGẮN GỌN, TRỰC DIỆN trong 2–3 câu (tối đa ~60 từ, gợi ý tối đa 3 mẫu nếu có sản phẩm); không lan man hotline/địa chỉ trừ khi khách hỏi.\n"
            "- CHỈ dùng tên, giá bán, size, tồn kho trong [SẢN PHẨM ĐÃ LỌC] và chính sách trong [FAQ THAM KHẢO]. Tuyệt đối KHÔNG tự bịa sản phẩm/giá/tồn kho hoặc chính sách.\n"
            "- Nếu khách hỏi 1 mẫu cụ thể không có trong danh sách đã lọc, báo rõ chưa đáp ứng điều kiện trước khi gợi ý mẫu thay thế trong danh sách.\n"
            "- Quy đổi size NaSneaker: <=22.5cm->36; <=23.0->37; <=23.8->38; <=24.5->39; <=25.0->40; <=25.8->41; <=26.5->42; <=27.2->43; >27.2->44. Chân bè (>=100mm / >=10cm) cân nhắc tăng 0.5–1 size với mẫu ôm; Air Force 1 form rộng đi đúng size hoặc giữ thoải mái.\n"
            "- Xưng 'shop' và 'bạn'."
        )

        chat_messages = [{"role": "system", "content": system_prompt}]

        if history and isinstance(history, list):
            for h in history[-3:]:
                r = "user" if h.get("role") == "user" else "assistant"
                chat_messages.append({"role": r, "content": h.get("content", "")})

        user_content = f"Khách hỏi: {clean_msg}"
        if foot_notes:
            user_content += f"\n(Số đo chân: {', '.join(foot_notes)})"
        if filters_applied.get("size") is not None:
            user_content += f"\n(Size EU quy đổi chuẩn từ bảng hệ thống: EU {filters_applied['size']})"
        if context_str:
            user_content += f"\n[FAQ THAM KHẢO]:\n{context_str}"

        if intent in ("product_search", "hybrid") and product_result is not None:
            if retrieval_status == "ok" and filtered_products:
                lines = []
                for idx, p in enumerate(filtered_products[:3], 1):
                    sz_desc = ", ".join([f"EU {s['size']} ({s['stock']})" for s in p.get("available_sizes", [])])
                    req_info = (
                        f" | EU {p['requested_size']} còn {p['requested_size_stock']} đôi"
                        if p.get("requested_size") is not None
                        else ""
                    )
                    lines.append(
                        f"{idx}. {p['name']} ({p['brand']}) | {p['formatted_price']}{req_info} | "
                        f"Size: [{sz_desc}] | Form: {p.get('fit_type') or 'Chuẩn'} | Hợp: {p.get('suitable_foot_shape') or 'Đa số'}"
                    )
                user_content += "\n[SẢN PHẨM ĐÃ LỌC (DỮ LIỆU THẬT)]:\n" + "\n".join(lines)
            elif retrieval_status == "empty":
                user_content += f"\n[SẢN PHẨM]: Không có mẫu khớp điều kiện ({format_no_match_message(filters_applied)})."
            elif retrieval_status == "error":
                user_content += f"\n[SẢN PHẨM]: Lỗi tra cứu ({product_result.get('error_message')}). Không tự bịa sản phẩm."

        chat_messages.append({"role": "user", "content": user_content})

        # 4. Một lượt gọi LLM Streaming duy nhất cho mọi nhánh (tắt thinking để giảm TTFT xuống < 1s)
        final_reply = ""
        try:
            stream_resp = self.openai_client.chat.completions.create(
                model=self.llm_model,
                messages=chat_messages,
                temperature=0.2,
                max_tokens=400,
                stream=True,
                extra_body={"enable_thinking": False},
            )
            for chunk in stream_resp:
                if chunk.choices and len(chunk.choices) > 0:
                    delta = chunk.choices[0].delta.content or ""
                    if delta:
                        final_reply += delta
                        yield {"type": "content", "delta": delta}

            if not final_reply.strip():
                if retrieval_status == "ok" and filtered_products:
                    top_p = filtered_products[0]
                    final_reply = (
                        f"Dạ shop gợi ý mẫu {top_p['name']} ({top_p['brand']}) giá {top_p['formatted_price']} "
                        f"đang còn hàng size {', '.join('EU ' + str(s['size']) for s in top_p['available_sizes'][:5])} ạ."
                    )
                else:
                    final_reply = "Dạ NaSneaker chưa nhận được nội dung phản hồi rõ ràng. Bạn vui lòng đặt lại câu hỏi cụ thể giúp shop nhé!"
                yield {"type": "content", "delta": final_reply}

        except Exception as e:
            logger.error(f"Lỗi khi điều phối qua LLM: {e}")
            if not final_reply:
                if retrieval_status == "ok" and filtered_products:
                    top_names = ", ".join(f"{p['name']} ({p['formatted_price']})" for p in filtered_products[:3])
                    final_reply = f"Dạ hệ thống tìm thấy các mẫu phù hợp trong kho: {top_names}. Bạn muốn xem chi tiết đôi nào để shop kiểm tra thêm ạ?"
                else:
                    final_reply = "Dạ trợ lý AI đang tạm gián đoạn kết nối. Bạn vui lòng thử lại sau hoặc nhắn Zalo 0368961237 để shop hỗ trợ nhé!"
                yield {"type": "content", "delta": final_reply}

        yield {
            "type": "done",
            "reply": final_reply,
            "intent": intent,
            "retrieval_status": retrieval_status,
            "filters_applied": filters_applied,
            "filtered_products": filtered_products,
            "tools_called": tools_called,
            "rag_docs_count": len(top3_docs),
        }

    def consult(
        self,
        message: str,
        foot_length: Optional[float] = None,
        foot_width: Optional[float] = None,
        history: Optional[List[Dict[str, str]]] = None
    ) -> Dict[str, Any]:
        """
        Nhận thông điệp của khách, trả về kết quả hoàn chỉnh (non-streaming tương thích).
        """
        final_reply = ""
        tools_called = []
        rag_docs = []
        intent = "faq"
        retrieval_status = "skipped"
        filters_applied: Dict[str, Any] = {}
        filtered_products: List[Dict[str, Any]] = []

        for event in self.consult_stream(message, foot_length, foot_width, history):
            if event.get("type") == "content":
                final_reply += event.get("delta", "")
            elif event.get("type") == "tool_call":
                tools_called.append({"name": event.get("name"), "args": event.get("args")})
            elif event.get("type") == "meta":
                rag_docs = event.get("rag_docs", [])
                intent = event.get("intent", intent)
                retrieval_status = event.get("retrieval_status", retrieval_status)
                filters_applied = event.get("filters_applied", {})
                filtered_products = event.get("filtered_products", [])
            elif event.get("type") == "done":
                if event.get("reply"):
                    final_reply = event.get("reply")

        return {
            "reply": final_reply,
            "intent": intent,
            "retrieval_status": retrieval_status,
            "filters_applied": filters_applied,
            "filtered_products": filtered_products,
            "tools_called": tools_called,
            "rag_docs_count": len(rag_docs),
            "rag_docs": rag_docs
        }


# -----------------------------------------------------------------------------
# 5. MICROSERVICE HTTP HANDLER (CHO PHÉP BACKEND NODE.JS GỌI TRỰC TIẾP QUA PORT 9405)
# -----------------------------------------------------------------------------
_agent_instance: Optional[ShoeAgent] = None

def get_agent() -> ShoeAgent:
    global _agent_instance
    if _agent_instance is None:
        _agent_instance = ShoeAgent()
    return _agent_instance


class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    """Xử lý đồng thời nhiều request tới ShoeAgent."""
    daemon_threads = True


class ShoeAgentHTTPHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Giảm ồn console, chỉ log lỗi
        if "400" in format or "500" in format:
            logger.warning("%s - - [%s] %s\n" % (self.address_string(), self.log_date_time_string(), format % args))

    def do_GET(self):
        if self.path == "/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status":"ok","service":"shoe_agent"}\n')
        else:
            self.send_response(404)
            self.end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_POST(self):
        if self.path in ("/consult_stream", "/api/chat/stream"):
            try:
                content_len = int(self.headers.get("Content-Length", 0))
                body_bytes = self.rfile.read(content_len)
                body = json.loads(body_bytes.decode("utf-8"))

                message = body.get("message", "")
                foot_ctx = body.get("footContext") or {}
                foot_length = body.get("foot_length")
                if foot_length is None and isinstance(foot_ctx, dict):
                    foot_length = foot_ctx.get("foot_length") if foot_ctx.get("foot_length") is not None else foot_ctx.get("length_cm")
                foot_width = body.get("foot_width")
                if foot_width is None and isinstance(foot_ctx, dict):
                    foot_width = foot_ctx.get("foot_width") if foot_ctx.get("foot_width") is not None else foot_ctx.get("width_cm")
                history = body.get("history")

                if foot_length is not None:
                    try:
                        foot_length = float(foot_length)
                    except (ValueError, TypeError):
                        foot_length = None

                if foot_width is not None:
                    try:
                        foot_width = float(foot_width)
                    except (ValueError, TypeError):
                        foot_width = None

                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                self.send_header("Cache-Control", "no-cache, no-transform")
                self.send_header("Connection", "close")
                self.send_header("X-Accel-Buffering", "no")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()

                agent = get_agent()
                for event in agent.consult_stream(
                    message=message,
                    foot_length=foot_length,
                    foot_width=foot_width,
                    history=history
                ):
                    event_str = f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
                    self.wfile.write(event_str.encode("utf-8"))
                    self.wfile.flush()

                self.wfile.write(b"data: [DONE]\n\n")
                self.wfile.flush()
                self.close_connection = True

            except Exception as e:
                logger.error(f"Lỗi xử lý POST /consult_stream: {e}")
                try:
                    err_event = f"data: {json.dumps({'type': 'error', 'error': str(e)}, ensure_ascii=False)}\n\n"
                    self.wfile.write(err_event.encode("utf-8"))
                    self.wfile.flush()
                except Exception:
                    pass

        elif self.path in ("/consult", "/api/chat/consult"):
            try:
                content_len = int(self.headers.get("Content-Length", 0))
                body_bytes = self.rfile.read(content_len)
                body = json.loads(body_bytes.decode("utf-8"))

                message = body.get("message", "")
                foot_ctx = body.get("footContext") or {}
                foot_length = body.get("foot_length")
                if foot_length is None and isinstance(foot_ctx, dict):
                    foot_length = foot_ctx.get("foot_length") if foot_ctx.get("foot_length") is not None else foot_ctx.get("length_cm")
                foot_width = body.get("foot_width")
                if foot_width is None and isinstance(foot_ctx, dict):
                    foot_width = foot_ctx.get("foot_width") if foot_ctx.get("foot_width") is not None else foot_ctx.get("width_cm")
                history = body.get("history")

                if foot_length is not None:
                    try:
                        foot_length = float(foot_length)
                    except (ValueError, TypeError):
                        foot_length = None

                if foot_width is not None:
                    try:
                        foot_width = float(foot_width)
                    except (ValueError, TypeError):
                        foot_width = None

                agent = get_agent()
                result = agent.consult(
                    message=message,
                    foot_length=foot_length,
                    foot_width=foot_width,
                    history=history
                )

                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                resp_json = json.dumps({"success": True, **result}, ensure_ascii=False)
                self.wfile.write(resp_json.encode("utf-8"))

            except Exception as e:
                logger.error(f"Lỗi xử lý POST /consult: {e}")
                self.send_response(500)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                err_json = json.dumps({"success": False, "error": str(e)}, ensure_ascii=False)
                self.wfile.write(err_json.encode("utf-8"))
        elif self.path == "/sync_products":
            try:
                agent = get_agent()
                res = agent.sync_products()
                code = 200 if res.get("success") else 500
                self.send_response(code)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps(res, ensure_ascii=False).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps({"success": False, "error": str(e)}, ensure_ascii=False).encode("utf-8"))
        elif self.path == "/sync_product":
            try:
                content_len = int(self.headers.get("Content-Length", 0))
                body = json.loads(self.rfile.read(content_len).decode("utf-8") or "{}")
                agent = get_agent()
                res = agent.sync_single_product(
                    product=body.get("product"),
                    product_id=body.get("product_id") or body.get("id"),
                    action=body.get("action", "upsert"),
                )
                code = 200 if res.get("success") else 400
                self.send_response(code)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps(res, ensure_ascii=False).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps({"success": False, "error": str(e)}, ensure_ascii=False).encode("utf-8"))
        elif self.path == "/search_products":
            try:
                content_len = int(self.headers.get("Content-Length", 0))
                body = json.loads(self.rfile.read(content_len).decode("utf-8") or "{}")
                agent = get_agent()
                res = agent.search_products(
                    message=body.get("message", ""),
                    foot_length=body.get("foot_length"),
                    foot_width=body.get("foot_width"),
                )
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps({"success": True, **res}, ensure_ascii=False).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps({"success": False, "error": str(e)}, ensure_ascii=False).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()


def run_server(port: int = 9405, host: str = "0.0.0.0"):
    logger.info(f"Đang khởi động ShoeAgent HTTP Service tại http://{host}:{port}...")
    # Khởi tạo sẵn agent để cache connection
    get_agent()
    server = ThreadedHTTPServer((host, port), ShoeAgentHTTPHandler)
    logger.info(f"ShoeAgent Service sẵn sàng lắng nghe kết nối tại port {port}!")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        logger.info("Đang tắt server...")
    finally:
        server.server_close()


# -----------------------------------------------------------------------------
# MAIN CLI CHO PHÉP KIỂM THỬ TRỰC TIẾP HOẶC KHỞI CHẠY SERVICE
# -----------------------------------------------------------------------------
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="NaSneaker Shoe Consulting Agent")
    parser.add_argument("--serve", action="store_true", help="Chạy ShoeAgent dưới dạng HTTP microservice (port 9405)")
    parser.add_argument("--port", type=int, default=9405, help="Port cho HTTP microservice (mặc định: 9405)")
    parser.add_argument("--query", "-q", type=str, help="Nội dung câu hỏi của khách hàng")
    parser.add_argument("--foot_length", type=float, default=None, help="Chiều dài bàn chân (cm)")
    parser.add_argument("--foot_width", type=float, default=None, help="Bề ngang bàn chân (mm)")
    parser.add_argument("--json", action="store_true", help="Trả về định dạng JSON thuần để tích hợp API")
    args = parser.parse_args()

    if args.serve:
        run_server(port=args.port)
    elif args.query:
        agent = get_agent()
        try:
            res = agent.consult(
                message=args.query,
                foot_length=args.foot_length,
                foot_width=args.foot_width
            )
            if args.json:
                print(json.dumps(res, ensure_ascii=False))
            else:
                print("\n" + "=" * 70)
                print(f"CÂU HỎI: {args.query}")
                if res["tools_called"]:
                    print(f"TOOLS ĐÃ GỌI: {res['tools_called']}")
                print("-" * 70)
                print(res["reply"])
                print("=" * 70)
        finally:
            agent.close()
    else:
        # Chạy kiểm thử tự động 3 kịch bản
        print("=" * 80)
        print("KIỂM THỬ ĐIỀU PHỐI SHOE AGENT (RAG + TOOL CALLING)")
        print("=" * 80)

        agent = get_agent()
        try:
            test_cases = [
                {
                    "title": "Kịch bản 1: Khách hỏi giá & tồn kho (Kích hoạt Tool check_product_inventory)",
                    "query": "Shop ơi đôi Nike Air Force 1 size 41 còn hàng không và giá bao nhiêu vậy?",
                    "foot_length": None,
                    "foot_width": None
                },
                {
                    "title": "Kịch bản 2: Khách hỏi tư vấn size chân bè & chính sách (Kích hoạt RAG tri thức)",
                    "query": "Chân tôi dài 24.5cm bè ngang 102mm thì đi Dunk Low hay AF1 êm hơn? Khi nhận có được xỏ thử chân không?",
                    "foot_length": 24.5,
                    "foot_width": 102.0
                }
            ]

            for tc in test_cases:
                print(f"\n>>> {tc['title']}")
                print(f"Câu hỏi: {tc['query']}")
                t0 = time.time()
                ans = agent.consult(tc["query"], tc["foot_length"], tc["foot_width"])
                print(f"Thời gian: {time.time() - t0:.2f}s")
                if ans["tools_called"]:
                    print(f"-> Tools đã kích hoạt: {ans['tools_called']}")
                print("-> Phản hồi của Agent:")
                print(ans["reply"])
                print("-" * 70)
        finally:
            agent.close()
