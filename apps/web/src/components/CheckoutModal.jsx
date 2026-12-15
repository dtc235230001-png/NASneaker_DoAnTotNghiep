import React, { useState, useEffect } from 'react';
import { 
  X, ShieldCheck, CreditCard, Banknote, CheckCircle, Loader2, 
  AlertCircle, Copy, Check, QrCode, MapPin 
} from 'lucide-react';
import { formatPrice } from '../data/mockData';
import { submitOrderApi } from '../services/api';
import { ALL_PROVINCES, getDistrictsByProvince, getWardsByDistrict } from '../data/vietnamAddressData';

const VIETNAM_PHONE_REGEX = /^(0[3|5|7|8|9])[0-9]{8}$/;

export const BANK_DETAILS = {
  bank_name: "MB Bank (Ngân hàng Quân Đội) - Chi nhánh Bắc Ninh",
  account_number: "0001953401157",
  account_holder: "NGUYEN THI NGOC ANH"
};

export default function CheckoutModal({
  isOpen,
  onClose,
  items,
  measuredSize,
  onOrderSuccess
}) {
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 2000000 || items.length === 0 ? 0 : 35000;
  const grandTotal = subtotal + shippingFee;

  // Address hierarchy states
  const [selectedProvince, setSelectedProvince] = useState('Bắc Ninh');
  const [availableDistricts, setAvailableDistricts] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [availableWards, setAvailableWards] = useState([]);
  const [selectedWard, setSelectedWard] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    customer_name: '',
    phone: '',
    email: '',
    address_detail: '',
    payment_method: 'cod',
    notes: ''
  });

  const [phoneError, setPhoneError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Copy states for VietQR
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [copiedContent, setCopiedContent] = useState(false);

  // Initialize and update districts when province changes
  useEffect(() => {
    const districts = getDistrictsByProvince(selectedProvince);
    setAvailableDistricts(districts);
    const initialDistrict = districts[0] || '';
    setSelectedDistrict(initialDistrict);

    const wards = getWardsByDistrict(selectedProvince, initialDistrict);
    setAvailableWards(wards);
    setSelectedWard(wards[0] || '');
  }, [selectedProvince]);

  // Update wards when district changes
  const handleDistrictChange = (e) => {
    const newDistrict = e.target.value;
    setSelectedDistrict(newDistrict);
    const wards = getWardsByDistrict(selectedProvince, newDistrict);
    setAvailableWards(wards);
    setSelectedWard(wards[0] || '');
  };

  // Phone validation helper
  const validatePhone = (value) => {
    const cleanPhone = value.replace(/\s+/g, '');
    if (!cleanPhone) {
      setPhoneError('Vui lòng nhập số điện thoại');
      return false;
    }
    if (!VIETNAM_PHONE_REGEX.test(cleanPhone)) {
      setPhoneError('Số điện thoại không hợp lệ (cần đủ 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09)');
      return false;
    }
    setPhoneError('');
    return true;
  };

  const handlePhoneChange = (e) => {
    const val = e.target.value;
    setFormData(prev => ({ ...prev, phone: val }));
    if (val.length >= 10 || phoneError) {
      validatePhone(val);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const copyText = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === 'account') {
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } else if (type === 'amount') {
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2000);
    } else if (type === 'content') {
      setCopiedContent(true);
      setTimeout(() => setCopiedContent(false), 2000);
    }
  };

  // Dynamic VietQR parameters
  const transferContent = `NASNEAKER ${formData.phone.trim().replace(/\s+/g, '') || 'ORDER'}`;
  const dynamicQrUrl = `https://img.vietqr.io/image/MB-0001953401157-compact2.png?amount=${grandTotal}&addInfo=${encodeURIComponent(transferContent)}&accountName=NGUYEN%20THI%20NGOC%20ANH`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // 1. Validate Họ và tên
    if (!formData.customer_name.trim() || formData.customer_name.trim().length < 2) {
      setErrorMessage('Vui lòng nhập đầy đủ họ và tên người nhận');
      const el = document.querySelector('input[name="customer_name"]');
      if (el) el.focus();
      return;
    }

    // 2. Validate Số điện thoại (10 số Việt Nam)
    const cleanedPhone = formData.phone.trim().replace(/\s+/g, '');
    if (!cleanedPhone) {
      setErrorMessage('Vui lòng nhập số điện thoại người nhận');
      const el = document.querySelector('input[name="phone"]');
      if (el) el.focus();
      return;
    }
    if (!VIETNAM_PHONE_REGEX.test(cleanedPhone)) {
      setErrorMessage('Số điện thoại không hợp lệ. Vui lòng nhập đúng 10 số (ví dụ: 0988776655, 035...)');
      const el = document.querySelector('input[name="phone"]');
      if (el) el.focus();
      return;
    }

    // 3. Validate Địa chỉ chi tiết
    if (!formData.address_detail.trim()) {
      setErrorMessage('Vui lòng nhập số nhà, tên ngõ/đường chi tiết');
      const el = document.querySelector('input[name="address_detail"]');
      if (el) el.focus();
      return;
    }

    // 4. Validate Phân cấp Tỉnh / Huyện / Xã
    if (!selectedProvince || !selectedDistrict || !selectedWard) {
      setErrorMessage('Vui lòng chọn đầy đủ Tỉnh/Thành phố, Quận/Huyện và Phường/Xã');
      return;
    }

    // Full structured combined address
    const fullAddress = `${formData.address_detail.trim()}, ${selectedWard}, ${selectedDistrict}, ${selectedProvince}`;

    const payload = {
      customer_name: formData.customer_name.trim(),
      phone: cleanedPhone,
      email: formData.email.trim() || null,
      address: fullAddress,
      address_detail: formData.address_detail.trim(),
      ward: selectedWard,
      district: selectedDistrict,
      province_city: selectedProvince,
      payment_method: formData.payment_method,
      note: formData.notes.trim() || '',
      notes: formData.notes.trim() || '',
      items: items.map(item => ({
        product_id: item.product_id || item.id || 'sp-unk',
        name: item.name || item.product_name || 'Giày Sneaker Chính Hãng',
        product_name: item.product_name || item.name || 'Giày Sneaker Chính Hãng',
        brand: item.brand || '',
        price: Number(item.price) || 0,
        size: Number(item.size) || 40,
        quantity: Number(item.quantity) || 1,
        image: item.image || ''
      })),
      foot_size_measured: measuredSize ? Number(measuredSize) : null
    };

    setIsSubmitting(true);

    try {
      let apiResponse = null;
      try {
        // Gọi backend API với timeout tối đa 8s
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Backend timeout')), 8000)
        );
        apiResponse = await Promise.race([
          submitOrderApi(payload),
          timeoutPromise
        ]);
      } catch (apiErr) {
        console.warn('Backend API không phản hồi, tự động chuyển fallback local:', apiErr);
      }

      // Tạo mã đơn ngẫu nhiên chuẩn (từ API hoặc fallback local: NAS-xxxxxx)
      const fallbackCode = `NAS-${Date.now().toString().slice(-6)}`;
      const finalOrderCode = apiResponse?.order_code || fallbackCode;
      const finalOrderId = apiResponse?.order_id || `ORD-${Date.now()}`;

      const completeOrderRecord = {
        order_id: finalOrderId,
        order_code: finalOrderCode,
        customer_name: payload.customer_name,
        phone: payload.phone,
        email: payload.email,
        address: payload.address,
        address_detail: payload.address_detail,
        ward: payload.ward,
        district: payload.district,
        province_city: payload.province_city,
        payment_method: payload.payment_method,
        notes: payload.notes,
        items: payload.items,
        total_amount: grandTotal,
        foot_size_measured: payload.foot_size_measured,
        created_at: new Date().toISOString(),
        status: 'Chờ xác nhận',
        bank_info: BANK_DETAILS,
        payment_qr_url: dynamicQrUrl,
        message: 'Cảm ơn bạn đã mua sắm tại NA SNEAKER! Chúng tôi sẽ sớm liên hệ để xác nhận đơn hàng.'
      };

      // Lưu đơn vào localStorage (cả 'nasneaker_orders' và 'orders')
      try {
        const storedOrders = JSON.parse(localStorage.getItem('nasneaker_orders') || '[]');
        const safeList = Array.isArray(storedOrders) ? storedOrders : [];
        const filtered = safeList.filter(o => o.order_code !== finalOrderCode);
        const updatedList = [completeOrderRecord, ...filtered];
        localStorage.setItem('nasneaker_orders', JSON.stringify(updatedList));
        localStorage.setItem('orders', JSON.stringify(updatedList));
      } catch (storageErr) {
        console.warn('Không thể ghi localStorage:', storageErr);
      }

      // Đóng ngay CheckoutModal
      onClose();

      // Kích hoạt callback hiển thị màn hình Đặt Hàng Thành Công
      if (typeof onOrderSuccess === 'function') {
        onOrderSuccess(completeOrderRecord);
      }
    } catch (criticalErr) {
      console.error('Lỗi khi xử lý đơn hàng:', criticalErr);
      setErrorMessage('Đã xảy ra sự cố khi ghi nhận đơn hàng. Vui lòng bấm thử lại!');
    } finally {
      // ĐẢM BẢO luôn reset biến cờ isSubmitting về false để nút không bao giờ bị kẹt
      setIsSubmitting(false);
    }
  };

  // Escape key listener to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fadeIn cursor-pointer"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl my-auto cursor-default flex flex-col"
      >
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">Xác Nhận & Đặt Hàng</h2>
            <p className="text-xs text-slate-400 mt-0.5">Vui lòng điền địa chỉ giao hàng và chọn phương thức thanh toán</p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
            title="Đóng cửa sổ thanh toán (ESC)"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Customer info fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Họ và tên người nhận <span className="text-orange-500">*</span>
              </label>
              <input
                type="text"
                name="customer_name"
                placeholder="Ví dụ: Nguyễn Văn A"
                value={formData.customer_name}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Số điện thoại liên hệ <span className="text-orange-500">*</span>
              </label>
              <input
                type="tel"
                name="phone"
                placeholder="Ví dụ: 0988776655"
                value={formData.phone}
                onChange={handlePhoneChange}
                maxLength={11}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-800/80 border text-sm text-white placeholder-slate-500 focus:outline-none transition-all ${
                  phoneError 
                    ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500' 
                    : 'border-slate-700 focus:border-orange-500 focus:ring-1 focus:ring-orange-500'
                }`}
              />
              {phoneError && (
                <p className="text-[11px] text-red-400 flex items-center gap-1 font-medium mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {phoneError}
                </p>
              )}
            </div>

          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">
              Email nhận hóa đơn & bảo hành <span className="text-slate-500 font-normal">(Không bắt buộc)</span>
            </label>
            <input
              type="email"
              name="email"
              placeholder="email@example.com"
              value={formData.email}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
            />
          </div>

          {/* 3-Level Cascading Address Dropdowns: Tỉnh -> Huyện -> Xã */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider border-b border-slate-800/80 pb-2">
              <MapPin className="w-4 h-4" />
              <span>Địa Chỉ Giao Hàng Chi Tiết</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              
              {/* Dropdown 1: Tỉnh / Thành phố */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">
                  Tỉnh / Thành phố <span className="text-orange-500">*</span>
                </label>
                <select
                  value={selectedProvince}
                  onChange={(e) => setSelectedProvince(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-orange-500"
                >
                  {ALL_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>{prov}</option>
                  ))}
                </select>
              </div>

              {/* Dropdown 2: Quận / Huyện */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">
                  Quận / Huyện <span className="text-orange-500">*</span>
                </label>
                <select
                  value={selectedDistrict}
                  onChange={handleDistrictChange}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-orange-500"
                >
                  {availableDistricts.map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>

              {/* Dropdown 3: Phường / Xã */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">
                  Phường / Xã <span className="text-orange-500">*</span>
                </label>
                <select
                  value={selectedWard}
                  onChange={(e) => setSelectedWard(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-orange-500"
                >
                  {availableWards.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>

            </div>

            {/* Số nhà, ngõ ngách chi tiết */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-bold text-slate-300">
                Địa chỉ chi tiết (Số nhà, tên ngõ, đường, thôn/xóm) <span className="text-orange-500">*</span>
              </label>
              <input
                type="text"
                name="address_detail"
                placeholder="Ví dụ: Số 25 ngõ 12 đường Trần Phú, Khu phố 3"
                value={formData.address_detail}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
              />
            </div>

            {/* Địa chỉ tổng hợp hiển thị xem trước */}
            {formData.address_detail && (
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800/80 text-[11px] text-slate-400">
                <span className="text-slate-500 mr-1">Giao đến:</span>
                <span className="text-slate-200 font-medium">
                  {formData.address_detail.trim()}, {selectedWard}, {selectedDistrict}, {selectedProvince}
                </span>
              </div>
            )}

          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">
              Ghi chú đơn hàng <span className="text-slate-500 font-normal">(Thời gian nhận, dặn dò giao hàng)</span>
            </label>
            <input
              type="text"
              name="notes"
              placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi đến..."
              value={formData.notes}
              onChange={handleChange}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* Payment Method Selection */}
          <div className="space-y-3 pt-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
              Phương thức thanh toán <span className="text-orange-500">*</span>
            </label>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-3.5 rounded-2xl border cursor-pointer flex items-center gap-3 transition-all ${
                  formData.payment_method === 'cod'
                    ? 'bg-orange-500/10 border-orange-500 ring-1 ring-orange-500'
                    : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="cod"
                  checked={formData.payment_method === 'cod'}
                  onChange={handleChange}
                  className="hidden"
                />
                <Banknote className="w-5 h-5 text-orange-400 shrink-0" />
                <div className="text-left">
                  <div className="text-xs font-bold text-white">Thanh toán khi nhận (COD)</div>
                  <div className="text-[11px] text-slate-400">Kiểm tra giày trước khi trả tiền</div>
                </div>
              </label>

              <label
                className={`p-3.5 rounded-2xl border cursor-pointer flex items-center gap-3 transition-all ${
                  formData.payment_method === 'qr_transfer'
                    ? 'bg-emerald-500/10 border-emerald-500 ring-1 ring-emerald-500'
                    : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="qr_transfer"
                  checked={formData.payment_method === 'qr_transfer'}
                  onChange={handleChange}
                  className="hidden"
                />
                <CreditCard className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="text-left">
                  <div className="text-xs font-bold text-white">Chuyển khoản VietQR</div>
                  <div className="text-[11px] text-emerald-400 font-semibold">Tạo mã QR thanh toán tức thì 24/7</div>
                </div>
              </label>
            </div>

            {/* VietQR Live QR Code & Banking Details (Hiển thị trực tiếp ảnh mã QR) */}
            {formData.payment_method === 'qr_transfer' && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-950 border-2 border-emerald-500/50 space-y-4 animate-fadeIn">
                
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                    <QrCode className="w-4 h-4" />
                    <span>THÔNG TIN TÀI KHOẢN THỤ HƯỞNG MB BANK</span>
                  </div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                    Quét Mã VietQR 24/7
                  </span>
                </div>

                {/* 2 Cột: Bên trái là Ảnh QR Code, Bên phải là Thông tin ngân hàng */}
                <div className="flex flex-col sm:flex-row items-center gap-5">
                  
                  {/* Cột Trái: Ảnh QR Code Chuẩn VietQR */}
                  <div className="flex flex-col items-center shrink-0">
                    <div className="p-2.5 bg-white rounded-2xl border-2 border-emerald-500/60 shadow-xl">
                      <img
                        src={dynamicQrUrl}
                        alt="Mã QR thanh toán VietQR MB Bank"
                        className="w-44 h-44 object-contain rounded-lg"
                      />
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold mt-2 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Mở app Ngân hàng để quét
                    </span>
                  </div>

                  {/* Cột Phải: Chi tiết tài khoản & Nút sao chép */}
                  <div className="space-y-2 text-xs flex-1 w-full">
                    
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Ngân hàng thụ hưởng:</span>
                      <span className="font-bold text-white text-xs">{BANK_DETAILS.bank_name}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Chủ tài khoản:</span>
                      <span className="font-bold text-white text-xs uppercase">{BANK_DETAILS.account_holder}</span>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Số tài khoản:</span>
                        <span className="font-mono font-bold text-emerald-400 text-sm">{BANK_DETAILS.account_number}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(BANK_DETAILS.account_number, 'account')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                      >
                        {copiedAccount ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedAccount ? 'Đã chép' : 'Sao chép STK'}</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Số tiền thanh toán:</span>
                        <span className="font-mono font-bold text-orange-400 text-sm">{formatPrice(grandTotal)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(grandTotal.toString(), 'amount')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                      >
                        {copiedAmount ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedAmount ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Nội dung chuyển khoản:</span>
                        <span className="font-mono font-bold text-amber-300 text-xs">
                          {transferContent}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(transferContent, 'content')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                      >
                        {copiedContent ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedContent ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>

                  </div>

                </div>

                <div className="text-[11px] text-slate-400 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800 flex items-center gap-2">
                  <span className="text-emerald-400 font-bold shrink-0">Ghi chú:</span>
                  <span>Bạn có thể quét mã chuyển khoản ngay tại đây hoặc sau khi bấm Xác nhận đặt hàng. Đơn hàng sẽ được ghi nhận và tự động lưu trữ.</span>
                </div>

              </div>
            )}

          </div>

          {/* Foot size reminder if measured */}
          {measuredSize && (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Đơn hàng được lưu kèm số đo AI bàn chân: <strong>EU {measuredSize}</strong></span>
            </div>
          )}

          {/* Pricing summary */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Số lượng giày ({items.reduce((a, b) => a + b.quantity, 0)} đôi):</span>
              <span className="font-semibold text-slate-200">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Phí vận chuyển:</span>
              <span className={shippingFee === 0 ? 'text-emerald-400 font-bold' : 'text-slate-200'}>
                {shippingFee === 0 ? 'Miễn phí giao hàng' : formatPrice(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-black text-white pt-2 border-t border-slate-800">
              <span>Tổng thanh toán:</span>
              <span className="text-orange-400 text-lg">{formatPrice(grandTotal)}</span>
            </div>
          </div>

          {/* Submit button - Luôn active khi không trong tiến trình submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 px-6 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 hover:shadow-orange-500/35 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Đang xử lý tạo đơn hàng...</span>
              </>
            ) : (
              <span>Xác Nhận Đặt Hàng ({formatPrice(grandTotal)})</span>
            )}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Cam kết hàng Authentic 100% - Hỗ trợ kiểm tra hàng trước khi nhận</span>
          </div>

        </form>

      </div>
    </div>
  );
}
