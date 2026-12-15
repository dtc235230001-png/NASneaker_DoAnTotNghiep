import React from 'react';
import { Sparkles, ArrowRight, ShieldCheck, Truck, RefreshCw, Ruler, Zap } from 'lucide-react';

export default function HeroBanner({ onOpenScanner, onExploreShop, measuredSize }) {
  return (
    <div className="mb-10 space-y-4">
      
      {/* Horizontal Main Banner (Phong cách Sneaker Daily) */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8 md:p-10">
        
        {/* Subtle decorative background gradient */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-orange-100/50 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 rounded-full bg-slate-100/80 blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          
          {/* Left Column: Heading & CTA */}
          <div className="max-w-2xl text-left space-y-4 flex-1">
            
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              <span>CÔNG NGHỆ ĐO CHÂN AI ĐỘC QUYỀN</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              NA SNEAKER SPORT PRO <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500">
                CHÍNH HÃNG, GIÁ TỐT NHẤT!
              </span>
            </h1>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl">
              Hệ thống phân phối giày sneaker chính hãng 100%. Tích hợp trí tuệ nhân tạo nhận diện biên dạng bàn chân qua camera và đề xuất size giày chuẩn xác tuyệt đối đến từng milimet.
            </p>

            {/* Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm shadow-md shadow-orange-500/25 hover:shadow-orange-500/40 transition-all cursor-pointer active:scale-95"
              >
                <Ruler className="w-4 h-4" />
                <span>{measuredSize ? `Đo lại bàn chân (EU ${measuredSize})` : '⚡ Đo Size Chân AI Ngay'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreShop}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-bold text-sm transition-all cursor-pointer active:scale-95"
              >
                <span>Khám phá bộ sưu tập</span>
              </button>
            </div>

          </div>

          {/* Right Column: Hero Visual Sneaker (Ảnh chụp thực tế mặt tiền cửa hàng) */}
          <div className="relative w-full max-w-md lg:max-w-lg shrink-0">
            <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-md group">
              <img
                src="/store-front.jpg"
                alt="Mặt Tiền Cửa Hàng NA SNEAKER 189"
                className="object-cover w-full h-full object-center group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </div>

        </div>

        {/* 4 Brand Commitments Bar responsive: grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 */}
        <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
          
          <div className="flex items-center justify-center sm:justify-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
            <div className="w-11 h-11 rounded-full bg-emerald-50 border border-emerald-500/30 flex items-center justify-center text-emerald-600 shrink-0 shadow-xs">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-left">
              <h5 className="text-xs font-bold text-slate-900 uppercase tracking-tight">CHÍNH HÃNG 100%</h5>
              <p className="text-[11px] text-slate-600 font-medium">Cam kết Authentic trọn đời</p>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
            <div className="w-11 h-11 rounded-full bg-blue-50 border border-blue-500/30 flex items-center justify-center text-blue-600 shrink-0 shadow-xs">
              <Truck className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-left">
              <h5 className="text-xs font-bold text-slate-900 uppercase tracking-tight">GIAO HÀNG NHANH</h5>
              <p className="text-[11px] text-slate-600 font-medium">Toàn quốc từ 1 - 3 ngày</p>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
            <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-500/30 flex items-center justify-center text-amber-600 shrink-0 shadow-xs">
              <RefreshCw className="w-5 h-5 text-amber-600" />
            </div>
            <div className="text-left">
              <h5 className="text-xs font-bold text-slate-900 uppercase tracking-tight">ĐỔI TRẢ DỄ DÀNG</h5>
              <p className="text-[11px] text-slate-600 font-medium">Đổi size miễn phí trong 7 ngày</p>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
            <div className="w-11 h-11 rounded-full bg-orange-50 border border-orange-500/30 flex items-center justify-center text-orange-600 shrink-0 shadow-xs">
              <Zap className="w-5 h-5 text-orange-600" />
            </div>
            <div className="text-left">
              <h5 className="text-xs font-bold text-slate-900 uppercase tracking-tight">ĐO SIZE CHÂN AI</h5>
              <p className="text-[11px] text-slate-600 font-medium">Chuẩn xác đến từng mm</p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
