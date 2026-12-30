import type { CartItem, Product } from '../data/catalog';

export interface PurchaseRequest {
  product: Product;
  size: string;
  qty: number;
  variant: string;
}

/** Stable identity for the same product/variant/size row in the local cart. */
export function cartItemKey(item: Pick<CartItem, 'id' | 'variant' | 'size'>): string {
  return JSON.stringify([item.id, item.variant, item.size]);
}

export function createPurchaseRequest(
  product: Product,
  size?: string,
  qty = 1,
  variant?: string,
): PurchaseRequest {
  const item = createCartItem(product, size, qty, variant);
  return { product, size: item.size, qty: item.qty, variant: item.variant };
}

export function createCartItem(
  product: Product,
  size?: string,
  qty = 1,
  variant?: string,
): CartItem {
  const safeQty = Number.isFinite(qty) ? Math.max(1, Math.floor(qty)) : 1;
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    img: product.img,
    size: size || product.sizes[0] || 'One Size',
    variant: variant || product.variants[0] || '',
    qty: safeQty,
    selected: true,
  };
}

/** Items without an explicit selection are selected for backwards compatibility. */
export function getSelectedCartItems(items: ReadonlyArray<CartItem>): CartItem[] {
  return items.filter((item) => item.selected !== false);
}

/** Remove only lines actually submitted by checkout, preserving unselected lines. */
export function removePurchasedCartItems(
  items: ReadonlyArray<CartItem>,
  purchasedItems: ReadonlyArray<CartItem>,
): CartItem[] {
  const purchasedKeys = new Set(purchasedItems.map((item) => cartItemKey(item)));
  return items.filter((item) => !purchasedKeys.has(cartItemKey(item)));
}
