export type ProductAvailability = 'in_stock' | 'out_of_stock' | 'unknown';

export interface InventoryRow {
  variant_id: string;
  quantity_on_hand: number;
  quantity_reserved: number;
}

export interface InventoryVariant {
  id: string;
  is_active: boolean;
}

/** Reserved units are not available for a new order. */
export function getAvailableQuantity(row: Pick<InventoryRow, 'quantity_on_hand' | 'quantity_reserved'>): number {
  const onHand = Number.isFinite(Number(row.quantity_on_hand)) ? Number(row.quantity_on_hand) : 0;
  const reserved = Number.isFinite(Number(row.quantity_reserved)) ? Number(row.quantity_reserved) : 0;
  return Math.max(0, onHand - reserved);
}

/**
 * Return a total only when every active variant has a complete, numeric row.
 * Missing or invalid inventory remains unknown rather than becoming zero.
 */
export function getVerifiedStock(
  variants: ReadonlyArray<InventoryVariant>,
  inventoryRows: ReadonlyArray<InventoryRow>,
): number | undefined {
  const activeVariants = variants.filter((variant) => variant.is_active);
  if (activeVariants.length === 0) return undefined;

  const inventoryByVariant = new Map(inventoryRows.map((row) => [row.variant_id, row]));
  let total = 0;
  for (const variant of activeVariants) {
    const row = inventoryByVariant.get(variant.id);
    if (
      !row ||
      typeof row.quantity_on_hand !== 'number' ||
      typeof row.quantity_reserved !== 'number' ||
      !Number.isFinite(row.quantity_on_hand) ||
      !Number.isFinite(row.quantity_reserved)
    ) {
      return undefined;
    }
    total += getAvailableQuantity(row);
  }
  return total;
}

/**
 * Derive product availability only from inventory rows for active variants.
 * Missing rows produce unknown instead of a fabricated out-of-stock claim.
 */
export function getProductAvailability(
  variants: ReadonlyArray<InventoryVariant>,
  inventoryRows: ReadonlyArray<InventoryRow>,
): ProductAvailability {
  const activeVariants = variants.filter((variant) => variant.is_active);
  if (activeVariants.length === 0) return 'unknown';

  const inventoryByVariant = new Map(inventoryRows.map((row) => [row.variant_id, row]));
  let hasInventoryRow = false;
  let hasAvailableVariant = false;

  for (const variant of activeVariants) {
    const row = inventoryByVariant.get(variant.id);
    if (!row) continue;
    hasInventoryRow = true;
    if (getAvailableQuantity(row) > 0) hasAvailableVariant = true;
  }

  if (hasAvailableVariant) return 'in_stock';
  if (hasInventoryRow && activeVariants.every((variant) => inventoryByVariant.has(variant.id))) {
    return 'out_of_stock';
  }
  return 'unknown';
}
