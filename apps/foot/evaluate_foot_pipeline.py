#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Script độc lập đánh giá toàn diện pipeline đo bàn chân hiện tại (YOLOv8n-seg + Homography/PCA + Height Correction vs Ridge Regression).

Chạy khi đã có tập ảnh test (53 ảnh) và file số đo thực tế (subjects_clean.csv):
    python evaluate_foot_pipeline.py \
        --test-dir data/yolo_dataset/images/test \
        --gt-csv data/yolo_dataset/subjects_clean.csv \
        --output-csv evaluation_results.csv
"""

import argparse
import csv
import io
import math
import re
import sys
from contextlib import redirect_stdout
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np

# Bảo đảm import được src/ dù chạy từ thư mục gốc repo hay từ apps/foot
SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from src import doan  # noqa: E402
from src.yolo_y8.predict import load_detector  # noqa: E402

# Bảng quy đổi Size giày EU chính thức từ apps/api/server.js (cm -> EU)
SIZE_CHART = [
    (22.5, 36),
    (23.0, 37),
    (23.8, 38),
    (24.5, 39),
    (25.0, 40),
    (25.8, 41),
    (26.5, 42),
    (27.2, 43),
    (28.0, 44),
]

VALID_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def size_from_length_mm(length_mm: float) -> int:
    """Quy đổi chiều dài bàn chân (mm) sang cỡ giày EU theo đúng logic SIZE_CHART của backend."""
    length_cm = length_mm / 10.0
    for max_cm, eu_size in SIZE_CHART:
        if max_cm >= length_cm:
            return eu_size
    return SIZE_CHART[-1][1]


def load_ground_truth_mm(csv_path: Path) -> Dict[Tuple[int, str], Tuple[float, float]]:
    """
    Đọc số đo thực tế thủ công (Ground Truth) từ subjects_clean.csv.
    Trả về {(person_id_int, 'L'|'R'): (length_mm, width_mm)}.
    """
    gt: Dict[Tuple[int, str], Tuple[float, float]] = {}
    with open(csv_path, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            raw_pid = (row.get("person_id") or "").strip().lstrip("Pp")
            foot = (row.get("foot") or "").strip().upper()
            raw_len = (row.get("length_cm_raw") or row.get("length_cm") or "").strip()
            raw_wid = (row.get("width_cm_raw") or row.get("width_cm") or "").strip()
            if not raw_pid or foot not in ("L", "R") or not raw_len or not raw_wid:
                continue
            gt[(int(raw_pid), foot)] = (float(raw_len) * 10.0, float(raw_wid) * 10.0)
    return gt


def compute_metrics(errors_mm: List[float], with_within_3mm: bool = False) -> Dict[str, float]:
    """Tính MAE, RMSE, Max Error (mm) và tùy chọn tỷ lệ % <= 3mm."""
    arr = np.asarray(errors_mm, dtype=np.float64)
    abs_err = np.abs(arr)
    res = {
        "mae_mm": float(np.mean(abs_err)),
        "rmse_mm": float(math.sqrt(np.mean(arr ** 2))),
        "max_mm": float(np.max(abs_err)),
    }
    if with_within_3mm:
        res["within_3mm_pct"] = float(np.mean(abs_err <= 3.0) * 100.0)
    return res


def collect_test_images(test_dir: Path) -> List[Path]:
    return sorted(
        p for p in test_dir.rglob("*")
        if p.is_file() and p.suffix.lower() in VALID_EXTS
    )


def run_evaluation(
    test_dir: Path,
    gt_csv: Path,
    output_csv: Path,
    weights: Optional[str] = None,
    device: Optional[str] = None,
    require_heel: bool = False,
) -> int:
    if not test_dir.exists() or not test_dir.is_dir():
        print(f"[LỖI] Không tìm thấy thư mục ảnh kiểm thử: {test_dir}")
        print("Vui lòng bổ sung bộ ảnh test (53 ảnh) rồi chạy lại script.")
        return 1

    if not gt_csv.exists() or not gt_csv.is_file():
        print(f"[LỖI] Không tìm thấy file Ground Truth: {gt_csv}")
        print("Vui lòng bổ sung file subjects_clean.csv (cột person_id, foot, length_cm_raw, width_cm_raw).")
        return 1

    images = collect_test_images(test_dir)
    if not images:
        print(f"[LỖI] Thư mục {test_dir} không chứa file ảnh hợp lệ nào.")
        return 1

    gt = load_ground_truth_mm(gt_csv)
    if not gt:
        print(f"[LỖI] File {gt_csv} không đọc được cặp số đo Ground Truth hợp lệ nào.")
        return 1

    print(f"Đang nạp mô hình YOLOv8n-seg...")
    detector = load_detector(weights=weights, device=device)

    # Kiểm tra trước file length_model.json bằng force=True (bỏ qua cờ enabled=false trong config)
    ridge_model = doan.load_length_model(force=True)
    if ridge_model is None:
        print("[CẢNH BÁO] Không tìm thấy models/trained/length_model.json — cột Ridge sẽ để trống.")

    rows: List[Dict[str, object]] = []
    matched_count = 0
    success_count = 0

    for img_path in images:
        m = re.match(r"P(\d+)_([LR])_", img_path.name, re.IGNORECASE)
        if not m:
            rows.append({
                "file": img_path.name, "person_id": "", "foot": "", "status": "SKIPPED_NO_PERSON_ID",
                "heel_visible": "", "gt_length_mm": "", "gt_width_mm": "", "gt_eu_size": "",
                "pred_len_geom_mm": "", "err_len_geom_mm": "",
                "pred_len_ridge_mm": "", "err_len_ridge_mm": "",
                "pred_width_mm": "", "err_width_mm": "",
                "pred_eu_geom": "", "match_eu_geom": "",
                "pred_eu_ridge": "", "match_eu_ridge": "",
                "error": "Tên file không khớp định dạng P###_{L|R}_##",
            })
            continue

        pid = int(m.group(1))
        foot_side = m.group(2).upper()
        if (pid, foot_side) not in gt:
            rows.append({
                "file": img_path.name, "person_id": f"P{pid:03d}", "foot": foot_side, "status": "SKIPPED_NO_GT",
                "heel_visible": "", "gt_length_mm": "", "gt_width_mm": "", "gt_eu_size": "",
                "pred_len_geom_mm": "", "err_len_geom_mm": "",
                "pred_len_ridge_mm": "", "err_len_ridge_mm": "",
                "pred_width_mm": "", "err_width_mm": "",
                "pred_eu_geom": "", "match_eu_geom": "",
                "pred_eu_ridge": "", "match_eu_ridge": "",
                "error": f"Không có Ground Truth cho (P{pid:03d}, {foot_side})",
            })
            continue

        matched_count += 1
        gt_len_mm, gt_wid_mm = gt[(pid, foot_side)]
        gt_eu = size_from_length_mm(gt_len_mm)

        # Chạy pipeline đo hình học thuần (không bật Ridge ghi đè Chieu_dai_mm)
        with redirect_stdout(io.StringIO()):
            rec = doan.process_image_pipeline(
                img_path,
                output_base_dir=None,
                split_name="test",
                save_images=False,
                show_window=False,
                method="hybrid",
                detector=detector,
                require_heel=require_heel,
                heel_compensate=False,
            )

        if rec.get("Trang_thai") != "Thành công":
            rows.append({
                "file": img_path.name, "person_id": f"P{pid:03d}", "foot": foot_side, "status": "FAILED",
                "heel_visible": rec.get("Thay_got", ""), "gt_length_mm": round(gt_len_mm, 2),
                "gt_width_mm": round(gt_wid_mm, 2), "gt_eu_size": gt_eu,
                "pred_len_geom_mm": "", "err_len_geom_mm": "",
                "pred_len_ridge_mm": "", "err_len_ridge_mm": "",
                "pred_width_mm": "", "err_width_mm": "",
                "pred_eu_geom": "", "match_eu_geom": "",
                "pred_eu_ridge": "", "match_eu_ridge": "",
                "error": rec.get("error_message", ""),
            })
            continue

        success_count += 1
        # Nếu config đang bật length_model=true, tách lại số đo hình học gốc chưa qua Ridge nếu có;
        # mặc định hiện tại length_model.enabled=false nên rec["Chieu_dai_mm"] chính là hình học L_height_corr.
        cfg_len_enabled = doan.load_config().get("measure", {}).get("length_model", {}).get("enabled", False)
        if cfg_len_enabled:
            raise RuntimeError("yolo_config.yaml đang bật length_model.enabled=true; hãy đặt false để đo đúng hình học L_height_corr.")

        pred_len_geom_mm = float(rec["Chieu_dai_mm"])
        pred_wid_mm = float(rec["Chieu_rong_mm"])
        err_len_geom_mm = pred_len_geom_mm - gt_len_mm
        err_wid_mm = pred_wid_mm - gt_wid_mm

        pred_eu_geom = size_from_length_mm(pred_len_geom_mm)
        match_eu_geom = int(pred_eu_geom == gt_eu)

        pred_len_ridge_mm: Optional[float] = None
        err_len_ridge_mm: Optional[float] = None
        pred_eu_ridge: Optional[int] = None
        match_eu_ridge: Optional[int] = None

        feats = rec.get("length_features")
        if ridge_model is not None and feats is not None:
            pred_cm = doan.predict_length_cm(feats, force=True)
            if pred_cm is not None:
                pred_len_ridge_mm = round(pred_cm * 10.0, 2)
                err_len_ridge_mm = pred_len_ridge_mm - gt_len_mm
                pred_eu_ridge = size_from_length_mm(pred_len_ridge_mm)
                match_eu_ridge = int(pred_eu_ridge == gt_eu)

        rows.append({
            "file": img_path.name,
            "person_id": f"P{pid:03d}",
            "foot": foot_side,
            "status": "OK",
            "heel_visible": rec.get("Thay_got", ""),
            "gt_length_mm": round(gt_len_mm, 2),
            "gt_width_mm": round(gt_wid_mm, 2),
            "gt_eu_size": gt_eu,
            "pred_len_geom_mm": round(pred_len_geom_mm, 2),
            "err_len_geom_mm": round(err_len_geom_mm, 2),
            "pred_len_ridge_mm": pred_len_ridge_mm if pred_len_ridge_mm is not None else "",
            "err_len_ridge_mm": round(err_len_ridge_mm, 2) if err_len_ridge_mm is not None else "",
            "pred_width_mm": round(pred_wid_mm, 2),
            "err_width_mm": round(err_wid_mm, 2),
            "pred_eu_geom": pred_eu_geom,
            "match_eu_geom": match_eu_geom,
            "pred_eu_ridge": pred_eu_ridge if pred_eu_ridge is not None else "",
            "match_eu_ridge": match_eu_ridge if match_eu_ridge is not None else "",
            "error": "",
        })

    output_csv.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "file", "person_id", "foot", "status", "heel_visible",
        "gt_length_mm", "gt_width_mm", "gt_eu_size",
        "pred_len_geom_mm", "err_len_geom_mm",
        "pred_len_ridge_mm", "err_len_ridge_mm",
        "pred_width_mm", "err_width_mm",
        "pred_eu_geom", "match_eu_geom",
        "pred_eu_ridge", "match_eu_ridge",
        "error",
    ]
    with open(output_csv, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    ok_rows = [r for r in rows if r["status"] == "OK"]
    print("\n" + "=" * 86)
    print("BẢNG TỔNG HỢP ĐÁNH GIÁ PIPELINE ĐO BÀN CHÂN (ĐƠN VỊ: mm)")
    print("=" * 86)
    print(f"- Thư mục ảnh kiểm thử   : {test_dir}")
    print(f"- File Ground Truth      : {gt_csv}")
    print(f"- Tổng ảnh quét / có GT  : {len(images)} / {matched_count}")
    print(f"- Số ảnh đo thành công   : {success_count}/{matched_count} (require_heel={require_heel})")
    print("-" * 86)

    if not ok_rows:
        print("[CẢNH BÁO] Không có ảnh nào đo thành công để tính chỉ số.")
        print(f"Đã lưu chi tiết từng ảnh tại: {output_csv}")
        return 0

    m_geom = compute_metrics([float(r["err_len_geom_mm"]) for r in ok_rows], with_within_3mm=True)
    m_wid = compute_metrics([float(r["err_width_mm"]) for r in ok_rows], with_within_3mm=False)
    acc_eu_geom = float(np.mean([int(r["match_eu_geom"]) for r in ok_rows]) * 100.0)

    ridge_ok = [r for r in ok_rows if r["err_len_ridge_mm"] != ""]
    m_ridge = compute_metrics([float(r["err_len_ridge_mm"]) for r in ridge_ok], with_within_3mm=True) if ridge_ok else None
    acc_eu_ridge = float(np.mean([int(r["match_eu_ridge"]) for r in ridge_ok]) * 100.0) if ridge_ok else None

    header = f"{'Hạng mục đánh giá':<46} | {'MAE':>7} | {'RMSE':>7} | {'Max':>7} | {'<= 3mm':>7} | {'Đúng EU':>7}"
    print(header)
    print("-" * len(header))
    print(
        f"{'1. Chiều dài (Hình học + hiệu chỉnh độ cao)':<46} | "
        f"{m_geom['mae_mm']:>7.2f} | {m_geom['rmse_mm']:>7.2f} | {m_geom['max_mm']:>7.2f} | "
        f"{m_geom['within_3mm_pct']:>6.1f}% | {acc_eu_geom:>6.1f}%"
    )
    if m_ridge is not None and acc_eu_ridge is not None:
        print(
            f"{'2. Chiều dài (Đã dùng Ridge length_model.json)':<46} | "
            f"{m_ridge['mae_mm']:>7.2f} | {m_ridge['rmse_mm']:>7.2f} | {m_ridge['max_mm']:>7.2f} | "
            f"{m_ridge['within_3mm_pct']:>6.1f}% | {acc_eu_ridge:>6.1f}%"
        )
    print(
        f"{'3. Chiều rộng (Hình học + hiệu chỉnh độ cao)':<46} | "
        f"{m_wid['mae_mm']:>7.2f} | {m_wid['rmse_mm']:>7.2f} | {m_wid['max_mm']:>7.2f} | "
        f"{'—':>7} | {'—':>7}"
    )
    print("=" * 86)
    print(f"File chi tiết từng ảnh: {output_csv.resolve()}")
    return 0


def main():
    parser = argparse.ArgumentParser(
        description="Đánh giá độc lập pipeline đo bàn chân trên tập kiểm thử (so sánh Hình học vs Ridge)."
    )
    parser.add_argument(
        "--test-dir",
        type=Path,
        default=SCRIPT_DIR / "data" / "yolo_dataset" / "images" / "test",
        help="Thư mục chứa 53 ảnh tập kiểm thử",
    )
    parser.add_argument(
        "--gt-csv",
        type=Path,
        default=SCRIPT_DIR / "data" / "yolo_dataset" / "subjects_clean.csv",
        help="File CSV chứa số đo thực tế thủ công (person_id, foot, length_cm_raw, width_cm_raw)",
    )
    parser.add_argument(
        "--output-csv",
        type=Path,
        default=SCRIPT_DIR / "outputs" / "yolo_y8" / "evaluation_results.csv",
        help="Đường dẫn file CSV kết quả chi tiết từng ảnh",
    )
    parser.add_argument("--weights", type=str, default=None, help="Đường dẫn weights .pt (mặc định theo yolo_config.yaml)")
    parser.add_argument("--device", type=str, default=None, help="Thiết bị ('cpu', '0', 'mps')")
    parser.add_argument(
        "--require-heel",
        action="store_true",
        default=False,
        help="Bật lọc từ chối ảnh che gót (mặc định tắt để đo toàn bộ 53 ảnh test)",
    )
    args = parser.parse_args()

    raise SystemExit(
        run_evaluation(
            test_dir=args.test_dir,
            gt_csv=args.gt_csv,
            output_csv=args.output_csv,
            weights=args.weights,
            device=args.device,
            require_heel=args.require_heel,
        )
    )


if __name__ == "__main__":
    main()
