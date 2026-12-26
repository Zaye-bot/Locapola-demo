import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES, type CategoryFilter } from '../data/catalog';

interface CategorySpreadProps {
  onSelectCategory: (cat: Exclude<CategoryFilter, 'All'>) => void;
}

export function CategorySpread({ onSelectCategory }: CategorySpreadProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [displayIdx, setDisplayIdx] = useState(0);
  const [isSwitching, setIsSwitching] = useState(false);

  useEffect(() => {
    CATEGORIES.forEach((c) => {
      const pre = new Image();
      pre.src = c.img;
    });
  }, []);

  useEffect(() => {
    if (activeIdx === displayIdx) return;
    setIsSwitching(true);
    const timer = window.setTimeout(() => {
      setDisplayIdx(activeIdx);
      setIsSwitching(false);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [activeIdx, displayIdx]);

  const current = CATEGORIES[displayIdx];

  return (
    <section id="collection" className="bg-[#F7F4EF]">
      <div className="shell-container px-5 py-14 sm:px-8 sm:py-20 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-16">
          <div className="relative flex min-h-[26rem] items-end justify-center overflow-hidden bg-[#F7F4EF] sm:min-h-[34rem] lg:min-h-[41rem]">
            <img
              src={current.img}
              alt={current.alt}
              referrerPolicy="no-referrer"
              className={`block h-[26rem] w-auto max-w-full object-contain object-bottom transition-all duration-300 ease-out sm:h-[34rem] lg:h-[41rem] ${
                isSwitching ? 'scale-[0.985] opacity-30' : 'scale-100 opacity-100'
              }`}
              onError={(e) => {
                e.currentTarget.style.opacity = '0';
              }}
            />
          </div>

          <div className="flex flex-col justify-center py-2">
            <p className="mb-7 text-[11.5px] font-semibold uppercase tracking-[0.22em] text-[#49372F]/60 lg:mb-9">
              BELANJA PER KATEGORI
            </p>
            <div className="flex flex-col border-t border-[#49372F]/15" role="list">
              {CATEGORIES.map((cat, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="listitem"
                    aria-label={`Lihat kategori ${cat.title}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onFocus={() => setActiveIdx(idx)}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`group flex w-full items-baseline justify-between gap-5 border-b border-[#49372F]/15 py-5 text-left transition-colors duration-200 lg:py-6 ${
                      isActive ? 'cat-active' : ''
                    }`}
                  >
                    <span className="flex items-baseline gap-4">
                      <span
                        className={`tabular-price text-xs font-medium tracking-[0.14em] transition-colors ${
                          isActive
                            ? 'text-[#49372F]'
                            : 'text-[#49372F]/50 group-hover:text-[#49372F]'
                        }`}
                      >
                        {cat.num}
                      </span>
                      <span
                        className={`cat-underline font-editorial text-[1.85rem] font-medium leading-[1.08] tracking-[0.04em] transition-all duration-300 sm:text-[2.35rem] ${
                          isActive
                            ? 'translate-x-1 text-[#49372F]'
                            : 'text-[#49372F]/75 group-hover:translate-x-1 group-hover:text-[#49372F]'
                        }`}
                      >
                        {cat.title}
                      </span>
                    </span>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-all duration-300 ${
                        isActive
                          ? 'translate-x-1 text-[#49372F]'
                          : 'text-[#49372F]/40 group-hover:translate-x-1 group-hover:text-[#49372F]'
                      }`}
                      strokeWidth={1.7}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
