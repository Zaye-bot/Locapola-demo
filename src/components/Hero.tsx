import { useRef } from 'react';
import { BRAND_ASSETS } from '../data/catalog';
import { useParallaxImage } from '../hooks/useParallaxImage';

export function Hero() {
  const imgRef = useRef<HTMLImageElement | null>(null);
  useParallaxImage(imgRef);
  return (
<<<<<<< HEAD
    <section
      id="home"
      className="relative flex min-h-[32rem] items-center justify-center overflow-hidden bg-surface sm:min-h-[36rem] lg:min-h-[calc(100vh-7rem)]"
    >
      <img
        src={BRAND_ASSETS.heroBase}
        alt="Editorial busana wanita kontemporer LOCAPOLA"
        width={1350}
        height={1688}
        fetchPriority="high"
        referrerPolicy="no-referrer"
        decoding="async"
        ref={imgRef}
        className="absolute inset-0 block h-full w-full object-cover object-[center_20%]"
        onError={(e) => {
          e.currentTarget.style.opacity = '0';
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-ink-deep/60" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center gap-5 px-6 py-12 text-center">
        <img
          src={BRAND_ASSETS.logo}
          alt="Monogram LOCAPOLA"
          width={48}
          height={48}
          referrerPolicy="no-referrer"
          className="mx-auto block h-12 w-12 object-contain"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />

        <h1
          className="font-editorial mx-auto max-w-[14ch] text-[2.25rem] font-medium uppercase leading-[0.96] tracking-[0.02em] text-chalk sm:text-[2.75rem] xl:text-[3.4rem]"
          style={{ textWrap: 'balance' }}
        >
          LET
          <br />
          EVERYDAY
          <br />
          BLOOM
        </h1>

        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-chalk/90">
          LOCAPOLA — KOLEKSI SEHARI-HARI
        </div>
      </div>
    </section>
  );
}
