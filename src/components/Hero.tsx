import { BRAND_ASSETS } from '../data/catalog';

export function Hero() {
  return (
    <section id="home" className="relative overflow-hidden bg-ink-deep">
      <div className="mx-auto grid min-h-[32rem] max-w-[1600px] items-stretch lg:min-h-[calc(100vh-7rem)] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="relative z-10 flex flex-col items-center justify-center gap-5 px-6 py-12 text-center lg:items-start lg:py-16 lg:pl-12 lg:pr-4 lg:text-left">
          <img
            src={BRAND_ASSETS.logo}
            alt="Monogram LOCAPOLA"
            width={48}
            height={48}
            referrerPolicy="no-referrer"
            className="mx-auto block h-12 w-12 object-contain lg:mx-0"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />

          <h1
            className="font-hero-display mx-auto max-w-[14ch] text-[2.25rem] font-medium uppercase leading-[0.96] tracking-[0.02em] text-chalk sm:text-[2.75rem] lg:mx-0 xl:text-[3.4rem]"
            style={{ textWrap: 'balance' }}
          >
            LET
            <br />
            EVERYDAY
            <br />
            BLOOM
          </h1>
        </div>

        <div className="relative min-h-[28rem] sm:min-h-[34rem] lg:min-h-0">
          <img
            src={BRAND_ASSETS.heroBase}
            alt="Editorial busana wanita kontemporer LOCAPOLA"
            width={1350}
            height={1688}
            fetchPriority="high"
            referrerPolicy="no-referrer"
            decoding="async"
            className="absolute inset-0 block h-full w-full object-contain object-center"
            onError={(e) => {
              e.currentTarget.style.opacity = '0';
            }}
          />
        </div>
      </div>
    </section>
  );
}
