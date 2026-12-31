import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAvailableQuantity,
  getProductAvailability,
  getVariantAvailability,
  getVariantStock,
  getVerifiedStock,
} from './inventory';

const variants = [
  { id: 'one', is_active: true },
  { id: 'two', is_active: true },
];

test('available quantity subtracts reserved units and clamps at zero', () => {
  assert.equal(getAvailableQuantity({ quantity_on_hand: 5, quantity_reserved: 2 }), 3);
  assert.equal(getAvailableQuantity({ quantity_on_hand: 1, quantity_reserved: 4 }), 0);
});

test('positive active inventory produces in_stock', () => {
  assert.equal(
    getProductAvailability(variants, [
      { variant_id: 'one', quantity_on_hand: 0, quantity_reserved: 0 },
      { variant_id: 'two', quantity_on_hand: 3, quantity_reserved: 1 },
    ]),
    'in_stock',
  );
});

test('complete zero inventory produces out_of_stock', () => {
  assert.equal(
    getProductAvailability(variants, [
      { variant_id: 'one', quantity_on_hand: 0, quantity_reserved: 0 },
      { variant_id: 'two', quantity_on_hand: 2, quantity_reserved: 2 },
    ]),
    'out_of_stock',
  );
});

test('missing inventory rows never become a fabricated stock claim', () => {
  assert.equal(
    getProductAvailability(variants, [
      { variant_id: 'one', quantity_on_hand: 0, quantity_reserved: 0 },
    ]),
    'unknown',
  );
  assert.equal(getProductAvailability(variants, []), 'unknown');
});

test('verified stock requires every active variant to have a valid row', () => {
  assert.equal(
    getVerifiedStock(variants, [
      { variant_id: 'one', quantity_on_hand: 5, quantity_reserved: 2 },
      { variant_id: 'two', quantity_on_hand: 3, quantity_reserved: 1 },
    ]),
    5,
  );
  assert.equal(
    getVerifiedStock(variants, [
      { variant_id: 'one', quantity_on_hand: 5, quantity_reserved: 2 },
    ]),
    undefined,
  );
  assert.equal(
    getVerifiedStock(variants, [
      { variant_id: 'one', quantity_on_hand: Number.NaN, quantity_reserved: 0 },
      { variant_id: 'two', quantity_on_hand: 3, quantity_reserved: 1 },
    ]),
    undefined,
  );
  assert.equal(getVerifiedStock([{ id: 'old', is_active: false }], []), undefined);
});

test('inactive variant inventory is ignored', () => {
  assert.equal(
    getProductAvailability([{ id: 'old', is_active: false }], [
      { variant_id: 'old', quantity_on_hand: 10, quantity_reserved: 0 },
    ]),
    'unknown',
  );
});

test('variant availability is exact and invalid rows remain unknown', () => {
  const rows = [
    { variant_id: 'one', quantity_on_hand: 5, quantity_reserved: 2 },
    { variant_id: 'two', quantity_on_hand: 0, quantity_reserved: 0 },
  ];
  assert.equal(getVariantStock('one', rows), 3);
  assert.equal(getVariantAvailability('one', rows), 'in_stock');
  assert.equal(getVariantAvailability('two', rows), 'out_of_stock');
  assert.equal(getVariantAvailability('missing', rows), 'unknown');
  assert.equal(getVariantStock('invalid', [{ variant_id: 'invalid', quantity_on_hand: Number.NaN, quantity_reserved: 0 }]), undefined);
  assert.equal(getProductAvailability([{ id: 'invalid', is_active: true }], [{ variant_id: 'invalid', quantity_on_hand: Number.NaN, quantity_reserved: 0 }]), 'unknown');
});
