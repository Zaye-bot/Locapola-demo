import { useRef, useState } from 'react';
import { useAsyncData } from '../lib/useAsyncData';
import { formatIDR } from '../lib/format';
import {
  deleteProductImage,
  listSiteCategories,
  listSiteProducts,
  setPrimaryProductImage,
  updateSiteProduct,
  uploadProductImage,
  type SiteCategory,
  type SiteImage,
  type SiteProduct,
} from '../lib/siteApi';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  InlineAlert,
  LoadingState,
  Modal,
  PageHeader,
  inputClass,
} from '../components/ui';

const STATUS_LABELS: Record<SiteProduct['status'], string> = {
  published: 'Tampil di website',
  draft: 'Draft (belum tampil)',
  archived: 'Diarsipkan',
};

function imageVariantLabel(product: SiteProduct, image: SiteImage): string {
  if (!image.variant_id) return 'Foto untuk semua varian';
  const variant = product.variants.find((item) => item.id === image.variant_id);
  return variant ? `${variant.colorName} · ${variant.sizeName}` : 'Varian tidak ditemukan';
}

export function CatalogPage() {
  const { data, loading, error, reload } = useAsyncData(async () => ({
    products: await listSiteProducts(),
    categories: await listSiteCategories(),
  }));
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const products = data?.products ?? [];
  const categories = data?.categories ?? [];
  const filtered = products.filter((product) =>
    `${product.name} ${product.categoryName}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const editing = products.find((product) => product.id === editingId) ?? null;

  return (
    <div>
      <PageHeader
        live
        title="Gambar & Katalog Website"
        subtitle="Ubah foto, nama, harga, dan deskripsi produk di sini. Perubahan langsung tampil di website secara otomatis setelah disimpan."
        actions={
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-card px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface"
          >
            Lihat Website
          </a>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card/80 px-4 py-3">
        <label htmlFor="catalog-search" className="text-xs font-medium text-ink">Cari produk</label>
        <input
          id="catalog-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nama atau kategori"
          className={`${inputClass} max-w-sm`}
        />
        <span className="text-xs text-muted">{filtered.length} produk</span>
      </div>

      {loading && <LoadingState label="Memuat katalog…" />}
      {error && (
        <div className="space-y-3">
          <InlineAlert error={error} />
          <Button variant="secondary" className="min-h-11" onClick={reload}>Coba lagi</Button>
        </div>
      )}
      {!loading && !error && products.length === 0 && (
        <EmptyState title="Belum ada produk" description="Produk yang tersimpan di database akan muncul di sini." />
      )}
      {!loading && !error && products.length > 0 && filtered.length === 0 && (
        <EmptyState title="Produk tidak ditemukan" description="Coba kata kunci lain." />
      )}

      {!loading && !error && filtered.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product) => {
            const cover = product.images[0];
            return (
              <li key={product.id}>
                <article className="flex h-full flex-col rounded-2xl border border-line bg-card/80 p-4">
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface/50">
                    {cover ? (
                      <img
                        src={cover.storage_key}
                        alt={product.name}
                        width={400}
                        height={300}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-muted">Belum ada foto</div>
                    )}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate font-editorial text-xl font-semibold text-ink">{product.name}</h2>
                      <p className="mt-0.5 text-xs text-muted">{product.categoryName || 'Tanpa kategori'}</p>
                    </div>
                    <Badge tone={product.status === 'published' ? 'positive' : 'warning'}>
                      {product.status === 'published' ? 'Tampil' : product.status === 'draft' ? 'Draft' : 'Arsip'}
                    </Badge>
                  </div>
                  <p className="mt-2 font-medium tabular-price text-ink">{formatIDR(product.price)}</p>
                  <p className="mt-1 text-xs text-muted">{product.images.length} foto</p>
                  <div className="mt-4 flex flex-1 items-end">
                    <Button className="min-h-11 w-full" variant="secondary" onClick={() => setEditingId(product.id)}>
                      Ubah produk & foto
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <ProductEditModal
          key={editing.id}
          product={editing}
          categories={categories}
          onClose={() => setEditingId(null)}
          onChanged={reload}
        />
      )}
    </div>
  );
}

function ProductEditModal({
  product,
  categories,
  onClose,
  onChanged,
}: {
  product: SiteProduct;
  categories: SiteCategory[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const [name, setName] = useState(product.name);
  const [price, setPrice] = useState(String(product.price));
  const [categoryId, setCategoryId] = useState(product.categoryId ?? '');
  const [status, setStatus] = useState<'published' | 'draft'>(
    product.status === 'published' ? 'published' : 'draft'
  );
  const [description, setDescription] = useState(product.description);
  const [images, setImages] = useState<SiteImage[]>(product.images);
  const [uploadVariantId, setUploadVariantId] = useState('');
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageBusyId, setImageBusyId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = async () => {
    setFeedback({});
    const numericPrice = Number(price);
    setSaving(true);
    try {
      await updateSiteProduct(product.id, {
        name,
        description,
        price: numericPrice,
        categoryId: categoryId || null,
        status,
      });
      setFeedback({ success: 'Perubahan tersimpan dan sudah tampil di website.' });
      onChanged();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal menyimpan produk.' });
    } finally {
      setSaving(false);
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFeedback({});
    setUploading(true);
    try {
      const selected = Array.from(files);
      let latest = images;
      for (const file of selected) {
        latest = await uploadProductImage(product.id, file, uploadVariantId || null);
      }
      setImages(latest);
      setFeedback({ success: `${selected.length} foto diunggah dan sudah tampil di website.` });
      onChanged();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal mengunggah foto.' });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const makePrimary = async (image: SiteImage) => {
    setFeedback({});
    setImageBusyId(image.id);
    try {
      setImages(await setPrimaryProductImage(product.id, image.id));
      setFeedback({ success: 'Foto utama diganti. Foto ini sekarang tampil paling depan di website.' });
      onChanged();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal mengganti foto utama.' });
    } finally {
      setImageBusyId(null);
    }
  };

  const removeImage = async (image: SiteImage) => {
    if (!window.confirm('Hapus foto ini dari website?')) return;
    setFeedback({});
    setImageBusyId(image.id);
    try {
      setImages(await deleteProductImage(product.id, image));
      setFeedback({ success: 'Foto dihapus dari website.' });
      onChanged();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal menghapus foto.' });
    } finally {
      setImageBusyId(null);
    }
  };

  return (
    <Modal open title={`Ubah ${product.name}`} onClose={onClose}>
      <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
        <InlineAlert {...feedback} />

        <Field label="Nama produk">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={inputClass} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Harga (Rp)">
            <input
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Kategori">
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
              <option value="">Tanpa kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Status di website">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
            className={inputClass}
          >
            <option value="published">Tampil di website</option>
            <option value="draft">Draft (belum tampil)</option>
          </select>
        </Field>

        <Field label="Deskripsi">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
            rows={3}
            className={inputClass}
          />
        </Field>

        <section className="rounded-xl border border-line p-3">
          <h3 className="text-xs font-semibold text-ink">Foto produk</h3>
                  <p className="mt-1 text-[11px] text-muted">
                    Foto langsung tersimpan. Format JPG, PNG, atau WebP, maksimal 5 MB. Foto utama tampil paling depan di website.
                  </p>
          {images.length === 0 && (
            <p className="mt-3 rounded-xl bg-surface/40 px-3 py-4 text-center text-xs text-muted">Belum ada foto.</p>
          )}
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {images.map((image) => (
              <li key={image.id} className="overflow-hidden rounded-xl border border-line bg-surface/40">
                <div className="aspect-[4/3] w-full bg-surface/60">
                  <img
                    src={image.storage_key}
                    alt={`Foto ${product.name}`}
                    width={320}
                    height={240}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-1.5 p-2">
                  <p className="text-[11px] text-muted">{imageVariantLabel(product, image)}</p>
                  {image.is_primary ? (
                    <Badge tone="positive">Foto utama</Badge>
                  ) : (
                    <Button
                      variant="secondary"
                      className="min-h-11 w-full px-2"
                      disabled={imageBusyId !== null || uploading}
                      onClick={() => makePrimary(image)}
                    >
                      Jadikan foto utama
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    className="min-h-11 w-full px-2"
                    disabled={imageBusyId !== null || uploading}
                    onClick={() => removeImage(image)}
                  >
                    Hapus foto
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <Field label="Untuk warna atau ukuran apa foto ini?">
              <select
                value={uploadVariantId}
                onChange={(event) => setUploadVariantId(event.target.value)}
                className={inputClass}
              >
                <option value="">Foto untuk semua varian</option>
                {product.variants.map((variant) => (
                  <option key={variant.id} value={variant.id}>
                    {variant.colorName} · {variant.sizeName}
                  </option>
                ))}
              </select>
            </Field>
            <p className="mt-1 text-[11px] text-muted">
              Pilih warna dan ukuran jika foto hanya untuk varian tersebut.
            </p>
          </div>
          <div className="mt-3">
            <Field label="Pilih foto">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={(e) => void handleFiles(e.target.files)}
                className="block w-full text-xs file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border file:border-line file:bg-card file:px-3.5 file:py-2 file:text-xs file:font-medium file:text-ink hover:file:bg-surface disabled:opacity-50"
              />
            </Field>
            {uploading && <p role="status" className="mt-2 text-xs text-muted">Mengunggah foto…</p>}
          </div>
        </section>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" className="min-h-11" onClick={onClose}>Tutup</Button>
        <Button className="min-h-11" onClick={save} disabled={saving || uploading}>
          {saving ? 'Menyimpan…' : 'Simpan perubahan'}
        </Button>
      </div>
    </Modal>
  );
}
