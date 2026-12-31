import assert from 'node:assert/strict';
import test from 'node:test';
import { mapInventoryRows, mapProduct } from './catalogApi';

type ProductRow = Parameters<typeof mapProduct>[0];

function productRow(overrides: Partial<ProductRow> = {}): ProductRow {
  return {
    slug: 'test-product',
    name: 'Test Product',
    description: null,
    short_description: null,
    base_price_idr: '100000',
    status: 'published',
    is_featured: false,
    is_new: false,
    measurement_spec: null,
    category: null,
    product_variants: [
      {
        id: 'variant-1',
        color_name: 'Ivory',
        size_name: 'M',
        sort_order: 0,
        is_active: true,
        price_override_idr: null,
      },
      {
        id: 'variant-2',
        color_name: 'Black',
        size_name: 'L',
        sort_order: 1,
        is_active: true,
        price_override_idr: '120000',
      },
    ],
    product_images: [],
    ...overrides,
  };
}

test('catalog mapper parses numeric database strings without changing variant prices', () => {
  const product = mapProduct(productRow(), [], true);

  assert.ok(product);
  assert.equal(product.price, 100000);
  assert.deepEqual(product.variantOptions?.map((variant) => variant.price), [100000, 120000]);
  assert.equal(product.hasPriceOverrides, true);
});

test('catalog mapper never coerces blank or malformed prices to zero', () => {
  assert.equal(mapProduct(productRow({ base_price_idr: '   ' }), [], true), null);

  const product = mapProduct(productRow({
    product_variants: [{
      id: 'variant-1',
      color_name: 'Ivory',
      size_name: 'M',
      sort_order: 0,
      is_active: true,
      price_override_idr: 'not-a-price',
    }],
  }), [], true);

  assert.ok(product);
  assert.equal(product.price, 100000);
  assert.deepEqual(product.variantOptions, []);
});

test('inventory mapper accepts numeric strings but rejects blank and malformed rows', () => {
  assert.deepEqual(mapInventoryRows([
    { variant_id: 'variant-1', quantity_on_hand: ' 5 ', quantity_reserved: '2' },
    { variant_id: 'variant-2', quantity_on_hand: '   ', quantity_reserved: 0 },
    { variant_id: 'variant-3', quantity_on_hand: -1, quantity_reserved: 0 },
    { variant_id: 'variant-4', quantity_on_hand: 1.5, quantity_reserved: 0 },
    { variant_id: '', quantity_on_hand: 2, quantity_reserved: 0 },
  ]), [
    { variant_id: 'variant-1', quantity_on_hand: 5, quantity_reserved: 2 },
  ]);
});
