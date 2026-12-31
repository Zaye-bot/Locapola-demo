import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { productPath } from '../lib/routes';

interface CampaignBannerProps {
  onNavigate: (path: string) => void;
}

interface BannerSlide {
  src: string;
  alt: string;
  width: number;
  height: number;
  href: string;
}

const BANNERS: BannerSlide[] = [
  {
    src: '/images/banner-leody-oneset.png',
    alt: 'Leody Oneset dengan motif bunga pink',
    width: 2172,
    height: 724,
    href: productPath('leody-oneset'),
  },
  {
    src: '/images/banner-elegant-modest.png',
    alt: 'Padu padan busana floral pastel LOCAPOLA',
    width: 2172,
    height: 724,
    href: productPath('aster-blouse'),
  },
  {
    src: '/images/banner-ivy-pleated-pants.png',
    alt: 'Ivy Pleated Pants dalam tiga pilihan warna',
    width: 2172,
    height: 724,
    href: productPath('ivy-pleats-pants'),
  },
];

const ROTATE_MS = 3000;

export function CampaignBanner({ onNavigate }: CampaignBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = BANNERS.length;

  const step = useCallback(
    (delta: number) => {
      setActiveIndex((index) => (index + delta + count) % count);
    },
    [count]
  );

  useEffect(() => {
    if (paused || count <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % count);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  return (
    <section className="bg-background py-16">
      <div
        className="relative w-full overflow-hidden bg-graphite"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div className="relative aspect-[3/1] w-full">
          {BANNERS.map((banner, index) => {
            const active = index === activeIndex;
            return (
              <a
                key={banner.src}
                href={banner.href}
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate(banner.href);
                }}
                aria-label={`Lihat ${banner.alt}`}
                aria-hidden={active ? undefined : true}
                tabIndex={active ? 0 : -1}
                className={`block absolute inset-0 transition-opacity duration-700 ease-out focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-chalk ${
                  active ? 'opacity-100' : 'pointer-events-none opacity-0'
                }`}
              >
                <img
                  src={banner.src}
                  alt={banner.alt}
                  width={banner.width}
                  height={banner.height}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </a>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Banner sebelumnya"
              className="absolute left-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-chalk/40 bg-graphite/55 text-chalk transition-colors hover:bg-graphite/85"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Banner berikutnya"
              className="absolute right-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-chalk/40 bg-graphite/55 text-chalk transition-colors hover:bg-graphite/85"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" strokeWidth={1.8} />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
