import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { WHATSAPP_CONTACT } from '../data/catalog';

const FAQ_ITEMS = [
  {
    question: 'Bagaimana cara memesan produk LOCAPOLA?',
    answer:
      'Pilih produk yang kamu suka, tentukan warna, ukuran, dan jumlah, lalu tekan tombol Pesan. Kamu bisa memilih untuk langsung membeli sekarang atau memasukkan produk ke tas belanja, kemudian lanjutkan ke checkout.',
  },
  {
    question: 'Bagaimana cara memilih ukuran yang tepat?',
    answer:
      'Setiap halaman produk mencantumkan tabel ukuran dan detail lingkar dada, pinggang, pinggul, serta panjang dalam sentimeter. Bandingkan dengan ukuran tubuhmu, atau buka tombol Panduan Ukuran di halaman produk. Toleransi pengukuran manual sekitar 1–2 cm.',
  },
  {
    question: 'Kapan pesanan dikirim dan berapa lama pengirimannya?',
    answer:
      'Pesanan dikirim dari Indonesia melalui jasa ekspedisi reguler atau instan. Estimasi waktu dan ongkos kirim dihitung berdasarkan alamat tujuan saat checkout, jadi kamu bisa melihat pilihannya sebelum membayar.',
  },
  {
    question: 'Metode pembayaran apa yang tersedia?',
    answer:
      'Pembayaran diproses melalui Midtrans. Setelah checkout, kamu akan diarahkan ke halaman pembayaran resmi untuk menyelesaikan transaksi, lalu dikembalikan ke situs LOCAPOLA dengan status pesanan terbaru.',
  },
  {
    question: 'Apakah ada diskon untuk pembelian lebih dari satu produk?',
    answer:
      'Ya. Beli 2 produk mendapat diskon Rp10.000, dan pembelian 3 produk atau lebih mendapat diskon Rp20.000. Diskon dihitung otomatis di ringkasan tas belanja.',
  },
  {
    question: 'Bagaimana cara mengajukan penukaran ukuran?',
    answer:
      'Penukaran ukuran atau keluhan produk bisa diajukan melalui layanan pelanggan resmi LOCAPOLA dengan menyertakan nomor pesanan dan video unboxing. Ketentuan detail mengikuti kebijakan resmi toko.',
  },
  {
    question: 'Bagaimana cara menghubungi admin LOCAPOLA?',
    answer: `Hubungi admin lewat WhatsApp di ${WHATSAPP_CONTACT.number}, atau kirim pesan langsung ke Instagram @locapola.id. Kami siap membantu pertanyaan seputar pemesanan, ukuran, dan stok.`,
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section id="faq" className="scroll-mt-20 border-t border-line bg-card">
      <div className="shell-container px-5 py-20 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            <p className="text-[11px] font-medium tracking-[0.12em] text-muted">
              Tanya jawab
            </p>
            <h2 className="font-editorial mt-3 text-[2.375rem] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[3.125rem]">
              Pertanyaan yang sering diajukan
            </h2>
            <p className="mt-4 max-w-[34ch] text-sm leading-[1.65] text-muted">
              Belum menemukan jawaban yang kamu cari? Hubungi admin lewat WhatsApp atau
              Instagram resmi LOCAPOLA.
            </p>
          </div>

          <div className="border-t border-line">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openIndex === index;
              const buttonId = `faq-button-${index}`;
              const panelId = `faq-panel-${index}`;
              return (
                <div key={item.question} className="border-b border-line">
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? -1 : index)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-semibold text-ink transition-colors hover:text-muted sm:text-base"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        aria-hidden="true"
                        strokeWidth={1.5}
                        className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="pb-5 pr-6 text-sm leading-[1.75] text-foreground/80"
                  >
                    {item.answer}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
