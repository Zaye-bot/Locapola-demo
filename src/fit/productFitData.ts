import type { Product } from '../data/catalog';
import type { FitCategory, FitMeasurement, FitProduct, FitSize } from './recommendation';

const SOURCE = 'Katalog LOCAPOLA 2027 · data lokal sementara';

function garment(type: FitMeasurement['type'], value: number, notes?: string): FitMeasurement {
  return {
    type,
    min: value,
    max: value,
    unit: 'cm',
    notes,
    source: SOURCE,
    verified: false,
    basis: 'garment',
  };
}

function size(sizeLabel: string, bust?: number, length?: number): FitSize {
  return {
    sizeLabel,
    measurements: [
      ...(bust ? [garment('bust', bust)] : []),
      ...(length ? [garment('length', length)] : []),
    ],
  };
}

const initialProducts: FitProduct[] = [
  {
    productId: 'viola-top',
    category: 'tops',
    enabled: true,
    sizes: [size('S/M', 100, 60), size('L/XL', 110, 60)],
  },
  {
    productId: 'aster-blouse',
    category: 'tops',
    enabled: true,
    sizes: [size('S-M', 102, 58), size('L-XL', 110, 60)],
  },
  {
    productId: 'polka-jacket',
    category: 'tops',
    enabled: true,
    sizes: [size('One Size', 100, 50)],
  },
  {
    productId: 'petal-blouse',
    category: 'tops',
    enabled: true,
    sizes: [size('One Size', 100, 60)],
  },
  {
    productId: 'ivy-pleats-pants',
    category: 'pants',
    enabled: false,
    sizes: [
      {
        sizeLabel: 'S/M',
        measurements: [
          {
            type: 'waist', min: 66, max: 72, unit: 'cm', source: SOURCE,
            verified: false, basis: 'body-fit-range',
            notes: 'Katalog tidak menjelaskan apakah rentang ini ukuran pakaian atau rentang tubuh pemakai.',
          },
          garment('hips', 94),
          garment('length', 100),
        ],
      },
      {
        sizeLabel: 'L/XL',
        measurements: [
          {
            type: 'waist', min: 70, max: 85, unit: 'cm', source: SOURCE,
            verified: false, basis: 'body-fit-range',
            notes: 'Katalog tidak menjelaskan apakah rentang ini ukuran pakaian atau rentang tubuh pemakai.',
          },
          garment('hips', 100),
          garment('length', 100),
        ],
      },
    ],
  },
];

let productData = initialProducts;

const FIT_CATEGORIES = new Set<FitCategory>(['tops', 'tunic', 'pants', 'oneset']);
const FIT_MEASUREMENT_TYPES = new Set<FitMeasurement['type']>([
  'bust', 'waist', 'hips', 'length', 'sleeve', 'shoulder', 'armhole', 'inseam',
]);

/** Resolve the fit model independently from the storefront's display filter. */
export function fitCategoryForProductCategory(category: unknown): FitCategory | null {
  const normalized = String(category ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (normalized === 'tops' || normalized === 'top' || normalized === 'outerwear' || normalized === 'outer') {
    return 'tops';
  }
  if (normalized === 'bottoms' || normalized === 'bottom' || normalized === 'pants') return 'pants';
  if (normalized === 'tunics' || normalized === 'tunic') return 'tunic';
  if (normalized === 'oneset' || normalized === 'onesets') return 'oneset';
  return null;
}

function isFitMeasurement(value: unknown): value is FitMeasurement {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const measurement = value as Record<string, unknown>;
  const verified = measurement.verified;
  return FIT_MEASUREMENT_TYPES.has(measurement.type as FitMeasurement['type'])
    && typeof measurement.min === 'number' && Number.isFinite(measurement.min) && measurement.min > 0
    && typeof measurement.max === 'number' && Number.isFinite(measurement.max) && measurement.max >= measurement.min
    && measurement.unit === 'cm'
    && typeof measurement.source === 'string' && measurement.source.trim().length > 0
    && (measurement.basis === 'garment' || measurement.basis === 'body-fit-range')
    && (verified === undefined || typeof verified === 'boolean')
    && (verified !== true || (typeof measurement.verificationSource === 'string'
      && measurement.verificationSource.trim().length > 0));
}

function isFitSize(value: unknown): value is FitSize {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const size = value as Record<string, unknown>;
  if (typeof size.sizeLabel !== 'string' || !size.sizeLabel.trim()) return false;
  if (!Array.isArray(size.measurements) || !size.measurements.every(isFitMeasurement)) return false;
  const hasVariantId = typeof size.variantId === 'string' && size.variantId.trim().length > 0;
  const hasVariantLabel = typeof size.variantLabel === 'string' && size.variantLabel.trim().length > 0;
  if (hasVariantId !== hasVariantLabel) return false;
  if ((size.variantId !== undefined && !hasVariantId) || (size.variantLabel !== undefined && !hasVariantLabel)) {
    return false;
  }
  const measurementTypes = size.measurements.map((measurement) => measurement.type);
  return new Set(measurementTypes).size === measurementTypes.length;
}

/**
 * Map a Fit row returned by Supabase. Public reads require an enabled row;
 * admin reads can pass false to edit disabled drafts. `null` is intentional:
 * a live product without a valid row must not fall back to the demo dataset.
 */
export function mapLiveFitProduct(
  productId: string,
  productCategory: unknown,
  value: unknown,
  requireEnabled = true,
): FitProduct | null {
  const row = Array.isArray(value) ? value[0] : value;
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const data = row as Record<string, unknown>;
  const category = String(data.category ?? '') as FitCategory;
  const expectedCategory = fitCategoryForProductCategory(productCategory);
  if (typeof data.enabled !== 'boolean' || (requireEnabled && !data.enabled)
    || !expectedCategory || !FIT_CATEGORIES.has(category) || category !== expectedCategory) return null;
  if (!Array.isArray(data.sizes) || !data.sizes.every(isFitSize)) return null;
  return {
    productId,
    category,
    enabled: data.enabled,
    sizes: data.sizes,
  };
}

export function getFitProduct(productId: string): FitProduct | undefined {
  return productData.find((product) => product.productId === productId);
}

export function listFitProducts(): FitProduct[] {
  return productData;
}

export function saveFitProduct(product: FitProduct): void {
  productData = [
    ...productData.filter((existing) => existing.productId !== product.productId),
    product,
  ];
}

export function buildFitProduct(product: Product): FitProduct | undefined {
  // Live catalog rows explicitly carry `fitProduct: null` when no public Fit
  // row exists. Local/demo products do not have that marker and keep the
  // original in-memory fallback.
  if (Object.prototype.hasOwnProperty.call(product, 'fitProduct')) {
    return product.fitProduct ?? undefined;
  }
  return getFitProduct(product.id);
}

export function makeFitMeasurement(
  type: FitMeasurement['type'],
  min: number,
  max: number,
  notes: string,
  verified: boolean,
  verificationSource = '',
  source = 'Diperbarui admin',
): FitMeasurement {
  return {
    type,
    min,
    max,
    unit: 'cm',
    notes: notes.trim() || undefined,
    source: source.trim() || 'Diperbarui admin',
    verified,
    verificationSource: verificationSource.trim() || undefined,
    basis: 'garment',
  };
}
