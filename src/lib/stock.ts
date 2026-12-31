import { PRODUCTS } from '../data/catalog';

const STOCK_KEY = 'locapola_stock_v1';
const STOCK_SEEDED_KEY = 'locapola_stock_seeded_v2';

const STOCK_VALUES = [12, 4, 18, 2, 9, 25, 3, 14];

export function seedDemoStock(): void {
  try {
    if (window.localStorage.getItem(STOCK_SEEDED_KEY)) return;
    const map: Record<string, number> = {};
    PRODUCTS.forEach((product, index) => {
      const colors = product.variants.length > 0 ? product.variants.slice(0, 2) : ['Default'];
      colors.forEach((color, cIdx) => {
        product.sizes.forEach((size, sIdx) => {
          const stock = product.id === 'aster-blouse' ? 1 : STOCK_VALUES[(index * 2 + cIdx + sIdx) % STOCK_VALUES.length];
          map[`${product.id}|${color}|${size}`] = stock;
        });
      });
    });
    const existing = window.localStorage.getItem(STOCK_KEY);
    const merged = existing ? { ...JSON.parse(existing), ...map } : map;
    window.localStorage.setItem(STOCK_KEY, JSON.stringify(merged));
    window.localStorage.setItem(STOCK_SEEDED_KEY, '1');
  } catch {
    // Ignore storage errors.
  }
}

export function setStockOverride(productId: string, color: string, size: string, stock: number): void {
  try {
    const raw = window.localStorage.getItem(STOCK_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    map[`${productId}|${color}|${size}`] = stock;
    window.localStorage.setItem(STOCK_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors.
  }
}

export function getStockOverride(productId: string, color: string, size: string): number | undefined {
  try {
    const raw = window.localStorage.getItem(STOCK_KEY);
    if (!raw) return undefined;
    const map = JSON.parse(raw) as Record<string, number>;
    return map[`${productId}|${color}|${size}`];
  } catch {
    return undefined;
  }
}