import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  recommendSize,
  validateBodyMeasurements,
  type FitPreference,
  type FitProduct,
} from './recommendation';

const top: FitProduct = {
  productId: 'sample-top',
  category: 'tops',
  enabled: true,
  sizes: [
    {
      sizeLabel: 'S/M',
      measurements: [{
        type: 'bust', min: 100, max: 100, unit: 'cm', verified: true,
        source: 'fixture', basis: 'garment', verificationSource: 'Sample check',
      }],
    },
    {
      sizeLabel: 'L/XL',
      measurements: [{
        type: 'bust', min: 110, max: 110, unit: 'cm', verified: true,
        source: 'fixture', basis: 'garment', verificationSource: 'Sample check',
      }],
    },
  ],
};

const body = { bust: 92, waist: 74, hips: 98, height: 165, weight: 58 };

describe('recommendSize', () => {
  it('matches a size when required garment measurements are available', () => {
    assert.equal(recommendSize(top, body, 'regular').kind, 'best-match');
  });

  it('returns an alternative when the next size is similarly suitable', () => {
    const result = recommendSize(top, { ...body, bust: 94 }, 'regular');
    assert.equal(result.kind, 'best-match');
    assert.equal(result.kind === 'best-match' ? result.alternative?.sizeLabel : undefined, 'S/M');
  });

  it('changes the preferred size according to fitted preference', () => {
    const result = recommendSize(top, { ...body, bust: 94 }, 'fitted');
    assert.equal(result.kind, 'best-match');
    assert.equal(result.kind === 'best-match' ? result.recommended.sizeLabel : undefined, 'S/M');
  });

  it('uses a distinct ease target for regular preference', () => {
    const result = recommendSize(top, { ...body, bust: 92 }, 'regular');
    assert.equal(result.kind, 'best-match');
    assert.equal(result.kind === 'best-match' ? result.recommended.sizeLabel : undefined, 'S/M');
  });

  it('uses a distinct ease target for loose preference', () => {
    const result = recommendSize(top, { ...body, bust: 92 }, 'loose');
    assert.equal(result.kind, 'best-match');
    assert.equal(result.kind === 'best-match' ? result.recommended.sizeLabel : undefined, 'L/XL');
  });

  it('does not force a size when the body is outside all feasible garment ranges', () => {
    assert.equal(recommendSize(top, { ...body, bust: 130 }, 'regular').kind, 'insufficient-data');
  });

  it('supports one-size products when their required dimensions can be assessed', () => {
    const oneSize: FitProduct = {
      ...top,
      sizes: [top.sizes[0]],
    };
    const result = recommendSize(oneSize, body, 'regular');
    assert.equal(result.kind, 'best-match');
    assert.equal(result.kind === 'best-match' ? result.recommended.sizeLabel : undefined, 'S/M');
  });

  it('does not return a recommendation when required measurement data is missing', () => {
    const incomplete: FitProduct = {
      ...top,
      sizes: [{ sizeLabel: 'One Size', measurements: [] }],
    };
    assert.equal(recommendSize(incomplete, body, 'regular').kind, 'insufficient-data');
  });

  it('requires both top and bottom measurements for a oneset', () => {
    const oneset: FitProduct = {
      ...top,
      category: 'oneset',
      sizes: [{
        sizeLabel: 'M',
        measurements: [{
          type: 'bust', min: 108, max: 108, unit: 'cm', verified: true,
          source: 'fixture', basis: 'garment', verificationSource: 'Sample check',
        }],
      }],
    };
    assert.equal(recommendSize(oneset, body, 'regular').kind, 'insufficient-data');
  });

  it('rejects invalid body inputs before calculating', () => {
    assert.equal(validateBodyMeasurements({ ...body, bust: -1 }).valid, false);
  });

  it('evaluates an explicit garment measurement range without inventing a midpoint', () => {
    const ranged: FitProduct = {
      ...top,
      sizes: [{
        sizeLabel: 'One Size',
        measurements: [{
          type: 'bust', min: 100, max: 110, unit: 'cm', verified: true,
          source: 'fixture', basis: 'garment', verificationSource: 'Sample check',
        }],
      }],
    };
    assert.equal(recommendSize(ranged, body, 'regular').kind, 'best-match');
  });

  it('returns insufficient data if required body measurements are absent', () => {
    assert.equal(recommendSize(top, { bust: null }, 'regular').kind, 'insufficient-data');
  });

  it('rejects duplicate size labels rather than choosing an ambiguous result', () => {
    const duplicateSizes: FitProduct = {
      ...top,
      sizes: [top.sizes[0], { ...top.sizes[1], sizeLabel: 's/m' }],
    };
    assert.equal(recommendSize(duplicateSizes, body, 'regular').kind, 'insufficient-data');
  });

  it('rejects duplicate measurement dimensions for a size', () => {
    const duplicateMeasurements: FitProduct = {
      ...top,
      sizes: [{
        ...top.sizes[0],
        measurements: [...top.sizes[0].measurements, top.sizes[0].measurements[0]],
      }],
    };
    assert.equal(recommendSize(duplicateMeasurements, body, 'regular').kind, 'insufficient-data');
  });

  it('rejects malformed measurement ranges before scoring', () => {
    const invalidRange: FitProduct = {
      ...top,
      sizes: [{
        sizeLabel: 'One Size',
        measurements: [{
          type: 'bust', min: 110, max: 100, unit: 'cm', verified: false,
          source: 'fixture', basis: 'garment',
        }],
      }],
    };
    assert.equal(recommendSize(invalidRange, body, 'regular').kind, 'insufficient-data');
  });

  it('uses fit rows assigned to the selected variant and size', () => {
    const variantSizes: FitProduct = {
      ...top,
      sizes: [
        { ...top.sizes[0], variantId: 'denim-s', variantLabel: 'Denim' },
        {
          sizeLabel: 'S/M',
          variantId: 'ivory-s',
          variantLabel: 'Ivory',
          measurements: [{
            type: 'bust', min: 120, max: 120, unit: 'cm', verified: false,
            source: 'fixture', basis: 'garment',
          }],
        },
      ],
    };
    const result = recommendSize(variantSizes, body, 'regular', 'Ivory');
    assert.equal(result.kind, 'best-match');
    assert.equal(result.kind === 'best-match' ? result.recommended.ease : undefined, 28);
  });

  it('does not silently fall back to another color when no shared size data exists', () => {
    const variantSizes: FitProduct = {
      ...top,
      sizes: [{ ...top.sizes[0], variantId: 'denim-s', variantLabel: 'Denim' }],
    };
    assert.equal(recommendSize(variantSizes, body, 'regular', 'Ivory').kind, 'insufficient-data');
  });

  it('does not treat a wearer-fit range as an actual garment measurement', () => {
    const pants: FitProduct = {
      productId: 'sample-pants',
      category: 'pants',
      enabled: true,
      sizes: [{
        sizeLabel: 'M',
        measurements: [
          {
            type: 'waist', min: 66, max: 72, unit: 'cm', verified: false,
            source: 'catalogue', basis: 'body-fit-range',
          },
          {
            type: 'hips', min: 100, max: 100, unit: 'cm', verified: false,
            source: 'catalogue', basis: 'garment',
          },
        ],
      }],
    };
    assert.equal(
      recommendSize(pants, { waist: 70, hips: 96 }, 'regular').kind,
      'insufficient-data',
    );
  });

  it('rejects unknown product categories and measurement types', () => {
    const unknownCategory = { ...top, category: 'dresses' } as unknown as FitProduct;
    const unknownType = {
      ...top,
      sizes: [{
        sizeLabel: 'S',
        measurements: [{
          type: 'inseam-ish', min: 100, max: 100, unit: 'cm',
          source: 'fixture', verified: false, basis: 'garment',
        }],
      }],
    } as unknown as FitProduct;
    assert.equal(recommendSize(unknownCategory, body, 'regular').kind, 'insufficient-data');
    assert.equal(recommendSize(unknownType, body, 'regular').kind, 'insufficient-data');
  });

  it('rejects unknown runtime fit preferences', () => {
    assert.equal(
      recommendSize(top, body, 'comfort' as FitPreference).kind,
      'insufficient-data',
    );
  });

  it('rejects an empty size label', () => {
    const blankSize = { ...top, sizes: [{ ...top.sizes[0], sizeLabel: ' ' }] };
    assert.equal(recommendSize(blankSize, body, 'regular').kind, 'insufficient-data');
  });
});
