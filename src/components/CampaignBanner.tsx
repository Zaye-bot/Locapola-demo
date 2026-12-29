import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { BRAND_ASSETS } from '../data/catalog';
import { useParallaxImage } from '../hooks/useParallaxImage';
import { sectionHref } from '../lib/routes';

interface CampaignBannerProps {
  onExplore: () => void;
}

export function CampaignBanner({ onExplore }: CampaignBannerProps) {
  const imageRef = useRef<HTMLImageElement | null>(null);
  useParallaxImage(imageRef, 36);

  return (
    <section className="bg-background px-5 py-16 sm:px-8">
      <div className="shell-container relative flex min-h-[28rem] items-end overflow-hidden rounded-none bg-graphite p-8 text-chalk md:min-h-[36rem] md:p-16">
        <img
          ref={imageRef}
          src={BRAND_ASSETS.campaign}
          alt="Editorial gaya kasual LOCAPOLA"
          width={1714}
          height={2285}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-[center_25%] will-change-transform"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-graphite/70" />
        <div className="relative z-10 flex max-w-[36rem] flex-col gap-5">
          <h2 className="font-editorial text-[2.375rem] font-medium leading-[1.04] tracking-[-0.02em] sm:text-[3.375rem]">
            Lihat koleksi LOCAPOLA.
          </h2>
          <p className="text-base leading-[1.55] text-chalk/90">
            Jelajahi siluet, warna, dan ukuran yang tersedia di katalog.
          </p>
          <div>
            <a
              href={sectionHref('shop')}
              onClick={(event) => {
                event.preventDefault();
                onExplore();
              }}
              className="group inline-flex items-center gap-2 rounded-none border border-chalk/60 px-5 py-2.5 text-[13px] font-medium text-chalk transition-colors hover:bg-chalk hover:text-graphite"
            >
              <span>Lihat koleksi</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
