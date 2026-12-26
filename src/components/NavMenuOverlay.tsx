import { ArrowRight, X } from 'lucide-react';
import {
  BRAND_ASSETS,
  FILTER_TABS,
  NAV_ITEMS,
  PRODUCTS,
  type CategoryFilter,
  type Product,
} from '../data/catalog';

interface NavMenuOverlayProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onSelectCategory: (cat: CategoryFilter) => void;
  onOpenProduct: (product: Product) => void;
  onSocialClick: (channel: string) => void;
}

export function NavMenuOverlay({
  open,
  onClose,
  onNavigate,
  onSelectCategory,
  onOpenProduct,
  onSocialClick,
}: NavMenuOverlayProps) {
  if (!open) return null;
  const featured = PRODUCTS.find((p) => p.id === 'aster-blouse');

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#49372F] text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Navigasi situs"
    >
      <div className="shell-container flex items-center justify-between border-b border-white/10 px-5 py-5 sm:px-8 sm:py-6">
        <div className="flex items-center gap-2 text-xl font-semibold tracking-[0.14em]">
          <img
            src={BRAND_ASSETS.logo}
            alt="Logo LOCAPOLA"
            referrerPolicy="no-referrer"
            className="brand-logo-light h-7 w-7 object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <span className="brand-wordmark">LOCAPOLA</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/24 px-4.5 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-white/88 transition-colors hover:border-white hover:bg-white/10 hover:text-white"
        >
          <span>Tutup</span>
          <X className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      </div>

      <nav className="shell-container flex flex-1 flex-col justify-center px-5 py-8 sm:px-8 sm:py-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <ul className="flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate(item.id);
                  }}
                  className="group flex w-full items-center gap-4 border-b border-white/8 py-2.5 text-left transition-colors hover:border-white/28"
                >
                  <span className="tabular-price min-w-[1.75rem] text-sm font-medium text-white/42 transition-colors group-hover:text-[#B98583]">
                    {item.idx}
                  </span>
                  <span className="font-editorial text-[2.25rem] font-semibold leading-[1.12] tracking-[-0.01em] text-white/82 transition-all duration-200 group-hover:translate-x-1.5 group-hover:text-white sm:text-[3.25rem]">
                    {item.label}
                  </span>
                  <ArrowRight
                    className="ml-auto h-5 w-5 -translate-x-2 text-[#B98583] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                    strokeWidth={1.8}
                  />
                </button>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-6 rounded-[1.5rem] border border-white/12 bg-white/5 p-6">
            <div>
              <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/56">
                Jelajahi Kategori
              </div>
              <div className="flex flex-wrap gap-2">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectCategory(tab.id);
                    }}
                    className="rounded-full border border-white/20 bg-white/6 px-3.5 py-1.5 text-xs font-medium text-white/88 transition-colors hover:border-white hover:bg-white hover:text-[#49372F]"
                  >
                    {tab.id === 'All' ? 'Semua Produk' : tab.id}
                  </button>
                ))}
              </div>
            </div>

            {featured && (
              <div>
                <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/56">
                  Produk Unggulan
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProduct(featured);
                  }}
                  className="flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-white/6 p-3.5 text-left transition-colors hover:border-white/26 hover:bg-white/12"
                >
                  <img
                    src={featured.img}
                    alt={featured.name}
                    referrerPolicy="no-referrer"
                    className="h-[5.25rem] w-[4.25rem] shrink-0 rounded-xl object-cover object-[center_18%]"
                    onError={(e) => {
                      e.currentTarget.style.opacity = '0';
                    }}
                  />
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#B98583]">
                      Katalog Resmi • 5 Warna
                    </div>
                    <div className="font-editorial mt-0.5 text-xl font-semibold text-white">
                      {featured.name}
                    </div>
                    <div className="tabular-price mt-0.5 text-[13px] text-white/72">
                      Rp150.000 • Lihat Detail →
                    </div>
                  </div>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-white/62">
              <span>Pakaian Wanita Kontemporer</span>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => onSocialClick('instagram')}
                  className="font-medium text-white/82 hover:text-white hover:underline"
                >
                  Instagram
                </button>
                <button
                  type="button"
                  onClick={() => onSocialClick('tiktok')}
                  className="font-medium text-white/82 hover:text-white hover:underline"
                >
                  TikTok
                </button>
                <button
                  type="button"
                  onClick={() => onSocialClick('whatsapp')}
                  className="font-medium text-white/82 hover:text-white hover:underline"
                >
                  WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </div>
  );
}
