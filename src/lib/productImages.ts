import type { Product } from '../data/catalog';

export type ProductDetailView = 'front' | 'back';

type DetailImageProduct = Pick<
  Product,
  'img' | 'imgBack' | 'variantImages' | 'variantBackImages'
>;

/**
 * Resolve a detail image without guessing from a filename or image index.
 * Explicit variant photos win. If a variant photo is missing, the generic
 * front product photo keeps the detail usable; callers label that fallback
 * because its color can differ. Back views never reuse a generic photo.
 */
export function getProductDetailImage(
  product: DetailImageProduct,
  selectedVariant: string,
  viewMode: ProductDetailView = 'front'
): string {
  if (viewMode === 'back') {
    return selectedVariant
      ? product.variantBackImages?.[selectedVariant] ?? ''
      : product.imgBack ?? '';
  }

  if (selectedVariant) {
    const variantImage = product.variantImages?.[selectedVariant];
    if (variantImage) return variantImage;
  }

  return product.img ?? '';
}

/** True when the UI should explain that a generic front photo is shown. */
export function isGenericDetailImageFallback(
  product: DetailImageProduct,
  selectedVariant: string,
  viewMode: ProductDetailView = 'front'
): boolean {
  return Boolean(
    viewMode === 'front' &&
      selectedVariant &&
      !product.variantImages?.[selectedVariant] &&
      product.img
  );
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
  images: ReadonlyArray<{ variant_id: string | null; storage_key: string; is_primary?: boolean }>,
  allowedColors: ReadonlyArray<string>
): Record<string, string> {
  const colorByVariantId = new Map(variants.map((variant) => [variant.id, variant.color_name]));
  const allowed = new Set(allowedColors);
  const result: Record<string, string> = {};
  const primaryColors = new Set<string>();

  for (const image of images) {
    if (!image.variant_id) continue;
    const color = colorByVariantId.get(image.variant_id);
    if (!color || !allowed.has(color)) continue;

    const hasImage = Boolean(result[color]);
    if (hasImage && (!image.is_primary || primaryColors.has(color))) continue;
    result[color] = image.storage_key;
    if (image.is_primary) primaryColors.add(color);
  }
  return result;
}
