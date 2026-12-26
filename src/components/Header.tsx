import { useEffect, useState } from 'react';
import { Menu, Search, ShoppingBag } from 'lucide-react';
import { BRAND_ASSETS, NAV_ITEMS } from '../data/catalog';

interface HeaderProps {
  bagCount: number;
  activeSection: string;
  onNavigate: (id: string) => void;
  onSearchClick: () => void;
  onOpenBag: () => void;
  onOpenMenu: () => void;
}

export function Header({
  bagCount,
  activeSection,
  onNavigate,
  onSearchClick,
  onOpenBag,
  onOpenMenu,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <div
        className="relative z-50 bg-[#49372F] px-4 py-2 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-white"
        role="region"
        aria-label="Informasi promosi"
      >
        KOLEKSI TERBARU 2027 • BELI 2 DISKON RP10.000 • BELI 3 DISKON RP20.000
      </div>

      <header
        id="siteHeader"
        className={`sticky top-0 z-40 transition-colors duration-300 ${
          scrolled
            ? 'border-b border-[#E2D9CE]/85 bg-[#F7F4EF]/88 backdrop-blur-md'
            : 'border-b border-transparent bg-[#F7F5F0]/95'
        }`}
      >
        <div className="shell-container flex items-center justify-between gap-4 px-5 py-3.5 sm:px-8 sm:py-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex shrink-0 items-center gap-2.5 text-[#49372F] transition-transform duration-200 hover:scale-[1.02]"
          >
            <img
              src={BRAND_ASSETS.logo}
              alt="Logo LOCAPOLA"
              referrerPolicy="no-referrer"
              className="h-7 w-7 shrink-0 object-contain sm:h-8 sm:w-8"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <span className="brand-wordmark whitespace-nowrap text-xl sm:text-[1.375rem]">
              LOCAPOLA
            </span>
          </button>

          <nav className="hidden lg:flex" aria-label="Navigasi utama">
            <ul className="flex items-center gap-8 text-sm font-medium">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:opacity-100 ${
                        isActive
                          ? 'font-semibold text-[#49372F] opacity-100'
                          : 'text-[#252321] opacity-80'
                      }`}
                    >
                      {item.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onSearchClick}
              aria-label="Cari produk"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2D9CE] bg-[#F7F4EF]/85 px-3 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#252321] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#49372F] hover:bg-white sm:px-3.5"
            >
              <Search className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span className="hidden whitespace-nowrap sm:inline">Cari</span>
            </button>

            <button
              type="button"
              onClick={onOpenBag}
              aria-label="Buka tas belanja"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2D9CE] bg-[#F7F4EF]/85 px-3 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#252321] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#49372F] hover:bg-white sm:px-3.5"
            >
              <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span className="hidden whitespace-nowrap sm:inline">Tas</span>
              <span
                className={`tabular-price grid h-5 min-w-[1.25rem] place-items-center rounded-full px-1 text-[11px] text-white transition-colors ${
                  bagCount > 0 ? 'bg-[#B98583]' : 'bg-[#49372F]'
                }`}
              >
                {bagCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Buka menu navigasi"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#49372F]/20 bg-[#49372F] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#362822] sm:px-4"
            >
              <Menu className="h-3.5 w-3.5" strokeWidth={2} />
              <span className="hidden whitespace-nowrap sm:inline">Menu</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
