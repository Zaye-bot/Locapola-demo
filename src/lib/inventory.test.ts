import test from 'node:test';
import assert from 'node:assert/strict';
import { getAvailableQuantity, getProductAvailability } from './inventory';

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

test('inactive variant inventory is ignored', () => {
  assert.equal(
    getProductAvailability([{ id: 'old', is_active: false }], [
      { variant_id: 'old', quantity_on_hand: 10, quantity_reserved: 0 },
    ]),
    'unknown',
  );
});
