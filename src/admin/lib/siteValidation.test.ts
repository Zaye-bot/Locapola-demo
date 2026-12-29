import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendContentParagraph,
  productPublishIssues,
  slugifyProductName,
  validateProductCreateInput,
  type SiteProductCreateInput,
} from './siteValidation';

const validInput = (): SiteProductCreateInput => ({
  name: '  Blus Aster  ',
  categoryId: 'category-tops',
  price: 150000,
  description: 'Blus katun lembut.',
  detail: 'Lingkar dada 100 cm.',
  variants: [{ colorName: 'Mahogany', sizeName: 'M' }],
});

test('creates a normalized draft input without inventing optional colors or measurements', () => {
  const input = validInput();
  input.description = '';
  input.detail = '';
  input.variants = [{ colorName: '', sizeName: 'One Size' }];
  const result = validateProductCreateInput(input);
  assert.equal(result.slug, 'blus-aster');
  assert.equal(result.name, 'Blus Aster');
  assert.deepEqual(result.measurementSpec, {});
  assert.deepEqual(result.variants, [{ colorName: '', sizeName: 'One Size' }]);
});

test('requires at least one size and rejects duplicate color/size pairs', () => {
  const input = validInput();
  input.variants = [{ colorName: 'Mahogany', sizeName: ' ' }];
  assert.throws(() => validateProductCreateInput(input), /Ukuran varian 1 wajib/);

  input.variants = [
    { colorName: 'Mahogany', sizeName: 'M' },
    { colorName: ' mahogany ', sizeName: ' m ' },
  ];
  assert.throws(() => validateProductCreateInput(input), /sudah ada/);
});

test('slug is safe and cannot be empty', () => {
  assert.equal(slugifyProductName('  Blus Áster & Co.  '), 'blus-aster-co');
  assert.throws(() => slugifyProductName('***'), /harus mengandung/);
});

test('publish readiness requires an explicit photo for every real color', () => {
  const variants = [
    { id: 'v1', colorName: 'Mahogany', sizeName: 'M' },
    { id: 'v2', colorName: 'Mahogany', sizeName: 'L' },
    { id: 'v3', colorName: 'Dusty Pink', sizeName: 'M' },
  ];
  assert.deepEqual(
    productPublishIssues({ variants, images: [{ variant_id: null }] }),
    ['Tambahkan foto untuk warna Mahogany.', 'Tambahkan foto untuk warna Dusty Pink.']
  );
  assert.deepEqual(
    productPublishIssues({
      variants,
      images: [{ variant_id: 'v1' }, { variant_id: 'v3' }],
    }),
    []
  );
});

test('a product without colors can use a generic photo', () => {
  assert.deepEqual(
    productPublishIssues({
      variants: [{ id: 'v1', colorName: '', sizeName: 'One Size' }],
      images: [{ variant_id: null }],
    }),
    []
  );
  assert.deepEqual(
    productPublishIssues({
      variants: [{ id: 'v2', colorName: 'Default', sizeName: 'S/M' }],
      images: [{ variant_id: null }],
    }),
    []
  );
});

test('adds a paragraph to an existing information block within its limit', () => {
  assert.equal(appendContentParagraph('Paragraf lama.', 'Paragraf baru.'), 'Paragraf lama.\n\nParagraf baru.');
  assert.equal(appendContentParagraph('', 'Paragraf pertama.'), 'Paragraf pertama.');
  assert.throws(() => appendContentParagraph('Teks', ' '), /wajib diisi/);
  assert.throws(() => appendContentParagraph('x'.repeat(3999), 'baru'), /batas 4000/);
});
