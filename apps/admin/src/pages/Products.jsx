import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  Package, 
  Archive,
  Tag,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { 
  getProductsApi, 
  createProductApi, 
  updateProductApi, 
  deleteProductApi, 
  toggleProductStockApi,
  API_BASE_URL 
} from '../services/api';
import ProductModal from '../components/ProductModal';

const BRANDS = ['Tất cả', 'Nike', 'Jordan', 'Adidas', 'New Balance', 'Converse', 'Puma', 'Vans', 'ASICS'];

export default function Products({ onCountChange, createTrigger }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('Tất cả');
  const [statusFilter, setStatusFilter] = useState('all'); // all | active | inactive

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Toast notification
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await getProductsApi();
      setProducts(data);
      if (onCountChange) onCountChange(data.length);
    } catch (err) {
      showToast('Lỗi tải danh sách sản phẩm: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Lắng nghe khi nút "+ Thêm sản phẩm" từ Header được bấm
  useEffect(() => {
    if (createTrigger) {
      setEditingProduct(null);
      setModalOpen(true);
    }
  }, [createTrigger]);

  const handleCreateNew = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const handleEdit = (p) => {
    setEditingProduct(p);
    setModalOpen(true);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa sản phẩm "${name}"?`)) {
      try {
        await deleteProductApi(id);
        // Lập tức lọc bỏ sản phẩm đó khỏi state để đồng bộ tức thì
        const updated = products.filter((p) => (p.id || p._id) !== id && p._id !== id && p.id !== id);
        setProducts(updated);
        if (onCountChange) onCountChange(updated.length);
        showToast(`Đã xóa "${name}" thành công!`, 'success');
      } catch (err) {
        showToast('Lỗi xóa sản phẩm: ' + err.message, 'error');
      }
    }
  };

  const handleToggleStock = async (product) => {
    const id = product.id || product._id;
    const currentActive = product.isActive !== undefined 
      ? product.isActive 
      : (product.status ? product.status === 'active' : product.in_stock !== false);

    try {
      await toggleProductStockApi(id, currentActive);
      setProducts((prev) =>
        prev.map((p) => {
          if ((p.id || p._id) === id) {
            return { 
              ...p, 
              isActive: !currentActive, 
              in_stock: !currentActive, 
              status: !currentActive ? 'active' : 'paused' 
            };
          }
          return p;
        })
      );
      showToast(!currentActive ? `Đã mở bán lại "${product.name}"` : `Đã tạm dừng bán "${product.name}"`);
    } catch (err) {
      showToast('Lỗi cập nhật trạng thái: ' + err.message, 'error');
    }
  };

  const handleSaveModal = async (payload, existingId) => {
    // 1. Hiển thị toast thông báo đang xử lý ngay lập tức
    showToast(existingId ? 'Đang cập nhật sản phẩm...' : 'Đang thêm sản phẩm mới...', 'info');

    try {
      if (existingId) {
        const res = await updateProductApi(existingId, payload);
        const updatedItem = res.product || { ...payload, id: existingId, _id: existingId };

        // 2. Cập nhật trực tiếp item mới vào React State thay vì chờ fetch lại toàn bộ danh sách
        setProducts((prev) =>
          prev.map((p) => ((p.id === existingId || p._id === existingId) ? { ...p, ...updatedItem } : p))
        );
        showToast('Đã cập nhật sản phẩm thành công!', 'success');
      } else {
        const createdProduct = await createProductApi(payload);

        // 2. Cập nhật trực tiếp item mới vào React State thay vì chờ fetch lại toàn bộ danh sách
        setProducts((prev) => [createdProduct, ...prev]);
        if (onCountChange) {
          onCountChange(products.length + 1);
        }
        showToast('Đã thêm sản phẩm mới thành công!', 'success');
      }
    } catch (err) {
      showToast('Lỗi lưu sản phẩm: ' + err.message, 'error');
    }
  };

  // Filtered List
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const isItemActive = p.isActive !== undefined 
        ? p.isActive 
        : (p.status ? p.status === 'active' : p.in_stock !== false);

      // Brand filter
      if (selectedBrand !== 'Tất cả') {
        if (!p.brand || p.brand.toLowerCase() !== selectedBrand.toLowerCase()) {
          return false;
        }
      }
      // Status filter
      if (statusFilter === 'active' && !isItemActive) return false;
      if (statusFilter === 'inactive' && isItemActive) return false;

      // Search term
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = p.name?.toLowerCase().includes(q);
        const matchBrand = p.brand?.toLowerCase().includes(q);
        const matchId = (p.id || p._id)?.toLowerCase().includes(q);
        return matchName || matchBrand || matchId;
      }
      return true;
    });
  }, [products, selectedBrand, statusFilter, search]);

  // Statistics
  const stats = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => {
      return p.isActive !== undefined 
        ? p.isActive 
        : (p.status ? p.status === 'active' : p.in_stock !== false);
    }).length;
    const inactive = total - active;
    const brandsCount = new Set(products.map((p) => p.brand).filter(Boolean)).size;
    return { total, active, inactive, brandsCount };
  }, [products]);

  const formatPrice = (p) => Number(p || 0).toLocaleString('vi-VN') + ' ₫';

  // Định dạng tóm tắt gọn tồn kho size (ví dụ: Size 38–44 kèm chip 52 đôi)
  const getSizeSummary = (p) => {
    const sizes = Array.isArray(p.sizes) && p.sizes.length > 0 
      ? [...p.sizes].map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b) 
      : [38, 39, 40, 41, 42];
    
    const minSize = sizes[0] || 38;
    const maxSize = sizes[sizes.length - 1] || 44;

    let totalStock = 0;
    if (p.size_stock && typeof p.size_stock === 'object') {
      totalStock = Object.values(p.size_stock).reduce((sum, n) => sum + (Number(n) || 0), 0);
    } else {
      totalStock = sizes.length * 8;
    }

    const isPaused = p.in_stock === false || p.isActive === false || p.status === 'paused';
    const range = minSize === maxSize ? `Size ${minSize}` : `Size ${minSize}–${maxSize}`;

    return {
      range,
      total: `${totalStock} đôi`,
      isPaused
    };
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 shadow-xl animate-fade-in ${
            toast.type === 'error'
              ? 'bg-rose-950 text-rose-200 border-rose-800'
              : toast.type === 'info'
              ? 'bg-slate-900 text-sky-200 border-slate-700'
              : 'bg-slate-900 text-slate-100 border-slate-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : toast.type === 'info' ? (
            <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* 2. Làm mới 4 Thẻ Thống Kê (Top Stats Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Tổng số mẫu */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start justify-between">
          <div>
            <div className="text-sm font-medium text-slate-500">Tổng số mẫu</div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">{stats.total}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 shrink-0">
            <Archive className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Đang mở bán */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start justify-between">
          <div>
            <div className="text-sm font-medium text-slate-500">Đang mở bán</div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">{stats.active}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Tạm dừng bán */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start justify-between">
          <div>
            <div className="text-sm font-medium text-slate-500">Tạm dừng bán</div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">{stats.inactive}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Thương hiệu */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start justify-between">
          <div>
            <div className="text-sm font-medium text-slate-500">Thương hiệu</div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">{stats.brandsCount}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600 shrink-0">
            <Tag className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 4. Thanh Tìm Kiếm & Bộ Lọc */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm theo tên giày, mã ID, thương hiệu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-11 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all shadow-2xs font-normal"
          />
        </div>

        <div className="w-full sm:w-48">
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 cursor-pointer shadow-2xs transition-all"
          >
            {BRANDS.map((b) => (
              <option key={b} value={b}>
                {b === 'Tất cả' ? 'Tất cả thương hiệu' : b}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-44">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 cursor-pointer shadow-2xs transition-all"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang mở bán</option>
            <option value="inactive">Tạm ngưng</option>
          </select>
        </div>
      </div>

      {/* 3. Nâng cấp Bảng Sản phẩm (Data Table) */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-14 text-center text-slate-400 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-slate-600" />
            <p className="text-sm font-medium text-slate-600">Đang tải danh sách sản phẩm...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-14 text-center text-slate-400 space-y-2">
            <Package className="w-10 h-10 mx-auto text-slate-300" />
            <div className="text-sm font-bold text-slate-800">Không tìm thấy sản phẩm nào</div>
            <p className="text-xs text-slate-500">Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700 tracking-wider uppercase">
                  <th className="py-3.5 px-4 w-20">Ảnh</th>
                  <th className="py-3.5 px-4">Tên sản phẩm</th>
                  <th className="py-3.5 px-4">Thương hiệu</th>
                  <th className="py-3.5 px-4">Giá bán</th>
                  <th className="py-3.5 px-4">Tồn kho size</th>
                  <th className="py-3.5 px-4 text-center">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredProducts.map((p) => {
                  const pid = p.id || p._id;
                  const isActive = p.isActive !== undefined 
                    ? p.isActive 
                    : (p.status ? p.status === 'active' : p.in_stock !== false);
                  const sizeInfo = getSizeSummary(p);

                  return (
                    <tr
                      key={pid}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* 1. Thumbnail: Bo góc mềm rounded-lg border border-slate-200 shadow-sm object-cover w-14 h-14 */}
                      <td className="py-3.5 px-4">
                        <div className="w-14 h-14 rounded-lg overflow-hidden border border-slate-200 shadow-xs bg-slate-50 shrink-0">
                          <img
                            src={p.image || 'https://placehold.co/100x100?text=Sneaker'}
                            alt={p.name}
                            onError={(e) => {
                              if (p.image?.startsWith('/uploads') && !e.target.src.includes('://')) {
                                e.target.src = `${API_BASE_URL}${p.image}`;
                              } else {
                                e.target.onerror = null;
                                e.target.src = 'https://placehold.co/100x100?text=Sneaker';
                              }
                            }}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </td>

                      {/* 2. Shoe Name & Badges */}
                      <td className="py-3.5 px-4 max-w-sm">
                        <div 
                          onClick={() => handleEdit(p)}
                          className="text-base font-semibold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors line-clamp-1"
                          title="Bấm để xem/sửa chi tiết sản phẩm"
                        >
                          {p.name}
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                          <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded font-mono font-medium border border-slate-200/60">
                            {p.id || 'SP'}
                          </span>
                          <span className="inline-flex items-center bg-rose-50 text-rose-700 border border-rose-200 text-xs px-2 py-0.5 rounded-full font-medium">
                            {p.tag || 'Hot Trend'}
                          </span>
                          <span className="inline-flex items-center bg-teal-50 text-teal-700 border border-teal-200 text-xs px-2 py-0.5 rounded-full font-medium">
                            {p.fit_type || 'True to size'}
                          </span>
                        </div>
                      </td>

                      {/* 3. Brand: Chữ rõ nét text-slate-800 font-semibold */}
                      <td className="py-3.5 px-4 text-slate-800 whitespace-nowrap font-semibold text-sm">
                        {p.brand || 'Sneaker'}
                      </td>

                      {/* 4. Price */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-slate-900">
                          {formatPrice(p.price)}
                        </div>
                        {p.original_price > p.price && (
                          <div className="text-xs text-slate-500 line-through block mt-0.5 font-medium">
                            {formatPrice(p.original_price)}
                          </div>
                        )}
                      </td>

                      {/* 5. Tồn kho size: Hiển thị nổi bật font-medium text-slate-800 kèm chip phụ */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-800 text-sm">
                            {sizeInfo.range}
                          </span>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            sizeInfo.isPaused
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200/80'
                          }`}>
                            {sizeInfo.isPaused ? 'Tạm ngưng' : sizeInfo.total}
                          </span>
                        </div>
                      </td>

                      {/* 6. Toggle Switch On/Off Sale kèm Badge Trạng thái */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5">
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isActive}
                              onChange={() => handleToggleStock(p)}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
                          </label>
                          <span className={`inline-flex items-center text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                            isActive 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                            {isActive ? 'Đang bán' : 'Tạm dừng'}
                          </span>
                        </div>
                      </td>

                      {/* 7. Actions: Sửa và Xóa chuyên nghiệp có nền hover */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEdit(p)}
                            type="button"
                            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-blue-100"
                            title="Sửa thông tin sản phẩm"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(pid, p.name)}
                            type="button"
                            className="p-2 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-rose-100"
                            title="Xóa sản phẩm"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add/Edit */}
      <ProductModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveModal}
        product={editingProduct}
      />
    </div>
  );
}
