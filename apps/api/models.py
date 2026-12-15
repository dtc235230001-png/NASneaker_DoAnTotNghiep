from typing import List, Optional
from pydantic import BaseModel, Field

class Product(BaseModel):
    id: str
    name: str
    brand: str
    price: int  # VND
    original_price: Optional[int] = None
    image: str
    images: List[str] = []
    sizes: List[int]
    description: str
    category: str = "Sneaker"
    tag: Optional[str] = None  # e.g. "Hot Trend", "Best Seller", "New"
    rating: float = 4.9
    review_count: int = 120
    in_stock: bool = True

class CartItem(BaseModel):
    product_id: str
    product_name: str
    brand: str
    price: int
    size: int
    quantity: int = 1
    image: str

class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2)
    phone: str = Field(..., min_length=9)
    email: Optional[str] = None
    address: str = Field(..., min_length=5)
    province_city: Optional[str] = "Hà Nội"
    payment_method: str = Field("cod", description="cod or qr_transfer")
    notes: Optional[str] = ""
    items: List[CartItem]
    foot_size_measured: Optional[int] = None

class OrderResponse(BaseModel):
    order_id: str
    order_code: str
    status: str
    message: str
    total_amount: int
    payment_method: str
    created_at: str
    payment_qr_url: Optional[str] = None
    bank_info: Optional[dict] = None

class FootMeasurementResponse(BaseModel):
    success: bool
    foot_length_cm: float
    foot_width_cm: float
    recommended_size: int
    size_system: str = "EU / VN"
    confidence: float
    reference_detected: bool
    detection_method: str
    message: str
    matching_products_count: int
    recommended_products: List[Product]
