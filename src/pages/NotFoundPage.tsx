export function NotFoundPage() {
  return (
    <section className="bg-background">
      <div className="shell-container flex min-h-[55vh] flex-col items-center justify-center px-5 py-20 text-center sm:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">404</p>
        <h1 className="font-editorial mt-3 text-[2.5rem] font-semibold leading-[1.05] text-ink sm:text-[3.25rem]">
          Halaman tidak ditemukan.
        </h1>
        <p className="mt-4 max-w-[42ch] text-sm leading-[1.6] text-muted">
          Alamat yang Anda buka tidak tersedia. Kembali ke beranda atau jelajahi katalog LOCAPOLA.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a href="/" className="button-primary">Kembali ke Beranda</a>
          <a href="/#shop" className="rounded-none border border-ink px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-ink hover:text-on-ink">
            Lihat Katalog
          </a>
        </div>
      </div>
    </section>
  );
}
