import React from 'react';

export default function Logo({ size = 'md', className = '', showSubtitle = true, theme = 'light', onClick }) {
  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl sm:text-[26px]'
  };

  const isDark = theme === 'dark';

  return (
    <div 
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`flex flex-col text-left group cursor-pointer select-none transition-transform active:scale-95 ${className}`}
      title="NNA SNEAKER - Trang chủ"
    >
      {/* Brand Typography - NNA SNEAKER */}
      <div className="flex items-center tracking-tight leading-none">
        <span className={`font-black ${textSizes[size] || textSizes.md} tracking-wider leading-none flex items-center`}>
          <span className="text-orange-500 font-black mr-1.5 drop-shadow-xs">NNA</span>
          <span className={`${isDark ? 'text-white' : 'text-slate-900'} font-extrabold tracking-wider`}>
            SNEAKER
          </span>
        </span>
      </div>
      {showSubtitle && (
        <span className={`text-[9px] sm:text-[9.5px] tracking-[0.24em] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-1 leading-none`}>
          SNEAKER CHẤT
        </span>
      )}
    </div>
  );
}
