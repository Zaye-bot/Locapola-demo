import type { Product } from '../data/catalog';
import type { FitMeasurement, FitProduct, FitSize } from './recommendation';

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
  return getFitProduct(product.id);
}

export function makeFitMeasurement(
  type: FitMeasurement['type'],
  min: number,
  max: number,
  notes: string,
  verified: boolean,
  verificationSource = '',
): FitMeasurement {
  return {
    type,
    min,
    max,
    unit: 'cm',
    notes: notes.trim() || undefined,
    source: 'Diperbarui admin · DEMO',
    verified,
    verificationSource: verificationSource.trim() || undefined,
    basis: 'garment',
  };
}
