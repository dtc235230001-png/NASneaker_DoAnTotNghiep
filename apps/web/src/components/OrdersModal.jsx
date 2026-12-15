import React, { useState, useEffect } from 'react';
import { 
  X, PackageCheck, QrCode, Copy, Check, Clock, MapPin, 
  Phone, User, ChevronDown, ChevronUp, ShoppingBag, AlertTriangle, 
  CheckCircle2, XCircle
} from 'lucide-react';
import { formatPrice } from '../data/mockData';
import { BANK_DETAILS } from './CheckoutModal';

export default function OrdersModal({ 
  isOpen, 
  onClose, 
  orders = [], 
  onUpdateOrderStatus, 
  onShopNow 
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const [expandedQrOrderId, setExpandedQrOrderId] = useState(null);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [copiedContent, setCopiedContent] = useState(false);
  const [copiedOrderCode, setCopiedOrderCode] = useState(false);

  // Confirmation dialog state for cancellation
  const [orderToCancel, setOrderToCancel] = useState(null);

  if (!isOpen) return null;

  // Defensive array parsing: ensure orders is always an array and filter out nulls/corrupted elements
  const safeOrders = Array.isArray(orders) 
    ? orders.filter(o => o && typeof o === 'object') 
    : [];

  const toggleQr = (orderId) => {
    setExpandedQrOrderId(prev => prev === orderId ? null : orderId);
  };

  const copyText = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === 'order_code') {
      setCopiedOrderCode(true);
      setTimeout(() => setCopiedOrderCode(false), 2000);
    } else if (type === 'account') {
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } else if (type === 'amount') {
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2000);
    } else {
      setCopiedContent(true);
      setTimeout(() => setCopiedContent(false), 2000);
    }
  };

  const formatDate = (isoString) => {
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return 'Vừa đặt gần đây';
      return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return 'Vừa đặt gần đây';
    }
  };

  const handleConfirmOrder = (orderCode) => {
    if (onUpdateOrderStatus) {
      onUpdateOrderStatus(orderCode, 'Đã xác nhận');
    }
  };

  const handleExecuteCancel = () => {
    if (orderToCancel && onUpdateOrderStatus) {
      onUpdateOrderStatus(orderToCancel, 'Đã hủy');
    }
    setOrderToCancel(null);
  };

  // Status badge renderer
  const renderStatusBadge = (status) => {
    const norm = status || 'Chờ xác nhận';
    if (norm === 'Đã xác nhận') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-sm">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Đã xác nhận</span>
        </span>
      );
    }
    if (norm === 'Đã hủy') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-600 border border-red-200">
          <XCircle className="w-3.5 h-3.5 text-red-500" />
          <span>Đã hủy</span>
        </span>
      );
    }
    // Default: Chờ xác nhận
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-300">
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
        <span>Chờ xác nhận</span>
      </span>
    );
  };

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-fadeIn cursor-pointer"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-3xl shadow-2xl my-auto flex flex-col cursor-default text-slate-900"
      >
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-100 border border-orange-200 flex items-center justify-center text-orange-600">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">Danh Sách Đơn Hàng Của Bạn</h2>
              <p className="text-xs text-slate-500">Theo dõi tiến độ, kiểm tra và quản lý các đơn hàng đã đặt</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 flex items-center justify-center transition-all shadow-sm active:scale-95 cursor-pointer"
            title="Đóng cửa sổ đơn hàng (ESC)"
          >
            <X className="w-5 h-5 text-slate-700" />
          </button>
        </div>

        {/* Orders list body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1 bg-[#F8FAFC]">
          {safeOrders.length === 0 ? (
            <div className="text-center py-16 space-y-3 bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="font-extrabold text-slate-800 text-base">Bạn chưa có đơn hàng nào</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Sau khi đặt hàng thành công, đơn hàng của bạn sẽ tự động lưu trữ tại đây để bạn tiện theo dõi tình trạng đơn hoặc hủy đơn khi cần.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onShopNow) onShopNow();
                }}
                className="mt-3 px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 active:scale-95 cursor-pointer"
              >
                Khám phá giày sneaker ngay
              </button>
            </div>
          ) : (
            safeOrders.map((ord, idx) => {
              const currentStatus = ord.status || 'Chờ xác nhận';
              const isCancelled = currentStatus === 'Đã hủy';
              const isConfirmed = currentStatus === 'Đã xác nhận';
              const orderKey = ord.order_code || ord.order_id || `order-${idx}`;
              const isQrOpen = expandedQrOrderId === orderKey;
              
              const safeItems = Array.isArray(ord.items) 
                ? ord.items.filter(Boolean) 
                : [];

              const totalQty = safeItems.reduce((s, i) => s + (Number(i?.quantity) || 1), 0);
              const qrUrl = ord.payment_qr_url || 
                `https://img.vietqr.io/image/MB-0001953401157-compact2.png?amount=${ord.total_amount || 0}&addInfo=${encodeURIComponent(ord.order_code || 'ORDER')}&accountName=NGUYEN%20THI%20NGOC%20ANH`;

              return (
                <div
                  key={orderKey}
                  className={`rounded-2xl border transition-all overflow-hidden bg-white shadow-sm hover:shadow-md ${
                    isCancelled 
                      ? 'border-slate-200 opacity-75' 
                      : isConfirmed
                      ? 'border-emerald-300'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Order Top Bar */}
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-orange-600 text-base">
                        #{ord.order_code || 'NS-ORDER'}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatDate(ord.created_at)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {renderStatusBadge(currentStatus)}
                    </div>
                  </div>

                  {/* Customer Info and Address */}
                  <div className="p-4 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 bg-white">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Người nhận: <strong className="text-slate-900">{ord.customer_name || 'Khách hàng'}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>SĐT: <strong className="text-emerald-700 font-bold">{ord.phone || 'Chưa cung cấp'}</strong></span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">
                          Địa chỉ: <strong className="text-slate-900">{ord.address || ord.address_detail || 'Giao hàng tận nơi'}</strong>
                        </span>
                      </div>
                      {ord.foot_size_measured && (
                        <div className="text-[11px] text-emerald-700 font-semibold">
                          ✦ Kèm số đo AI bàn chân: EU {ord.foot_size_measured}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="p-4 space-y-2 bg-slate-50/50">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Sản phẩm đã chọn ({totalQty || 1} đôi):
                    </div>

                    {safeItems.length === 0 ? (
                      <div className="text-xs text-slate-500 italic p-2">Thông tin sản phẩm đã được lưu trữ</div>
                    ) : (
                      safeItems.map((it, itemIdx) => (
                        <div
                          key={itemIdx}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {it.image && (
                              <img
                                src={it.image}
                                alt={it.product_name || 'Sneaker'}
                                className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-slate-900 truncate">
                                {it.product_name || 'Giày Sneaker'}
                              </h4>
                              <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold border border-slate-200">
                                  Size: {it.size || 40}
                                </span>
                                <span>x{it.quantity || 1}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-extrabold text-red-600">
                              {formatPrice((Number(it.price) || 0) * (Number(it.quantity) || 1))}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Order Footer & Action Controls */}
                  <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Phương thức:</span>
                        <span className="font-bold text-slate-800 uppercase text-[11px]">
                          {ord.payment_method === 'qr_transfer' ? 'Chuyển khoản VietQR' : 'COD khi nhận'}
                        </span>
                      </div>

                      {ord.payment_method === 'qr_transfer' && !isCancelled && (
                        <button
                          type="button"
                          onClick={() => toggleQr(orderKey)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>{isQrOpen ? 'Ẩn mã QR' : 'Mã VietQR'}</span>
                          {isQrOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    {/* Right side: Actions & Total */}
                    <div className="flex items-center gap-3 ml-auto">
                      
                      {!isCancelled && (
                        <div className="flex items-center gap-2">
                          
                          {/* 1. Nút Xác Nhận Đơn Hàng (nếu chưa xác nhận) */}
                          {!isConfirmed && (
                            <button
                              type="button"
                              onClick={() => handleConfirmOrder(ord.order_code)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer active:scale-95"
                              title="Xác nhận duyệt đơn hàng này"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Xác nhận đơn</span>
                            </button>
                          )}

                          {/* 2. Nút Hủy Đơn Hàng */}
                          <button
                            type="button"
                            onClick={() => setOrderToCancel(ord.order_code)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 hover:border-red-300 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                            title="Hủy đơn hàng này"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Hủy đơn</span>
                          </button>

                        </div>
                      )}

                      {/* Total Amount */}
                      <div className="text-right pl-3 border-l border-slate-200">
                        <span className="text-[10px] text-slate-500 block">Tổng tiền:</span>
                        <span className={`text-base font-black ${isCancelled ? 'text-slate-400 line-through' : 'text-red-600'}`}>
                          {formatPrice(ord.total_amount)}
                        </span>
                      </div>

                    </div>
                  </div>

                  {/* Expandable VietQR Drawer */}
                  {isQrOpen && !isCancelled && (
                    <div className="p-5 bg-slate-50 border-t-2 border-emerald-500/40 space-y-4 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-wider">
                          <QrCode className="w-4 h-4 text-emerald-600" />
                          <span>Mã Thanh Toán VietQR Tức Thì (MB Bank)</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-medium">STK: 0001953401157</span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                        <div className="p-2 bg-white rounded-2xl border border-emerald-300 shadow-md">
                          <img
                            src={qrUrl}
                            alt="VietQR"
                            className="w-44 h-44 object-contain rounded-lg"
                          />
                        </div>

                        <div className="space-y-2 text-xs flex-1 max-w-sm w-full">
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                            <span className="text-[10px] text-slate-500 block">Ngân hàng & Chủ TK:</span>
                            <span className="font-bold text-slate-900 text-xs block">{BANK_DETAILS.bank_name}</span>
                            <span className="text-slate-600 text-[11px] uppercase font-semibold">{BANK_DETAILS.account_holder}</span>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-slate-500 block">Số tài khoản:</span>
                              <span className="font-mono font-bold text-emerald-700 text-sm">{BANK_DETAILS.account_number}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyText(BANK_DETAILS.account_number, 'account')}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 border border-slate-200"
                            >
                              {copiedAccount ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedAccount ? 'Đã chép' : 'Sao chép STK'}</span>
                            </button>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-slate-500 block">Số tiền:</span>
                              <span className="font-mono font-bold text-red-600 text-sm">{formatPrice(ord.total_amount)}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyText((ord.total_amount || '').toString(), 'amount')}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 border border-slate-200"
                            >
                              {copiedAmount ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedAmount ? 'Đã chép' : 'Sao chép'}</span>
                            </button>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-slate-500 block">Nội dung chuyển khoản:</span>
                              <span className="font-mono font-bold text-amber-700 text-sm">{ord.order_code}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyText(ord.order_code, 'content')}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 border border-slate-200"
                            >
                              {copiedContent ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedContent ? 'Đã chép' : 'Sao chép'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              );
            })
          )}
        </div>

      </div>

      {/* CONFIRMATION POPUP FOR CANCEL ORDER */}
      {orderToCancel && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">Xác nhận hủy đơn hàng</h3>
              <p className="text-xs text-slate-600 mt-1.5">
                Bạn có chắc chắn muốn hủy đơn hàng <strong className="text-orange-600 font-mono">#{orderToCancel}</strong> này không?
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Sau khi hủy, trạng thái sẽ chuyển thành "Đã hủy" và không thể hoàn tác.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setOrderToCancel(null)}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Giữ lại đơn
              </button>
              <button
                type="button"
                onClick={handleExecuteCancel}
                className="py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-600/25 transition-colors cursor-pointer"
              >
                Đồng ý hủy
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
