import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Measurements from './pages/Measurements';
import ChatHistory from './pages/ChatHistory';
import Login from './pages/Login';
import { getProductsApi, getOrdersApi, getAdminChatsApi, authService, clearLegacyLocalStorageAuth } from './services/api';

// Tự động nhận diện token từ Google OAuth callback nếu có trên query URL
export function syncAuthTokenFromUrl() {
  if (typeof window === 'undefined') return null;
  try {
    // Luôn dọn sạch token cũ trong localStorage để khi mở lại trang sẽ không bị tự đăng nhập
    clearLegacyLocalStorageAuth();

    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get('error');
    if (errorParam === 'forbidden' || errorParam) {
      authService.logout();
      return { error: errorParam };
    }

    const token = params.get('token');
    if (token) {
      let name = params.get('name');
      let email = params.get('email');
      let role = params.get('role') || 'admin';

      // Trích xuất từ JWT Payload nếu thiếu param
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          if (!email && payload.email) email = payload.email;
          if (!name && payload.name) name = payload.name;
          if (payload.role) role = payload.role;
        }
      } catch {
        // Bỏ qua lỗi parse JWT
      }

      const finalEmail = email ? decodeURIComponent(email) : 'ntnanh0505@gmail.com';
      const finalName = name ? decodeURIComponent(name) : 'Nguyễn Thị Ngọc Ánh';

      // Lưu vào sessionStorage để chỉ có hiệu lực trong phiên làm việc hiện tại của tab
      sessionStorage.setItem('admin_token', token);
      sessionStorage.setItem('nas_admin_token', token);
      sessionStorage.setItem('auth_token', token);
      sessionStorage.setItem('nas_admin_role', role);
      sessionStorage.setItem('nas_admin_email', finalEmail);

      const userObj = {
        name: finalName,
        email: finalEmail,
        role: 'Quản Trị Viên Hệ Thống'
      };
      sessionStorage.setItem('nas_admin_user', JSON.stringify(userObj));
      sessionStorage.setItem('user', JSON.stringify(userObj));

      // Xóa query param khỏi URL để bảo mật và giữ nguyên đường link /admin/
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);

      return { token, user: userObj };
    }
  } catch (e) {
    console.warn('[Admin Auth] Lỗi bắt token từ URL:', e);
  }
  return null;
}

// Chạy đồng bộ ngay khi file được nạp
syncAuthTokenFromUrl();

export default function App() {
  // 1. Quản lý trạng thái khóa / đăng nhập và lỗi bảo mật
  const [authError, setAuthError] = useState(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('error');
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const syncRes = syncAuthTokenFromUrl();
    if (syncRes?.error) return false;
    return authService.isAuthenticated();
  });

  // 2. Chuyển đổi tính năng hoàn toàn bằng State: 'products' | 'orders' | 'ai_history'
  // URL luôn giữ nguyên /admin/
  const [activeTab, setActiveTab] = useState('products');
  const [productCount, setProductCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [chatCount, setChatCount] = useState(0);
  const [createProductTrigger, setCreateProductTrigger] = useState(0);

  const fetchCounts = async () => {
    try {
      const [prods, ords, chatsRes] = await Promise.all([
        getProductsApi(),
        getOrdersApi(),
        getAdminChatsApi()
      ]);
      setProductCount(prods.length);
      setOrderCount(ords.length);
      if (chatsRes?.total !== undefined) {
        setChatCount(chatsRes.total);
      }
    } catch {
      // Bỏ qua lỗi nạp số lượng
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchCounts();
    }
  }, [isAuthenticated, activeTab]);

  const handleLogout = () => {
    if (window.confirm('Bạn có chắc chắn muốn đăng xuất khỏi hệ thống Quản trị?')) {
      authService.logout();
      setIsAuthenticated(false);
    }
  };

  // MÀN HÌNH KHÓA: Nếu chưa có token trong localStorage -> Hiển thị màn hình khóa với nút Đăng nhập Google
  if (!isAuthenticated) {
    return (
      <Login 
        error={authError}
        onLoginSuccess={() => {
          setAuthError(null);
          setIsAuthenticated(true);
        }} 
      />
    );
  }

  // Tiêu đề Header tối giản kiểu Shopify/Stripe
  const getHeaderInfo = () => {
    switch (activeTab) {
      case 'products':
        return {
          title: 'Sản phẩm',
          subtitle: 'Quản lý kho hàng và danh mục giày thể thao'
        };
      case 'orders':
        return {
          title: 'Đơn hàng',
          subtitle: 'Theo dõi đơn hàng và trạng thái thanh toán'
        };
      case 'ai_history':
        return {
          title: 'Lịch sử đo size',
          subtitle: 'Nhật ký dữ liệu kích thước chân khách hàng'
        };
      case 'chats':
        return {
          title: 'Tin nhắn tư vấn',
          subtitle: 'Theo dõi các đoạn hội thoại tư vấn size của khách hàng'
        };
      default:
        return {
          title: 'Admin Dashboard',
          subtitle: 'Hệ thống quản trị bán lẻ Sneaker'
        };
    }
  };

  const headerInfo = getHeaderInfo();

  // MÀN HÌNH LÀM VIỆC: Mở ngay khi có token, chuyển tab bằng State tại DUY NHẤT 1 LINK /admin/
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800 antialiased font-sans">
      {/* Cột 1: Sidebar bên trái tối màu (Chuyển tab bằng State) */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        productCount={productCount} 
        orderCount={orderCount} 
        chatCount={chatCount}
        onLogout={handleLogout}
      />

      {/* Cột 2: Nội dung bên phải (Hiển thị tương ứng với activeTab) */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header 
          title={headerInfo.title} 
          subtitle={headerInfo.subtitle} 
          onRefresh={fetchCounts} 
          showAddProduct={activeTab === 'products'}
          onAddProduct={() => setCreateProductTrigger((c) => c + 1)}
        />
        <main className="flex-1 overflow-y-auto">
          {activeTab === 'products' && (
            <Products 
              onCountChange={(c) => setProductCount(c)} 
              createTrigger={createProductTrigger}
            />
          )}
          {activeTab === 'orders' && (
            <Orders onCountChange={(c) => setOrderCount(c)} />
          )}
          {activeTab === 'ai_history' && (
            <Measurements />
          )}
          {activeTab === 'chats' && (
            <ChatHistory />
          )}
        </main>
      </div>
    </div>
  );
}
