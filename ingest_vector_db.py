#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
=============================================================================
HỆ THỐNG RAG TƯ VẤN SNEAKER - NASNEAKER
Script Nạp Dữ Liệu FAQ Vào Vector Database Qdrant (Persistent Local Storage)
=============================================================================
Tính năng:
1. Tự động đọc file .env (BASE_URL, API_KEY, EMBEDDING_MODEL).
2. Đọc file CSV bằng pandas với mã hóa chuẩn 'utf-8-sig'.
3. Sử dụng OpenAI client kết nối tới API Embedding (model: vietnamese-embedding:5090).
4. Gửi sample test để lấy động kích thước vector (vector_dim).
5. Khởi tạo Qdrant lưu trữ local bền vững tại './qdrant_data', khoảng cách Cosine.
   Nếu collection 'nasneaker_knowledge_base' đã tồn tại -> Xóa và tạo mới.
6. Format Document:
       Câu hỏi: {Question}
       Trả lời: {Answer}
7. Tạo UUID v5 cố định theo trường ID cho PointStruct.
8. Batching (20-50 records/batch) với log tiến trình [xx.xx%] chi tiết.
9. Kiểm tra truy vấn mẫu (Semantic Search) sau khi hoàn tất.
=============================================================================
"""

import os
import sys
import time
import uuid
import logging
from typing import List, Dict, Any, Optional

import pandas as pd
from openai import OpenAI
from qdrant_client import QdrantClient
from qdrant_client.http import models

# -----------------------------------------------------------------------------
# CẤU HÌNH LOGGING
# -----------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("RAG_Ingestion")

# -----------------------------------------------------------------------------
# 1. ĐỌC FILE CẤU HÌNH .ENV
# -----------------------------------------------------------------------------
def load_env_file(env_path: str = ".env") -> Dict[str, str]:
    """
    Đọc biến môi trường từ file .env (không bắt buộc cài python-dotenv).
    """
    env_vars = {}
    
    # Thử dùng dotenv nếu máy đã cài
    try:
        from dotenv import load_dotenv
        load_dotenv(env_path)
    except ImportError:
        pass

    # Đọc thủ công để đảm bảo 100% hoạt động không phụ thuộc thư viện ngoài
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if "=" in line:
                    key, val = line.split("=", 1)
                    key = key.strip()
                    val = val.strip().strip("'\"")
                    env_vars[key] = val
                    if key not in os.environ:
                        os.environ[key] = val
        logger.info(f"Đã nạp biến môi trường từ file: {env_path}")
    else:
        logger.warning(f"Không tìm thấy file {env_path}, sẽ sử dụng biến môi trường hệ thống.")

    return env_vars


# -----------------------------------------------------------------------------
# 2. ĐỌC VÀ TIỀN XỬ LÝ CSV
# -----------------------------------------------------------------------------
def find_csv_file() -> str:
    """Tìm đường dẫn file CSV theo thứ tự ưu tiên."""
    candidates = [
        os.path.join("docs", "nasneaker_faq_tong_hop.csv"),
        os.path.join(os.path.dirname(__file__), "docs", "nasneaker_faq_tong_hop.csv"),
        os.path.join("apps", "api", "data", "nasneaker_faq_tong_hop.csv"),
        "nasneaker_faq_tong_hop.csv",
        os.path.join(os.path.dirname(__file__), "apps", "api", "data", "nasneaker_faq_tong_hop.csv"),
        os.path.join(os.path.dirname(__file__), "nasneaker_faq_tong_hop.csv"),
    ]
    for path in candidates:
        if os.path.isfile(path):
            return path
    raise FileNotFoundError(
        f"Không tìm thấy file dữ liệu CSV. Đã kiểm tra các vị trí: {candidates}"
    )


def load_dataset(csv_path: str) -> List[Dict[str, Any]]:
    """Đọc CSV bằng pandas mã hóa utf-8-sig và tạo cấu trúc Document."""
    logger.info(f"Đang đọc dữ liệu từ: {csv_path} (encoding='utf-8-sig')...")
    df = pd.read_csv(csv_path, encoding="utf-8-sig")

    required_cols = ["ID", "Category", "Question", "Answer"]
    for col in required_cols:
        if col not in df.columns:
            raise ValueError(f"File CSV thiếu cột bắt buộc: '{col}'. Các cột hiện có: {list(df.columns)}")

    df["Category"] = df["Category"].fillna("general")
    df["Question"] = df["Question"].fillna("").astype(str).str.strip()
    df["Answer"] = df["Answer"].fillna("").astype(str).str.strip()
    df["Keywords"] = df["Keywords"].fillna("").astype(str).str.strip() if "Keywords" in df.columns else ""

    # Lọc các dòng hợp lệ
    valid_df = df[(df["Question"] != "") & (df["Answer"] != "")].copy()
    logger.info(f"Tổng số dòng hợp lệ: {len(valid_df)}/{len(df)} bản ghi.")

    documents = []
    for idx, row in valid_df.iterrows():
        raw_id = str(row["ID"]).strip() if pd.notna(row["ID"]) else f"faq_{idx}"
        question = row["Question"]
        answer = row["Answer"]
        category = row["Category"]
        keywords = row["Keywords"]

        # Ghép content theo yêu cầu
        content = f"Câu hỏi: {question}\nTrả lời: {answer}"

        # Tạo UUID v5 cố định theo ID bản ghi
        point_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, raw_id))

        documents.append({
            "point_id": point_id,
            "id": raw_id,
            "category": category,
            "question": question,
            "answer": answer,
            "keywords": keywords,
            "content": content
        })

    return documents


# -----------------------------------------------------------------------------
# 3. EMBEDDING CLIENT & LẤY ĐỘ DÀI VECTOR ĐỘNG
# -----------------------------------------------------------------------------
def get_embedding_dimension(openai_client: OpenAI, model_name: str) -> int:
    """Gửi thử 1 sample để lấy động kích thước vector embedding."""
    logger.info(f"Đang gửi sample test tới model '{model_name}' để xác định vector_dim...")
    try:
        response = openai_client.embeddings.create(
            model=model_name,
            input=["NaSneaker FAQ embedding test dimension"]
        )
        vector_dim = len(response.data[0].embedding)
        logger.info(f"Đã xác định kích thước vector embedding: {vector_dim} dimensions.")
        return vector_dim
    except Exception as e:
        logger.error(f"Lỗi khi gửi sample lấy vector_dim: {e}")
        raise


def get_embeddings_batch(
    openai_client: OpenAI,
    model_name: str,
    texts: List[str],
    max_retries: int = 3,
    retry_delay: float = 2.0
) -> List[List[float]]:
    """Tạo vector embeddings cho một batch văn bản với cơ chế thử lại."""
    for attempt in range(1, max_retries + 1):
        try:
            response = openai_client.embeddings.create(
                model=model_name,
                input=texts
            )
            # Sắp xếp theo đúng thứ tự index trả về
            sorted_data = sorted(response.data, key=lambda x: x.index)
            return [item.embedding for item in sorted_data]
        except Exception as e:
            if attempt < max_retries:
                logger.warning(f"Lỗi gọi API embedding (lần {attempt}/{max_retries}): {e}. Thử lại sau {retry_delay}s...")
                time.sleep(retry_delay)
            else:
                logger.error(f"Gọi API embedding thất bại sau {max_retries} lần thử: {e}")
                raise


# -----------------------------------------------------------------------------
# 4. KHỞI TẠO COLLECTION TRÊN QDRANT LOCAL
# -----------------------------------------------------------------------------
def setup_qdrant_collection(
    client: QdrantClient,
    collection_name: str,
    vector_dim: int
):
    """Khởi tạo collection, nếu đã tồn tại thì xóa và tạo mới hoàn toàn."""
    exists = False
    try:
        exists = client.collection_exists(collection_name)
    except Exception:
        # Fallback phiên bản cũ của qdrant-client
        try:
            collections = client.get_collections().collections
            exists = any(c.name == collection_name for c in collections)
        except Exception:
            exists = False

    if exists:
        logger.info(f"Collection '{collection_name}' đã tồn tại -> Đang xóa để nạp mới...")
        client.delete_collection(collection_name)

    logger.info(
        f"Đang tạo mới collection '{collection_name}' (vector_size={vector_dim}, distance=COSINE)..."
    )
    client.create_collection(
        collection_name=collection_name,
        vectors_config=models.VectorParams(
            size=vector_dim,
            distance=models.Distance.COSINE
        )
    )
    logger.info(f"Khởi tạo collection '{collection_name}' thành công.")


# -----------------------------------------------------------------------------
# 5. NẠP DỮ LIỆU THEO BATCH VÀ LOGGING TIẾN ĐỘ
# -----------------------------------------------------------------------------
def ingest_documents_in_batches(
    client: QdrantClient,
    collection_name: str,
    documents: List[Dict[str, Any]],
    openai_client: OpenAI,
    embedding_model: str,
    batch_size: int = 30
):
    """Nạp danh sách tài liệu vào Qdrant theo batch có logging chi tiết."""
    total_docs = len(documents)
    total_batches = (total_docs + batch_size - 1) // batch_size

    logger.info("=" * 70)
    logger.info(f"BẮT ĐẦU NẠP DỮ LIỆU: {total_docs} bản ghi | {total_batches} batches (batch_size={batch_size})")
    logger.info("=" * 70)

    start_time = time.time()
    successful_count = 0

    for batch_idx in range(total_batches):
        batch_start_idx = batch_idx * batch_size
        batch_end_idx = min(batch_start_idx + batch_size, total_docs)
        current_batch = documents[batch_start_idx:batch_end_idx]

        batch_texts = [doc["content"] for doc in current_batch]
        t0 = time.time()

        try:
            # 1. Gọi API embedding cho cả batch
            embeddings = get_embeddings_batch(
                openai_client=openai_client,
                model_name=embedding_model,
                texts=batch_texts
            )

            # 2. Đóng gói PointStruct
            points = []
            for doc, vector in zip(current_batch, embeddings):
                points.append(
                    models.PointStruct(
                        id=doc["point_id"],
                        vector=vector,
                        payload={
                            "id": doc["id"],
                            "category": doc["category"],
                            "question": doc["question"],
                            "answer": doc["answer"],
                            "keywords": doc["keywords"],
                            "content": doc["content"]
                        }
                    )
                )

            # 3. Upsert vào Qdrant
            client.upsert(
                collection_name=collection_name,
                points=points
            )

            batch_duration = time.time() - t0
            successful_count += len(current_batch)
            progress_pct = (successful_count / total_docs) * 100

            logger.info(
                f"[{progress_pct:6.2f}%] Đã nạp xong batch {batch_idx + 1:02d}/{total_batches:02d} "
                f"({successful_count}/{total_docs} bản ghi) - {batch_duration:.2f}s"
            )

        except Exception as e:
            logger.error(
                f"[LỖI BATCH {batch_idx + 1}/{total_batches}] Thất bại từ vị trí {batch_start_idx} đến {batch_end_idx}: {e}"
            )

    total_time = time.time() - start_time
    logger.info("=" * 70)
    logger.info(
        f"HOÀN TẤT NẠP DỮ LIỆU: {successful_count}/{total_docs} bản ghi thành công "
        f"trong {total_time:.2f}s (Trung bình: {successful_count/max(total_time, 0.001):.1f} docs/s)"
    )
    logger.info("=" * 70)


# -----------------------------------------------------------------------------
# 6. KIỂM TRA TRUY VẤN MẪU (SEMANTIC SEARCH)
# -----------------------------------------------------------------------------
def verify_search(
    client: QdrantClient,
    collection_name: str,
    openai_client: OpenAI,
    embedding_model: str,
    query: str = "Chân tôi dài 24.5cm bè ngang thì chọn size gì?"
):
    """Truy vấn tìm kiếm thử nghiệm sau khi hoàn tất nạp dữ liệu."""
    logger.info(f"\n--- KIỂM TRA TRUY VẤN TÌM KIẾM MẪU ---")
    logger.info(f"Câu hỏi test: '{query}'")
    try:
        query_vector = openai_client.embeddings.create(
            model=embedding_model,
            input=[query]
        ).data[0].embedding

        # Tìm kiếm 3 tài liệu gần nhất
        try:
            results = client.search(
                collection_name=collection_name,
                query_vector=query_vector,
                limit=3
            )
        except AttributeError:
            # Hỗ trợ API mới của QdrantClient (query_points)
            results = client.query_points(
                collection_name=collection_name,
                query=query_vector,
                limit=3
            ).points

        logger.info(f"Tìm thấy {len(results)} kết quả tương đồng nhất:")
        for idx, res in enumerate(results, 1):
            score = getattr(res, "score", 0.0)
            payload = getattr(res, "payload", {})
            q = payload.get("question", "")
            a = payload.get("answer", "")
            cat = payload.get("category", "")
            logger.info(f"  [{idx}] Điểm tương đồng: {score:.4f} | Danh mục: {cat}")
            logger.info(f"      Hỏi: {q}")
            logger.info(f"      Đáp: {a[:120]}...\n")

    except Exception as e:
        logger.error(f"Lỗi khi kiểm tra truy vấn mẫu: {e}")


# -----------------------------------------------------------------------------
# HÀM CHÍNH (MAIN)
# -----------------------------------------------------------------------------
def main():
    # 1. Đọc cấu hình từ .env
    load_env_file(".env")

    base_url = os.environ.get("BASE_URL", "https://ai.expsolution.io/v1")
    api_key = os.environ.get("API_KEY", "YOUR_API_KEY")
    embedding_model = os.environ.get("EMBEDDING_MODEL", "vietnamese-embedding:5090")
    collection_name = "nasneaker_knowledge_base"
    qdrant_path = "./qdrant_data"
    batch_size = 30

    logger.info("------------------------------------------------------------")
    logger.info(f"BASE_URL        : {base_url}")
    logger.info(f"EMBEDDING_MODEL : {embedding_model}")
    logger.info(f"QDRANT_PATH     : {qdrant_path} (Persistent Local Storage)")
    logger.info(f"COLLECTION      : {collection_name}")
    logger.info("------------------------------------------------------------")

    # 2. Đọc file CSV dữ liệu
    try:
        csv_path = find_csv_file()
        documents = load_dataset(csv_path)
    except Exception as e:
        logger.critical(f"Lỗi đọc dữ liệu CSV: {e}")
        sys.exit(1)

    # 3. Khởi tạo OpenAI Client
    try:
        openai_client = OpenAI(
            base_url=base_url,
            api_key=api_key
        )
    except Exception as e:
        logger.critical(f"Không thể khởi tạo OpenAI Client: {e}")
        sys.exit(1)

    # 4. Lấy động vector dimension
    try:
        vector_dim = get_embedding_dimension(openai_client, embedding_model)
    except Exception as e:
        logger.critical(f"Không thể xác định kích thước vector: {e}")
        sys.exit(1)

    # 5. Khởi tạo Qdrant Client lưu trữ local bền vững
    try:
        os.makedirs(qdrant_path, exist_ok=True)
        qdrant_client = QdrantClient(path=qdrant_path)
        logger.info(f"Kết nối Qdrant thành công tại ổ đĩa local: {qdrant_path}")
    except Exception as e:
        logger.critical(f"Không thể khởi tạo QdrantClient tại {qdrant_path}: {e}")
        sys.exit(1)

    # 6. Khởi tạo Collection (xóa nếu đã có và tạo mới)
    setup_qdrant_collection(
        client=qdrant_client,
        collection_name=collection_name,
        vector_dim=vector_dim
    )

    # 7. Nạp dữ liệu theo Batch
    ingest_documents_in_batches(
        client=qdrant_client,
        collection_name=collection_name,
        documents=documents,
        openai_client=openai_client,
        embedding_model=embedding_model,
        batch_size=batch_size
    )

    # 8. Kiểm tra kết quả truy vấn
    verify_search(
        client=qdrant_client,
        collection_name=collection_name,
        openai_client=openai_client,
        embedding_model=embedding_model
    )

    logger.info("Tất cả công đoạn nạp dữ liệu vào Qdrant đã hoàn thành mỹ mãn!")


if __name__ == "__main__":
    main()

