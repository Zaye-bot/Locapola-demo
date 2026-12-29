import test from 'node:test';
import assert from 'node:assert/strict';
import {
  categoryPath,
  normalizePathname,
  parsePublicRoute,
  productPath,
} from './routes';

test('public routes use stable canonical paths', () => {
  assert.equal(productPath('viola-top'), '/produk/viola-top');
  assert.equal(categoryPath('Tops'), '/kategori/tops');
  assert.equal(normalizePathname('/produk/viola-top/'), '/produk/viola-top');

  const product = parsePublicRoute('/product/viola-top/');
  assert.equal(product.kind, 'product');
  if (product.kind === 'product') assert.equal(product.canonicalPath, '/produk/viola-top');

  const category = parsePublicRoute('/categories/tops');
  assert.equal(category.kind, 'category');
  if (category.kind === 'category') assert.equal(category.canonicalPath, '/kategori/tops');
});

test('private and unknown routes are explicitly classified', () => {
  for (const path of ['/login', '/admin', '/admin/catalog', '/cart', '/checkout', '/account']) {
    assert.equal(parsePublicRoute(path).kind, 'private', path);
  }
  assert.equal(parsePublicRoute('/definitely-not-a-real-page').kind, 'not-found');
  assert.equal(parsePublicRoute('/kategori/sets').kind, 'not-found');
});
