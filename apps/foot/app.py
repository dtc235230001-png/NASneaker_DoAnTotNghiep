"""
HTTP service bọc pipeline đo bàn chân (src/doan.py, --method yolo).
Model chỉ nạp một lần lúc khởi động; chỉ xử lý một ảnh tại một thời điểm (hàng đợi 1 luồng).
Hàng đợi có giới hạn MAX_QUEUE (đang xử lý + đang chờ); vượt quá thì báo bận thay vì dồn RAM.
"""
import base64
import ctypes
import gc
import os
import sys
import tempfile
import threading
from contextlib import redirect_stdout
from pathlib import Path

import cv2

from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse

from src.doan import process_image_pipeline
from src.yolo_y8.predict import load_detector

ALLOWED_EXT = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
MAX_UPLOAD_BYTES = 20 * 1024 * 1024
MAX_QUEUE = int(os.getenv("MAX_QUEUE", "4"))

app = FastAPI(title="NaSneaker Foot Measure")
detector = load_detector()
lock = threading.Lock()
slots = threading.BoundedSemaphore(MAX_QUEUE)

try:
    _libc = ctypes.CDLL("libc.so.6")
except OSError:
    _libc = None


def release_memory():
    """Trả bộ nhớ đã giải phóng về hệ điều hành sau mỗi ảnh để RAM không phình dần."""
    gc.collect()
    if _libc is not None:
        _libc.malloc_trim(0)


def reject(error: str):
    return JSONResponse({"ok": False, "length_cm": None, "width_cm": None, "error": error})


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": detector is not None}


@app.post("/measure")
def measure(file: UploadFile = File(...)):
    """Trả {ok, length_cm, width_cm, error}; ok=false khi ảnh bị từ chối (cm là null)."""
    if not slots.acquire(blocking=False):
        return reject("Hệ thống đo size đang bận, vui lòng thử lại sau vài giây.")
    try:
        ext = Path(file.filename or "").suffix.lower()
        if ext not in ALLOWED_EXT:
            ext = ".jpg"
        data = file.file.read(MAX_UPLOAD_BYTES + 1)
        if not data:
            return reject("File ảnh rỗng")
        if len(data) > MAX_UPLOAD_BYTES:
            return reject("Ảnh quá lớn (tối đa 20 MB)")

        with tempfile.TemporaryDirectory() as tmp:
            img_path = Path(tmp) / f"upload{ext}"
            img_path.write_bytes(data)
            del data
            with lock, redirect_stdout(sys.stderr):
                rec = process_image_pipeline(
                    img_path, output_base_dir=None, split_name="api",
                    save_images=False, show_window=False, method="hybrid", detector=detector,
                    require_heel=True
                )
                heel_estimated = False
                if rec.get("Trang_thai") != "Thành công" and "gót" in rec.get("error_message", "").lower():
                    # Chỉ fallback ước lượng trục PCA khi YOLO nhận diện rõ chân & thẻ chuẩn
                    if (
                        rec.get("foot_segmented_by") == "YOLOv8"
                        and rec.get("card_detected_by") == "YOLOv8"
                        and float(rec.get("foot_conf", 0.0)) >= 0.75
                        and float(rec.get("card_conf", 0.0)) >= 0.75
                        and float(rec.get("card_long_px", 0.0)) >= 120.0
                    ):
                        rec_fallback = process_image_pipeline(
                            img_path, output_base_dir=None, split_name="api",
                            save_images=False, show_window=False, method="hybrid", detector=detector,
                            require_heel=False, heel_compensate=True
                        )
                        if rec_fallback.get("Trang_thai") == "Thành công":
                            rec = rec_fallback
                            heel_estimated = True
                            rec["warning"] = "Gót chân hơi khuất, hệ thống đã ước lượng kích thước theo trục bàn chân."

                vis = rec.pop("vis_image", None)
                vis_b64 = None
                if vis is not None:
                    try:
                        vh, vw = vis.shape[:2]
                        max_dim = 960
                        if max(vh, vw) > max_dim:
                            scale = max_dim / float(max(vh, vw))
                            vis_small = cv2.resize(vis, (int(vw * scale), int(vh * scale)), interpolation=cv2.INTER_AREA)
                        else:
                            vis_small = vis
                        _, buf = cv2.imencode('.jpg', vis_small, [cv2.IMWRITE_JPEG_QUALITY, 80])
                        vis_b64 = f"data:image/jpeg;base64,{base64.b64encode(buf).decode('utf-8')}"
                        del vis_small, buf
                    except Exception as enc_err:
                        print(f"Error encoding vis_image: {enc_err}", file=sys.stderr)
                    del vis
                release_memory()
    finally:
        slots.release()

    ok = rec["Trang_thai"] == "Thành công"
    return {
        "ok": ok,
        "length_cm": rec["Chieu_dai_cm"] if ok else None,
        "width_cm": rec["Chieu_rong_cm"] if ok else None,
        "vis_image": vis_b64 if ok else None,
        "card_detected_by": rec.get("card_detected_by", "YOLOv8/OpenCV"),
        "foot_segmented_by": rec.get("foot_segmented_by", "YOLOv8/OpenCV"),
        "foot_shape": rec.get("foot_shape") or rec.get("Dang_ban_chan", ""),
        "heel_visible": bool(rec.get("heel_visible", False)),
        "heel_estimated": bool(heel_estimated and ok),
        "distortion_error_pct": rec.get("Sai_so_goc_chup_pct", 0.0),
        "method": "HYBRID_OPENCV_YOLOV8",
        "warning": rec.get("warning", ""),
        "error": rec["error_message"],
    }
