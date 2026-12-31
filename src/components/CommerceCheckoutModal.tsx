import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import QRCode from 'react-qr-code';
import { calculateCartTotals, formatRp, type CartItem } from '../data/catalog';
import {
  calculateCheckoutTotal,
  checkPaymentStatus,
  createPaymentOrder,
  fetchPaymentMethods,
  fetchShippingCosts,
  isQrisPaymentMethod,
  paymentMethodValue,
  searchShippingDestinations,
  type PaymentMethod,
  type ShippingCost,
  type ShippingDestination,
} from '../lib/commerce';
import { isFinishedPaymentStatus, isPaidPaymentStatus, safePaymentUrl } from '../lib/commerceLogic';
import { clearGuestPayment, loadGuestPayment, saveGuestPayment, type StoredGuestPayment } from '../lib/guestPayment';
import { overlayExitClasses } from '../lib/overlayClasses';
import { useExitPresence } from '../hooks/useExitPresence';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface CommerceCheckoutModalProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onCompleteOrder: (purchasedItems: CartItem[]) => void;
}

function isQris(method: PaymentMethod): boolean {
  return isQrisPaymentMethod(method);
}

function isSafeQrImage(value: string): boolean {
  return /^data:image\/(?:png|jpeg);base64,/i.test(value);
}

export function CommerceCheckoutModal({
  open,
  items,
  onClose,
  onCompleteOrder,
}: CommerceCheckoutModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [postal, setPostal] = useState('');
  const [destinationQuery, setDestinationQuery] = useState('');
  const [destinations, setDestinations] = useState<ShippingDestination[]>([]);
  const [selectedDestination, setSelectedDestination] = useState<ShippingDestination | null>(null);
  const [destinationsLoading, setDestinationsLoading] = useState(false);
  const [destinationsError, setDestinationsError] = useState<string | null>(null);
  const [destination, setDestination] = useState('');
  const [weight, setWeight] = useState('');
  const [courier, setCourier] = useState('jne');
  const [quotes, setQuotes] = useState<ShippingCost[]>([]);
  const [service, setService] = useState('');
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [paymentMode, setPaymentMode] = useState<'sandbox' | 'production' | null>(null);
  const [paymentSelection, setPaymentSelection] = useState('');
  const [result, setResult] = useState<StoredGuestPayment | null>(null);
  const [status, setStatus] = useState('PENDING');
  const [reconciliationRequired, setReconciliationRequired] = useState(false);
  const [loading, setLoading] = useState(false);
  const [quotesLoading, setQuotesLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [methodsError, setMethodsError] = useState<string | null>(null);
  const mounted = useExitPresence(open);
  useDialogFocus(open && mounted, dialogRef, onClose);

  useEffect(() => {
    if (!open || result) return;
    const saved = loadGuestPayment();
    if (saved && !isFinishedPaymentStatus(saved.status)) {
      setResult(saved);
      setStatus(saved.status.toUpperCase());
      setReconciliationRequired(Boolean(saved.reconciliationRequired));
    } else if (saved) {
      clearGuestPayment();
    }
  }, [open, result]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setShippingError(null);
    setMethodsError(null);
    setPaymentSelection('');
    fetchPaymentMethods()
      .then((paymentRows) => {
        if (cancelled) return;
        setPaymentMode(paymentRows.mode);
        setMethods(paymentRows.methods);
        const firstQris = paymentRows.methods.find(isQris);
        const firstMethod = paymentRows.methods[0];
        setPaymentSelection(firstQris ? 'qris' : firstMethod && !isQris(firstMethod) ? paymentMethodValue(firstMethod) : '');
      })
      .catch((cause) => {
        if (cancelled) return;
        setPaymentMode(null);
        setMethods([]);
        setMethodsError(cause instanceof Error ? cause.message : 'Metode pembayaran tidak dapat dimuat.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    const query = destinationQuery.trim();
    if (!open || selectedDestination || query.length < 3) {
      setDestinations([]);
      setDestinationsLoading(false);
      setDestinationsError(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setDestinationsLoading(true);
      setDestinationsError(null);
      searchShippingDestinations(query)
        .then((rows) => {
          if (!cancelled) setDestinations(rows);
        })
        .catch((cause) => {
          if (!cancelled) {
            setDestinations([]);
            setDestinationsError(cause instanceof Error ? cause.message : 'Tujuan pengiriman tidak dapat dimuat.');
          }
        })
        .finally(() => {
          if (!cancelled) setDestinationsLoading(false);
        });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, destinationQuery, selectedDestination]);

  useEffect(() => {
    if (!open || !destination || !weight) {
      setQuotes([]);
      setQuotesLoading(false);
      return;
    }
    const numericWeight = Number(weight);
    if (!Number.isInteger(numericWeight) || numericWeight < 1) {
      setQuotes([]);
      setService('');
      setQuotesLoading(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setQuotesLoading(true);
      setShippingError(null);
      fetchShippingCosts({ destination, weight: numericWeight, courier })
        .then((quote) => {
          if (cancelled) return;
          setQuotes(quote.costs);
          setService((current) =>
            quote.costs.some((row) => row.service === current) ? current : quote.costs[0]?.service || '',
          );
        })
        .catch((cause) => {
          if (cancelled) return;
          setQuotes([]);
          setService('');
          setShippingError(cause instanceof Error ? cause.message : 'Ongkir tidak dapat dihitung.');
        })
        .finally(() => {
          if (!cancelled) setQuotesLoading(false);
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, destination, weight, courier]);

  useEffect(() => {
    if (!open || !result || isFinishedPaymentStatus(status) || reconciliationRequired) return;
    let cancelled = false;
    const timer = window.setInterval(() => {
      void checkPaymentStatus(result.orderNumber, result.accessToken, result.paymentId)
        .then((next) => {
          if (cancelled) return;
          const nextStatus = next.status.toUpperCase();
          setStatus(nextStatus);
          setReconciliationRequired(Boolean(next.reconciliationRequired));
          saveGuestPayment({
            ...result,
            status: nextStatus,
            paymentId: next.paymentId ?? result.paymentId,
            reconciliationRequired: Boolean(next.reconciliationRequired),
          });
        })
        .catch(() => {
          // Keep the last confirmed status and retry on the next interval.
        });
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [open, result, status, reconciliationRequired]);

  const selectedQuote = quotes.find((quote) => quote.service === service);
  const totals = useMemo(() => calculateCartTotals(items), [items]);
  const grandTotal = calculateCheckoutTotal(totals.total, selectedQuote?.cost || 0);
  const paymentUrl = result?.paymentUrl && (result.mode === 'sandbox' || result.mode === 'production')
    ? safePaymentUrl(result.paymentUrl, result.mode)
    : null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!items.length || submitting) return;
    if (!selectedQuote || !selectedDestination) {
      setError('Pilih tujuan pengiriman dan layanan pengiriman terlebih dahulu.');
      return;
    }
    if (!paymentSelection) {
      setError('Pilih metode pembayaran.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const isQrisPayment = paymentSelection === 'qris';
      const next = await createPaymentOrder({
        name,
        email,
        phone,
        address,
        city: selectedDestination.city || selectedDestination.label,
        postal: selectedDestination.postalCode || postal,
        destination: selectedDestination.id,
        weight: Number(weight),
        courier,
        service: selectedQuote.service,
        paymentType: isQrisPayment ? 'qris' : 'va',
        channelCode: isQrisPayment ? undefined : paymentSelection.slice(3),
        items: items.map((item) => ({
          productId: item.id,
          ...(item.variantId ? { variantId: item.variantId } : {}),
          variant: item.variant,
          size: item.size,
          qty: item.qty,
        })),
      });
      setResult(next);
      setStatus(next.status.toUpperCase());
      setReconciliationRequired(false);
      saveGuestPayment({ ...next, purchasedItems: items });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pesanan tidak dapat dibuat.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = () => {
    if (isPaidPaymentStatus(status)) onCompleteOrder(result?.purchasedItems ?? items);
    if (result?.accessToken && isFinishedPaymentStatus(status)) clearGuestPayment();
    setResult(null);
    setStatus('PENDING');
    setReconciliationRequired(false);
    setName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setPostal('');
    setDestinationQuery('');
    setDestinations([]);
    setSelectedDestination(null);
    setDestination('');
    setQuotes([]);
    setService('');
    onClose();
  };

  if (!mounted) return null;

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={`motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-graphite/55 p-3 sm:p-4 ${overlayExitClasses(open)}`}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout LOCAPOLA"
      onClick={(event) => {
        if (event.target === event.currentTarget && !result && !submitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`motion-dialog glass shadow-dialog relative max-h-[92vh] dialog-max-height w-full max-w-[52rem] overflow-y-auto rounded-2xl text-foreground ${open ? '' : 'motion-exit'}`}
      >
        <button
          type="button"
          onClick={result ? handleFinish : onClose}
          aria-label="Tutup checkout"
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        {result ? (
          <div className="mx-auto max-w-[44rem] p-6 sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Pesanan {result.orderNumber}</p>
            <h2 className="font-editorial mb-2 mt-1 text-3xl font-semibold text-ink">Pembayaran</h2>
            <p className="mb-5 text-sm text-foreground/75">
              Status: <strong>{status}</strong>. {result.mode === 'sandbox' ? 'Mode developer (sandbox), tidak ada pembayaran nyata.' : 'Mode production.'}
            </p>
            {result.accessToken && <p className="mb-5 text-xs text-muted">Pembayaran tamu pending tersimpan di sesi browser ini agar dapat dilanjutkan.</p>}
            <div className="mb-5 rounded-xl border border-line bg-background p-5">
              <div className="flex justify-between gap-4 text-sm">
                <span>Total yang harus dibayar</span>
                <strong className="tabular-price">{formatRp(result.amount)}</strong>
              </div>
              {result.shipping && (
                <p className="mt-2 text-xs text-muted">
                  {result.shipping.courierName} {result.shipping.service}, ongkir {formatRp(result.shipping.cost)}
                  {result.shipping.etd ? `, estimasi ${result.shipping.etd} hari` : ''}.
                </p>
              )}
            </div>
            {result.qrString && (
              <div className="mb-5 flex flex-col items-center rounded-xl border border-line bg-card p-5 text-center">
                <p className="mb-3 text-sm font-semibold text-ink">Scan QRIS untuk membayar</p>
                <div className="rounded-xl bg-white p-3">
                  {isSafeQrImage(result.qrString) ? (
                    <img src={result.qrString} alt="QRIS pembayaran" width={220} height={220} className="h-[220px] w-[220px] object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <QRCode value={result.qrString} size={220} aria-label="QRIS pembayaran" />
                  )}
                </div>
                <p className="mt-3 max-w-full break-all text-xs text-muted">{result.qrString}</p>
              </div>
            )}
            {result.vaNumber && (
              <div className="mb-5 rounded-xl border border-line bg-card p-5">
                <p className="text-sm font-semibold text-ink">Nomor virtual account</p>
                <p className="mt-2 font-mono text-xl tabular-price">{result.vaNumber}</p>
              </div>
            )}
            {paymentUrl && (
              <a href={paymentUrl} target="_blank" rel="noreferrer" className="button-primary mb-5 inline-flex">
                Buka halaman pembayaran Komerce
              </a>
            )}
            {!result.qrString && !result.vaNumber && !paymentUrl && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Transaksi dibuat, tetapi provider tidak mengembalikan QR, VA, atau URL pembayaran. Periksa detail pesanan di dashboard sebelum melanjutkan.
              </div>
            )}
            <p className="mb-5 text-xs leading-relaxed text-muted">
              {reconciliationRequired
                ? 'Payment ID belum tersedia. Pesanan tetap pending dan perlu direkonsiliasi admin melalui dashboard provider.'
                : isFinishedPaymentStatus(status)
                  ? isPaidPaymentStatus(status)
                    ? 'Pembayaran terkonfirmasi. Pesanan akan diselesaikan.'
                    : 'Transaksi tidak aktif. Pesanan belum diselesaikan.'
                  : 'Status diperiksa otomatis setiap 5 detik. Jangan tutup halaman sebelum pembayaran terkonfirmasi.'}
            </p>
            <button type="button" onClick={handleFinish} className="button-primary">
              {isPaidPaymentStatus(status) ? 'Selesai dan kembali ke katalog' : 'Tutup (keranjang tetap tersimpan)'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 bg-card md:grid-cols-[1.15fr_0.85fr]">
            <div className="border-b border-line p-6 sm:p-8 md:border-b-0 md:border-r">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Checkout LOCAPOLA</p>
              <h2 className="font-editorial mt-1 text-2xl font-semibold text-ink">Pengiriman &amp; Pembayaran</h2>
              {paymentMode && <p className="mt-2 text-xs font-medium text-muted">{paymentMode === 'sandbox' ? 'Mode developer (sandbox) — transaksi dan pembayaran bersifat simulasi.' : 'Mode production — pembayaran nyata.'}</p>}
              <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3.5">
                <div>
                  <label htmlFor="commerce-name" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Nama Lengkap *</label>
                  <input id="commerce-name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="field-control w-full" placeholder="Nama lengkap penerima" />
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="commerce-email" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Email *</label>
                    <input id="commerce-email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field-control w-full" placeholder="nama@email.com" />
                  </div>
                  <div>
                    <label htmlFor="commerce-phone" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Telepon / WhatsApp *</label>
                    <input id="commerce-phone" required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="field-control w-full" placeholder="08xxxxxxxxxx" />
                  </div>
                </div>
                <div>
                  <label htmlFor="commerce-address" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Alamat Pengiriman *</label>
                  <textarea id="commerce-address" required rows={2} maxLength={500} value={address} onChange={(event) => setAddress(event.target.value)} className="field-control w-full" placeholder="Nama jalan, nomor rumah, kecamatan" />
                </div>
                        <div>
                  <label htmlFor="commerce-destination" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Kecamatan / Kota Tujuan *</label>
                  {selectedDestination ? (
                    <div className="flex items-start justify-between gap-3 rounded-xl border border-line bg-background p-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">{selectedDestination.label}</p>
                        <p className="mt-0.5 text-xs text-muted">Tujuan pengiriman terpilih</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDestination(null);
                          setDestination('');
                          setDestinationQuery('');
                          setQuotes([]);
                          setService('');
                        }}
                        className="shrink-0 text-xs font-semibold underline underline-offset-2"
                      >
                        Ganti
                      </button>
                    </div>
                  ) : (
                    <>
                      <input
                        id="commerce-destination"
                        required
                        autoComplete="off"
                        value={destinationQuery}
                        onChange={(event) => setDestinationQuery(event.target.value)}
                        className="field-control w-full"
                        placeholder="Cari kecamatan atau kota, contoh: Semarang"
                        aria-describedby="commerce-destination-hint"
                      />
                      <p id="commerce-destination-hint" className="mt-1 text-xs text-muted">Ketik minimal 3 huruf lalu pilih salah satu hasil.</p>
                      {destinationsLoading && <p className="mt-2 text-xs text-muted">Mencari tujuan…</p>}
                      {destinationsError && <p className="mt-2 text-xs text-red-700">{destinationsError}</p>}
                      {!destinationsLoading && !destinationsError && destinationQuery.trim().length >= 3 && destinations.length === 0 && (
                        <p className="mt-2 text-xs text-muted">Tujuan tidak ditemukan. Coba nama kecamatan atau kota lain.</p>
                      )}
                      {destinations.length > 0 && (
                        <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-xl border border-line bg-background p-1">
                          {destinations.map((row) => (
                            <li key={row.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDestination(row);
                                  setDestination(row.id);
                                  if (row.postalCode) setPostal(row.postalCode);
                                  setDestinations([]);
                                  setQuotes([]);
                                  setService('');
                                  setShippingError(null);
                                }}
                                className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2 focus-visible:bg-surface-2"
                              >
                                {row.label}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <div>
                    <label htmlFor="commerce-postal" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Kode Pos *</label>
                    <input id="commerce-postal" required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} value={postal} onChange={(event) => setPostal(event.target.value)} className="field-control w-full" placeholder="50135" />
                  </div>
                  <div>
                    <label htmlFor="commerce-weight" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Berat Paket (gram) *</label>
                    <input id="commerce-weight" required type="number" min={1} max={100000} step={1} value={weight} onChange={(event) => setWeight(event.target.value)} className="field-control w-full" />
                  </div>
                  <div>
                    <label htmlFor="commerce-courier" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Kurir *</label>
                    <select id="commerce-courier" value={courier} onChange={(event) => setCourier(event.target.value)} className="field-control w-full">
                      <option value="jne">JNE</option>
                      <option value="pos">POS Indonesia</option>
                      <option value="tiki">TIKI</option>
                    </select>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Berat paket diisi manual dalam gram berdasarkan paket aktual; berat produk belum tersedia di katalog.
                </p>

                <fieldset>
                  <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Estimasi Ongkir</legend>
                  {quotesLoading && <p className="text-xs text-muted">Menghitung ongkir…</p>}
                  {shippingError && <p className="text-xs text-red-700">{shippingError}</p>}
                  {!quotesLoading && !shippingError && destination && quotes.length === 0 && <p className="text-xs text-muted">Belum ada layanan yang tersedia untuk kombinasi ini.</p>}
                  <div className="space-y-2">
                    {quotes.map((quote) => (
                      <label key={`${quote.courier}-${quote.service}`} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${service === quote.service ? 'border-ink bg-background' : 'border-line'}`}>
                        <input type="radio" name="shipping-service" value={quote.service} checked={service === quote.service} onChange={() => setService(quote.service)} className="mt-1" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-ink">{quote.courierName} · {quote.service}</span>
                          <span className="mt-0.5 block text-xs text-muted">{quote.description || quote.note || 'Estimasi dari RajaOngkir'}{quote.etd ? ` · ${quote.etd} hari` : ''}</span>
                        </span>
                        <strong className="tabular-price shrink-0">{formatRp(quote.cost)}</strong>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Metode Pembayaran</legend>
                  {loading && <p className="text-xs text-muted">Memuat metode pembayaran…</p>}
                  {methodsError && <p className="text-xs text-red-700">{methodsError}</p>}
                  {!loading && !methodsError && methods.length === 0 && <p className="text-xs text-muted">Metode pembayaran belum tersedia.</p>}
                  <div className="space-y-2">
                    {methods.map((method) => {
                      const qris = isQris(method);
                      const value = paymentMethodValue(method);
                      return (
                        <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${paymentSelection === value ? 'border-ink bg-background' : 'border-line'}`}>
                          <input type="radio" name="payment-method" value={value} checked={paymentSelection === value} onChange={() => setPaymentSelection(value)} />
                          <span className="flex-1">
                            <span className="block font-medium text-ink">{method.displayName || (qris ? 'QRIS' : method.bankCode)}</span>
                            <span className="block text-xs text-muted">{qris ? 'Scan QRIS' : `Virtual account ${method.bankCode}`}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {!items.length && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Keranjang kosong. Pilih produk sebelum checkout.</p>}
                {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
                <button type="submit" disabled={submitting || !items.length} className="button-primary mt-1 w-full disabled:opacity-50">
                  {submitting ? 'Membuat transaksi…' : 'Buat Pesanan & Bayar'}
                </button>
                <p className="text-xs leading-relaxed text-muted">Harga, stok, ongkir, dan nominal akhir diverifikasi ulang oleh server sebelum transaksi dibuat.</p>
              </form>
            </div>

            <div className="flex flex-col justify-between gap-5 bg-background p-6 sm:p-8">
              <div>
                <h3 className="font-editorial mb-3.5 text-xl font-semibold text-ink">Ringkasan Pesanan</h3>
                <div className="space-y-1.5 text-[13.5px]">
                  {items.map((item) => (
                    <div key={`${item.id}-${item.variantId ?? ''}-${item.variant}-${item.size}`} className="flex justify-between gap-3 py-1">
                      <span>{item.qty}x {item.name} ({[item.variant, item.size].filter(Boolean).join(', ')})</span>
                      <span className="tabular-price shrink-0">{formatRp(item.price * item.qty)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13.5px]">
                  <div className="flex justify-between"><span>Subtotal</span><span className="tabular-price">{formatRp(totals.subtotal)}</span></div>
                  {totals.discount > 0 && <div className="flex justify-between text-accent"><span>{totals.discountLabel}</span><span className="tabular-price">-{formatRp(totals.discount)}</span></div>}
                  <div className="flex justify-between"><span>Ongkos Kirim</span><span className="tabular-price">{selectedQuote ? formatRp(selectedQuote.cost) : 'Pilih layanan'}</span></div>
                  <div className="flex justify-between border-t border-line pt-3 text-[15px] font-semibold text-ink"><span>Total Pembayaran</span><span className="tabular-price">{formatRp(grandTotal)}</span></div>
                </div>
              </div>
              <p className="text-xs leading-[1.45] text-muted">Asal pengiriman mengikuti konfigurasi server. Estimasi ongkir bergantung pada berat paket dan layanan kurir yang dipilih.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
