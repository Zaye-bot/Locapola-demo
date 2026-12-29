import { Heart } from 'lucide-react';
import { useEffect, useMemo, useState, type RefObject } from 'react';
import {
  formatRp,
  type CategoryFilter,
  type Product,
  type SortMode,
} from '../data/catalog';
import { categoryPath, productPath, sectionHref } from '../lib/routes';

interface ProductCatalogProps {
  products: Product[];
  activeCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const WISHLIST_KEY = 'locapola_wishlist_v1';

function loadWishlist(): Set<string> {
  try {
    const raw = window.localStorage.getItem(WISHLIST_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00:00';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function FlashSaleBadge({ endsAt }: { endsAt: string }) {
  const now = useNow();
  const remaining = new Date(endsAt).getTime() - now;
  if (remaining <= 0) return null;
  return (
    <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-none bg-ink px-2.5 py-1 text-[10.5px] font-medium text-on-ink">
      <span>Promo</span>
      <span className="tabular-nums">{formatCountdown(remaining)}</span>
    </span>
  );
}

function ProductCard({
  product,
  onOpenProduct,
  onQuickAdd,
  wishlisted,
  onToggleWishlist,
}: {
  product: Product;
  onOpenProduct: (p: Product) => void;
  onQuickAdd: (p: Product) => void;
  wishlisted: boolean;
  onToggleWishlist: (id: string) => void;
}) {
  const hasDiscount =
    typeof product.originalPrice === 'number' &&
    product.originalPrice > product.price;
  const hasPromo =
    typeof product.promoEndsAt === 'string' && product.promoEndsAt.length > 0;

  const subtitle =
    product.variants.length > 0
      ? product.variants.slice(0, 2).join(', ') +
        (product.variants.length > 2 ? '…' : '')
      : product.sizes[0] || product.category;

  return (
    <article className="motion-card group flex flex-col overflow-hidden border border-line bg-card">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface">
        <a
          href={productPath(product.id)}
          onClick={(event) => {
            event.preventDefault();
            onOpenProduct(product);
          }}
          aria-label={`Lihat detail ${product.name}`}
          className="block h-full w-full"
        >
          {product.img ? (
            <img
              src={product.img}
              alt={product.imageAlts?.[product.img] || product.name}
              width={400}
              height={500}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-[center_20%] transition-transform duration-500 ease-out group-hover:scale-105"
              onError={(e) => {
                e.currentTarget.style.opacity = '0';
              }}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
                {product.category}
              </span>
              <span className="font-editorial text-[1.45rem] font-medium leading-[1.15] text-ink">
                {product.name}
              </span>
            </div>
          )}
        </a>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={wishlisted ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
          aria-pressed={wishlisted}
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-none bg-card/90 text-ink transition-colors hover:bg-card"
        >
          <Heart
            className="h-4 w-4"
            strokeWidth={1.8}
            fill={wishlisted ? 'currentColor' : 'none'}
          />
        </button>

        {hasPromo && (
          <FlashSaleBadge endsAt={product.promoEndsAt as string} />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="text-base font-semibold leading-tight text-ink">
          <a
            href={productPath(product.id)}
            onClick={(event) => {
              event.preventDefault();
              onOpenProduct(product);
            }}
            className="transition-colors hover:text-plum"
          >
            {product.name}
          </a>
        </h3>
        <p className="text-xs leading-[1.4] text-muted">{subtitle}</p>

        {hasDiscount ? (
          <div className="mt-1.5 flex flex-col gap-0.5">
            <span className="tabular-price text-base font-semibold text-[#A84540]">
              {formatRp(product.price)}
            </span>
            <div className="flex items-center gap-2">
              <span className="tabular-price text-xs text-muted line-through">
                {formatRp(product.originalPrice as number)}
              </span>
              {typeof product.discountPercent === 'number' && (
                <span className="rounded bg-[#A84540]/10 px-1.5 py-0.5 text-[10.5px] font-medium text-[#A84540]">
                  -{product.discountPercent}%
                </span>
              )}
            </div>
          </div>
        ) : (
          <span className="tabular-price mt-1.5 text-base font-semibold text-ink">
            {formatRp(product.price)}
          </span>
        )}

        <button
          type="button"
          onClick={() => onQuickAdd(product)}
          className="motion-button mt-2.5 w-full rounded-none border border-ink bg-card px-3 py-2 text-sm text-ink transition-colors hover:bg-ink hover:text-on-ink"
        >
          Pesan
        </button>
      </div>
    </article>
  );
}

export function ProductCatalog({
  products,
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  searchInputRef,
  onOpenProduct,
  onQuickAdd,
}: ProductCatalogProps) {
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [wishlist, setWishlist] = useState<Set<string>>(() => loadWishlist());

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify([...wishlist]));
    } catch {
      // ignore
    }
  }, [wishlist]);

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const tabs = useMemo(() => {
    const tops = products.filter((p) => p.category === 'Tops').length;
    const outer = products.filter((p) => p.category === 'Outerwear').length;
    const bottoms = products.filter((p) => p.category === 'Bottoms').length;
    return [
      { id: 'All' as const, label: 'Semua Produk' },
      { id: 'Tops' as const, label: `Tops (${tops})` },
      { id: 'Outerwear' as const, label: `Outerwear (${outer})` },
      { id: 'Bottoms' as const, label: `Bottoms (${bottoms})` },
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list =
      activeCategory === 'All'
        ? [...products]
        : products.filter((p) => p.category === activeCategory);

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
  }, [products, activeCategory, searchQuery, sortMode]);

  return (
    <section id="shop" className="bg-background">
      <div className="shell-container px-5 pb-20 pt-12 sm:px-8 lg:pb-28">
        <div className="mb-8 flex flex-col justify-between gap-3.5 md:flex-row md:items-end">
          <h2 className="font-editorial text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[3.125rem]">
            Belanja
          </h2>
          <p className="max-w-[38ch] text-[15px] leading-[1.55] text-ink/72">
            {products.length} produk LOCAPOLA. Pilih produk untuk melihat warna,
            ukuran, dan detail yang tersedia.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter produk berdasarkan kategori"
          >
            {tabs.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <a
                  key={tab.id}
                  href={tab.id === 'All' ? sectionHref('shop') : categoryPath(tab.id)}
                  role="tab"
                  aria-selected={active}
                  onClick={(event) => {
                    event.preventDefault();
                    onCategoryChange(tab.id);
                  }}
                  className={`whitespace-nowrap shrink-0 rounded-none border px-4 py-2 text-[13px] transition-all duration-200 ${
                    active
                      ? 'border-ink bg-ink text-on-ink'
                      : 'border-line bg-card text-ink/80 hover:border-ink hover:text-ink'
                  }`}
                >
                  {tab.label}
                </a>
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
              className="field-control min-w-[12rem] w-full flex-1 md:w-auto md:flex-initial"
            />
            <label htmlFor="shopSortSelect" className="sr-only">
              Urutkan produk
            </label>
            <select
              id="shopSortSelect"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="field-control w-full cursor-pointer sm:w-auto"
            >
              <option value="featured">Urutkan: Unggulan</option>
              <option value="price-asc">Harga: Terendah</option>
              <option value="price-desc">Harga: Tertinggi</option>
              <option value="newest">Terbaru</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full border border-line bg-card px-6 py-16 text-center">
              <h3 className="font-editorial mb-2 text-[1.75rem] text-ink">
                Produk tidak ditemukan
              </h3>
              <p className="mb-5 text-sm text-muted">
                Tidak ada produk yang cocok dengan kata kunci atau kategori yang
                dipilih.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onCategoryChange('All');
                }}
                className="rounded-none bg-ink px-7 py-3 text-[13px] font-medium text-on-ink transition-colors hover:bg-ink-deep"
              >
                Tampilkan Semua Produk
              </button>
            </div>
          ) : (
            filteredProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onOpenProduct={onOpenProduct}
                onQuickAdd={onQuickAdd}
                wishlisted={wishlist.has(p.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}