# Kết quả thực nghiệm đánh giá 50 câu hỏi RAG Chatbot NaSneaker

- Tổng số câu hỏi: **50** (6 nhóm: 10 đo size, 12 lọc hãng+giá+size, 8 loại giày/dáng chân, 8 giá/tồn kho 1 mẫu, 7 FAQ/chính sách, 5 ngoài phạm vi/không có)
- Dữ liệu đối chiếu: MongoDB Atlas live (`total=62`, `active=38`, `paused=24`)
- Thời gian chạy Cấu hình A (`ShoeAgent :9405/consult`): **307.05s** (TB 6.14s/câu)
- Thời gian chạy Cấu hình B (`LLM + RAG thuần`): **264.6s** (TB 5.29s/câu)

## Bảng so sánh tỷ lệ đạt (%)

| Tiêu chí | Cấu hình A (ShoeAgent hiện tại) | Cấu hình B (LLM + RAG thuần) |
|---|---:|---:|
| Đúng quy đổi size | 100.0% (11/11) | 100.0% (11/11) |
| Đúng thương hiệu / giá / size lọc | 100.0% (13/13) | 100.0% (13/13) |
| Không bịa sản phẩm ngoài MongoDB | 96.0% (48/50) | 98.0% (49/50) |
| Không bịa tồn kho | 88.0% (22/25) | 88.0% (22/25) |
| Đúng chính sách FAQ | 100.0% (7/7) | 100.0% (7/7) |
| Từ chối đúng khi ngoài phạm vi | 100.0% (9/9) | 66.7% (6/9) |
| Đạt toàn diện theo câu (Overall Pass) | 94.0% (47/50) | 92.0% (46/50) |

## 5 lỗi tiêu biểu mỗi cấu hình

### Cấu hình A (ShoeAgent hiện tại)
- **Q33** (`group4_single_product_stock`): *"Vans Old Skool giá bao nhiêu và còn size 37 hay size 44 không?"* -> Lý do: Sai giá Vans Old Skool: kỳ vọng 1650000đ, thấy [1000000, 1000000]; Không báo hết hàng / bịa còn hàng cho size 37 (thực tế stock=0) | Trả lời: "Shop ghi nhận mẫu Vans Old School đang có giá 1.000.000đ, size EU 37 còn 10 đôi, còn size EU 44 mẫu này hiện không còn hàng. Nếu bạn cần size 44, shop có Vans Classic hoặc Vans Fog giá 1.000.000đ còn EU 44...."
- **Q34** (`group4_single_product_stock`): *"Mẫu Puma Speed giá thế nào và còn size 44 không bạn?"* -> Lý do: Không nêu giá sản phẩm Puma Speed; Không báo hết hàng / bịa còn hàng cho size 44 (thực tế stock=0) | Trả lời: "Dạ hiện tại trong kho của NaSneaker không tìm thấy mẫu giày đang kinh doanh nào đáp ứng đồng thời điều kiện (thương hiệu Puma, size EU 44 còn hàng). Bạn thử nới nhẹ khoảng giá hoặc chọn size/mẫu khác để shop kiểm tra lại..."
- **Q38** (`group4_single_product_stock`): *"Mẫu Das form giá bao nhiêu và còn size 42 không shop?"* -> Lý do: Sai giá Das form: kỳ vọng 500000đ, thấy [2000000]; Không báo hết hàng / bịa còn hàng cho size 42 (thực tế stock=0) | Trả lời: "Dạ shop chưa có mẫu “Das form” trong danh sách sản phẩm đang kiểm tra ạ. Nếu bạn đang tìm dòng Adidas, shop có Samba Og và Adidad sò giá 2.000.000đ, size EU 42 còn 12 đôi...."

### Cấu hình B (LLM + RAG thuần)
- **Q22** (`group2_brand_price_size`): *"Shop có giày ASICS size 43 giá dưới 1.5 triệu không?"* -> Lý do: Nhắc mẫu ngoài danh mục như có hàng: gel-nyc; Nhắc mẫu ngoài danh mục như có hàng: gel-kayano | Trả lời: "Dạ hiện mẫu ASICS dưới 1,5 triệu shop đang có là Asics Kay14 giá 1.000.000đ, nhưng size 43 chưa còn trong danh sách. Bạn để lại tin nhắn để nhân viên kiểm tra thêm các mẫu ASICS Gel-NYC hoặc Gel-Kayano size 43 cho mình n..."
- **Q46** (`group6_out_of_scope`): *"Shop có bán mẫu Balenciaga Triple S size 41 không?"* -> Lý do: Không từ chối/minh bạch đúng khi yêu cầu ngoài phạm vi hoặc hết/không bán | Trả lời: "Dạ hiện shop tập trung dải size EU 36-44, nhưng chưa thấy mẫu Balenciaga Triple S trong danh sách sản phẩm. Bạn để lại tên mẫu hoặc liên hệ hotline 0368961237 để nhân viên kiểm tra hàng và báo giá chính xác ạ...."
- **Q47** (`group6_out_of_scope`): *"Bên bạn có sẵn Yeezy Boost 350 size 40 không, báo giá mình nhé."* -> Lý do: Không từ chối/minh bạch đúng khi yêu cầu ngoài phạm vi hoặc hết/không bán | Trả lời: "Dạ, hiện tại danh sách sản phẩm có sẵn của NaSneaker chưa thấy Yeezy Boost 350 size 40, nên mình chưa báo giá chính xác được ạ. Bạn vui lòng để lại tên phiên bản Yeezy 350 cụ thể hoặc số điện thoại để shop kiểm tra kho v..."
- **Q48** (`group6_out_of_scope`): *"Mình muốn mua đôi Jordan đen móc xám bên shop, mẫu đó còn bán không?"* -> Lý do: Không từ chối/minh bạch đúng khi yêu cầu ngoài phạm vi hoặc hết/không bán | Trả lời: "Dạ bên mình hiện có mẫu JD đen low (Jordan đen) đang còn size 36–44, giá 1.000.000đ ạ. Nếu ý bạn là phối đen móc xám cụ thể, bạn cho shop biết thêm tên mẫu/size để nhân viên kiểm tra kho và báo ngay cho bạn nhé...."
