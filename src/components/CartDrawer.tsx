import { useRef } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { calculateCartTotals, formatRp, type CartItem } from '../data/catalog';
import { useExitPresence } from '../hooks/useExitPresence';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onToggleSelect: (index: number) => void;
  onToggleSelectAll: () => void;
  onContinueShopping: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onToggleSelect,
  onToggleSelectAll,
  onContinueShopping,
  onCheckout,
}: CartDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const mounted = useExitPresence(open);
  useDialogFocus(open && mounted, drawerRef, onClose);
  if (!mounted) return null;

  const selectedItems = items.filter((item) => item.selected !== false);
  const { totalQty, subtotal, discount, discountLabel, total } = calculateCartTotals(selectedItems);
  const allSelected = items.length > 0 && selectedItems.length === items.length;
  const promoHint =
    totalQty === 0
      ? 'Pilih minimal satu item yang ingin kamu beli.'
      : totalQty === 1
      ? 'Tambah 1 produk lagi untuk mendapatkan diskon bundle Rp10.000.'
      : totalQty === 2
        ? 'Diskon Rp10.000 diterapkan. Tambah 1 produk lagi untuk diskon Rp20.000.'
        : totalQty >= 3
          ? 'Diskon maksimal bundle Rp20.000 telah diterapkan.'
          : 'Promo bundle: beli 2 diskon Rp10.000 · beli 3 diskon Rp20.000.';

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={`motion-backdrop fixed inset-0 z-50 grid place-items-center bg-graphite/55 px-4 ${open ? '' : 'motion-exit pointer-events-none'}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cartTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={drawerRef} tabIndex={-1} className={`motion-dialog glass mx-auto flex w-full max-w-3xl max-h-[88vh] flex-col rounded-2xl text-foreground shadow-[0_24px_60px_rgba(41,39,35,0.22)] ${open ? '' : 'motion-exit'}`}>
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 id="cartTitle" className="font-editorial text-[1.375rem] font-semibold text-ink">
            Tas Belanja
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tas belanja"
            className="grid h-9 w-9 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        {items.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-3 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-ink">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onToggleSelectAll}
                className="h-4 w-4 accent-[#96526B]"
              />
              Pilih semua
            </label>
            <span className="text-muted">{selectedItems.length} dari {items.length} dipilih</span>
          </div>
        )}

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="m-auto flex flex-col items-center gap-3.5 px-4 py-8 text-center text-muted">
              <p className="text-sm">Tas belanja kamu masih kosong.</p>
              <button
                type="button"
                onClick={onContinueShopping}
                className="button-primary"
              >
                Lanjut Belanja
              </button>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.id}-${item.variantId ?? ''}-${item.variant}-${item.size}`}
                className="motion-cart-item flex items-start gap-2.5 border-b border-line pb-4"
              >
                <input
                  type="checkbox"
                  checked={item.selected !== false}
                  onChange={() => onToggleSelect(idx)}
                  aria-label={`Pilih ${item.name}${item.variant ? ` ${item.variant}` : ''} ${item.size}`}
                  className="mt-3 h-4 w-4 shrink-0 accent-[#96526B]"
                />
                <ProductImage
                  src={item.img}
                  alt={item.name}
                  fallbackLabel={`Foto ${item.name} belum tersedia`}
                  referrerPolicy="no-referrer"
                  className="h-24 w-[4.75rem] shrink-0 rounded-xl bg-surface object-cover object-[center_20%]"
                />

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="text-[15px] font-semibold text-ink">{item.name}</div>
                  <div className="text-sm leading-6 text-muted">
                    {item.variant && (
                      <div><span className="font-medium text-ink">Varian:</span> {item.variant}</div>
                    )}
                    <div><span className="font-medium text-ink">Ukuran:</span> {item.size}</div>
                    <div className="tabular-price">Harga: {formatRp(item.price)}</div>
                  </div>
                  <div className="tabular-price text-sm font-medium text-ink">
                    Subtotal: {formatRp(item.price * item.qty)}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-ink">Jumlah</span>
                      <div className="inline-flex items-center rounded-full border border-line bg-card">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, -1)}
                          aria-label="Kurangi jumlah"
                          className="grid h-8 w-8 place-items-center text-ink hover:opacity-70"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="tabular-price min-w-[1.5rem] text-center text-sm font-semibold">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, 1)}
                          aria-label="Tambah jumlah"
                          className="grid h-8 w-8 place-items-center text-ink hover:opacity-70"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(idx)}
                      className="py-2 text-sm text-muted underline hover:text-ink"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-line bg-surface px-6 py-5">
          <div className="flex justify-between text-[13.5px] font-medium text-ink">
            <span>Subtotal</span>
            <span className="tabular-price">{formatRp(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-[13.5px] font-medium text-accent">
              <span>{discountLabel}</span>
              <span className="tabular-price">-{formatRp(discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-semibold text-ink">
            <span>Total Estimasi</span>
            <span className="tabular-price">{formatRp(total)}</span>
          </div>
          <p className="text-xs leading-[1.45] text-muted">{promoHint}</p>
          <button
            type="button"
            onClick={onCheckout}
            disabled={selectedItems.length === 0}
            className="button-primary w-full disabled:opacity-50"
          >
            Beli Sekarang{selectedItems.length > 0 ? ` (${totalQty})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}
