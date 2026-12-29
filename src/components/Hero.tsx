import { useEffect, useRef } from 'react';
import { BRAND_ASSETS } from '../data/catalog';

interface HeroProps {
  onExplore: () => void;
}

export function Hero({ onExplore }: HeroProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const onScroll = () => {
      if (!imgRef.current) return;
      const y = Math.min(window.scrollY, 400);
      imgRef.current.style.transform = `translate3d(0, ${y * 0.12}px, 0) scale(1.04)`;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <section id="home" className="relative overflow-x-hidden bg-background">
      <div className="grid w-full grid-cols-1 lg:min-h-[calc(100vh-7rem)] lg:grid-cols-[52%_48%]">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface lg:aspect-auto lg:min-h-full">
          <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-background/40 via-transparent to-transparent" />
          <img
            src={BRAND_ASSETS.heroBase}
            alt="Editorial busana wanita kontemporer LOCAPOLA"
            referrerPolicy="no-referrer"
            decoding="async"
            ref={imgRef}
            className="block h-full w-full object-cover object-[center_15%] transition-transform duration-0"
            onError={(e) => {
              e.currentTarget.style.opacity = '0';
            }}
          />
        </div>

        <div className="flex flex-col items-start justify-center gap-8 bg-background px-6 py-12 text-left sm:px-10 sm:py-14 lg:px-12 lg:py-10 xl:px-16">
          <p className="text-[11px] font-medium tracking-[0.12em] text-muted">
            Koleksi LOCAPOLA
          </p>
          <h1 className="font-editorial max-w-[12ch] text-[2.75rem] font-medium leading-[1.02] tracking-[-0.025em] text-foreground sm:text-[3.5rem] xl:text-[4rem]">
            Let everyday bloom
          </h1>
          <p className="max-w-[32ch] text-sm leading-[1.65] text-muted sm:text-base">
            Jelajahi siluet, warna, dan ukuran yang tersedia di katalog.
          </p>
          <button type="button" onClick={onExplore} className="button-primary self-start">
            Lihat koleksi
          </button>
        </div>
      </div>
    </section>
  );
}
