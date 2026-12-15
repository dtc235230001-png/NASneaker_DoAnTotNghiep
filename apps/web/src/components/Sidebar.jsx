import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Sparkles } from 'lucide-react';

// Brand SVGs
function NikeIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M21.707 5.293c-2.454 1.258-5.388 2.37-8.207 3.207-2.61.774-4.802 1.157-6.5.9-1.956-.296-2.906-1.39-2.906-2.9 0-.256.036-.51.107-.76-.328.536-.501 1.15-.501 1.76 0 2.21 2.015 4 4.5 4 1.632 0 3.654-.535 6.007-1.5 3.033-1.244 5.92-2.88 7.5-4.707z" />
    </svg>
  );
}

function AdidasIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M2.5 18h2.8l2.2-4.2H4.7L2.5 18zm5.2 0h2.8l3.6-7H11.3L7.7 18zm5.2 0h2.8L21 6.5h-2.8L12.9 18z" />
    </svg>
  );
}

function JordanIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zm2.8 4.2l-1.8 2.8 1.4 3.8 2.6-1.6 1.8 3.8h1.2l-2.4-5-2-1.4-.8-2.4zm-5.6 0l.8 2.4-2 1.4-2.4 5h1.2l1.8-3.8 2.6 1.6 1.4-3.8-1.8-2.8h-1.6zM11 13.8l-1.8 7.2h1.6l1.2-5.2 1.2 5.2h1.6L13 13.8h-2z" />
    </svg>
  );
}

function NewBalanceIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M4 17h3.5l1.5-3.5H5.8L7 10.5h4.2l1.3-3H6L4 17zm7.5 0h3.2c1.8 0 3.3-1.2 3.3-3 0-1.1-.6-2.1-1.6-2.6.7-.4 1.2-1.2 1.2-2.1 0-1.5-1.2-2.8-2.9-2.8h-4.7L8.5 17h3zm1.6-7.8h1.8c.7 0 1.2.4 1.2 1 0 .6-.5 1-1.2 1h-1.8V9.2zm-.8 3.8h2.1c.8 0 1.4.5 1.4 1.1s-.6 1.1-1.4 1.1h-2.1V13z" />
    </svg>
  );
}

function ConverseIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <polygon points="12,6.5 13.6,10.5 18,10.8 14.6,13.6 15.6,18 12,15.6 8.4,18 9.4,13.6 6,10.8 10.4,10.5" fill="currentColor" />
    </svg>
  );
}

function VansIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M3 8.5h6.5l2.8 7.2L15 8.5h6v2.2h-4.2l-3.2 8.3h-2.5L7.2 11H5v6H3V8.5z" />
    </svg>
  );
}

function AsicsIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 4c-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm-1.5 12.5c-2.2 0-3.8-1.5-3.8-3.5 0-2.2 1.8-3.5 4.5-3.8l2-.2v-.8c0-1-.8-1.5-2-1.5-1 0-1.8.4-2.2 1l-1.2-1c.8-1 2-1.5 3.5-1.5 2.2 0 3.8 1.2 3.8 3v5.8h-1.8v-1.2c-.7.9-1.6 1.5-2.8 1.5zm.5-1.8c1.2 0 2.2-.6 2.2-1.6v-1.2l-1.6.2c-1.6.2-2.5.8-2.5 1.8 0 .8.8 1.3 1.9 1.3z" />
    </svg>
  );
}

function BalenciagaIcon({ className = "w-5 h-5" }) {
  return (
    <span className={`font-black text-xs tracking-tighter ${className} inline-flex items-center justify-center`}>
      BB
    </span>
  );
}

function PumaIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M19.5 7.5c-1 0-2 .4-2.6 1.1L15 11l-2.5-1.5c-.8-.5-1.8-.5-2.6 0L5.5 12.2l-2-1.7-.8 1 2.8 2.4c.5.4 1.1.6 1.7.6s1.2-.2 1.7-.6l3.5-2.2 1.8 1.1c.5.3 1.1.5 1.7.5.8 0 1.5-.3 2.1-.8l2.6-2.6c.4-.4.6-.9.6-1.4 0-1.1-.9-2-2-2z" />
    </svg>
  );
}

function ReebokIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M4 15.5l10-7h6v2.5l-9 6H4v-1.5zm0-7h6l10 7v2.5l-10-7H4V8.5z" />
    </svg>
  );
}

export default function Sidebar({ 
  selectedBrand = 'all', 
  onSelectBrand,
  onOpenNews,
  onOpenScanner,
  onExploreShop
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const brandCategories = [
    { id: 'all', name: 'Tất cả thương hiệu', shortName: 'Tất cả', icon: Sparkles },
    { id: 'Adidas', name: 'Giày Adidas', shortName: 'Adidas', icon: AdidasIcon },
    { id: 'Nike', name: 'Giày Nike', shortName: 'Nike', icon: NikeIcon },
    { id: 'Jordan', name: 'Giày Jordan', shortName: 'Jordan', icon: JordanIcon },
    { id: 'New Balance', name: 'Giày New Balance', shortName: 'New Balance', icon: NewBalanceIcon },
    { id: 'Converse', name: 'Giày Converse', shortName: 'Converse', icon: ConverseIcon },
    { id: 'Vans', name: 'Giày Vans', shortName: 'Vans', icon: VansIcon },
    { id: 'Asics', name: 'Giày Asics', shortName: 'Asics', icon: AsicsIcon },
    { id: 'Balenciaga', name: 'Giày Balenciaga', shortName: 'Balenciaga', icon: BalenciagaIcon },
    { id: 'Puma', name: 'Giày Puma', shortName: 'Puma', icon: PumaIcon },
    { id: 'Reebok', name: 'Giày Reebok', shortName: 'Reebok', icon: ReebokIcon },
  ];

  const handleBrandClick = (brandId) => {
    if (onSelectBrand) {
      onSelectBrand(brandId);
    }
    setMobileExpanded(false);
    const catalog = document.getElementById('sneaker-catalog');
    if (catalog) {
      catalog.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <aside className="w-full lg:w-[270px] shrink-0">
      {/* MOBILE / TABLET (< lg): Thanh cuộn ngang 1 hàng gọn nhẹ + tùy chọn mở lưới nhanh */}
      <div className="lg:hidden bg-white border border-slate-200 shadow-xs rounded-xl p-2 space-y-2">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            {brandCategories.map((brand) => {
              const Icon = brand.icon;
              const isSelected = selectedBrand.toLowerCase() === brand.id.toLowerCase();

              return (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => handleBrandClick(brand.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#2B4D72] text-white border-[#2B4D72] shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-slate-600'}`} />
                  <span>{brand.shortName}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#203D5E] text-white text-[11px] font-bold cursor-pointer"
            title={mobileExpanded ? 'Thu gọn danh mục' : 'Mở nhanh tất cả hãng'}
          >
            <span>{mobileExpanded ? 'Thu gọn' : 'Tất cả'}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${mobileExpanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {mobileExpanded && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1 border-t border-slate-100">
            {brandCategories.map((brand) => {
              const Icon = brand.icon;
              const isSelected = selectedBrand.toLowerCase() === brand.id.toLowerCase();

              return (
                <button
                  key={`grid-${brand.id}`}
                  type="button"
                  onClick={() => handleBrandClick(brand.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 border transition-all cursor-pointer text-left ${
                    isSelected
                      ? 'bg-blue-50 text-[#1E3A5F] border-[#2B4D72] font-bold'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{brand.shortName}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* DESKTOP (>= lg): Menu dọc 270px truyền thống */}
      <div className="hidden lg:block bg-white border border-slate-200 shadow-xs rounded-xl overflow-hidden">
        
        {/* Header Danh mục hãng */}
        <div className="bg-[#2B4D72] text-white px-4 py-3 flex items-center justify-between border-b border-[#23405F]">
          <span className="font-extrabold text-xs uppercase tracking-wider">
            DANH MỤC THƯƠNG HIỆU
          </span>
        </div>

        {/* List of brands */}
        <div className="divide-y divide-slate-100">
          {brandCategories.map((brand) => {
            const Icon = brand.icon;
            const isSelected = selectedBrand.toLowerCase() === brand.id.toLowerCase();

            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => handleBrandClick(brand.id)}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between transition-all group cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/80 text-[#1E3A5F] font-semibold border-l-4 border-[#1E3A5F]'
                    : 'text-slate-800 font-medium hover:bg-slate-50 hover:text-[#1E3A5F]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 transition-colors ${
                    isSelected ? 'text-[#1E3A5F]' : 'text-slate-700 group-hover:text-[#1E3A5F]'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs truncate tracking-tight">
                    {brand.name}
                  </span>
                </div>

                <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  isSelected ? 'text-[#1E3A5F] translate-x-0.5' : 'text-slate-400 group-hover:text-slate-600'
                }`} />
              </button>
            );
          })}
        </div>

      </div>

    </aside>
  );
}
