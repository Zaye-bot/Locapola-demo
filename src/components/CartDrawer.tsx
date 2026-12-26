import { Minus, Plus, X } from 'lucide-react';
import { calculateCartTotals, formatRp, type CartItem } from '../data/catalog';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onContinueShopping: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onContinueShopping,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const { totalQty, subtotal, discount, discountLabel, total } = calculateCartTotals(items);

  let promoHint = 'Promo Bundle: Beli 2 diskon Rp10.000 · Beli 3 diskon Rp20.000.';
  if (totalQty === 1) {
    promoHint = 'Tambah 1 produk lagi untuk mendapatkan diskon bundle Rp10.000.';
  } else if (totalQty === 2) {
    promoHint = 'Diskon Rp10.000 diterapkan. Tambah 1 produk lagi untuk diskon Rp20.000.';
  } else if (totalQty >= 3) {
    promoHint = 'Diskon maksimal bundle Rp20.000 telah diterapkan.';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#252321]/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cartTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-[28rem] flex-col bg-[#F7F4EF] text-[#252321] shadow-[-20px_0_50px_rgba(37,35,33,0.18)]">
        <div className="flex items-center justify-between border-b border-[#E2D9CE] px-6 py-5">
          <h2 id="cartTitle" className="font-editorial text-[1.375rem] font-semibold text-[#49372F]">
            Tas Belanja
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tas belanja"
            className="grid h-9 w-9 place-items-center rounded-full bg-[#E8DED2] text-[#49372F] transition-colors hover:bg-[#DDD1C3]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="m-auto flex flex-col items-center gap-3.5 px-4 py-8 text-center text-[#7C7169]">
              <p className="text-sm">Tas belanja kamu masih kosong.</p>
              <button
                type="button"
                onClick={onContinueShopping}
                className="rounded-full bg-[#49372F] px-7 py-3 text-[13px] font-medium text-white transition-colors hover:bg-[#252321]"
              >
                Lanjut Belanja
              </button>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.id}-${item.variant}-${item.size}`}
                className="flex gap-3.5 border-b border-[#E2D9CE] pb-4"
              >
                {item.img ? (
                  <img
                    src={item.img}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-24 w-[4.75rem] shrink-0 rounded-xl bg-[#E8DED2] object-cover object-[center_20%]"
                    onError={(e) => {
                      e.currentTarget.style.opacity = '0';
                    }}
                  />
                ) : (
                  <div className="font-editorial grid h-24 w-[4.75rem] shrink-0 place-items-center rounded-xl bg-[#E8DED2] text-lg font-medium text-[#49372F]">
                    {item.name.slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div className="flex flex-1 flex-col gap-1">
                  <div className="text-[15px] font-semibold text-[#49372F]">{item.name}</div>
                  <div className="text-xs text-[#7C7169]">
                    {item.variant ? `${item.variant} • ` : ''}
                    {item.size} • <span className="tabular-price">{formatRp(item.price)}</span>
                  </div>
                  <div className="tabular-price text-xs font-medium text-[#49372F]">
                    Subtotal: {formatRp(item.price * item.qty)}
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div className="inline-flex items-center rounded-full border border-[#E2D9CE] bg-white">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, -1)}
                        aria-label="Kurangi jumlah"
                        className="grid h-7 w-7 place-items-center text-[#49372F] hover:opacity-70"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="tabular-price min-w-[1.5rem] text-center text-[13px] font-semibold">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, 1)}
                        aria-label="Tambah jumlah"
                        className="grid h-7 w-7 place-items-center text-[#49372F] hover:opacity-70"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(idx)}
                      className="text-xs text-[#7C7169] underline hover:text-[#49372F]"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E2D9CE] bg-[#E8DED2] px-6 py-5">
          <div className="flex justify-between text-[13.5px] font-medium text-[#49372F]">
            <span>Subtotal</span>
            <span className="tabular-price">{formatRp(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-[13.5px] font-medium text-[#9D6A68]">
              <span>{discountLabel}</span>
              <span className="tabular-price">-{formatRp(discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-semibold text-[#49372F]">
            <span>Total Estimasi</span>
            <span className="tabular-price">{formatRp(total)}</span>
          </div>
          <p className="text-xs leading-[1.45] text-[#7C7169]">{promoHint}</p>
          <button
            type="button"
            onClick={onCheckout}
            className="w-full rounded-full bg-[#49372F] px-7 py-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#252321]"
          >
            Lanjut ke Checkout
          </button>
          <p className="text-xs leading-[1.45] text-[#7C7169]">
            Harga final dan ketersediaan stok akan divalidasi ulang oleh sistem backend saat
            integrasi aktif.
          </p>
        </div>
      </div>
    </div>
  );
}
