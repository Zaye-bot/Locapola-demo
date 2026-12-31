import { findProductVariant, type CartItem, type Product } from '../data/catalog';

export interface PurchaseRequest {
  product: Product;
  size: string;
  qty: number;
  variant: string;
  variantId?: string;
}

type CartLineIdentity = Pick<CartItem, 'id' | 'variant' | 'size'> & { variantId?: string };

/** Exact identity when a live variant ID is available. */
export function cartItemKey(item: CartLineIdentity): string {
  return JSON.stringify([item.id, item.variantId ?? '', item.variant, item.size]);
}

/** Legacy saved lines can be matched by their color/size when no ID was stored. */
export function isSameCartLine(a: CartLineIdentity, b: CartLineIdentity): boolean {
  if (a.id !== b.id) return false;
  if (a.variantId && b.variantId) return a.variantId === b.variantId;
  return a.variant === b.variant && a.size === b.size;
}

export function createPurchaseRequest(
  product: Product,
  size?: string,
  qty = 1,
  variant?: string,
  variantId?: string,
): PurchaseRequest {
  const item = createCartItem(product, size, qty, variant, variantId);
  return { product, size: item.size, qty: item.qty, variant: item.variant, variantId: item.variantId };
}

export function createCartItem(
  product: Product,
  size?: string,
  qty = 1,
  variant?: string,
  variantId?: string,
): CartItem {
  const safeQty = Number.isFinite(qty) ? Math.max(1, Math.floor(qty)) : 1;
  const selectedSize = size?.trim() || product.sizes[0] || 'One Size';
  const selectedVariant = variant?.trim() || product.variants[0] || '';
  const option = findProductVariant(product, selectedSize, selectedVariant, variantId);
  return {
    id: product.id,
    name: product.name,
    price: option?.price ?? product.price,
    img: product.img,
    size: selectedSize,
    variant: selectedVariant || option?.color || '',
    ...(option?.id ? { variantId: option.id } : variantId ? { variantId } : {}),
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
  return items.filter((item) => !purchasedItems.some((purchased) => isSameCartLine(item, purchased)));
}
