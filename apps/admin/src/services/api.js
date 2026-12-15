const getApiBaseUrl = () => {
  if (import.meta.env.VITE_API_URL !== undefined) {
    return import.meta.env.VITE_API_URL;
  }
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '';
  }
  return 'http://localhost:9400';
};

export const API_BASE_URL = getApiBaseUrl();

// --- AUTHENTICATION HELPERS (SESSION-BASED: VỪA MỞ TRANG LÀ BẮT BUỘC ĐĂNG NHẬP, KHÔNG LƯU VĨNH VIỄN) ---
const AUTH_TOKEN_KEY = 'admin_token';
const AUTH_USER_KEY = 'nas_admin_user';

export function clearLegacyLocalStorageAuth() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('nas_admin_token');
    localStorage.removeItem('auth_token');
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem('nas_admin_role');
    localStorage.removeItem('nas_admin_email');
    localStorage.removeItem('user');
  } catch {
    // Ignore error
  }
}

// Luôn dọn dẹp token cũ còn sót lại trong localStorage khi tải trang
clearLegacyLocalStorageAuth();

export const authService = {
  login: (username, password) => {
    if (username.trim() === 'admin' && password === 'admin123') {
      const token = 'token_admin_' + Date.now();
      const user = {
        name: 'Nguyễn Thị Ngọc Ánh',
        username: 'admin',
        role: 'Quản Trị Viên Hệ Thống',
        email: 'ntnanh0505@gmail.com',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
      };
      sessionStorage.setItem('admin_token', token);
      sessionStorage.setItem('nas_admin_token', token);
      sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      clearLegacyLocalStorageAuth();
      return { success: true, token, user };
    }
    return { success: false, message: 'Tài khoản hoặc mật khẩu không chính xác! (Mẫu: admin / admin123)' };
  },

  logout: () => {
    sessionStorage.removeItem('admin_token');
    sessionStorage.removeItem('nas_admin_token');
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem(AUTH_USER_KEY);
    sessionStorage.removeItem('nas_admin_role');
    sessionStorage.removeItem('nas_admin_email');
    sessionStorage.removeItem('user');
    clearLegacyLocalStorageAuth();
  },

  // Chỉ kiểm tra trong sessionStorage (tab hiện tại). Mở mới trang/tab sẽ bắt buộc đăng nhập
  isAuthenticated: () => {
    return Boolean(
      sessionStorage.getItem('admin_token') ||
      sessionStorage.getItem('nas_admin_token') ||
      sessionStorage.getItem('auth_token')
    );
  },

  getToken: () => {
    return (
      sessionStorage.getItem('admin_token') ||
      sessionStorage.getItem('nas_admin_token') ||
      sessionStorage.getItem('auth_token')
    );
  },

  getUser: () => {
    try {
      const user = sessionStorage.getItem(AUTH_USER_KEY) || sessionStorage.getItem('user');
      if (user) {
        const parsed = JSON.parse(user);
        return {
          name: parsed.name && parsed.name !== 'Quản Trị Viên Google' && parsed.name !== 'Admin' && parsed.name !== 'Nguyễn Quản Trị'
            ? parsed.name 
            : 'Nguyễn Thị Ngọc Ánh',
          email: parsed.email && parsed.email !== 'admin@nasneaker.vn' ? parsed.email : 'ntnanh0505@gmail.com',
          role: parsed.role || 'Quản trị viên hệ thống'
        };
      }
    } catch {
      // Ignore JSON error
    }
    return { 
      name: 'Nguyễn Thị Ngọc Ánh', 
      email: 'ntnanh0505@gmail.com', 
      role: 'Quản trị viên hệ thống' 
    };
  }
};

// --- LOCAL STORAGE PERSISTENCE HELPERS ---
const PRODUCT_OVERRIDES_KEY = 'nas_admin_products_override';
const ORDER_OVERRIDES_KEY = 'nas_admin_orders_override';

function getLocalProductOverrides() {
  try {
    const raw = localStorage.getItem(PRODUCT_OVERRIDES_KEY);
    return raw ? JSON.parse(raw) : { updated: {}, added: [], deleted: [] };
  } catch {
    return { updated: {}, added: [], deleted: [] };
  }
}

function saveLocalProductOverrides(data) {
  try {
    localStorage.setItem(PRODUCT_OVERRIDES_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save product overrides', e);
  }
}

function getLocalOrderOverrides() {
  try {
    const raw = localStorage.getItem(ORDER_OVERRIDES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalOrderOverrides(data) {
  try {
    localStorage.setItem(ORDER_OVERRIDES_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save order overrides', e);
  }
}

// Default mock products if backend API is not responding or empty
const FALLBACK_PRODUCTS = [
  {
    id: 'sp-01',
    name: "Nike Air Jordan 1 Retro High OG 'Chicago'",
    brand: 'Nike',
    price: 4850000,
    original_price: 5500000,
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85',
    images: ['https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85'],
    sizes: [36, 37, 38, 39, 40, 41, 42, 43, 44],
    size_stock: { 36: 4, 37: 5, 38: 5, 39: 8, 40: 12, 41: 15, 42: 10, 43: 6, 44: 4 },
    description: 'Biểu tượng bất hủ của dòng bóng rổ streetwear. Da cao cấp, đệm Air êm ái.',
    tag: 'HOT',
    rating: 5.0,
    review_count: 128,
    in_stock: true
  },
  {
    id: 'sp-02',
    name: 'Adidas Yeezy Boost 350 V2 Carbon',
    brand: 'Adidas',
    price: 5200000,
    original_price: 6000000,
    image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=1000&q=85',
    images: ['https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=1000&q=85'],
    sizes: [39, 40, 41, 42, 43],
    size_stock: { 39: 4, 40: 7, 41: 9, 42: 6, 43: 3 },
    description: 'Công nghệ đế Boost siêu êm, thân dệt Primeknit thoáng khí đỉnh cao.',
    tag: 'NEW',
    rating: 4.9,
    review_count: 89,
    in_stock: true
  },
  {
    id: 'sp-03',
    name: 'Nike Dunk Low Retro White Black Panda',
    brand: 'Nike',
    price: 2950000,
    original_price: 3500000,
    image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85',
    images: ['https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85'],
    sizes: [37, 38, 39, 40, 41, 42],
    size_stock: { 37: 3, 38: 6, 39: 10, 40: 15, 41: 11, 42: 5 },
    description: 'Phối màu Panda kinh điển dễ phối đồ mọi phong cách năng động thường ngày.',
    tag: 'BEST SELLER',
    rating: 4.8,
    review_count: 210,
    in_stock: true
  },
  {
    id: 'sp-04',
    name: 'New Balance 550 White Grey',
    brand: 'New Balance',
    price: 3100000,
    original_price: 3600000,
    image: 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85',
    images: ['https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85'],
    sizes: [38, 39, 40, 41, 42, 43],
    size_stock: { 38: 2, 39: 5, 40: 8, 41: 7, 42: 4, 43: 2 },
    description: 'Đậm chất hoài cổ thập niên 80s với form dáng thanh lịch và da mềm mại.',
    tag: '',
    rating: 4.7,
    review_count: 64,
    in_stock: true
  }
];

// --- PRODUCTS API ---
export async function checkDatabaseHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/products`, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      return { connected: true, count: Array.isArray(data) ? data.length : 0 };
    }
  } catch (e) {
    try {
      const resFallback = await fetch(`${API_BASE_URL}/products`, { signal: AbortSignal.timeout(3000) });
      if (resFallback.ok) {
        return { connected: true };
      }
    } catch {}
  }
  return { connected: false };
}

export async function getProductsApi(search = '', brand = '') {
  let products = [];
  try {
    let url = `${API_BASE_URL}/api/products`;
    const params = new URLSearchParams();
    params.append('all', 'true'); // Luôn lấy đầy đủ tất cả sản phẩm cho Admin (bao gồm cả tạm ngưng bán)
    if (search) params.append('q', search);
    if (brand && brand !== 'all') params.append('brand', brand);
    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    let res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      res = await fetch(`${API_BASE_URL}/products?${params.toString()}`, { signal: AbortSignal.timeout(5000) });
    }
    if (res.ok) {
      products = await res.json();
    }
  } catch (err) {
    console.warn('[Admin API] Backend timeout, using fallback:', err.message);
    products = FALLBACK_PRODUCTS;
  }

  if (!products || products.length === 0) {
    products = FALLBACK_PRODUCTS;
  }

  // Apply local overrides (additions, updates, deletions)
  const overrides = getLocalProductOverrides();
  
  // Merge locally added products that are not yet in server
  const serverIds = new Set(products.map(p => p.id || p._id));
  const newAdditions = overrides.added.filter(p => !serverIds.has(p.id));
  products = [...newAdditions, ...products];

  // Apply updates & deletions
  products = products
    .filter(p => !overrides.deleted.includes(p.id || p._id))
    .map(p => {
      const pid = p.id || p._id;
      if (overrides.updated[pid]) {
        return { ...p, ...overrides.updated[pid] };
      }
      return p;
    });

  // Client-side search & brand filter if fallback was used
  if (brand && brand !== 'all') {
    products = products.filter(p => p.brand?.toLowerCase() === brand.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    products = products.filter(p => 
      p.name?.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q) ||
      p.id?.toLowerCase().includes(q)
    );
  }

  return products;
}

export async function createProductApi(productData) {
  const newId = productData.id || `sp-${Date.now().toString().slice(-4)}`;
  
  // 1. Chuẩn hóa price & originalPrice sang dạng Number
  const priceNum = Number(productData.price);
  const originalPriceNum = productData.originalPrice !== undefined 
    ? Number(productData.originalPrice)
    : (productData.original_price !== undefined ? Number(productData.original_price) : priceNum);

  // 2. Đảm bảo mảng tồn kho sizes luôn được khởi tạo giá trị mặc định hợp lệ, không để rỗng hoặc NaN
  let validSizes = [];
  if (Array.isArray(productData.sizes) && productData.sizes.length > 0) {
    validSizes = productData.sizes.map(s => {
      if (typeof s === 'object' && s !== null) {
        const sz = Number(s.size);
        const st = Number(s.stock);
        return {
          size: !isNaN(sz) && sz > 0 ? sz : 38,
          stock: !isNaN(st) && st >= 0 ? st : 10
        };
      }
      const szNum = Number(s);
      return {
        size: !isNaN(szNum) && szNum > 0 ? szNum : 38,
        stock: 10
      };
    }).filter(s => !isNaN(s.size));
  }
  if (validSizes.length === 0) {
    validSizes = [
      { size: 36, stock: 10 },
      { size: 37, stock: 10 },
      { size: 38, stock: 10 },
      { size: 39, stock: 10 },
      { size: 40, stock: 12 },
      { size: 41, stock: 12 },
      { size: 42, stock: 12 },
      { size: 43, stock: 10 },
      { size: 44, stock: 10 }
    ];
  }

  const payload = {
    ...productData,
    id: newId,
    price: priceNum,
    originalPrice: originalPriceNum,
    original_price: originalPriceNum,
    sizes: validSizes,
    in_stock: productData.in_stock !== false
  };

  // 3. Đính kèm token quản trị admin_token vào header request
  const token = typeof window !== 'undefined'
    ? (authService.getToken() || '')
    : '';

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };

  try {
    let res = await fetch(`${API_BASE_URL}/api/products`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) {
      res = await fetch(`${API_BASE_URL}/products`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
    }
    if (res.ok) {
      const json = await res.json();
      console.log('[Admin API] Tạo sản phẩm trên MongoDB thành công:', json);
      return json.product || payload;
    } else {
      const errJson = await res.json().catch(() => ({}));
      const errMsg = errJson.message || errJson.error || `HTTP ${res.status}: Không thể tạo sản phẩm`;
      throw new Error(errMsg);
    }
  } catch (err) {
    console.error('[Admin API] Lỗi tạo sản phẩm:', err.message);
    throw err;
  }
}

export async function updateProductApi(id, updatedFields) {
  const token = typeof window !== 'undefined'
    ? (authService.getToken() || '')
    : '';

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };

  let updatedProduct = null;
  try {
    let res = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(updatedFields),
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) {
      res = await fetch(`${API_BASE_URL}/products/${id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(updatedFields),
        signal: AbortSignal.timeout(6000)
      });
    }
    if (res.ok) {
      const data = await res.json();
      updatedProduct = data.product;
    }
  } catch (err) {
    console.warn('[Admin API] Lỗi gửi cập nhật sản phẩm:', err.message);
  }

  const overrides = getLocalProductOverrides();
  overrides.updated[id] = { ...(overrides.updated[id] || {}), ...updatedFields };
  saveLocalProductOverrides(overrides);
  return { success: true, id, product: updatedProduct || updatedFields };
}

export async function deleteProductApi(id) {
  const token = typeof window !== 'undefined'
    ? (authService.getToken() || '')
    : '';

  const headers = {
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };

  try {
    let res = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: 'DELETE',
      headers,
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) {
      res = await fetch(`${API_BASE_URL}/products/${id}`, {
        method: 'DELETE',
        headers,
        signal: AbortSignal.timeout(6000)
      });
    }
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || errJson.message || `Lỗi xóa sản phẩm (HTTP ${res.status})`);
    }
  } catch (err) {
    console.error('[Admin API] Lỗi khi gọi DELETE sản phẩm:', err.message);
    throw err;
  }

  const overrides = getLocalProductOverrides();
  if (!overrides.deleted.includes(id)) {
    overrides.deleted.push(id);
  }
  overrides.added = overrides.added.filter(p => p.id !== id && p._id !== id);
  saveLocalProductOverrides(overrides);
  return { success: true, id };
}

export async function toggleProductStockApi(id, currentInStock) {
  const newActive = !currentInStock;
  const payload = {
    isActive: newActive,
    in_stock: newActive,
    status: newActive ? 'active' : 'paused'
  };
  return updateProductApi(id, payload);
}

export async function uploadProductImageApi(file) {
  const formData = new FormData();
  formData.append('image', file);

  const endpoints = [
    `${API_BASE_URL}/api/upload`,
    `${API_BASE_URL}/upload`,
    '/api/upload',
    '/upload'
  ];

  let lastError = null;
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(20000)
      });
      if (res.ok) {
        const json = await res.json();
        return json;
      }
      const errJson = await res.json().catch(() => ({}));
      if (errJson.error) {
        throw new Error(errJson.error);
      }
    } catch (err) {
      lastError = err;
      if (err.message && !err.message.includes('fetch') && !err.message.includes('Failed')) {
        throw err;
      }
    }
  }

  throw lastError || new Error('Không thể tải ảnh lên máy chủ. Vui lòng thử lại.');
}

// --- ORDERS API ---
const FALLBACK_ORDERS = [
  {
    _id: 'ord_mock_1',
    order_code: 'NAS-613134',
    customer_name: 'Nguyễn Văn An',
    phone: '0912345678',
    address: 'Số 15 Lê Văn Lương, Trung Hòa, Cầu Giấy, Hà Nội',
    note: 'Giao giờ hành chính, gọi trước khi đến',
    payment_method: 'cod',
    status: 'confirmed',
    items: [
      {
        product_id: 'sp-01',
        name: "Nike Air Jordan 1 Retro High OG 'Chicago'",
        brand: 'Nike',
        image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=400&q=80',
        price: 4850000,
        size: 42,
        quantity: 1
      }
    ],
    total_amount: 4850000,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    _id: 'ord_mock_2',
    order_code: 'NAS-892415',
    customer_name: 'Trần Thị Mai',
    phone: '0987654321',
    address: 'Toà Landmark 81, P.22, Bình Thạnh, TP. Hồ Chí Minh',
    note: 'Để lễ tân nhận hộ',
    payment_method: 'qr_transfer',
    status: 'shipping',
    items: [
      {
        product_id: 'sp-03',
        name: 'Nike Dunk Low Retro White Black Panda',
        brand: 'Nike',
        image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=400&q=80',
        price: 2950000,
        size: 38,
        quantity: 1
      }
    ],
    total_amount: 2950000,
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString()
  },
  {
    _id: 'ord_mock_3',
    order_code: 'NAS-524102',
    customer_name: 'Lê Hoàng Nam',
    phone: '0903124567',
    address: '120 Nguyễn Thị Minh Khai, Hải Châu, Đà Nẵng',
    note: '',
    payment_method: 'qr_transfer',
    status: 'pending_payment',
    items: [
      {
        product_id: 'sp-02',
        name: 'Adidas Yeezy Boost 350 V2 Carbon',
        brand: 'Adidas',
        image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=400&q=80',
        price: 5200000,
        size: 41,
        quantity: 1
      }
    ],
    total_amount: 5200000,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
  }
];

export async function getOrdersApi() {
  let orders = [];
  try {
    let res = await fetch(`${API_BASE_URL}/api/orders`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      res = await fetch(`${API_BASE_URL}/orders`, { signal: AbortSignal.timeout(5000) });
    }
    if (res.ok) {
      orders = await res.json();
    }
  } catch (err) {
    console.warn('[Admin API] Failed to fetch orders, using fallback:', err.message);
  }

  if (!orders || orders.length === 0) {
    orders = FALLBACK_ORDERS;
  }

  // Apply local status overrides
  const overrides = getLocalOrderOverrides();
  orders = orders.map(order => {
    const key = order.order_code || order._id;
    if (overrides[key]) {
      return { ...order, status: overrides[key] };
    }
    return order;
  });

  return orders;
}

export async function updateOrderStatusApi(orderCode, newStatus) {
  try {
    let res = await fetch(`${API_BASE_URL}/api/orders/${orderCode}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
      signal: AbortSignal.timeout(3000)
    });
    if (!res.ok) {
      await fetch(`${API_BASE_URL}/orders/${orderCode}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
        signal: AbortSignal.timeout(3000)
      });
    }
  } catch {
    // Ignore error
  }

  const overrides = getLocalOrderOverrides();
  overrides[orderCode] = newStatus;
  saveLocalOrderOverrides(overrides);
  return { success: true, orderCode, newStatus };
}

// --- AI FOOT MEASUREMENTS API ---
const FALLBACK_MEASUREMENTS = [
  {
    id: 'meas_01',
    user_name: 'Khách hàng vãng lai',
    user_phone: '0912345678',
    foot_length_cm: 25.8,
    foot_width_cm: 9.8,
    recommended_size: 41,
    size_system: 'EU / VN',
    confidence: 96.8,
    detection_method: 'A4_REFERENCE_CONTOUR_ANALYSIS',
    status: 'Hoàn thành',
    created_at: new Date(Date.now() - 3600000 * 1.5).toISOString()
  },
  {
    id: 'meas_02',
    user_name: 'Trần Mai Trang',
    user_phone: '0987654321',
    foot_length_cm: 23.8,
    foot_width_cm: 9.0,
    recommended_size: 38,
    size_system: 'EU / VN',
    confidence: 98.2,
    detection_method: 'CCCD_CARD_REFERENCE_CONTOUR_ANALYSIS',
    status: 'Hoàn thành',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: 'meas_03',
    user_name: 'Đặng Quốc Huy',
    user_phone: '0934112233',
    foot_length_cm: 26.5,
    foot_width_cm: 10.1,
    recommended_size: 42,
    size_system: 'EU / VN',
    confidence: 94.5,
    detection_method: 'A4_REFERENCE_CONTOUR_ANALYSIS',
    status: 'Hoàn thành',
    created_at: new Date(Date.now() - 3600000 * 12).toISOString()
  },
  {
    id: 'meas_04',
    user_name: 'Hoàng Kim Chi',
    user_phone: '0977889900',
    foot_length_cm: 24.5,
    foot_width_cm: 9.3,
    recommended_size: 39,
    size_system: 'EU / VN',
    confidence: 97.4,
    detection_method: 'CCCD_CARD_REFERENCE_CONTOUR_ANALYSIS',
    status: 'Hoàn thành',
    created_at: new Date(Date.now() - 3600000 * 20).toISOString()
  },
  {
    id: 'meas_05',
    user_name: 'Phạm Minh Đức',
    user_phone: '0908123456',
    foot_length_cm: 25.0,
    foot_width_cm: 9.5,
    recommended_size: 40,
    size_system: 'EU / VN',
    confidence: 95.1,
    detection_method: 'A4_REFERENCE_CONTOUR_ANALYSIS',
    status: 'Hoàn thành',
    created_at: new Date(Date.now() - 3600000 * 30).toISOString()
  }
];

export async function getMeasurementsApi() {
  try {
    const res = await fetch(`${API_BASE_URL}/measurements`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // Ignore error
  }
  return FALLBACK_MEASUREMENTS;
}

export async function getAdminChatsApi(params = {}) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/admin/chats${query ? `?${query}` : ''}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      return await res.json();
    }
    const fallbackRes = await fetch(`${API_BASE_URL}/admin/chats${query ? `?${query}` : ''}`, { signal: AbortSignal.timeout(6000) });
    if (fallbackRes.ok) {
      return await fallbackRes.json();
    }
  } catch (err) {
    console.warn('Lỗi gọi API admin chats:', err.message);
  }
  return { success: false, total: 0, conversations: [] };
}

export async function getAdminChatSessionApi(sessionId) {
  const url = `${API_BASE_URL}/api/admin/chats?sessionId=${encodeURIComponent(sessionId)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      return await res.json();
    }
    const fallbackRes = await fetch(`${API_BASE_URL}/admin/chats?sessionId=${encodeURIComponent(sessionId)}`, { signal: AbortSignal.timeout(6000) });
    if (fallbackRes.ok) {
      return await fallbackRes.json();
    }
  } catch (err) {
    console.warn('Lỗi gọi API admin chat session:', err.message);
  }
  return { success: false, messages: [] };
}

export async function deleteAdminChatSessionApi(sessionId) {
  const url = `${API_BASE_URL}/api/admin/chats/${encodeURIComponent(sessionId)}`;
  try {
    const res = await fetch(url, {
      method: 'DELETE',
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      return await res.json();
    }
    const fallbackRes = await fetch(`${API_BASE_URL}/admin/chats/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(6000)
    });
    if (fallbackRes.ok) {
      return await fallbackRes.json();
    }
  } catch (err) {
    console.warn('Lỗi gọi API xóa phiên chat:', err.message);
  }
  return { success: false, error: 'Không thể xóa phiên chat' };
}

export async function deleteAdminChatMessageApi(messageId) {
  const url = `${API_BASE_URL}/api/admin/chats/message/${encodeURIComponent(messageId)}`;
  try {
    const res = await fetch(url, {
      method: 'DELETE',
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      return await res.json();
    }
    const fallbackRes = await fetch(`${API_BASE_URL}/admin/chats/message/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(6000)
    });
    if (fallbackRes.ok) {
      return await fallbackRes.json();
    }
  } catch (err) {
    console.warn('Lỗi gọi API xóa tin nhắn:', err.message);
  }
  return { success: false, error: 'Không thể xóa tin nhắn' };
}

export async function deleteAllAdminChatsApi() {
  const url = `${API_BASE_URL}/api/admin/chats`;
  try {
    const res = await fetch(url, {
      method: 'DELETE',
      signal: AbortSignal.timeout(8000)
    });
    if (res.ok) {
      return await res.json();
    }
    const fallbackRes = await fetch(`${API_BASE_URL}/admin/chats`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(8000)
    });
    if (fallbackRes.ok) {
      return await fallbackRes.json();
    }
  } catch (err) {
    console.warn('Lỗi gọi API xóa toàn bộ tin nhắn:', err.message);
  }
  return { success: false, error: 'Không thể xóa toàn bộ tin nhắn' };
}


