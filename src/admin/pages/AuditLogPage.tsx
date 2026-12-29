import { useState } from 'react';
import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime } from '../lib/format';
import { Card, DataTable, LoadingState, PageHeader, Td, Th, inputClass } from '../components/ui';

export function AuditLogPage() {
  const service = getAdminDataService();
  const { data, loading, error } = useAsyncData(() => service.listAuditLog());
  const [query, setQuery] = useState('');

  const filtered = (data ?? []).filter((entry) =>
    `${entry.action} ${entry.summary} ${entry.actorName} ${entry.entityType} ${entry.entityId}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Riwayat Perubahan"
        subtitle="Lihat perubahan penting pada toko: siapa yang mengubahnya dan kapan perubahan dilakukan."
      />
      <Card className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari perubahan atau nama pengguna…"
          aria-label="Cari riwayat perubahan"
          className={`${inputClass} max-w-sm`}
        />
        <span className="text-xs text-muted">{filtered.length} catatan</span>
      </Card>
      {loading && <LoadingState />}
      {error && <p className="text-sm text-[#8A3535]">{error}</p>}
      {!loading && (
        <DataTable>
          <thead>
            <tr>
              <Th>Waktu</Th>
              <Th>Perubahan</Th>
              <Th>Diubah oleh</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((entry) => (
              <tr key={entry.id}>
                <Td className="whitespace-nowrap text-xs text-muted">{formatDateTime(entry.createdAt)}</Td>
                <Td className="text-xs">{entry.summary}</Td>
                <Td className="whitespace-nowrap text-xs">{entry.actorName} · {entry.actorRole}</Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
