import React, { useEffect, useState } from 'react';
import { CheckCircle2, QrCode, Copy, Check, ShoppingBag, PackageCheck, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatPrice } from '../data/mockData';

export default function OrderSuccessModal({ order, isOpen, onClose, onViewOrders }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [copiedContent, setCopiedContent] = useState(false);
  const [copiedOrderCode, setCopiedOrderCode] = useState(false);

  useEffect(() => {
    if (!isOpen || !order) return;
    // Fireworks celebration confetti effect
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });
    } catch (e) {
      // ignore
    }
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const copyToClipboard = (text, type) => {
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

  const bankInfo = order.bank_info || {
    bank_name: "MB Bank (Ngân hàng Quân Đội) - Chi nhánh Bắc Ninh",
    account_number: "0001953401157",
    account_holder: "NGUYEN THI NGOC ANH",
    transfer_content: order.order_code
  };

  const qrUrl = order.payment_qr_url || 
    `https://img.vietqr.io/image/MB-0001953401157-compact2.png?amount=${order.total_amount}&addInfo=${encodeURIComponent(order.order_code)}&accountName=NGUYEN%20THI%20NGOC%20ANH`;

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fadeIn cursor-pointer"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl my-auto p-6 sm:p-8 text-center space-y-5 cursor-default"
      >
        
        {/* Fixed Top-Right Close Button (X) */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
          title="Đóng thông báo (ESC)"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        {/* Success Icon */}
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20 animate-bounce">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        {/* Header Title & Message */}
        <div>
          <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-400 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            Đặt Hàng Thành Công
          </span>
          <h2 className="text-2xl font-black text-white mt-2">🎉 Đặt Hàng Thành Công!</h2>
          <p className="text-xs text-slate-400 mt-1.5 max-w-sm mx-auto leading-relaxed">
            {order.message || 'Cảm ơn bạn đã mua sắm tại NA SNEAKER! Chúng tôi sẽ sớm liên hệ để xác nhận đơn hàng.'}
          </p>
        </div>

        {/* Order Details Card */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
          
          {/* Mã đơn hàng kèm nút sao chép */}
          <div className="flex justify-between items-center py-1.5 border-b border-slate-800/80">
            <span className="text-slate-400">Mã đơn hàng:</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-extrabold text-orange-400 text-sm tracking-wider">{order.order_code}</span>
              <button
                type="button"
                onClick={() => copyToClipboard(order.order_code, 'order_code')}
                className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-semibold flex items-center gap-1 transition-colors border border-slate-700"
                title="Sao chép mã đơn hàng"
              >
                {copiedOrderCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedOrderCode ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
          </div>

          <div className="flex justify-between items-center py-1 border-b border-slate-800/80">
            <span className="text-slate-400">Tên người nhận:</span>
            <span className="font-bold text-slate-200">{order.customer_name}</span>
          </div>

          <div className="flex justify-between items-center py-1 border-b border-slate-800/80">
            <span className="text-slate-400">Số điện thoại:</span>
            <span className="font-bold text-slate-200">{order.phone}</span>
          </div>

          <div className="flex justify-between items-center py-1 border-b border-slate-800/80 text-left">
            <span className="text-slate-400 shrink-0 mr-2">Địa chỉ nhận hàng:</span>
            <span className="font-medium text-slate-300 text-right truncate max-w-[260px]">{order.address}</span>
          </div>

          <div className="flex justify-between items-center py-1 border-b border-slate-800/80">
            <span className="text-slate-400">Phương thức thanh toán:</span>
            <span className="font-semibold text-emerald-400">
              {order.payment_method === 'qr_transfer' ? 'Chuyển khoản VietQR' : 'Thanh toán COD khi nhận hàng'}
            </span>
          </div>

          <div className="flex justify-between items-center py-1.5">
            <span className="text-slate-300 font-bold">Tổng thanh toán:</span>
            <span className="font-black text-orange-400 text-base">{formatPrice(order.total_amount)}</span>
          </div>

        </div>

        {/* VietQR Transfer Section if qr_transfer */}
        {order.payment_method === 'qr_transfer' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/90 border-2 border-emerald-500/50 space-y-3.5 text-left animate-fadeIn">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                <QrCode className="w-4 h-4" />
                <span>Quét Mã VietQR MB Bank Hoàn Tất Đơn Hàng</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                Xác nhận tức thì
              </span>
            </div>

            {/* Dynamic QR image */}
            <div className="flex justify-center py-1">
              <img
                src={qrUrl}
                alt="VietQR Code"
                className="w-48 h-48 rounded-2xl border-2 border-emerald-500/50 bg-white p-2 shadow-xl"
              />
            </div>

            {/* Bank details with copy buttons */}
            <div className="space-y-2 text-xs text-slate-300">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Ngân hàng thụ hưởng:</span>
                <span className="font-bold text-white text-xs">{bankInfo.bank_name}</span>
              </div>

              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Chủ tài khoản:</span>
                <span className="font-bold text-white text-xs uppercase">{bankInfo.account_holder}</span>
              </div>

              {/* Account Number with Copy */}
              <div className="flex justify-between items-center p-2 rounded-xl bg-slate-900 border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 block">Số tài khoản:</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">{bankInfo.account_number}</span>
                </div>
                <button
                  onClick={() => copyToClipboard(bankInfo.account_number, 'account')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 text-[11px] font-semibold transition-colors"
                >
                  {copiedAccount ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedAccount ? 'Đã chép' : 'Sao chép STK'}</span>
                </button>
              </div>

              {/* Total Amount with Copy */}
              <div className="flex justify-between items-center p-2 rounded-xl bg-slate-900 border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 block">Số tiền chính xác:</span>
                  <span className="font-mono font-bold text-orange-400 text-sm">{formatPrice(order.total_amount)}</span>
                </div>
                <button
                  onClick={() => copyToClipboard(order.total_amount.toString(), 'amount')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 text-[11px] font-semibold transition-colors"
                >
                  {copiedAmount ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedAmount ? 'Đã chép' : 'Sao chép số tiền'}</span>
                </button>
              </div>

              {/* Transfer content note with Copy */}
              <div className="flex justify-between items-center p-2 rounded-xl bg-slate-900 border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 block">Nội dung chuyển khoản:</span>
                  <span className="font-mono font-bold text-amber-300 text-sm">{order.order_code}</span>
                </div>
                <button
                  onClick={() => copyToClipboard(order.order_code, 'content')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 text-[11px] font-semibold transition-colors"
                >
                  {copiedContent ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedContent ? 'Đã chép' : 'Sao chép nội dung'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Hai nút thao tác tiện ích: Nút chính "Xem lại đơn hàng", Nút phụ "Tiếp tục mua sắm" */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {onViewOrders && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewOrders();
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <PackageCheck className="w-4 h-4 text-white" />
              <span>Xem Lại Đơn Hàng</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 border border-slate-700 transition-all cursor-pointer active:scale-95"
          >
            <ShoppingBag className="w-4 h-4 text-slate-400" />
            <span>Tiếp Tục Mua Sắm</span>
          </button>
        </div>

      </div>
    </div>
  );
}
