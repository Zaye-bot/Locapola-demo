import { useState } from 'react';
import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime } from '../lib/format';
import type { AdminUser } from '../types/admin';
import { Badge, Button, Card, DataTable, InlineAlert, LoadingState, PageHeader, Td, Th } from '../components/ui';

export function AdminUsersPage({ actor }: { actor: AdminUser }) {
  const service = getAdminDataService();
  const { data, loading, error, reload } = useAsyncData(() => service.listAdmins());
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggle = async (admin: AdminUser) => {
    setFeedback({});
    setBusyId(admin.id);
    const next = admin.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await service.setAdminStatus(admin.id, next, actor);
      setFeedback({ success: `${admin.name} -> ${next} (DEMO)` });
      reload();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal mengubah status admin.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Admin Management"
        subtitle="Khusus Owner. Tidak ada pendaftaran admin publik; penambahan admin & Owner pertama dilakukan melalui provisioning terpercaya di server."
      />
      <InlineAlert {...feedback} />
      {loading && <LoadingState />}
      {error && <InlineAlert error={error} />}
      {!loading && (
        <>
          <Card className="mb-5 text-xs leading-relaxed text-muted">
            Peran dibaca dari tabel peran terlindungi di backend (RLS), bukan dari <code>user_metadata</code> atau input klien.
            Setiap perubahan status tercatat di Audit Log.
          </Card>
          <DataTable>
            <thead>
              <tr>
                <Th>Nama</Th>
                <Th>Email</Th>
                <Th>Peran</Th>
                <Th>Status</Th>
                <Th>Login Terakhir</Th>
                <Th>Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((admin) => (
                <tr key={admin.id}>
                  <Td className="font-medium">{admin.name}</Td>
                  <Td className="text-xs">{admin.email}</Td>
                  <Td><Badge tone={admin.role === 'Owner' ? 'accent' : 'neutral'}>{admin.role}</Badge></Td>
                  <Td><Badge tone={admin.status === 'Active' ? 'positive' : 'danger'}>{admin.status}</Badge></Td>
                  <Td className="whitespace-nowrap text-xs text-muted">{formatDateTime(admin.lastLoginAt)}</Td>
                  <Td>
                    <Button
                      variant="secondary"
                      className="px-2.5 py-1.5"
                      disabled={busyId === admin.id || admin.id === actor.id}
                      onClick={() => toggle(admin)}
                    >
                      {admin.status === 'Active' ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </>
      )}
    </div>
  );
}
