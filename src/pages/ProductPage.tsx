import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { formatIdr, type Product } from '../data/catalog';
import { Breadcrumb } from '../components/Breadcrumb';
import { categoryPath } from '../lib/routes';
import { canShowProductDetailBack, getProductDetailImage, type ProductDetailView } from '../lib/productImages';

interface ProductPageProps {
  product: Product;
  onAddToCart: (product: Product, size: string, qty: number, variant: string) => void;
  onOpenSizeGuide: () => void;
  onNavigate: (path: string) => void;
}

const availabilityLabel = {
  in_stock: 'Stok tersedia',
  out_of_stock: 'Stok sedang habis',
  unknown: 'Ketersediaan belum terverifikasi',
} as const;

export function ProductPage({ product, onAddToCart, onOpenSizeGuide, onNavigate }: ProductPageProps) {
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] || '');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'One Size');
  const [qty, setQty] = useState(1);
  const [viewMode, setViewMode] = useState<ProductDetailView>('front');
  const [failedImage, setFailedImage] = useState<string | null>(null);

  useEffect(() => {
    setSelectedVariant(product.variants[0] || '');
    setSelectedSize(product.sizes[0] || 'One Size');
    setQty(1);
    setViewMode('front');
    setFailedImage(null);
  }, [product]);

  const activeImg = getProductDetailImage(product, selectedVariant, viewMode) || product.img || '';
  const showBackControl = canShowProductDetailBack(product, selectedVariant);
  const imageFailed = Boolean(activeImg) && failedImage === activeImg;
  const activeMeasurement = product.measurements[selectedSize];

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
              {activeImg && !imageFailed ? (
                <img
                  key={`${product.id}:${selectedVariant}:${viewMode}:${activeImg}`}
                  src={activeImg}
                  alt={product.imageAlts?.[activeImg] || (selectedVariant ? `${product.name} - ${selectedVariant}` : product.name)}
                  width={800}
                  height={1000}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="block h-full w-full object-cover object-[center_15%]"
                  onError={() => setFailedImage(activeImg)}
                />
              ) : (
                <div className="flex h-full min-h-[24rem] flex-col items-center justify-center gap-2 p-8 text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    {product.category}
                  </span>
                  <span className="font-editorial text-3xl font-medium text-ink">{product.name}</span>
                  <span className="text-xs text-muted">
                    {imageFailed ? 'Foto produk gagal dimuat.' : 'Foto varian ini belum tersedia.'}
                  </span>
                </div>
              )}
              {showBackControl && (
                <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border border-line bg-card/92 p-1 backdrop-blur-sm">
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
                <p className="tabular-price mt-4 text-xl font-semibold text-ink">{formatIdr(product.price)}</p>
              </div>

              <p className="text-sm leading-[1.65] text-foreground/76">{product.description || product.deets}</p>
              {(product.rating ?? 4.8) ? (
                <div className="flex items-center gap-2 text-sm text-ink">
                  <span className="text-[#A84540]">★</span>
                  <span className="font-semibold">{(product.rating ?? 4.8).toFixed(1)}</span>
                  {product.reviewCount ? (
                    <span className="text-muted">({product.reviewCount} ulasan)</span>
                  ) : null}
                </div>
              ) : null}
              {product.availability && (
                <p role="status" className="text-xs font-medium text-muted">
                  {availabilityLabel[product.availability]}
                  {typeof product.stock === 'number' ? ` · ${product.stock} pcs tersedia` : ''}
                </p>
              )}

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
                            setViewMode('front');
                            setFailedImage(null);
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
                      onClick={() => setSelectedSize(size)}
                      className={`rounded-xl border px-3.5 py-2 text-[13px] font-semibold ${selectedSize === size ? 'border-ink bg-ink text-on-ink' : 'border-line bg-card text-ink hover:border-ink'}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {activeMeasurement && <p className="mt-2 text-xs italic text-ink">{activeMeasurement}</p>}
              </div>

              {product.deets && product.deets !== product.description && (
                <p className="text-[13px] italic leading-relaxed text-ink">{product.deets}</p>
              )}

              {product.sizeTable.head && (
                <div className="border-y border-line py-3 text-center">
                  <div className="mb-1 text-sm font-bold text-foreground">{product.sizeTable.head}</div>
                  {product.sizeTable.rows.map((row) => (
                    <div key={row} className="tabular-price text-sm leading-[1.55] text-foreground">{row}</div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-full border border-line bg-card">
                  <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="Kurangi jumlah" className="grid h-10 w-9 place-items-center text-ink hover:opacity-70">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tabular-price min-w-[1.75rem] text-center text-sm font-semibold">{qty}</span>
                  <button type="button" onClick={() => setQty((value) => value + 1)} aria-label="Tambah jumlah" className="grid h-10 w-9 place-items-center text-ink hover:opacity-70">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onAddToCart(product, selectedSize, qty, selectedVariant)}
                  className="button-primary min-w-[12rem] flex-1"
                >
                  TAMBAH KE TAS
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
