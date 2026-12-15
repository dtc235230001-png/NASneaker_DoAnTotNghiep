import React, { useState, useEffect, useRef } from 'react';
import { X, Image as ImageIcon, AlertCircle, Check, Sparkles, Cpu, Layers, Upload, Loader2, Link2, Trash2 } from 'lucide-react';
import { uploadProductImageApi, API_BASE_URL } from '../services/api';

const BRANDS = ['Nike', 'Jordan', 'Adidas', 'New Balance', 'Puma', 'Converse', 'Vans', 'ASICS'];
const CATEGORIES = ['Hot Trend', 'Best Seller', 'Classic', 'New Arrival', 'Sale 20%', 'Limited Edition'];
const SIZES = [36, 37, 38, 39, 40, 41, 42, 43, 44];

const FIT_TYPES = [
  { value: 'True to size', label: 'True to size (Chuẩn kích thước)' },
  { value: 'Runs small', label: 'Runs small (Form ôm - Nên tăng 0.5 ~ 1 size)' },
  { value: 'Runs big', label: 'Runs big (Form rộng - Nên lùi 0.5 ~ 1 size)' }
];

const FOOT_SHAPES = [
  'Chân bè ngang',
  'Chân thon',
  'Chân mu dày',
  'Phù hợp mọi form chân'
];

const TOE_SHAPES = ['Ai Cập', 'Hy Lạp', 'La Mã'];

const SAMPLE_IMAGES = [
  { label: 'Jordan Chicago', url: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85' },
  { label: 'Yeezy Carbon', url: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=1000&q=85' },
  { label: 'Dunk Panda', url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85' },
  { label: 'NB 550 Retro', url: 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85' }
];

export default function ProductModal({ isOpen, onClose, onSave, product }) {
  const isEditing = Boolean(product);

  const [formData, setFormData] = useState({
    name: '',
    brand: 'Nike',
    tag: 'Hot Trend',
    price: '',
    original_price: '',
    image: '',
    description: '',
    in_stock: true,
    fit_type: 'True to size',
    suitable_foot_shape: 'Chân bè ngang',
    suitable_toe_shapes: [],
    sizeStock: {}
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Image upload states
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [imageInputMode, setImageInputMode] = useState('upload'); // 'upload' | 'url'
  const [uploadedFileName, setUploadedFileName] = useState('');

  useEffect(() => {
    if (product) {
      const stockMap = {};
      SIZES.forEach((sz) => {
        if (product.size_stock && product.size_stock[sz] !== undefined) {
          stockMap[sz] = product.size_stock[sz];
        } else {
          const entry = product.sizes?.find((size) => Number(size?.size ?? size) === sz);
          stockMap[sz] = entry === undefined ? 0 : (entry?.stock ?? 10);
        }
      });

      setFormData({
        name: product.name || '',
        brand: product.brand || 'Nike',
        tag: product.tag || 'Hot Trend',
        price: product.price ? String(product.price) : '',
        original_price: product.original_price ? String(product.original_price) : '',
        image: product.image || '',
        description: product.description || '',
        in_stock: product.in_stock !== false,
        fit_type: product.fit_type || 'True to size',
        suitable_foot_shape: product.suitable_foot_shape || 'Chân bè ngang',
        suitable_toe_shapes: Array.isArray(product.suitable_toe_shapes) ? product.suitable_toe_shapes : [],
        sizeStock: stockMap
      });
    } else {
      const defaultStock = {};
      SIZES.forEach((sz) => {
        defaultStock[sz] = sz >= 40 && sz <= 43 ? 12 : 10;
      });

      setFormData({
        name: '',
        brand: 'Nike',
        tag: 'Hot Trend',
        price: '',
        original_price: '',
        image: SAMPLE_IMAGES[0].url,
        description: '',
        in_stock: true,
        fit_type: 'True to size',
        suitable_foot_shape: 'Chân bè ngang',
        suitable_toe_shapes: [],
        sizeStock: defaultStock
      });
    }
    setErrors({});
  }, [product, isOpen]);

  if (!isOpen) return null;

  const handleSizeStockChange = (sz, val) => {
    const num = Math.max(0, parseInt(val) || 0);
    setFormData((prev) => ({
      ...prev,
      sizeStock: { ...prev.sizeStock, [sz]: num }
    }));
  };

  const handleSetAllStock = (qty) => {
    const updated = {};
    SIZES.forEach((sz) => {
      updated[sz] = qty;
    });
    setFormData((prev) => ({ ...prev, sizeStock: updated }));
  };

  const processAndUploadFile = async (file) => {
    const allowedExtensions = ['.png', '.jpg', '.jpeg', '.webp'];
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    const validMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

    if (!allowedExtensions.includes(ext) && !validMimes.includes(file.type)) {
      setUploadError('Chỉ hỗ trợ file ảnh định dạng .png, .jpg, .jpeg, .webp');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setUploadError('Dung lượng file tối đa là 15MB');
      return;
    }

    setUploadError(null);
    setUploading(true);

    try {
      const data = await uploadProductImageApi(file);
      if (data && data.url) {
        setFormData((prev) => ({
          ...prev,
          image: data.url
        }));
        setUploadedFileName(file.name);
        setErrors((prev) => ({ ...prev, image: undefined }));
      } else {
        throw new Error('Máy chủ không trả về URL ảnh');
      }
    } catch (err) {
      console.error('[Upload Product Image]', err);
      setUploadError(err.message || 'Lỗi khi tải ảnh lên server');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      await processAndUploadFile(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processAndUploadFile(file);
    }
  };

  const getDisplayUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('blob:') || url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return url;
  };

  const parsePrice = (val) => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const cleanStr = String(val).replace(/[^\d.-]/g, '');
    const num = Number(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name?.trim()) newErrors.name = 'Vui lòng nhập tên giày.';
    if (!formData.brand) newErrors.brand = 'Vui lòng chọn thương hiệu.';

    const priceNum = parsePrice(formData.price);
    if (!formData.price || priceNum <= 0) {
      newErrors.price = 'Giá bán niêm yết phải lớn hơn 0đ.';
    }

    if (!formData.image?.trim()) {
      newErrors.image = 'Vui lòng cung cấp link ảnh thumbnail hoặc tải ảnh lên.';
    } else if (formData.image.trim().startsWith('data:image/')) {
      newErrors.image = 'Ảnh dạng base64 quá lớn gây nghẽn đường truyền. Vui lòng tải file ảnh lên hoặc dùng link URL.';
    }
    
    const totalStock = Object.values(formData.sizeStock || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
    if (totalStock === 0 && formData.in_stock) {
      newErrors.stock = 'Vui lòng nhập tồn kho cho ít nhất một size.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const priceNum = parsePrice(formData.price);
      const originalPriceNum = formData.original_price ? parsePrice(formData.original_price) : priceNum;

      // Đảm bảo mảng tồn kho sizes luôn được khởi tạo giá trị mặc định hợp lệ, không để rỗng hoặc NaN
      const sizesArray = SIZES.map((sz) => {
        const stockVal = Number(formData.sizeStock?.[sz]);
        return {
          size: Number(sz),
          stock: !isNaN(stockVal) && stockVal >= 0 ? stockVal : 10
        };
      });

      const cleanImg = (formData.image || '').trim();

      const payload = {
        name: formData.name.trim(),
        brand: formData.brand,
        tag: formData.tag?.trim() || 'Hot Trend',
        price: Number(priceNum),
        originalPrice: Number(originalPriceNum),
        original_price: Number(originalPriceNum),
        image: cleanImg,
        images: [cleanImg],
        description: formData.description?.trim() || '',
        in_stock: Boolean(formData.in_stock),
        sizes: sizesArray,
        size_stock: formData.sizeStock || {},
        fit_type: formData.fit_type || 'True to size',
        suitable_foot_shape: formData.suitable_foot_shape || 'Chân thon / Chuẩn',
        suitable_toe_shapes: formData.suitable_toe_shapes
      };

      // Đóng modal ngay lập tức khi bấm submit và hiển thị toast đang xử lý ở giao diện chính
      onClose();

      // Tiến hành lưu dữ liệu
      onSave(payload, product?.id || product?._id);
    } catch (err) {
      console.error('[ProductModal Submit]', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col my-auto overflow-y-auto">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-base text-slate-900">
              {isEditing ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cập nhật thông tin chi tiết, giá bán và số lượng tồn kho từng size
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {errors.form && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errors.form}</span>
            </div>
          )}

          {/* Row 1: Name, Category/Tag, Brand */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên Giày Sneaker <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="VD: Nike Air Jordan 1 Retro High OG"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 transition-all ${
                  errors.name ? 'border-rose-300 ring-rose-100' : 'border-slate-300 focus:border-orange-500 focus:ring-orange-100'
                }`}
              />
              {errors.name && <p className="text-[11px] text-rose-500 mt-1">{errors.name}</p>}
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phân Loại
              </label>
              <select
                value={formData.tag}
                onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-orange-500 bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Thương Hiệu <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-orange-500 bg-white font-medium"
              >
                {BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Price and Original Price */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Giá Bán Niêm Yết (VNĐ) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="4850000"
                value={formData.price}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^\d]/g, '');
                  setFormData((prev) => ({ ...prev, price: val }));
                  if (errors.price) {
                    setErrors((prev) => ({ ...prev, price: undefined }));
                  }
                }}
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 transition-all ${
                  errors.price ? 'border-rose-400 ring-2 ring-rose-100 bg-rose-50/20' : 'border-slate-300 focus:border-orange-500 focus:ring-orange-100'
                }`}
              />
              {errors.price && (
                <p className="text-[11px] text-rose-500 mt-1 font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.price}</span>
                </p>
              )}
              {formData.price && !errors.price && (
                <p className="text-[11px] text-orange-600 mt-1 font-bold">
                  {Number(formData.price).toLocaleString('vi-VN')} ₫
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Giá Gốc (Chưa Giảm)
              </label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="5500000"
                value={formData.original_price}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^\d]/g, '');
                  setFormData((prev) => ({ ...prev, original_price: val }));
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-orange-500"
              />
              {formData.original_price && (
                <p className="text-[11px] text-slate-400 mt-1">
                  Gốc: {Number(formData.original_price).toLocaleString('vi-VN')} ₫
                </p>
              )}
            </div>
          </div>

          {/* Row 3: Image Upload & Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                Ảnh Sản Phẩm (Thumbnail) <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px]">
                <button
                  type="button"
                  onClick={() => setImageInputMode('upload')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                    imageInputMode === 'upload'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Upload className="w-3 h-3 inline mr-1" />
                  Chọn từ máy
                </button>
                <button
                  type="button"
                  onClick={() => setImageInputMode('url')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                    imageInputMode === 'url'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Link2 className="w-3 h-3 inline mr-1" />
                  Nhập link URL
                </button>
              </div>
            </div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              onChange={handleFileSelect}
              className="hidden"
            />

            {imageInputMode === 'upload' ? (
              <div className="space-y-2">
                {/* Upload / Drag & Drop Area */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative rounded-xl border-2 border-dashed p-4 transition-all text-center ${
                    isDragging
                      ? 'border-slate-800 bg-slate-100/80 scale-[0.99]'
                      : 'border-slate-200 hover:border-slate-300 bg-slate-50/70'
                  }`}
                >
                  {uploading ? (
                    <div className="py-6 flex flex-col items-center justify-center space-y-2">
                      <Loader2 className="w-7 h-7 text-slate-800 animate-spin" />
                      <p className="text-xs font-medium text-slate-800">Đang tải ảnh lên server...</p>
                      <p className="text-[11px] text-slate-400">Ảnh đang được lưu vào thư mục apps/api/uploads</p>
                    </div>
                  ) : formData.image ? (
                    <div className="flex flex-col sm:flex-row items-center gap-4 text-left p-1">
                      <div className="relative group shrink-0">
                        <img
                          src={getDisplayUrl(formData.image)}
                          alt="Thumbnail preview"
                          onError={(e) => {
                            if (formData.image?.startsWith('/uploads') && !e.target.src.includes('://')) {
                              e.target.src = `${API_BASE_URL}${formData.image}`;
                            } else {
                              e.target.onerror = null;
                              e.target.src = 'https://placehold.co/100x100?text=Error';
                            }
                          }}
                          className="w-20 h-20 object-cover rounded-lg border border-slate-200 bg-white shadow-xs"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                            <Check className="w-3 h-3" /> Đã sẵn sàng
                          </span>
                          {uploadedFileName && (
                            <span className="text-[11px] text-slate-500 truncate max-w-[200px]">
                              {uploadedFileName}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono truncate max-w-sm">
                          {formData.image}
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-2.5 py-1 rounded-md bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
                          >
                            Chọn ảnh khác
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData({ ...formData, image: '' });
                              setUploadedFileName('');
                            }}
                            className="px-2 py-1 rounded-md text-rose-600 hover:bg-rose-50 text-[11px] font-medium transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3 inline mr-1" />
                            Xóa
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-4 space-y-2">
                      <div className="w-10 h-10 rounded-full bg-slate-200/70 text-slate-600 flex items-center justify-center mx-auto">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Chọn ảnh từ máy
                        </button>
                        <p className="text-[11px] text-slate-400 mt-1.5">
                          hoặc kéo và thả file ảnh vào khung này
                        </p>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Định dạng hỗ trợ: .png, .jpg, .jpeg, .webp (Tối đa 15MB)
                      </p>
                    </div>
                  )}
                </div>

                {uploadError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {uploadError}
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadError(null)}
                      className="text-rose-500 hover:text-rose-800 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/... hoặc /uploads/..."
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 transition-all ${
                    errors.image ? 'border-rose-300 ring-rose-100' : 'border-slate-300 focus:border-slate-500 focus:ring-slate-100'
                  }`}
                />

                {/* Quick samples and preview */}
                <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-slate-400 font-medium">Gợi ý mẫu:</span>
                    {SAMPLE_IMAGES.map((sample) => (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => setFormData({ ...formData, image: sample.url })}
                        className="px-2 py-0.5 rounded border border-slate-200 hover:border-slate-400 hover:text-slate-800 bg-white text-[10px] transition-colors cursor-pointer"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>

                  {formData.image && (
                    <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                      <img
                        src={getDisplayUrl(formData.image)}
                        alt="Preview"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://placehold.co/80x80?text=Error';
                        }}
                        className="w-8 h-8 object-cover rounded border border-slate-300"
                      />
                      <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Ảnh hợp lệ
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {errors.image && <p className="text-[11px] text-rose-500 mt-1">{errors.image}</p>}
          </div>

          {/* Row 4: Size Stock Table (36 to 44) */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/90">
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-orange-500" />
                  <span>BẢNG TỒN KHO CÁC SIZE (EU 36 – 44)</span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Nhập số lượng thực tế trong kho cho từng size
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSetAllStock(10)}
                  className="px-2 py-1 text-[11px] rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  Mỗi size 10 đôi
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllStock(0)}
                  className="px-2 py-1 text-[11px] rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  Về 0
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
              {SIZES.map((sz) => {
                const qty = formData.sizeStock[sz] ?? 0;
                const hasStock = qty > 0;
                return (
                  <div
                    key={sz}
                    className={`p-2 rounded-lg border text-center transition-all ${
                      hasStock ? 'bg-white border-orange-300 ring-1 ring-orange-200/50' : 'bg-slate-100/70 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="text-xs font-black text-slate-800 mb-1">
                      EU {sz}
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={qty}
                      onChange={(e) => handleSizeStockChange(sz, e.target.value)}
                      className="w-full text-center text-xs py-1 rounded border border-slate-200 font-bold focus:outline-none focus:border-orange-500 bg-white"
                    />
                  </div>
                );
              })}
            </div>
            {errors.stock && <p className="text-[11px] text-rose-500 mt-2">{errors.stock}</p>}
          </div>

          {/* Row 5: AI Foot Measurement & RAG Parameters */}
          <div className="bg-gradient-to-r from-purple-50/60 to-indigo-50/60 p-3.5 rounded-xl border border-purple-200/80">
            <div className="flex items-center gap-2 mb-2.5">
              <div className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                <Cpu className="w-3.5 h-3.5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-purple-950 uppercase tracking-wide">
                  Thông Số Hỗ Trợ AI Đo Chân & RAG
                </h4>
                <p className="text-[11px] text-purple-700/80">
                  Dữ liệu tư vấn form giày chính xác cho thuật toán Computer Vision
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Độ Ôm Form Giày (Fit Type)
                </label>
                <select
                  value={formData.fit_type}
                  onChange={(e) => setFormData({ ...formData, fit_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-purple-200 text-xs focus:outline-none focus:border-purple-500 bg-white"
                >
                  {FIT_TYPES.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Form Bàn Chân Khuyên Dùng
                </label>
                <select
                  value={formData.suitable_foot_shape}
                  onChange={(e) => setFormData({ ...formData, suitable_foot_shape: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-purple-200 text-xs focus:outline-none focus:border-purple-500 bg-white"
                >
                  {FOOT_SHAPES.map((shape) => (
                    <option key={shape} value={shape}>
                      {shape}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <fieldset>
              <legend className="text-[11px] font-bold text-slate-700 mb-1">
                Dáng ngón chân phù hợp khi đo AI
              </legend>
              <p className="text-[11px] text-slate-500 mb-2">
                Chỉ chọn dáng đã xác nhận dựa trên thiết kế mũi giày của mẫu này.
              </p>
              <div className="flex flex-wrap gap-3">
                {TOE_SHAPES.map((shape) => (
                  <label key={shape} className="flex items-center gap-1.5 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={formData.suitable_toe_shapes.includes(shape)}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setFormData((current) => ({
                          ...current,
                          suitable_toe_shapes: checked
                            ? [...current.suitable_toe_shapes, shape]
                            : current.suitable_toe_shapes.filter((value) => value !== shape)
                        }));
                      }}
                    />
                    {shape}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          {/* Row 6: In Stock Toggle */}
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-800">Trạng Thái Mở Bán</div>
              <div className="text-[11px] text-slate-500">
                {formData.in_stock ? 'Đang mở bán trên trang web khách hàng' : 'Tạm dừng nhận đơn'}
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.in_stock}
                onChange={(e) => setFormData({ ...formData, in_stock: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer bg-white"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium shadow-xs transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <span>Đang lưu...</span>
            ) : (
              <span>{isEditing ? 'Cập nhật' : 'Thêm sản phẩm'}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
