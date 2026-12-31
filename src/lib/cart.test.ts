import assert from 'node:assert/strict';
import test from 'node:test';
import { PRODUCTS, type CartItem } from '../data/catalog';
import {
  cartItemKey,
  createCartItem,
  createPurchaseRequest,
  getSelectedCartItems,
  removePurchasedCartItems,
} from './cart';

const product = PRODUCTS[0];

test('cart items have a stable variant and size identity', () => {
  const first = createCartItem(product, 'S/M', 1, 'Ivory');
  const same = createCartItem(product, 'S/M', 3, 'Ivory');
  const otherSize = createCartItem(product, 'L/XL', 1, 'Ivory');

  assert.equal(cartItemKey(first), cartItemKey(same));
  assert.notEqual(cartItemKey(first), cartItemKey(otherSize));
  assert.equal(first.selected, true);
  assert.equal(same.qty, 3);
});

test('selected cart items include legacy items and exclude only explicit opt-outs', () => {
  const legacy: CartItem = { ...createCartItem(product), selected: undefined };
  const selected = createCartItem(product, 'S/M', 1, 'Ivory');
  const unselected = { ...createCartItem(product, 'L/XL', 1, 'Ivory'), selected: false };

  assert.deepEqual(getSelectedCartItems([legacy, selected, unselected]), [legacy, selected]);
});

test('order completion removes only the purchased selected lines', () => {
  const selected = createCartItem(product, 'S/M', 1, 'Ivory');
  const unselected = { ...createCartItem(product, 'L/XL', 2, 'Ivory'), selected: false };
  const remaining = removePurchasedCartItems([selected, unselected], [selected]);

  assert.deepEqual(remaining, [unselected]);
});

test('purchase requests preserve the chosen size, variant, and quantity', () => {
  const request = createPurchaseRequest(product, 'L/XL', 2, 'Denim');
  const item = createCartItem(request.product, request.size, request.qty, request.variant);

  assert.equal(request.size, 'L/XL');
  assert.equal(request.variant, 'Denim');
  assert.equal(request.qty, 2);
  assert.equal(item.selected, true);
});

test('live variant options supply exact ID and override price to the cart', () => {
  const liveProduct = {
    ...product,
    variants: ['Ivory'],
    sizes: ['S/M'],
    variantOptions: [{
      id: 'variant-ivory-s', color: 'Ivory', size: 'S/M', price: 185000,
      availability: 'in_stock' as const, stock: 4,
    }, {
      id: 'variant-ivory-s-alt', color: 'Ivory', size: 'S/M', price: 190000,
      availability: 'in_stock' as const, stock: 2,
    }],
  };
  const item = createCartItem(liveProduct, 'S/M', 2, 'Ivory');
  assert.equal(item.variantId, 'variant-ivory-s');
  assert.equal(item.price, 185000);
  assert.equal(createPurchaseRequest(liveProduct, 'S/M', 1, 'Ivory').variantId, 'variant-ivory-s');
  const exact = createCartItem(liveProduct, 'S/M', 1, 'Ivory', 'variant-ivory-s-alt');
  assert.equal(exact.variantId, 'variant-ivory-s-alt');
  assert.equal(exact.price, 190000);
});

test('legacy cart lines without an ID can still be removed after checkout', () => {
  const current = createCartItem({
    ...product,
    variantOptions: [{ id: 'variant-1', color: product.variants[0], size: 'S/M', price: 180000, availability: 'in_stock' as const }],
  }, 'S/M', 1, product.variants[0]);
  const legacy = { ...current, variantId: undefined };
  assert.deepEqual(removePurchasedCartItems([legacy], [current]), []);
});
