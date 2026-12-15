import React from 'react';
import { RefreshCw, Plus } from 'lucide-react';
import { authService } from '../services/api';

export default function Header({ title, subtitle, onRefresh, onAddProduct, showAddProduct }) {
  const user = authService.getUser();
  const displayName = user.name && user.name !== 'Quản Trị Viên Google' && user.name !== 'Admin' 
    ? user.name 
    : 'Nguyễn Thị Ngọc Ánh';

  const getInitials = (name) => {
    if (!name) return 'NA';
    const words = name.trim().split(/\s+/);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-8 py-3.5 flex items-center justify-between">
      <div>
        <h1 className="text-lg font-semibold text-slate-900 tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Nút + Thêm sản phẩm màu tối giản đặt gọn gàng ở góc phải */}
        {showAddProduct && onAddProduct && (
          <button
            onClick={onAddProduct}
            type="button"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>+ Thêm sản phẩm</span>
          </button>
        )}

        {/* Nút làm mới dữ liệu tối giản */}
        {onRefresh && (
          <button
            onClick={onRefresh}
            type="button"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors border border-slate-200 cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Avatar người dùng tối giản */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center justify-center">
            {getInitials(displayName)}
          </div>
          <span className="hidden sm:inline text-xs font-medium text-slate-700">
            {displayName}
          </span>
        </div>
      </div>
    </header>
  );
}
