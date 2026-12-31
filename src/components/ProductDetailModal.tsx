import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { findProductVariant, formatIdr, type Product } from '../data/catalog';
import {
  canShowProductDetailBack,
  getProductDetailImage,
  isGenericDetailImageFallback,
} from '../lib/productImages';
import { ProductImage } from './ProductImage';
import { ProductMeta } from './ProductMeta';
import { useExitPresence } from '../hooks/useExitPresence';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onPurchase: (product: Product, size: string, qty: number, variant: string, variantId?: string) => void;
  onOpenSizeGuide: () => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onPurchase,
  onOpenSizeGuide,
}: ProductDetailModalProps) {
  const mounted = useExitPresence(product !== null);
  const [lastProduct, setLastProduct] = useState<Product | null>(product);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [viewMode, setViewMode] = useState<'front' | 'back'>('front');
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(Boolean(product) && mounted, dialogRef, onClose);

  useEffect(() => {
    if (!product) return;
    setLastProduct(product);
    setSelectedVariant(product.variants[0] || '');
    setSelectedSize(product.sizes[0] || 'One Size');
    setQty(1);
    setViewMode('front');
  }, [product]);

  const activeProduct = product ?? lastProduct;
  if (!mounted || !activeProduct) return null;

  const activeImg = getProductDetailImage(activeProduct, selectedVariant, viewMode);
  const showBackControl = canShowProductDetailBack(activeProduct, selectedVariant);
  const genericFallback = isGenericDetailImageFallback(activeProduct, selectedVariant, viewMode);
  const activeMeasurement = activeProduct.measurements[selectedSize];
  const activeVariant = findProductVariant(activeProduct, selectedSize, selectedVariant);
  const hasVariantOptions = Boolean(activeProduct.variantOptions?.length);
  const activePrice = activeVariant?.price ?? activeProduct.price;
  const activeAvailability = hasVariantOptions
    ? activeVariant?.availability ?? 'unknown'
    : activeProduct.availability;
  const activeStock = activeVariant?.stock;
  let stockOverride: number | undefined;
  try {
    const raw = window.localStorage.getItem('locapola_stock_v1');
    if (raw) {
      const map = JSON.parse(raw) as Record<string, number>;
      stockOverride = map[`${activeProduct.id}|${selectedVariant}|${selectedSize}`];
    }
  } catch {
    stockOverride = undefined;
  }
  const effectiveAvailability = stockOverride === 0 ? 'out_of_stock' : activeAvailability;
  const effectiveStock = stockOverride ?? activeStock;
  const selectionMissing = hasVariantOptions && !activeVariant;
  const quantityExceedsStock = effectiveStock !== undefined && qty > effectiveStock;
  const selectionUnavailable = selectionMissing || effectiveAvailability === 'out_of_stock' || quantityExceedsStock;

  return (
    <div
      aria-hidden={!product}
      inert={!product}
      className={`motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-graphite/55 p-3 sm:p-4 ${product ? '' : 'motion-exit pointer-events-none'}`}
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
        className={`motion-dialog product-dialog shadow-dialog relative max-h-[92vh] w-full max-w-[48rem] overflow-y-auto rounded-2xl border border-line bg-card text-foreground ${product ? '' : 'motion-exit'}`}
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
          <div className="order-2 flex min-w-0 flex-col justify-between gap-5 p-5 sm:order-none sm:p-8">
            <div className="flex flex-col gap-3">
              <div className="tabular-price inline-flex self-start rounded-full bg-ink px-5 py-1.5 text-[17px] font-medium tracking-[0.02em] text-on-ink">
                {formatIdr(activePrice)}
              </div>
              <h2
                id="pdpTitle"
                className="font-editorial text-2xl font-semibold leading-[1.15] tracking-[-0.01em] text-ink"
              >
                {activeProduct.name}
              </h2>
              <p className="text-sm leading-[1.65] text-foreground/80">{activeProduct.description || activeProduct.deets}</p>
              <ProductMeta availability={effectiveAvailability} />
              {selectionMissing ? (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Kombinasi warna dan ukuran ini tidak tersedia. Pilih kombinasi lain.
                </p>
              ) : activeStock !== undefined ? (
                <p className="text-xs text-muted">Stok varian tersedia: {activeStock}</p>
              ) : null}
              {genericFallback && (
                <p className="rounded-lg bg-surface/55 px-3 py-2 text-xs leading-relaxed text-ink">
                  Foto produk umum ditampilkan; warna dapat berbeda.
                </p>
              )}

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
                            setQty(1);
                            setViewMode('front');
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
                          onClick={() => { setSelectedSize(size); setQty(1); }}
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
                <div className="rounded-lg bg-surface/45 p-3 text-sm leading-relaxed text-ink">
                  {activeProduct.deets}
                </div>
              )}
            </div>

            {(activeProduct.sizeTable.head || activeProduct.sizeTable.rows.length > 0) && (
              <div className="border-y border-line py-3 text-left">
                {activeProduct.sizeTable.head && (
                  <div className="mb-1 text-sm font-bold text-foreground">{activeProduct.sizeTable.head}</div>
                )}
                {activeProduct.sizeTable.rows.map((row) => (
                  <div key={row} className="tabular-price text-sm leading-[1.65] text-foreground">
                    {row}
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-ink">Jumlah</span>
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
                onClick={() => onPurchase(activeProduct, selectedSize, qty, selectedVariant, activeVariant?.id)}
                disabled={selectionUnavailable}
                className="button-primary w-full disabled:opacity-50 sm:flex-1"
              >
                {selectionMissing
                  ? 'Kombinasi tidak tersedia'
                  : effectiveAvailability === 'out_of_stock'
                    ? 'Stok habis'
                    : quantityExceedsStock
                      ? 'Jumlah melebihi stok'
                      : 'Pesan'}
              </button>
            </div>
          </div>

          <div className="relative order-1 aspect-[4/5] min-w-0 overflow-hidden bg-card p-4 sm:order-none sm:aspect-auto sm:h-full sm:min-h-[29rem] sm:p-5 sm:pl-2">
            <ProductImage
              key={`${activeProduct.id}:${selectedVariant}:${viewMode}:${activeImg}`}
              src={activeImg}
              alt={
                genericFallback
                  ? `${activeProduct.name} — foto produk umum`
                  : activeProduct.imageAlts?.[activeImg] || (selectedVariant ? `${activeProduct.name} - ${selectedVariant}` : activeProduct.name)
              }
              fallbackLabel={selectedVariant ? `Foto ${activeProduct.name} warna ${selectedVariant} belum tersedia` : `Foto ${activeProduct.name} belum tersedia`}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="block h-full min-h-[20rem] w-full rounded-2xl object-cover object-[center_15%]"
            />

            {showBackControl && (
              <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border border-line bg-card p-1">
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
