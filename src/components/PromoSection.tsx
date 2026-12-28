import { PROMOTIONS, formatRp } from '../data/catalog';

export function PromoSection() {
  return (
    <section
      id="promo"
      className="border-y border-line bg-surface"
    >
      <div className="shell-container px-5 py-16 sm:px-8 sm:py-20">
        <div className="mb-10 flex flex-col justify-between gap-3.5 md:flex-row md:items-end">
          <h2 className="font-editorial text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[3.125rem]">
            PROMO EKSKLUSIF
          </h2>
          <p className="max-w-[38ch] text-[15px] leading-[1.55] text-ink/72">
            Penawaran resmi berdasarkan katalog LOCAPOLA. Diskon bundle diterapkan otomatis di tas
            belanja sesuai jumlah item.
          </p>
        </div>

        <div className="max-w-xl">
          <div className="flex flex-col justify-between gap-5 border border-line bg-background p-8">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                EXCLUSIVE BUNDLE OFFER
              </p>
              <h3 className="font-editorial mt-1.5 text-[2rem] font-medium leading-[1.1] text-ink">
                Diskon Otomatis untuk Semua Item
              </h3>
            </div>
            <div className="flex flex-col border-t border-line">
              <div className="flex items-center justify-between border-b border-line py-3 text-sm text-ink">
                <span>Pembelian 2 produk (Buy 2)</span>
                <strong className="tabular-price font-semibold">
                  Diskon {formatRp(PROMOTIONS.bundle.buy2Discount)}
                </strong>
              </div>
              <div className="flex items-center justify-between border-b border-line py-3 text-sm text-ink">
                <span>Pembelian 3 produk (Buy 3)</span>
                <strong className="tabular-price font-semibold">
                  Diskon {formatRp(PROMOTIONS.bundle.buy3Discount)}
                </strong>
              </div>
            </div>
            <p className="text-[12.5px] leading-[1.55] text-muted">
              Berlaku untuk seluruh item di katalog resmi LOCAPOLA dan dihitung satu kali pada
              ringkasan tas belanja.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
