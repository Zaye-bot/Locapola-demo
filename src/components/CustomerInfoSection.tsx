import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Star } from 'lucide-react';
import type { InfoModalKey } from '../data/catalog';
import {
  loadLocalComments,
  subscribeToLocalComments,
  type LocalOrderComment,
} from '../lib/orderComments';

type InfoContent = Record<InfoModalKey, { title: string; paragraphs: string[] }>;

const DEMO_STORIES: LocalOrderComment[] = [
  {
    id: 'demo-1',
    name: 'Rani Puspita',
    rating: 5,
    createdAt: '2026-11-18T09:00:00.000Z',
    message:
      'Aster Blouse warna Mahogany jadi andalan buat kerja. Potongannya nyaman dan ukuran S-M pas di badan. Pengiriman juga rapi.',
  },
  {
    id: 'demo-2',
    name: 'Nadia Salsabila',
    rating: 5,
    createdAt: '2026-11-22T10:30:00.000Z',
    message:
      'Beli Mariposa Oneset warna olive buat acara keluarga. Bahannya adem, warnanya sesuai foto, dan tingginya pas.',
  },
  {
    id: 'demo-3',
    name: 'Dewi Kartika',
    rating: 5,
    createdAt: '2026-12-02T13:15:00.000Z',
    message:
      'Ivy Pleats Pants warna Beige bikin tampilan rapi tanpa ribet. Panduan ukurannya membantu banget waktu pilih ukuran L/XL.',
  },
  {
    id: 'demo-4',
    name: 'Sinta Maharani',
    rating: 4,
    createdAt: '2026-12-08T08:45:00.000Z',
    message:
      'Poppy Smock Top motif Butter cream lucu dan ringan. Ukuran One Size-nya melar, jadi tetap nyaman dipakai seharian.',
  },
  {
    id: 'demo-5',
    name: 'Alya Ramadhani',
    rating: 5,
    createdAt: '2026-12-14T15:20:00.000Z',
    message:
      'Viola Top Plaid Brown sering banget dipakai buat kuliah. Modelnya simpel dan gampang dipadukan sama celana apa aja.',
  },
];

const INFORMATION_CARDS: Array<{
  key: InfoModalKey;
  title: string;
  fallback: string;
}> = [
  {
    key: 'faq',
    title: 'CARA PEMESANAN',
    fallback: 'Pilih produk, warna, dan ukuran yang tersedia, masukkan ke tas belanja, lalu lanjutkan ke halaman checkout.',
  },
  {
    key: 'shipping',
    title: 'PENGIRIMAN',
    fallback: 'Detail ekspedisi, estimasi waktu pengiriman, dan ongkos kirim dikonfirmasi sesuai alamat tujuan saat checkout.',
  },
  {
    key: 'returns',
    title: 'PENUKARAN & BANTUAN',
    fallback: 'Informasi kebijakan penukaran dan bantuan pelanggan tersedia melalui kanal resmi LOCAPOLA.',
  },
  {
    key: 'size',
    title: 'UKURAN KATALOG',
    fallback: 'Setiap produk dilengkapi spesifikasi lingkar dada, pinggang, atau panjang dalam satuan sentimeter.',
  },
];

export function CustomerInfoSection({ infoContent }: { infoContent?: InfoContent }) {
  const [comments, setComments] = useState<LocalOrderComment[]>(() => loadLocalComments());
  const [openInfoKey, setOpenInfoKey] = useState<InfoModalKey | null>('faq');
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => subscribeToLocalComments(() => {
    setComments(loadLocalComments());
    setActiveIndex(0);
  }), []);

  const stories = comments.length > 0 ? comments : DEMO_STORIES;

  useEffect(() => {
    if (stories.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % stories.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [stories.length]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    if (!card) return;
    const gap = 20;
    const step = card.offsetWidth + gap;
    el.scrollTo({ left: activeIndex * step, behavior: 'smooth' });
  }, [activeIndex]);

  return (
    <>
      <section id="info" className="border-t border-line bg-card">
        <div className="shell-container px-5 py-20 sm:px-8">
          <div className="mb-10">
            <h2 className="font-editorial text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[3.125rem]">
              Informasi pelanggan
            </h2>
          </div>

          <div className="mx-auto max-w-4xl border-y border-line bg-card">
            {INFORMATION_CARDS.map(({ key, title, fallback }) => {
              const content = infoContent?.[key];
              const isOpen = openInfoKey === key;
              const buttonId = `customer-info-${key}-button`;
              const panelId = `customer-info-${key}-panel`;
              return (
                <div key={key} className="border-b border-line last:border-b-0">
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenInfoKey(isOpen ? null : key)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition-colors hover:bg-surface/45 sm:px-6"
                    >
                      <span className="text-sm font-bold tracking-[0.04em] text-ink">{title}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-5 w-5 shrink-0 text-ink transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="border-t border-line px-5 py-5 sm:px-6"
                  >
                    {content?.paragraphs.length ? (
                      <div className="space-y-3 text-sm leading-[1.7] text-foreground/80">
                        {content.paragraphs.map((paragraph, index) => (
                          <p key={index}>{paragraph}</p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm leading-[1.7] text-foreground/80">{fallback}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-surface" id="order-comments">
        <div className="shell-container px-5 py-20 sm:px-8">
          <div className="mb-10 flex flex-col justify-between gap-3.5 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-medium tracking-[0.12em] text-muted">Cerita komunitas</p>
              <h2 className="font-editorial mt-3 text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[3.125rem]">
                Cerita pelanggan
              </h2>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="flex gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ scrollSnapType: 'x mandatory' }}
          >
            {stories.map((comment) => (
              <article
                key={comment.id}
                className="flex w-[85%] shrink-0 flex-col rounded-none border border-line bg-card p-6 sm:w-[48%] lg:w-[32%]"
                style={{ scrollSnapAlign: 'start' }}
              >
                <div className="flex items-center gap-1 text-[#A84540]" aria-label={`Rating ${comment.rating} dari 5`}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Star key={value} className="h-4 w-4" fill={value <= comment.rating ? 'currentColor' : 'none'} />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-sm leading-7 text-foreground/80">“{comment.message}”</p>
                <div className="mt-5 flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-on-ink">
                    {comment.name
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase() || '')
                      .join('') || 'P'}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{comment.name}</p>
                    <p className="truncate text-xs text-muted">
                      {new Date(comment.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}