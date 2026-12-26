import { useState, type FormEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  BRAND_ASSETS,
  type CategoryFilter,
  type InfoModalKey,
} from '../data/catalog';

interface FooterProps {
  onNavigate: (id: string) => void;
  onSelectCategory: (cat: CategoryFilter) => void;
  onOpenInfo: (key: InfoModalKey) => void;
  onSocialClick: (channel: string) => void;
  onToast: (msg: string) => void;
}

export function Footer({
  onNavigate,
  onSelectCategory,
  onOpenInfo,
  onSocialClick,
  onToast,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setMsg('Masukkan alamat email yang valid, misalnya nama@email.com.');
      return;
    }
    setMsg(
      `Pratinjau: ${trimmed} tercatat secara lokal (belum terhubung ke layanan email).`
    );
    setEmail('');
    onToast('Tercatat di mode pratinjau');
  };

  return (
    <footer
      id="contact"
      className="relative overflow-hidden rounded-t-[2rem] bg-[#49372F] text-white"
    >
      <div className="shell-container relative z-10 px-5 pb-10 pt-20 sm:px-8 lg:pt-24">
        <div className="flex flex-col gap-8 border-b border-white/12 pb-16 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-editorial max-w-[16ch] text-[2.375rem] font-semibold leading-[1.02] tracking-[-0.02em] sm:text-[3.375rem]">
              TETAP
              <br />
              TERHUBUNG.
            </h2>
            <p className="mt-3 max-w-[36ch] text-[15px] text-white/72">
              Dapatkan informasi rilis katalog dan penawaran terbaru dari LOCAPOLA.
            </p>
            <form
              onSubmit={handleSubmit}
              className="mt-6 flex max-w-[28rem] flex-wrap gap-2"
              noValidate
            >
              <label htmlFor="newsletterEmail" className="sr-only">
                Alamat email
              </label>
              <span className="w-full text-[13px] font-medium text-white/78">
                Kabar koleksi baru (mode pratinjau)
              </span>
              <input
                id="newsletterEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Alamat email kamu"
                className="min-w-[14rem] flex-1 rounded-full border border-white/24 bg-white/8 px-4.5 py-3 text-sm text-white outline-none placeholder:text-white/55 focus:border-[#B98583]"
              />
              <button
                type="submit"
                className="whitespace-nowrap shrink-0 rounded-full bg-[#F7F4EF] px-7 py-3 text-[13px] font-medium text-[#252321] transition-colors hover:bg-white"
              >
                GABUNG
              </button>
              {msg && (
                <span className="mt-1 w-full text-xs text-white/70">{msg}</span>
              )}
            </form>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="group inline-flex items-center gap-3 rounded-full bg-[#F7F4EF] py-1.5 pl-6 pr-1.5 text-[13px] font-medium tracking-[0.02em] text-[#252321] transition-all duration-200 hover:scale-[1.02] hover:bg-white"
            >
              <span>KEMBALI KE KATALOG</span>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#49372F] text-white">
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSocialClick('whatsapp')}
              className="rounded-full border border-white/28 px-7 py-3 text-[13px] font-medium tracking-[0.02em] text-white transition-colors hover:border-white/65"
            >
              WHATSAPP
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-3.5 flex items-center gap-2 text-xl font-semibold tracking-[0.14em]">
              <img
                src={BRAND_ASSETS.logo}
                alt="Logo LOCAPOLA"
                referrerPolicy="no-referrer"
                className="brand-logo-light h-7 w-7 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <span className="brand-wordmark">LOCAPOLA</span>
            </div>
            <p className="max-w-[22rem] text-sm leading-[1.55] text-white/65">
              Pakaian wanita kontemporer Indonesia.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.06em] text-white/72">
              KATEGORI BELANJA
            </h3>
            <ul className="flex flex-col gap-3 text-sm">
              {[
                { id: 'All' as const, label: 'Semua Produk (12)' },
                { id: 'Tops' as const, label: 'Tops' },
                { id: 'Outerwear' as const, label: 'Outerwear' },
                { id: 'Sets' as const, label: 'Sets' },
                { id: 'Tunics' as const, label: 'Tunics' },
                { id: 'Bottoms' as const, label: 'Bottoms' },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(link.id)}
                    className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.06em] text-white/72">
              INFORMASI &amp; KEBIJAKAN
            </h3>
            <ul className="flex flex-col gap-3 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Tentang Locapola
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('size')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Panduan Ukuran
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('shipping')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Informasi Pengiriman
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('returns')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Kebijakan Pengembalian
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('faq')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Tanya Jawab (FAQ)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('privacy')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Kebijakan Privasi
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('terms')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Syarat &amp; Ketentuan
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.06em] text-white/72">
              KONTAK &amp; DUKUNGAN
            </h3>
            <ul className="flex flex-col gap-3 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('support')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Layanan Pelanggan
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSocialClick('instagram')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  Instagram
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSocialClick('tiktok')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  TikTok Shop
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSocialClick('whatsapp')}
                  className="text-white/68 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  WhatsApp
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/12 pt-8 text-xs text-white/55 sm:flex-row">
          <span>© 2026 LOCAPOLA. Hak cipta dilindungi.</span>
          <span>Indonesia</span>
        </div>
      </div>
    </footer>
  );
}
