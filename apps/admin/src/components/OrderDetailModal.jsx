import React from 'react';
import { 
  X, 
  User, 
  Phone, 
  MapPin, 
  FileText, 
  CreditCard, 
  Package, 
  QrCode,
  Truck,
  CheckCircle,
  Clock,
  Ban
} from 'lucide-react';

const STATUS_CONFIG = {
  pending_payment: {
    label: 'Chờ Thanh Toán QR',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: Clock
  },
  confirmed: {
    label: 'Đã Xác Nhận',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: CheckCircle
  },
  shipping: {
    label: 'Đang Giao Hàng',
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: Truck
  },
  completed: {
    label: 'Hoàn Thành',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: CheckCircle
  },
  cancelled: {
    label: 'Đã Hủy Đơn',
    color: 'bg-rose-100 text-rose-800 border-rose-200',
    icon: Ban
  }
};

export default function OrderDetailModal({ isOpen, onClose, order, onStatusChange }) {
  if (!isOpen || !order) return null;

  const currentStatus = STATUS_CONFIG[order.status] || STATUS_CONFIG.confirmed;
  const StatusIcon = currentStatus.icon;

  const formatPrice = (p) => Number(p || 0).toLocaleString('vi-VN') + ' ₫';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col my-auto overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-sm text-slate-900">
                  Đơn hàng #{order.order_code}
                </h3>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${currentStatus.color}`}>
                  <StatusIcon className="w-3 h-3" />
                  <span>{currentStatus.label}</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Ngày đặt: {order.createdAt ? new Date(order.createdAt).toLocaleString('vi-VN') : 'Mới tạo gần đây'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Status Change Control */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-900">Cập nhật trạng thái giao hàng</div>
              <div className="text-[11px] text-slate-500">Thay đổi trạng thái để thông báo tiến trình cho khách</div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={order.status}
                onChange={(e) => onStatusChange(order.order_code, e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium focus:outline-none focus:border-slate-400 bg-white"
              >
                <option value="pending_payment">Chờ Thanh Toán QR</option>
                <option value="confirmed">Đã Xác Nhận</option>
                <option value="shipping">Đang Giao Hàng</option>
                <option value="completed">Đã Hoàn Thành</option>
                <option value="cancelled">Đã Hủy Đơn</option>
              </select>
            </div>
          </div>

          {/* Customer Information Card */}
          <div className="border border-slate-200 rounded-lg p-4 space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500" />
              <span>Thông tin khách nhận hàng</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <span className="text-slate-400 block text-[11px]">Họ và tên:</span>
                <span className="font-medium text-slate-800">{order.customer_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Số điện thoại:</span>
                <a href={`tel:${order.phone}`} className="font-medium text-slate-900 hover:underline flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>{order.phone}</span>
                </a>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400 block text-[11px]">Địa chỉ giao hàng:</span>
                <span className="font-medium text-slate-700 flex items-start gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{order.address}</span>
                </span>
              </div>
              {order.note && (
                <div className="sm:col-span-2 p-2.5 bg-amber-50/70 border border-amber-200 rounded-lg text-amber-900">
                  <span className="text-[11px] font-semibold block">Ghi chú của khách:</span>
                  <span className="text-xs italic">{order.note}</span>
                </div>
              )}
            </div>
          </div>

          {/* Ordered Products Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 font-semibold text-xs text-slate-700">
              Danh sách sản phẩm ({order.items?.length || 0})
            </div>
            <div className="divide-y divide-slate-100">
              {order.items?.map((item, idx) => (
                <div key={idx} className="p-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image || 'https://placehold.co/80x80?text=Sneaker'}
                      alt={item.name}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://placehold.co/80x80?text=Sneaker';
                      }}
                      className="w-12 h-12 object-cover rounded-md border border-slate-200 shrink-0"
                    />
                    <div>
                      <h5 className="font-medium text-xs text-slate-900 line-clamp-1">{item.name}</h5>
                      <div className="flex items-center gap-2 mt-1 text-[11px]">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                          Size: {item.size}
                        </span>
                        <span className="text-slate-400">SL: {item.quantity || 1}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-900">{formatPrice(item.price)}</div>
                    <div className="text-[11px] text-slate-400">
                      Tổng: {formatPrice((item.price || 0) * (item.quantity || 1))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Total Section */}
            <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Tổng giá trị đơn hàng:</span>
              <span className="text-base font-bold text-slate-900">
                {formatPrice(order.total_amount)}
              </span>
            </div>
          </div>

          {/* Payment Method & QR details */}
          <div className="border border-slate-200 rounded-lg p-4">
            <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
              <CreditCard className="w-3.5 h-3.5 text-slate-500" />
              <span>Hình thức thanh toán</span>
            </h4>
            <div className="flex items-center justify-between py-1">
              <span className="text-xs text-slate-500">Phương thức:</span>
              <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                {order.payment_method === 'qr_transfer' ? 'VietQR MB Bank (Chuyển khoản QR)' : 'COD (Thanh toán khi nhận hàng)'}
              </span>
            </div>

            {order.payment_method === 'qr_transfer' && order.payment_qr_url && (
              <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center gap-4">
                <img
                  src={order.payment_qr_url}
                  alt="VietQR MB Bank"
                  className="w-16 h-16 rounded border border-slate-200 bg-white p-1"
                />
                <div className="text-xs text-slate-700 space-y-0.5">
                  <div className="font-semibold text-slate-900">Mã VietQR MB Bank</div>
                  <div className="text-[11px] text-slate-500">Số tài khoản: 0001953401157</div>
                  <div className="text-[11px] text-slate-500">Chủ TK: NGUYEN THI NGOC ANH</div>
                  <div className="text-[11px] font-medium text-slate-900">Nội dung CK: {order.order_code}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 rounded-b-xl flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

