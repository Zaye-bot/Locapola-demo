import { useRef, useState, type FormEvent } from 'react';
import { createMidtransPayment, type ShippingSelection } from '../lib/payments';
import { X } from 'lucide-react';
import { calculateCartTotals, formatRp, type CartItem } from '../data/catalog';

import { overlayExitClasses } from '../lib/overlayClasses';
import { useExitPresence } from '../hooks/useExitPresence';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onCompleteOrder: (purchasedItems?: CartItem[], orderId?: string) => void;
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

  const [destinationQuery, setDestinationQuery] = useState('');
  const [destinations, setDestinations] = useState<{ id: string; label: string }[]>([]);
  const [destinationLoading, setDestinationLoading] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState<{ id: string; label: string } | null>(null);
  const [shippingServices, setShippingServices] = useState<
    { courier: string; courierName: string; service: string; description: string; cost: number; etd: string }[]
  >([]);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [selectedServiceIndex, setSelectedServiceIndex] = useState<number | null>(null);
  const mounted = useExitPresence(open);
  useDialogFocus(open && mounted, dialogRef, onClose);

  if (!mounted) return null;

  const { subtotal, discount, discountLabel, total: productTotal } = calculateCartTotals(items);
  const weightGrams = Math.max(200, items.reduce((sum, item) => sum + item.qty, 0) * 200);
  const selectedService = selectedServiceIndex !== null ? shippingServices[selectedServiceIndex] : null;
  const shippingCost = selectedService?.cost ?? 0;
  const grandTotal = productTotal + shippingCost;

  const searchDestinations = async () => {
    const query = destinationQuery.trim();
    if (query.length < 3) {
      setShippingError('Ketik minimal 3 huruf nama kota/kabupaten.');
      return;
    }
    setDestinationLoading(true);
    setShippingError(null);
    try {
      const response = await fetch(`/api/shipping/destinations?search=${encodeURIComponent(query)}`);
      const data = (await response.json().catch(() => null)) as { data?: { id: string; label: string }[]; error?: string } | null;
      if (!response.ok) throw new Error(data?.error || 'Gagal mencari tujuan.');
      setDestinations(data?.data ?? []);
      if ((data?.data ?? []).length === 0) setShippingError('Tujuan tidak ditemukan. Coba nama kota lain.');
    } catch (error) {
      setShippingError(error instanceof Error ? error.message : 'Gagal mencari tujuan.');
    } finally {
      setDestinationLoading(false);
    }
  };

  const loadShippingCosts = async (destination: { id: string; label: string }) => {
    setSelectedDestination(destination);
    setShippingServices([]);
    setSelectedServiceIndex(null);
    setShippingLoading(true);
    setShippingError(null);
    try {
      const response = await fetch('/api/shipping/cost', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destinationId: destination.id, weightGrams }),
      });
      const data = (await response.json().catch(() => null)) as
        | { data?: { courier: string; courierName: string; service: string; description: string; cost: number; etd: string }[]; error?: string }
        | null;
      if (!response.ok) throw new Error(data?.error || 'Gagal menghitung ongkos kirim.');
      setShippingServices(data?.data ?? []);
      if ((data?.data ?? []).length === 0) setShippingError('Tidak ada layanan pengiriman tersedia.');
    } catch (error) {
      setShippingError(error instanceof Error ? error.message : 'Gagal menghitung ongkos kirim.');
    } finally {
      setShippingLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setPayError(null);
    try {
      const shipping: ShippingSelection | undefined = selectedService
        ? { cost: selectedService.cost, label: `${selectedService.courierName} ${selectedService.service}`.trim() }
        : undefined;
      const payment = await createMidtransPayment(
        items,
        {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          postal: postal.trim(),
        },
        shipping,
      );
      onCompleteOrder(items, payment.orderId);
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

              <div className="border border-line bg-background p-4 text-xs leading-[1.5] text-ink">
                <p className="mb-2 font-semibold uppercase tracking-[0.08em]">Pengiriman (RajaOngkir)</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={destinationQuery}
                    onChange={(e) => setDestinationQuery(e.target.value)}
                    placeholder="Ketik kota/kabupaten tujuan"
                    className="field-control flex-1"
                  />
                  <button type="button" onClick={searchDestinations} disabled={destinationLoading} className="button-secondary px-3">
                    {destinationLoading ? 'Mencari...' : 'Cari'}
                  </button>
                </div>
                {destinations.length > 0 && (
                  <select
                    className="field-control mt-2 w-full"
                    value={selectedDestination?.id ?? ''}
                    onChange={(e) => {
                      const found = destinations.find((d) => d.id === e.target.value);
                      if (found) void loadShippingCosts(found);
                    }}
                  >
                    <option value="">Pilih tujuan</option>
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                )}
                {shippingLoading && <p className="mt-2 text-muted">Menghitung ongkos kirim...</p>}
                {shippingServices.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {shippingServices.map((service, index) => (
                      <label key={`${service.courier}-${service.service}-${index}`} className="flex items-start gap-2 border border-line bg-card p-2">
                        <input
                          type="radio"
                          name="shippingService"
                          checked={selectedServiceIndex === index}
                          onChange={() => setSelectedServiceIndex(index)}
                        />
                        <span className="flex-1">
                          <span className="font-medium">{service.courierName} {service.service}</span>
                          <span className="block text-[11px] text-muted">
                            {service.description} {service.etd ? `• Est. ${service.etd}` : ''}
                          </span>
                        </span>
                        <span className="tabular-price font-semibold">{formatRp(service.cost)}</span>
                      </label>
                    ))}
                  </div>
                )}
                {shippingError && <p className="mt-2 text-[#7A2E2A]">{shippingError}</p>}
                <p className="mt-2 text-[11px] text-muted">Berat estimasi: {weightGrams} g. Jika Komerce belum terhubung, isi API key di .env.</p>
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
                  <span className="tabular-price">{shippingCost > 0 ? formatRp(shippingCost) : 'Pilih layanan'}</span>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-[15px] font-semibold text-ink">
                  <span>Total Pembayaran</span>
                  <span className="tabular-price">{formatRp(grandTotal)}</span>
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
