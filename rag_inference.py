#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
=============================================================================
HỆ THỐNG RAG 2 GIAI ĐOẠN - NASNEAKER
GIAI ĐOẠN 2: MODULE TRUY VẤN CHUẨN 5 BƯỚC (rag_inference.py)
=============================================================================
Quy trình 5 bước tuần tự:
1. Tiền xử lý (Preprocessing): Chuẩn hóa câu hỏi & ghép thông số bàn chân (dài, rộng, phom).
2. Embedding Query: Dùng model 'vietnamese-embedding:5090' chuyển thành vector.
3. Vector Search: Truy vấn Top 10 tài liệu gần nhất từ Qdrant (nasneaker_knowledge_base).
4. Reranking: Gửi Top 10 sang endpoint {BASE_URL}/rerank với 'qwen3-reranker-0.6b:5090', chọn Top 3.
5. Sinh phản hồi qua LLM: Đưa Top 3 tài liệu và System Prompt vào 'qwen3.8-flash:plan' tư vấn chuẩn xác.
=============================================================================
"""

import os
import sys
import time
import json
import logging
from typing import List, Dict, Any, Optional

import httpx
from openai import OpenAI
from qdrant_client import QdrantClient

# -----------------------------------------------------------------------------
# CẤU HÌNH LOGGING
# -----------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("RAG_Inference_Stage2")


# -----------------------------------------------------------------------------
# 1. ĐỌC CẤU HÌNH TỪ .ENV
# -----------------------------------------------------------------------------
def load_env_file(env_path: str = ".env") -> Dict[str, str]:
    """Đọc biến môi trường từ .env."""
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


class NaSneakerRAGPipeline:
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
        self.qdrant_path = qdrant_path

        # Khởi tạo OpenAI Client cho Embedding & Chat
        self.openai_client = OpenAI(
            base_url=self.base_url,
            api_key=self.api_key
        )

        # Khởi tạo Qdrant Client local
        logger.info(f"Kết nối Qdrant tại: {self.qdrant_path} (Collection: {self.collection_name})")
        self.qdrant_client = QdrantClient(path=self.qdrant_path)

        # Khởi tạo HTTP Client cho Reranker API
        self.http_client = httpx.Client(timeout=30.0)

    # -------------------------------------------------------------------------
    # BƯỚC 1: TIỀN XỬ LÝ (QUERY PREPROCESSING)
    # -------------------------------------------------------------------------
    def step1_preprocess(
        self,
        query: str,
        foot_length_cm: Optional[float] = None,
        foot_width_mm: Optional[float] = None,
        foot_shape: Optional[str] = None
    ) -> str:
        """
        Làm sạch khoảng trắng, chuẩn hóa câu hỏi và tích hợp thông số chân nếu có.
        """
        # Làm sạch câu hỏi
        clean_q = " ".join(query.strip().split())

        # Nếu có thông số bàn chân, làm giàu câu hỏi để tăng cường ngữ cảnh truy vấn
        foot_details = []
        if foot_length_cm is not None:
            foot_details.append(f"Chiều dài bàn chân: {foot_length_cm} cm")
        if foot_width_mm is not None:
            foot_details.append(f"Bề ngang bàn chân: {foot_width_mm} mm")
        if foot_shape:
            foot_details.append(f"Đặc điểm phom chân: {foot_shape}")

        if foot_details:
            enriched_q = f"{clean_q} [Thông số đo thực tế: {', '.join(foot_details)}]"
        else:
            enriched_q = clean_q

        return enriched_q

    # -------------------------------------------------------------------------
    # BƯỚC 2: EMBEDDING QUERY
    # -------------------------------------------------------------------------
    def step2_embed_query(self, processed_query: str) -> List[float]:
        """Dùng vietnamese-embedding:5090 mã hóa câu hỏi thành vector."""
        resp = self.openai_client.embeddings.create(
            model=self.embedding_model,
            input=[processed_query]
        )
        return resp.data[0].embedding

    # -------------------------------------------------------------------------
    # BƯỚC 3: VECTOR SEARCH (TOP 10 TÀI LIỆU TỪ QDRANT)
    # -------------------------------------------------------------------------
    def step3_vector_search(self, query_vector: List[float], top_k: int = 10) -> List[Dict[str, Any]]:
        """Tìm Top 10 tài liệu liên quan nhất từ Qdrant."""
        try:
            results = self.qdrant_client.search(
                collection_name=self.collection_name,
                query_vector=query_vector,
                limit=top_k
            )
        except AttributeError:
            results = self.qdrant_client.query_points(
                collection_name=self.collection_name,
                query=query_vector,
                limit=top_k
            ).points

        candidate_docs = []
        for rank, res in enumerate(results, 1):
            score = getattr(res, "score", 0.0)
            payload = getattr(res, "payload", {})
            candidate_docs.append({
                "rank": rank,
                "score": float(score),
                "id": payload.get("id", str(res.id)),
                "title": payload.get("title", ""),
                "category": payload.get("category", ""),
                "source": payload.get("source", ""),
                "source_file": payload.get("source_file", ""),
                "question": payload.get("question", ""),
                "answer": payload.get("answer", ""),
                "content": payload.get("content", "")
            })

        return candidate_docs

    # -------------------------------------------------------------------------
    # BƯỚC 4: RERANKING QUA ENDPOINT {BASE_URL}/rerank (CHỌN TOP 3)
    # -------------------------------------------------------------------------
    def step4_rerank(
        self,
        query: str,
        candidate_docs: List[Dict[str, Any]],
        top_n: int = 3
    ) -> List[Dict[str, Any]]:
        """
        Gửi Top 10 tài liệu sang endpoint {BASE_URL}/rerank với model
        qwen3-reranker-0.6b:5090 để chấm điểm lại và chọn Top 3 tài liệu sát nhất.
        """
        if not candidate_docs:
            return []

        doc_texts = [d["content"] for d in candidate_docs]
        rerank_url = f"{self.base_url}/rerank"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": self.reranker_model,
            "query": query,
            "documents": doc_texts
        }

        try:
            resp = self.http_client.post(rerank_url, headers=headers, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                results = data.get("results", [])
                # Sắp xếp kết quả theo relevance_score giảm dần
                sorted_results = sorted(results, key=lambda x: x.get("relevance_score", 0.0), reverse=True)

                reranked_docs = []
                for item in sorted_results[:top_n]:
                    idx = item.get("index")
                    rel_score = float(item.get("relevance_score", 0.0))
                    doc = dict(candidate_docs[idx])
                    doc["rerank_score"] = rel_score
                    reranked_docs.append(doc)

                return reranked_docs
            else:
                logger.warning(f"Rerank API trả mã lỗi {resp.status_code}: {resp.text}. Fallback sang Vector Score.")
        except Exception as e:
            logger.warning(f"Lỗi gọi Rerank API: {e}. Fallback sang Vector Score.")

        # Fallback: Lấy top_n tài liệu theo Vector Search Score
        fallback_docs = sorted(candidate_docs, key=lambda x: x["score"], reverse=True)[:top_n]
        for d in fallback_docs:
            d["rerank_score"] = d["score"]
        return fallback_docs

    # -------------------------------------------------------------------------
    # BƯỚC 5: SINH PHẢN HỒI QUA LLM (qwen3.8-flash:plan)
    # -------------------------------------------------------------------------
    def step5_generate_response(
        self,
        original_query: str,
        processed_query: str,
        top_docs: List[Dict[str, Any]]
    ) -> str:
        """
        Đưa Top 3 tài liệu và System Prompt vào qwen3.8-flash:plan để sinh lời khuyên
        tư vấn size giày và chính sách shop (đồng kiểm, xỏ thử, đổi size 7 ngày).
        """
        # Xây dựng ngữ cảnh tri thức
        context_parts = []
        for i, doc in enumerate(top_docs, 1):
            source_tag = doc.get("source_file", doc.get("source", "Tri thức NaSneaker"))
            context_parts.append(
                f"[Tài liệu {i}] (Nguồn: {source_tag} | Điểm liên quan: {doc.get('rerank_score', 0):.4f}):\n"
                f"{doc['content']}"
            )
        context_text = "\n\n".join(context_parts)

        # System Prompt chuyên nghiệp chuẩn nhân viên tư vấn NaSneaker
        system_prompt = (
            "Bạn là Chuyên viên Tư vấn & CSKH chính thức của Cửa hàng giày thể thao NaSneaker.\n"
            "Thông tin cửa hàng:\n"
            "- Showroom: Tổ dân phố Hữu Nghi, Phường Vân Hà, Tỉnh Bắc Ninh.\n"
            "- Hotline / Zalo: 0368961237.\n"
            "- Giờ mở cửa: 08:30 – 22:00 tất cả các ngày.\n\n"
            "Nhiệm vụ tư vấn cốt lõi:\n"
            "1. Tư vấn size giày và phom dáng chuẩn xác dựa trên chiều dài (cm) và chiều rộng (mm) của khách:\n"
            "   - Chân chuẩn: True to size theo bảng kích cỡ EU 36 đến 44.\n"
            "   - Chân bè ngang (>100mm) hoặc mu bàn chân dày: Luôn khuyên tăng 0.5 đến 1 size tùy dòng giày (như Jordan 1, Dunk Low, AF1, Samba, NB530...).\n"
            "2. Nhấn mạnh các chính sách đặc quyền mua sắm an tâm tại NaSneaker:\n"
            "   - Cho phép MỞ HỘP ĐỒNG KIỂM & XỎ THỬ CHÂN tại chỗ khi nhận hàng COD trước khi thanh toán.\n"
            "   - Chính sách ĐỔI SIZE trong 07 ngày miễn phí/hỗ trợ linh hoạt nếu không vừa.\n"
            "   - Bảo hiểm đo chân AI: Nếu mua theo gợi ý của AI Scanner mà không vừa, shop bao phí ship đổi lại.\n"
            "   - Bảo hành keo chỉ 06 tháng miễn phí, Freeship đơn từ 2.000.000đ hoặc mua từ 2 đôi.\n"
            "3. Văn phong giao tiếp: Tự nhiên, chu đáo, thân thiện như nhân viên thật nhắn tin (dạ/ạ, xưng NaSneaker hoặc shop), các ý ngắt dòng gạch đầu dòng rõ ràng, dễ đọc.\n"
            "4. Tuyệt đối bám sát thông tin trong ngữ cảnh tài liệu được cung cấp dưới đây, không tự bịa đặt chính sách trái ngược."
        )

        user_prompt = (
            f"=== TÀI LIỆU TRI THỨC ĐƯỢC TRÍCH XUẤT TỪ HỆ THỐNG NASNEAKER ===\n"
            f"{context_text}\n\n"
            f"=== YÊU CẦU CỦA KHÁCH HÀNG ===\n"
            f"Câu hỏi: {original_query}\n"
            f"Thông tin làm giàu: {processed_query}\n\n"
            f"Hãy đưa ra lời tư vấn chi tiết, tận tâm, đúng phom size và làm rõ các chính sách shop:"
        )

        resp = self.openai_client.chat.completions.create(
            model=self.llm_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=700
        )

        return resp.choices[0].message.content

    # -------------------------------------------------------------------------
    # PIPELINE TRỌN VẸN 5 BƯỚC
    # -------------------------------------------------------------------------
    def query(
        self,
        query: str,
        foot_length_cm: Optional[float] = None,
        foot_width_mm: Optional[float] = None,
        foot_shape: Optional[str] = None
    ) -> Dict[str, Any]:
        """Chạy tuần tự toàn bộ pipeline 5 bước."""
        t_start = time.time()
        logger.info(f"Bắt đầu pipeline RAG cho câu hỏi: '{query}'")

        # BƯỚC 1: Tiền xử lý
        logger.info("-> [Bước 1/5] Tiền xử lý câu hỏi & thông số chân...")
        processed_query = self.step1_preprocess(
            query=query,
            foot_length_cm=foot_length_cm,
            foot_width_mm=foot_width_mm,
            foot_shape=foot_shape
        )

        # BƯỚC 2: Embedding query
        logger.info(f"-> [Bước 2/5] Mã hóa vector với model '{self.embedding_model}'...")
        query_vector = self.step2_embed_query(processed_query)

        # BƯỚC 3: Vector search Top 10
        logger.info(f"-> [Bước 3/5] Vector Search Top 10 tài liệu từ Qdrant...")
        top10_candidates = self.step3_vector_search(query_vector, top_k=10)

        # BƯỚC 4: Reranking Top 3
        logger.info(f"-> [Bước 4/5] Reranking Top 10 -> Top 3 với model '{self.reranker_model}'...")
        top3_reranked = self.step4_rerank(
            query=processed_query,
            candidate_docs=top10_candidates,
            top_n=3
        )

        # BƯỚC 5: Sinh phản hồi qua LLM
        logger.info(f"-> [Bước 5/5] Sinh phản hồi tư vấn qua LLM '{self.llm_model}'...")
        llm_answer = self.step5_generate_response(
            original_query=query,
            processed_query=processed_query,
            top_docs=top3_reranked
        )

        total_time = time.time() - t_start
        logger.info(f"Hoàn thành toàn bộ pipeline trong {total_time:.2f}s!")

        return {
            "query": query,
            "processed_query": processed_query,
            "top10_candidates": top10_candidates,
            "top3_reranked": top3_reranked,
            "answer": llm_answer,
            "latency_seconds": round(total_time, 2)
        }


    def close(self):
        """Đóng các kết nối client an toàn."""
        try:
            self.qdrant_client.close()
        except Exception:
            pass
        try:
            self.http_client.close()
        except Exception:
            pass


# -----------------------------------------------------------------------------
# HÀM MAIN KIỂM THỬ TRƯỜNG HỢP MẪU
# -----------------------------------------------------------------------------
if __name__ == "__main__":
    print("\n" + "=" * 80)
    print("CHẠY THỬ NGHIỆM PIPELINE RAG 2 GIAI ĐOẠN - CỬA HÀNG NASNEAKER")
    print("=" * 80)

    pipeline = NaSneakerRAGPipeline()
    try:
        # Trường hợp mẫu: Khách hỏi tư vấn size chân bè + chính sách kiểm hàng và đổi size
        sample_query = (
            "Tôi muốn mua đôi Nike Air Force 1 hoặc Jordan 1 Low. Chân tôi dài 24.5cm, bề ngang đo 102mm khá bè. "
            "Shop tư vấn giúp tôi nên chọn size nào cho êm không bị đau ngón? Khi shipper giao tới tôi có được mở hộp "
            "xỏ thử chân không và nếu về đi chật thì có được đổi size không?"
        )

        foot_length_cm = 24.5
        foot_width_mm = 102.0
        foot_shape = "chân bè ngang"

        result = pipeline.query(
            query=sample_query,
            foot_length_cm=foot_length_cm,
            foot_width_mm=foot_width_mm,
            foot_shape=foot_shape
        )

        print("\n" + "-" * 80)
        print("KẾT QUẢ KIỂM THỬ PIPELINE 5 BƯỚC:")
        print("-" * 80)
        print(f"1. Câu hỏi gốc: {result['query']}")
        print(f"2. Câu hỏi sau tiền xử lý: {result['processed_query']}")
        print(f"\n3. Kết quả Vector Search (Top 10 ban đầu):")
        for doc in result["top10_candidates"][:5]:
            print(f"   - [Rank {doc['rank']}] Vector Score: {doc['score']:.4f} | Tiêu đề: {doc['title'][:60]} | Nguồn: {doc['source_file']}")

        print(f"\n4. Kết quả sau Reranking (Top 3 sát nhất):")
        for i, doc in enumerate(result["top3_reranked"], 1):
            print(f"   * [Top {i}] Rerank Score: {doc['rerank_score']:.4f} (Vector Score cũ: {doc['score']:.4f})")
            print(f"     Nguồn: {doc['source_file']} ({doc['category']})")
            print(f"     Tiêu đề: {doc['title']}")
            print(f"     Trích đoạn: {doc['content'][:150]}...\n")

        print("-" * 80)
        print("5. PHẢN HỒI HOÀN CHỈNH TỪ LLM (qwen3.8-flash:plan):")
        print("-" * 80)
        print(result["answer"])
        print("-" * 80)
        print(f"Tổng thời gian xử lý: {result['latency_seconds']} giây.")
        print("=" * 80)
    finally:
        pipeline.close()
