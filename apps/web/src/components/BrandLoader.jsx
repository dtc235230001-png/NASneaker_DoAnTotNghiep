import React from 'react';
import Logo from './Logo';

export default function BrandLoader({ 
  message = 'Đang tải dữ liệu NA SNEAKER...', 
  subMessage = 'Vui lòng chờ trong giây lát...',
  fullScreen = false 
}) {
  const content = (
    <div className="flex flex-col items-center justify-center p-8 text-center space-y-4 select-none">
      
      {/* Outer Spinning Ring with Breathing Logo inside */}
      <div className="relative w-24 h-24 flex items-center justify-center">
        
        {/* Spinning Loader Border */}
        <div className="absolute inset-0 rounded-full border-4 border-slate-200 border-t-[#F97316] border-r-[#F97316]/60 animate-spin"></div>
        
        {/* Soft Ambient Glow */}
        <div className="absolute inset-2 rounded-full bg-orange-500/10 animate-pulse"></div>

        {/* Breathing NA Monogram Logo in Center */}
        <div className="relative z-10 w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center p-2 shadow-md animate-pulse">
          <svg 
            viewBox="0 0 40 40" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="loaderGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#F97316" />
              </linearGradient>
            </defs>
            <path d="M 6 32 L 6 8 L 12 8 L 12 32 Z" fill="#FFFFFF" />
            <path d="M 12 10 L 22 26 L 22 8 L 28 8 L 28 32 L 22 32 L 12 16 L 12 32 L 6 32 Z" fill="url(#loaderGrad)" />
            <path d="M 28 14 L 34 32 L 28 32 Z" fill="#FFFFFF" opacity="0.9" />
            <path d="M 16 23 L 31 23 L 29 20 L 16 20 Z" fill="#F97316" />
          </svg>
        </div>

      </div>

      {/* Brand Typography & Loading Text */}
      <div className="space-y-1">
        <h4 className="text-sm font-black text-slate-900 tracking-wide">
          {message}
        </h4>
        {subMessage && (
          <p className="text-xs text-slate-500 font-medium">
            {subMessage}
          </p>
        )}
      </div>

    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 backdrop-blur-md animate-fadeIn">
        {content}
      </div>
    );
  }

  return content;
}
