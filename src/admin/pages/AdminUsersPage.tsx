import { useState } from 'react';
import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime } from '../lib/format';
import type { AdminUser } from '../types/admin';
import { Badge, Button, Card, DataTable, Field, InlineAlert, LoadingState, Modal, PageHeader, Td, Th, inputClass } from '../components/ui';

export function AdminUsersPage({ actor }: { actor: AdminUser }) {
  const service = getAdminDataService();
  const { data, loading, error, reload } = useAsyncData(() => service.listAdmins());
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const isOwner = actor.role === 'Owner';

  const toggle = async (admin: AdminUser) => {
    setFeedback({});
    setBusyId(admin.id);
    const next = admin.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await service.setAdminStatus(admin.id, next, actor);
      setFeedback({ success: `${admin.name} ${next === 'Active' ? 'diaktifkan' : 'dinonaktifkan'}.` });
      reload();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal mengubah status admin.' });
    } finally {
      setBusyId(null);
    }
  };

  const create = async () => {
    setFeedback({});
    setSaving(true);
    try {
      await service.createAdmin({ name, email, role: 'Admin' }, actor);
      setFeedback({ success: `Akun admin ${name.trim()} ditambahkan.` });
      setCreateOpen(false);
      setName('');
      setEmail('');
      reload();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal menambahkan akun admin.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Akun Admin"
        subtitle="Kelola akses Owner, Admin. Akun yang dinonaktifkan tidak bisa masuk ke pengelolaan toko."
        actions={
          isOwner ? (
            <Button className="min-h-11" onClick={() => setCreateOpen(true)}>
              + Tambah Akun Admin
            </Button>
          ) : undefined
        }
      />
      <InlineAlert {...feedback} />
      {loading && <LoadingState />}
      {error && <InlineAlert error={error} />}
      {!loading && (
        <>
          <Card className="mb-5 text-xs leading-relaxed text-muted">
            Gunakan peran yang sesuai dengan tugas pengguna. Setiap perubahan akses tercatat di Riwayat Perubahan.
          </Card>
          <DataTable>
            <thead>
              <tr>
                <Th>Nama</Th>
                <Th>Email</Th>
                <Th>Peran</Th>
                <Th>Status</Th>
                  <Th>Terakhir Masuk</Th>
                <Th>Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((admin) => (
                <tr key={admin.id}>
                  <Td className="font-medium">{admin.name}</Td>
                  <Td className="text-xs">{admin.email}</Td>
                  <Td><Badge tone={admin.role === 'Owner' ? 'accent' : 'neutral'}>{admin.role}</Badge></Td>
                  <Td><Badge tone={admin.status === 'Active' ? 'positive' : 'danger'}>{admin.status === 'Active' ? 'Aktif' : 'Nonaktif'}</Badge></Td>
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

      {createOpen && (
        <Modal open title="Tambah Akun Admin" onClose={() => setCreateOpen(false)}>
          <div className="space-y-4">
            <Field label="Nama admin">
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputClass} />
            </Field>
            <Field label="Email admin">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </Field>
            <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
              <Button variant="secondary" className="min-h-11" onClick={() => setCreateOpen(false)}>Batal</Button>
              <Button className="min-h-11" onClick={create} disabled={saving}>
                {saving ? 'Menyimpan…' : 'Tambah Akun Admin'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}