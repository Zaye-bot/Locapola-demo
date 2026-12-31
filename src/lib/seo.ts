import { BRAND_ASSETS, type Product } from '../data/catalog';
import {
  categoryPath,
  productPath,
  type CatalogCategory,
  type PublicRoute,
} from './routes';

export type RobotsDirective = 'index,follow' | 'noindex,nofollow';

export interface SeoDescriptor {
  title: string;
  description: string;
  robots: RobotsDirective;
  canonicalPath?: string;
  image?: string;
  type?: 'website' | 'product';
  jsonLd: Record<string, unknown>[];
}

export interface RouteSeoInput {
  route: PublicRoute;
  products: ReadonlyArray<Product>;
  catalogStatus: 'loading' | 'ready' | 'error';
  origin: string | null;
}

export const DEFAULT_TITLE = "LOCAPOLA — Contemporary Women's Fashion";
export const DEFAULT_DESCRIPTION =
  "Contemporary women's blouses, tops, and outerwear designed for everyday dressing.";
export const DEFAULT_KEYWORDS =
  'LOCAPOLA, busana wanita, blouse wanita, tops, outerwear, fashion Indonesia, pakaian harian';
export const DEFAULT_AUTHOR = 'LOCAPOLA';
export const DEFAULT_PUBLISHER = 'LOCAPOLA';

const PRIVATE_TITLES: Record<string, string> = {
  login: 'Masuk — LOCAPOLA',
  admin: 'Admin LOCAPOLA',
  cart: 'Tas Belanja — LOCAPOLA',
  checkout: 'Checkout — LOCAPOLA',
  account: 'Akun — LOCAPOLA',
};

export function normalizeSiteOrigin(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (url.pathname !== '/' && url.pathname !== '') return null;
    if (url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/** VITE_SITE_URL is the preferred production origin; runtime origin is a safe fallback. */
export function getRuntimeOrigin(): string | null {
  const env = import.meta.env as Record<string, string | undefined> | undefined;
  const configured = normalizeSiteOrigin(env?.VITE_SITE_URL || env?.APP_URL);
  if (configured) return configured;
  if (typeof window !== 'undefined') return normalizeSiteOrigin(window.location.origin);
  return null;
}

export function absoluteUrl(origin: string | null, path: string): string | null {
  const normalizedOrigin = normalizeSiteOrigin(origin);
  if (!normalizedOrigin) return null;
  try {
    const url = new URL(path, `${normalizedOrigin}/`);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function cleanDescription(value: string, maxLength = 160): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

function productDescription(product: Product): string {
  return cleanDescription(product.description || product.deets || `Lihat detail ${product.name} LOCAPOLA.`);
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(
  items: ReadonlyArray<BreadcrumbItem>,
  origin: string | null,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => {
      const itemUrl = absoluteUrl(origin, item.path);
      return {
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        ...(itemUrl ? { item: itemUrl } : {}),
      };
    }),
  };
}

export function buildProductJsonLd(
  product: Product,
  canonicalUrl: string,
  origin: string | null,
): Record<string, unknown> {
  const images = [...new Set([product.img, ...product.images].filter(Boolean))]
    .map((src) => absoluteUrl(origin, src))
    .filter((src): src is string => Boolean(src));
  const result: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${canonicalUrl}#product`,
    name: product.name,
    description: productDescription(product),
    url: canonicalUrl,
    category: product.category,
    brand: { '@type': 'Brand', name: 'LOCAPOLA' },
  };
  if (images.length > 0) result.image = images;

  // A single Offer is unsafe when variants have different prices. Unknown
  // inventory is also omitted rather than presented as a stock claim.
  if (!product.hasPriceOverrides && (product.availability === 'in_stock' || product.availability === 'out_of_stock')) {
    result.offers = {
      '@type': 'Offer',
      url: canonicalUrl,
      price: String(product.price),
      priceCurrency: 'IDR',
      availability:
        product.availability === 'in_stock'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    };
  }
  return result;
}

export function buildCategoryJsonLd(
  category: CatalogCategory,
  products: ReadonlyArray<Product>,
  canonicalUrl: string,
  origin: string | null,
): Record<string, unknown> {
  const categoryProducts = products.filter((product) => product.category === category);
  const result: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${category} — LOCAPOLA`,
    description: `Jelajahi produk ${category} LOCAPOLA.`,
    url: canonicalUrl,
  };
  if (categoryProducts.length > 0) {
    result.mainEntity = {
      '@type': 'ItemList',
      itemListElement: categoryProducts.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: product.name,
        url: absoluteUrl(origin, productPath(product.id)),
      })),
    };
  }
  return result;
}

function notFoundDescriptor(): SeoDescriptor {
  return {
    title: 'Halaman tidak ditemukan — LOCAPOLA',
    description: 'Halaman yang Anda cari tidak tersedia.',
    robots: 'noindex,nofollow',
    jsonLd: [],
  };
}

function privateDescriptor(page: string): SeoDescriptor {
  return {
    title: PRIVATE_TITLES[page] ?? 'Halaman Privat — LOCAPOLA',
    description: 'Halaman ini hanya untuk penggunaan internal atau sesi pengguna.',
    robots: 'noindex,nofollow',
    jsonLd: [],
  };
}

/** Build one consistent metadata description for every public/private route. */
export function describeRoute(input: RouteSeoInput): SeoDescriptor {
  const { route, products, catalogStatus, origin } = input;

  if (route.kind === 'private') return privateDescriptor(route.page);
  if (route.kind === 'not-found') return notFoundDescriptor();

  if (route.kind === 'collection') {
    const canonicalUrl = absoluteUrl(origin, route.canonicalPath);
    return {
      title: 'Koleksi — LOCAPOLA',
      description: 'Jelajahi galeri koleksi LOCAPOLA: inspirasi padu padan, foto produk, dan kategori pilihan.',
      robots: 'index,follow',
      canonicalPath: route.canonicalPath,
      image: absoluteUrl(origin, BRAND_ASSETS.heroBase) ?? undefined,
      type: 'website',
      jsonLd: canonicalUrl
        ? [
            {
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: 'Koleksi — LOCAPOLA',
              url: canonicalUrl,
              inLanguage: 'id',
            },
          ]
        : [],
    };
  }

  if (route.kind === 'home') {
    const canonicalUrl = absoluteUrl(origin, '/');
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      robots: 'index,follow',
      canonicalPath: '/',
      image: absoluteUrl(origin, BRAND_ASSETS.heroBase) ?? undefined,
      type: 'website',
      jsonLd: canonicalUrl
        ? [
            {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'LOCAPOLA',
              url: canonicalUrl,
              inLanguage: 'id',
            },
          ]
        : [],
    };
  }

  if (route.kind === 'product') {
    const product = products.find((item) => item.id === route.slug);
    const canonicalUrl = absoluteUrl(origin, route.canonicalPath);
    if (!product) {
      if (catalogStatus === 'loading') {
        return {
          title: 'Produk — LOCAPOLA',
          description: DEFAULT_DESCRIPTION,
          robots: 'index,follow',
          canonicalPath: route.canonicalPath,
          type: 'website',
          jsonLd: [],
        };
      }
      return notFoundDescriptor();
    }
    const category = product.category;
    return {
      title: `${product.name} — LOCAPOLA`,
      description: productDescription(product),
      robots: 'index,follow',
      canonicalPath: route.canonicalPath,
      image: absoluteUrl(origin, product.img) ?? undefined,
      type: 'product',
      jsonLd: [
        ...(canonicalUrl ? [buildProductJsonLd(product, canonicalUrl, origin)] : []),
        buildBreadcrumbJsonLd(
          [
            { name: 'Beranda', path: '/' },
            { name: category, path: categoryPath(category) },
            { name: product.name, path: route.canonicalPath },
          ],
          origin,
        ),
      ],
    };
  }

  const category = route.category;
  const canonicalUrl = absoluteUrl(origin, route.canonicalPath);
  return {
    title: `${category} — LOCAPOLA`,
    description: `Jelajahi produk ${category} LOCAPOLA, lengkap dengan detail warna, ukuran, dan harga.`,
    robots: 'index,follow',
    canonicalPath: route.canonicalPath,
    type: 'website',
    jsonLd: [
      ...(canonicalUrl
        ? [buildCategoryJsonLd(category, products, canonicalUrl, origin)]
        : []),
      buildBreadcrumbJsonLd(
        [
          { name: 'Beranda', path: '/' },
          { name: category, path: route.canonicalPath },
        ],
        origin,
      ),
    ],
  };
}

function upsertMeta(
  attribute: 'name' | 'property',
  key: string,
  content: string | undefined,
): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!content) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

function upsertCanonical(href: string | null): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function upsertJsonLd(items: ReadonlyArray<Record<string, unknown>>): void {
  document.head.querySelectorAll('script[data-locapola-seo]').forEach((script) => script.remove());
  for (const item of items) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.locapolaSeo = 'true';
    // Prevent catalog text from terminating the script element.
    script.textContent = JSON.stringify(item).replace(/</g, '\\u003c');
    document.head.appendChild(script);
  }
}

/** Apply metadata after client-side navigation without leaving stale tags behind. */
export function applySeo(descriptor: SeoDescriptor, origin: string | null): void {
  const canonicalUrl = descriptor.canonicalPath
    ? absoluteUrl(origin, descriptor.canonicalPath)
    : null;
  const imageUrl = descriptor.image ? absoluteUrl(origin, descriptor.image) : null;

  document.documentElement.lang = 'id';
  document.title = descriptor.title;
  upsertMeta('name', 'description', descriptor.description);
  upsertMeta('name', 'keywords', DEFAULT_KEYWORDS);
  upsertMeta('name', 'author', DEFAULT_AUTHOR);
  upsertMeta('name', 'publisher', DEFAULT_PUBLISHER);
  upsertMeta('name', 'robots', descriptor.robots);
  upsertCanonical(canonicalUrl);

  upsertMeta('property', 'og:title', descriptor.title);
  upsertMeta('property', 'og:description', descriptor.description);
  upsertMeta('property', 'og:type', descriptor.type ?? 'website');
  upsertMeta('property', 'og:url', canonicalUrl ?? undefined);
  upsertMeta('property', 'og:image', imageUrl ?? undefined);
  upsertMeta('property', 'og:site_name', 'LOCAPOLA');
  upsertMeta('property', 'og:locale', 'id_ID');
  upsertMeta('name', 'twitter:card', imageUrl ? 'summary_large_image' : 'summary');
  upsertMeta('name', 'twitter:title', descriptor.title);
  upsertMeta('name', 'twitter:description', descriptor.description);
  upsertMeta('name', 'twitter:image', imageUrl ?? undefined);
  upsertJsonLd(descriptor.jsonLd);
}
