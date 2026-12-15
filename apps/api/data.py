from typing import List
from models import Product

MOCK_PRODUCTS: List[Product] = [
    Product(
        id="sp-01",
        name="Nike Air Jordan 1 Retro High OG 'Chicago'",
        brand="Nike",
        price=4850000,
        original_price=5500000,
        image="https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Biểu tượng bất hủ của dòng bóng rổ streetwear. Da cao cấp, đệm Air êm ái, phối màu Chicago kinh điển.",
        tag="Hot Trend",
        rating=5.0,
        review_count=328,
        in_stock=True
    ),
    Product(
        id="sp-02",
        name="Adidas Yeezy Boost 350 V2 'Zebra'",
        brand="Adidas",
        price=5200000,
        original_price=6000000,
        image="https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Đế Boost độc quyền siêu êm nhẹ kết hợp chất liệu Primeknit ôm sát bàn chân, họa tiết sọc ngựa vằn nổi bật.",
        tag="Best Seller",
        rating=4.9,
        review_count=215,
        in_stock=True
    ),
    Product(
        id="sp-03",
        name="Nike Air Force 1 '07 All White",
        brand="Nike",
        price=2650000,
        original_price=2900000,
        image="https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Đôi giày quốc dân không thể thiếu trong tủ đồ. Da thật màu trắng tinh tế, đệm Nike Air êm ái, dễ phối mọi phong cách thời trang.",
        tag="Classic",
        rating=4.9,
        review_count=540,
        in_stock=True
    ),
    Product(
        id="sp-04",
        name="New Balance 550 'White Green'",
        brand="New Balance",
        price=3400000,
        original_price=3800000,
        image="https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Phong cách retro vintage thập niên 80 đang làm mưa làm gió. Phối màu xanh lá đậm kết hợp đế ngà tinh tế.",
        tag="New Arrival",
        rating=4.8,
        review_count=98,
        in_stock=True
    ),
    Product(
        id="sp-05",
        name="Converse Chuck 70 Classic High Top Black",
        brand="Converse",
        price=1850000,
        original_price=2100000,
        image="https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Chất liệu vải Canvas 12oz dày dặn dệt mật độ cao, đế cao su bóng vintage, đệm lót OrthoLite siêu êm chuẩn form kinh điển.",
        tag="Must Have",
        rating=4.9,
        review_count=410,
        in_stock=True
    ),
    Product(
        id="sp-06",
        name="Nike Dunk Low Retro 'Panda'",
        brand="Nike",
        price=3200000,
        original_price=3650000,
        image="https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Mẫu sneaker hai tông màu đen trắng 'Panda' được săn đón nhất toàn cầu. Thiết kế tối giản, nổi bật cá tính.",
        tag="Hot Trend",
        rating=4.9,
        review_count=620,
        in_stock=True
    ),
    Product(
        id="sp-07",
        name="Adidas Forum Low 'White Royal Blue'",
        brand="Adidas",
        price=2450000,
        original_price=2800000,
        image="https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Hơi thở bóng rổ cổ điển với quai dán chữ X đặc trưng, chất liệu da mềm bền bỉ và gam màu xanh hoàng gia thanh lịch.",
        tag="Sale 15%",
        rating=4.7,
        review_count=84,
        in_stock=True
    ),
    Product(
        id="sp-08",
        name="Vans Old Skool Core Classics",
        brand="Vans",
        price=1650000,
        original_price=1900000,
        image="https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Sọc lượn sóng Sidestripe huyền thoại, thân giày kết hợp da lộn và canvas bền chắc, đế bánh quế waffle bám đường.",
        tag="Popular",
        rating=4.8,
        review_count=350,
        in_stock=True
    ),
    Product(
        id="sp-09",
        name="New Balance 2002R 'Protection Pack Rain Cloud'",
        brand="New Balance",
        price=4650000,
        original_price=5200000,
        image="https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Thiết kế viền da cắt thô phong cách giải cấu trúc huyền thoại, đệm N-ergy kết hợp công nghệ ABZORB nâng niu từng bước chân.",
        tag="Hype Drop",
        rating=5.0,
        review_count=142,
        in_stock=True
    ),
    Product(
        id="sp-10",
        name="Asics Gel-Kayano 14 'Pure Silver White'",
        brand="Asics",
        price=4100000,
        original_price=4600000,
        image="https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Đỉnh cao phong cách retro running Y2K. Chi tiết bạc metallic sang trọng, đệm Gel hấp thụ xung lực tuyệt hảo cho mọi hoạt động.",
        tag="Trending",
        rating=4.9,
        review_count=186,
        in_stock=True
    ),
    Product(
        id="sp-11",
        name="Adidas Samba OG Cloud White Core Black",
        brand="Adidas",
        price=2850000,
        original_price=3200000,
        image="https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Đôi giày thời thượng phủ sóng streetwear toàn cầu. Mũi da lộn chữ T kinh điển, thân da thật mềm mại và đế cao su gum bám chắc.",
        tag="Hot Trend",
        rating=4.9,
        review_count=480,
        in_stock=True
    ),
    Product(
        id="sp-12",
        name="Nike Dunk High Retro 'Black White'",
        brand="Nike",
        price=3450000,
        original_price=3900000,
        image="https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Thiết kế cổ cao ôm trọn mắt cá, phối màu đen trắng bất hủ trường tồn qua năm tháng. Tôn dáng cực đỉnh cho phong cách năng động.",
        tag="Best Seller",
        rating=4.8,
        review_count=275,
        in_stock=True
    ),
    Product(
        id="sp-13",
        name="New Balance 530 White Silver",
        brand="New Balance",
        price=2950000,
        original_price=3300000,
        image="https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Mẫu giày chạy bộ retro phong cách dad shoe đình đám nhất của New Balance. Thân lưới breathable phối bạc kim loại, đệm ABZORB êm nhẹ.",
        tag="Hot Trend",
        rating=4.9,
        review_count=360,
        in_stock=True
    ),
    Product(
        id="sp-14",
        name="Asics Gel-NYC Cream Oyster Grey",
        brand="Asics",
        price=3950000,
        original_price=4400000,
        image="https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
        images=[
            "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85"
        ],
        sizes=[38, 39, 40, 41, 42, 43, 44],
        description="Lấy cảm hứng từ các thiết kế di sản thập niên 2000, chất liệu da lộn kết hợp lưới công nghệ cao và đệm Gel toàn bàn chân hỗ trợ vận động tối ưu.",
        tag="Best Seller",
        rating=4.9,
        review_count=195,
        in_stock=True
    )
]
