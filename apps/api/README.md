# NA SNEAKER - BACKEND REST API (Node.js + Express + MongoDB)

Hệ thống Backend hoàn chỉnh kết nối cơ sở dữ liệu MongoDB phục vụ website bán giày sneaker và tính năng Đo Size Bàn Chân AI.

---

## 📁 Cấu Trúc Thư Mục

```
apps/api/
├── config/
│   └── db.js                   # Kết nối Mongoose với MongoDB
├── data/
│   └── initialProducts.json    # Dữ liệu 14 mẫu sneaker chính hãng ban đầu
├── models/
│   ├── Product.js              # Mongoose Schema Sản phẩm
│   ├── Order.js                # Mongoose Schema Đơn hàng (VietQR / COD)
│   └── FootMeasurement.js      # Mongoose Schema Kết quả đo size chân AI
├── .env                        # Biến môi trường (PORT, MONGODB_URI)
├── package.json                # Dependencies & Scripts (express, mongoose, cors, multer)
├── seed.js                     # Script nạp dữ liệu mẫu vào MongoDB
└── server.js                   # Server chính khởi chạy Express & cung cấp API
```

---

## ⚙️ Cấu Hình Môi Trường (.env)

```env
PORT=8000
MONGODB_URI=mongodb://127.0.0.1:27017/nasneaker
```

*Lưu ý: Nếu dùng MongoDB Atlas hoặc cổng khác, chỉ cần đổi `MONGODB_URI` trong file `.env`.*

---

## 🚀 Hướng Dẫn Khởi Chạy

### 1. Nạp dữ liệu sản phẩm mẫu vào MongoDB (Chỉ cần chạy 1 lần):
```bash
npm run seed
```

### 2. Khởi chạy Server Backend:
```bash
npm start
# Hoặc chế độ tự động reload khi sửa code:
npm run dev
```

Server sẽ lắng nghe tại: `http://localhost:8000`

---

## 📡 Danh Sách API Endpoints

### 1. Sản Phẩm (Products)
- `GET /products`: Lấy danh sách sản phẩm (hỗ trợ lọc theo `?brand=Nike` hoặc tìm kiếm `?q=Jordan`).
- `GET /products/:id`: Lấy chi tiết một sản phẩm theo ID (ví dụ: `sp-01`).
- `POST /products`: Thêm sản phẩm mới vào MongoDB (hỗ trợ Admin).

### 2. Đơn Hàng & Thanh Toán (Orders & VietQR)
- `POST /orders`: Tạo đơn hàng mới, tự động sinh mã đơn `NAS-xxxxxx`, lưu MongoDB và tạo link mã VietQR thanh toán tự động qua MB Bank.
- `GET /orders`: Lấy danh sách đơn hàng đã đặt (hỗ trợ lọc theo `?phone=...`).
- `GET /orders/:code`: Tra cứu thông tin đơn hàng theo mã đơn (ví dụ: `NAS-123456`).

### 3. Tính Năng Đo Size Chân AI (Foot Measurement)
- `POST /measure-foot`: Tiếp nhận ảnh chụp bàn chân (kèm thẻ CCCD/ATM), phân tích biên dạng, lưu kết quả đo vào MongoDB và trả về size EU phù hợp cùng danh sách giày có sẵn size đó.

### 4. Kiểm Tra Trạng Thái Hệ Thống (Health Check)
- `GET /`: Kiểm tra trạng thái máy chủ và kết nối MongoDB.
- `GET /health`: Kiểm tra sức khỏe hệ thống.
