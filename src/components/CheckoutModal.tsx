import { useRef, useState, type FormEvent } from 'react';
import { Star, X } from 'lucide-react';
import { calculateCartTotals, formatRp, type CartItem } from '../data/catalog';
import { saveLocalOrderComment } from '../lib/orderComments';
import { overlayExitClasses } from '../lib/overlayClasses';
import { useExitPresence } from '../hooks/useExitPresence';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onCompleteOrder?: (purchasedItems: CartItem[], orderId: string) => void;
}

interface OrderReceipt {
  orderId: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal: string;
  total: number;
  paymentMethod: string;
}

export function CheckoutModal({
  open,
  items,
  onClose,
  onCompleteOrder,
}: CheckoutModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [paymentMethod, setPaymentMethod] = useState('QRIS (Fiktif)');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postal, setPostal] = useState('');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentRating, setCommentRating] = useState(5);
  const [commentNotice, setCommentNotice] = useState<string | null>(null);
  const mounted = useExitPresence(open);
  useDialogFocus(open && mounted, dialogRef, onClose);

  if (!mounted) return null;

  const { subtotal, discount, discountLabel, total } = calculateCartTotals(items);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    let orderId = `ORD-${Date.now()}`;
    try {
      const saved = JSON.parse(window.localStorage.getItem('locapola_orders_v1') || '[]');
      const next = Array.isArray(saved) ? saved : [];
      next.unshift({
        id: orderId,
        createdAt: new Date().toISOString(),
        items: items.map((item) => ({
          name: item.name,
          qty: item.qty,
          price: item.price,
          variant: item.variant,
          size: item.size,
        })),
        total,
      });
      window.localStorage.setItem('locapola_orders_v1', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setReceipt({
      orderId,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      postal: postal.trim(),
      total,
      paymentMethod,
    });
    onCompleteOrder?.(items, orderId);
  };

  const handleFinish = () => {
    setReceipt(null);
    setCommentText('');
    setCommentRating(5);
    setCommentNotice(null);
    setName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setCity('');
    setPostal('');
    onClose();
  };

  const handleCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!receipt || !commentText.trim()) return;
    // Simple client-side rate limiting: prevent rapid comment submission.
    const lastComment = window.localStorage.getItem('locapola_last_comment_at');
    if (lastComment && Date.now() - Number(lastComment) < 60000) {
      setCommentNotice('Tunggu sebentar sebelum mengirim komentar lagi.');
      return;
    }
    const saved = saveLocalOrderComment({
      name: receipt.name.trim() || 'Pelanggan',
      message: commentText,
      rating: commentRating,
    });
    if (!saved) {
      setCommentNotice('Komentar lokal tidak dapat disimpan. Periksa penyimpanan browser.');
      return;
    }
    setCommentNotice('Tersimpan di perangkat ini. Belum dipublikasikan.');
    window.localStorage.setItem('locapola_last_comment_at', String(Date.now()));
    setCommentText('');
    setCommentRating(5);
  };

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={`motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-graphite/55 p-3 sm:p-4 ${overlayExitClasses(open)}`}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout LOCAPOLA"
      onClick={(e) => {
        if (e.target === e.currentTarget && !receipt) onClose();
      }}
    >
      <div ref={dialogRef} tabIndex={-1} className={`motion-dialog glass shadow-dialog relative max-h-[92vh] dialog-max-height w-full max-w-[48rem] overflow-y-auto rounded-2xl text-foreground ${open ? '' : 'motion-exit'}`}>
        <button
          type="button"
          onClick={receipt ? handleFinish : onClose}
          aria-label="Tutup checkout"
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        {receipt ? (
          <div className="mx-auto max-w-[44rem] p-8 sm:p-10">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              Checkout Mode Demo
            </p>
            <h2 className="font-editorial mb-3 mt-1.5 text-3xl font-semibold text-ink">
              Pesanan Demo Berhasil
            </h2>
            <p className="mb-5 text-sm text-foreground/78">
              Status Pembayaran: <strong>LUNAS (FIKTIF)</strong>. Pembayaran berhasil secara fiktif tanpa payment gateway.
            </p>
            <div className="mb-5 space-y-2 border-y border-line py-4 text-[13.5px]">
              <div className="flex justify-between gap-4">
                <strong>Nomor Pesanan</strong>
                <span>{receipt.orderId}</span>
              </div>
              <div className="flex justify-between gap-4">
                <strong>Metode Pembayaran</strong>
                <span>{receipt.paymentMethod}</span>
              </div>
            </div>
            <div className="mb-5 space-y-2 border-y border-line py-4 text-[13.5px]">
              <div className="flex justify-between gap-4">
                <strong>Penerima</strong>
                <span>
                  {receipt.name} ({receipt.phone})
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <strong>Email</strong>
                <span>{receipt.email}</span>
              </div>
              <div className="flex justify-between gap-4">
                <strong>Alamat</strong>
                <span className="text-right">
                  {receipt.address}, {receipt.city} {receipt.postal}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-t border-line pt-3 text-[15px] font-semibold text-ink">
                <span>Total Estimasi</span>
                <span className="tabular-price">{formatRp(receipt.total)}</span>
              </div>
            </div>
            <p className="mb-6 text-sm leading-[1.55] text-foreground/75">
              <strong>Catatan:</strong> Pesanan demo ini memakai pembayaran fiktif. Tidak ada transaksi nyata ke payment gateway.
            </p>
            <div className="mb-6 rounded-xl border border-line bg-background p-5">
              <p className="text-sm font-semibold text-ink">Tulis ulasan</p>
              <p className="mt-1 text-xs text-muted">
                Ulasan ini hanya disimpan di perangkat ini untuk demo.
              </p>
              <form onSubmit={handleCommentSubmit} className="mt-4 space-y-3">
                <div className="flex items-center gap-1.5" aria-label={`Rating ${commentRating} dari 5`}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setCommentRating(value)}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${value <= commentRating ? 'border-[#A84540] bg-[#A84540] text-white' : 'border-line bg-card text-muted hover:border-[#A84540] hover:text-[#A84540]'}`}
                      aria-label={`Rating ${value}`}
                      aria-pressed={value <= commentRating}
                    >
                      <Star className="h-3.5 w-3.5" fill={value <= commentRating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="Contoh: Bahannya nyaman, ukuran pas, pengiriman rapi."
                  className="w-full rounded-xl border border-line bg-card px-4 py-3 text-sm text-foreground outline-none placeholder:text-muted/80 focus:border-ink"
                />
                {commentNotice && <p className="text-xs text-muted">{commentNotice}</p>}
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="button-primary min-h-10 px-5 text-sm disabled:opacity-50"
                >
                  Simpan ulasan
                </button>
              </form>
            </div>

            <button
              type="button"
              onClick={handleFinish}
              className="button-primary"
            >
              Kembali ke Katalog
            </button>
          </div>
        ) : (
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
                      value={postal}
                      onChange={(e) => setPostal(e.target.value)}
                      placeholder="40115"
                      className="field-control w-full"
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Metode Pembayaran (Fiktif)
                  </p>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="field-control w-full"
                  >
                    <option>QRIS (Fiktif)</option>
                    <option>Transfer Bank (Fiktif)</option>
                    <option>COD (Fiktif)</option>
                  </select>
                </div>

                <div className="border border-line bg-background px-4 py-3 text-xs leading-[1.5] text-ink">
                  <strong>Pembayaran Fiktif</strong>
                  <br />
                  Mode demo tidak menghubungi payment gateway. Status pembayaran langsung dianggap Lunas setelah pesanan dibuat.
                </div>

                <button
                  type="submit"
                  className="button-primary mt-1 w-full"
                >
                  Bayar &amp; Buat Pesanan (Fiktif)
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
                      key={`${item.id}-${item.variantId ?? ''}-${item.variant}-${item.size}`}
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
                Mode demo: harga dan stok memakai data demo. Pembayaran diproses secara fiktif tanpa payment gateway.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
