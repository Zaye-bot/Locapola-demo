import { ArrowRight } from 'lucide-react';
import { PRODUCTS, formatRp, type Product } from '../data/catalog';

interface AboutSectionProps {
  onOpenProduct: (product: Product) => void;
  onExploreCatalog: () => void;
}

const EDIT_IDS = ['aster-blouse', 'viola-top', 'petal-blouse'];

export function AboutSection({ onOpenProduct, onExploreCatalog }: AboutSectionProps) {
  const editProducts = EDIT_IDS.map((id) => PRODUCTS.find((p) => p.id === id)).filter(
    (p): p is Product => Boolean(p)
  );

  return (
    <section id="about" className="bg-[#F7F4EF]">
      <div className="shell-container px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            <span className="self-start rounded-full border border-[#E2D9CE] bg-[#E8DED2] px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#49372F]">
              Tentang LOCAPOLA
            </span>
            <p className="text-sm leading-[1.65] text-[#7C7169]">
              Berawal dari kebutuhan akan busana wanita yang terasa ringan namun tetap berkarakter,
              LOCAPOLA merancang setiap siluet untuk menemani rutinitas dengan mudah.
            </p>
          </div>

          <div className="flex flex-col gap-6 lg:col-span-7">
            <h2
              className="font-editorial text-[2rem] font-semibold leading-[1.15] tracking-[-0.015em] text-[#49372F] sm:text-[2.85rem]"
              style={{ textWrap: 'balance' }}
            >
              Busana kontemporer yang dirancang{' '}
              <span className="text-[#7C7169]">untuk keseharian yang tenang dan rapi.</span>
            </h2>
            <p className="max-w-[48ch] text-base leading-[1.65] text-[#252321]/75">
              Setiap koleksi 2027 mengutamakan proporsi yang fleksibel, pilihan warna tanah yang
              mudah dipadukan, serta spesifikasi ukuran sentimeter yang transparan di setiap
              katalog produk.
            </p>
          </div>
        </div>

        <div className="mt-16 border-t border-[#49372F]/15 pt-10 lg:mt-20">
          <div className="mb-9 flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7C7169]">
              PILIHAN REDAKSI
            </span>
            <h3 className="font-editorial text-[1.875rem] font-medium tracking-[0.01em] text-[#49372F]">
              The Locapola Edit
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-7 lg:gap-10">
            {editProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => onOpenProduct(product)}
                className="group flex flex-col gap-3.5 text-left"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#E8DED2]">
                  <img
                    src={product.img}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="block h-full w-full object-cover object-[center_15%] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    onError={(e) => {
                      e.currentTarget.style.opacity = '0';
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-editorial text-xl font-semibold leading-[1.2] text-[#49372F]">
                    {product.name}
                  </span>
                  <span className="tabular-price text-xs font-medium tracking-[0.06em] text-[#7C7169]">
                    {formatRp(product.price)}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-9 flex justify-end">
            <button
              type="button"
              onClick={onExploreCatalog}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#49372F] transition-all duration-200 hover:translate-x-1 hover:opacity-70"
            >
              Lihat Seluruh Katalog
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
