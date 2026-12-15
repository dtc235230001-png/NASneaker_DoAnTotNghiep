import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  RefreshCw, 
  Eye, 
  Phone, 
  MapPin, 
  CheckCircle2, 
  AlertCircle,
  Copy,
  Package,
  CreditCard
} from 'lucide-react';
import { getOrdersApi, updateOrderStatusApi } from '../services/api';
import OrderDetailModal from '../components/OrderDetailModal';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'pending_payment', label: 'Chờ thanh toán QR' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'shipping', label: 'Đang giao hàng' },
  { value: 'completed', label: 'Đã hoàn thành' },
  { value: 'cancelled', label: 'Đã hủy đơn' }
];

const STATUS_BADGES = {
  pending_payment: {
    label: 'Chờ thanh toán QR',
    classes: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  confirmed: {
    label: 'Đã xác nhận',
    classes: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  shipping: {
    label: 'Đang giao hàng',
    classes: 'bg-purple-50 text-purple-700 border-purple-200'
  },
  completed: {
    label: 'Đã hoàn thành',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  cancelled: {
    label: 'Đã hủy đơn',
    classes: 'bg-rose-50 text-rose-700 border-rose-200'
  }
};

export default function Orders({ onCountChange }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

  // Detail Modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await getOrdersApi();
      setOrders(data);
      if (onCountChange) onCountChange(data.length);
    } catch (err) {
      showToast('Lỗi tải danh sách đơn hàng: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = async (orderCode, newStatus) => {
    try {
      await updateOrderStatusApi(orderCode, newStatus);
      setOrders((prev) =>
        prev.map((o) => (o.order_code === orderCode ? { ...o, status: newStatus } : o))
      );
      if (selectedOrder && selectedOrder.order_code === orderCode) {
        setSelectedOrder((prev) => ({ ...prev, status: newStatus }));
      }
      showToast(`Đã cập nhật trạng thái đơn #${orderCode}!`);
    } catch (err) {
      showToast('Lỗi cập nhật trạng thái: ' + err.message, 'error');
    }
  };

  const handleOpenDetail = (order) => {
    setSelectedOrder(order);
    setModalOpen(true);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast(`Đã chép mã "${text}" vào clipboard!`);
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && o.payment_method !== paymentFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchCode = o.order_code?.toLowerCase().includes(q);
        const matchName = o.customer_name?.toLowerCase().includes(q);
        const matchPhone = o.phone?.toLowerCase().includes(q);
        const matchAddress = o.address?.toLowerCase().includes(q);
        return matchCode || matchName || matchPhone || matchAddress;
      }
      return true;
    });
  }, [orders, statusFilter, paymentFilter, search]);

  const stats = useMemo(() => {
    const total = orders.length;
    const pendingPayment = orders.filter((o) => o.status === 'pending_payment').length;
    const confirmed = orders.filter((o) => o.status === 'confirmed').length;
    const shipping = orders.filter((o) => o.status === 'shipping').length;
    const completed = orders.filter((o) => o.status === 'completed').length;
    const revenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);

    return { total, pendingPayment, confirmed, shipping, completed, revenue };
  }, [orders]);

  const formatPrice = (p) => Number(p || 0).toLocaleString('vi-VN') + ' ₫';

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center gap-2.5 shadow-lg animate-fade-in ${
            toast.type === 'error'
              ? 'bg-rose-950 text-rose-200 border-rose-800'
              : 'bg-slate-900 text-slate-100 border-slate-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* 4 Thẻ thống kê Flat Design */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <div className="text-xs font-medium text-slate-500">Tổng số đơn hàng</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <div className="text-xs font-medium text-slate-500">Chờ & Đã xác nhận</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.pendingPayment + stats.confirmed}</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <div className="text-xs font-medium text-slate-500">Đang giao hàng</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.shipping}</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <div className="text-xs font-medium text-slate-500">Doanh thu</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 truncate">{formatPrice(stats.revenue)}</div>
        </div>
      </div>

      {/* 1 Hàng lọc ngang duy nhất: Search, Dropdown Trạng thái, Dropdown Phương thức */}
      <div className="bg-white p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo mã NAS-..., tên khách, SĐT..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 focus:bg-white transition-colors"
          />
        </div>

        <div className="w-full sm:w-44">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-1.5 rounded-md border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:border-slate-400 cursor-pointer"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-40">
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="w-full px-3 py-1.5 rounded-md border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:border-slate-400 cursor-pointer"
          >
            <option value="all">Mọi phương thức</option>
            <option value="cod">COD (Tiền mặt)</option>
            <option value="qr_transfer">VietQR MB Bank</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto text-slate-600" />
            <p className="text-xs text-slate-500">Đang tải danh sách đơn hàng...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Package className="w-8 h-8 mx-auto text-slate-300" />
            <div className="text-xs font-semibold text-slate-700">Chưa có đơn hàng nào</div>
            <p className="text-xs text-slate-400">Không có đơn hàng nào phù hợp với bộ lọc.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Mã đơn</th>
                  <th className="py-2.5 px-4">Khách hàng</th>
                  <th className="py-2.5 px-4">Sản phẩm & Size</th>
                  <th className="py-2.5 px-4">Tổng tiền</th>
                  <th className="py-2.5 px-4">Thanh toán</th>
                  <th className="py-2.5 px-4">Trạng thái</th>
                  <th className="py-2.5 px-4 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOrders.map((order) => {
                  const statusInfo = STATUS_BADGES[order.status] || STATUS_BADGES.confirmed;
                  const isVietQR = order.payment_method === 'qr_transfer';

                  return (
                    <tr
                      key={order.order_code || order._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* 1. Order Code */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {order.order_code}
                          </span>
                          <button
                            onClick={() => copyToClipboard(order.order_code)}
                            type="button"
                            className="p-1 text-slate-400 hover:text-slate-600 rounded transition-colors"
                            title="Sao chép mã"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleDateString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric'
                              })
                            : 'Gần đây'}
                        </div>
                      </td>

                      {/* 2. Customer Info */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-900">{order.customer_name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <a href={`tel:${order.phone}`} className="hover:underline">
                            {order.phone}
                          </a>
                        </div>
                        <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5 flex items-center gap-1" title={order.address}>
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{order.address}</span>
                        </div>
                      </td>

                      {/* 3. Products Ordered */}
                      <td className="py-3 px-4 max-w-sm">
                        <div className="space-y-1">
                          {order.items?.slice(0, 2).map((it, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <img
                                src={it.image || 'https://placehold.co/50x50?text=Shoe'}
                                alt={it.name}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = 'https://placehold.co/50x50?text=Shoe';
                                }}
                                className="w-6 h-6 rounded object-cover border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <span className="font-medium text-slate-800 line-clamp-1 leading-tight text-[11px]">
                                  {it.name}
                                </span>
                                <span className="text-[10px] text-slate-500 font-medium">
                                  Size {it.size} × {it.quantity || 1}
                                </span>
                              </div>
                            </div>
                          ))}
                          {order.items && order.items.length > 2 && (
                            <div className="text-[10px] text-slate-400 font-medium">
                              +{order.items.length - 2} sản phẩm khác...
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 4. Total Amount */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-900">
                          {formatPrice(order.total_amount)}
                        </span>
                      </td>

                      {/* 5. Payment Method */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border bg-slate-50 text-slate-700 border-slate-200">
                          <CreditCard className="w-3 h-3 text-slate-400" />
                          <span>{isVietQR ? 'VietQR MB Bank' : 'COD (Tiền mặt)'}</span>
                        </span>
                      </td>

                      {/* 6. Order Status Dropdown Selector */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.order_code, e.target.value)}
                          className={`px-2 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer focus:outline-none ${statusInfo.classes}`}
                        >
                          <option value="pending_payment">Chờ thanh toán QR</option>
                          <option value="confirmed">Đã xác nhận</option>
                          <option value="shipping">Đang giao hàng</option>
                          <option value="completed">Đã hoàn thành</option>
                          <option value="cancelled">Đã hủy đơn</option>
                        </select>
                      </td>

                      {/* 7. Action: View Details */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenDetail(order)}
                          type="button"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      <OrderDetailModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        order={selectedOrder}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
