import { useEffect, useRef, useState } from 'react';
import { useAsyncData } from '../lib/useAsyncData';
import { ADMIN_PAGE_PATHS, navigateAdmin } from '../lib/router';
import { formatIDR } from '../lib/format';
import { FitDataEditor, createEmptyFitProduct } from '../components/FitDataEditor';
import { getAdminDataService } from '../lib/service';
import type { AdminUser, ProductVariant } from '../types/admin';
import {
  createSiteProduct,
  deleteProductImage,
  listSiteCategories,
  listSiteProductVariants,
  listSiteProducts,
  setPrimaryProductImage,
  updateSiteProduct,
  uploadProductImage,
  validateProductImageFile,
  type SiteCategory,
  type SiteImage,
  type SiteProduct,
  type SiteVariant,
} from '../lib/siteApi';
import {
  productPublishIssues,
  type SiteVariantDraft,
} from '../lib/siteValidation';
import {
  Badge,
  Button,
  Card,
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

type Feedback = { error?: string; success?: string };
type ProductStatus = 'published' | 'draft';

function imageVariantLabel(product: SiteProduct, image: SiteImage): string {
  if (!image.variant_id) return 'Foto untuk semua varian';
  const variant = product.variants.find((item) => item.id === image.variant_id);
  return variant ? `${variant.colorName} · ${variant.sizeName}` : 'Varian tidak ditemukan';
}

function emptyVariant(): SiteVariantDraft {
  return { colorName: '', sizeName: '' };
}

type PendingProductImage = {
  key: string;
  file: File;
  previewUrl: string;
  variantIndex: number | null;
};

function resolveCreatedVariantIds(drafts: SiteVariantDraft[], created: SiteVariant[]): Array<string | null> {
  const normalize = (colorName: string, sizeName: string) =>
    `${colorName.trim().toLowerCase()}\u0000${sizeName.trim().toLowerCase()}`;
  const byKey = new Map(created.map((variant) => [normalize(variant.colorName, variant.sizeName), variant.id]));
  const used = new Set<string>();
  return drafts.map((draft, index) => {
    const matched = byKey.get(normalize(draft.colorName, draft.sizeName));
    if (matched && !used.has(matched)) {
      used.add(matched);
      return matched;
    }
    const fallback = created[index]?.id;
    if (fallback && !used.has(fallback)) {
      used.add(fallback);
      return fallback;
    }
    return null;
  });
}

export function CatalogPage({ isDemo = false, actor, createMode = false }: { isDemo?: boolean; actor?: AdminUser; createMode?: boolean }) {
  const { data, loading, error, reload } = useAsyncData(async () => {
    if (isDemo) {
      return { products: [] as SiteProduct[], categories: [] as SiteCategory[] };
    }
    return {
      products: await listSiteProducts(),
      categories: await listSiteCategories(),
    };
  }, [isDemo]);
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [pageFeedback, setPageFeedback] = useState<Feedback>({});

  const products = data?.products ?? [];
  const categories = data?.categories ?? [];
  const filtered = products.filter((product) =>
    `${product.name} ${product.categoryName}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const editing = products.find((product) => product.id === editingId) ?? null;

  const handleCreated = (productId: string, feedback?: Feedback) => {
    setCreateOpen(false);
    setEditingId(productId);
    setPageFeedback(
      feedback ?? {
        success: 'Draft produk dibuat. Lengkapi foto dan detail, lalu terbitkan ketika sudah siap.',
      },
    );
    if (createMode) navigateAdmin(ADMIN_PAGE_PATHS.catalog);
    reload();
  };

  if (createMode) {
    return (
      <div>
        <ProductCreateModal
          asPage
          categories={categories}
          onClose={() => navigateAdmin(ADMIN_PAGE_PATHS.catalog)}
          onCreated={handleCreated}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        live={!isDemo}
        title="Produk & Foto Website"
        subtitle="Tambah produk sebagai draft, kelola foto dan detailnya, lalu terbitkan setelah lengkap. Teks informasi diatur di menu Teks Website."
        actions={
          <>
            <Button
              className="min-h-11"
              disabled={isDemo}
              onClick={() => {
                setPageFeedback({});
                navigateAdmin('/admin/catalog/new');
              }}
            >
              + Tambah produk
            </Button>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-card px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface"
            >
              Lihat Website
            </a>
          </>
        }
      />

      <InlineAlert {...pageFeedback} />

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
      {!loading && !error && !isDemo && products.length === 0 && (
        <EmptyState
          title="Belum ada produk"
          description="Gunakan tombol Tambah produk untuk membuat draft pertama."
        />
      )}
      {!loading && !error && isDemo && products.length === 0 && (
        <EmptyState
          title="Katalog belum tersedia"
          description="Produk dan foto akan tersimpan setelah database tersambung."
        />
      )}
      {!loading && !error && products.length > 0 && filtered.length === 0 && (
        <EmptyState title="Produk tidak ditemukan" description="Coba kata kunci lain." />
      )}

      {!loading && !error && filtered.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product) => {
            const cover = product.images.find((image) => image.is_primary) ?? product.images[0];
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
                    <Badge tone={product.status === 'published' ? 'positive' : product.status === 'draft' ? 'warning' : 'neutral'}>
                      {product.status === 'published' ? 'Tampil' : product.status === 'draft' ? 'Draft' : 'Arsip'}
                    </Badge>
                  </div>
                  <p className="mt-2 font-medium tabular-price text-ink">{formatIDR(product.price)}</p>
                  <p className="mt-1 text-xs text-muted">
                    {product.images.length} foto · {product.variants.length} varian
                  </p>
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

      {createOpen && (
        <ProductCreateModal
          categories={categories}
          onClose={() => setCreateOpen(false)}
          onCreated={handleCreated}
        />
      )}

      {editing && (
        <ProductEditModal
          key={editing.id}
          product={editing}
          categories={categories}
          actor={actor}
          isDemo={isDemo}
          onClose={() => setEditingId(null)}
          onChanged={reload}
        />
      )}
    </div>
  );
}

function ProductCreateModal({
  categories,
  onClose,
  onCreated,
  asPage = false,
}: {
  categories: SiteCategory[];
  onClose: () => void;
  onCreated: (productId: string, feedback?: Feedback) => void;
  asPage?: boolean;
}) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [detail, setDetail] = useState('');
  const [variants, setVariants] = useState<SiteVariantDraft[]>([emptyVariant()]);
  const [pendingImages, setPendingImages] = useState<PendingProductImage[]>([]);
  const [feedback, setFeedback] = useState<Feedback>({});
  const [saving, setSaving] = useState(false);
  const hasValidVariant = variants.some((variant) => variant.sizeName.trim().length > 0);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingImagesRef = useRef<PendingProductImage[]>([]);

  useEffect(() => {
    pendingImagesRef.current = pendingImages;
  }, [pendingImages]);

  useEffect(
    () => () => {
      pendingImagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl));
    },
    [],
  );

  const updateVariant = (index: number, field: keyof SiteVariantDraft, value: string) => {
    setVariants((current) => current.map((variant, i) => (i === index ? { ...variant, [field]: value } : variant)));
  };

  const removeVariant = (index: number) => {
    setVariants((current) => current.filter((_, i) => i !== index));
    setPendingImages((current) =>
      current.map((image) => {
        if (image.variantIndex === null) return image;
        if (image.variantIndex === index) return { ...image, variantIndex: 0 };
        if (image.variantIndex > index) return { ...image, variantIndex: image.variantIndex - 1 };
        return image;
      }),
    );
  };

  const addFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!hasValidVariant) {
      setFeedback({ error: 'Buat varian dulu (isi ukuran) sebelum memasukkan foto.' });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setFeedback({});
    const firstValidVariant = variants.findIndex((variant) => variant.sizeName.trim().length > 0);
    const accepted: PendingProductImage[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(files)) {
      try {
        validateProductImageFile(file);
        accepted.push({
          key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          previewUrl: URL.createObjectURL(file),
          variantIndex: firstValidVariant >= 0 ? firstValidVariant : 0,
        });
      } catch (err) {
        rejected.push(`${file.name}: ${err instanceof Error ? err.message : 'File tidak valid.'}`);
      }
    }
    if (accepted.length > 0) setPendingImages((current) => [...current, ...accepted]);
    if (rejected.length > 0) setFeedback({ error: rejected.join(' ') });
    if (fileRef.current) fileRef.current.value = '';
  };

  const updateImageVariant = (key: string, variantIndex: number | null) => {
    setPendingImages((current) =>
      current.map((image) => (image.key === key ? { ...image, variantIndex } : image)),
    );
  };

  const removePendingImage = (key: string) => {
    setPendingImages((current) => {
      const removed = current.find((image) => image.key === key);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return current.filter((image) => image.key !== key);
    });
  };

  const create = async () => {
    setFeedback({});
    if (!price.trim()) {
      setFeedback({ error: 'Harga produk wajib diisi.' });
      return;
    }
    setSaving(true);
    let productId: string | null = null;
    try {
      productId = await createSiteProduct({
        name,
        categoryId,
        price: Number(price),
        description,
        detail,
        variants,
      });
      let uploadedCount = 0;
      if (pendingImages.length > 0) {
        const createdVariants = await listSiteProductVariants(productId);
        const variantIds = resolveCreatedVariantIds(variants, createdVariants);
        for (const image of pendingImages) {
          const variantId = image.variantIndex === null ? null : variantIds[image.variantIndex] ?? null;
          await uploadProductImage(productId, image.file, variantId);
          uploadedCount += 1;
        }
      }
      onCreated(
        productId,
        uploadedCount > 0
          ? { success: `Draft produk dibuat dengan ${uploadedCount} foto. Lengkapi detail lalu terbitkan ketika sudah siap.` }
          : undefined,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal membuat draft produk.';
      if (productId) {
        onCreated(productId, { error: `Draft produk dibuat, tetapi unggah foto gagal: ${message}` });
      } else {
        setFeedback({ error: message });
      }
    } finally {
      setSaving(false);
    }
  };

  const form = (
    <>
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        <InlineAlert {...feedback} />
        <p className="rounded-xl border border-line bg-surface/40 px-3 py-3 text-xs leading-relaxed text-muted">
          Produk akan disimpan sebagai <strong>draft</strong> dan belum tampil di website. Stok setiap varian awalnya 0.
          Kamu bisa menambahkan foto sekarang dan mengatur variannya, atau melengkapinya pada editor berikutnya.
        </p>

        <Field label="Nama produk *">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={inputClass} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Harga (Rp) *">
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
          <Field label="Kategori *">
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
              <option value="">Pilih kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Deskripsi" hint="Opsional, maksimal 1000 karakter.">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
            rows={3}
            className={inputClass}
          />
        </Field>

        <Field label="Detail ukuran / keterangan" hint="Opsional. Isi hanya ukuran yang benar-benar diketahui owner.">
          <textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            maxLength={1000}
            rows={3}
            className={inputClass}
          />
        </Field>

        <section className="rounded-xl border border-line p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-ink">Varian produk *</h3>
              <p className="mt-1 text-[11px] text-muted">
                Minimal satu ukuran. Kosongkan warna untuk produk tanpa pilihan warna.
              </p>
            </div>
            <Button
              variant="secondary"
              className="min-h-11 px-3"
              disabled={variants.length >= 50}
              onClick={() => setVariants((current) => [...current, emptyVariant()])}
            >
              + Tambah varian
            </Button>
          </div>

          <div className="mt-3 space-y-3">
            {variants.map((variant, index) => (
              <div key={index} className="rounded-xl bg-surface/40 p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={`Warna varian ${index + 1} (opsional)`}>
                    <input
                      value={variant.colorName}
                      onChange={(e) => updateVariant(index, 'colorName', e.target.value)}
                      maxLength={80}
                      placeholder="Contoh: Mahogany"
                      className={inputClass}
                    />
                  </Field>
                  <Field label={`Ukuran varian ${index + 1} *`}>
                    <input
                      value={variant.sizeName}
                      onChange={(e) => updateVariant(index, 'sizeName', e.target.value)}
                      maxLength={80}
                      placeholder="Contoh: M atau One Size"
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Button
                  variant="ghost"
                  className="mt-2 min-h-11 px-2"
                  disabled={variants.length === 1}
                  onClick={() => removeVariant(index)}
                >
                  Hapus varian ini
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-line p-3">
          <h3 className="text-xs font-semibold text-ink">Foto produk (opsional)</h3>
          <p className="mt-1 text-[11px] text-muted">
            Buat varian dulu (minimal isi ukuran), lalu tambahkan foto. Setiap foto diatur untuk varian tertentu. Foto
            pertama menjadi foto utama.
          </p>
          {pendingImages.length > 0 && (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {pendingImages.map((image, index) => (
                <li key={image.key} className="overflow-hidden rounded-xl border border-line bg-surface/40">
                  <div className="aspect-[4/3] w-full bg-surface/60">
                    <img src={image.previewUrl} alt="" className="h-full w-full object-cover" />
                  </div>
                  <div className="space-y-2 p-2">
                    <p className="truncate text-[11px] text-muted">{image.file.name}</p>
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-medium text-ink">Tampil untuk varian</span>
                      <select
                        aria-label={`Varian untuk foto ${index + 1}`}
                        value={String(image.variantIndex ?? 0)}
                        onChange={(event) => updateImageVariant(image.key, Number(event.target.value))}
                        disabled={saving || !hasValidVariant}
                        className={inputClass}
                      >
                        {variants.map((variant, variantIndex) => (
                          <option key={variantIndex} value={variantIndex}>
                            {variant.colorName.trim() || 'Tanpa warna'} · {variant.sizeName.trim() || `Varian ${variantIndex + 1}`}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Button
                      variant="ghost"
                      className="min-h-11 w-full px-2"
                      disabled={saving}
                      onClick={() => removePendingImage(image.key)}
                    >
                      Hapus foto
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3">
            {!hasValidVariant && (
              <p className="mb-2 text-[11px] text-[#8A3F3A]">Buat varian dulu (isi ukuran) untuk memasukkan foto.</p>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={saving || !hasValidVariant}
              onChange={(e) => addFiles(e.target.files)}
              className="hidden"
            />
            <div className="flex flex-col items-end gap-1.5">
              <Button
                variant="secondary"
                className="min-h-11"
                disabled={saving || !hasValidVariant}
                onClick={() => fileRef.current?.click()}
              >
                Choose File
              </Button>
              <p className="text-right text-[11px] text-muted">
                Format JPG, PNG, atau WebP, maksimal 5 MB per foto. Bisa pilih beberapa foto sekaligus.
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" className="min-h-11" onClick={onClose}>Batal</Button>
        <Button className="min-h-11" onClick={create} disabled={saving}>
          {saving ? 'Menyimpan draft…' : 'Simpan sebagai draft'}
        </Button>
      </div>
    </>
  );

  if (asPage) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-foreground">Tambah produk baru</h1>
            <p className="mt-1 text-sm text-muted">Halaman baru untuk membuat draft produk.</p>
          </div>
          <Button variant="secondary" onClick={onClose}>Kembali</Button>
        </div>
        <Card>{form}</Card>
      </div>
    );
  }

  return <Modal open title="Tambah produk baru" onClose={onClose}>{form}</Modal>;
}

function ProductEditModal({
  product,
  categories,
  actor,
  isDemo,
  onClose,
  onChanged,
}: {
  product: SiteProduct;
  categories: SiteCategory[];
  actor?: AdminUser;
  isDemo: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [name, setName] = useState(product.name);
  const [price, setPrice] = useState(String(product.price));
  const [categoryId, setCategoryId] = useState(product.categoryId ?? '');
  const [description, setDescription] = useState(product.description);
  const [detail, setDetail] = useState(product.detail);
  const [images, setImages] = useState<SiteImage[]>(product.images);
  const [uploadVariantId, setUploadVariantId] = useState('');
  const [feedback, setFeedback] = useState<Feedback>({});
  const [saving, setSaving] = useState(false);
  const [savingStatus, setSavingStatus] = useState<ProductStatus | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageBusyId, setImageBusyId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const readinessIssues = productPublishIssues({ variants: product.variants, images });
  const busy = saving || uploading || imageBusyId !== null;

  const save = async (nextStatus: ProductStatus) => {
    setFeedback({});
    if (!price.trim()) {
      setFeedback({ error: 'Harga produk wajib diisi.' });
      return;
    }
    setSaving(true);
    setSavingStatus(nextStatus);
    try {
      await updateSiteProduct(product.id, {
        name,
        description,
        detail,
        price: Number(price),
        categoryId: categoryId || null,
        status: nextStatus,
      });
      setFeedback({
        success: nextStatus === 'published'
          ? product.status === 'published'
            ? 'Perubahan tersimpan dan produk tetap tampil di website.'
            : 'Produk diterbitkan dan sekarang tampil di website.'
          : product.status === 'published'
            ? 'Perubahan tersimpan. Produk sekarang berada di draft dan belum tampil.'
            : 'Draft produk tersimpan. Produk belum tampil di website.',
      });
      onChanged();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal menyimpan produk.' });
    } finally {
      setSaving(false);
      setSavingStatus(null);
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFeedback({});
    setUploading(true);
    let latest = images;
    try {
      const selected = Array.from(files);
      for (const file of selected) {
        latest = await uploadProductImage(product.id, file, uploadVariantId || null);
      }
      setImages(latest);
      setFeedback({
        success: product.status === 'draft'
          ? `${selected.length} foto tersimpan di draft produk.`
          : `${selected.length} foto tersimpan dan produk tetap tampil di website.`,
      });
      onChanged();
    } catch (err) {
      setImages(latest);
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal mengunggah foto.' });
      onChanged();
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
      setFeedback({ success: product.status === 'draft' ? 'Foto utama di draft diganti.' : 'Foto utama diganti.' });
      onChanged();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal mengganti foto utama.' });
    } finally {
      setImageBusyId(null);
    }
  };

  const removeImage = async (image: SiteImage) => {
    if (product.status === 'published') {
      const remaining = images.filter((item) => item.id !== image.id);
      const issues = productPublishIssues({ variants: product.variants, images: remaining });
      if (issues.length > 0) {
        setFeedback({
          error: `Foto ini masih diperlukan agar produk tetap lengkap. ${issues[0]} Ubah produk ke draft jika ingin mengelola foto tanpa risiko itu.`,
        });
        return;
      }
    }
    if (!window.confirm(product.status === 'draft' ? 'Hapus foto ini dari draft produk?' : 'Hapus foto ini dari website?')) return;
    setFeedback({});
    setImageBusyId(image.id);
    try {
      setImages(await deleteProductImage(product.id, image));
      setFeedback({
        success: product.status === 'draft' ? 'Foto dihapus dari draft produk.' : 'Foto dihapus dari website.',
      });
      onChanged();
    } catch (err) {
      setFeedback({ error: err instanceof Error ? err.message : 'Gagal menghapus foto.' });
    } finally {
      setImageBusyId(null);
    }
  };

  const initialFitProduct = product.fitProduct ?? createEmptyFitProduct(
    product.slug,
    product.categoryName,
    [...new Set(product.variants.map((variant) => variant.sizeName))],
  );
  const fitVariants: ProductVariant[] = product.variants.map((variant) => ({
    id: variant.id,
    productId: product.id,
    color: variant.colorName,
    size: variant.sizeName,
    price: product.price,
    stock: 0,
    isActive: true,
  }));

  return (
    <Modal open title={`Ubah ${product.name}`} onClose={onClose}>
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        <InlineAlert {...feedback} />

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface/40 px-3 py-2">
          <Badge tone={product.status === 'published' ? 'positive' : product.status === 'draft' ? 'warning' : 'neutral'}>
            {STATUS_LABELS[product.status]}
          </Badge>
          <p className="text-[11px] text-muted">
            {product.status === 'published'
              ? 'Detail dan foto dapat disimpan sambil tetap tampil. Ubah ke draft untuk pengelolaan lebih bebas.'
              : 'Produk ini belum tampil di website publik.'}
          </p>
        </div>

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

        <Field label="Deskripsi">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
            rows={3}
            className={inputClass}
          />
        </Field>

        <Field label="Detail ukuran / keterangan" hint="Tampil pada detail produk. Jangan mengisi ukuran yang belum diketahui.">
          <textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            maxLength={1000}
            rows={3}
            className={inputClass}
          />
        </Field>

        <section className="rounded-xl border border-line bg-surface/30 p-3">
          <h3 className="text-xs font-semibold text-ink">Fit Assistant</h3>
          <p className="mb-3 mt-1 text-[11px] text-muted">
            Simpan dimensi pakaian untuk rekomendasi ukuran. Data hanya tampil publik setelah Fit diaktifkan.
          </p>
          <FitDataEditor
            key={product.id}
            initialProduct={initialFitProduct}
            variants={fitVariants}
            onSave={async (fitProduct) => {
              if (!actor) throw new Error('Sesi admin tidak tersedia. Masuk kembali untuk menyimpan Fit Assistant.');
              await getAdminDataService().saveFitProduct(fitProduct, actor);
              onChanged();
            }}
          />
        </section>

        {product.status === 'draft' && (
          <section className="rounded-xl border border-line bg-surface/30 p-3">
            <h3 className="text-xs font-semibold text-ink">Kelengkapan sebelum terbit</h3>
            {readinessIssues.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[11px] text-muted">
                {readinessIssues.map((issue) => <li key={issue}>{issue}</li>)}
              </ul>
            ) : (
              <p className="mt-2 text-[11px] text-[#2F5B3A]">Data dasar dan foto warna sudah lengkap. Stok tetap dapat diatur terpisah.</p>
            )}
          </section>
        )}

        <section className="rounded-xl border border-line p-3">
          <h3 className="text-xs font-semibold text-ink">Foto produk</h3>
          <p className="mt-1 text-[11px] text-muted">
            {product.status === 'draft'
              ? 'Foto tersimpan di draft. Format JPG, PNG, atau WebP, maksimal 5 MB. Foto utama tampil paling depan.'
              : 'Foto tersimpan langsung. Penghapusan yang membuat produk tidak lengkap akan ditolak; ubah ke draft untuk pengelolaan lebih bebas.'}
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
                      disabled={busy}
                      onClick={() => makePrimary(image)}
                    >
                      Jadikan foto utama
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    className="min-h-11 w-full px-2"
                    disabled={busy}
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
                disabled={uploading}
              >
                <option value="">Foto untuk semua varian</option>
                {product.variants.map((variant) => (
                  <option key={variant.id} value={variant.id}>
                    {variant.colorName || 'Tanpa warna'} · {variant.sizeName}
                  </option>
                ))}
              </select>
            </Field>
            <p className="mt-1 text-[11px] text-muted">
              Untuk produk berwarna, pilih salah satu varian warna tersebut agar foto tidak tertukar.
            </p>
          </div>
          <div className="mt-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading}
              onChange={(e) => void handleFiles(e.target.files)}
              className="hidden"
            />
            <div className="flex flex-col items-end gap-1.5">
              <Button
                variant="secondary"
                className="min-h-11"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                Choose File
              </Button>
              <p className="text-right text-[11px] text-muted">
                Format JPG, PNG, atau WebP, maksimal 5 MB per foto.
              </p>
            </div>
            {uploading && <p role="status" className="mt-2 text-xs text-muted">Mengunggah foto…</p>}
          </div>
        </section>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" className="min-h-11" onClick={onClose}>Tutup</Button>
        {product.status === 'draft' && (
          <>
            <Button variant="secondary" className="min-h-11" onClick={() => save('draft')} disabled={busy}>
              {saving && savingStatus === 'draft' ? 'Menyimpan…' : 'Simpan draft'}
            </Button>
            <Button className="min-h-11" onClick={() => save('published')} disabled={busy}>
              {saving && savingStatus === 'published' ? 'Memeriksa & menerbitkan…' : 'Terbitkan produk'}
            </Button>
          </>
        )}
        {product.status === 'published' && (
          <>
            <Button variant="secondary" className="min-h-11" onClick={() => save('draft')} disabled={busy}>
              {saving && savingStatus === 'draft' ? 'Menyimpan…' : 'Ubah ke draft'}
            </Button>
            <Button className="min-h-11" onClick={() => save('published')} disabled={busy}>
              {saving && savingStatus === 'published' ? 'Menyimpan…' : 'Simpan perubahan'}
            </Button>
          </>
        )}
        {product.status === 'archived' && (
          <Button className="min-h-11" onClick={() => save('draft')} disabled={busy}>
            {saving ? 'Menyimpan…' : 'Pulihkan sebagai draft'}
          </Button>
        )}
      </div>
    </Modal>
  );
}
