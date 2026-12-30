import type { ProductAvailability } from './inventory';

export const PRODUCT_RATING_LABEL = 'Rating: belum tersedia';

/**
 * Availability is deliberately derived from verified inventory. Local/demo
 * products do not have a live inventory value and must remain unverified.
 */
export function formatProductAvailability(
  availability: ProductAvailability | undefined,
): string {
  if (availability === 'in_stock') return 'Stok: tersedia';
  if (availability === 'out_of_stock') return 'Stok: habis';
  return 'Stok: belum terverifikasi';
}
