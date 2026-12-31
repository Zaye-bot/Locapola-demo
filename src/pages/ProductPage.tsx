import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { findProductVariant, formatIdr, type Product } from '../data/catalog';
import { Breadcrumb } from '../components/Breadcrumb';
import { categoryPath } from '../lib/routes';
import { canShowProductDetailBack, getProductDetailImage, isGenericDetailImageFallback, type ProductDetailView } from '../lib/productImages';
import { ProductImage } from '../components/ProductImage';
import { ProductMeta } from '../components/ProductMeta';

interface ProductPageProps {
  product: Product;
  onPurchase: (product: Product, size: string, qty: number, variant: string, variantId?: string) => void;
  onOpenSizeGuide: () => void;
  onNavigate: (path: string) => void;
}

export function ProductPage({ product, onPurchase, onOpenSizeGuide, onNavigate }: ProductPageProps) {
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] || '');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'One Size');
  const [qty, setQty] = useState(1);
  const [viewMode, setViewMode] = useState<ProductDetailView>('front');

  useEffect(() => {
    setSelectedVariant(product.variants[0] || '');
    setSelectedSize(product.sizes[0] || 'One Size');
    setQty(1);
    setViewMode('front');
  }, [product]);

  const activeImg = getProductDetailImage(product, selectedVariant, viewMode);
  const showBackControl = canShowProductDetailBack(product, selectedVariant);
  const genericFallback = isGenericDetailImageFallback(product, selectedVariant, viewMode);
  const activeMeasurement = product.measurements[selectedSize];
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

  return (
    <>
      <Breadcrumb
        items={[
          { name: 'Beranda', path: '/' },
          { name: product.category, path: categoryPath(product.category) },
          { name: product.name, path: `/produk/${product.id}` },
        ]}
        onNavigate={onNavigate}
      />
      <section className="bg-background">
        <div className="shell-container px-5 py-8 sm:px-8 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
            <div className="relative aspect-[4/5] min-w-0 overflow-hidden rounded-2xl bg-card">
              <ProductImage
                key={`${product.id}:${selectedVariant}:${viewMode}:${activeImg}`}
                src={activeImg}
                alt={genericFallback ? `${product.name} — foto produk umum` : product.imageAlts?.[activeImg] || (selectedVariant ? `${product.name} - ${selectedVariant}` : product.name)}
                fallbackLabel={selectedVariant ? `Foto ${product.name} warna ${selectedVariant} belum tersedia` : `Foto ${product.name} belum tersedia`}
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
              {showBackControl && (
                <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border border-line bg-card p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('front')}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${viewMode === 'front' ? 'bg-ink text-on-ink' : 'text-ink hover:bg-surface'}`}
                  >
                    Depan
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('back')}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${viewMode === 'back' ? 'bg-ink text-on-ink' : 'text-ink hover:bg-surface'}`}
                  >
                    Tampilan Lain
                  </button>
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
                <p className="tabular-price mt-4 text-xl font-semibold text-ink">{formatIdr(activePrice)}</p>
              </div>

              <p className="text-sm leading-[1.65] text-foreground/76">{product.description || product.deets}</p>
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
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Pilihan Warna</div>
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
                          }}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm ${active ? 'border-ink bg-ink text-on-ink' : 'border-line bg-card text-ink hover:border-ink'}`}
                        >
                          <span
                            className={`h-5 w-5 shrink-0 rounded-full border border-foreground ${hex ? '' : 'bg-surface'}`}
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
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Ukuran</span>
                  <button type="button" onClick={onOpenSizeGuide} className="text-xs text-muted underline hover:text-ink">
                    Panduan Ukuran
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => { setSelectedSize(size); setQty(1); }}
                      className={`rounded-xl border px-3.5 py-2 text-[13px] font-semibold ${selectedSize === size ? 'border-ink bg-ink text-on-ink' : 'border-line bg-card text-ink hover:border-ink'}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {activeMeasurement && <p className="mt-2 text-xs italic text-ink">{activeMeasurement}</p>}
              </div>

              {product.deets && product.deets !== product.description && (
                <p className="rounded-lg bg-surface/45 p-3 text-sm leading-relaxed text-ink">{product.deets}</p>
              )}

              {(product.sizeTable.head || product.sizeTable.rows.length > 0) && (
                <div className="border-y border-line py-3 text-left">
                  {product.sizeTable.head && <div className="mb-1 text-sm font-bold text-foreground">{product.sizeTable.head}</div>}
                  {product.sizeTable.rows.map((row) => (
                    <div key={row} className="tabular-price text-sm leading-[1.65] text-foreground">{row}</div>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-ink">Jumlah</span>
                  <div className="inline-flex items-center rounded-full border border-line bg-card">
                    <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="Kurangi jumlah" className="grid h-10 w-9 place-items-center text-ink hover:opacity-70">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-price min-w-[1.75rem] text-center text-sm font-semibold">{qty}</span>
                    <button type="button" onClick={() => setQty((value) => value + 1)} disabled={activeStock !== undefined && qty >= activeStock} aria-label="Tambah jumlah" className="grid h-10 w-9 place-items-center text-ink hover:opacity-70 disabled:opacity-40">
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
    </>
  );
}
