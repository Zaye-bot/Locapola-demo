import { useState } from 'react';
import { useAsyncData } from '../lib/useAsyncData';
import { formatDateTime } from '../lib/format';
import { contentSectionLabel, listSiteContent, updateSiteContent } from '../lib/siteApi';
import type { SiteContentBlock } from '../lib/siteApi';
import { Button, Card, EmptyState, Field, InlineAlert, LoadingState, PageHeader, inputClass } from '../components/ui';

export function ContentPage() {
  const { data, loading, error, reload } = useAsyncData(() => listSiteContent());
  const [editing, setEditing] = useState<SiteContentBlock | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const [busy, setBusy] = useState(false);

  const startEdit = (block: SiteContentBlock) => {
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
      await updateSiteContent(editing.key, title, body);
      setFeedback({ success: `Teks "${contentSectionLabel(editing.key)}" tersimpan dan sudah tampil di website.` });
      setEditing(null);
      reload();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal menyimpan teks.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        live
        title="Teks Website"
        subtitle="Ubah teks informasi di website: panduan ukuran, pengiriman, pengembalian, dan lainnya. Perubahan langsung tampil setelah disimpan."
      />
      <InlineAlert {...feedback} />
      {loading && <LoadingState label="Memuat teks website…" />}
      {error && (
        <div className="mb-4">
          <InlineAlert error={error} />
          <Button variant="secondary" className="min-h-11" onClick={reload}>Coba lagi</Button>
        </div>
      )}
      {!loading && !error && (data ?? []).length === 0 && (
        <EmptyState title="Belum ada teks website" description="Teks informasi akan muncul di sini setelah tersedia di database." />
      )}
      {!loading && !error && (data ?? []).length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {(data ?? []).map((block) => (
            <Card key={block.key} className="p-5">
              <div className="mb-2 flex items-start justify-between gap-3">
                <p className="text-xs font-semibold text-plum">{contentSectionLabel(block.key)}</p>
                <Button variant="secondary" className="min-h-11 px-3" onClick={() => startEdit(block)}>Ubah</Button>
              </div>
              <h2 className="font-editorial text-2xl text-ink">{block.title}</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-muted line-clamp-4">{block.body}</p>
              <p className="mt-4 text-[11px] text-subtle">Terakhir diubah {formatDateTime(block.updatedAt)}</p>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <div className="mt-6">
          <Card className="space-y-4">
            <h2 className="font-editorial text-2xl">Ubah {contentSectionLabel(editing.key)}</h2>
            <Field label="Judul">
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={inputClass} />
            </Field>
            <Field label="Isi teks" hint="Pisahkan paragraf dengan satu baris kosong.">
              <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} rows={6} className={inputClass} />
            </Field>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" className="min-h-11" onClick={() => setEditing(null)}>Batal</Button>
              <Button className="min-h-11" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
