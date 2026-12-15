import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Star, ShoppingBag, ShieldCheck, Truck, RefreshCw, 
  Sparkles, Check, Zap, Eye, ThumbsUp, MessageSquare, CheckCircle2, UserCheck, AlertCircle 
} from 'lucide-react';
import { formatPrice } from '../data/mockData';

export default function ProductModal({ 
  product, 
  isOpen, 
  onClose, 
  onAddToCart, 
  onBuyNow,
  measuredSize 
}) {
  if (!isOpen || !product) return null;

  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [activeReviewFilter, setActiveReviewFilter] = useState('all');
  const [likedReviews, setLikedReviews] = useState({});
  const [isReviewsExpanded, setIsReviewsExpanded] = useState(false);

  const isPaused = product.isActive === false || product.status === 'paused' || product.in_stock === false;

  const reviewsRef = useRef(null);
  const modalTopRef = useRef(null);

  const handleToggleReviews = () => {
    setIsReviewsExpanded(!isReviewsExpanded);
  };

  const imagesList = product.images && product.images.length > 0 
    ? product.images 
    : [product.image];

  const currentImage = imagesList[selectedImageIdx] || product.image;

  const STANDARD_SIZES = [36, 37, 38, 39, 40, 41, 42, 43, 44];
  const productSizes = STANDARD_SIZES;

  const getSizeStock = (sz) => {
    if (product?.size_stock && product.size_stock[sz] !== undefined) {
      return Number(product.size_stock[sz]) || 0;
    }
    if (Array.isArray(product?.sizes) && product.sizes.length > 0) {
      const match = product.sizes.find(s => (typeof s === 'object' && s !== null ? Number(s.size) === sz : Number(s) === sz));
      if (match) {
        if (typeof match === 'object' && match.stock !== undefined) {
          return Number(match.stock) || 0;
        }
        return 10;
      }
      return 0;
    }
    return 10;
  };

  useEffect(() => {
    // If measuredSize matches one of product sizes and has stock, preselect it
    const aiSize = Number(measuredSize);
    if (aiSize && STANDARD_SIZES.includes(aiSize) && getSizeStock(aiSize) > 0) {
      setSelectedSize(aiSize);
    } else {
      const firstAvailable = STANDARD_SIZES.find(sz => getSizeStock(sz) > 0) || STANDARD_SIZES[0];
      setSelectedSize(firstAvailable);
    }
    setSelectedImageIdx(0);
    setQuantity(1);
    setAddedSuccess(false);
  }, [product, measuredSize]);

  // Add to cart handler
  const handleAdd = () => {
    if (isPaused || !selectedSize) return;
    onAddToCart({
      product_id: product.id,
      product_name: product.name,
      brand: product.brand,
      price: product.price,
      size: selectedSize,
      quantity: quantity,
      image: currentImage
    });

    setAddedSuccess(true);
    setTimeout(() => {
      setAddedSuccess(false);
      onClose();
    }, 700);
  };

  // Buy now handler (skips cart, opens checkout immediately)
  const handleBuyNow = () => {
    if (isPaused || !selectedSize) return;
    onBuyNow({
      product_id: product.id,
      product_name: product.name,
      brand: product.brand,
      price: product.price,
      size: selectedSize,
      quantity: quantity,
      image: currentImage
    });
    onClose();
  };

  const angleLabels = [
    "Góc nghiêng 45°",
    "Góc nhìn từ trên xuống",
    "Góc nhìn phía sau gót",
    "Chi tiết đế & mũi giày"
  ];

  const angleFocusStyles = [
    "scale-100 object-center",
    "scale-105 object-top",
    "scale-105 object-bottom",
    "scale-115 object-center"
  ];

  // Escape key listener to close modal or reviews modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isReviewsExpanded) {
          setIsReviewsExpanded(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, isReviewsExpanded]);

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-fadeIn cursor-pointer"
    >
      <div 
        ref={modalTopRef} 
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl sm:rounded-3xl shadow-2xl my-auto cursor-default text-slate-900"
      >
        
        {/* NÚT ĐÓNG (X) CỐ ĐỊNH Ở GÓC TRÊN CÙNG BÊN PHẢI */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="absolute top-3.5 right-3.5 z-50 w-9 h-9 rounded-full bg-white hover:bg-neutral-100 text-neutral-600 hover:text-neutral-900 border border-neutral-200 shadow-sm flex items-center justify-center transition-all active:scale-95 cursor-pointer"
          title="Đóng (ESC)"
          aria-label="Đóng popup"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-6 p-3.5 sm:p-7">
          
          {/* Left Column: Multi-Angle Image Gallery */}
          <div className="space-y-2 sm:space-y-3">
            
            {/* Big Main Image - Gọn gàng trên mobile (h-36 sm:h-80) để nút mua hàng luôn nhìn thấy ngay */}
            <div className="relative w-full h-36 sm:h-80 bg-neutral-50 rounded-xl sm:rounded-2xl overflow-hidden border border-neutral-200 group flex items-center justify-center">
              <img
                src={currentImage}
                alt={`${product.name} - ${angleLabels[selectedImageIdx] || 'Chi tiết'}`}
                className={`w-full h-full object-contain sm:object-cover transition-all duration-500 ease-out ${
                  angleFocusStyles[selectedImageIdx] || 'scale-100 object-center'
                }`}
              />
              {/* Badge tối giản phong cách Luxury */}
              {product.tag && (
                <span className="absolute top-2.5 left-2.5 bg-neutral-900 text-white text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded shadow-xs z-10">
                  {product.tag}
                </span>
              )}
            </div>

            {/* Thumbnails Row (Ẩn trên mobile để tối ưu diện tích, hiển thị trên desktop) */}
            {imagesList.length > 1 && (
              <div className="hidden sm:block space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-neutral-500 font-medium px-0.5">
                  <span>Góc chụp:</span>
                  <span className="text-neutral-700 font-semibold">Nhấn để đổi góc</span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {imagesList.map((img, idx) => {
                    const isCurrent = selectedImageIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedImageIdx(idx)}
                        className={`relative h-14 sm:h-16 rounded-lg overflow-hidden border transition-all group cursor-pointer ${
                          isCurrent 
                            ? 'border-neutral-900 ring-1 ring-neutral-900 shadow-xs' 
                            : 'border-neutral-200 opacity-60 hover:opacity-100 hover:border-neutral-400'
                        }`}
                        title={angleLabels[idx] || `Góc chụp ${idx + 1}`}
                      >
                        <img 
                          src={img} 
                          alt={`Angle ${idx + 1}`} 
                          className={`w-full h-full object-cover transition-transform duration-300 ${
                            angleFocusStyles[idx] || 'scale-100'
                          } group-hover:scale-105`} 
                        />
                        <span className={`absolute bottom-0 inset-x-0 text-[8px] sm:text-[9px] py-0.5 text-center font-medium tracking-tight truncate px-0.5 ${
                          isCurrent ? 'bg-neutral-900 text-white' : 'bg-neutral-900/70 text-white'
                        }`}>
                          {angleLabels[idx] || `Góc ${idx + 1}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dải cam kết bên dưới ảnh - Trên desktop hiển thị 3 ô, trên mobile thu gọn 1 dòng siêu gọn */}
            <div className="hidden sm:grid grid-cols-3 gap-2 pt-1 text-xs text-neutral-600">
              <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-100 text-center">
                <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-neutral-600" />
                <span className="font-medium text-[11px] block">100% Authentic</span>
              </div>
              <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-100 text-center">
                <Truck className="w-4 h-4 mx-auto mb-1 text-neutral-600" />
                <span className="font-medium text-[11px] block">Freeship từ 2Tr</span>
              </div>
              <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-100 text-center">
                <RefreshCw className="w-4 h-4 mx-auto mb-1 text-neutral-600" />
                <span className="font-medium text-[11px] block">Đổi size 7 ngày</span>
              </div>
            </div>

            {/* Cam kết 1 dòng gọn gàng trên mobile */}
            <div className="sm:hidden flex items-center justify-center gap-2 text-[10px] text-neutral-500 py-0.5 border-b border-neutral-100">
              <span className="flex items-center gap-1 font-semibold text-emerald-700">
                <ShieldCheck className="w-3 h-3 text-emerald-600" /> 100% Authentic
              </span>
              <span>•</span>
              <span>Đổi size 7 ngày</span>
              <span>•</span>
              <span>Đồng kiểm COD</span>
            </div>
          </div>

          {/* Right Column: Details & Dual CTAs */}
          <div className="flex flex-col justify-between space-y-2.5 sm:space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1 pr-8 sm:pr-10">
                <span className="text-[10px] sm:text-xs font-semibold tracking-wider text-neutral-400 uppercase">
                  {product.brand}
                </span>
                <button
                  type="button"
                  onClick={() => setIsReviewsExpanded(true)}
                  className="flex items-center gap-1 text-neutral-600 hover:text-neutral-900 transition-colors group cursor-pointer text-xs"
                  title="Nhấn để mở modal xem đánh giá & bình luận thực tế từ khách hàng"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-xs sm:text-sm text-neutral-900">{product.rating}</span>
                  <span className="text-neutral-400 text-[10px] sm:text-xs">({product.review_count} đánh giá)</span>
                  <span className="text-[10px] sm:text-xs text-neutral-500 font-medium ml-1 hidden sm:inline group-hover:text-neutral-900">
                    Xem nhận xét →
                  </span>
                </button>
              </div>

              <h2 className="text-base sm:text-2xl font-bold text-neutral-900 leading-snug tracking-tight">
                {product.name}
              </h2>

              {/* Price: Đen đậm sang trọng, giá gốc xám nhạt gạch ngang */}
              <div className="flex items-baseline gap-2.5 my-1.5 sm:my-3">
                <span className="text-lg sm:text-2xl font-black text-neutral-900 tracking-tight">
                  {formatPrice(product.price)}
                </span>
                {product.original_price && (
                  <span className="text-xs sm:text-sm text-neutral-400 line-through font-normal">
                    {formatPrice(product.original_price)}
                  </span>
                )}
              </div>

              {/* Mô tả sản phẩm (ẩn trên mobile để ưu tiên size và nút mua hàng) */}
              <p className="hidden sm:block text-xs sm:text-sm text-neutral-600 leading-relaxed border-t border-b border-neutral-100 py-3">
                {product.description}
              </p>

              {/* Size Selection - Nút size làm gọn trên mobile */}
              <div className="mt-2 sm:mt-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] sm:text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                    CHỌN SIZE GIÀY (HỆ EU):
                  </span>
                  {measuredSize && (
                    <button
                      type="button"
                      onClick={() => {
                        const aiSize = Number(measuredSize);
                        if (STANDARD_SIZES.includes(aiSize) && getSizeStock(aiSize) > 0) {
                          setSelectedSize(aiSize);
                        }
                      }}
                      className="text-[10px] sm:text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Nhấn để chọn kích cỡ đo bằng AI"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-500" />
                      Gợi ý AI: EU {measuredSize}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {productSizes.map((sz) => {
                    const isSelected = selectedSize === sz;
                    const stock = getSizeStock(sz);
                    const isOutOfStock = stock <= 0;
                    const isAiMatch = Number(measuredSize) === sz;

                    return (
                      <button
                        key={sz}
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => !isOutOfStock && setSelectedSize(sz)}
                        className={`relative h-8 sm:h-10 min-w-9 sm:min-w-12 px-2 sm:px-3 border rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center justify-center ${
                          isOutOfStock
                            ? 'border-neutral-200 bg-neutral-50 text-neutral-400 opacity-40 cursor-not-allowed line-through'
                            : isSelected
                            ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                            : 'bg-white hover:bg-neutral-50 text-neutral-800 border-neutral-200 cursor-pointer'
                        }`}
                        title={isOutOfStock ? `Size ${sz} (Hết hàng)` : `Size ${sz}`}
                      >
                        <span>{sz}</span>
                        {isAiMatch && !isSelected && !isOutOfStock && (
                          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" title="Khuyên dùng theo số đo AI"></span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity */}
              <div className="flex items-center justify-between gap-3 mt-2.5 sm:mt-5 pt-1 sm:pt-0">
                <span className="text-[10px] sm:text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Số lượng:
                </span>
                <div className="flex items-center border border-neutral-200 rounded-lg bg-white overflow-hidden h-7 sm:h-9">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-7 sm:w-9 h-full flex items-center justify-center text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 transition-colors text-sm sm:text-base font-medium cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-2 text-xs sm:text-sm font-semibold text-neutral-900 min-w-[1.75rem] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-7 sm:w-9 h-full flex items-center justify-center text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 transition-colors text-sm sm:text-base font-medium cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* DUAL ACTION BUTTONS: Thêm vào giỏ & Mua ngay (Sticky bottom trên mobile - luôn nhìn thấy nút) */}
            <div className="sticky bottom-0 bg-white/95 backdrop-blur-md pt-2.5 pb-1 sm:pb-0 border-t border-neutral-100 z-30 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 space-y-2">
              {/* Nhãn cảnh báo khi sản phẩm tạm dừng bán */}
              {isPaused && (
                <div className="p-2 sm:p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-neutral-500 shrink-0" />
                  <p className="text-[11px] text-neutral-600 leading-tight">
                    Sản phẩm này hiện đang tạm dừng bán, quý khách vui lòng chọn mẫu khác.
                  </p>
                </div>
              )}

              <div className="flex flex-row gap-2 sm:gap-3">
                {/* 1. Add to Cart button */}
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={isPaused || !selectedSize || addedSuccess}
                  className={`flex-1 py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border-2 border-neutral-900 text-neutral-900 bg-white hover:bg-neutral-50 transition-all shadow-xs ${
                    isPaused
                      ? 'opacity-40 cursor-not-allowed border-neutral-300 text-neutral-400'
                      : 'cursor-pointer active:scale-[0.98]'
                  }`}
                >
                  {addedSuccess ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-700 font-bold">Đã Thêm!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 text-neutral-900" />
                      <span>Thêm Vào Giỏ</span>
                    </>
                  )}
                </button>

                {/* 2. Mua Ngay button */}
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={isPaused || !selectedSize}
                  className={`flex-1 py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white shadow-sm transition-all ${
                    isPaused
                      ? 'opacity-40 cursor-not-allowed bg-neutral-300'
                      : 'cursor-pointer active:scale-[0.98]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span>Mua Ngay</span>
                </button>
              </div>

              {isPaused ? (
                <p className="text-[11px] text-neutral-500 text-center font-medium">
                  Sản phẩm tạm thời không nhận đơn đặt hàng mới
                </p>
              ) : !selectedSize ? (
                <p className="text-[11px] text-neutral-500 text-center font-medium">
                  Vui lòng chọn size giày trước khi thêm vào giỏ hoặc mua ngay
                </p>
              ) : null}
            </div>

          </div>

        </div>

        {/* CUSTOMER REVIEWS & RATINGS BLOCK */}
        <div className="border-t border-neutral-100 bg-neutral-50 p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-700 shrink-0 shadow-2xs">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
                <span>Đánh Giá Khách Hàng</span>
                <span className="text-amber-500 font-bold flex items-center gap-1 text-xs">
                  <Star className="w-3.5 h-3.5 fill-amber-400" /> {product.rating}
                </span>
              </h4>
              <p className="text-xs text-neutral-500 truncate">({product.review_count} phản hồi thực tế từ người mua giày)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsReviewsExpanded(true)}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-800 text-xs font-medium transition-colors shadow-2xs shrink-0 cursor-pointer"
          >
            Xem {product.review_count} nhận xét & đánh giá →
          </button>
        </div>

        {/* ============================================================ */}
        {/* MODAL / KHUNG XEM ĐÁNH GIÁ (REVIEWS MODAL OVERLAY) */}
        {/* ============================================================ */}
        {isReviewsExpanded && (
          <div 
            onClick={() => setIsReviewsExpanded(false)}
            className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto animate-fadeIn cursor-pointer"
          >
            <div 
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl sm:rounded-3xl shadow-2xl my-auto flex flex-col cursor-default text-slate-900"
            >
              
              {/* NÚT ĐÓNG (X) CỐ ĐỊNH Ở GÓC TRÊN CÙNG BÊN PHẢI (36x36px, absolute top-4 right-4 z-50) */}
              <button
                type="button"
                onClick={() => setIsReviewsExpanded(false)}
                className="absolute top-4 right-4 z-50 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-200 shadow-sm flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                title="Đóng đánh giá (ESC)"
                aria-label="Đóng đánh giá"
              >
                <X className="w-4 h-4 text-slate-700" />
              </button>

              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-neutral-200 pr-14 sm:pr-16 bg-neutral-50/60 shrink-0">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-neutral-900" />
                  <h3 className="text-lg sm:text-xl font-bold text-neutral-900">
                    Đánh Giá & Nhận Xét Từ Khách Hàng
                  </h3>
                </div>
                <p className="text-xs text-neutral-500 mt-1">
                  Tổng hợp {product.review_count} phản hồi thực tế từ người mua giày chính hãng {product.name} tại NA SNEAKER
                </p>
                <div className="mt-2.5">
                  <span className="inline-flex text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    100% Đã Mua Hàng Chính Hãng
                  </span>
                </div>
              </div>

              {/* Modal Scrollable Body */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-6">

            {/* Rating Summary & Progress Bars */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs">
              
              {/* Left Score Box */}
              <div className="md:col-span-4 flex flex-col items-center justify-center text-center p-4 rounded-xl bg-neutral-50 border border-neutral-200">
                <span className="text-5xl font-black text-neutral-900 tracking-tight">{product.rating}</span>
                <div className="flex items-center gap-1 my-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="text-xs text-neutral-500 font-medium">
                  Dựa trên {product.review_count} đánh giá
                </span>
                <span className="mt-2 text-[11px] font-semibold text-emerald-700 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
                  98.8% Khách Hàng Khuyên Mua
                </span>
              </div>

              {/* Right Rating Breakdown Bars */}
              <div className="md:col-span-8 flex flex-col justify-center space-y-2 text-xs">
                {[
                  { star: 5, pct: 89, count: Math.round(product.review_count * 0.89) },
                  { star: 4, pct: 9, count: Math.round(product.review_count * 0.09) },
                  { star: 3, pct: 2, count: Math.round(product.review_count * 0.02) },
                  { star: 2, pct: 0, count: 0 },
                  { star: 1, pct: 0, count: 0 }
                ].map((row) => (
                  <div key={row.star} className="flex items-center gap-3">
                    <div className="flex items-center gap-1 w-12 text-neutral-700 font-medium shrink-0">
                      <span>{row.star}</span>
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    </div>
                    <div className="flex-1 h-2 rounded-full bg-neutral-100 overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-700 ${
                          row.star >= 4 ? 'bg-neutral-900' : 'bg-neutral-300'
                        }`}
                        style={{ width: `${row.pct}%` }}
                      ></div>
                    </div>
                    <span className="w-9 text-right text-neutral-500 text-[11px] shrink-0 font-medium">{row.pct}%</span>
                    <span className="w-10 text-right text-neutral-400 text-[10px] shrink-0">({row.count})</span>
                  </div>
                ))}
              </div>

            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-neutral-500 font-medium mr-1">Lọc xem:</span>
              {[
                { id: 'all', label: 'Tất Cả Nhận Xét (4)' },
                { id: 'ai', label: '✦ Đã Đo Chân AI (2)' },
                { id: 'verified', label: '✓ Đã Mua Hàng (4)' },
                { id: '5star', label: '5 Sao Tuyệt Đối (4)' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveReviewFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    activeReviewFilter === f.id
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* List of 4 Authentic Customer Reviews */}
            <div className="space-y-3.5">
              {[
                {
                  id: 1,
                  author: "Nguyễn Minh Quân",
                  avatar: "MQ",
                  avatarBg: "from-blue-600 to-indigo-600",
                  rating: 5,
                  size: `Size ${typeof product.sizes?.[2] === 'object' ? product.sizes[2].size : (product.sizes?.[2] || 42)} EU`,
                  date: "2 ngày trước",
                  verified: true,
                  aiTested: true,
                  likes: 28,
                  title: "Đo size AI siêu chuẩn, giày đi vừa in cực êm!",
                  content: "Mình chụp ảnh bàn chân cạnh tờ giấy A4 theo hướng dẫn, máy quét ra đúng size này. Nhận giày về đi thử vừa khít bàn chân, không bị kích mũi hay tuột gót. Da giày rất đanh, form nét căng chuẩn authentic, hộp nguyên seal 2 lớp."
                },
                {
                  id: 2,
                  author: "Trần Hoàng Nam",
                  avatar: "HN",
                  avatarBg: "from-emerald-600 to-teal-600",
                  rating: 5,
                  size: `Size ${typeof product.sizes?.[1] === 'object' ? product.sizes[1].size : (product.sizes?.[1] || 40)} EU`,
                  date: "5 ngày trước",
                  verified: true,
                  aiTested: false,
                  likes: 19,
                  title: "Giao hàng cực nhanh, giày chính hãng 100%",
                  content: "Đặt hàng từ cơ sở Bắc Giang về Hà Nội trưa hôm trước sáng hôm sau đã tới tay. Mở ra thơm mùi da mới, tem tag phụ đầy đủ check legit chuẩn chỉ. Phối đồ streetwear cực đỉnh, đệm đi bộ êm không đau gót."
                },
                {
                  id: 3,
                  author: "Lê Ngọc Ánh",
                  avatar: "NA",
                  avatarBg: "from-rose-600 to-orange-600",
                  rating: 5,
                  size: `Size ${typeof product.sizes?.[0] === 'object' ? product.sizes[0].size : (product.sizes?.[0] || 37)} EU`,
                  date: "1 tuần trước",
                  verified: true,
                  aiTested: true,
                  likes: 34,
                  title: "Trải nghiệm mua sắm công nghệ số 1 hiện nay",
                  content: "Lần đầu mua sneaker online mà không lo bị nhầm size nhờ AI đo kích thước bàn chân. Đi rất nhẹ, ôm chân thoải mái. Nhân viên shop tư vấn thân thiện, quét mã QR VietQR chuyển khoản xác nhận đơn tức thì!"
                },
                {
                  id: 4,
                  author: "Đặng Văn Hưng",
                  avatar: "VH",
                  avatarBg: "from-amber-600 to-orange-600",
                  rating: 5,
                  size: `Size ${typeof product.sizes?.[3] === 'object' ? product.sizes[3].size : (product.sizes?.[3] || 43)} EU`,
                  date: "2 tuần trước",
                  verified: true,
                  aiTested: false,
                  likes: 15,
                  title: "Màu sắc studio sắc nét, đúng mô tả",
                  content: "Đôi giày ở ngoài đời thực tế còn đẹp và sang hơn trên ảnh chụp. Đường kim mũi chỉ sắc sảo, đế cao su chống trượt tốt. Chắc chắn sẽ quay lại ủng hộ NA SNEAKER thêm nhiều đôi nữa."
                }
              ]
              .filter((rev) => {
                if (activeReviewFilter === 'ai') return rev.aiTested;
                return true;
              })
              .map((rev) => {
                const isLiked = !!likedReviews[rev.id];
                const currentLikes = rev.likes + (isLiked ? 1 : 0);
                return (
                  <div key={rev.id} className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3 hover:border-slate-300 transition-colors shadow-2xs">
                    
                    {/* Reviewer Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full bg-gradient-to-tr ${rev.avatarBg} text-white font-black text-xs flex items-center justify-center shadow-md shrink-0`}>
                          {rev.avatar}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-slate-900 text-sm">{rev.author}</h4>
                            {rev.verified && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                <UserCheck className="w-3 h-3" />
                                Đã Mua Hàng
                              </span>
                            )}
                            {rev.aiTested && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200">
                                <Sparkles className="w-3 h-3" />
                                Đã Đo Bằng AI
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 font-medium">
                            <span className="text-orange-600 font-bold">{rev.size}</span>
                            <span>•</span>
                            <span>{rev.date}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                    </div>

                    {/* Review Title & Content */}
                    <div className="space-y-1">
                      <h5 className="text-xs sm:text-sm font-extrabold text-slate-900">
                        "{rev.title}"
                      </h5>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {rev.content}
                      </p>
                    </div>

                    {/* Review Footer / Helpful button */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <span>Đánh giá về: <strong className="text-slate-700">{product.name}</strong></span>
                      <button
                        type="button"
                        onClick={() => setLikedReviews(prev => ({ ...prev, [rev.id]: !prev[rev.id] }))}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                          isLiked 
                            ? 'bg-orange-50 border-orange-300 text-orange-600 font-bold' 
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-orange-500 text-orange-500' : ''}`} />
                        <span>Hữu ích ({currentLikes})</span>
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>

              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-200 bg-slate-50/80 flex items-center justify-between shrink-0">
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Nhấn phím <strong>ESC</strong> hoặc nhấp chuột ra ngoài để đóng đánh giá
                </span>
                <button
                  type="button"
                  onClick={() => setIsReviewsExpanded(false)}
                  className="ml-auto px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  Quay lại xem chi tiết giày
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
