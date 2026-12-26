import { ArrowRight } from 'lucide-react';
import { BRAND_ASSETS } from '../data/catalog';

interface CampaignBannerProps {
  onExplore: () => void;
}

export function CampaignBanner({ onExplore }: CampaignBannerProps) {
  return (
    <section className="bg-[#F7F4EF] px-5 py-16 sm:px-8">
      <div className="shell-container relative flex min-h-[28rem] items-end overflow-hidden rounded-[2rem] bg-[#49372F] p-8 text-white md:min-h-[36rem] md:p-16">
        <img
          src={BRAND_ASSETS.campaign}
          alt="Editorial gaya kasual LOCAPOLA"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-[center_25%]"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#252321]/88 via-[#252321]/64 to-[#252321]/25"
        />
        <div className="relative z-10 flex max-w-[36rem] flex-col gap-5">
          <h2
            className="font-editorial text-[2.375rem] font-semibold leading-[1.02] tracking-[-0.02em] sm:text-[3.375rem]"
            style={{ textWrap: 'balance' }}
          >
            TAMPILAN FAVORIT BERIKUTNYA.
          </h2>
          <p className="text-base leading-[1.55] text-white/90">
            Busana yang nyaman menemani aktivitas dari urusan pagi hingga santai sore tanpa perlu
            banyak berpikir.
          </p>
          <div>
            <button
              type="button"
              onClick={onExplore}
              className="group inline-flex items-center gap-3 rounded-full bg-[#F7F4EF] py-1.5 pl-6 pr-1.5 text-[13px] font-medium tracking-[0.02em] text-[#252321] transition-all duration-200 hover:scale-[1.02] hover:bg-white"
            >
              <span>JELAJAHI KOLEKSI</span>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#49372F] text-white">
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
