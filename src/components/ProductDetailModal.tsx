import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { formatIdr, type Product } from '../data/catalog';
import {
  canShowProductDetailBack,
  getProductDetailImage,
} from '../lib/productImages';
import { useExitPresence } from '../hooks/useExitPresence';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, qty: number, variant: string) => void;
  onOpenSizeGuide: () => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onOpenSizeGuide,
}: ProductDetailModalProps) {
  const mounted = useExitPresence(product !== null);
  const [lastProduct, setLastProduct] = useState<Product | null>(product);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [viewMode, setViewMode] = useState<'front' | 'back'>('front');
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(Boolean(product) && mounted, dialogRef, onClose);

  useEffect(() => {
    if (!product) return;
    setLastProduct(product);
    setSelectedVariant(product.variants[0] || '');
    setSelectedSize(product.sizes[0] || 'One Size');
    setQty(1);
    setViewMode('front');
    setFailedImage(null);
  }, [product]);

  const activeProduct = product ?? lastProduct;
  if (!mounted || !activeProduct) return null;

  const activeImg = getProductDetailImage(activeProduct, selectedVariant, viewMode) || activeProduct.img || '';
  const showBackControl = canShowProductDetailBack(activeProduct, selectedVariant);
  const imageFailed = Boolean(activeImg) && failedImage === activeImg;
  const activeMeasurement = activeProduct.measurements[selectedSize];

  return (
    <div
      aria-hidden={!product}
      inert={!product}
      className={`motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-graphite/48 p-4 backdrop-blur-md ${product ? '' : 'motion-exit pointer-events-none'}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdpTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`motion-dialog glass shadow-dialog relative max-h-[92dvh] w-full max-w-[48rem] overflow-y-auto rounded-2xl text-foreground ${product ? '' : 'motion-exit'}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        <div className="grid grid-cols-1 bg-card sm:grid-cols-[1fr_1.08fr] sm:items-stretch">
          <div className="flex min-w-0 flex-col justify-between gap-5 p-6 sm:p-8">
            <div className="flex flex-col gap-3">
              <div className="tabular-price inline-flex self-start rounded-full bg-ink px-5 py-1.5 text-[17px] font-medium tracking-[0.02em] text-on-ink">
                {formatIdr(activeProduct.price)}
              </div>
              <h2
                id="pdpTitle"
                className="font-editorial text-2xl font-semibold leading-[1.15] tracking-[-0.01em] text-ink"
              >
                {activeProduct.name}
              </h2>
              <p className="text-sm leading-[1.55] text-foreground/76">{activeProduct.description}</p>
              {(activeProduct.rating ?? 4.8) ? (
                <div className="flex items-center gap-2 text-sm text-ink">
                  <span className="text-[#A84540]">★</span>
                  <span className="font-semibold">{(activeProduct.rating ?? 4.8).toFixed(1)}</span>
                  {activeProduct.reviewCount ? (
                    <span className="text-muted">({activeProduct.reviewCount} ulasan)</span>
                  ) : null}
                </div>
              ) : null}
              {activeProduct.availability ? (
                <p className="text-xs font-medium text-muted">
                  {activeProduct.availability === 'in_stock'
                    ? 'Stok tersedia'
                    : activeProduct.availability === 'out_of_stock'
                      ? 'Stok sedang habis'
                      : 'Ketersediaan belum terverifikasi'}
                  {typeof activeProduct.stock === 'number' ? ` · ${activeProduct.stock} pcs` : ''}
                </p>
              ) : null}

              {activeProduct.variants.length > 0 && (
                <div className="mt-1">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Pilihan Warna
                  </div>
                  <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Pilihan warna">
                    {activeProduct.variants.map((variant) => {
                      const active = variant === selectedVariant;
                      const hex = activeProduct.swatchColors[variant];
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
                          className="inline-flex items-center gap-3 self-start text-left"
                        >
                          <span
                            className={`h-8 w-8 shrink-0 rounded-full border-[1.5px] border-foreground transition-transform duration-200 ${
                              hex ? '' : 'bg-surface'
                            } ${active ? 'scale-105 ring-2 ring-plum ring-offset-2' : ''}`}
                            style={hex ? { backgroundColor: hex } : undefined}
                          />
                          <span
                            className={`text-[15px] ${
                              active ? 'font-semibold text-plum' : 'text-foreground'
                            }`}
                          >
                            {variant}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-1">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Ukuran
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSizeGuide}
                    className="text-xs text-muted underline hover:text-ink"
                  >
                    Panduan Ukuran
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeProduct.sizes.map((size) => {
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                          active
                            ? 'border-ink bg-ink text-on-ink'
                            : 'border-line bg-card text-ink hover:border-ink'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
                {activeMeasurement && (
                  <p className="mt-2 text-xs italic text-ink">{activeMeasurement}</p>
                )}
              </div>

              {activeProduct.deets && (
                <div className="pr-1 text-right text-[13px] italic text-ink">
                  {activeProduct.deets}
                </div>
              )}
            </div>

            <div className="border-y border-line py-3 text-center">
              <div className="mb-1 text-sm font-bold text-foreground">{activeProduct.sizeTable.head}</div>
              {activeProduct.sizeTable.rows.map((row) => (
                <div key={row} className="tabular-price text-sm leading-[1.55] text-foreground">
                  {row}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-line bg-card">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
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
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Tambah jumlah"
                  className="grid h-10 w-9 place-items-center text-ink hover:opacity-70"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAddToCart(activeProduct, selectedSize, qty, selectedVariant);
                  onClose();
                }}
                className="button-primary flex-1"
              >
                TAMBAH KE TAS
              </button>
            </div>
          </div>

          <div className="relative aspect-[3/4] min-w-0 overflow-hidden bg-card p-5 pt-0 sm:aspect-auto sm:h-full sm:min-h-[29rem] sm:p-5 sm:pl-2">
            {activeImg && !imageFailed ? (
              <img
                key={`${activeProduct.id}:${selectedVariant}:${viewMode}:${activeImg}`}
                src={activeImg}
                alt={activeProduct.imageAlts?.[activeImg] || (selectedVariant ? `${activeProduct.name} - ${selectedVariant}` : activeProduct.name)}
                style={{ viewTransitionName: `product-image-${activeProduct.id}` }}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="block h-full w-full rounded-2xl object-cover object-[center_15%]"
                onError={() => setFailedImage(activeImg)}
              />
            ) : (
              <div
                role="status"
                className="flex h-full min-h-[20rem] w-full flex-col items-center justify-center gap-2 rounded-2xl bg-surface p-8 text-center"
              >
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                  {activeProduct.category}
                </span>
                <span className="font-editorial text-3xl font-medium text-ink">
                  {activeProduct.name}
                </span>
                <span className="text-xs text-muted">
                  {imageFailed
                    ? 'Foto produk gagal dimuat.'
                    : selectedVariant
                      ? `Foto warna ${selectedVariant} belum tersedia.`
                      : 'Katalog Resmi 2027'}
                </span>
              </div>
            )}

            {showBackControl && (
              <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border border-line bg-card/92 p-1 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setViewMode('front')}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    viewMode === 'front'
                      ? 'bg-ink text-on-ink'
                      : 'text-ink hover:bg-surface'
                  }`}
                >
                  Depan
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('back')}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    viewMode === 'back'
                      ? 'bg-ink text-on-ink'
                      : 'text-ink hover:bg-surface'
                  }`}
                >
                  Tampilan Lain
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
