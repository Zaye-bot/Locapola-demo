import { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import type { InfoModalKey } from '../data/catalog';
import {
  loadLocalComments,
  subscribeToLocalComments,
  type LocalOrderComment,
} from '../lib/orderComments';

type InfoContent = Record<InfoModalKey, { title: string; paragraphs: string[] }>;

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
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [openKey, setOpenKey] = useState<InfoModalKey | null>(null);

  useEffect(() => subscribeToLocalComments(() => {
    setComments(loadLocalComments());
    setActiveIndex(0);
  }), []);

  useEffect(() => {
    if (comments.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % comments.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [comments.length]);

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

          <div className="flex flex-col divide-y divide-line border border-line bg-card">
            {INFORMATION_CARDS.map(({ key, title, fallback }) => {
              const content = infoContent?.[key];
              const desc = content?.paragraphs.length ? content.paragraphs.join(' ') : fallback;
              const isOpen = openKey === key;
              return (
                <div key={key} className="bg-card">
                  <button
                    type="button"
                    onClick={() => setOpenKey(isOpen ? null : key)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface/45"
                  >
                    <span className="text-sm font-bold tracking-[0.04em] text-ink">{title}</span>
                    <span className="text-lg text-muted">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm leading-[1.6] text-foreground/75">
                      {content?.paragraphs?.length
                        ? content.paragraphs.map((p, i) => <p key={i} className="mb-2 last:mb-0">{p}</p>)
                        : <p>{fallback}</p>}
                    </div>
                  )}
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
                Pratinjau cerita pelanggan
              </h2>
            </div>
            <span className="max-w-[34ch] text-[13px] leading-6 text-muted">
              Komentar lokal untuk demo. Belum dipublikasikan atau diverifikasi.
            </span>
          </div>

          {comments.length === 0 ? (
            <div className="rounded-none border border-line bg-card p-7 text-sm leading-6 text-muted">
              Belum ada komentar lokal. Isi formulir setelah checkout demo untuk mencoba pratinjau.
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="flex gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ scrollSnapType: 'x mandatory' }}
            >
              {comments.map((comment) => (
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
          )}
        </div>
      </section>
    </>
  );
}