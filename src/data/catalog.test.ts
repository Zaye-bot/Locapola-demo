import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  BRAND_ASSETS,
  LOOKBOOK_ITEMS,
  PRODUCTS,
  SOCIAL_LINKS,
  WHATSAPP_CONTACT,
  calculateCartTotals,
  type CartItem,
} from './catalog';
import {
  canShowProductDetailBack,
  getProductDetailImage,
  isGenericDetailImageFallback,
  mapVariantImagesByVariantId,
} from '../lib/productImages';

const item: CartItem = {
  id: 'viola-top',
  name: 'Viola Top',
  price: 179000,
  img: '/images/variants/viola-plaid-brown.png',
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

test('detail images use explicit mappings and a labeled generic front fallback', () => {
  const ivy = PRODUCTS.find((product) => product.id === 'ivy-pleats-pants');
  assert.ok(ivy);

  const ivyPath = (color: string) =>
    `/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-${color}.webp`;
  assert.deepEqual(ivy.variantImages, {
    Ivory: ivyPath('Ivory'),
    Beige: ivyPath('Beige'),
    Mahogany: ivyPath('Brown'),
    Black: ivyPath('Black'),
  });
  assert.equal(getProductDetailImage(ivy, 'Ivory'), ivyPath('Ivory'));
  assert.equal(getProductDetailImage(ivy, 'Beige'), ivyPath('Beige'));
  assert.equal(getProductDetailImage(ivy, 'Mahogany'), ivyPath('Brown'));
  assert.equal(getProductDetailImage(ivy, 'Black'), ivyPath('Black'));
  assert.equal(getProductDetailImage(ivy, 'Unknown'), ivy.img);
  assert.equal(isGenericDetailImageFallback(ivy, 'Unknown'), true);
  assert.equal(getProductDetailImage(ivy, 'Black', 'back'), '');
  assert.equal(isGenericDetailImageFallback(ivy, 'Black', 'back'), false);

  const leody = PRODUCTS.find((product) => product.id === 'leody-oneset');
  assert.ok(leody);
  assert.deepEqual(leody.variants, []);
  assert.equal(leody.variantImages, undefined);
  assert.equal(getProductDetailImage(leody, ''), '/images/variants/Leody%20Oneset/Leody%20Oneset.webp');

  const camelia = PRODUCTS.find((product) => product.id === 'camelia-blouse');
  assert.ok(camelia);
  assert.equal(camelia.img, '/images/variants/Camelia%20Blouse/Camelia%20Blouse-Porcelain.webp');
  assert.deepEqual(camelia.variants, ['Porcelain', 'Dusty Pink', 'Espresso']);

  const kenanga = PRODUCTS.find((product) => product.id === 'kenanga-tunik');
  assert.ok(kenanga);
  assert.deepEqual(kenanga.variants, ['Sage Green', 'Soft Pink', 'Rose Pink', 'Ivory']);
  assert.equal(kenanga.img, '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Sage.webp');
  assert.equal(
    getProductDetailImage(kenanga, 'Rose Pink'),
    '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Rose%20Pink.webp'
  );

  const viola = PRODUCTS.find((product) => product.id === 'viola-top');
  assert.ok(viola);
  assert.equal(viola.img, '/images/variants/Viola%20Top/Viola%20Top-Blue%20Stripe.webp');
  assert.equal(
    getProductDetailImage(viola, 'Blue Stripe'),
    '/images/variants/Viola%20Top/Viola%20Top-Blue%20Stripe.webp'
  );
});

test('Poppy uses the eight explicitly mapped collage photos', () => {
  const poppy = PRODUCTS.find((product) => product.id === 'poppy-smock-top');
  assert.ok(poppy);
  assert.ok(poppy.variantImages);

  assert.deepEqual(poppy.variants, [
    'Butter cream',
    'Polka white',
    'Gingham pinkbrown',
    'Oat',
    'Mahogany',
    'Soft yellow (floral)',
    'Floral blue',
    'Polka brown',
  ]);
  const poppyPath = (color: string) =>
    `/images/variants/Poppy%20Smock%20Top/Poppy%20Smock%20Top-${color}.webp`;
  assert.deepEqual(poppy.variantImages, {
    'Butter cream': poppyPath('Butter%20Cream'),
    'Polka white': poppyPath('Polka%20White'),
    'Gingham pinkbrown': poppyPath('Gingham%20Pinkbrown'),
    Oat: poppyPath('Oat'),
    Mahogany: poppyPath('Mahogany'),
    'Soft yellow (floral)': poppyPath('New%20Floral'),
    'Floral blue': poppyPath('Floral%20Blue'),
    'Polka brown': poppyPath('Polka%20Brown'),
  });
  assert.deepEqual(poppy.images, Object.values(poppy.variantImages));
  assert.equal(poppy.img, poppyPath('Butter%20Cream'));
  assert.deepEqual(poppy.swatchColors, {
    'Butter cream': '#FEEBA8',
    'Polka white': '#FDFDFD',
    'Gingham pinkbrown': '#AF8B80',
    Oat: '#E3DAC5',
    Mahogany: '#603A46',
    'Soft yellow (floral)': '#C5AA86',
    'Floral blue': '#90A6C7',
    'Polka brown': '#3F2B23',
  });
  assert.deepEqual(poppy.sizes, ['One Size']);
  assert.equal(poppy.variants.includes('New floral'), false);
  assert.equal(Object.keys(poppy.variantImages).includes('New floral'), false);
});

test('catalog mapper uses variant relations and never filename or index fallback', () => {
  const variants = [
    { id: 'variant-ivory', color_name: 'Ivory' },
    { id: 'variant-black', color_name: 'Black' },
  ];
  const images = [
    { variant_id: null, storage_key: '/images/ivyivory.png' },
    { variant_id: 'variant-black', storage_key: '/images/ivyblack.png' },
    { variant_id: 'variant-ivory', storage_key: '/images/ivyivory.png' },
    { variant_id: 'unknown-variant', storage_key: '/images/not-a-color.png' },
  ];

  assert.deepEqual(mapVariantImagesByVariantId(variants, images, ['Ivory', 'Black']), {
    Black: '/images/ivyblack.png',
    Ivory: '/images/ivyivory.png',
  });
  assert.deepEqual(mapVariantImagesByVariantId(variants, images, ['Ivory']), {
    Ivory: '/images/ivyivory.png',
  });
  assert.deepEqual(
    mapVariantImagesByVariantId(
      [{ id: 'default', color_name: 'Default' }],
      [{ variant_id: 'default', storage_key: '/images/generic.png' }],
      []
    ),
    {}
  );
});

test('variant image mapping prefers the explicit primary photo', () => {
  const mapped = mapVariantImagesByVariantId(
    [{ id: 'variant-ivory', color_name: 'Ivory' }],
    [
      { variant_id: 'variant-ivory', storage_key: '/images/ivy-alt.png', is_primary: false },
      { variant_id: 'variant-ivory', storage_key: '/images/ivy-primary.png', is_primary: true },
    ],
    ['Ivory'],
  );

  assert.deepEqual(mapped, { Ivory: '/images/ivy-primary.png' });
});

test('color-specific detail photos do not reuse generic back photos', () => {
  const aster = PRODUCTS.find((product) => product.id === 'aster-blouse');
  assert.ok(aster);

  assert.equal(aster.imgBack, '');
  assert.equal(canShowProductDetailBack(aster, ''), false);
  assert.equal(getProductDetailImage(aster, '', 'back'), '');
  assert.equal(canShowProductDetailBack(aster, 'Mahogany'), false);
  assert.equal(getProductDetailImage(aster, 'Mahogany', 'back'), '');

  const petal = PRODUCTS.find((product) => product.id === 'petal-blouse');
  assert.ok(petal);
  assert.equal(petal.imgBack, '');
  assert.equal(getProductDetailImage(petal, 'Oat', 'back'), '');
});

test('every mapped color has a distinct existing local photo', () => {
  for (const product of PRODUCTS) {
    const mappings = product.variantImages ?? {};
    const images = Object.values(mappings);
    assert.equal(
      new Set(images).size,
      images.length,
      `${product.id} must not reuse one photo for multiple colors`
    );

    for (const [color, imagePath] of Object.entries(mappings)) {
      assert.ok(product.variants.includes(color), `${product.id} maps an unknown color: ${color}`);
      assert.ok(imagePath.startsWith('/images/'), `${product.id} has a non-local photo: ${imagePath}`);
      const filePath = path.join(
        process.cwd(),
        'public',
        decodeURIComponent(imagePath).replace(/^\/+/, '')
      );
      assert.ok(fs.existsSync(filePath), `${product.id} is missing ${imagePath}`);
    }
  }
});

test('all local catalog and editorial image references exist', () => {
  const imagePaths = new Set<string>();
  for (const product of PRODUCTS) {
    for (const imagePath of [
      product.img,
      product.imgBack,
      ...product.images,
      ...Object.values(product.variantImages ?? {}),
      ...Object.values(product.variantBackImages ?? {}),
    ]) {
      if (imagePath) imagePaths.add(imagePath);
    }
  }
  for (const imagePath of [
    BRAND_ASSETS.logo,
    BRAND_ASSETS.wordmark,
    BRAND_ASSETS.heroBase,
    BRAND_ASSETS.campaign,
    ...BRAND_ASSETS.heroCollage.map((image) => image.src),
    ...LOOKBOOK_ITEMS.map((image) => image.src),
  ]) {
    imagePaths.add(imagePath);
  }

  for (const imagePath of imagePaths) {
    const filePath = path.join(
      process.cwd(),
      'public',
      decodeURIComponent(imagePath).replace(/^\/+/, '')
    );
    assert.ok(fs.existsSync(filePath), `Missing local image: ${imagePath}`);
  }
});

test('every product description follows the structured seller format', () => {
  for (const product of PRODUCTS) {
    const description = product.description;
    assert.ok(description.startsWith(`${product.name}`), `${product.id} must open with the product name`);
    assert.match(description, /\n\n/, `${product.id} must keep paragraph line breaks`);
    assert.match(description, /\n- /, `${product.id} must list measurements as bullets`);
    assert.match(description, /(Ukuran|Size|Atasan|Celana)/, `${product.id} must include a size section`);
    assert.ok(description.includes('Wajib video unboxing'), `${product.id} must include the unboxing note`);
    assert.ok(description.length <= 1000, `${product.id} exceeds the 1000-character admin limit`);
  }
});
