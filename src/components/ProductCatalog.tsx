import { Check, ChevronDown, Heart, Search } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import {
  formatRp,
  type CategoryFilter,
  type Product,
  type SortMode,
} from '../data/catalog';
import { productPath } from '../lib/routes';
import { ProductImage } from './ProductImage';
import { ProductMeta } from './ProductMeta';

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

interface FilterDropdownOption<T extends string> {
  value: T;
  label: string;
}

const SORT_OPTIONS: FilterDropdownOption<SortMode>[] = [
  { value: 'featured', label: 'Urutkan: Unggulan' },
  { value: 'price-asc', label: 'Harga: Terendah' },
  { value: 'price-desc', label: 'Harga: Tertinggi' },
  { value: 'newest', label: 'Terbaru' },
];

function FilterDropdown<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: FilterDropdownOption<T>[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const selectedOption = options[selectedIndex] ?? options[0];

  const openMenu = (index = selectedIndex) => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const menuHeight = Math.min(options.length * 44 + 12, 288);
      const spaceBelow = window.innerHeight - rect.bottom;
      setPlacement(
        spaceBelow < menuHeight && rect.top > spaceBelow ? 'top' : 'bottom'
      );
    }
    setActiveIndex(index);
    setOpen(true);
  };

  const closeMenu = (returnFocus = false) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const selectOption = (index: number) => {
    const option = options[index];
    if (option) {
      onChange(option.value);
      setActiveIndex(index);
    }
    closeMenu(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document
      .getElementById(`${id}-option-${activeIndex}`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, id]);

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const { key } = event;
    if (!open) {
      if (
        key === 'ArrowDown' ||
        key === 'ArrowUp' ||
        key === 'Enter' ||
        key === ' '
      ) {
        event.preventDefault();
        openMenu(key === 'ArrowUp' ? options.length - 1 : selectedIndex);
      }
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(options.length - 1, index + 1));
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
    } else if (key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (key === 'End') {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      selectOption(activeIndex);
    } else if (key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    } else if (key === 'Tab') {
      closeMenu();
    }
  };

  return (
    <div ref={rootRef} className="relative w-full min-w-0 sm:w-auto">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-listbox` : undefined}
        aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={onTriggerKeyDown}
        className={`flex h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border bg-card px-3.5 text-left text-sm text-ink transition-colors duration-150 hover:bg-surface ${
          open ? 'border-ink' : 'border-line'
        }`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : ''}
        </span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.5}
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label={label}
          data-placement={placement}
          className={`filter-dropdown-menu absolute left-0 z-50 max-h-72 w-max min-w-full max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-xl border border-line bg-card py-1.5 shadow-[0_12px_28px_rgba(41,39,35,0.12)] ${
            placement === 'top'
              ? 'bottom-[calc(100%+0.375rem)]'
              : 'top-[calc(100%+0.375rem)]'
          }`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return (
              <li
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOption(index)}
                className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-sm text-ink transition-colors duration-100 ${
                  isActive
                    ? 'bg-surface'
                    : isSelected
                      ? 'bg-surface/60'
                      : ''
                } ${isSelected ? 'font-semibold' : ''}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <Check
                    aria-hidden="true"
                    strokeWidth={1.8}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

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
          <ProductImage
            src={product.img}
            alt={product.imageAlts?.[product.img] || product.name}
            fallbackLabel={`Foto ${product.name} belum tersedia`}
            width={400}
            height={500}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover object-[center_20%] transition-transform duration-500 ease-out group-hover:scale-105"
          />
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
        <ProductMeta availability={product.availability} className="mt-1" />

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
        </div>

        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <FilterDropdown
              id="shopCategorySelect"
              label="Filter kategori produk"
              value={activeCategory}
              options={tabs.map((tab) => ({
                value: tab.id,
                label:
                  tab.id === 'All'
                    ? 'Kategori: Semua'
                    : `Kategori: ${tab.label}`,
              }))}
              onChange={onCategoryChange}
            />
            <FilterDropdown
              id="shopSortSelect"
              label="Urutkan produk"
              value={sortMode}
              options={SORT_OPTIONS}
              onChange={setSortMode}
            />
          </div>

          <div className="relative w-full lg:w-72">
            <label htmlFor="shopSearchInput" className="sr-only">
              Cari produk
            </label>
            <Search
              aria-hidden="true"
              strokeWidth={1.5}
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <input
              ref={searchInputRef}
              id="shopSearchInput"
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Cari nama produk..."
              className="field-control search-control w-full"
            />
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