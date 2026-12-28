import { useState } from 'react';
import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime, formatDelta, formatIDR } from '../lib/format';
import type { AdminUser, StockMovementReason } from '../types/admin';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Field,
  InlineAlert,
  LoadingState,
  Modal,
  PageHeader,
  Td,
  Th,
  inputClass,
} from '../components/ui';

const REASONS: StockMovementReason[] = [
  'Manual adjustment',
  'Restock',
  'Damaged',
  'Correction',
  'Initial stock',
];

export function StockPage({ actor }: { actor: AdminUser }) {
  const service = getAdminDataService();
  const { data, loading, error, reload } = useAsyncData(async () => ({
    products: await service.listProducts(),
    movements: await service.listStockMovements(),
    settings: await service.getSettings(),
  }));

  const [onlyLow, setOnlyLow] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [delta, setDelta] = useState('1');
  const [reason, setReason] = useState<StockMovementReason>('Manual adjustment');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const [saving, setSaving] = useState(false);

  const variants = (data?.products ?? []).flatMap((product) =>
    product.variants.map((variant) => ({ product, variant }))
  );
  const threshold = data?.settings.lowStockThreshold ?? 5;
  const shownVariants = onlyLow ? variants.filter((v) => v.variant.stock <= threshold) : variants;
  const selected = variants.find((v) => v.variant.id === selectedVariantId) ?? null;

  const submit = async () => {
    if (!selected) return;
    setFeedback({});
    setSaving(true);
    try {
      const movement = await service.adjustStock(
        {
          variantId: selected.variant.id,
          delta: Number(delta),
          reason,
          note,
        },
        actor
      );
      setFeedback({
        success: `Tercatat: ${movement.productName} (${movement.variantLabel}) ${formatDelta(movement.delta)} · ${movement.beforeStock} → ${movement.afterStock}`,
      });
      setSelectedVariantId(null);
      setDelta('1');
      setNote('');
      reload();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal mengubah stok.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Varian & Stok"
        subtitle="Stok per varian (menggunakan ID varian, tanpa SKU wajib). Setiap perubahan wajib tercatat dengan alasan, sebelum/sesudah, aktor, dan waktu."
        actions={
          <Button
            onClick={() => {
              setFeedback({});
              setSelectedVariantId(variants[0]?.variant.id ?? null);
            }}
          >
            Sesuaikan Stok
          </Button>
        }
      />
      <InlineAlert {...feedback} />
      {loading && <LoadingState />}
      {error && <InlineAlert error={error} />}
      {!loading && (
        <div className="space-y-6">
          <Card className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">
              Ambang stok rendah: <strong className="text-ink">{threshold}</strong> · Identifikasi varian memakai ID DB (DEMO)
            </p>
            <label className="flex items-center gap-2 text-xs text-ink">
              <input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />
              Tampilkan stok rendah saja
            </label>
          </Card>

          <DataTable>
            <thead>
              <tr>
                <Th>ID Varian</Th>
                <Th>Produk / Varian</Th>
                <Th>Harga</Th>
                <Th>Stok</Th>
                <Th>Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {shownVariants.map(({ product, variant }) => (
                <tr key={variant.id}>
                  <Td className="font-mono text-[11px] text-muted">{variant.id}</Td>
                  <Td>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-xs text-muted">{variant.color} / {variant.size}</p>
                  </Td>
                  <Td className="tabular-price">{formatIDR(variant.price)}</Td>
                  <Td>
                    <Badge tone={variant.stock <= threshold ? 'danger' : 'positive'}>{variant.stock}</Badge>
                  </Td>
                  <Td>
                    <Button
                      variant="secondary"
                      className="px-2.5 py-1.5"
                      onClick={() => {
                        setFeedback({});
                        setSelectedVariantId(variant.id);
                      }}
                    >
                      Sesuaikan
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>

          <Card>
            <h2 className="mb-3 font-editorial text-xl font-semibold">Riwayat Pergerakan Stok</h2>
            <DataTable>
              <thead>
                <tr>
                  <Th>Waktu</Th>
                  <Th>Varian</Th>
                  <Th>Delta</Th>
                  <Th>Sebelum → Sesudah</Th>
                  <Th>Alasan</Th>
                  <Th>Aktor</Th>
                </tr>
              </thead>
              <tbody>
                {(data?.movements ?? []).map((movement) => (
                  <tr key={movement.id}>
                    <Td className="whitespace-nowrap text-xs text-muted">{formatDateTime(movement.createdAt)}</Td>
                    <Td>
                      <p className="font-medium">{movement.productName}</p>
                      <p className="text-xs text-muted">{movement.variantLabel}</p>
                    </Td>
                    <Td className="tabular-price font-semibold">{formatDelta(movement.delta)}</Td>
                    <Td className="tabular-price text-xs">{movement.beforeStock} → {movement.afterStock}</Td>
                    <Td className="text-xs">
                      {movement.reason}
                      {movement.note && <p className="mt-0.5 text-[11px] text-muted">{movement.note}</p>}
                    </Td>
                    <Td className="whitespace-nowrap text-xs">{movement.actorName} · {movement.actorRole}</Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </Card>
        </div>
      )}

      <Modal
        open={selected !== null}
        title="Sesuaikan Stok (DEMO)"
        onClose={() => setSelectedVariantId(null)}
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-xl bg-surface/60 p-3 text-xs">
              <p className="font-semibold text-ink">{selected.product.name}</p>
              <p className="text-muted">
                {selected.variant.color} / {selected.variant.size} · {selected.variant.id}
              </p>
              <p className="mt-1 text-ink">Stok saat ini: <strong>{selected.variant.stock}</strong></p>
            </div>
            <Field label="Perubahan (bilangan bulat, negatif untuk mengurangi)" hint="Hasil akhir tidak boleh negatif.">
              <input
                type="number"
                step={1}
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Alasan wajib">
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as StockMovementReason)}
                className={inputClass}
              >
                {REASONS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Catatan (opsional)">
              <input
                type="text"
                value={note}
                maxLength={200}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Referensi atau keterangan"
                className={inputClass}
              />
            </Field>
            <p className="text-[11px] text-muted">
              Aksi ini mencatat stock movement sekaligus mengubah stok (atomik pada adapter DEMO) dan menulis audit log.
              Adapter produksi wajib memakai transaksi DB berkunci baris.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setSelectedVariantId(null)}>Batal</Button>
              <Button onClick={submit} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Penyesuaian'}</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
