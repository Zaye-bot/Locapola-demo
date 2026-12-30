import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { formatProductAvailability, PRODUCT_RATING_LABEL } from './productMeta';

test('stock labels distinguish verified availability from unknown inventory', () => {
  assert.equal(formatProductAvailability('in_stock'), 'Stok: tersedia');
  assert.equal(formatProductAvailability('out_of_stock'), 'Stok: habis');
  assert.equal(formatProductAvailability('unknown'), 'Stok: belum terverifikasi');
  assert.equal(formatProductAvailability(undefined), 'Stok: belum terverifikasi');
});

test('product rating stays explicitly empty without backend rating data', () => {
  assert.equal(PRODUCT_RATING_LABEL, 'Rating: belum tersedia');
});

test('the generated generic catalog placeholder is present', () => {
  const placeholder = path.join(process.cwd(), 'public', 'images', 'product-placeholder.jpg');
  assert.ok(fs.existsSync(placeholder));
});
