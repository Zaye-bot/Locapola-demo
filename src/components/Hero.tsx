import { BRAND_ASSETS } from '../data/catalog';

export function Hero() {
  return (
    <section id="home" className="relative overflow-x-hidden bg-[#F7F5F0]">
      <div className="grid w-full grid-cols-1 lg:min-h-[calc(100vh-7rem)] lg:grid-cols-[52%_48%]">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#E8DED2] lg:aspect-auto lg:min-h-full">
          <img
            src={BRAND_ASSETS.heroBase}
            alt="Editorial busana wanita kontemporer LOCAPOLA"
            referrerPolicy="no-referrer"
            decoding="async"
            className="block h-full w-full object-cover object-[center_15%]"
            onError={(e) => {
              e.currentTarget.style.opacity = '0';
            }}
          />
        </div>

        <div className="flex flex-col items-center justify-between gap-6 bg-[#F7F5F0] px-6 py-9 text-center sm:px-10 sm:py-10 lg:gap-5 lg:px-12 lg:py-8">
          <img
            src={BRAND_ASSETS.logo}
            alt="Monogram LOCAPOLA"
            referrerPolicy="no-referrer"
            className="mx-auto block h-8 w-8 object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />

          <h1
            className="font-editorial mx-auto max-w-[14ch] text-[2.25rem] font-medium uppercase leading-[0.96] tracking-[0.02em] text-[#252321] sm:text-[2.75rem] xl:text-[3.1rem]"
            style={{ textWrap: 'balance' }}
          >
            SENI
            <br />
            BERPAKAIAN
            <br />
            SEHARI-HARI
          </h1>

          <div
            className="mx-auto grid w-full max-w-[21rem] grid-cols-2 gap-[5px]"
            aria-label="Cuplikan koleksi editorial LOCAPOLA"
          >
            {BRAND_ASSETS.heroCollage.map((tile, idx) => (
              <div key={idx} className="aspect-square overflow-hidden bg-[#E8DED2]">
                <img
                  src={tile.src}
                  alt={tile.alt}
                  referrerPolicy="no-referrer"
                  className="block h-full w-full object-cover object-[center_12%] transition-transform duration-500 hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.style.opacity = '0';
                  }}
                />
              </div>
            ))}
          </div>

          <p className="mx-auto max-w-[42ch] text-[13px] leading-[1.6] text-[#49372F]">
            Potongan yang dipilih dengan cermat untuk menghadirkan kenyamanan dan karakter dalam
            gaya sehari-hari. Temukan siluet yang fleksibel, detail yang rapi, dan padu padan yang
            mudah dipakai kapan saja.
          </p>

          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#49372F]/85">
            LOCAPOLA — KOLEKSI SEHARI-HARI
          </div>
        </div>
      </div>
    </section>
  );
}
