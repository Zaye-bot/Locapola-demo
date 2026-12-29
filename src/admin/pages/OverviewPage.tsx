import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime, formatDelta, formatIDR } from '../lib/format';
import { ORDER_STATUS_LABELS } from '../lib/orderRules';
import { Badge, Card, DataTable, LoadingState, PageHeader, StatCard, Td, Th } from '../components/ui';

export function OverviewPage() {
  const service = getAdminDataService();
  const { data, loading, error } = useAsyncData(() => service.getOverview());

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle="Ringkasan singkat toko Anda. Angka di bawah ini adalah data contoh (DEMO) untuk latihan; belum tersambung ke transaksi nyata."
      />
      <Card className="mb-6 border-dashed bg-surface/40">
        <p className="text-xs leading-relaxed text-muted">
          <strong className="text-ink">Cara pakai:</strong> lihat angka di atas untuk gambaran cepat. Untuk mengubah foto atau katalog website, buka menu{' '}
          <span className="font-medium text-ink">Gambar & Katalog Website</span>. Untuk mengubah teks website, buka{' '}
          <span className="font-medium text-ink">Teks Website</span>.
        </p>
      </Card>
      {loading && <LoadingState />}
      {error && <p className="text-sm text-[#8A3535]">{error}</p>}
      {data && (
        <div className="space-y-6">
          <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Omzet (contoh)" value={data.totalRevenue} formatValue={formatIDR} hint="Hanya order berstatus dibayar / refund" />
            <StatCard label="Total Pesanan" value={data.orderCount} hint="Order contoh dalam sesi ini" />
            <StatCard label="Perlu Tindakan" value={data.pendingOrders} hint="Menunggu pembayaran / dibayar" />
            <StatCard label="Varian Stok Rendah" value={data.lowStockVariantCount} hint="Stok ≤ ambang batas pengaturan" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 font-editorial text-xl font-semibold">Pesanan Terbaru</h2>
              <DataTable>
                <thead>
                  <tr>
                    <Th>No. Order</Th>
                    <Th>Pelanggan</Th>
                    <Th>Total</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <Td className="font-medium">{order.orderNumber}</Td>
                      <Td>{order.customerName}</Td>
                      <Td className="tabular-price">{formatIDR(order.total)}</Td>
                      <Td><Badge tone="neutral">{ORDER_STATUS_LABELS[order.status]}</Badge></Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </Card>

            <Card>
              <h2 className="mb-3 font-editorial text-xl font-semibold">Pergerakan Stok Terbaru</h2>
              <DataTable>
                <thead>
                  <tr>
                    <Th>Waktu</Th>
                    <Th>Varian</Th>
                    <Th>Delta</Th>
                    <Th>Alasan</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentMovements.map((movement) => (
                    <tr key={movement.id}>
                      <Td className="whitespace-nowrap text-xs text-muted">{formatDateTime(movement.createdAt)}</Td>
                      <Td>
                        <p className="font-medium">{movement.productName}</p>
                        <p className="text-xs text-muted">{movement.variantLabel}</p>
                      </Td>
                      <Td className="tabular-price font-semibold">{formatDelta(movement.delta)}</Td>
                      <Td className="text-xs">{movement.reason}</Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </Card>
          </div>

          <Card>
            <h2 className="mb-3 font-editorial text-xl font-semibold">Aktivitas Audit Terbaru</h2>
            <DataTable>
              <thead>
                <tr>
                  <Th>Waktu</Th>
                  <Th>Aksi</Th>
                  <Th>Ringkasan</Th>
                  <Th>Aktor</Th>
                </tr>
              </thead>
              <tbody>
                {data.recentAudit.map((entry) => (
                  <tr key={entry.id}>
                    <Td className="whitespace-nowrap text-xs text-muted">{formatDateTime(entry.createdAt)}</Td>
                    <Td className="font-mono text-xs">{entry.action}</Td>
                    <Td>{entry.summary}</Td>
                    <Td className="whitespace-nowrap text-xs">{entry.actorName} · {entry.actorRole}</Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </Card>
        </div>
      )}
    </div>
  );
}
