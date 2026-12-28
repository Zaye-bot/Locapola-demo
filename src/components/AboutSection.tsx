export function AboutSection() {
  return (
    <section id="about" className="section-divider bg-surface">
      <div className="shell-container px-5 py-20 sm:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="flex flex-col gap-6 lg:col-span-5">
            <span className="self-start rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-ink">
              Tentang LOCAPOLA
            </span>
            <p className="max-w-[42ch] text-sm leading-[1.65] text-muted">
              Berawal dari kebutuhan akan busana wanita yang terasa ringan namun tetap berkarakter,
              LOCAPOLA merancang setiap siluet untuk menemani rutinitas dengan mudah.
            </p>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-7">
            <h2
              className="font-editorial text-[2rem] font-semibold leading-[1.15] tracking-[-0.015em] text-ink sm:text-[2.85rem]"
              style={{ textWrap: 'balance' }}
            >
              Busana kontemporer yang dirancang{' '}
              <span className="text-muted">untuk keseharian yang tenang dan rapi.</span>
            </h2>
            <p className="max-w-[48ch] text-base leading-[1.65] text-foreground/75">
              Setiap koleksi 2027 mengutamakan proporsi yang fleksibel, pilihan warna tanah yang
              mudah dipadukan, serta spesifikasi ukuran sentimeter yang transparan di setiap
              katalog produk.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

