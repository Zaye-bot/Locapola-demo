import { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { InfoModalKey } from '../data/catalog';

type InfoContent = Record<InfoModalKey, { title: string; paragraphs: string[] }>;

type CommentItem = {
  id: string;
  name: string;
  message: string;
  rating: number;
  createdAt: string;
};

const COMMENTS_KEY = 'locapola_order_comments_v1';

function loadComments(): CommentItem[] {
  try {
    const raw = window.localStorage.getItem(COMMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CommentItem[]) : [];
  } catch {
    return [];
  }
}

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
  const [comments, setComments] = useState<CommentItem[]>(() => loadComments());
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMMENTS_KEY, JSON.stringify(comments));
    } catch {
      // ignore
    }
  }, [comments]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supabase) return;
      const { data, error } = await supabase
        .from('order_comments')
        .select('id, customer_name, message, rating, created_at')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(11);
      if (cancelled || error || !data) return;
      const mapped = data.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        name: String(row.customer_name || 'Pelanggan'),
        message: String(row.message || ''),
        rating: Number(row.rating || 5),
        createdAt: String(row.created_at || new Date().toISOString()),
      }));
      if (mapped.length > 0) setComments(mapped);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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
              INFORMASI PELANGGAN.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INFORMATION_CARDS.map(({ key, title, fallback }) => {
              const content = infoContent?.[key];
              const desc = content?.paragraphs.length ? content.paragraphs.join(' ') : fallback;
              return (
                <div
                  key={key}
                  className="flex flex-col gap-3.5 rounded-[1.25rem] border border-line bg-card p-6 transition-colors duration-200 hover:border-ink hover:bg-surface/45"
                >
                  <h3 className="text-sm font-bold tracking-[0.04em] text-ink">{title}</h3>
                  <p className="line-clamp-4 text-sm leading-[1.55] text-foreground/70" title={desc}>{desc}</p>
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
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">CERITA KOMUNITAS</p>
              <h2 className="font-editorial mt-3 text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[3.125rem]">
                Dipakai Dengan Percaya Diri.
              </h2>
            </div>
            <span className="max-w-[34ch] text-[13px] leading-6 text-muted">
              Ulasan dari pelanggan yang sudah menyelesaikan pesanan.
            </span>
          </div>

          {comments.length === 0 ? (
            <div className="rounded-[1.25rem] border border-line bg-card p-7 text-sm leading-6 text-muted">
              Belum ada komentar. Jadi yang pertama setelah pesanan Anda sampai.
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
                  className="flex w-[85%] shrink-0 flex-col rounded-[1.25rem] border border-line bg-card p-6 sm:w-[48%] lg:w-[32%]"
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