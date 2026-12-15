import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, Upload, RefreshCw, Sparkles, CheckCircle2, AlertCircle, 
  ArrowRight, Ruler, HelpCircle, Image as ImageIcon, X, 
  SwitchCamera, CreditCard, Footprints, ShieldCheck, Check, Info, QrCode, Eye
} from 'lucide-react';
import { measureFootApi } from '../services/api';
import BrandLoader from './BrandLoader';
import { formatPrice } from '../data/mockData';

function RecommendationGroup({ title, products, emptyMessage }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      {products.length > 0 ? (
        <ul tabIndex={0} aria-label={title} className="flex gap-3 overflow-x-auto pb-2">
          {products.map((product) => (
            <li key={product.id} className="w-40 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {product.image && (
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  className="aspect-square w-full bg-slate-50 object-contain"
                />
              )}
              <div className="space-y-1 p-3">
                <p className="text-xs text-slate-500">{product.brand}</p>
                <p className="text-sm font-semibold text-slate-900">{product.name}</p>
                {product.price != null && (
                  <p className="text-sm font-bold text-orange-700">{formatPrice(product.price)}</p>
                )}
                <p className="text-xs text-slate-600">Còn size EU {product.available_eu}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">{emptyMessage}</p>
      )}
    </section>
  );
}

export default function FootScanner({ onApplySize, onBackToShop }) {
  // Flow steps: 
  // 'intro' (Bước 1: Chuẩn bị & xem ảnh mẫu)
  // 'capture' (Bước 2: Chụp ảnh từ Camera)
  // 'review' (Bước 3: Xem lại ảnh & Xác nhận)
  // 'result' (Bước 4: Kết quả đo size AI kèm ảnh chân của khách)
  const [step, setStep] = useState('intro');

  // Camera & Device states
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showSampleModal, setShowSampleModal] = useState(false);
  const [resultViewMode, setResultViewMode] = useState('captured'); // 'captured' | 'ai_analysis'
  const [actualFacingMode, setActualFacingMode] = useState('environment');

  const [facingMode, setFacingMode] = useState(() => {
    if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      return isMobile ? 'environment' : 'environment';
    }
    return 'environment';
  });
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [isMobileDevice, setIsMobileDevice] = useState(() => {
    if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;
    }
    return false;
  });

  // Capture & Data states
  const [capturedImage, setCapturedImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [analyzeError, setAnalyzeError] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const isStartingRef = useRef(false);
  const containerRef = useRef(null);

  // Cuộn êm màn hình lên vừa khít camera khi bấm bắt đầu chụp
  useEffect(() => {
    if (step === 'capture') {
      setTimeout(() => {
        containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [step]);

  // Phát hiện thiết bị di động
  useEffect(() => {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;
    setIsMobileDevice(isMobile);
  }, []);

  // Lắng nghe phím ESC để thoát nhanh về cửa hàng
  // Lắng nghe phím ESC để thoát nhanh, phím Space hoặc Enter để chụp ảnh tiện lợi trên laptop
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      } else if (step === 'capture' && (e.code === 'Space' || e.key === ' ' || e.key === 'Enter')) {
        if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
          e.preventDefault();
          if (cameraActive && !cameraError) {
            capturePhoto();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBackToShop, step, cameraActive, cameraError]);

  // Kiểm tra số lượng camera trên thiết bị
  useEffect(() => {
    async function checkDevices() {
      try {
        if (navigator.mediaDevices?.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          if (videoInputs.length > 1) {
            setHasMultipleCameras(true);
          }
        }
      } catch (err) {
        console.warn('Lỗi kiểm tra camera:', err);
      }
    }
    checkDevices();
  }, []);

  // Điều khiển Camera theo Step
  useEffect(() => {
    if (step === 'capture') {
      startCamera(facingMode);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [step, facingMode]);

  // Tắt camera và giải phóng tài nguyên triệt để
  const stopCamera = () => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      } catch (e) {
        console.warn('Lỗi giải phóng camera track:', e);
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch (e) {}
    }
    setCameraActive(false);
  };

  // Khởi động Camera với cơ chế phân định Cam Sau / Cam Trước chuẩn xác
  const startCamera = async (mode) => {
    isStartingRef.current = true;

    try {
      stopCamera();
      // Nhả tài nguyên phần cứng camera
      await new Promise((r) => setTimeout(r, 80));
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Trình duyệt chưa hỗ trợ camera trực tiếp. Bạn có thể chọn "Tải Ảnh Từ Máy" hoặc "Thử Nhanh Ảnh Mẫu".'
        );
        return;
      }

      const targetMode = mode || facingMode || 'environment';

      let videoDevices = [];
      try {
        if (navigator.mediaDevices?.enumerateDevices) {
          const allDevs = await navigator.mediaDevices.enumerateDevices();
          videoDevices = allDevs.filter((d) => d.kind === 'videoinput');
          if (videoDevices.length > 1) {
            setHasMultipleCameras(true);
          }
        }
      } catch (e) {
        console.warn('Lỗi enumerateDevices:', e);
      }

      // Phân loại thiết bị camera sau và trước theo nhãn
      const backDevices = videoDevices.filter((d) => 
        /back|rear|sau|environment|0\b|wide|main/i.test(d.label)
      );
      const frontDevices = videoDevices.filter((d) => 
        /front|trước|user|face|selfie|1\b/i.test(d.label)
      );

      const constraintsList = [];

      if (targetMode === 'environment') {
        // --- CẤU HÌNH CHO CAMERA SAU (REAR CAMERA) ---
        // 1. Thử deviceId xác định là camera sau
        for (const dev of backDevices) {
          constraintsList.push({
            video: {
              deviceId: { exact: dev.deviceId },
              width: { ideal: 1920 },
              height: { ideal: 1080 }
            },
            audio: false
          });
        }
        // 2. Exact environment (chuẩn WebRTC iOS Safari & Android Chrome)
        constraintsList.push({
          video: {
            facingMode: { exact: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        });
        // 3. Ideal environment (fallback an toàn)
        constraintsList.push({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        });
        // 4. Simple environment
        constraintsList.push({
          video: {
            facingMode: 'environment'
          },
          audio: false
        });
        // 5. Thử các deviceId còn lại không phải là front
        for (const dev of videoDevices) {
          if (!frontDevices.some((fd) => fd.deviceId === dev.deviceId) && !backDevices.some((bd) => bd.deviceId === dev.deviceId)) {
            constraintsList.push({
              video: { deviceId: { exact: dev.deviceId } },
              audio: false
            });
          }
        }
      } else {
        // --- CẤU HÌNH CHO CAMERA TRƯỚC (FRONT CAMERA) ---
        // 1. Thử deviceId xác định là camera trước
        for (const dev of frontDevices) {
          constraintsList.push({
            video: {
              deviceId: { exact: dev.deviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          });
        }
        // 2. Exact user
        constraintsList.push({
          video: {
            facingMode: { exact: 'user' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
        // 3. Ideal user
        constraintsList.push({
          video: {
            facingMode: { ideal: 'user' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
        // 4. Simple user
        constraintsList.push({
          video: {
            facingMode: 'user'
          },
          audio: false
        });
      }

      // Cuối cùng: Fallback mọi camera khả dụng
      constraintsList.push({
        video: true,
        audio: false
      });

      let lastError = null;

      for (const constraints of constraintsList) {
        let tempStream = null;
        try {
          tempStream = await navigator.mediaDevices.getUserMedia(constraints);
          streamRef.current = tempStream;

          // Xác định chính xác facingMode đang mở
          const activeTrack = tempStream.getVideoTracks()?.[0];
          let resolvedMode = targetMode;
          if (activeTrack && activeTrack.getSettings) {
            const settings = activeTrack.getSettings();
            if (settings.facingMode) {
              resolvedMode = settings.facingMode;
            }
          }
          setActualFacingMode(resolvedMode);

          if (videoRef.current) {
            videoRef.current.srcObject = tempStream;
            videoRef.current.setAttribute('playsinline', 'true');
            videoRef.current.setAttribute('webkit-playsinline', 'true');
            videoRef.current.muted = true;
            try {
              await videoRef.current.play();
            } catch (playErr) {
              console.warn('Video play warning:', playErr);
            }
          }

          setCameraActive(true);
          setCameraError(null);
          return;
        } catch (err) {
          lastError = err;
          if (tempStream) {
            try {
              tempStream.getTracks().forEach((track) => track.stop());
            } catch (e) {}
            tempStream = null;
          }
        }
      }

      console.error('Không thể truy cập camera:', lastError);
      if (lastError) {
        const isPermission = lastError.name === 'NotAllowedError' || lastError.name === 'PermissionDeniedError';
        const isBusy = lastError.name === 'NotReadableError' || lastError.name === 'TrackStartError';
        const isNotFound = lastError.name === 'NotFoundError' || lastError.name === 'DevicesNotFoundError';

        if (isPermission) {
          setCameraError(
            'Trình duyệt chưa được cấp quyền Camera. Vui lòng bấm vào biểu tượng ổ khóa trên thanh địa chỉ để Cho Phép (Allow), rồi bấm Thử Lại.'
          );
        } else if (isBusy) {
          setCameraError(
            'Camera đang bận hoặc đang được dùng bởi ứng dụng khác (Zoom, Zalo, Teams, hoặc tab khác).'
          );
        } else if (isNotFound) {
          setCameraError('Không tìm thấy thiết bị Camera khả dụng.');
        } else {
          setCameraError(`Không thể khởi động Camera (${lastError.name || 'Lỗi thiết bị'}).`);
        }
      }
      setCameraActive(false);
    } finally {
      isStartingRef.current = false;
    }
  };

  // Nút đóng X: dừng camera và quay về trang chủ
  const handleClose = () => {
    stopCamera();
    if (onBackToShop) {
      onBackToShop();
    }
  };

  // Chuyển đổi camera trước / sau mượt mà
  const handleToggleCamera = async (e) => {
    e?.stopPropagation();
    if (isStartingRef.current) return;
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    stopCamera();
    await new Promise((r) => setTimeout(r, 80));
    setFacingMode(nextMode);
  };

  // Chụp ảnh từ khung hình video hiện tại
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');

    // Chỉ lật gương khi dùng camera trước
    if (actualFacingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'foot_cccd_measurement.jpg', { type: 'image/jpeg' });
        const previewUrl = URL.createObjectURL(blob);
        setCapturedImage(previewUrl);
        setImageFile(file);
        stopCamera();
        setStep('review');
      }
    }, 'image/jpeg', 0.95);
  };

  // Tải ảnh từ thư viện thiết bị
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setCapturedImage(previewUrl);
      setImageFile(file);
      stopCamera();
      setStep('review');
    }
  };

  // Dùng ảnh mẫu chụp bàn chân kèm thẻ bên ngón út
  const useSampleImage = async () => {
    try {
      const sampleUrl = '/samples/foot_sample.jpg';
      setCapturedImage(sampleUrl);
      const res = await fetch(sampleUrl);
      const blob = await res.blob();
      const file = new File([blob], 'foot_sample.jpg', { type: 'image/jpeg' });
      setImageFile(file);
      stopCamera();
      setStep('review');
    } catch (err) {
      console.warn('Lỗi nạp ảnh mẫu:', err);
      const sampleUrl = '/samples/foot_sample.jpg';
      setCapturedImage(sampleUrl);
      setImageFile(new File(['sample'], 'foot_sample.jpg', { type: 'image/jpeg' }));
      stopCamera();
      setStep('review');
    }
  };

  // Chụp lại ảnh
  const handleRetake = () => {
    setCapturedImage(null);
    setImageFile(null);
    setScanResult(null);
    setAnalyzeError(null);
    setStep('capture');
  };

  // Gửi ảnh đo kích thước bằng AI
  const handleAnalyze = async () => {
    if (!imageFile && !capturedImage) return;
    setLoading(true);
    setAnalyzeError(null);
    try {
      const res = await measureFootApi(imageFile || 'sample');
      if (res?.success !== true) {
        setAnalyzeError(res?.error || res?.message || 'Không đo được bàn chân từ ảnh này. Vui lòng chụp lại.');
        return;
      }
      setScanResult(res);
      // Mặc định hiển thị ảnh bóc tách AI nếu có, hoặc ảnh chụp của khách
      if (res?.vis_image) {
        setResultViewMode('ai_analysis');
      } else {
        setResultViewMode('captured');
      }
      try {
        localStorage.setItem('nas_foot_measure', JSON.stringify(res));
      } catch (e) {}
      setStep('result');
    } catch (err) {
      console.error('Scan error:', err);
      setAnalyzeError('Không thể xử lý kết quả đo. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative max-w-4xl mx-auto ${step === 'capture' ? 'space-y-2' : 'space-y-5'} animate-fadeIn pb-8 select-none px-2 sm:px-0`}>
      
      {/* NÚT ĐÓNG "X" CỐ ĐỊNH Ở GÓC TRÊN */}
      <button
        type="button"
        onClick={handleClose}
        className="absolute top-0 right-0 sm:top-2 sm:right-2 z-50 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-300 shadow-md flex items-center justify-center transition-all active:scale-95 cursor-pointer"
        title="Quay lại cửa hàng (Phím ESC)"
        aria-label="Đóng camera đo size"
      >
        <X className="w-5 h-5 text-slate-700" />
      </button>

      {/* Header Tiêu Đề */}
      {step !== 'capture' ? (
        <div className="text-center space-y-1.5 pr-10 sm:pr-0">
          <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Đo Size Bàn Chân Tự Động Bằng Thẻ Chuẩn (CCCD / ATM)
          </h2>
        </div>
      ) : (
        <div className="flex items-center justify-between pr-10 sm:pr-12 py-0.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <h2 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight">
              Chụp Ảnh Bàn Chân Đo Size AI
            </h2>
            <span className="text-[11px] text-slate-500 hidden md:inline-block">
              (Nhấn phím <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-[10px] font-mono font-bold text-slate-700">Space</kbd> hoặc click nút tròn)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSampleModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            <Eye className="w-3.5 h-3.5 text-amber-600" />
            <span>Xem lại ảnh mẫu</span>
          </button>
        </div>
      )}

      {/* KHUNG XỬ LÝ CHÍNH */}
      <div className={`relative bg-white border border-slate-200 rounded-3xl ${step === 'capture' ? 'p-2 sm:p-3.5 space-y-2' : 'p-3.5 sm:p-7 space-y-5'} shadow-lg`}>
        
        {/* ========================================================================= */}
        {/* BƯỚC 1: MÀN HÌNH CHUẨN BỊ & ẢNH MẪU CHUẨN ĐỂ KHÁCH CHỤP THEO */}
        {/* ========================================================================= */}
        {step === 'intro' && (
          <div className="space-y-6 py-1">
            
            {/* THẺ ẢNH MẪU CHUẨN (SPOTLIGHT HERO) */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl p-4 sm:p-6 shadow-xl border border-slate-700 space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-b border-slate-700/80 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-orange-500/20 border border-orange-500/50 flex items-center justify-center text-orange-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-white">Ảnh Mẫu Chụp Chuẩn Để Bạn Làm Theo</h3>
                    <p className="text-[11px] text-slate-300">Đặt thẻ ID sát cạnh ngón chân út, chụp thẳng từ trên xuống 90°</p>
                  </div>
                </div>
              </div>

              {/* Khung hiển thị ảnh mẫu trực quan kèm chú thích */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                
                {/* Ảnh mẫu thực tế do user cung cấp */}
                <div className="md:col-span-5 relative rounded-xl overflow-hidden border-2 border-amber-400/60 bg-black max-h-[320px] flex items-center justify-center shadow-lg group">
                  <img 
                    src="/samples/foot_sample.jpg" 
                    alt="Ảnh mẫu chuẩn đo bàn chân"
                    className="w-full h-full object-contain max-h-[300px]"
                  />
                  
                  {/* Nhãn thẻ ID bên ngón út */}
                  <div className="absolute top-2 left-2 px-2 py-1 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black shadow-md flex items-center gap-1">
                    <CreditCard className="w-3 h-3 text-slate-950" />
                    <span>Thẻ ID bên ngón út</span>
                  </div>

                  {/* Nút xem phóng to ảnh mẫu */}
                  <button
                    type="button"
                    onClick={() => setShowSampleModal(true)}
                    className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-900 text-white text-[11px] font-bold border border-white/20 shadow-md flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                  >
                    <Eye className="w-3 h-3 text-orange-400" />
                    <span>Phóng to</span>
                  </button>
                </div>

                {/* 3 Quy tắc chụp đơn giản */}
                <div className="md:col-span-7 space-y-3 text-xs sm:text-sm">
                  
                  <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      1
                    </div>
                    <div>
                      <div className="font-bold text-amber-300 text-xs sm:text-sm">Chuẩn bị 1 thẻ kích thước chuẩn</div>
                      <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-relaxed">
                        Thẻ CCCD, Thẻ ATM ngân hàng hoặc Thẻ sinh viên (kích thước chuẩn quốc tế ID-1: 85.60 x 53.98mm).
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      2
                    </div>
                    <div>
                      <div className="font-bold text-emerald-300 text-xs sm:text-sm">Đặt thẻ sát mép ngoài ngón chân út</div>
                      <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-relaxed">
                        Đặt thẻ phẳng phiu sát mép ngoài bên <strong>ngón chân út</strong> như ảnh mẫu. Nền sàn phẳng, đủ ánh sáng, không để bóng che.
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-500/40 flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-blue-400/20 border border-blue-400/40 text-blue-300 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      3
                    </div>
                    <div>
                      <div className="font-bold text-blue-300 text-xs sm:text-sm">Chụp thẳng từ trên xuống 90°</div>
                      <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-relaxed">
                        Cầm điện thoại song song với sàn nhà, chụp thẳng góc bao trọn toàn bộ bàn chân và thẻ trong khung hình.
                      </p>
                    </div>
                  </div>

                </div>

              </div>
            </div>

            {/* Các Nút Hành Động Ở Bước Chuẩn Bị (Tối ưu ngón tay trên điện thoại) */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setStep('capture')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-base shadow-lg shadow-orange-500/25 transition-all cursor-pointer active:scale-95"
              >
                <Camera className="w-5 h-5" />
                <span>BẮT ĐẦU CHỤP ẢNH</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm border border-slate-200 transition-all cursor-pointer active:scale-95"
              >
                <Upload className="w-4 h-4 text-slate-600" />
                <span>Tải ảnh từ máy</span>
              </button>

              <button
                type="button"
                onClick={useSampleImage}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-4 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs sm:text-sm border border-amber-200 transition-all cursor-pointer active:scale-95"
                title="Dùng ngay ảnh mẫu chuẩn bên ngón út để đo thử"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Thử nhanh ảnh mẫu này</span>
              </button>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* BƯỚC 2: MÀN HÌNH CHỤP CAMERA - TỐI GIẢN DỄ DÙNG TRÊN LAPTOP & ĐIỆN THOẠI */}
        {/* ========================================================================= */}
        {step === 'capture' && (
          <div className="space-y-2">
            
            {/* Viewport Camera & Khung Định Vị Chuẩn */}
            <div className="relative w-full h-[54vh] sm:h-[60vh] max-h-[520px] min-h-[380px] bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-800 flex items-center justify-center shadow-2xl">
              
              {/* Luồng Video Camera Trực Tiếp */}
              <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${actualFacingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                />

                {/* OVERLAY ĐIỀU KHIỂN & KHUNG ĐỊNH VỊ CHUẨN TRÊN CAMERA */}
                {cameraActive && !cameraError && (
                  <div className="absolute inset-0 flex flex-col justify-between">
                    
                    {/* HÀNG TRÊN CÙNG: Trạng thái Camera & Đổi Camera (z-20) */}
                    <div className="p-2.5 sm:p-3 flex items-center justify-between gap-2 z-20 bg-gradient-to-b from-slate-950/85 via-slate-950/40 to-transparent">
                      <div className="px-2.5 py-1 rounded-full bg-slate-900/85 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-md">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span>{actualFacingMode === 'environment' ? 'Camera Sau (Chuẩn)' : 'Camera Trước'}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Nút Xem Ảnh Mẫu Nhanh */}
                        <button
                          type="button"
                          onClick={() => setShowSampleModal(true)}
                          className="px-2.5 py-1 rounded-full bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-[11px] font-black flex items-center gap-1 shadow-md transition-all active:scale-95 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ảnh Mẫu</span>
                        </button>

                        {/* Nút Đổi Camera */}
                        <button
                          type="button"
                          onClick={handleToggleCamera}
                          className="px-2.5 py-1 rounded-full bg-slate-900/85 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1.5 border border-white/20 shadow-md transition-all active:scale-95 cursor-pointer"
                          title="Đổi camera trước / sau"
                        >
                          <SwitchCamera className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-[11px]">{facingMode === 'environment' ? 'Đổi Cam Trước' : 'Đổi Cam Sau'}</span>
                        </button>
                      </div>
                    </div>

                    {/* KHUNG ĐỊNH VỊ GIỮA MÀN HÌNH: THẺ ID BÊN NGÓN ÚT */}
                    <div className="pointer-events-none flex items-center justify-center gap-3 sm:gap-7 my-auto px-2">
                      {/* Khung 1: Thẻ ID / CCCD */}
                      <div className="w-20 sm:w-28 h-30 sm:h-42 border-2 border-dashed border-amber-400 bg-amber-500/15 rounded-xl relative flex flex-col items-center justify-between p-1.5 sm:p-2 shadow-2xl backdrop-blur-2xs">
                        <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-amber-300"></div>
                        <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-amber-300"></div>
                        <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-amber-300"></div>
                        <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-amber-300"></div>

                        <span className="text-[8px] sm:text-[9px] font-black uppercase text-amber-300 bg-slate-950/90 px-1 py-0.5 rounded text-center leading-tight shadow-xs border border-amber-400/50">
                          THẺ ID
                        </span>

                        <CreditCard className="w-6 h-6 sm:w-7 sm:h-7 text-amber-400 animate-pulse" />

                        <span className="text-[8px] sm:text-[9px] font-bold text-amber-200 text-center bg-slate-950/80 px-1 py-0.5 rounded">
                          Bên ngón út
                        </span>
                      </div>

                      {/* Khung 2: Bàn Chân */}
                      <div className="w-24 sm:w-34 h-40 sm:h-52 border-2 border-dashed border-emerald-400 bg-emerald-500/15 rounded-t-full rounded-b-3xl relative flex flex-col items-center justify-between p-1.5 sm:p-2 shadow-2xl backdrop-blur-2xs">
                        <div className="absolute top-2 inset-x-2 h-0.5 bg-emerald-400/50"></div>
                        <div className="absolute bottom-2.5 inset-x-2 h-0.5 bg-emerald-400/70"></div>

                        <span className="text-[8px] sm:text-[9px] font-black uppercase text-emerald-300 bg-slate-950/90 px-1.5 py-0.5 rounded text-center shadow-xs border border-emerald-400/50">
                          BÀN CHÂN
                        </span>

                        <Footprints className="w-7 h-7 sm:w-8 sm:h-8 text-emerald-400 animate-pulse" />

                        <span className="text-[8px] sm:text-[9px] font-bold text-emerald-200 text-center bg-slate-950/80 px-1 py-0.5 rounded">
                          Ngón út cạnh thẻ
                        </span>
                      </div>
                    </div>

                    {/* THANH ĐIỀU KHIỂN CHỤP ẢNH TÍCH HỢP Ở ĐÁY KHUNG CAMERA (KHÔNG BAO GIỜ BỊ ẨN) */}
                    <div className="z-20 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent pt-3 pb-2 px-3 sm:px-6 flex flex-col items-center gap-1.5">
                      
                      {/* Dòng nhắc nhở vị trí thẻ */}
                      <div className="inline-block px-3 py-0.5 rounded-full bg-slate-900/90 border border-white/20 text-white text-[10px] sm:text-xs font-semibold shadow-md pointer-events-none">
                        Thẻ ID đặt bên ngón út • Chụp thẳng 90° từ trên xuống
                      </div>

                      {/* Các nút bấm: Quay lại - Nút Chụp Tròn - Tải ảnh */}
                      <div className="flex items-center justify-between w-full max-w-md mx-auto">
                        
                        {/* Nút Quay lại Bước Hướng Dẫn */}
                        <button
                          type="button"
                          onClick={() => setStep('intro')}
                          className="px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-white/90 text-xs font-bold border border-white/20 backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-md flex items-center gap-1"
                          title="Xem lại hướng dẫn chuẩn bị"
                        >
                          <span>← Hướng dẫn</span>
                        </button>

                        {/* NÚT TRÒN CHỤP ẢNH NỔI BẬT DỄ BẤM TRÊN ĐIỆN THOẠI & LAPTOP */}
                        <div className="flex flex-col items-center">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-white p-1 shadow-2xl transition-all hover:scale-105 active:scale-90 cursor-pointer flex items-center justify-center border-4 border-orange-500 animate-pulse hover:animate-none group"
                            title="Chụp ảnh bàn chân (Nhấn phím Space)"
                            aria-label="Chụp ảnh bàn chân"
                          >
                            <div className="w-full h-full rounded-full bg-gradient-to-tr from-orange-500 to-amber-500 group-hover:from-orange-600 group-hover:to-amber-600 flex items-center justify-center text-white shadow-inner">
                              <Camera className="w-7 h-7 sm:w-8 sm:h-8 text-white transition-transform group-hover:scale-110" />
                            </div>
                          </button>
                          <span className="text-[10px] text-white/80 font-medium mt-0.5 hidden sm:block">
                            Phím Space hoặc Click
                          </span>
                        </div>

                        {/* Nút Tải Ảnh Từ Máy */}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-white/90 text-xs font-bold border border-white/20 backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-md flex items-center gap-1.5"
                          title="Tải ảnh có sẵn từ máy"
                        >
                          <Upload className="w-3.5 h-3.5 text-amber-400" />
                          <span>Tải ảnh</span>
                        </button>

                      </div>
                    </div>

                  </div>
                )}
              </div>

              {/* OVERLAY KHI CAMERA CHƯA BẬT ĐƯỢC */}
              {cameraError && (
                <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-sm z-30 flex items-center justify-center p-4 text-center overflow-y-auto">
                  <div className="p-2 space-y-4 max-w-md w-full my-auto">
                    <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mx-auto">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    
                    <div>
                      <h4 className="text-base font-black text-white">Chưa Thể Mở Camera</h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {cameraError}
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="p-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Tải Ảnh Từ Máy</span>
                      </button>

                      <button
                        type="button"
                        onClick={useSampleImage}
                        className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-amber-500/40 flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>Thử Nhanh Ảnh Mẫu</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setStep('intro')}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-medium flex items-center gap-1 border border-slate-700 active:scale-95 cursor-pointer"
                      >
                        <span>← Hướng dẫn</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => startCamera(facingMode)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-medium flex items-center gap-1 border border-slate-700 active:scale-95 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Thử lại camera</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowQrModal(true)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-800 text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 border border-slate-700 active:scale-95 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Quét QR điện thoại</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>

          </div>
        )}
        {/* ========================================================================= */}
        {/* BƯỚC 3: XEM LẠI ẢNH VÀ XÁC NHẬN */}
        {/* ========================================================================= */}
        {step === 'review' && capturedImage && (
          <div className="space-y-4">
            
            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold text-slate-900">Xem Lại Ảnh Bàn Chân</h3>
              <p className="text-xs text-slate-500">
                Kiểm tra thẻ ID nằm bên ngón chân út và chụp rõ toàn bộ bàn chân
              </p>
            </div>

            {/* Khung hiển thị ảnh vừa chụp */}
            <div className="relative w-full aspect-[3/4] sm:aspect-[16/10] max-h-[460px] bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-200 flex items-center justify-center shadow-md">
              <img
                src={capturedImage}
                alt="Captured Foot Preview"
                className="w-full h-full object-contain"
              />

              <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-900/90 text-white text-xs font-bold flex items-center gap-1.5 border border-white/20 shadow-md">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ảnh đã sẵn sàng đo size</span>
              </div>
            </div>

            {analyzeError && (
              <div role="alert" className="max-w-xl mx-auto rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 sm:p-5 shadow-lg space-y-3 animate-fadeIn text-center">
                <div className="w-12 h-12 rounded-full bg-rose-100 border border-rose-300 flex items-center justify-center text-rose-600 mx-auto">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm sm:text-base font-black text-rose-900">
                    Không Thể Đo Được / Ảnh Không Phải Bàn Chân
                  </h4>
                  <p className="text-xs sm:text-sm text-rose-700 font-medium leading-relaxed">
                    {analyzeError}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Chụp Lại Bàn Chân</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSampleModal(true)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm border border-slate-300 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-orange-500" />
                    <span>Xem Ảnh Mẫu Chuẩn</span>
                  </button>
                  <button
                    type="button"
                    onClick={useSampleImage}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs sm:text-sm border border-amber-300 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>Thử Đo Bằng Ảnh Mẫu</span>
                  </button>
                </div>
              </div>
            )}

            {/* 2 NÚT BẤM: CHỤP LẠI & XÁC NHẬN ĐO SIZE */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleRetake}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm border border-slate-200 transition-all cursor-pointer active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Chụp Lại</span>
              </button>

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-sm shadow-md shadow-emerald-500/25 transition-all cursor-pointer active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>Xác Nhận & Đo Size</span>
              </button>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* HIỆU ỨNG LOADING THƯƠNG HIỆU KHI AI ĐANG PHÂN TÍCH */}
        {/* ========================================================================= */}
        {loading && (
          <BrandLoader 
            message="Đang tải dữ liệu NA SNEAKER - AI quét kích thước bàn chân..."
            subMessage="Khử nhiễu, nhận diện biên thẻ chuẩn CCCD/ATM và trích xuất độ dài thực tế..."
          />
        )}

        {/* ========================================================================= */}
        {/* BƯỚC 4: KẾT QUẢ ĐO & GỢI Ý SIZE TỐI GIẢN */}
        {/* ========================================================================= */}
        {step === 'result' && scanResult && !loading && (() => {
          const recommendedSize = Number(scanResult.recommended_size);
          const eu = recommendedSize || 38;
          const uk = scanResult.uk ?? (Math.round((0.7874 * eu - 25) * 2) / 2);
          const usMen = scanResult.us_men ?? Number((uk + 0.5).toFixed(1));
          const rawShape = (scanResult.foot_shape || '').replace(/\s*\([^)]*\)/g, '').trim();
          const recommendationsAvailable = scanResult.recommendations_available === true;

          return (
            <div className="p-4 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-sm animate-fadeIn">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">

                {/* CỘT TRÁI: KHUNG XEM ẢNH VỚI 2 TAB GỌN GÀNG */}
                <div className="lg:col-span-6 flex flex-col gap-2.5">
                  {scanResult.vis_image && (
                    <div className="inline-flex self-start p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setResultViewMode('captured')}
                        className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                          resultViewMode === 'captured'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Ảnh gốc
                      </button>
                      <button
                        type="button"
                        onClick={() => setResultViewMode('ai_analysis')}
                        className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                          resultViewMode === 'ai_analysis'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Ảnh đo
                      </button>
                    </div>
                  )}

                  <div className="w-full aspect-[4/3] max-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-slate-950 flex items-center justify-center">
                    <img
                      src={(resultViewMode === 'ai_analysis' && scanResult.vis_image) ? scanResult.vis_image : (capturedImage || '/samples/foot_sample.jpg')}
                      alt="Kết quả đo bàn chân"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                {/* CỘT PHẢI: KẾT QUẢ & HÀNH ĐỘNG */}
                <div className="lg:col-span-6 min-w-0 flex flex-col justify-between gap-4">
                  <div className="space-y-3.5">
                    {/* Thẻ Size chính */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white text-center space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400 block">
                        Cỡ giày khuyên dùng
                      </span>
                      <p className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                        EU {eu}
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-slate-300">
                        US {usMen} · UK {uk}
                      </p>
                    </div>

                    {/* 3 thông số cốt lõi trên 1 hàng ngang */}
                    <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-1 text-center">
                      <div className="px-2">
                        <span className="text-[11px] text-slate-500 block">Dài</span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900">
                          {scanResult.foot_length_cm} cm
                        </span>
                      </div>
                      <div className="px-2">
                        <span className="text-[11px] text-slate-500 block">Rộng</span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900">
                          {scanResult.foot_width_cm} cm
                        </span>
                      </div>
                      <div className="px-2">
                        <span className="text-[11px] text-slate-500 block">Dáng chân</span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900 truncate block" title={rawShape}>
                          {rawShape || 'Chưa rõ'}
                        </span>
                      </div>
                    </div>

                    {scanResult.heel_estimated ? (
                      <p className="text-[11px] text-amber-700 pt-0.5">
                        Lưu ý: Gót chân hơi khuất, chiều dài được ước lượng theo trục bàn chân.
                      </p>
                    ) : scanResult.warning && (
                      <p className="text-[11px] text-amber-700 pt-0.5">{scanResult.warning}</p>
                    )}
                  </div>

                  {/* Nút hành động chính + Đo lại */}
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onApplySize && onApplySize(eu)}
                      className="flex-1 py-3.5 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.99]"
                    >
                      <span>Xem giày còn size EU {eu}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStep('intro');
                        setCapturedImage(null);
                        setImageFile(null);
                        setScanResult(null);
                      }}
                      className="sm:w-auto w-full py-3.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition-colors cursor-pointer text-center shrink-0"
                    >
                      Đo lại
                    </button>
                  </div>
                </div>

              </div>
              <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
                {recommendationsAvailable ? (
                  <>
                    <RecommendationGroup
                      title="Giày phù hợp với dáng chân của bạn"
                      products={scanResult.recommended_products}
                      emptyMessage="Chưa có mẫu được xác nhận phù hợp với dáng chân và còn size đề xuất."
                    />
                    <RecommendationGroup
                      title="Sản phẩm đang bán có size phù hợp"
                      products={scanResult.unconfirmed_size_products}
                      emptyMessage="Chưa có mẫu còn size đề xuất đang chờ xác nhận dáng chân."
                    />
                  </>
                ) : (
                  <p className="text-sm text-slate-500">Hiện chưa thể tải gợi ý giày.</p>
                )}
              </div>
            </div>
          );
        })()}

      </div>

      {/* MODAL PHÓNG TO ẢNH MẪU CHUẨN KHI KHÁCH CẦN SOI CHI TIẾT */}
      {showSampleModal && (
        <div 
          className="fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
          onClick={() => setShowSampleModal(false)}
        >
          <div 
            className="bg-white rounded-3xl p-4 sm:p-6 max-w-lg w-full text-center space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-orange-500" />
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900">Ảnh Mẫu Chụp Chuẩn: Thẻ Bên Ngón Chân Út</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowSampleModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="rounded-2xl overflow-hidden border-2 border-slate-800 bg-slate-950 max-h-[380px] flex items-center justify-center shadow-inner">
              <img 
                src="/samples/foot_sample.jpg" 
                alt="Ảnh mẫu chụp chuẩn"
                className="w-full h-full object-contain max-h-[360px]"
              />
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-left space-y-1 text-xs text-amber-900">
              <div className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Quy tắc chuẩn khi chụp ảnh:</span>
              </div>
              <p>• Thẻ ID/CCCD đặt sát bên ngoài ngón chân út (như ảnh trên).</p>
              <p>• Bàn chân duỗi thẳng thoải mái, ngón út ở phía bên thẻ.</p>
              <p>• Cầm điện thoại thẳng góc từ trên xuống 90° để đo chuẩn xác nhất.</p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowSampleModal(false);
                setCapturedImage(null);
                setImageFile(null);
                setScanResult(null);
                setAnalyzeError(null);
                setCameraError(null);
                setStep('capture');
                startCamera(facingMode || 'environment');
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-sm sm:text-base shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>Đã hiểu, Bắt đầu chụp ngay</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal QR Code quét bằng điện thoại */}
      {showQrModal && (
        <div 
          className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div 
            className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-orange-500" />
                <h3 className="font-extrabold text-sm text-slate-900">Quét QR Mở Bằng Điện Thoại</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowQrModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <p className="text-xs text-slate-600 leading-relaxed">
              Dùng Camera hoặc Zalo quét mã này để mở giao diện đo bàn chân AI trên điện thoại:
            </p>

            <div className="w-52 h-52 mx-auto bg-slate-50 p-2.5 rounded-2xl border border-slate-200 flex items-center justify-center shadow-inner">
              <img 
                src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=https%3A%2F%2Fnasneaker.naot.me%2F%3Ftab%3Dscanner" 
                alt="QR Code đo size chân"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>

            <p className="text-[11px] text-emerald-800 font-medium bg-emerald-50 py-2 px-3 rounded-xl border border-emerald-200 leading-tight">
              ✨ Camera điện thoại chụp thẳng góc 90° từ trên xuống sàn nhà sẽ chuẩn và tiện lợi hơn máy tính!
            </p>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

    </div>
  );
}
