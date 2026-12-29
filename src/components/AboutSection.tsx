export function AboutSection() {
  return (
    <section id="about" className="section-divider bg-surface">
      <div className="shell-container px-5 py-20 sm:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <p className="text-[11px] font-medium tracking-[0.12em] text-muted">
              Tentang LOCAPOLA
            </p>
            <p className="max-w-[42ch] text-sm leading-[1.65] text-muted">
              Berawal dari kebutuhan akan busana wanita yang ringan dan berkarakter,
              LOCAPOLA merancang siluet untuk rutinitas sehari-hari.
            </p>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-7">
            <h2 className="font-editorial text-[2rem] font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-[2.85rem]">
              Busana untuk rutinitas yang mudah dipadukan.
            </h2>
            <p className="max-w-[48ch] text-base leading-[1.65] text-foreground/75">
              Pilihan warna dan ukuran tersedia di setiap katalog produk, sehingga detail
              yang kamu butuhkan bisa dicek sebelum memesan.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
