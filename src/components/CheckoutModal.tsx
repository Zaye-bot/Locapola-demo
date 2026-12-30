import { useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { calculateCartTotals, formatRp, type CartItem } from '../data/catalog';
import { createMidtransPayment } from '../lib/payments';
import { overlayExitClasses } from '../lib/overlayClasses';
import { useExitPresence } from '../hooks/useExitPresence';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onCompleteOrder: () => void;
}

export function CheckoutModal({
  open,
  items,
  onClose,
  onCompleteOrder,
}: CheckoutModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postal, setPostal] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const mounted = useExitPresence(open);
  useDialogFocus(open && mounted, dialogRef, onClose);

  if (!mounted) return null;

  const { subtotal, discount, discountLabel, total } = calculateCartTotals(items);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setPayError(null);
    try {
      const payment = await createMidtransPayment(items, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        postal: postal.trim(),
      });
      onCompleteOrder();
      window.location.assign(payment.redirectUrl);
    } catch (error) {
      setPayError(error instanceof Error ? error.message : 'Pembayaran tidak dapat dimulai.');
      setSubmitting(false);
    }
  };

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={`motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-graphite/48 p-4 backdrop-blur-md ${overlayExitClasses(open)}`}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout LOCAPOLA"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div ref={dialogRef} tabIndex={-1} className={`motion-dialog glass shadow-dialog relative max-h-[92dvh] w-full max-w-[48rem] overflow-y-auto rounded-2xl text-foreground ${open ? '' : 'motion-exit'}`}>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Tutup checkout"
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        <div className="grid grid-cols-1 bg-card md:grid-cols-[1.15fr_0.85fr]">
          <div className="border-b border-line p-6 sm:p-8 md:border-b-0 md:border-r">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Checkout LOCAPOLA
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-semibold text-ink">
              Informasi Pelanggan &amp; Pengiriman
            </h2>

            <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3.5">
              <div>
                <label
                  htmlFor="coName"
                  className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
                >
                  Nama Lengkap *
                </label>
                <input
                  id="coName"
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap penerima"
                  className="field-control w-full"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="coEmail"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
                  >
                    Email *
                  </label>
                  <input
                    id="coEmail"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="field-control w-full"
                  />
                </div>
                <div>
                  <label
                    htmlFor="coPhone"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
                  >
                    Nomor Telepon / WhatsApp *
                  </label>
                  <input
                    id="coPhone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="field-control w-full"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="coAddress"
                  className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
                >
                  Alamat Pengiriman *
                </label>
                <textarea
                  id="coAddress"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Nama jalan, nomor rumah, kecamatan"
                  className="field-control w-full"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="coCity"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
                  >
                    Kota / Kabupaten *
                  </label>
                  <input
                    id="coCity"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Contoh: Bandung"
                    className="field-control w-full"
                  />
                </div>
                <div>
                  <label
                    htmlFor="coPostal"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
                  >
                    Kode Pos *
                  </label>
                  <input
                    id="coPostal"
                    type="text"
                    required
                    inputMode="numeric"
                    value={postal}
                    onChange={(e) => setPostal(e.target.value)}
                    placeholder="40115"
                    className="field-control w-full"
                  />
                </div>
              </div>

              <div className="border border-line bg-background px-4 py-3 text-xs leading-[1.5] text-ink">
                <strong>Pembayaran Midtrans Sandbox</strong>
                <br />
                Setelah menekan tombol di bawah, kamu akan diarahkan ke halaman pembayaran Midtrans.
                Status pembayaran ditentukan oleh Midtrans, bukan oleh halaman ini.
              </div>

              {payError && (
                <p
                  role="alert"
                  className="border border-[#A84540] bg-[#A84540]/8 px-4 py-3 text-xs leading-[1.5] text-[#7A2E2A]"
                >
                  {payError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="button-primary mt-1 w-full disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Mengalihkan ke Midtrans...' : 'Lanjut ke Pembayaran'}
              </button>
            </form>
          </div>

          <div className="flex flex-col justify-between gap-5 bg-background p-6 sm:p-8">
            <div>
              <h3 className="font-editorial mb-3.5 text-xl font-semibold text-ink">
                Ringkasan Pesanan
              </h3>
              <div className="space-y-1.5 text-[13.5px]">
                {items.map((item) => (
                  <div
                    key={`${item.id}-${item.variant}-${item.size}`}
                    className="flex justify-between gap-3 py-1"
                  >
                    <span>
                      {item.qty}x {item.name} ({[item.variant, item.size].filter(Boolean).join(', ')})
                    </span>
                    <span className="tabular-price shrink-0">
                      {formatRp(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13.5px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-price">{formatRp(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-accent">
                    <span>{discountLabel}</span>
                    <span className="tabular-price">-{formatRp(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Ongkos Kirim</span>
                  <span className="text-right text-xs text-muted">
                    Dihitung saat konfirmasi
                  </span>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-[15px] font-semibold text-ink">
                  <span>Total Pembayaran</span>
                  <span className="tabular-price">{formatRp(total)}</span>
                </div>
              </div>
            </div>

            <p className="text-xs leading-[1.45] text-muted">
              Harga dan total dihitung ulang di server dari database produk sebelum transaksi
              Midtrans dibuat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
