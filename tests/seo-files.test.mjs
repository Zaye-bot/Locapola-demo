import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSeoFiles, getSeoRoutePaths, normalizeSeoOrigin } from '../scripts/seo-files.mjs';

test('route inventory contains only verified public canonical paths', () => {
  const paths = getSeoRoutePaths();
  assert.equal(paths.length, 17);
  assert.ok(paths.includes('/koleksi'));
  assert.ok(paths.includes('/produk/viola-top'));
  assert.ok(paths.includes('/kategori/tops'));
  assert.ok(!paths.some((path) => /login|admin|cart|checkout|account|\?/.test(path)));
});

test('sitemap stays empty instead of inventing an origin', () => {
  const files = generateSeoFiles({});
  assert.ok(!files['sitemap.xml'].includes('<loc>'));
  assert.ok(!files['robots.txt'].includes('Sitemap: http'));
});

test('configured origin produces absolute sitemap and robots URLs', () => {
  const files = generateSeoFiles({ VITE_SITE_URL: 'https://shop.example/' });
  assert.equal(normalizeSeoOrigin('https://shop.example/'), 'https://shop.example');
  assert.ok(files['sitemap.xml'].includes('<loc>https://shop.example/produk/viola-top</loc>'));
  assert.ok(files['robots.txt'].includes('Sitemap: https://shop.example/sitemap.xml'));
});
