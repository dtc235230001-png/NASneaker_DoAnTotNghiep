import React, { useState, useEffect } from 'react';
import { 
  X, ChevronLeft, ChevronRight, Maximize2, Sparkles, Image as ImageIcon
} from 'lucide-react';

export default function StoreIntro() {
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const realImages = [
    {
      id: 1,
      src: '/about-team.jpg',
      label: 'Đồng Hành Cùng Shop',
      caption: 'Khách hàng tin tưởng và đồng hành cùng NNA SNEAKER',
      desc: 'Khách hàng thực tế trải nghiệm và nhận túi hộp mang logo NNA SNEAKER'
    },
    {
      id: 2,
      src: '/about-store.jpg',
      label: 'Không Gian Kệ Giày',
      caption: 'Kệ giày sneaker trưng bày đầy đủ mẫu mã chính hãng',
      desc: 'Không gian khang trang, sạch sẽ tại shop'
    },
    {
      id: 3,
      src: '/about-students.jpg',
      label: 'Khách Hàng Thân Thiết',
      caption: 'Niềm vui của các bạn trẻ và học sinh khi sở hữu giày chuẩn xịn',
      desc: 'Cộng đồng đam mê sneaker tin chọn NNA SNEAKER mỗi ngày'
    },
    {
      id: 4,
      src: '/about-shoes.jpg',
      label: 'Hàng Chuẩn Tag Box',
      caption: 'Giày full box, đầy đủ phụ kiện, hóa đơn và tag kiểm định',
      desc: 'Từng đôi giày được tuyển chọn kỹ càng, chuẩn Authentic 100%'
    }
  ];

  const currentImg = realImages[selectedImgIdx] || realImages[0];

  // Close lightbox on Escape key, Arrow keys navigate
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false);
      } else if (e.key === 'ArrowLeft') {
        setSelectedImgIdx((prev) => (prev === 0 ? realImages.length - 1 : prev - 1));
      } else if (e.key === 'ArrowRight') {
        setSelectedImgIdx((prev) => (prev + 1) % realImages.length);
      }
    };

    if (isLightboxOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen, realImages.length]);

  const prevLightboxImg = (e) => {
    e.stopPropagation();
    setSelectedImgIdx((prev) => (prev === 0 ? realImages.length - 1 : prev - 1));
  };

  const nextLightboxImg = (e) => {
    e.stopPropagation();
    setSelectedImgIdx((prev) => (prev + 1) % realImages.length);
  };

  return (
    <section id="store-intro" className="scroll-mt-24 space-y-3.5">
      
      {/* Thanh tiêu đề kiểu dải cờ vát góc màu xanh navy đồng bộ */}
      <div className="flex items-center justify-between border-b-2 border-[#2B4D72] pb-0">
        <div className="relative inline-flex items-center bg-[#2B4D72] text-white font-black text-xs sm:text-sm uppercase tracking-wider px-5 py-2 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_100%,0_100%)] pr-7 select-none shadow-xs gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-white" />
          <span>ẢNH THỰC TẾ TẠI CỬA HÀNG NNA SNEAKER</span>
        </div>
        <span className="text-xs text-slate-500 font-semibold hidden sm:inline">
          Ảnh chụp thực tế 100% tại shop • Khách hàng &amp; Hàng chuẩn tag box
        </span>
      </div>

      {/* LƯỚI 4 ẢNH THỰC TẾ TINH GỌN (2 CỘT MOBILE, 4 CỘT DESKTOP) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {realImages.map((img, idx) => (
          <div
            key={img.id}
            onClick={() => {
              setSelectedImgIdx(idx);
              setIsLightboxOpen(true);
            }}
            className="group relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/90 shadow-sm hover:shadow-md transition-all cursor-pointer aspect-[4/3] select-none"
            title="Bấm để xem ảnh phóng to"
          >
            {/* Ảnh gốc thực tế */}
            <img 
              src={img.src} 
              alt={img.label}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />

            {/* Gradient phủ dưới chân ảnh kèm nhãn chú thích */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex flex-col justify-end p-2.5 sm:p-3.5">
              <span className="text-[10px] sm:text-[11px] font-black uppercase text-amber-300 tracking-wider">
                {img.label}
              </span>
              <p className="text-[11px] sm:text-xs font-bold text-white line-clamp-1 mt-0.5">
                {img.caption}
              </p>
            </div>

            {/* Nút phóng to ở góc trên */}
            <div className="absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-900/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs shadow-md">
              <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
            </div>
          </div>
        ))}
      </div>

      {/* POPUP LIGHTBOX PHÓNG TO ẢNH TOÀN MÀN HÌNH */}
      {isLightboxOpen && (
        <div 
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col justify-between p-3 sm:p-6"
        >
          {/* Thanh trên cùng: Tiêu đề ảnh, bộ đếm & Nút đóng "X" */}
          <div className="w-full max-w-5xl mx-auto flex items-center justify-between z-50 px-2 py-1">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-amber-300 border border-white/15">
                {currentImg.label}
              </span>
              <span className="text-xs font-semibold text-slate-300">
                {selectedImgIdx + 1} / {realImages.length}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsLightboxOpen(false);
              }}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 hover:bg-white text-white hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer shadow-lg backdrop-blur-xs border border-white/25 active:scale-95"
              title="Đóng (Phím Esc)"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>

          {/* Vùng hiển thị ảnh lớn ở giữa */}
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 w-full max-w-5xl mx-auto flex items-center justify-center my-2 min-h-0 select-none"
          >
            {/* Nút điều hướng ảnh trước (<) */}
            <button
              type="button"
              onClick={prevLightboxImg}
              className="absolute left-1 sm:left-4 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-white text-white hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer shadow-xl backdrop-blur-sm border border-white/20 active:scale-95"
              title="Ảnh trước (Mũi tên trái)"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Nút điều hướng ảnh sau (>) */}
            <button
              type="button"
              onClick={nextLightboxImg}
              className="absolute right-1 sm:right-4 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-white text-white hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer shadow-xl backdrop-blur-sm border border-white/20 active:scale-95"
              title="Ảnh sau (Mũi tên phải)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            <img 
              src={currentImg.src} 
              alt={currentImg.label}
              className="max-h-[62vh] sm:max-h-[68vh] max-w-full object-contain rounded-2xl shadow-2xl border border-white/15"
            />
          </div>

          {/* Khu vực phía dưới: Chú thích & Dải ảnh nhỏ (thumbnails) */}
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl mx-auto flex flex-col items-center gap-2.5 z-40 pb-1"
          >
            <p className="text-xs sm:text-sm text-slate-200 font-medium text-center px-4 max-w-xl truncate">
              {currentImg.caption}
            </p>

            <div className="flex items-center justify-center gap-2 sm:gap-2.5 p-1.5 rounded-2xl bg-black/50 backdrop-blur-md border border-white/15">
              {realImages.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImgIdx(idx)}
                  className={`relative w-11 h-11 sm:w-13 sm:h-13 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    selectedImgIdx === idx 
                      ? 'border-amber-400 ring-2 ring-amber-400/50 scale-105' 
                      : 'border-white/20 opacity-60 hover:opacity-100 hover:border-white/50'
                  }`}
                  title={img.label}
                >
                  <img src={img.src} alt={img.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

        </div>
      )}

    </section>
  );
}
