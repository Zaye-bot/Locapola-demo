import { useRef } from 'react';
import { ArrowRight, X } from 'lucide-react';
import {
  BRAND_ASSETS,
  FILTER_TABS,
  NAV_ITEMS,
  PRODUCTS,
  SOCIAL_LINKS,
  formatRp,
  type CategoryFilter,
  type Product,
} from '../data/catalog';
import { categoryPath, productPath, sectionHref } from '../lib/routes';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { useExitPresence } from '../hooks/useExitPresence';
import { ProductImage } from './ProductImage';

interface NavMenuOverlayProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onSelectCategory: (cat: CategoryFilter) => void;
  onOpenProduct: (product: Product) => void;
  products?: Product[];
}

export function NavMenuOverlay({
  open,
  onClose,
  onNavigate,
  onSelectCategory,
  onOpenProduct,
  products = PRODUCTS,
}: NavMenuOverlayProps) {
  const mounted = useExitPresence(open);
  const drawerRef = useRef<HTMLDivElement>(null);
  useDialogFocus(open && mounted, drawerRef, onClose);

  if (!mounted) return null;
  const featured = products.find((product) => product.id === 'aster-blouse');

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={`motion-backdrop fixed inset-0 z-50 flex justify-end bg-transparent ${open ? '' : 'motion-exit pointer-events-none'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Navigasi situs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={drawerRef}
        id="site-menu"
        tabIndex={-1}
        className={`motion-drawer nav-side-drawer flex h-full w-full max-w-[28rem] flex-col overflow-y-auto overscroll-contain bg-graphite text-chalk shadow-[-20px_0_50px_rgba(41,39,35,0.18)] ${open ? '' : 'motion-exit'}`}
      >
        <div className="shell-container flex shrink-0 items-center justify-between border-b border-chalk/10 px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex items-center gap-2 text-xl font-semibold tracking-[0.14em]">
            <img
              src={BRAND_ASSETS.logo}
              alt="Logo LOCAPOLA"
              referrerPolicy="no-referrer"
              className="brand-logo-light h-7 w-7 object-contain"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <span className="brand-wordmark">LOCAPOLA</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu navigasi"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-chalk/24 px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-chalk transition-colors hover:border-chalk hover:bg-chalk/10"
          >
            <span>Tutup</span>
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <nav className="shell-container flex flex-1 flex-col justify-center px-5 py-8 sm:px-8 sm:py-10" aria-label="Menu navigasi">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            <ul className="flex flex-col gap-0.5">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={sectionHref(item.id)}
                    onClick={(event) => {
                      event.preventDefault();
                      onClose();
                      onNavigate(item.id);
                    }}
                    className="group flex w-full items-center gap-4 border-b border-chalk/10 py-3 text-left transition-colors hover:border-chalk/28"
                  >
                    <span className="tabular-price min-w-[1.75rem] text-sm font-medium text-chalk/50 transition-colors group-hover:text-pumice">
                      {item.idx}
                    </span>
                    <span className="font-editorial text-[2.25rem] font-semibold leading-[1.12] tracking-[-0.01em] text-chalk/85 transition-all duration-200 group-hover:translate-x-1.5 group-hover:text-chalk sm:text-[3.25rem]">
                      {item.label}
                    </span>
                    <ArrowRight
                      className="ml-auto h-5 w-5 shrink-0 text-pumice opacity-70 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100"
                      strokeWidth={1.8}
                    />
                  </a>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-6 rounded-[1.5rem] border border-chalk/12 bg-chalk/5 p-5 sm:p-6">
              <div>
                <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-chalk/65">
                  Jelajahi Kategori
                </div>
                <div className="flex flex-wrap gap-2">
                  {FILTER_TABS.map((tab) => (
                    <a
                      key={tab.id}
                      href={tab.id === 'All' ? sectionHref('shop') : categoryPath(tab.id)}
                      onClick={(event) => {
                        event.preventDefault();
                        onClose();
                        onSelectCategory(tab.id);
                      }}
                      className="inline-flex min-h-10 items-center rounded-full border border-chalk/20 bg-chalk/5 px-3.5 py-1.5 text-xs font-medium text-chalk/90 transition-colors hover:border-chalk hover:bg-pumice hover:text-graphite"
                    >
                      {tab.id === 'All' ? 'Semua Produk' : tab.id}
                    </a>
                  ))}
                </div>
              </div>

              {featured && (
                <div>
                  <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-chalk/65">
                    Produk Unggulan
                  </div>
                  <a
                    href={productPath(featured.id)}
                    onClick={(event) => {
                      event.preventDefault();
                      onClose();
                      onOpenProduct(featured);
                    }}
                    className="flex w-full items-center gap-4 rounded-2xl border border-chalk/10 bg-chalk/5 p-3.5 text-left transition-colors hover:border-chalk/26 hover:bg-pumice/12"
                  >
                    <ProductImage
                      src={featured.img}
                      alt={featured.imageAlts?.[featured.img] || featured.name}
                      fallbackLabel={`Foto ${featured.name} belum tersedia`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-[5.25rem] w-[4.25rem] shrink-0 rounded-xl object-cover object-[center_18%]"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-pumice">
                        Katalog Resmi{featured.variants.length > 0 ? ` • ${featured.variants.length} warna` : ''}
                      </div>
                      <div className="font-editorial mt-0.5 text-xl font-semibold text-chalk">
                        {featured.name}
                      </div>
                      <div className="tabular-price mt-0.5 text-[13px] text-chalk/75">
                        {formatRp(featured.price)} • Lihat Detail →
                      </div>
                    </div>
                  </a>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-chalk/10 pt-3 text-xs text-chalk/70">
                <span>Pakaian Wanita Kontemporer</span>
                <div className="flex flex-wrap gap-4">
                  {SOCIAL_LINKS.map((link) => (
                    <a
                      key={link.id}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-chalk/85 hover:text-chalk hover:underline"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </nav>
      </div>
    </div>
  );
}
