export interface SiteVariantDraft {
  colorName: string;
  sizeName: string;
}

export interface SiteProductCreateInput {
  name: string;
  categoryId: string;
  price: number;
  description: string;
  detail: string;
  variants: SiteVariantDraft[];
}

export interface NormalizedSiteProductCreateInput {
  slug: string;
  name: string;
  categoryId: string;
  price: number;
  description: string;
  measurementSpec: { deets?: string };
  variants: SiteVariantDraft[];
}

export function slugifyProductName(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');

  if (!slug) throw new Error('Nama produk harus mengandung huruf Latin atau angka.');
  return slug;
}

export function validateProductCreateInput(
  input: SiteProductCreateInput,
): NormalizedSiteProductCreateInput {
  const name = input.name.trim();
  const categoryId = input.categoryId.trim();
  const description = input.description.trim();
  const detail = input.detail.trim();

  if (!name) throw new Error('Nama produk wajib diisi.');
  if (name.length > 120) throw new Error('Nama produk maksimal 120 karakter.');
  if (!categoryId) throw new Error('Kategori produk wajib dipilih.');
  if (!Number.isInteger(input.price) || input.price < 0) {
    throw new Error('Harga harus berupa angka bulat dan tidak boleh minus.');
  }
  if (description.length > 1000) throw new Error('Deskripsi maksimal 1000 karakter.');
  if (detail.length > 1000) throw new Error('Detail ukuran maksimal 1000 karakter.');
  if (!Array.isArray(input.variants) || input.variants.length === 0) {
    throw new Error('Tambahkan minimal satu ukuran produk.');
  }
  if (input.variants.length > 50) throw new Error('Maksimal 50 varian per produk.');

  const seen = new Set<string>();
  const variants = input.variants.map((variant, index) => {
    const colorName = variant.colorName.trim();
    const sizeName = variant.sizeName.trim();
    if (!sizeName) throw new Error(`Ukuran varian ${index + 1} wajib diisi.`);
    if (colorName.length > 80 || sizeName.length > 80) {
      throw new Error(`Warna dan ukuran varian ${index + 1} maksimal 80 karakter.`);
    }
    const key = `${colorName.toLowerCase()}\u0000${sizeName.toLowerCase()}`;
    if (seen.has(key)) {
      throw new Error(`Kombinasi warna dan ukuran pada varian ${index + 1} sudah ada.`);
    }
    seen.add(key);
    return { colorName, sizeName };
  });

  return {
    slug: slugifyProductName(name),
    name,
    categoryId,
    price: input.price,
    description,
    measurementSpec: detail ? { deets: detail } : {},
    variants,
  };
}

export interface ProductPublishReadinessInput {
  variants: Array<{ id: string; colorName: string; sizeName: string }>;
  images: Array<{ variant_id: string | null }>;
}

/**
 * Mirrors the public storefront's explicit color/photo relationship. A generic
 * photo is enough for a product without colors, but never for a missing color.
 */
export function productPublishIssues(input: ProductPublishReadinessInput): string[] {
  const issues: string[] = [];
  if (input.images.length === 0) issues.push('Tambahkan minimal satu foto.');
  if (!input.variants.some((variant) => variant.sizeName.trim())) {
    issues.push('Tambahkan minimal satu ukuran.');
  }
  if (input.variants.some((variant) => !variant.sizeName.trim())) {
    issues.push('Semua varian aktif harus memiliki ukuran.');
  }

  const variantById = new Map(input.variants.map((variant) => [variant.id, variant]));
  const colors = new Map<string, string>();
  for (const variant of input.variants) {
    const normalized = variant.colorName.trim().toLowerCase();
    if (!normalized || normalized === 'default') continue;
    colors.set(normalized, variant.colorName.trim());
  }

  for (const [normalized, label] of colors) {
    const hasExplicitPhoto = input.images.some((image) => {
      if (!image.variant_id) return false;
      const variant = variantById.get(image.variant_id);
      return variant?.colorName.trim().toLowerCase() === normalized;
    });
    if (!hasExplicitPhoto) issues.push(`Tambahkan foto untuk warna ${label}.`);
  }
  return issues;
}

export function appendContentParagraph(body: string, paragraph: string): string {
  const cleanParagraph = paragraph.trim();
  if (!cleanParagraph) throw new Error('Paragraf baru wajib diisi.');
  if (cleanParagraph.length > 4000) throw new Error('Paragraf baru maksimal 4000 karakter.');

  const existing = body.trim();
  const combined = existing ? `${existing}\n\n${cleanParagraph}` : cleanParagraph;
  if (combined.length > 4000) {
    throw new Error('Teks bagian ini sudah mencapai batas 4000 karakter.');
  }
  return combined;
}
