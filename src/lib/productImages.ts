import type { Product } from '../data/catalog';

export type ProductDetailView = 'front' | 'back';

type DetailImageProduct = Pick<
  Product,
  'img' | 'imgBack' | 'variantImages' | 'variantBackImages'
>;

/**
 * Resolve a detail image without guessing from a filename or image index.
 * A selected color must have an explicit image; otherwise the modal shows
 * an unavailable-photo state instead of displaying another color's photo.
 */
export function getProductDetailImage(
  product: DetailImageProduct,
  selectedVariant: string,
  viewMode: ProductDetailView = 'front'
): string {
  if (selectedVariant) {
    const images = viewMode === 'back' ? product.variantBackImages : product.variantImages;
    return images?.[selectedVariant] ?? '';
  }

  if (viewMode === 'back') return product.imgBack;
  return product.img;
}

/** Generic back photos are only valid when no color is selected. */
export function canShowProductDetailBack(
  product: DetailImageProduct,
  selectedVariant: string
): boolean {
  if (selectedVariant) return Boolean(product.variantBackImages?.[selectedVariant]);
  return Boolean(product.imgBack);
}

/** Map only explicit variant relations; filenames and row indexes are not evidence. */
export function mapVariantImagesByVariantId(
  variants: ReadonlyArray<{ id: string; color_name: string }>,
  images: ReadonlyArray<{ variant_id: string | null; storage_key: string }>,
  allowedColors: ReadonlyArray<string>
): Record<string, string> {
  const colorByVariantId = new Map(variants.map((variant) => [variant.id, variant.color_name]));
  const allowed = new Set(allowedColors);
  const result: Record<string, string> = {};

  for (const image of images) {
    if (!image.variant_id) continue;
    const color = colorByVariantId.get(image.variant_id);
    if (!color || !allowed.has(color) || result[color]) continue;
    result[color] = image.storage_key;
  }
  return result;
}
