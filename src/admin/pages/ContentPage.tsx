import { useState } from 'react';
import { getAdminDataService } from '../lib/service';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime } from '../lib/format';
import type { AdminUser, ContentBlock } from '../types/admin';
import { Button, Card, Field, InlineAlert, LoadingState, PageHeader, inputClass } from '../components/ui';

export function ContentPage({ actor }: { actor: AdminUser }) {
  const service = getAdminDataService();
  const { data, loading, error, reload } = useAsyncData(() => service.listContent());
  const [editing, setEditing] = useState<ContentBlock | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const [busy, setBusy] = useState(false);

  const startEdit = (block: ContentBlock) => {
    setFeedback({});
    setEditing(block);
    setTitle(block.title);
    setBody(block.body);
  };

  const save = async () => {
    if (!editing) return;
    setFeedback({});
    setBusy(true);
    try {
      await service.updateContent(editing.id, title, body, actor);
      setFeedback({ success: `Konten ${editing.section} diperbarui (DEMO, tidak tersimpan permanen).` });
      setEditing(null);
      reload();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal menyimpan konten.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Konten Website"
        subtitle="Teks editorial publik yang dapat disunting. Perubahan hanya berlaku di sesi DEMO; tidak mempengaruhi situs publik saat ini."
      />
      <InlineAlert {...feedback} />
      {loading && <LoadingState />}
      {error && <InlineAlert error={error} />}
      {!loading && (
        <div className="grid gap-4 md:grid-cols-2">
          {(data ?? []).map((block) => (
            <Card key={block.id}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{block.section}</p>
                <Button variant="secondary" className="px-2.5 py-1.5" onClick={() => startEdit(block)}>Ubah</Button>
              </div>
              <h2 className="font-editorial text-2xl text-ink">{block.title}</h2>
              <p className="mt-2 text-sm text-muted">{block.body}</p>
              <p className="mt-4 text-[11px] text-subtle">
                Diperbarui {formatDateTime(block.updatedAt)} oleh {block.updatedBy}
              </p>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <div className="mt-6">
          <Card className="space-y-4">
            <h2 className="font-editorial text-2xl">Ubah · {editing.section}</h2>
            <Field label="Judul">
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={inputClass} />
            </Field>
            <Field label="Isi">
              <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={4} className={inputClass} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Batal</Button>
              <Button onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan (DEMO)'}</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
