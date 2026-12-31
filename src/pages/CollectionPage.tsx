import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { LookbookItem, Product } from '../data/catalog';
import { Breadcrumb } from '../components/Breadcrumb';
import { LookbookSection } from '../components/LookbookSection';
import { CategorySpread } from '../components/CategorySpread';
import { productPath } from '../lib/routes';

interface CollectionPageProps {
  products: Product[];
  lookbookItems: LookbookItem[];
  onOpenLightbox: (index: number) => void;
  onNavigate: (path: string) => void;
  onSelectCategory: (category: 'Tops' | 'Outerwear' | 'Bottoms') => void;
}

export function CollectionPage({
  products,
  lookbookItems,
  onOpenLightbox,
  onNavigate,
  onSelectCategory,
}: CollectionPageProps) {
  const slides = useMemo(() => {
    const combined: LookbookItem[] = [...lookbookItems];
    for (const product of products) {
      const src = product.img || product.images[0];
      if (src && !combined.some((item) => item.src === src)) {
        combined.push({ src, cap: product.name, productId: product.id });
      }
    }
    return combined;
  }, [lookbookItems, products]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= slides.length) setActiveIndex(0);
  }, [activeIndex, slides.length]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, slides.length]);

  const activeSlide = slides[activeIndex];
  const go = (delta: number) => {
    if (slides.length <= 1) return;
    setActiveIndex((index) => (index + delta + slides.length) % slides.length);
  };

  return (
    <>
      <Breadcrumb
        items={[
          { name: 'Beranda', path: '/' },
          { name: 'Koleksi', path: '/koleksi' },
        ]}
        onNavigate={onNavigate}
      />

      <section className="bg-background">
        <div className="shell-container px-5 pb-10 pt-8 sm:px-8 sm:pt-10">
          <p className="text-[11px] font-medium tracking-[0.12em] text-muted">Koleksi</p>
          <h1 className="font-editorial mt-3 max-w-[16ch] text-[2.5rem] font-semibold leading-[1.03] tracking-[-0.02em] text-ink sm:text-[3.5rem]">
            Gaya di setiap momen.
          </h1>
          <p className="mt-4 max-w-[52ch] text-sm leading-[1.7] text-muted">
            Jelajahi foto koleksi LOCAPOLA, padu padan warna, dan siluet pilihan untuk
            rutinitas harian maupun acara spesial.
          </p>
        </div>

        <div className="shell-container px-5 sm:px-8">
          <div
            className="relative overflow-hidden rounded-2xl border border-line bg-surface"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={() => setPaused(false)}
          >
            {activeSlide && (
              <button
                type="button"
                onClick={() => {
                  const lightboxIndex = lookbookItems.findIndex(
                    (item) => item.src === activeSlide.src
                  );
                  if (lightboxIndex >= 0) onOpenLightbox(lightboxIndex);
                  else onNavigate(productPath(activeSlide.productId));
                }}
                aria-label={`Lihat foto ${activeSlide.cap}`}
                className="block aspect-[4/5] w-full cursor-pointer sm:aspect-[16/10]"
              >
                <img
                  key={activeSlide.src}
                  src={activeSlide.src}
                  alt={activeSlide.cap}
                  width={1350}
                  height={844}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-[center_22%]"
                />
              </button>
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(to_top,rgba(41,39,35,0.82),transparent)]"
            />

            {activeSlide && (
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 sm:inset-x-6 sm:bottom-6">
                <p className="max-w-[60%] text-sm font-medium text-chalk sm:text-base">
                  {activeSlide.cap}
                </p>
                <a
                  href={productPath(activeSlide.productId)}
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigate(productPath(activeSlide.productId));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-chalk/60 bg-graphite/40 px-4 py-2 text-xs font-medium text-chalk backdrop-blur-none transition-colors hover:bg-chalk hover:text-graphite"
                >
                  Lihat produk
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Foto sebelumnya"
                  className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-card/90 text-ink transition-colors hover:bg-card"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Foto berikutnya"
                  className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-card/90 text-ink transition-colors hover:bg-card"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {slides.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {slides.map((slide, index) => (
                <button
                  key={slide.src}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Tampilkan foto ${index + 1}: ${slide.cap}`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    index === activeIndex ? 'w-7 bg-ink' : 'w-2 bg-ink/25 hover:bg-ink/50'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <LookbookSection items={lookbookItems} onOpenLightbox={onOpenLightbox} />

      <CategorySpread onSelectCategory={onSelectCategory} />
    </>
  );
}
