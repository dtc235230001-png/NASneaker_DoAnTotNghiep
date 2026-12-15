import React, { useEffect } from 'react';
import { X, Trash2, ArrowRight, ShoppingBag, ShieldCheck } from 'lucide-react';
import { formatPrice } from '../data/mockData';

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onProceedCheckout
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

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 2000000 || items.length === 0 ? 0 : 35000;
  const grandTotal = subtotal + shippingFee;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity cursor-pointer"
        title="Bấm để đóng giỏ hàng"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-slate-900 border-l border-slate-800 flex flex-col shadow-2xl">
          
          {/* Header */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-orange-400" />
              <h2 className="text-lg font-extrabold text-white">Giỏ Hàng Của Bạn</h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-bold">
                {items.reduce((acc, i) => acc + i.quantity, 0)}
              </span>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
              title="Đóng giỏ hàng (ESC)"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 space-y-3">
                <div className="w-16 h-16 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-500">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <p className="font-semibold text-slate-300">Giỏ hàng đang trống</p>
                <p className="text-xs text-slate-500 max-w-xs">
                  Hãy khám phá bộ sưu tập sneaker hoặc đo size chân để chọn được đôi giày ưng ý nhất!
                </p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-all shadow-md"
                >
                  Mua sắm ngay
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={`${item.product_id}-${item.size}`}
                  className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-800 flex gap-3.5 items-center group"
                >
                  {/* Thumbnail */}
                  <img
                    src={item.image}
                    alt={item.product_name}
                    className="w-20 h-20 rounded-xl object-cover border border-slate-700/60 shrink-0"
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                      {item.brand}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-100 truncate">
                      {item.product_name}
                    </h4>

                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-700 font-semibold text-emerald-400">
                        Size: {item.size}
                      </span>
                      <span className="text-xs font-bold text-white">
                        {formatPrice(item.price)}
                      </span>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center justify-between mt-2.5">
                      <div className="flex items-center border border-slate-700 rounded-lg bg-slate-900/80">
                        <button
                          onClick={() => onUpdateQuantity(item.product_id, item.size, item.quantity - 1)}
                          className="px-2 py-0.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800"
                        >
                          -
                        </button>
                        <span className="px-2.5 py-0.5 text-xs font-bold text-white min-w-[1.5rem] text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onUpdateQuantity(item.product_id, item.size, item.quantity + 1)}
                          className="px-2 py-0.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => onRemoveItem(item.product_id, item.size)}
                        className="text-slate-500 hover:text-red-400 p-1 transition-colors"
                        title="Xóa sản phẩm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Summary */}
          {items.length > 0 && (
            <div className="p-5 border-t border-slate-800 bg-slate-900/90 space-y-3">
              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>Tạm tính:</span>
                  <span className="font-semibold text-white">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Phí giao hàng:</span>
                  <span className={shippingFee === 0 ? "text-emerald-400 font-bold" : "text-white"}>
                    {shippingFee === 0 ? "Miễn phí (Đơn > 2tr)" : formatPrice(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-sm sm:text-base font-extrabold text-white pt-2 border-t border-slate-800">
                  <span>Tổng thanh toán:</span>
                  <span className="text-orange-400 font-black">{formatPrice(grandTotal)}</span>
                </div>
              </div>

              <button
                onClick={onProceedCheckout}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 transition-all hover:-translate-y-0.5"
              >
                <span>Tiến Hành Đặt Hàng</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Bảo mật thông tin & Hỗ trợ kiểm tra hàng khi nhận</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
