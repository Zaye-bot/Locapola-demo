import { useState, type FormEvent } from 'react';
import { useParallax } from '../hooks/useParallax';
import { ArrowUpRight, Instagram, MessageCircle, Music2, ShoppingBag, ShoppingCart } from 'lucide-react';
import {
  BRAND_ASSETS,
  CATEGORIES,
  WHATSAPP_CONTACT,
  type CategoryFilter,
  type InfoModalKey,
  type Product,
} from '../data/catalog';
import { categoryPath, sectionHref } from '../lib/routes';

interface FooterProps {
  products: Product[];
  onNavigate: (id: string) => void;
  onSelectCategory: (cat: CategoryFilter) => void;
  onOpenInfo: (key: InfoModalKey) => void;
  onToast: (msg: string) => void;
}

export function Footer({
  products,
  onNavigate,
  onSelectCategory,
  onOpenInfo,
  onToast,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const bgRef = useParallax<HTMLDivElement>(0.2, 100);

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
      className="relative overflow-hidden bg-graphite text-chalk"
      style={{ pointerEvents: 'auto' }}
    >
      <div
        ref={bgRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-12 inset-x-0 z-0 opacity-30 will-change-transform"
        style={{
          backgroundImage: "url('/images/locapola-campaign.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="shell-container relative z-10 px-5 pb-10 pt-20 sm:px-8 lg:pt-24">
        <div className="flex flex-col gap-8 border-b border-chalk/12 pb-16 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-editorial max-w-[16ch] text-[2.375rem] font-semibold leading-[1.02] tracking-[-0.02em] sm:text-[3.375rem]">
              TETAP
              <br />
              TERHUBUNG.
            </h2>
            <p className="mt-3 max-w-[36ch] text-[15px] text-chalk/72">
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
              <span className="w-full text-[13px] font-medium text-chalk/80">
                Kabar koleksi baru (mode pratinjau)
              </span>
              <input
                id="newsletterEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Alamat email kamu"
                className="min-w-[14rem] flex-1 rounded-full border border-chalk/24 bg-chalk/8 px-4.5 py-3 text-sm text-chalk outline-none placeholder:text-chalk/58 focus:border-chalk"
              />
              <button
                type="submit"
                className="whitespace-nowrap shrink-0 rounded-full bg-chalk px-7 py-3 text-[13px] font-medium text-graphite transition-colors hover:bg-pumice"
              >
                GABUNG
              </button>
              {msg && (
                <span className="mt-1 w-full text-xs text-chalk/70">{msg}</span>
              )}
            </form>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={sectionHref('shop')}
              onClick={(event) => {
                event.preventDefault();
                onNavigate('shop');
              }}
              className="group inline-flex items-center gap-3 rounded-full bg-chalk py-1.5 pl-6 pr-1.5 text-[13px] font-medium tracking-[0.02em] text-graphite transition-all duration-200 hover:scale-[1.02] hover:bg-pumice"
            >
              <span>KEMBALI KE KATALOG</span>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-graphite text-chalk">
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </span>
            </a>
            <a
              href={WHATSAPP_CONTACT.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-chalk/28 px-7 py-3 text-[13px] font-medium tracking-[0.02em] text-chalk transition-colors hover:border-chalk/65"
            >
              WHATSAPP
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-12 py-16 md:grid-cols-2 lg:grid-cols-3">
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
            <p className="max-w-[22rem] text-sm leading-[1.55] text-chalk/65">
              Pakaian wanita kontemporer Indonesia.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.06em] text-chalk/72">
              KATEGORI BELANJA
            </h3>
            <ul className="flex flex-col gap-3 text-sm">
              {[
                { id: 'All' as const, label: `Semua Produk (${products.length})`, href: sectionHref('shop') },
                ...CATEGORIES.map((category) => ({
                  id: category.id,
                  label: category.title,
                  href: categoryPath(category.id),
                })),
              ].map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    onClick={(event) => {
                      event.preventDefault();
                      onSelectCategory(link.id);
                    }}
                    className="text-chalk/68 transition-all duration-200 hover:translate-x-1 hover:text-chalk"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.06em] text-chalk/72">
              INFORMASI &amp; KEBIJAKAN
            </h3>
            <ul className="flex flex-col gap-3 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="text-chalk/68 transition-all duration-200 hover:translate-x-1 hover:text-chalk"
                >
                  Tentang Locapola
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('size')}
                  className="text-chalk/68 transition-all duration-200 hover:translate-x-1 hover:text-chalk"
                >
                  Panduan Ukuran
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('shipping')}
                  className="text-chalk/68 transition-all duration-200 hover:translate-x-1 hover:text-chalk"
                >
                  Informasi Pengiriman
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('returns')}
                  className="text-chalk/68 transition-all duration-200 hover:translate-x-1 hover:text-chalk"
                >
                  Kebijakan Pengembalian
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('faq')}
                  className="text-chalk/68 transition-all duration-200 hover:translate-x-1 hover:text-chalk"
                >
                  Tanya Jawab (FAQ)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('privacy')}
                  className="text-chalk/68 transition-all duration-200 hover:translate-x-1 hover:text-chalk"
                >
                  Kebijakan Privasi
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('terms')}
                  className="text-chalk/68 transition-all duration-200 hover:translate-x-1 hover:text-chalk"
                >
                  Syarat &amp; Ketentuan
                </button>
              </li>
            </ul>
          </div>

        </div>

        <div className="border-t border-chalk/12 pt-10">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.06em] text-chalk/72">
                TEMUKAN KAMI
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {[
                  { label: 'Instagram', href: 'https://linktr.ee/locapola', kind: 'ig' },
                  { label: 'TikTok', href: 'https://linktr.ee/locapola', kind: 'tiktok' },
                  { label: 'Shopee ID', href: 'https://linktr.ee/locapola', kind: 'shopee' },
                  { label: 'Shopee MY', href: 'https://linktr.ee/locapola', kind: 'shopee' },
                  { label: 'Shopee SG', href: 'https://linktr.ee/locapola', kind: 'shopee' },
                  { label: 'Lazada', href: 'https://linktr.ee/locapola', kind: 'lazada' },
                ].map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    title={item.label}
                    className="inline-flex items-center gap-2 rounded-full border border-chalk/24 bg-chalk/5 px-3 py-2 text-xs font-medium text-chalk transition-colors hover:border-chalk hover:bg-chalk/15"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-chalk/10">
                      {item.kind === 'ig' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                          <rect x="3" y="3" width="18" height="18" rx="5" />
                          <circle cx="12" cy="12" r="4" />
                          <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
                        </svg>
                      )}
                      {item.kind === 'tiktok' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                          <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.27 8.27 0 004.84 1.55V6.79a4.85 4.85 0 01-1.07-.1z" />
                        </svg>
                      )}
                      {item.kind === 'shopee' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                          <path d="M7 7V6a5 5 0 0110 0v1h1.5a.5.5 0 01.5.5l-1 12a.5.5 0 01-.5.5H6.5a.5.5 0 01-.5-.5l-1-12a.5.5 0 01.5-.5H7zm2 0h6V6a3 3 0 00-6 0v1z" />
                          <path d="M12 9.2c-1.4 0-2.4.7-2.4 1.7 0 .9.7 1.4 2.1 1.7l.8.2c.8.2 1.1.4 1.1.8 0 .5-.5.8-1.4.8-.7 0-1.3-.3-1.6-.9l-1.1.6c.4.9 1.3 1.4 2.7 1.4 1.6 0 2.6-.8 2.6-1.9 0-1-.7-1.5-2.2-1.8l-.8-.2c-.7-.1-1-.4-1-.7 0-.5.5-.8 1.3-.8.6 0 1.1.2 1.4.7l1.1-.6c-.4-.8-1.2-1.3-2.5-1.3z" fill="#fff" />
                        </svg>
                      )}
                      {item.kind === 'lazada' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                          <path d="M6 5h4v11h8v3H6z" />
                        </svg>
                      )}
                    </span>
                    {item.label}
                  </a>
                ))}
              </div>
              <p className="mt-4 text-xs text-chalk/58">
                Anda punya pertanyaan? Kami siap membantu.
              </p>
              <div className="mt-2 flex gap-4 text-xs text-chalk/68">
                <a href="https://linktr.ee/locapola" target="_blank" rel="noopener noreferrer" className="hover:text-chalk">Kontak</a>
                <a href="https://linktr.ee/locapola" target="_blank" rel="noopener noreferrer" className="hover:text-chalk">Bantuan</a>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.06em] text-chalk/72">
                KONTAK
              </h3>
              <a
                href={WHATSAPP_CONTACT.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 text-sm font-semibold text-chalk transition-colors hover:text-chalk"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#25D366] text-white">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                </span>
                WhatsApp
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-chalk/12 pt-8 text-xs text-chalk/58 sm:flex-row">
          <span>© 2026 LOCAPOLA. Hak cipta dilindungi.</span>
          <span>Indonesia</span>
        </div>
      </div>
    </footer>
  );
}
