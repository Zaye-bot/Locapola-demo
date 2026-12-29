import test from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../data/catalog';
import { parsePublicRoute } from './routes';
import {
  absoluteUrl,
  buildProductJsonLd,
  describeRoute,
  normalizeSiteOrigin,
} from './seo';

const origin = 'https://shop.example';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'viola-top',
    name: 'Viola Top',
    category: 'Tops',
    price: 179000,
    featured: true,
    newArrival: true,
    images: ['/images/viola.jpg'],
    img: '/images/viola.jpg',
    imgBack: '',
    variants: ['Denim'],
    swatchColors: {},
    sizes: ['S/M'],
    measurements: {},
    sizeTable: { head: '', rows: [] },
    deets: 'Detail Viola Top.',
    description: 'Deskripsi Viola Top.',
    availability: 'out_of_stock',
    ...overrides,
  };
}

test('product metadata and Offer use verified price, currency, and availability', () => {
  const product = makeProduct();
  const canonicalUrl = absoluteUrl(origin, '/produk/viola-top');
  assert.ok(canonicalUrl);
  const jsonLd = buildProductJsonLd(product, canonicalUrl, origin) as {
    offers?: { price?: string; priceCurrency?: string; availability?: string };
  };
  assert.equal(jsonLd.offers?.price, '179000');
  assert.equal(jsonLd.offers?.priceCurrency, 'IDR');
  assert.equal(jsonLd.offers?.availability, 'https://schema.org/OutOfStock');

  const descriptor = describeRoute({
    route: parsePublicRoute('/produk/viola-top'),
    products: [product],
    catalogStatus: 'ready',
    origin,
  });
  assert.equal(descriptor.title, 'Viola Top — LOCAPOLA');
  assert.equal(descriptor.canonicalPath, '/produk/viola-top');
  assert.equal(descriptor.robots, 'index,follow');
  assert.equal(descriptor.jsonLd.length, 2);
});

test('unknown inventory and variant price overrides omit a single Offer', () => {
  const canonicalUrl = absoluteUrl(origin, '/produk/viola-top')!;
  const unknown = buildProductJsonLd(makeProduct({ availability: 'unknown' }), canonicalUrl, origin) as {
    offers?: unknown;
  };
  assert.equal(unknown.offers, undefined);

  const overridden = buildProductJsonLd(
    makeProduct({ hasPriceOverrides: true }),
    canonicalUrl,
    origin,
  ) as { offers?: unknown };
  assert.equal(overridden.offers, undefined);
});

test('private routes have noindex and no canonical', () => {
  const descriptor = describeRoute({
    route: parsePublicRoute('/cart'),
    products: [],
    catalogStatus: 'ready',
    origin,
  });
  assert.equal(descriptor.robots, 'noindex,nofollow');
  assert.equal(descriptor.canonicalPath, undefined);
  assert.equal(descriptor.jsonLd.length, 0);
});

test('site origin configuration rejects paths and non-http schemes', () => {
  assert.equal(normalizeSiteOrigin('https://shop.example/'), 'https://shop.example');
  assert.equal(normalizeSiteOrigin('https://shop.example/store'), null);
  assert.equal(normalizeSiteOrigin('javascript:alert(1)'), null);
});

test('metadata URLs reject executable and non-http schemes', () => {
  assert.equal(absoluteUrl(origin, 'javascript:alert(1)'), null);
  assert.equal(absoluteUrl(origin, 'data:text/html,<script>alert(1)</script>'), null);
  assert.equal(absoluteUrl(origin, '/produk/viola-top'), 'https://shop.example/produk/viola-top');
  assert.equal(absoluteUrl(origin, 'https://cdn.example/product.jpg'), 'https://cdn.example/product.jpg');
});
