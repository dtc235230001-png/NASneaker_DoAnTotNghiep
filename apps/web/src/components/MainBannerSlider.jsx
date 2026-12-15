import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

// Brand SVGs
export function NikeIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M21.707 5.293c-2.454 1.258-5.388 2.37-8.207 3.207-2.61.774-4.802 1.157-6.5.9-1.956-.296-2.906-1.39-2.906-2.9 0-.256.036-.51.107-.76-.328.536-.501 1.15-.501 1.76 0 2.21 2.015 4 4.5 4 1.632 0 3.654-.535 6.007-1.5 3.033-1.244 5.92-2.88 7.5-4.707z" />
    </svg>
  );
}

export function AdidasIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M2.5 18h2.8l2.2-4.2H4.7L2.5 18zm5.2 0h2.8l3.6-7H11.3L7.7 18zm5.2 0h2.8L21 6.5h-2.8L12.9 18z" />
    </svg>
  );
}

export function JordanIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zm2.8 4.2l-1.8 2.8 1.4 3.8 2.6-1.6 1.8 3.8h1.2l-2.4-5-2-1.4-.8-2.4zm-5.6 0l.8 2.4-2 1.4-2.4 5h1.2l1.8-3.8 2.6 1.6 1.4-3.8-1.8-2.8h-1.6zM11 13.8l-1.8 7.2h1.6l1.2-5.2 1.2 5.2h1.6L13 13.8h-2z" />
    </svg>
  );
}

export function NewBalanceIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M4 17h3.5l1.5-3.5H5.8L7 10.5h4.2l1.3-3H6L4 17zm7.5 0h3.2c1.8 0 3.3-1.2 3.3-3 0-1.1-.6-2.1-1.6-2.6.7-.4 1.2-1.2 1.2-2.1 0-1.5-1.2-2.8-2.9-2.8h-4.7L8.5 17h3zm1.6-7.8h1.8c.7 0 1.2.4 1.2 1 0 .6-.5 1-1.2 1h-1.8V9.2zm-.8 3.8h2.1c.8 0 1.4.5 1.4 1.1s-.6 1.1-1.4 1.1h-2.1V13z" />
    </svg>
  );
}

export function ConverseIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <polygon points="12,6.5 13.6,10.5 18,10.8 14.6,13.6 15.6,18 12,15.6 8.4,18 9.4,13.6 6,10.8 10.4,10.5" fill="currentColor" />
    </svg>
  );
}

export function VansIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M3 8.5h6.5l2.8 7.2L15 8.5h6v2.2h-4.2l-3.2 8.3h-2.5L7.2 11H5v6H3V8.5z" />
    </svg>
  );
}

export function AsicsIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 4c-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm-1.5 12.5c-2.2 0-3.8-1.5-3.8-3.5 0-2.2 1.8-3.5 4.5-3.8l2-.2v-.8c0-1-.8-1.5-2-1.5-1 0-1.8.4-2.2 1l-1.2-1c.8-1 2-1.5 3.5-1.5 2.2 0 3.8 1.2 3.8 3v5.8h-1.8v-1.2c-.7.9-1.6 1.5-2.8 1.5zm.5-1.8c1.2 0 2.2-.6 2.2-1.6v-1.2l-1.6.2c-1.6.2-2.5.8-2.5 1.8 0 .8.8 1.3 1.9 1.3z" />
    </svg>
  );
}

export default function MainBannerSlider({ onOpenScanner, onSelectBrand, onExploreShop, selectedBrand = 'all' }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = [
    {
      id: 1,
      image: '/store-front.jpg',
      alt: 'Mặt tiền cửa hàng NNA SNEAKER 189 - Giày Chính Hãng'
    },
    {
      id: 2,
      image: '/shop-about-2.jpg',
      alt: 'Bộ sưu tập sneaker mới cập bến sẵn size tại NNA SNEAKER'
    },
    {
      id: 3,
      image: '/about-store.jpg',
      alt: 'Không gian trưng bày giày Authentic 100% tại NNA SNEAKER'
    },
    {
      id: 4,
      image: '/shop-about.jpg',
      alt: 'Kho giày sneaker Authentic 100% full box tại NNA SNEAKER'
    }
  ];

  // Auto-play interval for hero slider
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  return (
    <div className="space-y-5">
      
      {/* 1. KHỐI HERO SLIDER CHÍNH - CO LẠI VỪA VẶN, HIỆN ĐỦ ẢNH NGUYÊN BẢN 100% KHÔNG BỊ CẮT XÉN */}
      <div 
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative w-full h-[260px] sm:h-[340px] md:h-[420px] lg:h-[480px] rounded-2xl overflow-hidden bg-slate-950 border border-slate-200/90 shadow-sm select-none group flex items-center justify-center"
      >
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 flex items-center justify-center transition-opacity duration-700 ease-in-out ${
              idx === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {/* Lớp nền ambient mờ giúp đồng bộ tone màu tổng thể */}
            <img
              src={slide.image}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-30 scale-110 pointer-events-none"
            />

            {/* Ảnh gốc kích thước thế nào hiện ra nguyên vẹn như vậy, nhìn thấy đủ 100% ảnh không bị cắt */}
            <img
              src={slide.image}
              alt={slide.alt}
              className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain object-center drop-shadow-md group-hover:scale-[1.02] transition-transform duration-500"
            />
            
            {/* Gradient phủ nhẹ chân ảnh làm nổi bật chú thích */}
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent z-20 pointer-events-none" />

            {/* Nút Đo Size Chân AI góc trên bên phải */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onOpenScanner) onOpenScanner();
              }}
              className="absolute top-3.5 right-3.5 z-30 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-orange-500/30 border border-white/25 cursor-pointer active:scale-95 transition-all"
              title="Khởi động camera đo chiều dài bàn chân AI"
            >
              <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
              <span>Đo Size Chân AI</span>
            </button>

            {/* Chú thích slide chân ảnh */}
            <div className="absolute bottom-3.5 left-4 right-28 z-30 pointer-events-none">
              <p className="text-xs sm:text-sm font-bold text-white drop-shadow-md truncate">
                {slide.alt}
              </p>
            </div>
          </div>
        ))}

        {/* Nút lướt qua lại 2 bên */}
        <button
          type="button"
          onClick={prevSlide}
          className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-lg transition-all active:scale-90 cursor-pointer backdrop-blur-xs border border-slate-200/50"
          title="Banner trước"
        >
          <ChevronLeft className="w-5 h-5 text-slate-800" />
        </button>

        <button
          type="button"
          onClick={nextSlide}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-lg transition-all active:scale-90 cursor-pointer backdrop-blur-xs border border-slate-200/50"
          title="Banner tiếp theo"
        >
          <ChevronRight className="w-5 h-5 text-slate-800" />
        </button>

        {/* Dots indicators */}
        <div className="absolute bottom-3.5 right-4 z-30 flex items-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentSlide(i)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                i === currentSlide ? 'w-6 bg-white shadow-md' : 'w-2 bg-white/60 hover:bg-white/90 shadow-xs'
              }`}
              title={`Chuyển đến banner ${i + 1}`}
            />
          ))}
        </div>
      </div>

    </div>
  );
}
