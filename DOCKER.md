# Chạy NaSneaker bằng Docker

| Service | Port  | Mô tả                                      |
|---------|-------|--------------------------------------------|
| api     | 9400  | Express + Mongoose (tự seed 14 sản phẩm lần đầu) |
| admin   | 9401  | Admin dashboard, truy cập `/admin/`        |
| web     | 9402  | Storefront                                 |
| mongo   | 9403  | MongoDB (chỉ bind `127.0.0.1`)             |
| foot    | 9404  | Dịch vụ đo bàn chân (YOLOv8n-seg + thẻ ID-1), chỉ bind `127.0.0.1`; API gọi `http://foot:9404/measure` |

```bash
docker compose up -d --build   # build + chạy
docker compose logs -f api     # xem log
docker compose down            # dừng (giữ dữ liệu)
```

- Dữ liệu nằm trong volume `mongo-data` (DB) và `uploads` (ảnh sản phẩm).
- Biến môi trường API đọc từ `apps/api/.env` (`JWT_SECRET`, `ADMIN_EMAIL`, `GOOGLE_*`); `PORT` và `MONGODB_URI` được compose ghi đè.
- Đổi port host: `API_PORT`, `ADMIN_PORT`, `WEB_PORT`, `MONGO_PORT`.
- `AUTO_SEED=false` để tắt seed tự động. Seed lại thủ công: `docker compose exec api node seed.js`.
- Nginx host (`nginx/nasneaker.naot.me.conf`) proxy `/` → 9402, `/admin/` → 9401, API/uploads → 9400.

## Dịch vụ đo bàn chân (`apps/foot`)

- `POST /measure` (multipart, field `file`) trả `{ok, length_cm, width_cm, error}`; `GET /health`. Mã đo nằm ở `src/`, cấu hình ở `configs/yolo_config.yaml`, hướng dẫn gốc ở `apps/foot/docs/`.
- API Node (`/measure-foot`) gọi service này rồi đổi cm sang size theo `SIZE_CHART` trong `server.js`. Ảnh bị từ chối (che gót, không thấy thẻ, mờ...) trả `success:false` kèm lý do để người dùng chụp lại.
- Image ~2,2 GB, giới hạn RAM 1 GB (không swap). Thực tế anon ~300 MB, đỉnh ~620–650 MB tính cả page cache của thư viện. Chạy CPU, mỗi ảnh ~2–3 giây.
- Hàng đợi 1 luồng: mỗi lúc chỉ đo 1 ảnh; tối đa `MAX_QUEUE` (mặc định 4, gồm ảnh đang đo + đang chờ), vượt quá trả ngay lỗi "đang bận".
- Tối ưu RAM: `MALLOC_ARENA_MAX=2`, `MALLOC_TRIM_THRESHOLD_` và `malloc_trim` sau mỗi ảnh (trong Dockerfile/app.py). Bỏ các biến này thì nhanh hơn ~20% nhưng RAM đỉnh ~525 MB anon ~450 MB.
- Ảnh mẫu để thử: `curl -F file=@apps/foot/samples/P038_R_01.jpg localhost:9404/measure`.
