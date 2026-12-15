import React, { useEffect, useState } from 'react';
import { Flame, AlertCircle } from 'lucide-react';
import { authService } from '../services/api';
import { syncAuthTokenFromUrl } from '../App';

export default function Login({ error, onLoginSuccess }) {
  const [errorMessage, setErrorMessage] = useState(() => {
    if (error === 'forbidden') return 'forbidden';
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('error');
    }
    return null;
  });

  useEffect(() => {
    if (error) {
      setErrorMessage(error);
    }
  }, [error]);

  useEffect(() => {
    // Tự động kiểm tra và lưu token nếu được redirect về từ Google OAuth
    const res = syncAuthTokenFromUrl();
    if (res?.error) {
      setErrorMessage(res.error);
      return;
    }
    if (authService.isAuthenticated() && onLoginSuccess) {
      onLoginSuccess();
    }
  }, [onLoginSuccess]);

  const isForbidden = errorMessage === 'forbidden';
  const isMissingGoogle = errorMessage === 'missing_google_client_id';

  return (
    <div className="min-h-screen bg-slate-800 flex flex-col justify-center items-center px-4 py-8 antialiased select-none font-sans">
      {/* Card dọc bo tròn mềm mại chuẩn thiết kế */}
      <div className="w-full max-w-[380px] bg-white rounded-[36px] shadow-2xl overflow-hidden flex flex-col relative">
        {/* Nửa trên của Card: mảng cong dạng vòm mềm mại (rounded-b-[48px]) gradient xanh emerald/teal */}
        <div className="relative bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-800 pt-10 pb-12 px-6 text-center rounded-b-[48px] overflow-hidden shadow-inner">
          {/* Họa tiết trang trí mờ trong nền vòm xanh */}
          <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/10 pointer-events-none" />
          <div className="absolute top-1/2 -left-12 w-28 h-28 rounded-full bg-teal-400/10 pointer-events-none" />

          {/* Logo hình tròn nền trắng nổi bật ở giữa */}
          <div className="relative z-10 mx-auto w-16 h-16 rounded-full bg-white shadow-xl flex items-center justify-center mb-3 ring-4 ring-white/20">
            <Flame className="w-8 h-8 text-emerald-700 fill-emerald-600" />
          </div>

          {/* Tiêu đề NA SNEAKER và dòng chữ nhỏ Admin Management */}
          <div className="relative z-10">
            <h2 className="text-xl font-extrabold text-white tracking-wider uppercase">
              NA SNEAKER
            </h2>
            <p className="text-xs text-emerald-100/90 font-medium tracking-widest uppercase mt-0.5">
              Admin Management
            </p>
          </div>
        </div>

        {/* Nửa dưới: Thân form */}
        <div className="px-7 pt-8 pb-10 flex-1 flex flex-col justify-between relative">
          <div>
            {/* Tiêu đề welcome in đậm & phụ đề tiếng Việt ngắn gọn */}
            <div className="text-center mb-6">
              <h3 className="text-2xl font-black text-emerald-900 tracking-tight lowercase">
                welcome
              </h3>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                Đăng nhập vào hệ thống quản trị để tiếp tục
              </p>
            </div>

            {/* Cảnh báo khi bị từ chối quyền quản trị Google */}
            {isForbidden && (
              <div className="mb-5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 text-left">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <p className="font-semibold text-rose-800">Từ chối truy cập</p>
                  <p className="mt-0.5 text-rose-600 leading-relaxed text-[11px]">
                    Tài khoản Google này không có quyền quản trị. Chỉ duy nhất email quản trị được cấp quyền (<span className="font-mono font-medium text-rose-800">ntnanh0505@gmail.com</span>) mới có thể đăng nhập.
                  </p>
                </div>
              </div>
            )}

            {/* Cảnh báo khi máy chủ chưa cấu hình Google OAuth Client */}
            {isMissingGoogle && (
              <div className="mb-5 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5 text-left">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <p className="font-semibold text-amber-900">Chưa cấu hình Google Client ID</p>
                  <p className="mt-0.5 text-amber-700 leading-relaxed text-[11px]">
                    Vui lòng cung cấp GOOGLE_CLIENT_ID trong file <span className="font-mono text-amber-900">apps/api/.env</span>.
                  </p>
                </div>
              </div>
            )}

            {/* DUY NHẤT một nút Đăng nhập với Google chuẩn nhận diện thương hiệu */}
            <a
              href="https://nasneaker.naot.me/api/auth/google?from=admin"
              className="w-full flex items-center justify-center gap-3 px-5 py-3.5 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-full shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer active:scale-[0.98]"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Đăng nhập với Google</span>
            </a>
          </div>

          {/* Họa tiết cong mềm mại ở góc dưới trái (giống ảnh mẫu) */}
          <div className="absolute -bottom-10 -left-10 w-24 h-24 rounded-full bg-emerald-700/10 pointer-events-none" />
        </div>
      </div>

      {/* Dòng chữ bản quyền dưới chân */}
      <p className="text-xs text-slate-400 text-center mt-6">
        © 2026 NaSneaker. All rights reserved.
      </p>
    </div>
  );
}
