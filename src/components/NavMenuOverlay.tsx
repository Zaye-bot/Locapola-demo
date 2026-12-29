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
  if (!open) return null;
  const featured = products.find((p) => p.id === 'aster-blouse');

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Navigasi situs">
      <button
        type="button"
        aria-label="Tutup menu"
        onClick={onClose}
        className="absolute inset-0 bg-graphite/60 backdrop-blur-sm"
      />
      <div
        className="absolute right-0 top-0 h-full w-[88%] max-w-md overflow-y-auto bg-graphite text-chalk shadow-2xl sm:w-[70%]"
      >
      <div className="shell-container flex items-center justify-between border-b border-chalk/10 px-5 py-5 sm:px-8 sm:py-6">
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
          className="inline-flex items-center gap-1.5 rounded-full border border-chalk/24 px-4.5 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-chalk/88 transition-colors hover:border-chalk hover:bg-chalk/10 hover:text-chalk"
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
                <a
                  href={sectionHref(item.id)}
                  onClick={(event) => {
                    event.preventDefault();
                    onClose();
                    onNavigate(item.id);
                  }}
                  className="group flex w-full items-center gap-4 border-b border-chalk/8 py-2.5 text-left transition-colors hover:border-chalk/28"
                >
                  <span className="tabular-price min-w-[1.75rem] text-sm font-medium text-chalk/42 transition-colors group-hover:text-pumice">
                    {item.idx}
                  </span>
                  <span className="font-editorial text-[2.25rem] font-semibold leading-[1.12] tracking-[-0.01em] text-chalk/82 transition-all duration-200 group-hover:translate-x-1.5 group-hover:text-chalk sm:text-[3.25rem]">
                    {item.label}
                  </span>
                  <ArrowRight
                    className="ml-auto h-5 w-5 -translate-x-2 text-pumice opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                    strokeWidth={1.8}
                  />
                </a>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-6 rounded-[1.5rem] border border-chalk/12 bg-chalk/5 p-6">
            <div>
              <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-chalk/58">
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
                    className="rounded-full border border-chalk/20 bg-chalk/6 px-3.5 py-1.5 text-xs font-medium text-chalk/88 transition-colors hover:border-chalk hover:bg-pumice hover:text-graphite"
                  >
                    {tab.id === 'All' ? 'Semua Produk' : tab.id}
                  </a>
                ))}
              </div>
            </div>

            {featured && (
              <div>
                <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-chalk/58">
                  Produk Unggulan
                </div>
                <a
                  href={productPath(featured.id)}
                  onClick={(event) => {
                    event.preventDefault();
                    onClose();
                    onOpenProduct(featured);
                  }}
                  className="flex w-full items-center gap-4 rounded-2xl border border-chalk/10 bg-chalk/6 p-3.5 text-left transition-colors hover:border-chalk/26 hover:bg-pumice/12"
                >
                  <img
                    src={featured.img}
                    alt={featured.imageAlts?.[featured.img] || featured.name}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="h-[5.25rem] w-[4.25rem] shrink-0 rounded-xl object-cover object-[center_18%]"
                    onError={(e) => {
                      e.currentTarget.style.opacity = '0';
                    }}
                  />
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-pumice">
                      Katalog Resmi{featured.variants.length > 0 ? ` • ${featured.variants.length} warna` : ''}
                    </div>
                    <div className="font-editorial mt-0.5 text-xl font-semibold text-chalk">
                      {featured.name}
                    </div>
                    <div className="tabular-price mt-0.5 text-[13px] text-chalk/72">
                      {formatRp(featured.price)} • Lihat Detail →
                    </div>
                  </div>
                </a>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-chalk/10 pt-3 text-xs text-chalk/62">
              <span>Pakaian Wanita Kontemporer</span>
              <div className="flex flex-wrap gap-4">
                {SOCIAL_LINKS.map((link) => (
                  <a
                    key={link.id}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-chalk/82 hover:text-chalk hover:underline"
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
