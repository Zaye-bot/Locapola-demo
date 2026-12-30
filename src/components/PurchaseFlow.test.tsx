import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { PRODUCTS } from '../data/catalog';
import { createCartItem, createPurchaseRequest } from '../lib/cart';
import { CartDrawer } from './CartDrawer';
import { PurchaseChoiceModal } from './PurchaseChoiceModal';

const noop = () => {};

test('purchase choice offers buy now and add to cart', () => {
  const product = PRODUCTS[0];
  const request = createPurchaseRequest(product, 'S/M', 1, product.variants[0] || '');
  const html = renderToStaticMarkup(
    <PurchaseChoiceModal
      request={request}
      onClose={noop}
      onBuyNow={noop}
      onAddToCart={noop}
    />,
  );

  assert.match(html, /Beli sekarang/);
  assert.match(html, /Masukkan keranjang/);
  assert.match(html, /Pilih cara belanja/);
});

test('cart checkout summary and buy button use only selected items', () => {
  const first = createCartItem(PRODUCTS[0]);
  const second = { ...createCartItem(PRODUCTS[1]), selected: false };
  const html = renderToStaticMarkup(
    <CartDrawer
      open
      items={[first, second]}
      onClose={noop}
      onUpdateQty={noop}
      onRemoveItem={noop}
      onToggleSelect={noop}
      onToggleSelectAll={noop}
      onContinueShopping={noop}
      onCheckout={noop}
    />,
  );

  assert.match(html, /Pilih semua/);
  assert.match(html, /1 dari 2 dipilih/);
  assert.match(html, /Beli Sekarang \(1\)/);
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 3);
});
