import { useState } from 'react';
import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatIDR } from '../lib/format';
import type { AdminUser, ProductRecord } from '../types/admin';
import { Badge, Button, Card, DataTable, InlineAlert, LoadingState, PageHeader, Td, Th, inputClass } from '../components/ui';

export function ProductsPage({ actor }: { actor: AdminUser }) {
  const service = getAdminDataService();
  const { data, loading, error, reload } = useAsyncData(() => service.listProducts());
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleStatus = async (product: ProductRecord, status: ProductRecord['status']) => {
    setFeedback({});
    setBusyId(product.id);
    try {
      await service.setProductStatus(product.id, status, actor);
      setFeedback({ success: `${product.name} -> ${status} (DEMO)` });
      reload();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal mengubah status.' });
    } finally {
      setBusyId(null);
    }
  };

  const filtered = (data ?? []).filter((p) =>
    `${p.name} ${p.category}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Katalog Produk"
        subtitle="Status produk & ringkasan varian. Tambah/edit detail produk menyusul setelah skema DB dan aset disetujui."
      />
      <InlineAlert {...feedback} />
      <Card className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama atau kategori…"
          aria-label="Cari produk"
          className={`${inputClass} max-w-sm`}
        />
        <span className="text-xs text-muted">{filtered.length} produk (DEMO)</span>
      </Card>

      {loading && <LoadingState />}
      {error && <InlineAlert error={error} />}
      {!loading && (
        <DataTable>
          <thead>
            <tr>
              <Th>Produk</Th>
              <Th>Kategori</Th>
              <Th>Harga</Th>
              <Th>Varian</Th>
              <Th>Status</Th>
              <Th>Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.id}>
                <Td>
                  <p className="font-medium">{product.name}</p>
                  <p className="max-w-xs truncate text-xs text-muted">{product.description}</p>
                </Td>
                <Td>{product.category}</Td>
                <Td className="tabular-price">{formatIDR(product.variants[0]?.price ?? 0)}</Td>
                <Td>{product.variants.length} varian</Td>
                <Td>
                  <Badge tone={product.status === 'Published' ? 'positive' : product.status === 'Draft' ? 'warning' : 'neutral'}>
                    {product.status}
                  </Badge>
                </Td>
                <Td>
                  <div className="flex flex-wrap gap-1.5">
                    {(['Published', 'Draft', 'Archived'] as const)
                      .filter((s) => s !== product.status)
                      .map((status) => (
                        <Button
                          key={status}
                          variant="secondary"
                          disabled={busyId === product.id}
                          onClick={() => handleStatus(product, status)}
                          className="px-2.5 py-1.5"
                        >
                          {status}
                        </Button>
                      ))}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
