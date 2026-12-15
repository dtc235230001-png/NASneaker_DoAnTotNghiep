import React, { useState, useEffect, useMemo, Component } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import MainBannerSlider from './components/MainBannerSlider';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import FootScanner from './components/FootScanner';
import CheckoutModal from './components/CheckoutModal';
import OrderSuccessModal from './components/OrderSuccessModal';
import OrdersModal from './components/OrdersModal';
import SearchModal from './components/SearchModal';
import InfoModal from './components/InfoModal';
import StoreIntro from './components/StoreIntro';
import Footer from './components/Footer';
import ChatWidget from './components/ChatWidget';
import { fetchProducts, fetchOrdersApi } from './services/api';
import { MOCK_PRODUCTS } from './data/mockData';
import { Sparkles, AlertCircle, RotateCcw } from 'lucide-react';

// Error Boundary to prevent any crash from producing a blank screen
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Lỗi giao diện bị bắt bởi ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-xl space-y-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 text-[#2B4D72] flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-slate-900">Đã khôi phục giao diện NA SNEAKER</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Hệ thống đã tự động bảo vệ phiên mua sắm của bạn. Vui lòng bấm làm mới để tiếp tục trải nghiệm.
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2B4D72] hover:bg-[#1E3A5F] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tải lại trang</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [products, setProducts] = useState(MOCK_PRODUCTS);
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'scanner' || window.location.hash === '#scanner') {
        return 'scanner';
      }
    }
    return 'shop';
  }); // 'shop' | 'scanner'
  
  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [selectedSize, setSelectedSize] = useState('all');
  const [sortBy, setSortBy] = useState('popular');
  const [measuredSize, setMeasuredSize] = useState(null);

  // Modal & Drawer states
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [directBuyItem, setDirectBuyItem] = useState(null);

  // Info Modal state (News, Video, Support, Contact)
  const [infoModalState, setInfoModalState] = useState({
    isOpen: false,
    type: 'news',
    article: null
  });

  // Placed Orders history state with defensive parsing (offline-first, no crash on corrupt JSON)
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('nasneaker_orders') || localStorage.getItem('orders');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter(o => o && typeof o === 'object') : [];
    } catch (e) {
      console.warn('Lỗi đọc đơn hàng từ localStorage:', e);
      return [];
    }
  });

  // Keep localStorage in sync when orders change
  useEffect(() => {
    try {
      const safeList = Array.isArray(orders) ? orders.filter(o => o && typeof o === 'object') : [];
      localStorage.setItem('nasneaker_orders', JSON.stringify(safeList));
      localStorage.setItem('orders', JSON.stringify(safeList));
    } catch (e) {
      console.warn('Cannot write to localStorage:', e);
    }
  }, [orders]);

  // Tự động cuộn lên đầu trang ngay lập tức khi mở giao diện đo size chân AI
  useEffect(() => {
    if (activeTab === 'scanner') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [activeTab]);

  // Load products and sync orders on mount
  useEffect(() => {
    async function loadData() {
      const data = await fetchProducts();
      if (Array.isArray(data)) {
        setProducts(data);
      }
    }
    async function syncOrders() {
      const backendOrders = await fetchOrdersApi();
      if (Array.isArray(backendOrders) && backendOrders.length > 0) {
        setOrders(prev => {
          const prevList = Array.isArray(prev) ? prev : [];
          const existingCodes = new Set(prevList.map(o => o.order_code));
          const newOrders = backendOrders.filter(o => o && o.order_code && !existingCodes.has(o.order_code));
          return [...prevList, ...newOrders];
        });
      }
    }
    loadData();
    syncOrders();

    // Tự động làm mới khi người dùng quay lại tab trình duyệt hoặc sau mỗi chu kỳ
    const handleSync = () => {
      if (document.visibilityState === 'visible') {
        loadData();
      }
    };
    window.addEventListener('visibilitychange', handleSync);
    window.addEventListener('focus', handleSync);
    const interval = setInterval(loadData, 30000);

    return () => {
      window.removeEventListener('visibilitychange', handleSync);
      window.removeEventListener('focus', handleSync);
      clearInterval(interval);
    };
  }, []);

  // Filter products
  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      // 1. Chỉ lấy những sản phẩm có status === 'active' (hoặc isActive === true), còn các sản phẩm đang tạm dừng hoặc đã xóa thì ẩn hoàn toàn
      const isProductActive =
        item.isDeleted !== true &&
        (item.status === 'active' || item.isActive === true || (item.status === undefined && item.isActive === undefined)) &&
        item.status !== 'paused' &&
        item.status !== 'inactive' &&
        item.isActive !== false &&
        item.in_stock !== false;
      if (!isProductActive) return false;

      // Search
      const q = (searchQuery || '').trim().toLowerCase();
      const matchSearch =
        !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.brand || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q);

      // Brand matching
      const b = (selectedBrand || 'all').toLowerCase();
      const itemBrand = (item.brand || '').toLowerCase();
      const itemName = (item.name || '').toLowerCase();
      const matchBrand =
        b === 'all' ||
        itemBrand === b ||
        (b === 'jordan' && (itemBrand.includes('jordan') || itemName.includes('jordan'))) ||
        (b === 'balenciaga' && (itemBrand.includes('balenciaga') || itemName.includes('balenciaga'))) ||
        (b === 'puma' && (itemBrand.includes('puma') || itemName.includes('puma'))) ||
        (b === 'reebok' && (itemBrand.includes('reebok') || itemName.includes('reebok')));

      // Size (hỗ trợ cả mảng đối tượng {size, stock} lẫn mảng số [36, 37...])
      const sizeStock = item.size_stock?.[selectedSize];
      const matchSize = selectedSize === 'all' || (sizeStock !== undefined
        ? Number(sizeStock) > 0
        : Array.isArray(item.sizes) &&
          item.sizes.some((s) => {
            const szNum = typeof s === 'object' && s !== null ? Number(s.size) : Number(s);
            const stockVal = typeof s === 'object' && s !== null && s.stock !== undefined ? Number(s.stock) : 10;
            return szNum === Number(selectedSize) && stockVal > 0;
          }));

      return matchSearch && matchBrand && matchSize;
    }).sort((a, b) => {
      if (sortBy === 'price-asc') return (a.price || 0) - (b.price || 0);
      if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0);
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      return 0; // 'popular'
    });
  }, [products, searchQuery, selectedBrand, selectedSize, sortBy]);

  // Group products into brand sections when selectedBrand === 'all' and no searchQuery
  const brandSections = useMemo(() => {
    const sectionsConfig = [
      {
        key: 'Adidas',
        title: 'GIÀY SNEAKER ADIDAS',
        filter: (item) => (item.brand || '').toLowerCase() === 'adidas'
      },
      {
        key: 'Nike',
        title: 'GIÀY SNEAKER NIKE',
        filter: (item) => (item.brand || '').toLowerCase() === 'nike' && !(item.name || '').toLowerCase().includes('jordan')
      },
      {
        key: 'Jordan',
        title: 'GIÀY SNEAKER JORDAN',
        filter: (item) => (item.name || '').toLowerCase().includes('jordan') || (item.brand || '').toLowerCase() === 'jordan'
      },
      {
        key: 'New Balance',
        title: 'GIÀY SNEAKER NEW BALANCE',
        filter: (item) => (item.brand || '').toLowerCase() === 'new balance'
      },
      {
        key: 'Asics',
        title: 'GIÀY SNEAKER ASICS & STREETWEAR',
        filter: (item) => ['asics', 'converse', 'vans', 'puma', 'balenciaga', 'reebok'].includes((item.brand || '').toLowerCase())
      }
    ];

    return sectionsConfig.map((sec) => {
      const items = filteredProducts.filter(sec.filter);
      return {
        ...sec,
        items
      };
    }).filter((sec) => sec.items.length > 0);
  }, [filteredProducts]);

  // Top các mẫu sneaker hot bán chạy nhất để hiển thị nổi bật trên trang chủ
  const hotProducts = useMemo(() => {
    const list = filteredProducts.filter((p) => {
      const tag = (p.tag || '').toLowerCase();
      return tag.includes('hot') || tag.includes('must') || tag.includes('popular') || tag.includes('classic');
    });
    if (list.length < 4) {
      return [...filteredProducts].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 8);
    }
    return list.slice(0, 8);
  }, [filteredProducts]);

  // Total cart price
  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1), 0);
  }, [cart]);

  // Cart actions
  const handleAddToCart = (newItem) => {
    setCart((prevCart) => {
      const existingIdx = prevCart.findIndex(
        (i) => i.product_id === newItem.product_id && i.size === newItem.size
      );
      if (existingIdx > -1) {
        const next = [...prevCart];
        next[existingIdx].quantity += newItem.quantity;
        return next;
      }
      return [...prevCart, newItem];
    });
  };

  const handleUpdateQuantity = (productId, size, nextQty) => {
    if (nextQty <= 0) {
      handleRemoveFromCart(productId, size);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product_id === productId && i.size === size
          ? { ...i, quantity: nextQty }
          : i
      )
    );
  };

  const handleRemoveFromCart = (productId, size) => {
    setCart((prev) =>
      prev.filter((i) => !(i.product_id === productId && i.size === size))
    );
  };

  // AI measurement applied
  const handleApplyMeasuredSize = (size) => {
    setMeasuredSize(size);
    setSelectedBrand('all');
    setSearchQuery('');
    setSelectedSize(size);
    setActiveTab('shop');
    setTimeout(() => {
      const catalogEl = document.getElementById('sneaker-catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleResetMeasuredSize = () => {
    setMeasuredSize(null);
    if (selectedSize === measuredSize) {
      setSelectedSize('all');
    }
  };

  // Checkout flow from cart
  const handleProceedCheckout = () => {
    setDirectBuyItem(null);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  // Direct Buy Now flow (bypasses cart, preserves cart items)
  const handleDirectBuy = (item) => {
    setDirectBuyItem(item);
    setIsCheckoutOpen(true);
  };

  const handleOrderSuccess = (orderRecord) => {
    setIsCheckoutOpen(false);
    setCart([]);
    setDirectBuyItem(null);
    setCompletedOrder(orderRecord);

    const standardizedOrder = {
      ...orderRecord,
      status: orderRecord.status || 'Chờ xác nhận'
    };
    setOrders((prev) => [
      standardizedOrder,
      ...prev.filter(o => o && o.order_code !== standardizedOrder.order_code)
    ]);
  };

  // Update order status (Xác nhận đơn, Hủy đơn)
  const handleUpdateOrderStatus = (orderCode, newStatus) => {
    setOrders((prev) =>
      prev.map((ord) =>
        ord && ord.order_code === orderCode ? { ...ord, status: newStatus } : ord
      )
    );
  };

  // Reset to clean Home view
  const handleResetToHome = () => {
    setActiveTab('shop');
    setSelectedBrand('all');
    setSelectedSize('all');
    setSearchQuery('');
    setActiveProduct(null);
    setIsCartOpen(false);
    setIsCheckoutOpen(false);
    setIsOrdersModalOpen(false);
    setIsSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewsArticle = (article) => {
    setInfoModalState({
      isOpen: true,
      type: 'news',
      article
    });
  };

  const handleOpenMenuTab = (tabKey) => {
    if (tabKey === 'news' || tabKey === 'video' || tabKey === 'support' || tabKey === 'contact') {
      setInfoModalState({
        isOpen: true,
        type: tabKey,
        article: null
      });
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-800 font-sans">
        
        {/* Top Navbar theo cấu trúc 3 tầng: Topbar, Header, Main Navigation Bar */}
        <Navbar
          cartCount={cart.reduce((a, b) => a + (Number(b.quantity) || 1), 0)}
          cartTotal={cartTotal}
          onOpenCart={() => setIsCartOpen(true)}
          ordersCount={orders.length}
          onOpenOrders={() => setIsOrdersModalOpen(true)}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          measuredSize={measuredSize}
          onResetMeasuredSize={handleResetMeasuredSize}
          selectedBrand={selectedBrand}
          setSelectedBrand={setSelectedBrand}
          onOpenSearch={() => setIsSearchOpen(true)}
          onLogoClick={handleResetToHome}
          onOpenMenuTab={handleOpenMenuTab}
        />

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 w-full">
          
          {/* Render Scanner View if activeTab === 'scanner' */}
          {activeTab === 'scanner' ? (
            <FootScanner
              onApplySize={handleApplyMeasuredSize}
              onBackToShop={() => setActiveTab('shop')}
            />
          ) : (
            <div className="space-y-8">
              {/* BỐ CỤC PHẦN THÂN TRANG - LAYOUT 2 CỘT CHIA THEO TỶ LỆ 1 : 3 */}
              <div className="flex flex-col lg:flex-row gap-5 items-start">
                
                {/* CỘT BÊN TRÁI (SIDEBAR CỐ ĐỊNH - RỘNG KHOẢNG 25%) */}
                <Sidebar
                  selectedBrand={selectedBrand}
                  onSelectBrand={(brand) => setSelectedBrand(brand)}
                  onOpenNews={handleOpenNewsArticle}
                  onOpenScanner={() => {
                    setActiveTab('scanner');
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  onExploreShop={() => {
                    const el = document.getElementById('sneaker-catalog');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                />

                {/* CỘT BÊN PHẢI (NỘI DUNG CHÍNH - RỘNG KHOẢNG 75%) */}
                <div className="w-full lg:flex-1 space-y-6 min-w-0">
                  
                  {/* 1. Banner slider lớn ở trên cùng & 3 banner nhỏ quảng bá phụ */}
                  <MainBannerSlider
                    selectedBrand={selectedBrand}
                    onOpenScanner={() => setActiveTab('scanner')}
                    onSelectBrand={(brand) => setSelectedBrand(brand)}
                    onExploreShop={() => {
                      const el = document.getElementById('sneaker-catalog');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                  />

                  {/* 2. KHU VỰC LƯỚI SẢN PHẨM */}
                  <section id="sneaker-catalog" className="space-y-4 scroll-mt-20">

                  {/* Lưới sản phẩm phân chia theo thương hiệu hoặc kết quả lọc */}
                  {filteredProducts.length === 0 ? (
                    <div className="p-12 text-center rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
                      <p className="text-slate-800 font-bold text-base">Không tìm thấy mẫu sneaker phù hợp</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        Hãy thử chọn thương hiệu hoặc kích cỡ size khác trong menu bên trái để tìm đôi giày ưng ý.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBrand('all');
                          setSelectedSize('all');
                          setSearchQuery('');
                        }}
                        className="px-5 py-2.5 rounded-xl bg-[#2B4D72] hover:bg-[#1E3A5F] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        Hiển thị tất cả sản phẩm
                      </button>
                    </div>
                  ) : selectedBrand === 'all' && selectedSize === 'all' && !searchQuery ? (
                    /* HIỂN THỊ TINH GỌN TRANG CHỦ - TẬP TRUNG CÁC MẪU HOT VÀ TỐI ĐA 4 MẪU MỖI HÃNG */
                    <div className="space-y-8">
                      
                      {/* 1. KHỐI TOP SNEAKER HOT BÁN CHẠY NHẤT */}
                      {hotProducts.length > 0 && (
                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between border-b-2 border-orange-500 pb-0">
                            <div className="relative inline-flex items-center bg-gradient-to-r from-orange-600 to-amber-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider px-5 py-2 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_100%,0_100%)] pr-7 select-none shadow-xs gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
                              <span>MẪU HOT BÁN CHẠY NHẤT</span>
                            </div>
                            <span className="text-xs text-orange-600 font-bold pr-1">
                              Tuyển chọn {hotProducts.length} mẫu hot nhất
                            </span>
                          </div>

                          {/* Lưới 2 cột trên mobile, 4 cột trên desktop */}
                          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                            {hotProducts.map((product) => (
                              <ProductCard
                                key={`hot-${product.id}`}
                                product={product}
                                onSelectProduct={(p) => setActiveProduct(p)}
                                onQuickAdd={(p) => setActiveProduct(p)}
                                onBuyNow={(p) => setActiveProduct(p)}
                                measuredSize={measuredSize}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 2. CÁC HÃNG: MỖI HÃNG CHỈ HIỂN THỊ 4 MẪU NỔI BẬT NHẤT */}
                      {brandSections.map((sec) => {
                        const previewItems = sec.items.slice(0, 4);
                        const hasMore = sec.items.length > 4;

                        return (
                          <div key={sec.key} className="space-y-3.5">
                            {/* Thanh tiêu đề kiểu dải cờ vát góc màu xanh navy */}
                            <div className="flex items-center justify-between border-b-2 border-[#2B4D72] pb-0">
                              <div className="relative inline-flex items-center bg-[#2B4D72] text-white font-black text-xs sm:text-sm uppercase tracking-wider px-5 py-2 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_100%,0_100%)] pr-7 select-none shadow-xs">
                                {sec.title}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBrand(sec.key);
                                  const el = document.getElementById('sneaker-catalog');
                                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                                }}
                                className="text-xs sm:text-sm font-bold text-slate-500 hover:text-[#2B4D72] transition-colors flex items-center gap-0.5 cursor-pointer pr-1 group"
                              >
                                <span>Xem tất cả ({sec.items.length})</span>
                                <span className="text-slate-400 group-hover:translate-x-0.5 transition-transform">&gt;</span>
                              </button>
                            </div>

                            {/* Lưới 2 cột trên mobile, 4 cột trên desktop */}
                            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                              {previewItems.map((product) => (
                                <ProductCard
                                  key={product.id}
                                  product={product}
                                  onSelectProduct={(p) => setActiveProduct(p)}
                                  onQuickAdd={(p) => setActiveProduct(p)}
                                  onBuyNow={(p) => setActiveProduct(p)}
                                  measuredSize={measuredSize}
                                />
                              ))}
                            </div>

                            {/* Nút xem thêm gọn gàng nếu hãng còn nhiều mẫu */}
                            {hasMore && (
                              <div className="text-center pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedBrand(sec.key);
                                    const el = document.getElementById('sneaker-catalog');
                                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                                  }}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 hover:text-[#2B4D72] font-bold text-xs border border-slate-200 shadow-2xs transition-all cursor-pointer"
                                >
                                  <span>Xem thêm {sec.items.length - 4} mẫu {sec.key}</span>
                                  <span>→</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* HIỂN THỊ KHI ĐANG LỌC THEO HÃNG CỤ THỂ HOẶC TÌM KIẾM */
                    <div className="space-y-3.5">
                      {/* Thanh tiêu đề kiểu dải cờ vát góc màu xanh navy */}
                      <div className="flex items-center justify-between border-b-2 border-[#2B4D72] pb-0">
                        <div className="relative inline-flex items-center bg-[#2B4D72] text-white font-black text-xs sm:text-sm uppercase tracking-wider px-5 py-2 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_100%,0_100%)] pr-7 select-none shadow-xs">
                          {searchQuery 
                            ? `KẾT QUẢ TÌM KIẾM: "${searchQuery}"`
                            : `GIÀY SNEAKER ${selectedBrand.toUpperCase()}`}
                        </div>
                        {selectedBrand !== 'all' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBrand('all');
                              const el = document.getElementById('sneaker-catalog');
                              if (el) el.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="text-xs sm:text-sm font-bold text-slate-500 hover:text-[#2B4D72] transition-colors flex items-center gap-0.5 cursor-pointer pr-1 group"
                          >
                            <span>Xem tất cả hãng</span>
                            <span className="text-slate-400 group-hover:translate-x-0.5 transition-transform">&gt;</span>
                          </button>
                        )}
                      </div>

                      {/* Lưới 2 cột trên mobile, 4 cột trên desktop: grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 */}
                      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                        {filteredProducts.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            onSelectProduct={(p) => setActiveProduct(p)}
                            onQuickAdd={(p) => setActiveProduct(p)}
                            onBuyNow={(p) => setActiveProduct(p)}
                            measuredSize={measuredSize}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                </section>

              </div>

            </div>

            {/* Phần giới thiệu cửa hàng thực tế & Cam kết Authentic NNA SNEAKER (ĐẨY HẾT SANG TRÁI, DÀN TRẢI ĐẦY ĐỦ TOÀN KHUNG) */}
            <StoreIntro
              onSelectBrand={(brand) => setSelectedBrand(brand)}
              onExploreShop={() => {
                const el = document.getElementById('sneaker-catalog');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          </div>
        )}

        </main>

        {/* Modal xem chi tiết giày (ProductModal - Bắt buộc giữ nút X) */}
        <ProductModal
          product={activeProduct}
          isOpen={!!activeProduct}
          onClose={() => setActiveProduct(null)}
          onAddToCart={handleAddToCart}
          onBuyNow={handleDirectBuy}
          measuredSize={measuredSize}
        />

        {/* Slide-out Cart Drawer (Giữ nút X) */}
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveFromCart}
          onProceedCheckout={handleProceedCheckout}
        />

        {/* Checkout Modal (Giữ nút X) */}
        <CheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => {
            setIsCheckoutOpen(false);
            setDirectBuyItem(null);
          }}
          items={directBuyItem ? [directBuyItem] : cart}
          measuredSize={measuredSize}
          onOrderSuccess={handleOrderSuccess}
        />

        {/* Order Success & VietQR Modal (Giữ nút X) */}
        <OrderSuccessModal
          order={completedOrder}
          isOpen={!!completedOrder}
          onClose={() => setCompletedOrder(null)}
          onViewOrders={() => {
            setCompletedOrder(null);
            setIsOrdersModalOpen(true);
          }}
        />

        {/* Orders History Modal (Giữ nút X) */}
        <OrdersModal
          isOpen={isOrdersModalOpen}
          onClose={() => setIsOrdersModalOpen(false)}
          orders={orders}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onShopNow={() => {
            setActiveTab('shop');
            const el = document.getElementById('sneaker-catalog');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* Search Modal (Giữ nút X) */}
        <SearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          products={products}
          onSelectProduct={(p) => {
            setActiveProduct(p);
            setIsSearchOpen(false);
          }}
        />

        {/* Info Modal for News, Video Review, Support, Contact (Giữ nút X) */}
        <InfoModal
          isOpen={infoModalState.isOpen}
          onClose={() => setInfoModalState(prev => ({ ...prev, isOpen: false }))}
          type={infoModalState.type}
          article={infoModalState.article}
          onOpenScanner={() => {
            setInfoModalState(prev => ({ ...prev, isOpen: false }));
            setActiveTab('scanner');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onExploreShop={() => {
            setInfoModalState(prev => ({ ...prev, isOpen: false }));
            setActiveTab('shop');
            setTimeout(() => {
              const el = document.getElementById('sneaker-catalog');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }, 100);
          }}
          onSelectProduct={(shoe) => {
            setInfoModalState(prev => ({ ...prev, isOpen: false }));
            // Tìm sản phẩm tương ứng trong danh sách products
            const found = products.find(p => 
              p.name.toLowerCase().includes(shoe.name.toLowerCase()) || 
              shoe.name.toLowerCase().includes(p.name.toLowerCase())
            );
            if (found) {
              setActiveProduct(found);
            } else {
              setActiveTab('shop');
              const el = document.getElementById('sneaker-catalog');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }
          }}
        />

        {/* Footer */}
        <Footer 
          onLogoClick={handleResetToHome} 
          onOpenScanner={() => {
            setActiveTab('scanner');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenNews={() => handleOpenMenuTab('news')}
          onOpenContact={() => handleOpenMenuTab('contact')}
          onExploreShop={() => {
            const el = document.getElementById('sneaker-catalog');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* Floating Chat Widget tư vấn AI RAG */}
        <ChatWidget 
          measuredSize={measuredSize} 
          onOpenScanner={() => {
            setActiveTab('scanner');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />

      </div>
    </ErrorBoundary>
  );
}
