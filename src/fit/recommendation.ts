export type FitCategory = 'tops' | 'tunic' | 'pants' | 'oneset';
export type FitPreference = 'fitted' | 'regular' | 'loose';
export type MeasurementType =
  | 'bust'
  | 'waist'
  | 'hips'
  | 'length'
  | 'sleeve'
  | 'shoulder'
  | 'armhole'
  | 'inseam';

export interface FitMeasurement {
  type: MeasurementType;
  min: number;
  max: number;
  unit: 'cm';
  notes?: string;
  source: string;
  verified: boolean;
  verificationSource?: string;
  basis: 'garment' | 'body-fit-range';
}

export interface FitSize {
  sizeLabel: string;
  variantId?: string;
  variantLabel?: string;
  measurements: FitMeasurement[];
}

export interface FitProduct {
  productId: string;
  category: FitCategory;
  enabled: boolean;
  sizes: FitSize[];
}

export interface BodyMeasurements {
  bust?: number | null;
  waist?: number | null;
  hips?: number | null;
  height?: number | null;
  weight?: number | null;
}

export type BodyMeasurementType = keyof BodyMeasurements;

interface SizeMatch {
  sizeLabel: string;
  score: number;
  ease: number;
  details: string[];
  verified: boolean;
}

export type FitRecommendation =
  | {
      kind: 'best-match';
      recommended: SizeMatch;
      alternative?: SizeMatch;
      preference: FitPreference;
      note: string;
    }
  | { kind: 'insufficient-data'; reasons: string[] };

const PREFERENCE_EASE: Record<FitCategory, Record<FitPreference, number>> = {
  tops: { fitted: 6, regular: 12, loose: 19 },
  tunic: { fitted: 8, regular: 15, loose: 23 },
  pants: { fitted: 4, regular: 8, loose: 13 },
  oneset: { fitted: 8, regular: 15, loose: 23 },
};

const DIMENSION_WEIGHTS: Record<FitCategory, Partial<Record<BodyMeasurementType, number>>> = {
  tops: { bust: 1 },
  tunic: { bust: 0.65, hips: 0.35 },
  pants: { waist: 0.55, hips: 0.45 },
  oneset: { bust: 0.5, waist: 0.25, hips: 0.25 },
};

const REQUIRED_TYPES: Record<FitCategory, BodyMeasurementType[]> = {
  tops: ['bust'],
  tunic: ['bust', 'hips'],
  pants: ['waist', 'hips'],
  oneset: ['bust', 'waist', 'hips'],
};

const VALID_BODY_BOUNDS: Record<keyof BodyMeasurements, [number, number]> = {
  bust: [45, 180],
  waist: [40, 160],
  hips: [45, 190],
  height: [100, 230],
  weight: [25, 250],
};

const SUPPORTED_CATEGORIES = new Set<FitCategory>(['tops', 'tunic', 'pants', 'oneset']);
const SUPPORTED_PREFERENCES = new Set<FitPreference>(['fitted', 'regular', 'loose']);
const SUPPORTED_MEASUREMENTS = new Set<MeasurementType>([
  'bust', 'waist', 'hips', 'length', 'sleeve', 'shoulder', 'armhole', 'inseam',
]);

export function validateBodyMeasurements(
  measurements: BodyMeasurements,
): { valid: boolean; errors: Partial<Record<keyof BodyMeasurements, string>> } {
  const errors: Partial<Record<keyof BodyMeasurements, string>> = {};
  for (const [key, value] of Object.entries(measurements) as [keyof BodyMeasurements, number | null | undefined][]) {
    if (value == null) continue;
    const [min, max] = VALID_BODY_BOUNDS[key];
    if (!Number.isFinite(value) || value < min || value > max) {
      errors[key] = `Masukkan ukuran ${min}–${max} ${key === 'weight' ? 'kg' : 'cm'}.`;
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function getRequiredBodyMeasurements(category: FitCategory): BodyMeasurementType[] {
  return REQUIRED_TYPES[category];
}

export function getFitDataStatus(product: FitProduct): 'Complete' | 'Incomplete' | 'Needs Verification' {
  const required = getRequiredBodyMeasurements(product.category);
  const hasCompleteSizes =
    product.sizes.length > 0 &&
    product.sizes.every((size) =>
      required.every((type) =>
        size.measurements.some(
          (measurement) =>
            measurement.type === type &&
            measurement.basis === 'garment' &&
            measurement.min > 0 &&
            measurement.max >= measurement.min,
        ),
      ),
    );
  if (!hasCompleteSizes) return 'Incomplete';
  return product.sizes.every((size) =>
    required.every((type) =>
      (() => {
        const measurement = size.measurements.find((item) => item.type === type);
        return Boolean(measurement?.verified && measurement.verificationSource?.trim());
      })(),
    ),
  )
    ? 'Complete'
    : 'Needs Verification';
}

function sizeScore(
  product: FitProduct,
  size: FitSize,
  body: BodyMeasurements,
  preference: FitPreference,
): SizeMatch | undefined {
  const types = getRequiredBodyMeasurements(product.category);
  if (product.category === 'oneset') {
    const hasSeparateTopAndBottom = size.measurements.some((item) => item.type === 'bust') &&
      size.measurements.some((item) => item.type === 'waist' || item.type === 'hips');
    if (!hasSeparateTopAndBottom) return undefined;
  }
  const targetEase = PREFERENCE_EASE[product.category][preference];
  const weights = DIMENSION_WEIGHTS[product.category];
  const details: string[] = [];
  let score = 0;
  let easeTotal = 0;
  let verified = true;

  for (const type of types) {
    const bodyValue = body[type];
    const garment = size.measurements.find(
      (item) => item.type === type && item.basis === 'garment' && item.unit === 'cm',
    );
    if (bodyValue == null || !garment) return undefined;

    const easeMin = garment.min - bodyValue;
    const easeMax = garment.max - bodyValue;
    if (easeMax < 2 || easeMin > 32) return undefined;
    const ease = Math.max(easeMin, Math.min(targetEase, easeMax));
    const weight = weights[type] ?? 0;
    score += Math.abs(targetEase - ease) * weight;
    easeTotal += ease * weight;
    verified = verified && garment.verified && Boolean(garment.verificationSource?.trim());
    details.push(
      `${type === 'bust' ? 'Lingkar dada' : type === 'waist' ? 'Pinggang' : 'Pinggul'} (bobot ${Math.round(weight * 100)}%): pakaian ${garment.min === garment.max ? `${garment.min}` : `${garment.min}–${garment.max}`} cm; perkiraan ruang ${Math.round(easeMin)}–${Math.round(easeMax)} cm`,
    );
  }
  return { sizeLabel: size.sizeLabel, score, ease: easeTotal, details, verified };
}

export function recommendSize(
  product: FitProduct,
  body: BodyMeasurements,
  preference: FitPreference,
  variantLabel?: string,
): FitRecommendation {
  const validation = validateBodyMeasurements(body);
  if (!validation.valid) {
    return { kind: 'insufficient-data', reasons: Object.values(validation.errors).filter(Boolean) };
  }
  if (!SUPPORTED_CATEGORIES.has(product.category) || !Array.isArray(product.sizes)) {
    return { kind: 'insufficient-data', reasons: ['Kategori atau struktur data produk tidak valid.'] };
  }
  if (!SUPPORTED_PREFERENCES.has(preference)) {
    return { kind: 'insufficient-data', reasons: ['Preferensi fit tidak valid.'] };
  }
  if (product.enabled !== true || product.sizes.length === 0) {
    return { kind: 'insufficient-data', reasons: ['Data ukuran produk belum tersedia untuk rekomendasi.'] };
  }

  const missingBody = getRequiredBodyMeasurements(product.category).filter((type) => body[type] == null);
  if (missingBody.length) {
    return {
      kind: 'insufficient-data',
      reasons: [`Masukkan ukuran ${missingBody.join(', ')} agar produk ini dapat dinilai.`],
    };
  }

  if (product.sizes.some((size) => !size || typeof size.sizeLabel !== 'string' || !size.sizeLabel.trim())) {
    return { kind: 'insufficient-data', reasons: ['Label ukuran produk belum lengkap.'] };
  }
  const labels = product.sizes.map(
    (size) => `${size.variantLabel?.trim().toLowerCase() ?? '*'}:${size.sizeLabel.trim().toLowerCase()}`,
  );
  if (
    new Set(labels).size !== labels.length ||
    product.sizes.some((size) => {
      if (!size || !Array.isArray(size.measurements)) return true;
      if (size.measurements.some((measurement) => !measurement || typeof measurement !== 'object')) {
        return true;
      }
      const types = size.measurements.map((measurement) => measurement.type);
      return (
        new Set(types).size !== types.length ||
        Boolean(size.variantId) !== Boolean(size.variantLabel) ||
        size.measurements.some((measurement) =>
          !measurement ||
          !SUPPORTED_MEASUREMENTS.has(measurement.type) ||
          !Number.isFinite(measurement.min) ||
          !Number.isFinite(measurement.max) ||
          measurement.min <= 0 ||
          measurement.max < measurement.min ||
          measurement.unit !== 'cm' ||
          !['garment', 'body-fit-range'].includes(measurement.basis) ||
          typeof measurement.source !== 'string' ||
          !measurement.source.trim())
      );
    })
  ) {
    return { kind: 'insufficient-data', reasons: ['Data ukuran produk perlu diperiksa sebelum rekomendasi.'] };
  }

  const hasVariantAssignments = product.sizes.some((size) => size.variantId || size.variantLabel);
  const applicableSizes = hasVariantAssignments && variantLabel
    ? product.sizes.filter((size) => !size.variantLabel || size.variantLabel === variantLabel)
    : hasVariantAssignments
      ? product.sizes.filter((size) => !size.variantLabel)
      : product.sizes;
  const candidates = applicableSizes
    .map((size) => sizeScore(product, size, body, preference))
    .filter((match): match is SizeMatch => match !== undefined)
    .sort((a, b) => a.score - b.score);

  if (candidates.length === 0) {
    return {
      kind: 'insufficient-data',
      reasons: ['Data ukuran produk belum cukup atau ukuran tubuh berada di luar rentang yang dapat dinilai.'],
    };
  }
  const [recommended, second] = candidates;
  return {
    kind: 'best-match',
    recommended,
    alternative: second && second.sizeLabel !== recommended.sizeLabel && second.score - recommended.score <= 3
      ? second
      : undefined,
    preference,
    note: recommended.verified
      ? 'Estimasi berbasis ukuran pakaian dan preferensi Anda; bukan jaminan pakaian akan terasa sempurna.'
      : 'Estimasi sementara dari data katalog yang belum diverifikasi. Model, bahan, dan konstruksi dapat mengubah rasa pakai.',
  };
}
