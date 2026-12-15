import React from 'react';
import { Star, Eye, ShoppingCart, Sparkles, Zap } from 'lucide-react';
import { formatPrice } from '../data/mockData';

export default function ProductCard({ product, onSelectProduct, onQuickAdd, onBuyNow, measuredSize }) {
  const isMatchMeasuredSize = measuredSize && Array.isArray(product.sizes) && product.sizes.some(s => {
    const szNum = typeof s === 'object' && s !== null ? Number(s.size) : Number(s);
    return szNum === Number(measuredSize);
  });
  const isPaused = product.isActive === false || product.status === 'paused' || product.in_stock === false;

  return (
    <div className={`group relative rounded-xl bg-white border transition-all duration-300 flex flex-col overflow-hidden hover:shadow-md ${
      isMatchMeasuredSize 
        ? 'border-emerald-500 ring-1 ring-emerald-500 shadow-emerald-50' 
        : 'border-slate-200 hover:border-[#2B4D72]'
    }`}>
      
      {/* Top badges */}
      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1 items-start pointer-events-none">
        {isPaused ? (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white shadow-xs">
            Tạm dừng bán
          </span>
        ) : product.tag ? (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#2B4D72] text-white shadow-xs">
            {product.tag}
          </span>
        ) : null}
        {isMatchMeasuredSize && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white shadow-xs">
            <Sparkles className="w-3 h-3 text-white" />
            Size chuẩn (EU {measuredSize})
          </span>
        )}
      </div>

      {/* Image Container with hover zoom */}
      <div 
        onClick={() => onSelectProduct(product)}
        className="relative w-full pt-[80%] bg-white overflow-hidden cursor-pointer border-b border-slate-100"
      >
        <img
          src={product.image}
          alt={product.name}
          className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <span className="px-3.5 py-1.5 rounded-lg bg-white/95 text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-md border border-slate-200">
            <Eye className="w-3.5 h-3.5 text-[#2B4D72]" />
            Xem chi tiết
          </span>
        </div>
      </div>

      {/* Product Content */}
      <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between space-y-1.5 sm:space-y-2.5">
        <div>
          {/* Brand & Rating */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-bold uppercase tracking-wider text-[#2B4D72] text-[10px] sm:text-[11px]">
              {product.brand}
            </span>
            <div className="flex items-center gap-1 text-amber-500 font-bold text-[10px] sm:text-[11px]">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span className="text-slate-800">{product.rating}</span>
              <span className="text-slate-400 font-normal hidden sm:inline">({product.review_count})</span>
            </div>
          </div>

          {/* Product Name */}
          <h3 
            onClick={() => onSelectProduct(product)}
            className="font-bold text-xs sm:text-sm text-slate-800 line-clamp-2 min-h-[30px] sm:min-h-[36px] group-hover:text-[#2B4D72] transition-colors cursor-pointer leading-snug"
            title={product.name}
          >
            {product.name}
          </h3>
        </div>

        <div>
          {/* Sizes preview - Ẩn trên mobile để thẻ gọn gàng */}
          <div className="hidden sm:flex items-center gap-1 flex-wrap mb-2.5 pt-2 border-t border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold mr-0.5">Size:</span>
            {Array.isArray(product.sizes) && product.sizes.slice(0, 5).map((szItem) => {
              const sz = typeof szItem === 'object' && szItem !== null ? Number(szItem.size) : Number(szItem);
              const isMatch = Number(measuredSize) === sz;
              return (
                <span
                  key={sz}
                  className={`text-[10px] px-1.5 py-0.5 rounded font-bold transition-all ${
                    isMatch
                      ? 'bg-emerald-600 text-white ring-1 ring-emerald-500'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {sz}
                </span>
              );
            })}
            {Array.isArray(product.sizes) && product.sizes.length > 5 && (
              <span className="text-[9px] text-slate-400 font-medium">+{product.sizes.length - 5}</span>
            )}
          </div>

          {/* Pricing & Cart button */}
          <div className="flex items-end justify-between pt-1.5 sm:pt-2 border-t border-slate-100 gap-1.5">
            <div className="min-w-0">
              <div className="text-xs sm:text-base font-black text-[#2B4D72] tracking-tight leading-none truncate">
                {formatPrice(product.price)}
              </div>
              {product.original_price && (
                <div className="text-[10px] sm:text-[11px] text-slate-400 line-through font-normal mt-0.5 truncate">
                  {formatPrice(product.original_price)}
                </div>
              )}
            </div>

            {isPaused ? (
              <span className="text-[10px] font-semibold text-rose-600 px-1.5 py-1 rounded bg-rose-50 border border-rose-200 shrink-0">
                Hết hàng
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onQuickAdd ? onQuickAdd(product) : onSelectProduct(product)}
                className="p-1.5 sm:p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer shrink-0"
                title="Chọn size & Thêm vào giỏ"
              >
                <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>

          {/* Nút Mua ngay chạy full-width 100% ở dòng dưới */}
          {!isPaused && (
            <button
              type="button"
              onClick={() => onBuyNow ? onBuyNow(product) : onSelectProduct(product)}
              className="w-full mt-1.5 sm:mt-2.5 py-1.5 sm:py-2 px-2.5 rounded-lg bg-[#2B4D72] hover:bg-[#1E3A5F] text-white font-bold text-[11px] sm:text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-98 shadow-xs"
              title="Mua ngay sản phẩm này"
            >
              <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-white text-white shrink-0" />
              <span>Mua ngay</span>
            </button>
          )}
        </div>

      </div>

    </div>
  );
}
