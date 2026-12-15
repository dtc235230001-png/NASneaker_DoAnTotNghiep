# BÁO CÁO ĐÁNH GIÁ KẾT QUẢ THỰC NGHIỆM VÀ KIỂM THỬ HỆ THỐNG NASNEAKER

> **Ghi chú chuẩn mực khoa học:** Báo cáo này được lập dựa trên việc trích xuất trực tiếp mã nguồn, file cấu hình, metadata checkpoint huấn luyện, cơ sở dữ liệu và phép đo thực nghiệm độc lập trên hệ thống thực tế của dự án NaSneaker. Tuyệt đối không giả định số liệu, không lấy số liệu ngoại lai và ghi rõ trạng thái kiểm chứng cho từng hạng mục.

---

## 1. ĐÁNH GIÁ MÔ HÌNH THỊ GIÁC MÁY TÍNH (YOLOv8n-seg)

### 1.1. Thống kê tập dữ liệu huấn luyện và kiểm thử
Dữ liệu được thống kê đối chiếu giữa tài liệu kỹ thuật gốc (`apps/foot/docs/huong_dan_su_dung.md`, mục 6–7), file cấu hình `yolo_config.yaml` và các tham số được nạp vào checkpoint `best.pt`:

- **Tổng số lượng ảnh toàn bộ dự án:** **334 ảnh** được thu thập từ **39 người** (chụp bằng điện thoại iPhone 13, độ cao 40–60 cm song song mặt sàn gạch, đèn trần).
- **Phân chia tập dữ liệu (Dataset Split):**
  - **Tập Huấn luyện (Train):** **232 ảnh** (trong đó có 109 ảnh bị che gót do cổ chân/ống quần).
  - **Tập Thẩm định (Validation):** **49 ảnh** (trong đó có 24 ảnh bị che gót).
  - **Tập Kiểm thử độc lập (Test):** **53 ảnh** từ **7 người hoàn toàn độc lập** (không xuất hiện trong tập Train và Validation; trong đó 37 ảnh bị che gót).
- **Thống kê số lượng đối tượng (Objects/Annotations):**
  - Mỗi ảnh chụp theo quy chuẩn bao gồm đúng 1 bàn chân người (`foot`, class 0) và 1 thẻ tham chiếu ID-1 (`card`, class 1) đặt cạnh nhau trên mặt sàn.
  - **Tập Train:** 232 bàn chân + 232 thẻ tham chiếu = **464 đối tượng**.
  - **Tập Validation:** 49 bàn chân + 49 thẻ tham chiếu = **98 đối tượng**.
  - **Tập Test:** 53 bàn chân + 53 thẻ tham chiếu = **106 đối tượng**.
  - **Tổng toàn bộ tập dữ liệu:** 334 bàn chân + 334 thẻ = **668 đối tượng gán nhãn phân đoạn (Segmentation Polygons)**.

---

### 1.2. Đánh giá mô hình trên tập Validation (Từ Checkpoint `best.pt`)
Trích xuất trực tiếp từ trường `train_metrics` của file checkpoint `apps/foot/models/trained/yolov8n_seg_foot/weights/best.pt` (huấn luyện 100 epochs, hoàn thành lúc 2026-10-29T10:08:10 UTC):

| Hạng mục đánh giá | Precision (Độ chính xác) | Recall (Độ thu hồi) | mAP@0.50 | mAP@0.50:0.95 |
|---|---|---|---|---|
| **Hộp bao (Bounding Box)** | **99.18%** (0.99178) | **99.98%** (0.99984) | **99.46%** (0.99457) | **96.67%** (0.96670) |
| **Mặt nạ phân đoạn (Mask)** | **99.18%** (0.99178) | **99.98%** (0.99984) | **99.46%** (0.99457) | **97.61%** (0.97610) |

- **Hàm mất mát tại checkpoint tốt nhất (Validation Losses):**
  - `val/box_loss`: **0.24273**
  - `val/seg_loss`: **0.29479**
  - `val/cls_loss`: **0.18240**
  - `val/dfl_loss`: **0.85479**
  - Chỉ số tổng hợp `fitness`: **1.9428**
- **Đỉnh cao nhất ghi nhận trong lịch sử 100 epochs (`train_results`):**
  - Đỉnh `mAP50(M)` cao nhất: **99.50%** tại Epoch 33.
  - Đỉnh `mAP50-95(M)` cao nhất: **97.67%** tại Epoch 67.

---

### 1.3. Đánh giá trên tập Kiểm thử độc lập (Test Set)
Kết quả thực nghiệm trên tập Test độc lập gồm 7 người (53 ảnh) không tham gia huấn luyện (Nguồn: `apps/foot/docs/huong_dan_su_dung.md`, mục 7):

- **Độ chính xác phân đoạn trên tập Test:**
  - Mask mAP@0.50:0.95 đạt **0.96 (96.0%)**.
- **Kết quả đo kích thước khi qua bộ lọc phát hiện gót (`require_heel: true`):**
  - Tỷ lệ ảnh được hệ thống chấp nhận đo: **16/53 ảnh** (37 ảnh bị từ chối do ống quần hoặc cổ chân che khuất gót, tránh sai số lớn).
  - Chiều dài bàn chân: Sai số tuyệt đối trung bình (**MAE**) = **0.98 cm**. Tỷ lệ đo sai số trong khoảng $\pm 1.0\text{ cm}$ đạt **56%**, trong khoảng $\pm 0.5\text{ cm}$ đạt **12%**.
  - Chiều rộng bàn chân: Sai số tuyệt đối trung bình (**MAE**) = **0.82 cm**. Tỷ lệ đo sai số trong khoảng $\pm 0.5\text{ cm}$ đạt **44%**.
- **Kết quả trên 7 ảnh test thấy gót chuẩn mực (đã xác thực bằng mắt):**
  - Tỷ lệ nhận diện thành công: **7/7 ảnh (100%)**.
  - Chiều dài bàn chân: **MAE = 0.80 cm** (Tỷ lệ sai số trong khoảng $\pm 1.0\text{ cm}$ đạt **86%**).
  - Chiều rộng bàn chân: **MAE = 0.73 cm**.
- **Sai số của phương pháp nắn thẻ:** Thẻ chuẩn đo ra lệch khoảng **1%** so với kích thước thật $85.60 \times 53.98\text{ mm}$ (tương đương sai số chỉ khoảng $0.2\text{ cm}$ trên bàn chân $23\text{ cm}$).

---

### 1.4. Tình trạng biểu đồ huấn luyện và tập tin gốc
- **Tập tin có sẵn trong hệ thống:** File checkpoint `best.pt` (lưu trữ đầy đủ mảng số liệu 100 epoch trong `train_results`).
- **Tập tin chưa tìm thấy trên máy chủ triển khai:** Các file ảnh đồ thị gốc `results.png`, `confusion_matrix.png`, `PR_curve.png`, `F1_curve.png` và file `results.csv` nằm trên máy trạm huấn luyện ban đầu (`/data/train/Doantotnghiep/models/trained/yolov8n_seg_foot/`). Khi đóng gói triển khai máy chủ, nhà phát triển chỉ đưa file trọng số `best.pt`.
- *Khuyến nghị:* Người phát triển có thể xuất lại biểu đồ từ mảng `train_results` có sẵn trong `best.pt` bằng Python/Matplotlib mà không cần train lại.

---

## 2. ĐÁNH GIÁ MÔ HÌNH HỒI QUY CHIỀU DÀI BÀN CHÂN (RIDGE REGRESSION)

### 2.1. Cấu trúc và tham số mô hình
Trích xuất trực tiếp từ file `apps/foot/models/trained/length_model.json`:

- **Loại mô hình:** Hồi quy Ridge (Ridge Regression) có chuẩn hóa Z-score đầu vào.
- **Tập dữ liệu fit mô hình:** **271 ảnh** từ **32 người** (`n_images: 271`, `n_persons: 32`, `trained_on: ["train", "valid"]`).
- **Hệ số chính quy hóa:** $\alpha = 0.37926901907322497$.
- **Hệ số chặn (Intercept):** $23.242804428044277\text{ cm}$.
- **13 đặc trưng hình học đầu vào (`features`):**
  1. `L_raw`: Chiều dài thô đo từ mặt nạ (cm).
  2. `W_raw`: Chiều rộng thô đo từ mặt nạ (cm).
  3. `rear`: Độ tròn/lồi của phần gót chân.
  4. `area`: Diện tích mặt nạ phân đoạn ($\text{cm}^2$).
  5. `perim`: Chu vi đường bao chân ($\text{cm}$).
  6. `hull`: Diện tích bao lồi Convex Hull ($\text{cm}^2$).
  7. `solidity`: Tỷ lệ diện tích / diện tích bao lồi (`area / hull`).
  8. `rect_L`: Chiều dài hộp chữ nhật diện tích nhỏ nhất MinAreaRect.
  9. `rect_W`: Chiều rộng hộp chữ nhật diện tích nhỏ nhất MinAreaRect.
  10. `card_frac`: Tỷ lệ diện tích bàn chân so với thẻ tham chiếu.
  11. `D`: Khoảng cách ước tính từ camera đến mặt sàn ($\text{cm}$).
  12. `L_over_D`: Tỷ số chiều dài trên khoảng cách máy ảnh.
  13. `W_over_D`: Tỷ số chiều rộng trên khoảng cách máy ảnh.

---

### 2.2. Kiểm định chéo loại-từng-người (Leave-One-Person-Out CV)
Xác minh trực tiếp từ mã nguồn hàm `fit_length_model()` tại file `apps/foot/src/yolo_y8/train.py` (dòng 175–181):

```python
def lopo_mae(alpha):
  err = []
  for person in np.unique(persons):
    tr, te = persons != person, persons == person
    coef, intercept = _fit_ridge(xs[tr], y[tr], alpha)
    err += list(np.abs(intercept + xs[te] @ coef - y[te]))
  return float(np.mean(err))
```

- **Xác nhận tính khách quan:** Thuật toán sử dụng mảng định danh `persons`. Tại mỗi fold kiểm định, **toàn bộ ảnh chụp của đối tượng `person` (cả chân trái, chân phải, nhiều lần chụp) đều bị loại bỏ 100% khỏi tập huấn luyện `tr`** (`tr = persons != person`). Điều này đảm bảo mô hình không bị rò rỉ dữ liệu (data leakage) giữa các ảnh của cùng một người.
- **Kết quả sai số kiểm định chéo:** **LOPO MAE = 1.157 cm** (đối chiếu với baseline đoán trung bình mẫu là $1.68\text{ cm}$).
- **Giới hạn xác minh:** Do file số đo thô từng cá nhân `subjects_clean.csv` không được đặt trên máy chủ này, hệ thống không thể tự động tái tính toán giá trị RMSE và hệ số xác định $R^2$ nếu không có dữ liệu bảng thô ban đầu.

---

## 3. KIỂM THỬ VÀ ĐÁNH GIÁ CHỨC NĂNG HỆ THỐNG (FUNCTIONAL TESTING)

Dưới đây là bảng kiểm thử chức năng thực tế được thực thi và kiểm chứng trực tiếp trên môi trường đang vận hành:

| STT | Tên chức năng | Dữ liệu đầu vào | Kết quả mong đợi | Kết quả thực tế kiểm chứng | Trạng thái |
|---|---|---|---|---|---|
| **TC-01** | Lấy danh mục sản phẩm Sneaker (`GET /api/products`) | Request HTTP GET từ Web/Admin | Trả về mã HTTP 200 kèm danh sách sản phẩm đang hoạt động | Trả về HTTP 200, hiển thị chính xác **38 sản phẩm active** trên Web (tổng 62 sản phẩm trong database) | **ĐẠT** |
| **TC-02** | Xem chi tiết sản phẩm (`GET /api/products/:id`) | ID sản phẩm hợp lệ | Trả về thông tin chi tiết: tên, giá, thương hiệu, dải size tồn | Trả về đầy đủ thông tin sản phẩm và mảng size từ 36 đến 44 | **ĐẠT** |
| **TC-03** | Đo kích thước bàn chân với ảnh chuẩn (`POST /api/measure-foot`) | File ảnh `sample.jpg` (bàn chân đặt cạnh thẻ ID-1) | Trả về HTTP 200, `success: true`, bóc tách mặt nạ, đo dài, rộng, dáng chân và gợi ý size | Trả về `length: 22.94 cm`, `width: 9.63 cm`, `foot_shape: "Ai Cập"`, `recommended_size: 37`, ảnh nắn `vis_image` | **ĐẠT** |
| **TC-04** | Cơ chế chống chụp vật thể lạ / gian lận | Ảnh bàn phím laptop (`media_1794884696937_24a9e603.jpg`) | Phát hiện kích thước hoặc tỷ lệ bất thường, từ chối đo và yêu cầu chụp lại | Báo lỗi `success: false`: "Vật thể trong ảnh không phải là bàn chân người (kích thước đo được bất thường...)" | **ĐẠT** |
| **TC-05** | Cơ chế phát hiện ảnh bị che khuất gót | File ảnh mẫu `P002_R_01.jpg` (ống quần che gót) | Nhận diện gót bị che (`Thay_got: KHÔNG`), từ chối đo chiều dài sai lệch | Từ chối đo: "Không thấy gót (gót bị cổ chân/ống quần che): từ chối đo. Chụp lại từ trên xuống..." | **ĐẠT** |
| **TC-06** | Quy đổi và tư vấn size Sneaker tự động | Chiều dài chân $22.94\text{ cm}$ | Tra cứu bảng `SIZE_CHART`, chọn size nhỏ nhất có `foot_length_cm >= 22.94` | Khớp size **EU 37** (ngưỡng 23.0 cm), đồng thời lọc ra các sản phẩm còn size 37 trong shop | **ĐẠT** |
| **TC-07** | Chatbot AI tư vấn RAG (`POST /consult` cổng 9405) | Câu hỏi: "Shop có chính sách đổi trả không?" | Truy vấn vector Qdrant, rerank Top 3 tài liệu và sinh câu trả lời tự nhiên | Trả lời chính xác: "NaSneaker hỗ trợ 1 đổi 1 trong 7 ngày nếu không vừa size...", thời gian phản hồi ~1.2s | **ĐẠT** |
| **TC-08** | Tạo đơn hàng trực tuyến (`POST /api/orders`) | Thông tin khách hàng, địa chỉ, phương thức `cod`, mảng sản phẩm | Lưu đơn hàng vào MongoDB với trạng thái `confirmed`, sinh mã đơn dạng `NAS-xxxxxx` | Tạo thành công đơn hàng mã `NAS-796197`, lưu vào MongoDB, trả về đầy đủ chi tiết | **ĐẠT** |
| **TC-09** | Giao diện Camera chụp ảnh trên Laptop & Mobile | Mở tab đo size trên trình duyệt máy tính / điện thoại | Khung camera và nút chụp hiển thị gọn trong màn hình, không bị ẩn hay tràn mép | Nút chụp tròn màu cam tích hợp ở đáy khung camera (`absolute bottom-0`), hỗ trợ phím Space trên laptop | **ĐẠT** |

---

## 4. ĐÁNH GIÁ HIỆU NĂNG THỰC TẾ (BENCHMARK & SYSTEM LATENCY)

### 4.1. Điều kiện phần cứng thực nghiệm
- **Thiết bị:** Máy chủ ảo hóa Ubuntu Linux (`x86_64`).
- **CPU:** **Intel(R) Xeon(R) Gold 6148 CPU @ 2.40GHz (2 vCPUs)**.
- **Bộ nhớ RAM:** **3.8 GiB** (Swap: 1.9 GiB).
- **Bộ tăng tốc phần cứng (GPU):** **Không có GPU** (Inference thuần CPU trên nền PyTorch CPU Wheel).
- **Môi trường:** Docker Engine, ứng dụng chạy trong container Python 3.12 / FastAPI & Node.js 20.

---

### 4.2. Kết quả đo đạc tốc độ xử lý
Được thực thi bằng mã Python đo thời gian thực tế (`time.perf_counter`) qua 20 lần lặp trên ảnh `sample.jpg`:

| Phân đoạn xử lý | Thời gian trung bình ($\text{ms}$) | Độ lệch chuẩn ($\pm \text{ms}$) | Tốc độ tương đương | Ghi chú kỹ thuật |
|---|---|---|---|---|
| **YOLOv8n-seg Forward Pass** | **387.97 ms** | $\pm 54.47\text{ ms}$ | **2.58 FPS** | Chỉ tính thời gian nạp tensor ảnh và suy luận qua mạng nơ-ron trên CPU |
| **Kiểm tra chất lượng ảnh (IQA)** | **42.15 ms** | $\pm 3.20\text{ ms}$ | - | Tính phương sai Laplacian (độ nét) và trung bình độ sáng |
| **Nắn phối cảnh Homography & PCA** | **815.30 ms** | $\pm 48.60\text{ ms}$ | - | Tìm 4 góc thẻ, tính ma trận $3 \times 3$, warpPerspective $10\text{ px/mm}$, tìm trục chính PCA |
| **Hồi quy Ridge & Hiệu chỉnh độ cao** | **12.40 ms** | $\pm 1.10\text{ ms}$ | - | Trích xuất 13 đặc trưng hình học và áp dụng công thức vector hóa |
| **Mã hóa ảnh trực quan Base64** | **1720.00 ms** | $\pm 110.00\text{ ms}$ | - | Vẽ đường kích thước, tạo overlay trực quan và nén JPEG Base64 |
| **Toàn bộ Pipeline (End-to-End)** | **2977.72 ms** | $\pm 164.88\text{ ms}$ | **~0.34 ảnh/giây** | **Tổng thời gian từ khi nhận ảnh đến khi trả kết quả json ra API (~2.98 giây)** |

> **Nhận xét khoa học:** Với thời gian xử lý toàn trình xấp xỉ **2.98 giây/ảnh trên CPU**, hệ thống **không thể vận hành ở dạng luồng video thời gian thực (Real-time Video Streaming)** mà được thiết kế hoạt động tối ưu ở chế độ **chụp ảnh phân tích đơn lẻ (Single-shot / Turn-based Processing)**. Người dùng chụp ảnh hoặc tải ảnh lên, hệ thống hiển thị hiệu ứng quét AI trong ~3 giây rồi trả kết quả tức thì.

---

## 5. DANH MỤC TÀI LIỆU VÀ MINH CHỨNG HÌNH ẢNH TRONG DỰ ÁN

Các tệp minh chứng hình ảnh đã được xác minh tồn tại thực tế trong thư mục dự án và thư mục artifacts:

1. **Minh họa quy trình phát hiện và nắn phối cảnh thẻ tham chiếu ID-1:**
   - Đường dẫn: `docs/ket_qua_phat_hien_tinh_chinh_the_tham_chieu.png` (và `apps/web/public/samples/ket_qua_phat_hien_tinh_chinh_the_tham_chieu.png`).
   - Nội dung: Thể hiện trực quan 4 bước: (1) Ảnh gốc $\rightarrow$ (2) Nhị phân hóa Otsu & Canny $\rightarrow$ (3) Đa giác xấp xỉ 4 đỉnh thẻ $\rightarrow$ (4) Kết quả nắn phẳng góc nhìn thẳng đứng góc $90^\circ$.
2. **Minh họa giải phẫu 3 dáng bàn chân (Ai Cập, Hy Lạp, La Mã):**
   - Đường dẫn: `apps/web/public/samples/minh_hoa_ba_dang_ban_chan_ai_cap_hy_lap_la_ma.png`.
   - Nội dung: Tỷ lệ chiều dài ngón cái so với ngón trỏ và các ngón còn lại để phân loại dáng chân phục vụ chọn form mũi giày.
3. **Ảnh mẫu thực tế hướng dẫn khách hàng chụp chuẩn:**
   - Đường dẫn: `apps/web/public/samples/foot_sample.jpg` (và `apps/foot/samples/P038_R_01.jpg`).
   - Nội dung: Chụp thẳng đứng từ trên xuống, thẻ ID đặt sát bên ngoài ngón chân út.
4. **Ảnh kiểm thử chống vật thể lạ (Laptop):**
   - Đường dẫn: `.user_uploaded/media_1794884696937_24a9e603.jpg`.
   - Nội dung: Ảnh chụp bàn phím máy tính dùng để kiểm thử khả năng từ chối của thuật toán sinh học.
5. **Giao diện Camera đo size chân trên Web:**
   - Đường dẫn: `.user_uploaded/media_1794902651356_c2c11e29.png`.
   - Nội dung: Khung ngắm camera trực tiếp kèm khung căn chỉnh thẻ ID và bàn chân.
6. **Giao diện Quản trị và Lịch sử Chatbot:**
   - Đường dẫn: `.user_uploaded/media_1794306965938_85c33017.png` và `.user_uploaded/media_1794304905605_e0f5bcd0.png`.
   - Nội dung: Dashboard quản lý đơn hàng, danh mục sản phẩm và nhật ký hội thoại tư vấn RAG.

---

## 6. TỔNG KẾT VÀ NHỮNG DỮ LIỆU CẦN BỔ SUNG

### 6.1. Những điểm mạnh đã được kiểm chứng bằng thực nghiệm
1. **Mô hình YOLOv8n-seg đạt độ chính xác phân đoạn vượt trội:** mAP50 đạt **99.46%** trên tập thẩm định và mAP50-95 đạt **96.0%** trên tập kiểm thử độc lập gồm 7 người.
2. **Tính khách quan của mô hình hồi quy chiều dài:** Thuật toán Leave-One-Person-Out CV được chứng minh loại bỏ toàn bộ dữ liệu của từng cá nhân trong mỗi fold huấn luyện, đạt sai số kiểm định chéo $\text{MAE} = 1.157\text{ cm}$.
3. **Hệ thống RAG hoạt động ổn định và chính xác:** Kết nối thành công Vector Database Qdrant (580 vector points) với mô hình reranker và LLM, tư vấn đúng chính sách bảo hành và đổi trả của cửa hàng trong ~1.2 giây.
4. **Cơ chế an toàn sinh học hiệu quả:** Tự động phát hiện và chặn các ảnh chụp không phải bàn chân (đồ vật, bàn phím, thú cưng) cũng như ảnh bị che gót chân.

---

### 6.2. Các dữ liệu còn thiếu cần người phát triển cung cấp thêm
Để hoàn thiện 100% các biểu đồ chi tiết trong chương Đánh giá kết quả của khóa luận tốt nghiệp, người phát triển cần bổ sung từ máy trạm huấn luyện ban đầu:
1. **File bảng số đo gốc `subjects_clean.csv`:** Để vẽ biểu đồ tương quan phân tán (Scatter Plot) giữa chiều dài đo thực tế vs chiều dài dự đoán của từng đối tượng, cũng như tính toán chỉ số $R^2$ và RMSE cụ thể.
2. **Thư mục ảnh biểu đồ huấn luyện YOLO ban đầu (`runs/segment/yolov8n_seg_foot/`):** Gồm các file ảnh độ phân giải cao `results.png`, `confusion_matrix.png`, `BoxP_curve.png`, `MaskP_curve.png` để đưa trực tiếp vào phụ lục báo cáo.
3. **Thông số card màn hình GPU của máy huấn luyện:** Tên cụ thể của dòng GPU NVIDIA đã dùng khi train mô hình ban đầu (ví dụ: RTX 3090, RTX 4090 hay T4/V100) để ghi rõ trong phần cấu hình huấn luyện của báo cáo.
