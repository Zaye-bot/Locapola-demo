import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  validateProductCreateInput,
  type SiteProductCreateInput,
} from './siteValidation';
import { mapLiveFitProduct } from '../../fit/productFitData';
import type { FitProduct } from '../../fit/recommendation';

export type { SiteProductCreateInput } from './siteValidation';

const BUCKET = 'catalog-images';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface SiteImage {
  id: string;
  variant_id: string | null;
  storage_key: string;
  is_primary: boolean;
  sort_order: number;
}

export interface SiteVariant {
  id: string;
  colorName: string;
  sizeName: string;
  sortOrder: number;
}

export interface SiteProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  detail: string;
  price: number;
  status: 'published' | 'draft' | 'archived';
  categoryId: string | null;
  categoryName: string;
  images: SiteImage[];
  variants: SiteVariant[];
  fitProduct?: FitProduct | null;
}

export interface SiteCategory {
  id: string;
  name: string;
  slug: string;
}

export interface SiteContentBlock {
  key: string;
  title: string;
  body: string;
  is_published: boolean;
  updatedAt: string;
}

export interface SiteProductUpdate {
  name: string;
  description: string;
  detail: string;
  price: number;
  categoryId: string | null;
  status: 'published' | 'draft';
}

export const CONTENT_SECTION_LABELS: Record<string, string> = {
  'info.shipping': 'Info Pengiriman',
  'info.returns': 'Penukaran & Pengembalian',
  'info.faq': 'Pertanyaan Umum (FAQ)',
  'info.privacy': 'Kebijakan Privasi',
  'info.terms': 'Syarat & Ketentuan',
  'info.support': 'Layanan Pelanggan',
};

export function contentSectionLabel(key: string): string {
  return CONTENT_SECTION_LABELS[key] ?? key.replace(/^info\./, '');
}

function client() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di file .env.');
  }
  return supabase;
}

function friendly(error: { message?: string } | null | undefined, fallback: string): string {
  const message = error?.message ?? '';
  if (/row-level security|permission denied/i.test(message)) {
    return 'Akses ditolak. Pastikan akun kamu masuk sebagai Owner atau Admin yang aktif.';
  }
  if (/payload too large|exceeded the maximum/i.test(message)) return 'Ukuran foto terlalu besar (maksimal 5 MB).';
  if (/mime type|invalid/i.test(message) && /image|mime/i.test(message)) return 'Format foto harus JPG, PNG, atau WebP.';
  if (/duplicate key/i.test(message)) return 'Data yang sama sudah ada.';
  return message || fallback;
}

function friendlyError(error: { message?: string } | null | undefined, fallback: string): Error {
  return new Error(friendly(error, fallback));
}

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  measurement_spec: { deets?: string } | null;
  base_price_idr: number;
  status: string;
  category_id: string | null;
  category: { id: string; name: string; slug?: string } | { id: string; name: string; slug?: string }[] | null;
  product_images: SiteImage[] | null;
  product_variants: Array<{
    id: string;
    color_name: string;
    size_name: string;
    sort_order: number;
    is_active: boolean;
  }> | null;
  product_fit_assistant?: {
    category: string;
    enabled: boolean;
    sizes: unknown;
  } | Array<{
    category: string;
    enabled: boolean;
    sizes: unknown;
  }> | null;
};

function mapProduct(row: ProductRow): SiteProduct {
  const category = Array.isArray(row.category) ? row.category[0] : row.category;
  const categoryName = category?.name ?? '';
  const productCategory = category?.slug?.trim() || categoryName || 'Tops';
  const images = [...(row.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? '',
    detail: row.measurement_spec?.deets ?? '',
    price: Number(row.base_price_idr),
    status: row.status === 'published' ? 'published' : row.status === 'archived' ? 'archived' : 'draft',
    categoryId: row.category_id,
    categoryName,
    images,
    variants: [...(row.product_variants ?? [])]
      .filter((variant) => variant.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((variant) => ({
        id: variant.id,
        colorName: variant.color_name,
        sizeName: variant.size_name,
        sortOrder: variant.sort_order,
      })),
    fitProduct: mapLiveFitProduct(row.slug, productCategory, row.product_fit_assistant, false),
  };
}

export async function listSiteCategories(): Promise<SiteCategory[]> {
  const { data, error } = await client()
    .from('categories')
    .select('id, name, slug')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw friendlyError(error, 'Gagal memuat kategori.');
  return (data ?? []) as SiteCategory[];
}

export async function listSiteProducts(): Promise<SiteProduct[]> {
  const { data, error } = await client()
    .from('products')
    .select(
      'id,slug,name,description,measurement_spec,base_price_idr,status,category_id,category:categories(id,name,slug),product_images(id,variant_id,storage_key,is_primary,sort_order),product_variants(id,color_name,size_name,sort_order,is_active),product_fit_assistant(category,enabled,sizes)'
    )
    .order('name', { ascending: true });
  if (error) throw friendlyError(error, 'Gagal memuat katalog.');
  return ((data ?? []) as unknown as ProductRow[]).map(mapProduct);
}

export async function createSiteProduct(input: SiteProductCreateInput): Promise<string> {
  const normalized = validateProductCreateInput(input);
  const { data, error } = await client().rpc('create_store_product', {
    p_slug: normalized.slug,
    p_name: normalized.name,
    p_description: normalized.description,
    p_base_price_idr: normalized.price,
    p_category_id: normalized.categoryId,
    p_measurement_spec: normalized.measurementSpec,
    p_variants: normalized.variants.map((variant) => ({
      color_name: variant.colorName,
      size_name: variant.sizeName,
    })),
  });
  if (error) throw friendlyError(error, 'Gagal membuat draft produk.');

  const productId = (data as { product_id?: unknown } | null)?.product_id;
  if (typeof productId !== 'string' || !productId) {
    throw new Error('Database tidak mengembalikan ID produk baru.');
  }
  return productId;
}

export async function updateSiteProduct(id: string, input: SiteProductUpdate): Promise<void> {
  const name = input.name.trim();
  const description = input.description.trim();
  const detail = input.detail.trim();
  if (!name || name.length > 120) throw new Error('Nama produk wajib diisi (maksimal 120 karakter).');
  if (description.length > 1000 || detail.length > 1000) {
    throw new Error('Deskripsi dan detail ukuran maksimal 1000 karakter.');
  }
  if (!Number.isInteger(input.price) || input.price < 0) {
    throw new Error('Harga harus berupa angka bulat dan tidak boleh minus.');
  }
  if (!['published', 'draft'].includes(input.status)) throw new Error('Status produk tidak valid.');

  // This RPC updates the details and, when requested, publishes in one
  // transaction. A failed readiness check therefore cannot leave a partial
  // published product behind.
  const { error } = await client().rpc('update_store_product', {
    p_product_id: id,
    p_name: name,
    p_description: description,
    p_base_price_idr: input.price,
    p_category_id: input.categoryId,
    p_detail: detail,
    p_status: input.status,
  });
  if (error) throw friendlyError(error, 'Gagal menyimpan produk.');
}

export async function publishSiteProduct(id: string): Promise<void> {
  const { error } = await client().rpc('publish_store_product', { p_product_id: id });
  if (error) throw friendlyError(error, 'Produk belum siap diterbitkan.');
}

export async function listProductImages(productId: string): Promise<SiteImage[]> {
  const { data, error } = await client()
    .from('product_images')
    .select('id,variant_id,storage_key,is_primary,sort_order')
    .eq('product_id', productId)
    .order('sort_order', { ascending: true });
  if (error) throw friendlyError(error, 'Gagal memuat foto produk.');
  return (data ?? []) as SiteImage[];
}

export async function listSiteProductVariants(productId: string): Promise<SiteVariant[]> {
  const { data, error } = await client()
    .from('product_variants')
    .select('id,color_name,size_name,sort_order')
    .eq('product_id', productId)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw friendlyError(error, 'Gagal memuat varian produk.');
  return ((data ?? []) as Array<{ id: string; color_name: string; size_name: string; sort_order: number }>).map((row) => ({
    id: row.id,
    colorName: row.color_name,
    sizeName: row.size_name,
    sortOrder: row.sort_order,
  }));
}

function extensionFor(file: File): string {
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

const MAGIC_BYTES: Record<string, number[][]> = {
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47]],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]], // RIFF
};

async function validateFileContent(file: File): Promise<void> {
  const buffer = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const signatures = MAGIC_BYTES[file.type];
  if (!signatures) throw new Error('Format foto harus JPG, PNG, atau WebP.');
  const valid = signatures.some((sig) => sig.every((byte, i) => bytes[i] === byte));
  if (!valid) throw new Error('File bukan gambar yang valid. Unggah file JPG, PNG, atau WebP yang asli.');
}

export function validateProductImageFile(file: File): void {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Ukuran foto terlalu besar (maksimal 5 MB).');
  }
}

export async function uploadProductImage(
  productId: string,
  file: File,
  variantId: string | null = null
): Promise<SiteImage[]> {
  validateProductImageFile(file);
  await validateFileContent(file);
  const db = client();
  const objectPath = `${productId}/${Date.now()}-${randomId()}.${extensionFor(file)}`;
  const { error: uploadError } = await db.storage.from(BUCKET).upload(objectPath, file, {
    contentType: file.type,
    upsert: false,
  });
  if (uploadError) throw friendlyError(uploadError, 'Gagal mengunggah foto.');
  const { data: publicUrlData } = db.storage.from(BUCKET).getPublicUrl(objectPath);
  const publicUrl = publicUrlData.publicUrl;

  const existing = await listProductImages(productId);
  const nextSort = existing.reduce((max, image) => Math.max(max, image.sort_order), -1) + 1;
  const { error: insertError } = await db.from('product_images').insert({
    product_id: productId,
    variant_id: variantId,
    storage_key: publicUrl,
    alt_text: '',
    sort_order: nextSort,
    is_primary: existing.length === 0,
  });
  if (insertError) throw friendlyError(insertError, 'Gagal menyimpan foto.');
  return listProductImages(productId);
}

export async function deleteProductImage(productId: string, image: SiteImage): Promise<SiteImage[]> {
  const db = client();
  const { error } = await db.from('product_images').delete().eq('id', image.id);
  if (error) throw friendlyError(error, 'Gagal menghapus foto.');
  const remaining = await listProductImages(productId);
  if (image.is_primary && remaining.length > 0) {
    const nextPrimary = remaining[0];
    const { error: promoteError } = await db
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', nextPrimary.id);
    if (promoteError) throw friendlyError(promoteError, 'Gagal memilih foto utama.');
    return listProductImages(productId);
  }
  return remaining;
}

export async function setPrimaryProductImage(productId: string, imageId: string): Promise<SiteImage[]> {
  const db = client();
  const { error: clearError } = await db
    .from('product_images')
    .update({ is_primary: false })
    .eq('product_id', productId)
    .neq('id', imageId)
    .eq('is_primary', true);
  if (clearError) throw friendlyError(clearError, 'Gagal mengganti foto utama.');
  const { error: setError } = await db.from('product_images').update({ is_primary: true }).eq('id', imageId);
  if (setError) throw friendlyError(setError, 'Gagal mengganti foto utama.');
  return listProductImages(productId);
}

export async function listSiteContent(): Promise<SiteContentBlock[]> {
  const { data, error } = await client()
    .from('content_blocks')
    .select('key,title,body,is_published,updated_at')
    .like('key', 'info.%')
    .order('key', { ascending: true });
  if (error) throw friendlyError(error, 'Gagal memuat teks website.');
  return ((data ?? []) as Array<Omit<SiteContentBlock, 'updatedAt'> & { updated_at: string }>).map((row) => ({
    key: row.key,
    title: row.title,
    body: row.body,
    is_published: row.is_published,
    updatedAt: row.updated_at,
  }));
}

export async function updateSiteContent(
  key: string,
  title: string,
  body: string,
  isPublished?: boolean
): Promise<void> {
  if (!CONTENT_SECTION_LABELS[key]) {
    throw new Error('Pilih salah satu bagian informasi yang sudah tersedia.');
  }
  const cleanTitle = title.trim();
  const cleanBody = body.trim();
  if (!cleanTitle || cleanTitle.length > 120) throw new Error('Judul wajib diisi (maksimal 120 karakter).');
  if (!cleanBody || cleanBody.length > 4000) throw new Error('Isi teks wajib diisi (maksimal 4000 karakter).');
  const { error } = await client().rpc('admin_update_content', {
    p_key: key,
    p_title: cleanTitle,
    p_body: cleanBody,
    p_is_published: typeof isPublished === 'boolean' ? isPublished : null,
  });
  if (error) throw friendlyError(error, 'Gagal menyimpan teks website.');
}
