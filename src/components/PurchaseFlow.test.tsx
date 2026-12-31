import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { PRODUCTS, type Product } from '../data/catalog';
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

test('purchase choice blocks known out-of-stock and excessive quantities', () => {
  const base = PRODUCTS[0];
  const product: Product = {
    ...base,
    variants: ['Ivory'], sizes: ['S'],
    variantOptions: [{
      id: 'ivory-s', color: 'Ivory', size: 'S', price: 100000,
      availability: 'out_of_stock' as const, stock: 0,
    }],
  };
  const outOfStock = renderToStaticMarkup(
    <PurchaseChoiceModal
      request={createPurchaseRequest(product, 'S', 1, 'Ivory')}
      onClose={noop} onBuyNow={noop} onAddToCart={noop}
    />,
  );
  assert.match(outOfStock, /Stok varian ini sedang habis/);
  assert.match(outOfStock, /disabled/);

  product.variantOptions = [{
    id: 'ivory-s', color: 'Ivory', size: 'S', price: 100000,
    availability: 'in_stock' as const, stock: 1,
  }];
  const excessive = renderToStaticMarkup(
    <PurchaseChoiceModal
      request={createPurchaseRequest(product, 'S', 2, 'Ivory')}
      onClose={noop} onBuyNow={noop} onAddToCart={noop}
    />,
  );
  assert.match(excessive, /Jumlah melebihi stok varian/);
  assert.match(excessive, /disabled/);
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
