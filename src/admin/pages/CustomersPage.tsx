import { useState } from 'react';
import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime, formatIDR } from '../lib/format';
import { Badge, Button, Card, DataTable, LoadingState, PageHeader, RightDrawer, Td, Th, inputClass } from '../components/ui';

export function CustomersPage() {
  const service = getAdminDataService();
  const { data, loading, error } = useAsyncData(() => service.listCustomers());
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = (data ?? []).filter((c) =>
    `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const selected = filtered.find((c) => c.id === selectedId) ?? (data ?? []).find((c) => c.id === selectedId) ?? null;

  return (
    <div>
      <PageHeader
        title="Pelanggan"
        subtitle="Lihat daftar pelanggan dan ringkasan belanja mereka."
      />
      <Card className="mb-5">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama, email, atau telepon…"
          aria-label="Cari pelanggan"
          className={`${inputClass} max-w-sm`}
        />
      </Card>
      {loading && <LoadingState />}
      {error && <p className="text-sm text-[#8A3535]">{error}</p>}
      {!loading && (
        <DataTable>
          <thead>
            <tr>
              <Th>Pelanggan</Th>
              <Th>Kontak</Th>
              <Th>Alamat</Th>
              <Th>Pesanan</Th>
              <Th>Total Belanja</Th>
              <Th>Terakhir</Th>
              <Th>Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((customer) => (
              <tr key={customer.id}>
                <Td className="font-medium">{customer.name}</Td>
                <Td className="text-xs">
                  <p>{customer.email}</p>
                  <p className="text-muted">{customer.phone}</p>
                </Td>
                <Td className="max-w-xs text-xs text-muted">{customer.address}</Td>
                <Td><Badge>{customer.totalOrders}</Badge></Td>
                <Td className="tabular-price">{formatIDR(customer.totalSpent)}</Td>
                <Td className="whitespace-nowrap text-xs text-muted">{formatDateTime(customer.lastOrderAt)}</Td>
                <Td>
                  <Button variant="secondary" className="px-2.5 py-1.5" onClick={() => setSelectedId(customer.id)}>
                    Lihat Deskripsi
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}

      <RightDrawer open={selected !== null} title={selected ? `Pelanggan ${selected.name}` : ''} onClose={() => setSelectedId(null)}>
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="font-semibold text-ink">{selected.name}</p>
              <p className="text-xs text-muted">{selected.email}</p>
              <p className="text-xs text-muted">{selected.phone}</p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="text-xs font-semibold text-muted">Alamat</p>
              <p className="mt-1 text-ink">{selected.address}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-line bg-surface p-4">
                <p className="text-xs text-muted">Total Pesanan</p>
                <p className="font-semibold text-ink">{selected.totalOrders}</p>
              </div>
              <div className="rounded-xl border border-line bg-surface p-4">
                <p className="text-xs text-muted">Total Belanja</p>
                <p className="font-semibold text-ink">{formatIDR(selected.totalSpent)}</p>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="text-xs text-muted">Terakhir Berbelanja</p>
              <p className="font-semibold text-ink">{formatDateTime(selected.lastOrderAt)}</p>
            </div>
          </div>
        )}
      </RightDrawer>
    </div>
  );
}