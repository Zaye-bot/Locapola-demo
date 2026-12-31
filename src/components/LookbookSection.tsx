import type { LookbookItem } from '../data/catalog';

interface LookbookSectionProps {
  items: LookbookItem[];
  onOpenLightbox: (index: number) => void;
}

const SPAN_CLASSES = [
  'col-span-2 aspect-[4/3] lg:col-span-7 lg:row-span-2 lg:aspect-auto lg:min-h-[34rem]',
  'aspect-[4/5] lg:col-span-5 lg:aspect-auto lg:min-h-[16.25rem]',
  'aspect-[4/5] lg:col-span-5 lg:aspect-auto lg:min-h-[16.25rem]',
  'aspect-[4/5] lg:col-span-4 lg:aspect-auto lg:min-h-[23rem]',
  'aspect-[4/5] lg:col-span-4 lg:aspect-auto lg:min-h-[23rem]',
  'aspect-[4/5] lg:col-span-4 lg:aspect-auto lg:min-h-[23rem]',
  'aspect-[4/5] lg:col-span-5 lg:aspect-auto lg:min-h-[20rem]',
  'aspect-[4/5] lg:col-span-7 lg:aspect-auto lg:min-h-[20rem]',
  'aspect-[4/5] lg:col-span-4 lg:aspect-auto lg:min-h-[22rem]',
  'aspect-[4/5] lg:col-span-4 lg:aspect-auto lg:min-h-[22rem]',
  'aspect-[4/5] lg:col-span-4 lg:aspect-auto lg:min-h-[22rem]',
  'col-span-2 aspect-[4/3] lg:col-span-12 lg:aspect-auto lg:min-h-[24rem]',
];

export function LookbookSection({ items, onOpenLightbox }: LookbookSectionProps) {
  return (
    <section id="lookbook" className="bg-background">
      <div className="shell-container px-5 pb-16 pt-10 sm:px-8 sm:pb-20 lg:pb-24">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12 lg:gap-5">
          {items.map((item, idx) => (
            <button
              key={`${item.src}-${idx}`}
              type="button"
              onClick={() => onOpenLightbox(idx)}
              aria-label={`Lihat foto ${item.cap}`}
              className={`group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-surface text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                SPAN_CLASSES[idx % SPAN_CLASSES.length]
              }`}
            >
              <img
                src={item.src}
                alt={item.cap}
                width={960}
                height={1280}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover object-[center_25%] transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
