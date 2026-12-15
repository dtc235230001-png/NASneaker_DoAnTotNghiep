import React from 'react';
import { 
  MapPin, Phone, ChevronRight, ShieldCheck, 
  Sparkles, ExternalLink, Clock, Truck 
} from 'lucide-react';

export default function Footer({ onLogoClick, onOpenScanner, onOpenNews, onOpenContact, onExploreShop }) {
  const scrollToCatalog = () => {
    if (onExploreShop) {
      onExploreShop();
    } else {
      const el = document.getElementById('sneaker-catalog');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToIntro = () => {
    const el = document.getElementById('store-intro');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#1E1E1E] text-[#CCCCCC] text-xs pt-12 pb-14 sm:pb-10 mt-16 border-t border-black/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Layout cân đối 12 cột trên Desktop, 1 cột trên Điện thoại */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
          
          {/* CỘT 1: THÔNG TIN THƯƠNG HIỆU & CỬA HÀNG (5/12) */}
          <div className="md:col-span-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <h3 className="text-white font-black text-base uppercase tracking-wider">
                NNA SNEAKER
              </h3>
              <span className="text-amber-400 text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/20 tracking-wider">
                SNEAKER CHẤT
              </span>
            </div>

            <p className="text-[#AAAAAA] text-xs leading-relaxed">
              Hệ thống phân phối giày sneaker chính hãng 100% Authentic từ Nike, Adidas, Jordan, Asics... Tích hợp công nghệ AI đo size chân chuẩn xác, hỗ trợ đồng kiểm xỏ thử khi nhận ship COD.
            </p>

            <div className="space-y-2.5 leading-relaxed text-[#CCCCCC] pt-1">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Địa chỉ:</strong> Tổ dân phố Hữu Nghi, Phường Vân Hà, Thị xã Việt Yên, Tỉnh Bắc Giang
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Hotline:</strong>{' '}
                  <a href="tel:0368961237" className="text-amber-400 hover:text-amber-300 font-extrabold transition-colors">
                    0368961237
                  </a>
                </span>
              </div>
            </div>
          </div>

          {/* CỘT 2: TRỢ GIÚP & CHÍNH SÁCH (3/12) */}
          <div className="md:col-span-3 space-y-3.5">
            <h3 className="text-white font-black text-sm uppercase tracking-wider">
              TRỢ GIÚP & CHÍNH SÁCH
            </h3>

            <ul className="space-y-2.5 text-[#CCCCCC]">
              <li>
                <button
                  type="button"
                  onClick={scrollToIntro}
                  className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span>Giới thiệu NNA SNEAKER</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenNews && onOpenNews()}
                  className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span>Tin tức Sneaker</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenScanner && onOpenScanner()}
                  className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span>Hướng dẫn đo size chân AI</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={scrollToCatalog}
                  className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span>Hình thức thanh toán VietQR</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={scrollToIntro}
                  className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span>Chính sách đổi trả & bảo hành</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenContact && onOpenContact()}
                  className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span>Liên hệ hỗ trợ</span>
                </button>
              </li>
            </ul>
          </div>

          {/* CỘT 3: KẾT NỐI & DỊCH VỤ SHOP (4/12) */}
          <div className="md:col-span-4 space-y-3.5">
            <h3 className="text-white font-black text-sm uppercase tracking-wider">
              KẾT NỐI & GIỜ PHỤC VỤ
            </h3>

            <p className="text-[11px] text-slate-400">
              Kết nối với NNA SNEAKER qua mạng xã hội để cập nhật những đợt drop giày và ưu đãi mới nhất:
            </p>

            {/* Social Icons */}
            <div className="flex items-center gap-2.5 pt-0.5 pb-1">
              {/* Facebook */}
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-[#2A2A2A] hover:bg-[#1877F2] text-slate-300 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/10 shadow-xs cursor-pointer"
                title="Facebook"
              >
                <svg className="w-4 h-4 fill-currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>

              {/* Instagram */}
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-[#2A2A2A] hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] text-slate-300 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/10 shadow-xs cursor-pointer"
                title="Instagram"
              >
                <svg className="w-4 h-4 fill-currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </a>

              {/* Zalo */}
              <a
                href="https://zalo.me/0368961237"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-[#2A2A2A] hover:bg-[#0068FF] text-slate-300 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/10 shadow-xs cursor-pointer font-black text-[11px]"
                title="Zalo: 0368961237"
              >
                Zalo
              </a>

              {/* YouTube */}
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-[#2A2A2A] hover:bg-[#FF0000] text-slate-300 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/10 shadow-xs cursor-pointer"
                title="YouTube"
              >
                <svg className="w-4 h-4 fill-currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </a>
            </div>

            {/* Thẻ dịch vụ & Giờ mở cửa cửa hàng (Lấp đầy khoảng trống, tạo bố cục cân đối) */}
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span><strong>Mở cửa:</strong> 08:30 – 22:00 (Thứ 2 – CN)</span>
              </div>
              <div className="flex items-center gap-2 text-slate-200">
                <Truck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span><strong>Giao hàng:</strong> Đồng kiểm xỏ thử, đổi size 7 ngày</span>
              </div>
              <div className="flex items-center gap-2 text-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span><strong>Cam kết:</strong> 100% Authentic chuẩn hãng trọn đời</span>
              </div>
            </div>
          </div>

        </div>

        {/* Dải bản quyền dưới cùng */}
        <div className="pt-8 border-t border-white/10 text-center text-xs text-[#999999]">
          <p>
            Copyright © 2026 NaSneaker Store (nasneaker.naot.me) - SNEAKER CHẤT. All Rights Reserved.
          </p>
        </div>

      </div>
    </footer>
  );
}
