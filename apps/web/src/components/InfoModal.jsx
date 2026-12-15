import React, { useEffect } from 'react';
import { 
  X, Phone, MapPin, Mail, Clock, ShieldCheck, 
  RefreshCw, Truck, Play, HelpCircle, FileText, CheckCircle2,
  Sparkles, ArrowRight, Flame, ShoppingBag, Eye, Footprints
} from 'lucide-react';

// Dữ liệu 4 mẫu giày sneaker hot bán chạy
const FEATURED_SNEAKERS = [
  {
    id: "sp-af1",
    name: "Nike Air Force 1 '07",
    colorway: "Triple White",
    price: "900.000đ",
    originalPrice: "1.500.000đ",
    tag: "Sẵn Hàng",
    tagColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=500&q=80"
  },
  {
    id: "sp-dunk",
    name: "Nike Dunk Low Retro",
    colorway: "Black White (Panda)",
    price: "1.200.000đ",
    originalPrice: "1.800.000đ",
    tag: "Hot Trend",
    tagColor: "bg-orange-50 text-orange-700 border-orange-200",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=500&q=80"
  },
  {
    id: "sp-mlb",
    name: "MLB Chunky Liner",
    colorway: "New York Yankees",
    price: "1.200.000đ",
    originalPrice: "1.600.000đ",
    tag: "Bán Chạy",
    tagColor: "bg-blue-50 text-blue-700 border-blue-200",
    image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=500&q=80"
  },
  {
    id: "sp-nb550",
    name: "New Balance 550",
    colorway: "White Green",
    price: "1.000.000đ",
    originalPrice: "1.400.000đ",
    tag: "Best Seller",
    tagColor: "bg-amber-50 text-amber-700 border-amber-200",
    image: "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=500&q=80"
  }
];

export default function InfoModal({ 
  isOpen, 
  onClose, 
  type = 'news', 
  article = null,
  onOpenScanner = null,
  onExploreShop = null,
  onSelectProduct = null
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs overflow-y-auto animate-fadeIn cursor-pointer"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-white border border-slate-200/90 rounded-3xl shadow-2xl overflow-hidden my-auto cursor-default text-slate-800 max-h-[90vh] flex flex-col"
      >
        {/* NÚT TRÒN (X) CỐ ĐỊNH Ở GÓC TRÊN CÙNG BÊN PHẢI VỚI HIỆU ỨNG XOAY NHẸ */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-50 w-10 h-10 rounded-full bg-slate-100/90 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 flex items-center justify-center transition-all duration-200 hover:rotate-90 shadow-2xs active:scale-95 cursor-pointer"
          title="Đóng cửa sổ (Phím ESC)"
          aria-label="Đóng popup"
        >
          <X className="w-5 h-5 text-slate-700" />
        </button>

        {/* ========================================================================= */}
        {/* 1. TIN TỨC CHI TIẾT (NEWS MODAL ĐÃ ĐƯỢC THIẾT KẾ LẠI CHUẨN UI/UX CAO CẤP) */}
        {/* ========================================================================= */}
        {type === 'news' && (
          <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
            
            {/* HEADER MODAL: BADGE + TIÊU ĐỀ */}
            <div className="space-y-3 pr-10 sm:pr-0 pb-1 border-b border-slate-100">
              {/* Huy hiệu danh mục (Badge) */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-extrabold uppercase tracking-wider shadow-2xs">
                <FileText className="w-3.5 h-3.5 text-blue-700" />
                <span>TIN TỨC SNEAKER</span>
              </div>

              {/* Tiêu đề chính rõ nét, tương phản cao */}
              <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-950 tracking-tight leading-snug">
                {article?.title || 'Tin Tức Mới Nhất Về Thị Trường Sneaker'}
              </h2>
            </div>

            {/* HÌNH ẢNH MINH HỌA (NẾU CÓ) */}
            {article?.image && (
              <div className="h-56 sm:h-72 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-xs">
                <img
                  src={article.image}
                  alt={article.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* NỘI DUNG BÀI VIẾT CHÍNH: CHỮ RÕ NÉT, TƯƠNG PHẢN CAO */}
            <div className="space-y-3.5">
              <p className="font-bold text-slate-950 text-base sm:text-lg leading-relaxed">
                {article?.summary || 'NA SNEAKER liên tục cập nhật những xu hướng giày thể thao hot nhất toàn cầu, cam kết sản phẩm 100% Authentic đến tận tay khách hàng.'}
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-slate-800 font-normal">
                Với hơn 6 năm uy tín kinh doanh các dòng giày thể thao cao cấp chính hãng từ các thương hiệu hàng đầu như Nike, Adidas, Air Jordan, New Balance, Asics,... NA SNEAKER luôn nỗ lực đem lại trải nghiệm mua sắm tin cậy tuyệt đối, tích hợp công nghệ AI đo kích thước bàn chân độc quyền giúp khách hàng chọn chuẩn size 100%.
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-slate-800 font-normal">
                Toàn bộ sản phẩm đều được kiểm định nghiêm ngặt về chất lượng gia công, độ êm của bộ đế và đầy đủ phụ kiện, box chuẩn hãng. Đặc biệt, khách hàng luôn được quyền <strong className="font-black text-slate-950 underline decoration-amber-400 decoration-2 underline-offset-2">mở hộp kiểm tra và xỏ thử chân</strong> ngay khi nhận hàng COD.
              </p>
            </div>

            {/* ===================================================================== */}
            {/* KHU VỰC 1: DẢI LOGO CÁC HÃNG UY TÍN SHOP PHÂN PHỐI */}
            {/* ===================================================================== */}
            <div className="pt-2 pb-1 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Đối Tác Thương Hiệu Phân Phối
                </span>
                <span className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold">
                  ✓ Cam Kết Chính Hãng 100%
                </span>
              </div>

              {/* Dải 6 logo vector: Nike, Adidas, Jordan, New Balance, MLB, Asics */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 bg-slate-100/90 p-3 rounded-2xl border border-slate-200">
                
                {/* 1. Nike (Swoosh) */}
                <div 
                  className="group flex flex-col items-center justify-center py-2 px-1 rounded-xl hover:bg-white hover:shadow-xs transition-all cursor-pointer"
                  title="Nike Official"
                >
                  <svg viewBox="0 0 24 24" className="w-8 h-8 text-slate-700 group-hover:text-black group-hover:scale-105 transition-all fill-current">
                    <path d="M21.707 5.293c-.27-.27-.72-.18-1.07.19-2.56 2.74-6.44 5.3-10.45 6.42-2.12.6-4.14.47-5.59-.38-2.12-1.25-2.73-3.79-1.39-5.77 1.34-1.98 4.14-2.82 7.03-2.11.39.1.77-.15.82-.55.05-.39-.2-.76-.6-.85-3.41-.83-6.72.18-8.35 2.59-1.67 2.47-.94 5.67 1.67 7.21 1.76 1.04 4.15 1.18 6.64.48 4.39-1.23 8.64-4.04 11.45-7.05.27-.29.14-.8-.16-.98z"/>
                  </svg>
                  <span className="text-[11px] font-black text-slate-700 group-hover:text-black mt-1">NIKE</span>
                </div>

                {/* 2. Adidas (3 Stripes) */}
                <div 
                  className="group flex flex-col items-center justify-center py-2 px-1 rounded-xl hover:bg-white hover:shadow-xs transition-all cursor-pointer"
                  title="Adidas Originals"
                >
                  <svg viewBox="0 0 24 24" className="w-8 h-8 text-slate-700 group-hover:text-black group-hover:scale-105 transition-all fill-current">
                    <path d="M3.5 18h2.5L9 11.5H6.5zm5.5 0h2.5l3-10H12zm5.5 0h2.5l3-13.5H17.5z"/>
                  </svg>
                  <span className="text-[11px] font-black text-slate-700 group-hover:text-black mt-1">ADIDAS</span>
                </div>

                {/* 3. Jordan (Jumpman) */}
                <div 
                  className="group flex flex-col items-center justify-center py-2 px-1 rounded-xl hover:bg-white hover:shadow-xs transition-all cursor-pointer"
                  title="Air Jordan"
                >
                  <svg viewBox="0 0 24 24" className="w-8 h-8 text-slate-700 group-hover:text-red-600 group-hover:scale-105 transition-all fill-current">
                    <path d="M12 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm7.8 7.2l-3.3-2.4c-.6-.4-1.4-.4-2 0l-3.2 2.2-2.1-3.6c-.3-.5-.9-.8-1.5-.7l-4.5.8c-.5.1-.9.6-.8 1.1.1.5.6.9 1.1.8l3.9-.7 1.8 3.1-3.4 3.7c-.4.4-.4 1 0 1.4l5.3 5.3c.4.4 1 .4 1.4 0l4.2-4.2 3.1 3.1c.4.4 1 .4 1.4 0 .4-.4.4-1 0-1.4l-3.3-3.3 2.1-4.8 1.9.9c.5.2 1.1 0 1.3-.5.3-.5 0-1.1-.5-1.3z"/>
                  </svg>
                  <span className="text-[11px] font-black text-slate-700 group-hover:text-red-600 mt-1">JORDAN</span>
                </div>

                {/* 4. New Balance */}
                <div 
                  className="group flex flex-col items-center justify-center py-2 px-1 rounded-xl hover:bg-white hover:shadow-xs transition-all cursor-pointer"
                  title="New Balance"
                >
                  <div className="w-8 h-8 flex items-center justify-center font-black tracking-tighter text-slate-700 group-hover:text-red-700 text-lg group-hover:scale-105 transition-all italic">
                    NB
                  </div>
                  <span className="text-[11px] font-black text-slate-700 group-hover:text-red-700 mt-1">NEW BALANCE</span>
                </div>

                {/* 5. MLB */}
                <div 
                  className="group flex flex-col items-center justify-center py-2 px-1 rounded-xl hover:bg-white hover:shadow-xs transition-all cursor-pointer"
                  title="MLB Korea"
                >
                  <div className="w-8 h-8 flex items-center justify-center font-black text-slate-700 group-hover:text-blue-900 text-base group-hover:scale-105 transition-all">
                    NY
                  </div>
                  <span className="text-[11px] font-black text-slate-700 group-hover:text-blue-900 mt-1">MLB</span>
                </div>

                {/* 6. Asics */}
                <div 
                  className="group flex flex-col items-center justify-center py-2 px-1 rounded-xl hover:bg-white hover:shadow-xs transition-all cursor-pointer"
                  title="Asics Running"
                >
                  <div className="w-8 h-8 flex items-center justify-center font-black text-slate-700 group-hover:text-blue-600 text-sm tracking-tight group-hover:scale-105 transition-all">
                    asics
                  </div>
                  <span className="text-[11px] font-black text-slate-700 group-hover:text-blue-600 mt-1">ASICS</span>
                </div>

              </div>
            </div>

            {/* ===================================================================== */}
            {/* KHU VỰC 2: SHOWCASE CÁC PHỐI MÀU / DÒNG GIÀY BÁN CHẠY NHẤT */}
            {/* ===================================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
                  <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-950">
                    Phối Màu & Dòng Giày Bán Chạy Nhất Tại NaSneaker
                  </span>
                </div>
                {onExploreShop && (
                  <button
                    type="button"
                    onClick={onExploreShop}
                    className="text-xs text-blue-700 hover:text-blue-900 font-bold hover:underline cursor-pointer"
                  >
                    Xem tất cả →
                  </button>
                )}
              </div>

              {/* Grid 4 thẻ card nhỏ (thumbnail) responsive: grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {FEATURED_SNEAKERS.map((shoe) => (
                  <div
                    key={shoe.id}
                    onClick={() => {
                      if (onSelectProduct) {
                        onSelectProduct(shoe);
                      } else if (onExploreShop) {
                        onExploreShop();
                      }
                    }}
                    className="group bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-2xl p-2.5 shadow-2xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between"
                  >
                    {/* Hình ảnh giày thumbnail */}
                    <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-50 mb-2 border border-slate-100">
                      <img
                        src={shoe.image}
                        alt={shoe.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase border ${shoe.tagColor}`}>
                        {shoe.tag}
                      </span>
                    </div>

                    {/* Thông tin giày */}
                    <div>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-950 group-hover:text-blue-700 transition-colors line-clamp-1">
                        {shoe.name}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium line-clamp-1 mb-1.5">
                        {shoe.colorway}
                      </p>
                      <div className="flex items-baseline justify-between">
                        <span className="font-black text-xs sm:text-sm text-slate-950">
                          {shoe.price}
                        </span>
                        <span className="text-[11px] text-slate-500 line-through font-semibold">
                          {shoe.originalPrice}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ===================================================================== */}
            {/* 3. KHỐI CAM KẾT & CÔNG NGHỆ ĐỘC QUYỀN */}
            {/* ===================================================================== */}
            <div className="grid sm:grid-cols-2 gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200 shadow-2xs">
              
              {/* Điểm mạnh 1: Cam kết chất lượng & Đồng kiểm */}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-blue-700" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm text-slate-950">
                    Cam Kết 100% Authentic & Đồng Kiểm
                  </h4>
                  <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed font-medium">
                    Đền 200% nếu hàng kém chất lượng. Được <strong className="font-black text-slate-950">mở hộp kiểm tra và xỏ thử chân tại chỗ</strong> trước khi trả tiền COD.
                  </p>
                </div>
              </div>

              {/* Điểm mạnh 2: Công nghệ AI Đo Chân độc quyền */}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-amber-700" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm text-slate-950">
                    Công Nghệ AI Đo Size Độc Quyền
                  </h4>
                  <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed font-medium">
                    AI Computer Vision phân tích thẻ chuẩn xác định chiều dài x bề ngang bàn chân, tư vấn size chuẩn 100% kèm <strong className="font-black text-slate-950">bảo hiểm đổi size miễn phí</strong>.
                  </p>
                </div>
              </div>

            </div>

            {/* ===================================================================== */}
            {/* 4. FOOTER & HÀNH ĐỘNG (CALL-TO-ACTION) */}
            {/* ===================================================================== */}
            <div className="pt-3 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 active:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-colors cursor-pointer text-center"
              >
                Đóng
              </button>

              {onOpenScanner && (
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold text-xs sm:text-sm transition-all shadow-sm hover:shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Footprints className="w-4 h-4" />
                  <span>Đo Size Chân AI Ngay</span>
                </button>
              )}

              {onExploreShop && (
                <button
                  type="button"
                  onClick={onExploreShop}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs sm:text-sm transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Khám Phá Bộ Sưu Tập</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

          </div>
        )}

        {/* 2. VIDEO REVIEW */}
        {type === 'video' && (
          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#2B4D72] font-extrabold uppercase tracking-wider">
              <Play className="w-4 h-4 text-red-600 fill-red-600" />
              <span>VIDEO REVIEW & UNBOXING THỰC TẾ</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
              Kênh Video Trải Nghiệm & Đánh Giá Giày NA SNEAKER
            </h2>

            <p className="text-xs text-slate-500">
              Xem chi tiết chất liệu da, form dáng và cách phối đồ với các mẫu sneaker hot nhất hiện nay.
            </p>

            <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 shadow-md">
              <iframe
                className="w-full h-full"
                src="https://www.youtube.com/embed/dQw4w9WgXcQ"
                title="Video Review Sneaker"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-[#2B4D72] hover:bg-[#1E3A5F] text-white font-bold text-xs uppercase cursor-pointer transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* 3. CHÍNH SÁCH BẢO HÀNH & ĐỔI TRẢ */}
        {type === 'support' && (
          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#2B4D72] font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>CHÍNH SÁCH BẢO HÀNH & HỖ TRỢ KHÁCH HÀNG</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
              Cam Kết Dịch Vụ Hàng Đầu Tại NA SNEAKER
            </h2>

            <div className="space-y-3 pt-2 text-xs text-slate-700">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Cam Kết 100% Authentic</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Tất cả sản phẩm tại NA SNEAKER đều là hàng Authentic, đền tiền gấp đôi nếu phát hiện hàng giả, hàng nhái.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <RefreshCw className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Đổi Size Miễn Phí Trong 7 Ngày</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Nếu giày đi không vừa size, bạn hoàn toàn có thể đổi sang size khác hoàn toàn miễn phí hoặc đổi mẫu tương đương.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <Truck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Giao Hàng & Đồng Kiểm Toàn Quốc</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Quý khách được quyền mở hộp kiểm tra giày trước khi thanh toán cho nhân viên bưu tá.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-600">Hotline hỗ trợ kỹ thuật & đặt hàng:</span>
                <div className="text-base font-black text-[#2B4D72]">0368961237</div>
              </div>
              <a
                href="tel:0368961237"
                className="px-4 py-2 rounded-xl bg-[#2B4D72] text-white text-xs font-bold uppercase hover:bg-[#1E3A5F] transition-colors"
              >
                Gọi Ngay
              </a>
            </div>
          </div>
        )}

        {/* 4. LIÊN HỆ */}
        {type === 'contact' && (
          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#2B4D72] font-extrabold uppercase tracking-wider">
              <Phone className="w-4 h-4 text-[#2B4D72]" />
              <span>THÔNG TIN LIÊN HỆ & CỬA HÀNG</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              NA SNEAKER - Hệ Thống Sneaker Chính Hãng
            </h2>

            <div className="space-y-3 pt-2 text-xs text-slate-700">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900">Địa chỉ cửa hàng:</strong>
                    <p className="text-slate-600 mt-0.5">Tổ dân phố Hữu Nghi, Phường Vân Hà, Tỉnh Bắc Ninh</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <strong className="text-slate-900">Hotline tư vấn:</strong>{' '}
                    <a href="tel:0368961237" className="text-[#2B4D72] font-bold hover:underline">0368961237</a>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <strong className="text-slate-900">Thời gian mở cửa:</strong>{' '}
                    <span>Thứ 2 - Chủ Nhật: 8h30 - 22h00</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                  <div>
                    <strong className="text-slate-900">Email:</strong>{' '}
                    <a href="mailto:hotro@nasneaker.naot.me" className="text-[#2B4D72] hover:underline">hotro@nasneaker.naot.me</a>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-800 font-bold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Cửa hàng luôn sẵn sàng đón tiếp quý khách đến thử giày và đo chân AI trực tiếp!</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
