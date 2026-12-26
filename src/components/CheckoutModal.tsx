import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  PROMOTIONS,
  calculateCartTotals,
  formatRp,
  type CartItem,
} from '../data/catalog';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onCompleteOrder: () => void;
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
}

export function CheckoutModal({
  open,
  items,
  onClose,
  onCompleteOrder,
}: CheckoutModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postal, setPostal] = useState('');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  if (!open) return null;

  const { subtotal, discount, discountLabel, total } = calculateCartTotals(items);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const orderId = 'LCP-' + Date.now().toString().slice(-6);
    setReceipt({
      orderId,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      postal: postal.trim(),
      total,
    });
  };

  const handleFinish = () => {
    setReceipt(null);
    setName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setCity('');
    setPostal('');
    onCompleteOrder();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252321]/48 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout LOCAPOLA"
      onClick={(e) => {
        if (e.target === e.currentTarget && !receipt) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-[48rem] overflow-y-auto rounded-[1.5rem] bg-white text-[#252321] shadow-[0_25px_50px_-12px_rgba(37,35,33,0.28)]">
        <button
          type="button"
          onClick={receipt ? handleFinish : onClose}
          aria-label="Tutup checkout"
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-[#E8DED2] text-[#49372F] transition-colors hover:bg-[#DDD1C3]"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        {receipt ? (
          <div className="mx-auto max-w-[44rem] p-8 sm:p-10">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#7C7169]">
              Konfirmasi Pesanan (Mode Demo)
            </p>
            <h2 className="font-editorial mb-3 mt-1.5 text-3xl font-semibold text-[#49372F]">
              Pesanan Tercatat: {receipt.orderId}
            </h2>
            <p className="mb-5 text-sm text-[#252321]/78">
              Status Pembayaran: <strong>MENUNGGU PEMBAYARAN — MODE DEMO</strong> (payment gateway
              belum terhubung).
            </p>
            <div className="mb-5 space-y-2 border-y border-[#E2D9CE] py-4 text-[13.5px]">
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
              <div className="flex justify-between gap-4 border-t border-[#E2D9CE] pt-3 text-[15px] font-semibold text-[#49372F]">
                <span>Total Estimasi</span>
                <span className="tabular-price">{formatRp(receipt.total)}</span>
              </div>
            </div>
            <p className="mb-6 text-sm leading-[1.55] text-[#252321]/75">
              <strong>Langkah Selanjutnya:</strong> Setelah backend &amp; payment gateway (Midtrans /
              Xendit) terhubung, pelanggan akan diarahkan ke halaman pembayaran resmi atau menerima
              konfirmasi WhatsApp otomatis.
            </p>
            <button
              type="button"
              onClick={handleFinish}
              className="rounded-full bg-[#49372F] px-7 py-3 text-[13px] font-medium text-white transition-colors hover:bg-[#252321]"
            >
              Kembali ke Katalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 bg-white md:grid-cols-[1.15fr_0.85fr]">
            <div className="border-b border-[#E2D9CE] p-6 sm:p-8 md:border-b-0 md:border-r">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7C7169]">
                Checkout LOCAPOLA
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#49372F]">
                Informasi Pelanggan &amp; Pengiriman
              </h2>

              <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3.5">
                <div>
                  <label
                    htmlFor="coName"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7C7169]"
                  >
                    Nama Lengkap *
                  </label>
                  <input
                    id="coName"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama lengkap penerima"
                    className="w-full border border-[#E2D9CE] bg-white px-3 py-2.5 text-[13.5px] text-[#49372F] focus:border-[#49372F] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="coEmail"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7C7169]"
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
                      className="w-full border border-[#E2D9CE] bg-white px-3 py-2.5 text-[13.5px] text-[#49372F] focus:border-[#49372F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="coPhone"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7C7169]"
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
                      className="w-full border border-[#E2D9CE] bg-white px-3 py-2.5 text-[13.5px] text-[#49372F] focus:border-[#49372F] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="coAddress"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7C7169]"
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
                    className="w-full border border-[#E2D9CE] bg-white px-3 py-2.5 text-[13.5px] text-[#49372F] focus:border-[#49372F] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="coCity"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7C7169]"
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
                      className="w-full border border-[#E2D9CE] bg-white px-3 py-2.5 text-[13.5px] text-[#49372F] focus:border-[#49372F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="coPostal"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7C7169]"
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
                      className="w-full border border-[#E2D9CE] bg-white px-3 py-2.5 text-[13.5px] text-[#49372F] focus:border-[#49372F] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="border border-[#E2D9CE] bg-[#F7F4EF] px-4 py-3 text-xs leading-[1.5] text-[#49372F]">
                  <strong>Integrasi Pembayaran ({PROMOTIONS.paymentGateway.provider})</strong>
                  <br />
                  Status: <em>{PROMOTIONS.paymentGateway.modeLabel}</em>. Transaksi belum terhubung
                  ke payment gateway aktif sehingga pesanan akan dibuat dalam mode demo dengan
                  status menunggu pembayaran.
                </div>

                <button
                  type="submit"
                  className="mt-1 w-full rounded-full bg-[#49372F] px-7 py-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#252321]"
                >
                  Buat Pesanan (Mode Demo)
                </button>
              </form>
            </div>

            <div className="flex flex-col justify-between gap-5 bg-[#F7F4EF] p-6 sm:p-8">
              <div>
                <h3 className="font-editorial mb-3.5 text-xl font-semibold text-[#49372F]">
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
                <div className="mt-3 space-y-1.5 border-t border-[#E2D9CE] pt-3 text-[13.5px]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-price">{formatRp(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#9D6A68]">
                      <span>{discountLabel}</span>
                      <span className="tabular-price">-{formatRp(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Ongkos Kirim</span>
                    <span className="text-right text-xs text-[#7C7169]">
                      Dihitung saat konfirmasi
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E2D9CE] pt-3 text-[15px] font-semibold text-[#49372F]">
                    <span>Total Pembayaran</span>
                    <span className="tabular-price">{formatRp(total)}</span>
                  </div>
                </div>
              </div>

              <p className="text-xs leading-[1.45] text-[#7C7169]">
                Catatan arsitektur: Harga akhir dan ketersediaan stok akan diverifikasi ulang oleh
                backend sebelum token transaksi Midtrans/Xendit dibuat.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
