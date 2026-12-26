import { Lock, RotateCcw, ShoppingBag, Truck } from 'lucide-react';
import { PRODUCTS, type Product } from '../data/catalog';

interface CustomerInfoSectionProps {
  onOpenProduct: (product: Product) => void;
}

const INFO_ITEMS = [
  {
    icon: ShoppingBag,
    title: 'CARA PEMESANAN',
    desc: 'Pilih produk, warna, dan ukuran yang tersedia, masukkan ke tas belanja, lalu lanjutkan ke halaman checkout.',
  },
  {
    icon: Truck,
    title: 'PENGIRIMAN',
    desc: 'Detail ekspedisi, estimasi waktu pengiriman, dan ongkos kirim dikonfirmasi sesuai alamat tujuan saat checkout.',
  },
  {
    icon: RotateCcw,
    title: 'PENUKARAN & BANTUAN',
    desc: 'Informasi kebijakan penukaran dan bantuan pelanggan tersedia melalui kanal resmi LOCAPOLA.',
  },
  {
    icon: Lock,
    title: 'UKURAN KATALOG',
    desc: 'Setiap produk dilengkapi spesifikasi lingkar dada, pinggang, atau panjang dalam satuan sentimeter.',
  },
];

const STYLING_GUIDES = [
  {
    idx: '01',
    quote:
      '“Padukan Aster Blouse warna Mahogany atau Baby Pink dengan Ivy Pleats Pants untuk tampilan rapi sehari-hari.”',
    name: 'Aster Blouse',
    meta: 'Tersedia ukuran S-M & L-XL',
    productId: 'aster-blouse',
  },
  {
    idx: '02',
    quote:
      '“Kenakan Viola Top motif Plaid Brown atau Denim bersama Balloon Pants warna Ivory atau Beige.”',
    name: 'Viola Top',
    meta: 'Tersedia ukuran S/M & L/XL',
    productId: 'viola-top',
  },
  {
    idx: '03',
    quote:
      '“Lengkapi tampilan kasual dengan Polka Jacket potongan cropped di atas atasan netral pilihanmu.”',
    name: 'Polka Jacket',
    meta: 'One Size • Panjang 50 cm',
    productId: 'polka-jacket',
  },
];

export function CustomerInfoSection({ onOpenProduct }: CustomerInfoSectionProps) {
  return (
    <>
      <section id="info" className="border-t border-[#E2D9CE] bg-white">
        <div className="shell-container px-5 py-20 sm:px-8">
          <div className="mb-10">
            <h2 className="font-editorial text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-[#49372F] sm:text-[3.125rem]">
              INFORMASI PELANGGAN.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INFO_ITEMS.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex flex-col gap-3.5 rounded-[1.25rem] border border-[#E2D9CE] bg-white p-6 transition-colors duration-200 hover:border-[#49372F] hover:bg-[#E8DED2]/45"
              >
                <span className="inline-flex text-[#49372F]" aria-hidden="true">
                  <Icon className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <h3 className="text-sm font-bold tracking-[0.04em] text-[#49372F]">{title}</h3>
                <p className="text-sm leading-[1.55] text-[#252321]/70">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#E8DED2]">
        <div className="shell-container px-5 py-20 sm:px-8">
          <div className="mb-10 flex flex-col justify-between gap-3.5 md:flex-row md:items-end">
            <h2 className="font-editorial text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-[#49372F] sm:text-[3.125rem]">
              CARA PADU PADAN
            </h2>
            <span className="text-[13px] text-[#49372F]">
              Padu padan sederhana menggunakan koleksi resmi katalog 2027.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {STYLING_GUIDES.map((guide) => {
              const target = PRODUCTS.find((p) => p.id === guide.productId);
              return (
                <article
                  key={guide.idx}
                  className="flex flex-col justify-between gap-6 rounded-[1.25rem] border border-[#E2D9CE] bg-white p-7"
                >
                  <p className="text-[15px] leading-[1.6] text-[#252321]">{guide.quote}</p>
                  <button
                    type="button"
                    onClick={() => target && onOpenProduct(target)}
                    className="group flex items-center gap-3 text-left"
                  >
                    <div className="tabular-price grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#49372F] text-xs font-semibold text-white transition-colors group-hover:bg-[#B98583]">
                      {guide.idx}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#49372F] group-hover:underline">
                        {guide.name}
                      </div>
                      <div className="text-xs text-[#7C7169]">{guide.meta}</div>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
