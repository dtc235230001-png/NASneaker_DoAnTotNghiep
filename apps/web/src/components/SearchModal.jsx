import React, { useEffect, useRef } from 'react';
import { Search, X, TrendingUp, ArrowRight, Star } from 'lucide-react';
import { formatPrice } from '../data/mockData';

export default function SearchModal({
  isOpen,
  onClose,
  searchQuery,
  setSearchQuery,
  products = [],
  onSelectProduct
}) {
  const inputRef = useRef(null);

  const POPULAR_KEYWORDS = [
    'Jordan 1',
    'Yeezy 350',
    'Asics',
    'New Balance 530',
    'Air Force 1',
    'Dunk Low',
    'Samba OG'
  ];

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    // Auto focus search input when opened
    const timer = setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 100);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timer);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Filter preview products based on current search query
  const q = (searchQuery || '').trim().toLowerCase();
  const matchedProducts = q
    ? products.filter(p => 
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      ).slice(0, 6)
    : [];

  const handleKeywordClick = (keyword) => {
    setSearchQuery(keyword);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onClose();
    setTimeout(() => {
      const el = document.getElementById('sneaker-catalog');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col justify-start bg-slate-950/70 backdrop-blur-md overflow-y-auto animate-fadeIn cursor-pointer"
    >
      {/* Top Sliding Search Panel */}
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[90vh] overflow-y-auto bg-white border-b border-slate-200 shadow-2xl p-4 sm:p-6 lg:p-8 cursor-default animate-slideDown"
      >
        <div className="max-w-4xl mx-auto space-y-6">
          
          {/* Header Row: Title & Close Button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-2.5 py-1 rounded-md">
                TÌM KIẾM NHANH
              </span>
              <span className="text-xs text-slate-500 hidden sm:inline">Nhấn ESC hoặc click ra ngoài để đóng</span>
            </div>

            {/* Close Button X (36x36px) */}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950 border border-slate-200 flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xs"
              title="Đóng tìm kiếm (ESC)"
            >
              <X className="w-5 h-5 text-slate-700" />
            </button>
          </div>

          {/* Large Search Input & Submit Button */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Tìm kiếm sản phẩm, danh mục (Nike, Jordan, Yeezy...)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-10 py-3.5 sm:py-4 bg-slate-50 hover:bg-slate-100/70 border-2 border-slate-200 rounded-2xl text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15 transition-all shadow-inner"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="py-3.5 sm:py-4 px-6 sm:px-8 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs sm:text-sm tracking-wider uppercase shadow-md shadow-orange-500/20 active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              TÌM KIẾM
            </button>
          </form>

          {/* Popular Keywords Section (TÌM KIẾM PHỔ BIẾN NHẤT) */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
              <TrendingUp className="w-4 h-4 text-orange-500" />
              <span>TÌM KIẾM PHỔ BIẾN NHẤT:</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {POPULAR_KEYWORDS.map((kw) => {
                const isActive = searchQuery.toLowerCase() === kw.toLowerCase();
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => handleKeywordClick(kw)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {kw}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Instant Search Results Preview */}
          {q && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  Gợi ý kết quả tìm kiếm cho: <span className="text-orange-600">"{searchQuery}"</span> ({matchedProducts.length})
                </span>
                {matchedProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="text-orange-600 hover:text-orange-700 font-bold flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <span>Xem tất cả kết quả</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {matchedProducts.length === 0 ? (
                <div className="p-6 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
                  Không tìm thấy sản phẩm nào khớp với từ khóa "{searchQuery}". Hãy thử từ khóa khác!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {matchedProducts.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        onClose();
                        if (onSelectProduct) onSelectProduct(p);
                      }}
                      className="p-2.5 rounded-xl border border-slate-200 hover:border-orange-400 bg-white hover:bg-orange-50/30 flex items-center gap-3 transition-all cursor-pointer shadow-2xs group"
                    >
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-14 h-14 rounded-lg object-cover border border-slate-100 shrink-0 group-hover:scale-105 transition-transform"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold text-orange-600 uppercase tracking-tight block">
                          {p.brand}
                        </span>
                        <h5 className="text-xs font-bold text-slate-900 truncate group-hover:text-orange-600 transition-colors">
                          {p.name}
                        </h5>
                        <div className="flex items-center justify-between mt-0.5">
                          <span className="text-xs font-extrabold text-red-600">
                            {formatPrice(p.price)}
                          </span>
                          <span className="text-[10px] text-amber-500 font-bold flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {p.rating}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
