import { useMemo, useState, type RefObject } from 'react';
import {
  FILTER_TABS,
  PRODUCTS,
  formatRp,
  type CategoryFilter,
  type Product,
  type SortMode,
} from '../data/catalog';

interface ProductCatalogProps {
  activeCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCatalog({
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  searchInputRef,
  onOpenProduct,
  onQuickAdd,
}: ProductCatalogProps) {
  const [sortMode, setSortMode] = useState<SortMode>('featured');

  const filteredProducts = useMemo(() => {
    let list =
      activeCategory === 'All'
        ? [...PRODUCTS]
        : PRODUCTS.filter((p) => p.category === activeCategory);

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.variants.some((v) => v.toLowerCase().includes(q))
      );
    }

    if (sortMode === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (sortMode === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (sortMode === 'newest')
      list.sort((a, b) => (b.newArrival ? 1 : 0) - (a.newArrival ? 1 : 0));
    else list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

    return list;
  }, [activeCategory, searchQuery, sortMode]);

  return (
    <section id="shop" className="bg-[#F7F4EF]">
      <div className="shell-container px-5 pb-20 pt-12 sm:px-8 lg:pb-28">
        <div className="mb-10 flex flex-col justify-between gap-3.5 md:flex-row md:items-end">
          <h2 className="font-editorial text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-[#49372F] sm:text-[3.125rem]">
            KATALOG PRODUK
          </h2>
          <p className="max-w-[38ch] text-[15px] leading-[1.55] text-[#49372F]/72">
            12 koleksi resmi LOCAPOLA. Klik produk mana saja untuk melihat ukuran, warna, dan
            detail lengkapnya.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter produk berdasarkan kategori"
          >
            {FILTER_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCategoryChange(tab.id)}
                  className={`whitespace-nowrap shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium transition-all duration-200 ${
                    active
                      ? 'border-[#49372F] bg-[#49372F] text-white'
                      : 'border-[#E2D9CE] bg-white text-[#49372F]/80 hover:border-[#49372F] hover:text-[#49372F]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex w-full flex-wrap items-center gap-3 md:w-auto">
            <label htmlFor="shopSearchInput" className="sr-only">
              Cari produk
            </label>
            <input
              ref={searchInputRef}
              id="shopSearchInput"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari nama produk..."
              className="h-10 min-w-[12rem] flex-1 border border-[#E2D9CE] bg-white px-3.5 text-[13px] text-[#49372F] placeholder:text-[#7C7169] focus:border-[#49372F] focus:outline-none md:flex-initial"
            />
            <label htmlFor="shopSortSelect" className="sr-only">
              Urutkan produk
            </label>
            <select
              id="shopSortSelect"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="h-10 cursor-pointer border border-[#E2D9CE] bg-white px-3.5 text-[13px] text-[#49372F] focus:border-[#49372F] focus:outline-none"
            >
              <option value="featured">Urutkan: Unggulan</option>
              <option value="price-asc">Harga: Terendah</option>
              <option value="price-desc">Harga: Tertinggi</option>
              <option value="newest">Terbaru</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full border border-[#E2D9CE] bg-white px-6 py-16 text-center">
              <h3 className="font-editorial mb-2 text-[1.75rem] text-[#49372F]">
                Produk tidak ditemukan
              </h3>
              <p className="mb-5 text-sm text-[#7C7169]">
                Tidak ada produk yang cocok dengan kata kunci atau kategori yang dipilih.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onCategoryChange('All');
                }}
                className="rounded-full bg-[#49372F] px-7 py-3 text-[13px] font-medium text-white transition-colors hover:bg-[#252321]"
              >
                Tampilkan Semua Produk
              </button>
            </div>
          ) : (
            filteredProducts.map((p) => {
              const variantSummary =
                p.variants.length > 1
                  ? `${p.variants.length} warna: ${p.variants.slice(0, 3).join(', ')}${
                      p.variants.length > 3 ? '…' : ''
                    }`
                  : p.variants[0] || p.sizes[0];

              return (
                <article
                  key={p.id}
                  className="group flex flex-col overflow-hidden rounded-[1.25rem] border border-[#E2D9CE] bg-[#E8DED2] transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_16px_32px_rgba(73,55,47,0.08)]"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-[#E8DED2]">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(p)}
                      aria-label={`Lihat detail ${p.name}`}
                      className="block h-full w-full text-left"
                    >
                      {p.img ? (
                        <>
                          <img
                            src={p.img}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="h-full w-full object-cover object-[center_20%] transition-transform duration-500 ease-out group-hover:scale-105"
                            onError={(e) => {
                              e.currentTarget.style.opacity = '0';
                            }}
                          />
                          {p.imgBack && (
                            <img
                              src={p.imgBack}
                              alt={`${p.name} tampilan lain`}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_20%] opacity-0 transition-all duration-300 ease-out group-hover:scale-105 group-hover:opacity-100"
                              onError={(e) => {
                                e.currentTarget.style.opacity = '0';
                              }}
                            />
                          )}
                        </>
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#E8DED2] p-6 text-center">
                          <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#7C7169]">
                            {p.category}
                          </span>
                          <span className="font-editorial text-[1.45rem] font-medium leading-[1.15] text-[#49372F]">
                            {p.name}
                          </span>
                          <span className="text-[11.5px] text-[#7C7169]">Katalog Resmi 2027</span>
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenProduct(p)}
                      className="absolute bottom-3.5 right-3.5 z-10 rounded-full border border-[#E2D9CE] bg-white/92 px-3.5 py-1.5 text-xs font-semibold text-[#49372F] backdrop-blur-sm transition-colors duration-200 hover:border-[#49372F] hover:bg-[#49372F] hover:text-white"
                    >
                      LIHAT DETAIL
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col gap-1.5 bg-white p-4.5">
                    <span className="text-xs font-medium text-[#7C7169]">
                      {p.category} • {p.sizes[0]}
                    </span>
                    <h3 className="text-base font-semibold tracking-[-0.01em] text-[#49372F]">
                      <button
                        type="button"
                        onClick={() => onOpenProduct(p)}
                        className="text-left hover:underline"
                      >
                        {p.name}
                      </button>
                    </h3>
                    {p.variants.length > 0 && (
                      <div className="mt-0.5 flex items-center gap-1.5" aria-label="Pilihan warna">
                        {p.variants.map((v) => (
                          <span
                            key={v}
                            title={v}
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#252321]/25"
                            style={{ backgroundColor: p.swatchColors[v] || '#E8DED2' }}
                          />
                        ))}
                      </div>
                    )}
                    <p className="text-xs leading-[1.4] text-[#7C7169]">{variantSummary}</p>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3.5">
                      <span className="tabular-price text-[15px] font-semibold text-[#49372F]">
                        {formatRp(p.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(p)}
                        className="whitespace-nowrap shrink-0 rounded-full bg-[#49372F] px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-200 hover:bg-[#B98583]"
                      >
                        TAMBAH KE TAS
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
