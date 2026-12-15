#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
=============================================================================
HỆ THỐNG RAG 2 GIAI ĐOẠN - NASNEAKER
GIAI ĐOẠN 1: TẠO STORAGE VECTOR & NẠP TRI THỨC VÀO QDRANT (rag_storage_ingest.py)
=============================================================================
1. Chunking ngữ nghĩa:
   - CSV 'docs/nasneaker_faq_tong_hop.csv': Từng dòng (Question + Answer) là 1 chunk.
   - 5 file Markdown 'docs/*.md': Tách theo từng đề mục (## ), mỗi phần chứa tiêu đề chính + nội dung điều khoản.
2. Embedding & Storage:
   - Model 'vietnamese-embedding:5090' qua OpenAI client.
   - QdrantClient(path="./qdrant_data") lưu cố định local.
   - Collection 'nasneaker_knowledge_base', Distance.COSINE (xóa tạo mới).
   - Nạp theo từng batch 20, hiển thị tiến độ [xx.xx%].
=============================================================================
"""

import os
import re
import sys
import time
import glob
import uuid
import logging
from typing import List, Dict, Any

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
logger = logging.getLogger("RAG_Ingest_Stage1")

# -----------------------------------------------------------------------------
# 1. ĐỌC CẤU HÌNH TỪ FILE .ENV
# -----------------------------------------------------------------------------
def load_env_file(env_path: str = ".env") -> Dict[str, str]:
    """Đọc biến môi trường từ file .env thuần Python."""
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
        logger.info(f"Đã nạp file cấu hình: {env_path}")
    else:
        logger.warning(f"Không tìm thấy {env_path}, sử dụng biến môi trường mặc định.")
    return env_vars


# -----------------------------------------------------------------------------
# 2. CHUNKING CÓ NGỮ NGHĨA CHO FILE CSV
# -----------------------------------------------------------------------------
def chunk_faq_csv(csv_path: str) -> List[Dict[str, Any]]:
    """Mỗi dòng (cặp Question + Answer) là 1 chunk ngữ nghĩa hoàn chỉnh kèm metadata."""
    logger.info(f"Đang chunking ngữ nghĩa từ CSV: {csv_path}...")
    df = pd.read_csv(csv_path, encoding="utf-8-sig")

    required = ["ID", "Category", "Question", "Answer"]
    for col in required:
        if col not in df.columns:
            raise ValueError(f"CSV thiếu cột: {col}")

    df["Category"] = df["Category"].fillna("general")
    df["Question"] = df["Question"].fillna("").astype(str).str.strip()
    df["Answer"] = df["Answer"].fillna("").astype(str).str.strip()
    df["Keywords"] = df["Keywords"].fillna("").astype(str).str.strip() if "Keywords" in df.columns else ""

    valid_df = df[(df["Question"] != "") & (df["Answer"] != "")].copy()
    chunks = []

    for idx, row in valid_df.iterrows():
        raw_id = str(row["ID"]).strip() if pd.notna(row["ID"]) else f"faq_{idx}"
        q = row["Question"]
        a = row["Answer"]
        cat = row["Category"]
        kw = row["Keywords"]

        # Nội dung chunk ngữ nghĩa
        content = f"Câu hỏi: {q}\nTrả lời: {a}"

        # Sinh UUID v5 định danh cố định
        point_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"csv_{raw_id}"))

        chunks.append({
            "point_id": point_id,
            "id": raw_id,
            "category": cat,
            "source": "faq_csv",
            "source_file": os.path.basename(csv_path),
            "title": q,
            "question": q,
            "answer": a,
            "keywords": kw,
            "content": content
        })

    logger.info(f"-> Đã tạo {len(chunks)} chunks ngữ nghĩa từ file CSV.")
    return chunks


# -----------------------------------------------------------------------------
# 3. CHUNKING CÓ NGỮ NGHĨA CHO CÁC FILE MARKDOWN (.md)
# -----------------------------------------------------------------------------
EXCLUDED_MD_FILES = {
    "bao_cao_danh_gia_thuc_nghiem_va_kiem_thu_he_thong.md",
}


def chunk_markdown_files(docs_dir: str = "docs") -> List[Dict[str, Any]]:
    """Tách các file Markdown chính sách/hướng dẫn theo từng đề mục (## )."""
    all_md_files = sorted(glob.glob(os.path.join(docs_dir, "*.md")))
    md_files = []
    for fpath in all_md_files:
        fname = os.path.basename(fpath)
        if fname in EXCLUDED_MD_FILES:
            logger.info(f"Bỏ qua file không phục vụ tư vấn khách hàng: {fpath}")
            continue
        md_files.append(fpath)

    logger.info(f"Đang chunking các file Markdown trong {docs_dir} (nạp {len(md_files)}/{len(all_md_files)} files)...")

    chunks = []
    for fpath in sorted(md_files):
        fname = os.path.basename(fpath)
        with open(fpath, "r", encoding="utf-8") as f:
            raw_text = f.read()

        # 1. Lấy Tiêu đề chính của tài liệu (# Tiêu đề)
        doc_title_match = re.search(r"^#\s+(.+)$", raw_text, re.MULTILINE)
        doc_title = doc_title_match.group(1).strip() if doc_title_match else fname.replace(".md", "")

        # 2. Tách theo các đề mục cấp 2 (## )
        sections = re.split(r"\n(?=##\s+)", raw_text)

        for sec_idx, section_text in enumerate(sections):
            section_text = section_text.strip()
            if not section_text or len(section_text) < 40:
                continue

            # Xác định tiêu đề của section
            first_line = section_text.split("\n", 1)[0].strip()
            if first_line.startswith("## "):
                sec_title = first_line.replace("## ", "").strip()
            elif first_line.startswith("# "):
                sec_title = "Giới thiệu & Phạm vi áp dụng"
            else:
                sec_title = f"Mục {sec_idx}"

            # Ghép chunk hoàn chỉnh có ngữ cảnh tài liệu
            chunk_content = (
                f"Tài liệu chính sách: {doc_title}\n"
                f"Đề mục: {sec_title}\n"
                f"Nội dung điều khoản:\n{section_text}"
            )

            chunk_id = f"policy_{fname.replace('.md', '')}_{sec_idx}"
            point_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, chunk_id))

            chunks.append({
                "point_id": point_id,
                "id": chunk_id,
                "category": "store_policy",
                "source": "policy_markdown",
                "source_file": fname,
                "title": f"{doc_title} - {sec_title}",
                "question": sec_title,
                "answer": section_text,
                "keywords": "chính sách, quy định, điều khoản, NaSneaker",
                "content": chunk_content
            })

    logger.info(f"-> Đã tạo {len(chunks)} chunks ngữ nghĩa từ các file Markdown.")
    return chunks


# -----------------------------------------------------------------------------
# 4. GỌI API EMBEDDING VỚI RETRY
# -----------------------------------------------------------------------------
def get_embeddings_batch(
    openai_client: OpenAI,
    model_name: str,
    texts: List[str],
    max_retries: int = 3,
    delay: float = 2.0
) -> List[List[float]]:
    """Gửi batch văn bản tới model embedding qua client OpenAI."""
    for attempt in range(1, max_retries + 1):
        try:
            resp = openai_client.embeddings.create(
                model=model_name,
                input=texts
            )
            sorted_items = sorted(resp.data, key=lambda x: x.index)
            return [it.embedding for it in sorted_items]
        except Exception as e:
            if attempt < max_retries:
                logger.warning(f"Lỗi API Embedding (lần {attempt}/{max_retries}): {e}. Thử lại sau {delay}s...")
                time.sleep(delay)
            else:
                logger.error(f"Thất bại sau {max_retries} lần gọi API: {e}")
                raise


# -----------------------------------------------------------------------------
# 5. NẠP VÀO QDRANT LOCAL BỀN VỮNG
# -----------------------------------------------------------------------------
def setup_and_ingest():
    # 1. Đọc biến môi trường
    load_env_file(".env")
    base_url = os.environ.get("BASE_URL", "https://ai.expsolution.io/v1")
    api_key = os.environ.get("API_KEY", "sk_nora_f2e35f71f81a94fd8c0ec8dc40b4a8f6")
    embedding_model = os.environ.get("EMBEDDING_MODEL", "vietnamese-embedding:5090")
    collection_name = "nasneaker_knowledge_base"
    qdrant_path = "./qdrant_data"
    batch_size = 20  # Theo đúng yêu cầu: batch 20

    logger.info("=" * 70)
    logger.info("KHỞI CHẠY GIAI ĐOẠN 1: NẠP DỮ LIỆU VÀO STORAGE VECTOR QDRANT")
    logger.info(f"BASE_URL        : {base_url}")
    logger.info(f"EMBEDDING_MODEL : {embedding_model}")
    logger.info(f"QDRANT_PATH     : {qdrant_path}")
    logger.info(f"COLLECTION      : {collection_name}")
    logger.info(f"BATCH_SIZE      : {batch_size}")
    logger.info("=" * 70)

    # 2. Thu thập toàn bộ Chunks
    all_chunks = []

    # CSV Chunking
    csv_candidates = [
        "docs/nasneaker_faq_tong_hop.csv",
        "apps/api/data/nasneaker_faq_tong_hop.csv",
        "nasneaker_faq_tong_hop.csv"
    ]
    csv_path = next((p for p in csv_candidates if os.path.isfile(p)), None)
    if csv_path:
        csv_chunks = chunk_faq_csv(csv_path)
        all_chunks.extend(csv_chunks)
    else:
        logger.warning("Không tìm thấy file CSV!")

    # Markdown Chunking
    md_chunks = chunk_markdown_files("docs")
    all_chunks.extend(md_chunks)

    total_chunks = len(all_chunks)
    logger.info(f"-> TỔNG SỐ CHUNKS CẦN NẠP: {total_chunks} chunks.")
    if total_chunks == 0:
        logger.error("Không có dữ liệu chunk nào để nạp. Dừng tiến trình.")
        return

    # 3. Khởi tạo OpenAI Client
    openai_client = OpenAI(base_url=base_url, api_key=api_key)

    # 4. Gửi 1 sample test để lấy động vector_dim
    logger.info(f"Gửi sample test tới model '{embedding_model}' để lấy động vector_dim...")
    test_res = openai_client.embeddings.create(
        model=embedding_model,
        input=["NaSneaker RAG stage 1 test dimension"]
    )
    vector_dim = len(test_res.data[0].embedding)
    logger.info(f"-> Kích thước vector embedding xác nhận: {vector_dim} chiều.")

    # 5. Khởi tạo Qdrant Client local
    os.makedirs(qdrant_path, exist_ok=True)
    qdrant = QdrantClient(path=qdrant_path)

    # Xóa collection cũ nếu có và tạo mới
    try:
        if qdrant.collection_exists(collection_name):
            logger.info(f"Collection '{collection_name}' đã tồn tại -> Xóa để tạo mới...")
            qdrant.delete_collection(collection_name)
    except Exception:
        pass

    logger.info(f"Tạo collection '{collection_name}' (vector_size={vector_dim}, distance=COSINE)...")
    qdrant.create_collection(
        collection_name=collection_name,
        vectors_config=models.VectorParams(
            size=vector_dim,
            distance=models.Distance.COSINE
        )
    )

    # 6. Nạp theo từng batch 20
    total_batches = (total_chunks + batch_size - 1) // batch_size
    success_count = 0
    start_time = time.time()

    logger.info("-" * 70)
    logger.info(f"BẮT ĐẦU NẠP BATCH (Tổng: {total_batches} batches, {batch_size} chunks/batch)...")
    logger.info("-" * 70)

    for b_idx in range(total_batches):
        b_start = b_idx * batch_size
        b_end = min(b_start + batch_size, total_chunks)
        batch = all_chunks[b_start:b_end]
        texts = [c["content"] for c in batch]

        t0 = time.time()
        try:
            vectors = get_embeddings_batch(
                openai_client=openai_client,
                model_name=embedding_model,
                texts=texts
            )

            points = []
            for chunk, vec in zip(batch, vectors):
                points.append(
                    models.PointStruct(
                        id=chunk["point_id"],
                        vector=vec,
                        payload={
                            "id": chunk["id"],
                            "category": chunk["category"],
                            "source": chunk["source"],
                            "source_file": chunk.get("source_file", ""),
                            "title": chunk.get("title", ""),
                            "question": chunk.get("question", ""),
                            "answer": chunk.get("answer", ""),
                            "keywords": chunk.get("keywords", ""),
                            "content": chunk["content"]
                        }
                    )
                )

            qdrant.upsert(
                collection_name=collection_name,
                points=points
            )

            duration = time.time() - t0
            success_count += len(batch)
            pct = (success_count / total_chunks) * 100
            logger.info(
                f"[{pct:6.2f}%] Đã nạp xong batch {b_idx + 1:02d}/{total_batches:02d} "
                f"({success_count}/{total_chunks} chunks) - {duration:.2f}s"
            )

        except Exception as e:
            logger.error(f"[LỖI BATCH {b_idx + 1}/{total_batches}]: {e}")

    total_duration = time.time() - start_time
    logger.info("=" * 70)
    logger.info(
        f"GIAI ĐOẠN 1 HOÀN TẤT: Đã nạp thành công {success_count}/{total_chunks} chunks "
        f"vào Qdrant trong {total_duration:.2f}s!"
    )
    logger.info("=" * 70)


if __name__ == "__main__":
    setup_and_ingest()

