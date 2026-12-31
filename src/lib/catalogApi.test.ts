import assert from 'node:assert/strict';
import test from 'node:test';
import { mapInventoryRows, mapProduct } from './catalogApi';
import { buildFitProduct, mapLiveFitProduct } from '../fit/productFitData';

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

test('live Fit data is used only when a valid enabled row is present', () => {
  const sizes = [{
    sizeLabel: 'M',
    measurements: [{
      type: 'bust', min: 100, max: 100, unit: 'cm', source: 'test', verified: false, basis: 'garment',
    }],
  }];
  const withFit = mapProduct(productRow({
    slug: 'viola-top',
    product_fit_assistant: { category: 'tops', enabled: true, sizes },
  }), [], true);
  assert.ok(withFit);
  assert.equal(buildFitProduct(withFit)?.productId, 'viola-top');
  assert.equal(buildFitProduct(withFit)?.sizes[0].sizeLabel, 'M');

  const withoutFit = mapProduct(productRow({ slug: 'viola-top' }), [], true);
  assert.ok(withoutFit);
  assert.equal(buildFitProduct(withoutFit), undefined);

  const disabledFit = mapProduct(productRow({
    slug: 'viola-top',
    product_fit_assistant: { category: 'tops', enabled: false, sizes },
  }), [], true);
  assert.ok(disabledFit);
  assert.equal(buildFitProduct(disabledFit), undefined);

  const adminDraft = mapLiveFitProduct('viola-top', 'Tops', {
    category: 'tops', enabled: false, sizes,
  }, false);
  assert.equal(adminDraft?.enabled, false);
});

test('live Fit mapping preserves the fit model for every catalog category', () => {
  const sizes = [{
    sizeLabel: 'M',
    measurements: [{
      type: 'bust', min: 100, max: 100, unit: 'cm', source: 'test', verified: false, basis: 'garment',
    }],
  }];
  const cases = [
    ['Tops', 'tops'],
    ['Outerwear', 'tops'],
    ['Bottoms', 'pants'],
    ['Tunics', 'tunic'],
    ['Oneset', 'oneset'],
  ] as const;
  for (const [productCategory, fitCategory] of cases) {
    const mapped = mapLiveFitProduct('test-product', productCategory, {
      category: fitCategory, enabled: true, sizes,
    });
    assert.equal(mapped?.category, fitCategory, productCategory);
  }

  assert.equal(mapLiveFitProduct('test-product', 'Tunics', {
    category: 'tops', enabled: true, sizes,
  }), null);
  const tunicProduct = mapProduct(productRow({
    category: { slug: 'tunics', name: 'TUNICS' },
    product_fit_assistant: { category: 'tunic', enabled: true, sizes },
  }), [], true);
  assert.equal(tunicProduct?.fitProduct?.category, 'tunic');
  const onesetProduct = mapProduct(productRow({
    category: { slug: 'oneset', name: 'ONESET' },
    product_fit_assistant: { category: 'oneset', enabled: true, sizes },
  }), [], true);
  assert.equal(onesetProduct?.fitProduct?.category, 'oneset');

  assert.equal(mapLiveFitProduct('test-product', 'Unknown', {
    category: 'tops', enabled: true, sizes,
  }), null);
  assert.equal(mapLiveFitProduct('test-product', 'Tops', {
    category: 'tops', enabled: true,
    sizes: [{ sizeLabel: 'M', measurements: [{ type: 'bust', unit: 'cm' }] }],
  }), null);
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
