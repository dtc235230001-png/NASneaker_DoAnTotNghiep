import React, { useState } from 'react';
import { 
  ShoppingBag, Sparkles, Search, Menu, 
  PackageCheck, ChevronDown, CheckCircle2, X 
} from 'lucide-react';
import Logo from './Logo';
import { formatPrice } from '../data/mockData';

export default function Navbar({
  cartCount = 0,
  cartTotal = 0,
  onOpenCart,
  ordersCount = 0,
  onOpenOrders,
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  measuredSize,
  onResetMeasuredSize,
  selectedBrand = 'all',
  setSelectedBrand,
  onOpenSearch,
  onLogoClick,
  onOpenMenuTab
}) {
  const [activeMenuTab, setActiveMenuTab] = useState('home');

  const handleLogoClickAction = () => {
    setActiveMenuTab('home');
    if (onLogoClick) {
      onLogoClick();
    } else {
      setActiveTab('shop');
      if (setSelectedBrand) setSelectedBrand('all');
      if (setSearchQuery) setSearchQuery('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setActiveTab('shop');
    setTimeout(() => {
      const catalogEl = document.getElementById('sneaker-catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  const handleNavClick = (tabKey) => {
    setActiveMenuTab(tabKey);
    if (tabKey === 'home') {
      handleLogoClickAction();
    } else if (tabKey === 'scanner') {
      setActiveTab('scanner');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (tabKey === 'hot') {
      setActiveTab('shop');
      if (setSelectedBrand) setSelectedBrand('all');
      const catalogEl = document.getElementById('sneaker-catalog');
      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
    } else if (tabKey === 'orders') {
      if (onOpenOrders) onOpenOrders();
    } else {
      if (onOpenMenuTab) onOpenMenuTab(tabKey);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm border-b border-slate-200">
      
      {/* 1. TOPBAR TRÊN CÙNG (nền xám nhạt / xanh nhẹ tối giản) */}
      <div className="bg-[#EAEEF3] border-b border-slate-200/90 text-slate-700 text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-center sm:justify-start gap-2">
          {/* Thông điệp chính */}
          <div className="text-[11px] sm:text-xs font-semibold text-slate-700 truncate flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block shrink-0 animate-pulse"></span>
            <span>Thế giới giày sneaker chính hãng – NNA SNEAKER</span>
          </div>
        </div>
      </div>

      {/* 2. KHU VỰC HEADER CHÍNH (nền trắng) */}
      <div className="bg-white py-3.5 sm:py-4 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          
          {/* Logo bên trái: "NNA SNEAKER" kèm chữ phụ "SNEAKER CHẤT" */}
          <div 
            onClick={handleLogoClickAction}
            className="cursor-pointer shrink-0 select-none"
            title="Quay về trang chủ NNA SNEAKER"
          >
            <Logo size="lg" theme="light" onClick={handleLogoClickAction} />
          </div>

          {/* Ở giữa: Ô tìm kiếm dạng khung viền xám kèm nút bấm "TÌM KIẾM" màu xanh navy đậm ngay bên phải */}
          <form 
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-xl items-stretch border-2 border-slate-300 focus-within:border-[#2B4D72] rounded-md overflow-hidden bg-white shadow-xs transition-colors"
          >
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm, thương hiệu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery && setSearchQuery('')}
                className="px-2 text-slate-400 hover:text-slate-600 flex items-center"
                title="Xóa tìm kiếm"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="bg-[#2B4D72] hover:bg-[#1E3A5F] text-white px-5 sm:px-6 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4 text-white" />
              <span>TÌM KIẾM</span>
            </button>
          </form>

          {/* Bên phải: Cụm "GIỎ HÀNG CỦA BẠN" và Nút "Đo Size Chân AI" */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            
            {/* Measured Size Indicator Badge (nếu đã đo) */}
            {measuredSize && (
              <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Size: <strong>EU {measuredSize}</strong></span>
                <button
                  type="button"
                  onClick={onResetMeasuredSize}
                  className="hover:text-emerald-950 p-0.5 rounded text-emerald-700 ml-1"
                  title="Hủy lọc size đã đo"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Nút "Đo Size Chân AI" thiết kế nổi bật */}
            <button
              type="button"
              onClick={() => {
                setActiveTab(activeTab === 'scanner' ? 'shop' : 'scanner');
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer active:scale-95 ${
                activeTab === 'scanner'
                  ? 'bg-slate-900 text-white ring-2 ring-slate-900'
                  : 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-orange-500/20'
              }`}
              title="Khởi động camera đo chiều dài bàn chân AI"
            >
              <Sparkles className="w-4 h-4 text-white" />
              <span className="hidden sm:inline">
                {activeTab === 'scanner' ? 'Xem Danh Mục' : 'Đo Size Chân AI'}
              </span>
              <span className="sm:hidden">
                {activeTab === 'scanner' ? 'Xem Shop' : 'Đo Size AI'}
              </span>
            </button>

            {/* Cụm "GIỎ HÀNG CỦA BẠN" */}
            <div
              onClick={onOpenCart}
              className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer select-none group border border-transparent hover:border-slate-200"
              title="Bấm để mở giỏ hàng"
            >
              <div className="relative">
                <ShoppingBag className="w-7 h-7 text-[#2B4D72] group-hover:scale-105 transition-transform" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-600 text-white text-[10px] font-black rounded-full flex items-center justify-center ring-2 ring-white animate-bounce shadow">
                    {cartCount}
                  </span>
                )}
              </div>

              <div className="text-left leading-tight hidden lg:block">
                <div className="text-[11px] font-extrabold uppercase text-slate-800 tracking-wider">
                  GIỎ HÀNG CỦA BẠN
                </div>
                <div className="text-[11px] text-slate-500 font-semibold">
                  {cartCount === 0 
                    ? 'Chưa có sản phẩm' 
                    : `${cartCount} SP - ${formatPrice(cartTotal)}`}
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Mobile Search Input */}
        <div className="md:hidden px-4 pt-3">
          <form 
            onSubmit={handleSearchSubmit}
            className="flex items-stretch border-2 border-slate-300 focus-within:border-[#2B4D72] rounded-md overflow-hidden bg-white shadow-xs"
          >
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm, thương hiệu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
              className="flex-1 px-3 py-2 text-xs text-slate-800 focus:outline-none"
            />
            <button
              type="submit"
              className="bg-[#2B4D72] text-white px-4 text-xs font-bold uppercase flex items-center gap-1"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Tìm</span>
            </button>
          </form>
        </div>

      </div>

      {/* 3. THANH MENU CHÍNH (Main Navigation Bar - nền xanh navy đậm #2B4D72) */}
      <div className="bg-[#2B4D72] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-stretch">
          
          {/* Bên trái (chiếm 25% chiều rộng): Nút khối "DANH MỤC SẢN PHẨM" có icon 3 gạch (hamburger) */}
          <div 
            onClick={() => {
              setActiveTab('shop');
              const el = document.getElementById('sneaker-catalog');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full sm:w-auto lg:w-[270px] shrink-0 bg-[#203D5E] hover:bg-[#1A3450] text-white font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-between px-4 py-3 cursor-pointer select-none transition-colors border-r border-[#1B324D]"
            title="Xem danh mục sản phẩm theo thương hiệu"
          >
            <div className="flex items-center gap-2.5">
              <Menu className="w-5 h-5 text-white" />
              <span>DANH MỤC SẢN PHẨM</span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-300 hidden lg:block" />
          </div>

          {/* Bên phải (chiếm 75% chiều rộng): Các tab menu ngang */}
          <nav className="hidden sm:flex flex-1 items-stretch overflow-x-auto scrollbar-none text-xs font-bold uppercase tracking-wider">
            
            {/* TRANG CHỦ (được active nổi bật với nền trắng chữ xanh navy) */}
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className={`px-5 py-3 flex items-center transition-all cursor-pointer select-none ${
                activeMenuTab === 'home' && activeTab === 'shop'
                  ? 'bg-white text-[#2B4D72] font-black shadow-xs'
                  : 'text-white hover:bg-[#203D5E]'
              }`}
            >
              TRANG CHỦ
            </button>

            {/* ĐO SIZE CHÂN AI */}
            <button
              type="button"
              onClick={() => handleNavClick('scanner')}
              className={`px-4 py-3 flex items-center gap-1.5 transition-all cursor-pointer select-none whitespace-nowrap ${
                activeTab === 'scanner'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black shadow-inner'
                  : 'text-amber-300 hover:bg-[#203D5E] font-extrabold'
              }`}
              title="Đo chiều dài bàn chân tự động bằng AI qua thẻ CCCD/ATM"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>ĐO SIZE CHÂN AI</span>
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[9px] font-black uppercase">
                HOT
              </span>
            </button>

            {/* TIN TỨC */}
            <button
              type="button"
              onClick={() => handleNavClick('news')}
              className={`px-4 py-3 flex items-center text-white hover:bg-[#203D5E] transition-colors cursor-pointer select-none whitespace-nowrap ${
                activeMenuTab === 'news' ? 'bg-[#203D5E] text-amber-300' : ''
              }`}
            >
              TIN TỨC
            </button>

            {/* LIÊN HỆ */}
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className={`px-4 py-3 flex items-center text-white hover:bg-[#203D5E] transition-colors cursor-pointer select-none whitespace-nowrap ${
                activeMenuTab === 'contact' ? 'bg-[#203D5E] text-amber-300' : ''
              }`}
            >
              LIÊN HỆ
            </button>

            {/* ĐƠN HÀNG */}
            <button
              type="button"
              onClick={() => handleNavClick('orders')}
              className="ml-auto px-4 py-3 flex items-center gap-1.5 text-white hover:bg-[#203D5E] transition-colors cursor-pointer select-none whitespace-nowrap"
              title="Xem lịch sử đơn hàng đã đặt"
            >
              <PackageCheck className="w-4 h-4 text-emerald-300" />
              <span>ĐƠN HÀNG</span>
              {ordersCount > 0 && (
                <span className="w-5 h-5 bg-emerald-500 text-white text-[11px] font-extrabold rounded-full flex items-center justify-center">
                  {ordersCount}
                </span>
              )}
            </button>

          </nav>

        </div>
      </div>

    </header>
  );
}
