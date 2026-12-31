import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, Ruler } from 'lucide-react';
import { findProductVariant, formatIdr, formatRp, type Product } from '../data/catalog';
import { Breadcrumb } from '../components/Breadcrumb';
import { categoryPath, productPath } from '../lib/routes';
import {
  canShowProductDetailBack,
  getProductDetailImage,
  isGenericDetailImageFallback,
  type ProductDetailView,
} from '../lib/productImages';
import { ProductImage } from '../components/ProductImage';
import { ProductMeta } from '../components/ProductMeta';

interface ProductPageProps {
  product: Product;
  products: Product[];
  onPurchase: (product: Product, size: string, qty: number, variant: string, variantId?: string) => void;
  onOpenSizeGuide: () => void;
  onNavigate: (path: string) => void;
}

export function ProductPage({
  product,
  products,
  onPurchase,
  onOpenSizeGuide,
  onNavigate,
}: ProductPageProps) {
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] || '');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'One Size');
  const [qty, setQty] = useState(1);
  const [viewMode, setViewMode] = useState<ProductDetailView>('front');

  const galleryImages = useMemo(() => {
    const images = [...(product.images ?? []), ...Object.values(product.variantImages ?? {})];
    const unique = images.filter((src, index) => Boolean(src) && images.indexOf(src) === index);
    if (product.img && !unique.includes(product.img)) unique.unshift(product.img);
    return unique;
  }, [product]);

  const initialImage = useMemo(() => {
    const firstVariant = product.variants[0];
    return (
      (firstVariant ? product.variantImages?.[firstVariant] : undefined) ||
      product.img ||
      galleryImages[0] ||
      ''
    );
  }, [product, galleryImages]);

  const [activeImage, setActiveImage] = useState(initialImage);

  useEffect(() => {
    setSelectedVariant(product.variants[0] || '');
    setSelectedSize(product.sizes[0] || 'One Size');
    setQty(1);
    setViewMode('front');
    setActiveImage(initialImage);
  }, [product, initialImage]);

  const backImage = getProductDetailImage(product, selectedVariant, 'back');
  const displayImage =
    viewMode === 'back'
      ? backImage || activeImage
      : activeImage || getProductDetailImage(product, selectedVariant, 'front') || product.img;
  const showBackControl = canShowProductDetailBack(product, selectedVariant);
  const genericFallback = isGenericDetailImageFallback(product, selectedVariant, 'front') && displayImage === product.img;
  const activeMeasurement = product.measurements[selectedSize];
  const galleryIndex = Math.max(0, galleryImages.indexOf(activeImage));

  const activeVariant = findProductVariant(product, selectedSize, selectedVariant);
  const hasVariantOptions = Boolean(product.variantOptions?.length);
  const activePrice = activeVariant?.price ?? product.price;
  const activeAvailability = hasVariantOptions
    ? activeVariant?.availability ?? 'unknown'
    : product.availability;
  const activeStock = activeVariant?.stock;
  const selectionMissing = hasVariantOptions && !activeVariant;
  const quantityExceedsStock = activeStock !== undefined && qty > activeStock;
  const selectionUnavailable = selectionMissing || activeAvailability === 'out_of_stock' || quantityExceedsStock;

  const variantForImage = (src: string): string | null => {
    const entry = Object.entries(product.variantImages ?? {}).find(([, image]) => image === src);
    return entry ? entry[0] : null;
  };

  const showImageAt = (src: string) => {
    if (!src) return;
    setViewMode('front');
    setActiveImage(src);
    const matchingVariant = variantForImage(src);
    if (matchingVariant) setSelectedVariant(matchingVariant);
  };

  const stepImage = (delta: number) => {
    if (galleryImages.length <= 1) return;
    const nextIndex = (galleryIndex + delta + galleryImages.length) % galleryImages.length;
    showImageAt(galleryImages[nextIndex]);
  };

  const recommendations = useMemo(() => {
    const others = products.filter((item) => item.id !== product.id);
    const sameCategory = others.filter((item) => item.category === product.category);
    const rest = others.filter((item) => item.category !== product.category);
    return [...sameCategory, ...rest].slice(0, 4);
  }, [products, product.id, product.category]);

  const discount =
    typeof product.originalPrice === 'number' && product.originalPrice > activePrice
      ? Math.round(((product.originalPrice - activePrice) / product.originalPrice) * 100)
      : null;

  return (
    <>
      <Breadcrumb
        items={[
          { name: 'Beranda', path: '/' },
          { name: product.category, path: categoryPath(product.category) },
          { name: product.name, path: productPath(product.id) },
        ]}
        onNavigate={onNavigate}
      />
      <section className="bg-background">
        <div className="shell-container px-5 py-8 sm:px-8 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
            <div className="flex min-w-0 flex-col gap-4">
              <div className="relative aspect-[4/5] min-w-0 overflow-hidden rounded-2xl bg-card">
                <ProductImage
                  key={`${product.id}:${selectedVariant}:${viewMode}:${displayImage}`}
                  src={displayImage}
                  alt={
                    genericFallback
                      ? `${product.name} — foto produk umum`
                      : product.imageAlts?.[displayImage] ||
                        (selectedVariant ? `${product.name} - ${selectedVariant}` : product.name)
                  }
                  fallbackLabel={
                    selectedVariant
                      ? `Foto ${product.name} warna ${selectedVariant} belum tersedia`
                      : `Foto ${product.name} belum tersedia`
                  }
                  width={800}
                  height={1000}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="block h-full min-h-[24rem] w-full object-cover object-[center_15%]"
                />
                {genericFallback && (
                  <p className="absolute left-4 right-4 top-4 rounded-lg bg-card/95 px-3 py-2 text-xs leading-relaxed text-ink">
                    Foto produk umum; warna dapat berbeda.
                  </p>
                )}
                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepImage(-1)}
                      aria-label="Foto sebelumnya"
                      className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-card/90 text-ink transition-colors hover:bg-card"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepImage(1)}
                      aria-label="Foto berikutnya"
                      className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-card/90 text-ink transition-colors hover:bg-card"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="tabular-price absolute bottom-4 right-4 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] text-on-ink">
                      {galleryIndex + 1} / {galleryImages.length}
                    </span>
                  </>
                )}
                {showBackControl && (
                  <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border border-line bg-card p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('front')}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        viewMode === 'front' ? 'bg-ink text-on-ink' : 'text-ink hover:bg-surface'
                      }`}
                    >
                      Depan
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('back')}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        viewMode === 'back' ? 'bg-ink text-on-ink' : 'text-ink hover:bg-surface'
                      }`}
                    >
                      Tampilan Lain
                    </button>
                  </div>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                  {galleryImages.map((src) => {
                    const active = src === activeImage && viewMode === 'front';
                    return (
                      <button
                        key={src}
                        type="button"
                        onClick={() => showImageAt(src)}
                        aria-label={`Tampilkan foto ${product.name}`}
                        aria-current={active ? 'true' : undefined}
                        className={`relative aspect-[4/5] overflow-hidden rounded-xl border bg-card transition-colors ${
                          active ? 'border-ink' : 'border-line hover:border-ink/50'
                        }`}
                      >
                        <ProductImage
                          src={src}
                          alt=""
                          aria-hidden="true"
                          width={160}
                          height={200}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="block h-full w-full object-cover object-[center_15%]"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-6 py-1">
              <div>
                <a
                  href={categoryPath(product.category)}
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigate(categoryPath(product.category));
                  }}
                  className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted hover:text-ink"
                >
                  {product.category}
                </a>
                <h1 className="font-editorial mt-2 text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[3.25rem]">
                  {product.name}
                </h1>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <p className="tabular-price text-xl font-semibold text-ink">
                    {formatIdr(activePrice)}
                  </p>
                  {discount && (
                    <>
                      <span className="tabular-price text-sm text-muted line-through">
                        {formatIdr(product.originalPrice as number)}
                      </span>
                      <span className="rounded bg-[#A84540]/10 px-2 py-0.5 text-xs font-medium text-[#A84540]">
                        -{discount}%
                      </span>
                    </>
                  )}
                </div>
              </div>

              <p className="text-sm leading-[1.75] text-foreground/80">
                {product.description || product.deets}
              </p>
              <ProductMeta availability={activeAvailability} />
              {selectionMissing ? (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Kombinasi warna dan ukuran ini tidak tersedia. Pilih kombinasi lain.
                </p>
              ) : activeStock !== undefined ? (
                <p className="text-xs text-muted">Stok varian tersedia: {activeStock}</p>
              ) : null}

              {product.variants.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Pilihan Warna
                  </div>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Pilihan warna">
                    {product.variants.map((variant) => {
                      const active = variant === selectedVariant;
                      const hex = product.swatchColors[variant];
                      return (
                        <button
                          key={variant}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setSelectedVariant(variant);
                            setQty(1);
                            setViewMode('front');
                            setActiveImage(
                              product.variantImages?.[variant] || product.img || galleryImages[0] || ''
                            );
                          }}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm ${
                            active
                              ? 'border-ink bg-ink text-on-ink'
                              : 'border-line bg-card text-ink hover:border-ink'
                          }`}
                        >
                          <span
                            className={`h-5 w-5 shrink-0 rounded-full border border-foreground ${
                              hex ? '' : 'bg-surface'
                            }`}
                            style={hex ? { backgroundColor: hex } : undefined}
                          />
                          {variant}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Ukuran
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSizeGuide}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-surface"
                  >
                    <Ruler className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={1.6} />
                    Panduan Ukuran
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setSelectedSize(size);
                        setQty(1);
                      }}
                      className={`rounded-xl border px-3.5 py-2 text-[13px] font-semibold ${
                        selectedSize === size
                          ? 'border-ink bg-ink text-on-ink'
                          : 'border-line bg-card text-ink hover:border-ink'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {activeMeasurement && (
                  <p className="mt-2 text-xs italic text-ink">{activeMeasurement}</p>
                )}
              </div>

              <div className="border-y border-line">
                <dl className="divide-y divide-line text-sm">
                  <div className="grid grid-cols-[8.5rem_1fr] gap-3 py-2.5">
                    <dt className="text-muted">Kategori</dt>
                    <dd className="text-ink">{product.category}</dd>
                  </div>
                  <div className="grid grid-cols-[8.5rem_1fr] gap-3 py-2.5">
                    <dt className="text-muted">Pilihan warna</dt>
                    <dd className="text-ink">
                      {product.variants.length > 0 ? product.variants.join(', ') : 'Tanpa pilihan warna'}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[8.5rem_1fr] gap-3 py-2.5">
                    <dt className="text-muted">Ukuran tersedia</dt>
                    <dd className="text-ink">{product.sizes.join(', ')}</dd>
                  </div>
                  {product.deets && (
                    <div className="grid grid-cols-[8.5rem_1fr] gap-3 py-2.5">
                      <dt className="text-muted">Detail</dt>
                      <dd className="text-ink">{product.deets}</dd>
                    </div>
                  )}
                </dl>
              </div>

              {(product.sizeTable.head || product.sizeTable.rows.length > 0) && (
                <div className="text-left">
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Tabel ukuran
                  </h2>
                  <div className="border-y border-line py-3">
                    {product.sizeTable.head && (
                      <div className="mb-1 text-sm font-bold text-foreground">
                        {product.sizeTable.head}
                      </div>
                    )}
                    {product.sizeTable.rows.map((row) => (
                      <div
                        key={row}
                        className="tabular-price text-sm leading-[1.65] text-foreground"
                      >
                        {row}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-ink">Jumlah</span>
                  <div className="inline-flex items-center rounded-full border border-line bg-card">
                    <button
                      type="button"
                      onClick={() => setQty((value) => Math.max(1, value - 1))}
                      aria-label="Kurangi jumlah"
                      className="grid h-10 w-9 place-items-center text-ink hover:opacity-70"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-price min-w-[1.75rem] text-center text-sm font-semibold">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((value) => value + 1)}
                      disabled={activeStock !== undefined && qty >= activeStock}
                      aria-label="Tambah jumlah"
                      className="grid h-10 w-9 place-items-center text-ink hover:opacity-70 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPurchase(product, selectedSize, qty, selectedVariant, activeVariant?.id)}
                  disabled={selectionUnavailable}
                  className="button-primary w-full disabled:opacity-50 sm:flex-1"
                >
                  {selectionMissing
                    ? 'Kombinasi tidak tersedia'
                    : activeAvailability === 'out_of_stock'
                      ? 'Stok habis'
                      : quantityExceedsStock
                        ? 'Jumlah melebihi stok'
                        : 'Pesan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {recommendations.length > 0 && (
        <section className="border-t border-line bg-background">
          <div className="shell-container px-5 pb-20 pt-12 sm:px-8 lg:pb-24">
            <h2 className="font-editorial mb-8 text-[2rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.75rem]">
              Rekomendasi produk lain
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
              {recommendations.map((item) => (
                <a
                  key={item.id}
                  href={productPath(item.id)}
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigate(productPath(item.id));
                  }}
                  className="motion-card group flex flex-col border border-line bg-card"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-surface">
                    <ProductImage
                      src={item.img}
                      alt={item.imageAlts?.[item.img] || item.name}
                      fallbackLabel={`Foto ${item.name} belum tersedia`}
                      width={400}
                      height={500}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="block h-full w-full object-cover object-[center_20%] transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <h3 className="text-base font-semibold leading-tight text-ink">
                      {item.name}
                    </h3>
                    <p className="text-xs text-muted">{item.category}</p>
                    <span className="tabular-price mt-1.5 text-base font-semibold text-ink">
                      {formatRp(item.price)}
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
