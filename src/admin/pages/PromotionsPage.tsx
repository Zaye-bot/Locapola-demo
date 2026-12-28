import { Lock } from 'lucide-react';
import { Card, DemoBanner, PageHeader } from '../components/ui';

export function PromotionsPage() {
  return (
    <div>
      <PageHeader
        title="Promosi"
        subtitle="Modul tidak tersedia pada MVP. Tidak ada logika voucher, bundling, atau promo otomatis."
      />
      <div className="mb-5">
        <DemoBanner>
          Halaman ini sengaja dinonaktifkan. Tidak ada pembuatan kode promo, diskon otomatis, atau paket bundling sampai pemilik menyetujui aturan promosi.
        </DemoBanner>
      </div>
      <Card className="py-12 text-center">
        <Lock size={28} className="mx-auto text-muted" />
        <h2 className="mt-3 font-editorial text-2xl text-ink">Modul Promosi Nonaktif (MVP)</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          Harga jual saat ini sepenuhnya berasal dari harga varian yang tervalidasi di backend. Tidak ada input diskon di klien yang dipercaya.
        </p>
      </Card>
    </div>
  );
}
