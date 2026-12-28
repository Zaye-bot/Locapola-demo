import { useState } from 'react';
import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime, formatIDR } from '../lib/format';
import { ORDER_STATUS_LABELS } from '../lib/orderRules';
import type { AdminUser, OrderRecord, ReturnCase } from '../types/admin';
import { Badge, Button, Card, DataTable, Field, InlineAlert, LoadingState, Modal, PageHeader, Td, Th, inputClass } from '../components/ui';

export function ReturnsPage({ actor }: { actor: AdminUser }) {
  const service = getAdminDataService();
  const { data, loading, error, reload } = useAsyncData(async () => ({
    returns: await service.listReturns(),
    orders: await service.listOrders(),
  }));
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [reference, setReference] = useState('');
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const [busy, setBusy] = useState(false);

  const selectedCase = (data?.returns ?? []).find((r) => r.id === selectedCaseId) ?? null;

  const run = async (action: () => Promise<unknown>, successMessage: string) => {
    setFeedback({});
    setBusy(true);
    try {
      await action();
      setFeedback({ success: `${successMessage} (DEMO)` });
      reload();
      return true;
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Aksi ditolak.' });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const inspect = async (item: ReturnCase, decision: 'Approved' | 'Rejected') => {
    const ok = await run(
      () => service.inspectReturn(item.id, decision, note, actor),
      `Inspeksi ${item.orderNumber}: ${decision}`
    );
    if (ok) setNote('');
  };

  const restock = async (item: ReturnCase) =>
    run(() => service.restockReturn(item.id, actor), `Restok ${item.orderNumber} tercatat terpisah dari refund`);

  const markRefund = async (item: ReturnCase) => {
    const ok = await run(
      () => service.markRefundProcessed(item.id, reference, actor),
      `Refund ${item.orderNumber} dicatat (tanpa verifikasi gateway)`
    );
    if (ok) setReference('');
  };

  const cancelOrder = async (order: OrderRecord) =>
    run(() => service.transitionOrderStatus(order.id, 'Cancelled', actor), `Pembatalan ${order.orderNumber} & pelepasan stok`);

  const cancellationRequests = (data?.orders ?? []).filter((o) => o.status === 'Cancellation Requested');

  return (
    <div>
      <PageHeader
        title="Batal / Retur / Refund"
        subtitle="Pembatalan, inspeksi retur, restok, dan refund adalah proses terpisah. Barang hanya dapat direstok setelah inspeksi disetujui."
      />
      <InlineAlert {...feedback} />
      {loading && <LoadingState />}
      {error && <InlineAlert error={error} />}
      {!loading && (
        <div className="space-y-6">
          {cancellationRequests.length > 0 && (
            <Card>
              <h2 className="mb-3 font-editorial text-xl font-semibold">Permintaan Pembatalan</h2>
              <DataTable>
                <thead>
                  <tr><Th>Order</Th><Th>Pelanggan</Th><Th>Total</Th><Th>Aksi</Th></tr>
                </thead>
                <tbody>
                  {cancellationRequests.map((order) => (
                    <tr key={order.id}>
                      <Td className="font-medium">{order.orderNumber}</Td>
                      <Td>{order.customerName}</Td>
                      <Td className="tabular-price">{formatIDR(order.total)}</Td>
                      <Td>
                        <Button variant="danger" disabled={busy} onClick={() => cancelOrder(order)}>
                          Setujui Batal & Lepas Stok
                        </Button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </Card>
          )}

          <Card>
            <h2 className="mb-1 font-editorial text-xl font-semibold">Kasus Retur</h2>
            <p className="mb-4 text-xs text-muted">
              Alur: Permintaan → Inspeksi → (Restok terpisah) → (Refund terpisah). Tidak ada integrasi gateway pembayaran.
            </p>
            <DataTable>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Pelanggan / Alasan</Th>
                  <Th>Inspeksi</Th>
                  <Th>Restok</Th>
                  <Th>Refund</Th>
                  <Th>Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {(data?.returns ?? []).map((item) => (
                  <tr key={item.id}>
                    <Td className="font-medium">{item.orderNumber}</Td>
                    <Td>
                      <p>{item.customerName}</p>
                      <p className="text-xs text-muted">{item.reason}</p>
                      <p className="text-[11px] text-subtle">{formatDateTime(item.requestedAt)}</p>
                    </Td>
                    <Td>
                      <Badge tone={item.inspectionStatus === 'Approved' ? 'positive' : item.inspectionStatus === 'Rejected' ? 'danger' : 'warning'}>
                        {item.inspectionStatus}
                      </Badge>
                      {item.inspectionNote && <p className="mt-1 text-[11px] text-muted">{item.inspectionNote}</p>}
                    </Td>
                    <Td><Badge tone={item.restocked ? 'positive' : 'neutral'}>{item.restocked ? 'Sudah' : 'Belum'}</Badge></Td>
                    <Td>
                      <Badge tone={item.refundStatus === 'Refunded' ? 'accent' : 'neutral'}>{item.refundStatus}</Badge>
                      {item.refundReference && <p className="mt-1 font-mono text-[11px] text-muted">{item.refundReference}</p>}
                    </Td>
                    <Td><Button variant="secondary" className="px-2.5 py-1.5" onClick={() => { setFeedback({}); setSelectedCaseId(item.id); }}>Proses</Button></Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </Card>
        </div>
      )}

      <Modal open={selectedCase !== null} title={selectedCase ? `Retur ${selectedCase.orderNumber}` : ''} onClose={() => setSelectedCaseId(null)}>
        {selectedCase && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl bg-surface/60 p-3 text-xs">
              <p className="font-semibold text-ink">{selectedCase.customerName}</p>
              <p className="text-muted">{selectedCase.reason}</p>
              <p className="mt-1 text-muted">Inspeksi: <strong>{selectedCase.inspectionStatus}</strong> · Restok: <strong>{selectedCase.restocked ? 'Ya' : 'Belum'}</strong> · Refund: <strong>{selectedCase.refundStatus}</strong></p>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Item Retur</p>
              {selectedCase.items.map((item) => (
                <p key={item.variantId} className="border-b border-line py-1.5 text-xs">
                  {item.productName} · {item.variantLabel} × {item.qty} · {formatIDR(item.price * item.qty)}
                </p>
              ))}
            </div>

            {selectedCase.inspectionStatus === 'Pending' && (
              <div className="space-y-3 rounded-xl border border-line p-3">
                <p className="text-xs font-semibold text-ink">Tahap 1 · Inspeksi Barang</p>
                <Field label="Catatan inspeksi (opsional)">
                  <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className={inputClass} placeholder="Kondisi barang / hasil cek" />
                </Field>
                <div className="flex gap-2">
                  <Button variant="primary" disabled={busy} onClick={() => inspect(selectedCase, 'Approved')}>Setujui Inspeksi</Button>
                  <Button variant="danger" disabled={busy} onClick={() => inspect(selectedCase, 'Rejected')}>Tolak Retur</Button>
                </div>
              </div>
            )}

            <div className="space-y-2 rounded-xl border border-line p-3">
              <p className="text-xs font-semibold text-ink">Tahap 2 · Restok (terpisah dari refund)</p>
              <p className="text-[11px] text-muted">Hanya aktif setelah inspeksi disetujui. Setiap item dicatat sebagai stock movement “Return received”.</p>
              <Button
                variant="secondary"
                disabled={busy || selectedCase.inspectionStatus !== 'Approved' || selectedCase.restocked}
                onClick={() => restock(selectedCase)}
              >
                {selectedCase.restocked ? 'Sudah Direstok' : 'Restok Barang'}
              </Button>
            </div>

            <div className="space-y-3 rounded-xl border border-line p-3">
              <p className="text-xs font-semibold text-ink">Tahap 3 · Pencatatan Refund (terpisah dari restok)</p>
              <p className="text-[11px] text-muted">
                Mode DEMO tidak memanggil gateway pembayaran. Di produksi, perubahan status refund wajib berasal dari verifikasi webhook/backend.
              </p>
              {selectedCase.refundStatus === 'None' && (
                <>
                  <Field label="Referensi refund manual (DEMO)" hint="Opsional; bukan bukti transfer nyata.">
                    <input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={80} className={inputClass} placeholder="Contoh: catatan internal" />
                  </Field>
                  <Button
                    variant="secondary"
                    disabled={busy || selectedCase.inspectionStatus !== 'Approved'}
                    onClick={() => markRefund(selectedCase)}
                  >
                    Catat Refund (DEMO)
                  </Button>
                </>
              )}
              {selectedCase.refundStatus !== 'None' && (
                <p className="text-xs text-muted">Refund sudah dicatat · {ORDER_STATUS_LABELS['Refunded']}</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
