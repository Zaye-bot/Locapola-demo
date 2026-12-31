import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { findProductVariant, formatRp } from '../data/catalog';
import type { PurchaseRequest } from '../lib/cart';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { useExitPresence } from '../hooks/useExitPresence';
import { ProductImage } from './ProductImage';

interface PurchaseChoiceModalProps {
  request: PurchaseRequest | null;
  onClose: () => void;
  onBuyNow: (request: PurchaseRequest) => void;
  onAddToCart: (request: PurchaseRequest) => void;
}

export function PurchaseChoiceModal({
  request,
  onClose,
  onBuyNow,
  onAddToCart,
}: PurchaseChoiceModalProps) {
  const mounted = useExitPresence(request !== null);
  const [lastRequest, setLastRequest] = useState<PurchaseRequest | null>(request);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(Boolean(request) && mounted, dialogRef, onClose);

  useEffect(() => {
    if (request) setLastRequest(request);
  }, [request]);

  if (!mounted) return null;
  const activeRequest = request ?? lastRequest;
  if (!activeRequest) return null;
  const { product } = activeRequest;
  const selectedVariant = findProductVariant(product, activeRequest.size, activeRequest.variant, activeRequest.variantId);
  const selectionMissing = Boolean(product.variantOptions?.length) && !selectedVariant;
  const quantityExceedsStock = selectedVariant?.stock !== undefined && activeRequest.qty > selectedVariant.stock;
  const selectionUnavailable = selectionMissing || selectedVariant?.availability === 'out_of_stock' || quantityExceedsStock;

  return (
    <div
      aria-hidden={!request}
      inert={!request}
      className={`motion-backdrop fixed inset-0 z-[65] flex items-center justify-center bg-graphite/55 p-4 ${request ? '' : 'motion-exit pointer-events-none'}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchaseChoiceTitle"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`motion-dialog shadow-dialog dialog-max-height relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-card p-6 text-foreground ${request ? '' : 'motion-exit'}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pilihan belanja"
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          LOCAPOLA
        </p>
        <h2 id="purchaseChoiceTitle" className="font-editorial mt-1 pr-10 text-2xl font-semibold text-ink">
          Pilih cara belanja
        </h2>

        <div className="mt-5 flex items-center gap-4 rounded-xl border border-line bg-background p-3">
          <ProductImage
            src={product.img}
            alt={product.name}
            fallbackLabel={`Foto ${product.name} belum tersedia`}
            referrerPolicy="no-referrer"
            className="h-24 w-20 shrink-0 rounded-lg object-cover object-[center_20%]"
          />
          <div className="min-w-0">
            <h3 className="font-semibold text-ink">{product.name}</h3>
            <p className="tabular-price mt-1 text-sm font-medium text-ink">{formatRp(selectedVariant?.price ?? product.price)}</p>
            <p className="mt-1 text-xs leading-5 text-muted">
              {[activeRequest.variant, activeRequest.size].filter(Boolean).join(' · ')} · Jumlah {activeRequest.qty}
            </p>
          </div>
        </div>

        {selectionUnavailable && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {selectionMissing
              ? 'Kombinasi warna dan ukuran ini tidak tersedia.'
              : selectedVariant?.availability === 'out_of_stock'
                ? 'Stok varian ini sedang habis.'
                : 'Jumlah melebihi stok varian yang tersedia.'}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onBuyNow(activeRequest)}
            disabled={selectionUnavailable}
            className="button-primary w-full disabled:opacity-50"
          >
            {selectionUnavailable ? 'Tidak tersedia' : 'Beli sekarang'}
          </button>
          <button
            type="button"
            onClick={() => onAddToCart(activeRequest)}
            disabled={selectionUnavailable}
            className="button-secondary w-full disabled:opacity-50"
          >
            Masukkan keranjang
          </button>
        </div>
        <p className="mt-4 text-xs leading-5 text-muted">
          Beli sekarang langsung menuju checkout. Masukkan keranjang untuk memilih item lain sebelum checkout.
        </p>
      </div>
    </div>
  );
}
