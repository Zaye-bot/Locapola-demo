import { supabase, isSupabaseConfigured } from './supabase';
import { mapVariantImagesByVariantId } from './productImages';
import { getProductAvailability, type InventoryRow } from './inventory';
import type {
  CategoryItem,
  InfoModalKey,
  LookbookItem,
  Product,
} from '../data/catalog';

type CategoryRow = {
  slug: string;
  name: string;
  sort_order: number;
  is_active: boolean;
};

type VariantRow = {
  id: string;
  color_name: string;
  size_name: string;
  sort_order: number;
  is_active: boolean;
  price_override_idr: number | null;
};

type ImageRow = {
  variant_id: string | null;
  storage_key: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
};

type ProductRow = {
  slug: string;
  name: string;
  description: string | null;
  short_description: string | null;
  base_price_idr: number;
  status: string;
  is_featured: boolean;
  is_new: boolean;
  measurement_spec: {
    deets?: string;
    measurements?: Record<string, string>;
    size_table?: { head: string; rows: string[] };
    swatch_colors?: Record<string, string>;
  } | null;
  category: { slug: string; name: string } | null;
  product_variants: VariantRow[];
  product_images: ImageRow[];
};

type ContentBlockRow = {
  key: string;
  title: string;
  body: string;
  is_published: boolean;
};

export interface CatalogData {
  products: Product[];
  infoContent: Record<InfoModalKey, { title: string; paragraphs: string[] }>;
  /** True only when the public inventory query completed successfully. */
  inventoryVerified: boolean;
}

const CATEGORY_LABEL: Record<string, Product['category']> = {
  tops: 'Tops',
  outerwear: 'Outerwear',
  bottoms: 'Bottoms',
};

function normalizeCategory(slug?: string | null, name?: string | null): Product['category'] {
  const key = (slug ?? '').toLowerCase();
  if (CATEGORY_LABEL[key]) return CATEGORY_LABEL[key];
  const byName = (name ?? '').toLowerCase();
  if (byName === 'tops') return 'Tops';
  if (byName === 'outerwear') return 'Outerwear';
  if (byName === 'bottoms') return 'Bottoms';
  return 'Tops';
}

function uniqOrdered(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const key = v.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function mapProduct(
  row: ProductRow,
  inventoryRows: ReadonlyArray<InventoryRow>,
  inventoryVerified: boolean,
): Product {
  const variants = [...(row.product_variants ?? [])]
    .filter((v) => v.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const images = [...(row.product_images ?? [])]
    .filter((img) => Boolean(img.storage_key?.trim()))
    .sort((a, b) => a.sort_order - b.sort_order);
  const imageAlts: Record<string, string> = {};
  for (const image of images) {
    const alt = image.alt_text?.trim();
    if (alt) imageAlts[image.storage_key] = alt;
  }
  const spec = row.measurement_spec ?? {};
  const colorNames = uniqOrdered(
    variants
      .map((v) => v.color_name)
      .filter((color) => color.trim().toLowerCase() !== 'default')
  );
  const variantImages = mapVariantImagesByVariantId(variants, images, colorNames);
  const firstMappedColor = colorNames.find((color) => variantImages[color]);
  const primaryVariantImage = firstMappedColor ? variantImages[firstMappedColor] : undefined;
  const primary =
    images.find((img) => img.is_primary) ??
    (primaryVariantImage
      ? images.find((img) => img.storage_key === primaryVariantImage)
      : undefined) ??
    images[0];
  // A generic secondary image is not a reliable back view when colors are present.
  const secondary =
    colorNames.length === 0
      ? images.find((img) => !img.is_primary && img.variant_id === null)
      : undefined;

  return {
    id: row.slug,
    name: row.name,
    category: normalizeCategory(row.category?.slug, row.category?.name),
    price: Number(row.base_price_idr),
    featured: Boolean(row.is_featured),
    newArrival: Boolean(row.is_new),
    images: images.map((img) => img.storage_key),
    img: primary?.storage_key ?? '',
    imgBack: secondary?.storage_key ?? '',
    variantImages: Object.keys(variantImages).length ? variantImages : undefined,
    variants: colorNames,
    swatchColors: spec.swatch_colors ?? {},
    sizes: uniqOrdered(variants.map((v) => v.size_name)),
    measurements: spec.measurements ?? {},
    sizeTable: spec.size_table ?? { head: '', rows: [] },
    deets: spec.deets ?? row.short_description ?? '',
    description: row.description ?? '',
    availability: inventoryVerified
      ? getProductAvailability(variants, inventoryRows)
      : 'unknown',
    stock: inventoryVerified
      ? variants.reduce((sum, v) => {
          const row = inventoryRows.find((r) => r.variant_id === v.id);
          if (!row) return sum;
          return sum + Math.max(0, row.quantity_on_hand - row.quantity_reserved);
        }, 0)
      : undefined,
    imageAlts,
    hasPriceOverrides: variants.some((variant) => variant.price_override_idr != null),
  };
}

const EMPTY_INFO: Record<InfoModalKey, { title: string; paragraphs: string[] }> = {
  size: { title: 'Panduan Ukuran', paragraphs: ['Informasi ukuran belum tersedia.'] },
  shipping: { title: 'Informasi Pengiriman', paragraphs: ['Informasi pengiriman belum tersedia.'] },
  returns: { title: 'Penukaran & Pengembalian', paragraphs: ['Informasi penukaran belum tersedia.'] },
  faq: { title: 'Pertanyaan yang Sering Diajukan', paragraphs: ['Informasi belum tersedia.'] },
  privacy: { title: 'Kebijakan Privasi', paragraphs: ['Informasi belum tersedia.'] },
  terms: { title: 'Syarat & Ketentuan', paragraphs: ['Informasi belum tersedia.'] },
  support: { title: 'Layanan Pelanggan', paragraphs: ['Informasi belum tersedia.'] },
};

function mapInfoContent(rows: ContentBlockRow[]): Record<InfoModalKey, { title: string; paragraphs: string[] }> {
  const out = { ...EMPTY_INFO };
  for (const row of rows) {
    if (!row.is_published) continue;
    const key = row.key.replace(/^info\./, '') as InfoModalKey;
    if (!(key in out)) continue;
    const paragraphs = row.body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    out[key] = {
      title: row.title,
      paragraphs: paragraphs.length > 0 ? paragraphs : [row.body],
    };
  }
  return out;
}

export async function fetchCatalogData(): Promise<CatalogData> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di file .env.'
    );
  }

  const [productsRes, contentRes, inventoryRes] = await Promise.all([
    supabase
      .from('products')
      .select(
        'slug,name,description,short_description,base_price_idr,status,is_featured,is_new,measurement_spec,category:categories(slug,name),product_variants(id,color_name,size_name,sort_order,is_active,price_override_idr),product_images(variant_id,storage_key,alt_text,sort_order,is_primary)'
      )
      .eq('status', 'published'),
    supabase
      .from('content_blocks')
      .select('key,title,body,is_published')
      .like('key', 'info.%')
      .eq('is_published', true),
    supabase
      .from('inventory')
      .select('variant_id,quantity_on_hand,quantity_reserved'),
  ]);

  if (productsRes.error) throw productsRes.error;
  if (contentRes.error) throw contentRes.error;

  // Inventory is optional for rendering. If RLS or a network error prevents
  // reading it, keep the catalog usable but never invent an availability value.
  const inventoryVerified = !inventoryRes.error;
  if (inventoryRes.error) {
    console.warn('Inventory tidak dapat dibaca; availability akan ditandai unknown.', inventoryRes.error);
  }
  const inventoryRows = ((inventoryRes.data ?? []) as InventoryRow[]).map((row) => ({
    variant_id: String(row.variant_id),
    quantity_on_hand: Number(row.quantity_on_hand) || 0,
    quantity_reserved: Number(row.quantity_reserved) || 0,
  }));

  const products = ((productsRes.data ?? []) as unknown as ProductRow[])
    .map((row) => mapProduct(row, inventoryRows, inventoryVerified))
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.newArrival !== b.newArrival) return a.newArrival ? -1 : 1;
      return a.name.localeCompare(b.name, 'id');
    });

  return {
    products,
    infoContent: mapInfoContent((contentRes.data ?? []) as ContentBlockRow[]),
    inventoryVerified,
  };
}

/** Lookbook is a curated editorial section; we keep it static but only show items whose product exists. */
export function buildLookbookItems(products: Product[]): LookbookItem[] {
  const has = new Set(products.map((p) => p.id));
  const items: LookbookItem[] = [
    { src: '/images/locapola-hero.jpg', cap: 'Gaya 01 — Viola Top', productId: 'viola-top' },
    { src: '/images/locapola-polka-alt.jpg', cap: 'Gaya 02 — Detail Polka Jacket', productId: 'polka-jacket' },
    { src: '/images/locapola-ivy-pants.jpg', cap: 'Gaya 03 — Ivy Pleats Pants', productId: 'ivy-pleats-pants' },
    { src: '/images/locapola-aster.jpg', cap: 'Gaya 04 — Aster Blouse warna Mahogany', productId: 'aster-blouse' },
    { src: '/images/locapola-petal-mahogany.jpg', cap: 'Gaya 05 — Petal Blouse warna Mahogany', productId: 'petal-blouse' },
  ];
  return items.filter((item) => has.has(item.productId));
}

/** Category cards keep their curated marketing images/copy. */
export const CATEGORY_CARDS: CategoryItem[] = [
  { id: 'Tops', num: '01', title: 'TOPS', img: '/images/locapola-category-tops.jpg', alt: 'Model Locapola kategori Tops' },
  { id: 'Outerwear', num: '02', title: 'OUTERWEAR', img: '/images/locapola-category-outerwear.jpg', alt: 'Model Locapola kategori Outerwear' },
  { id: 'Bottoms', num: '03', title: 'BOTTOMS', img: '/images/locapola-category-bottoms.jpg', alt: 'Model Locapola kategori Bottoms' },
];
