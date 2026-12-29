import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PRODUCTS,
  SOCIAL_LINKS,
  WHATSAPP_CONTACT,
  calculateCartTotals,
  type CartItem,
} from './catalog';

const item: CartItem = {
  id: 'viola-top',
  name: 'Viola Top',
  price: 179000,
  img: '/images/locapola-viola.jpg',
  size: 'S/M',
  variant: 'Plaid Brown',
  qty: 1,
};

test('catalog contains all 12 products with the owner pricelist prices', () => {
  const prices = Object.fromEntries(PRODUCTS.map((product) => [product.id, product.price]));

  assert.equal(PRODUCTS.length, 12);
  assert.deepEqual(prices, {
    'viola-top': 179000,
    'aster-blouse': 150000,
    'polka-jacket': 189000,
    'petal-blouse': 175000,
    'ivy-pleats-pants': 199000,
    'mariposa-oneset': 395000,
    'leody-oneset': 399000,
    'kenanga-tunik': 285000,
    'poppy-smock-top': 175000,
    'camelia-blouse': 250000,
    'balloon-pants': 199000,
    'dahlia-oneset': 295000,
  });
});

test('calculateCartTotals applies the two-item bundle discount', () => {
  const totals = calculateCartTotals([{ ...item, qty: 2 }]);

  assert.deepEqual(totals, {
    totalQty: 2,
    subtotal: 358000,
    discount: 10000,
    discountLabel: 'Diskon Bundle (Buy 2)',
    total: 348000,
  });
});

test('calculateCartTotals applies the maximum bundle discount at three items', () => {
  const totals = calculateCartTotals([{ ...item, qty: 3 }]);

  assert.equal(totals.discount, 20000);
  assert.equal(totals.total, 517000);
});

test('calculateCartTotals does not discount a single item', () => {
  const totals = calculateCartTotals([item]);

  assert.equal(totals.discount, 0);
  assert.equal(totals.total, item.price);
});

test('social links point to the LOCAPOLA storefront and contact destinations', () => {
  const links = Object.fromEntries(SOCIAL_LINKS.map((link) => [link.id, link]));

  assert.equal(links['shopee-my']?.href, 'https://shopee.com.my/locapolaa6.my');
  assert.equal(links['shopee-sg']?.href, 'https://shopee.sg/locapola4j.sg');
  assert.equal(
    links['tiktok-shop']?.href,
    'https://www.tiktok.com/@locapola.id?_t=8hcsoxo3tmz&_r=1'
  );
  assert.equal(links.whatsapp?.href, 'https://wa.me/message/KQJBBWLPZZYAM1');
  assert.equal(links.whatsapp?.detail, WHATSAPP_CONTACT.number);
  assert.equal(WHATSAPP_CONTACT.number, '+62 813-5219-094');
  assert.ok(SOCIAL_LINKS.every((link) => link.icon.startsWith('/icons/social/')));
});
