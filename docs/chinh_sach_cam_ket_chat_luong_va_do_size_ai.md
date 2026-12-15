# CHÍNH SÁCH CAM KẾT CHẤT LƯỢNG VÀ CÔNG NGHỆ ĐO SIZE AI - NA SNEAKER

*Cập nhật lần cuối: Tháng 11/2026*  
*Áp dụng cho: Mọi sản phẩm giày dép và dịch vụ tư vấn đo size tại Hệ thống NaSneaker.*

---

## PHẦN I: CAM KẾT VÀNG VỀ CHẤT LƯỢNG SẢN PHẨM

Với phương châm **"Uy tín tạo dựng niềm tin - Chất lượng khẳng định thương hiệu"**, NaSneaker luôn đặt chất lượng sản phẩm lên hàng đầu:

### 1. Cam Kết Xuất Xứ & Nguồn Hàng
- 100% sản phẩm sneaker tại NaSneaker đều trải qua quy trình **Kiểm định ngoại quan & chất lượng (Quality Check - QC)** nghiêm ngặt qua 5 bước:
  1. Kiểm tra chất liệu da, vải, độ đàn hồi của đệm khí/đệm EVA.
  2. Kiểm tra đường chỉ may, các mối nối, mép dán keo không lem bẩn.
  3. Kiểm tra mã vạch, mã QR, tem nhiệt ép mặt trong lưỡi gà.
  4. Kiểm tra độ đều màu, độ cân xứng giữa chiếc trái và chiếc phải.
  5. Kiểm tra tình trạng phụ kiện và hộp giày bảo vệ.
- **Cam kết đền bù:** Nếu khách hàng phát hiện sản phẩm nhận được là hàng giả mạo kém chất lượng không đúng với thỏa thuận cam kết khi tư vấn, NaSneaker cam kết **HOÀN TIỀN 200% GIÁ TRỊ ĐƠN HÀNG** ngay lập tức.

### 2. Dải Size Đang Cấu Hình Tại Hệ Thống NaSneaker
Cửa hàng NaSneaker kinh doanh dải cỡ giày nguyên từ **EU 36 đến EU 44**. Đây là **bảng quy đổi cỡ giày đang được cấu hình trực tiếp trong hệ thống NaSneaker** (không khẳng định là bảng tiêu chuẩn quốc tế chung cho mọi hãng), với quy tắc quy đổi cơ bản từ **chiều dài bàn chân đo được ($L$, tính theo cm)**: chọn cỡ EU đầu tiên có ngưỡng chiều dài $\ge L$ (nếu $L > 28.0\text{ cm}$ nhưng vẫn trong phạm vi đo hợp lệ $\le 31.5\text{ cm}$ thì quy đổi về **EU 44**).

| Size EU | Ngưỡng chiều dài bàn chân | Khoảng chiều dài bàn chân áp dụng | Ghi chú gợi ý bổ sung theo phom / chân bè (>100mm) |
| :---: | :---: | :---: | :--- |
| **36** | 22.5 cm | $17.5 \le L \le 22.5\text{ cm}$ | Cỡ nhỏ nhất tại shop; nếu chân bè nhiều có thể cân nhắc tăng 1 size tùy mẫu |
| **37** | 23.0 cm | $22.5 < L \le 23.0\text{ cm}$ | Gợi ý bổ sung: cân nhắc lên 38 nếu mu dày hoặc chọn mẫu phom ôm |
| **38** | 23.8 cm | $23.0 < L \le 23.8\text{ cm}$ | Gợi ý bổ sung: nếu chân bè ngang nhiều có thể cân nhắc chọn 39 |
| **39** | 24.5 cm | $23.8 < L \le 24.5\text{ cm}$ | Phom tiêu chuẩn đi đúng size quy đổi |
| **40** | 25.0 cm | $24.5 < L \le 25.0\text{ cm}$ | Phom tiêu chuẩn đi đúng size quy đổi |
| **41** | 25.8 cm | $25.0 < L \le 25.8\text{ cm}$ | Gợi ý bổ sung: nếu bè >105mm hoặc đi mẫu phom ôm có thể cân nhắc lên 42 |
| **42** | 26.5 cm | $25.8 < L \le 26.5\text{ cm}$ | Phom tiêu chuẩn đi đúng size quy đổi |
| **43** | 27.2 cm | $26.5 < L \le 27.2\text{ cm}$ | Gợi ý bổ sung: nếu bè ngang nhiều có thể cân nhắc chọn 44 |
| **44** | 28.0 cm | $27.2 < L \le 31.5\text{ cm}$ | Dải size tối đa tại hệ thống NaSneaker |

---

## PHẦN II: CÔNG NGHỆ ĐO CHÂN AI COMPUTER VISION & BẢO HIỂM SIZE

Để giải quyết triệt để nỗi lo "mua giày online bị chật/rộng", NaSneaker đã tiên phong nghiên cứu và ứng dụng giải pháp **Trí Tuệ Nhân Tạo (Computer Vision AI)** vào tư vấn kích cỡ:

### 1. Nguyên Lý Hoạt Động Của AI Foot Scanner
- Người dùng đặt bàn chân trần lên sàn nhà cạnh một vật thể tham chiếu có kích thước chuẩn quốc tế (ví dụ: Thẻ ATM/CCCD kích thước 85.6mm x 53.98mm hoặc tờ giấy A4).
- Hệ thống AI sử dụng các thuật toán xử lý ảnh hàng đầu:
  1. **Khử méo góc phối cảnh (Perspective Transform):** Tự động điều chỉnh góc chụp nghiêng về góc nhìn từ trên xuống chuẩn 90°.
  2. **Trích xuất đường bao (Contour Extraction):** Định vị chính xác đường viền rìa ngón chân dài nhất đến mép gót chân, và khoảng cách rộng nhất giữa ngón cái và ngón út.
  3. **Tính toán tỷ lệ thực (Pixel-to-Metric Ratio):** Dựa vào kích thước thẻ tham chiếu, thuật toán tính ra chiều dài thực (mm) và chiều rộng thực (mm) với sai số chỉ dưới 2mm.

### 2. Gợi Ý Điều Chỉnh Bổ Sung Theo Phom Từng Dòng Giày
Bên cạnh size quy đổi cơ bản từ chiều dài bàn chân theo bảng cấu hình của NaSneaker, nhân viên và AI tư vấn có thể đưa ra gợi ý điều chỉnh bổ sung theo phom dáng từng mẫu:
- **Nike Air Force 1:** Phom mũi tròn rộng rãi (gợi ý bổ sung: chân thon có thể cân nhắc lùi size nếu thích ôm, chân vừa/bè giữ theo size quy đổi).
- **Nike Dunk Low / Jordan 1 Low:** Phom mũi giày ôm ngang hơn; nếu chân bè ngang (>100mm) có thể cân nhắc gợi ý bổ sung **tăng 1 size** theo dải size nguyên của shop (hoặc 0.5–1 size tùy dòng).
- **New Balance 530:** Form running ôm gót, mũi thoáng khí.
- **Adidas Forum / Superstar:** Chất liệu da đầm chắc, giữ form tốt.

### 3. Chính Sách "BẢO HIỂM SIZE AI" (Đặc Quyền Khách Hàng)
NaSneaker tự tin vào độ chính xác của giải pháp công nghệ đo chân AI:
- **Cam kết hoàn toàn:** Nếu bạn chụp ảnh đo chân bằng hệ thống AI của NaSneaker và đặt mua đúng size mà AI gợi ý (ví dụ: *"Gợi ý đo AI: EU 41"*), nhưng khi nhận hàng xỏ thử thực tế vẫn bị chật hoặc rộng:
  - NaSneaker sẽ **ĐỔI SIZE MIỄN PHÍ SHIP 100% CHIỀU GỬI ĐỔI LẠI**!
  - Thủ tục đổi size siêu tốc trong 24h, không phát sinh thêm bất kỳ câu hỏi rườm rà nào.

