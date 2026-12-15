# Hướng dẫn sử dụng NASneaker_DoAnTotNghiep

**Mục lục** · [Tải mã nguồn](#tai) · [Cấu trúc dự án](#cautruc) · [Cấu hình](#cauhinh) · [Chạy và dừng bằng Docker](#docker)

<a id="tai"></a>
## 1. Tải mã nguồn từ GitHub

Chọn một trong hai cách sau.

**Cách 1 — Tải ZIP**

1. Mở [NASneaker_DoAnTotNghiep trên GitHub](https://github.com/dtc235230001-png/NASneaker_DoAnTotNghiep).
2. Bấm **Code → Download ZIP** rồi giải nén vào một thư mục.
3. Mở cửa sổ dòng lệnh tại thư mục chứa `docker-compose.yml`.

**Cách 2 — Clone bằng Git**

Nếu đã cài Git, mở cửa sổ dòng lệnh và chạy lần lượt hai lệnh sau.

```bash
git clone https://github.com/dtc235230001-png/NASneaker_DoAnTotNghiep.git
cd NASneaker_DoAnTotNghiep
```

Các đường dẫn và lệnh bên dưới đều tính từ thư mục gốc chứa `docker-compose.yml`.

<a id="cautruc"></a>
## 2. Cấu trúc dự án

| Thành phần | Chức năng | Cổng mặc định trên máy chạy Docker |
|---|---|---|
| `apps/web/` | Cửa hàng trực tuyến dùng Vite và React | 9402 |
| `apps/admin/` | Trang quản trị dùng Vite và React, truy cập tại `/admin/` | 9401 |
| `apps/api/` | Backend Express và Mongoose | 9400 |
| `mongo` trong `docker-compose.yml` | Cơ sở dữ liệu MongoDB | 9403 |
| `apps/foot/` | Đo bàn chân bằng YOLOv8n-seg với thẻ ID-1 làm vật tham chiếu | 9404 |

Docker chỉ mở cổng 9403 và 9404 trên `127.0.0.1` của máy chạy Docker.

- [docker-compose.yml](docker-compose.yml) cấu hình năm dịch vụ trên. [DOCKER.md](DOCKER.md) hướng dẫn triển khai bằng Docker.
- `nginx/nasneaker.naot.me.conf` cấu hình Nginx trên máy chủ. Thư mục `docker/` chứa cấu hình Nginx cho web và admin.
- `qdrant_data/` chứa dữ liệu vector. Các tệp `shoe_agent.py`, `rag_inference.py`, `ingest_vector_db.py`, `product_rag.py` và `rag_storage_ingest.py` phục vụ trợ lý và hệ thống truy xuất dữ liệu để trả lời câu hỏi (RAG). Thư mục `scripts/eval/` chứa mã và kết quả đánh giá.
- `docs/` chứa báo cáo và chính sách của cửa hàng.

<a id="cauhinh"></a>
## 3. Chuẩn bị cấu hình trước khi chạy

Cài Docker kèm Docker Compose và khởi động Docker. Bản tải từ GitHub không kèm các tệp `.env` cá nhân. Tự tạo tệp cần dùng, mỗi dòng ghi một biến theo dạng `TÊN_BIẾN=giá_trị`.

### Kiểm tra kết nối MongoDB

Mở `docker-compose.yml`, tìm `MONGODB_URI` trong `services → api → environment`. Giá trị này **ghi đè** biến cùng tên trong `apps/api/.env`. Để chạy thử với MongoDB nội bộ, kiểm tra hoặc sửa dòng đó thành

```yaml
MONGODB_URI: mongodb://mongo:27017/nasneaker
```

API kết nối tới dịch vụ `mongo` qua cổng nội bộ 27017. Cổng 9403 dùng khi kết nối từ máy chạy Docker. Nếu thấy thông tin đăng nhập có sẵn trong URI, hãy thay bằng cấu hình nội bộ trên trước khi chạy thử.

### Điền biến theo tính năng

| Tệp cần tạo | Biến cần điền | Mục đích |
|---|---|---|
| `apps/api/.env` | `JWT_SECRET`, `ADMIN_EMAIL` | Tự đặt khóa bí mật để ký JWT và điền email quản trị |
| `apps/api/.env` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập bằng Google |
| `apps/api/.env` | `GEMINI_API_KEY` | Tính năng API dùng Gemini |
| `.env` ở thư mục gốc | `BASE_URL`, `API_KEY` | Địa chỉ và khóa truy cập dịch vụ mô hình cho các mô-đun Python |
| `.env` ở thư mục gốc | `EMBEDDING_MODEL`, `RERANKER_MODEL`, `LLM_MODEL` | Tên mô hình tạo vector, xếp hạng lại và sinh câu trả lời |

Chỉ cần cấu hình các mô hình tương ứng khi dùng RAG. Docker Compose không khởi chạy riêng các tập lệnh Python ở thư mục gốc.

<a id="docker"></a>
## 4. Chạy, kiểm tra và dừng bằng Docker

### Khởi động

```bash
docker compose up -d --build
```

Khi khởi động lần đầu, nếu bộ sưu tập `products` còn trống, API tự nạp 14 sản phẩm mẫu từ `apps/api/data/initialProducts.json`. Để tắt tính năng này, đặt `AUTO_SEED=false` trong `apps/api/.env` trước khi khởi động.

Theo dõi nhật ký API bằng lệnh sau. Nhấn **Ctrl+C** để thoát chế độ xem nhật ký. Các dịch vụ vẫn chạy.

```bash
docker compose logs -f api
```

### Mở ứng dụng và kiểm tra dịch vụ đo

- Mở [cửa hàng](http://localhost:9402/) hoặc [trang quản trị](http://localhost:9401/admin/).
- Kiểm tra [trạng thái API](http://localhost:9400/health) và [trạng thái dịch vụ đo bàn chân](http://localhost:9404/health) bằng `GET /health`.

Trên máy chạy Docker, dùng lệnh sau để gửi ảnh mẫu đến `POST /measure` qua trường `file`.

```bash
curl -F file=@apps/foot/samples/P038_R_01.jpg localhost:9404/measure
```

Khi đo thành công, kết quả có chiều dài `length_cm` và chiều rộng `width_cm` tính bằng cm. Nếu đo thất bại, xem trường `error`.

### Nạp lại sản phẩm mẫu khi cần

**Cảnh báo** — `seed.js` xóa toàn bộ sản phẩm hiện có trong cơ sở dữ liệu đang kết nối trước khi nạp lại 14 sản phẩm mẫu. Chỉ chạy khi đã kiểm tra đúng cơ sở dữ liệu và chấp nhận thay thế dữ liệu sản phẩm.

```bash
docker compose exec api node seed.js
```

### Dừng dự án và giữ dữ liệu

```bash
docker compose down
```

Lệnh này giữ lại hai volume `mongo-data` (dữ liệu MongoDB nội bộ) và `uploads` (ảnh tải lên).

**Lưu ý bảo mật** — Không ghi trực tiếp secret, khóa API hoặc mật khẩu thật vào mã nguồn hay `docker-compose.yml`. Không đẩy tệp `.env` chứa thông tin bí mật lên GitHub.
