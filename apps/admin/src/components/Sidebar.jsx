import React from 'react';
import { 
  Package, 
  ShoppingCart, 
  Scan, 
  ExternalLink, 
  LogOut, 
  Flame,
  MessageSquare
} from 'lucide-react';
import { authService } from '../services/api';

export default function Sidebar({ activeTab, setActiveTab, productCount, orderCount, chatCount, onLogout }) {
  const user = authService.getUser();
  const displayName = user.name && user.name !== 'Quản Trị Viên Google' && user.name !== 'Admin' 
    ? user.name 
    : 'Nguyễn Thị Ngọc Ánh';
  const displayEmail = user.email && user.email !== 'admin@nasneaker.vn'
    ? user.email 
    : 'ntnanh0505@gmail.com';

  const getInitials = (name) => {
    if (!name) return 'NA';
    const words = name.trim().split(/\s+/);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  };

  const navItems = [
    {
      id: 'products',
      label: 'Sản phẩm',
      icon: Package,
      count: productCount
    },
    {
      id: 'orders',
      label: 'Đơn hàng',
      icon: ShoppingCart,
      count: orderCount
    },
    {
      id: 'ai_history',
      label: 'Lịch sử đo size',
      icon: Scan
    },
    {
      id: 'chats',
      label: 'Tin nhắn tư vấn',
      icon: MessageSquare,
      count: chatCount
    }
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col h-screen sticky top-0 shrink-0 select-none">
      {/* 1. Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-orange-400">
          <Flame className="w-4 h-4" />
        </div>
        <div>
          <div className="font-semibold text-sm text-white tracking-tight">NA SNEAKER</div>
          <div className="text-[11px] text-slate-400">Admin Dashboard</div>
        </div>
      </div>

      {/* 2. Navigation Menu */}
      <div className="flex-1 py-4 px-3 space-y-1">
        <div className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Quản lý
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                isActive
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.count !== undefined && item.count > 0 && (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-semibold border border-slate-700/60">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Footer Account Area */}
      <div className="p-4 border-t border-slate-800 space-y-3">
        {/* User preview */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-semibold text-slate-200 shrink-0">
              {getInitials(displayName)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-200 truncate">{displayName}</div>
              <div className="text-[11px] text-slate-400 truncate font-mono">{displayEmail}</div>
            </div>
          </div>
          <button
            onClick={onLogout}
            type="button"
            className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer rounded-md hover:bg-slate-800"
            title="Đăng xuất"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Client link */}
        <div className="pt-2 border-t border-slate-800/80">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors inline-flex items-center gap-1.5 font-normal"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Xem trang khách hàng</span>
          </a>
        </div>
      </div>
    </aside>
  );
}
