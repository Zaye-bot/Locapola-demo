import { LOOKBOOK_ITEMS } from '../data/catalog';

interface LookbookSectionProps {
  onOpenLightbox: (index: number) => void;
}

const SPAN_CLASSES = [
  'aspect-[4/5] lg:col-span-4 lg:row-span-2 lg:aspect-auto lg:min-h-[33rem]',
  'aspect-[4/3] lg:col-span-4 lg:aspect-auto lg:min-h-[16rem]',
  'aspect-[4/5] lg:col-span-4 lg:aspect-auto lg:min-h-[16rem]',
  'aspect-[4/3] lg:col-span-5 lg:aspect-auto lg:min-h-[16rem]',
  'aspect-[4/5] lg:col-span-3 lg:aspect-auto lg:min-h-[16rem]',
  'aspect-[4/5] lg:col-span-12 lg:aspect-auto lg:h-[22rem]',
];

export function LookbookSection({ onOpenLightbox }: LookbookSectionProps) {
  return (
    <section id="lookbook" className="bg-[#F7F4EF]">
      <div className="shell-container px-5 pb-20 pt-12 sm:px-8 lg:pb-28">
        <div className="mb-10 flex flex-col justify-between gap-3.5 md:flex-row md:items-end">
          <h2 className="font-editorial text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-[#49372F] sm:text-[3.125rem]">
            GAYA DI SETIAP MOMEN.
          </h2>
          <p className="max-w-[38ch] text-[15px] leading-[1.55] text-[#49372F]/72">
            Inspirasi nyata memadukan koleksi LOCAPOLA untuk berbagai agenda sepanjang minggu.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-12 lg:gap-5">
          {LOOKBOOK_ITEMS.map((item, idx) => (
            <button
              key={item.cap}
              type="button"
              onClick={() => onOpenLightbox(idx)}
              aria-label={`Lihat ${item.cap}`}
              className={`group relative cursor-zoom-in overflow-hidden rounded-[1.25rem] bg-[#E8DED2] text-left ${SPAN_CLASSES[idx]}`}
            >
              <img
                src={item.src}
                alt={item.cap}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-[center_20%] transition-transform duration-500 ease-out group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
              />
              <span className="absolute bottom-3.5 left-3.5 rounded-full bg-[#252321]/78 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
                {item.cap}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
