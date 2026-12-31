import type { CategoryFilter } from '../data/catalog';

export type CatalogCategory = Exclude<CategoryFilter, 'All'>;

export const CATEGORY_SLUGS: Record<CatalogCategory, string> = {
  Tops: 'tops',
  Outerwear: 'outerwear',
  Bottoms: 'bottoms',
};

const SLUG_TO_CATEGORY = new Map<string, CatalogCategory>(
  Object.entries(CATEGORY_SLUGS).map(([category, slug]) => [slug, category as CatalogCategory]),
);

export type PrivatePage = 'login' | 'admin' | 'cart' | 'checkout' | 'account';

export type PublicRoute =
  | { kind: 'home'; path: string; canonicalPath: '/' }
  | { kind: 'product'; path: string; canonicalPath: string; slug: string }
  | {
      kind: 'category';
      path: string;
      canonicalPath: string;
      slug: string;
      category: CatalogCategory;
    }
  | { kind: 'collection'; path: string; canonicalPath: '/koleksi' }
  | { kind: 'private'; path: string; page: PrivatePage }
  | { kind: 'not-found'; path: string };

export const PUBLIC_NAVIGATION_EVENT = 'locapola:public-navigate';

const PRIVATE_PATHS: Record<string, PrivatePage> = {
  '/login': 'login',
  '/admin': 'admin',
  '/cart': 'cart',
  '/checkout': 'checkout',
  '/account': 'account',
};

function decodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

function isSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export function normalizePathname(pathname: string): string {
  const withoutQuery = pathname.split(/[?#]/, 1)[0] || '/';
  const withLeadingSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  return withLeadingSlash.replace(/\/+$/, '') || '/';
}

export function productPath(slug: string): string {
  return `/produk/${encodeURIComponent(slug)}`;
}

export function categoryPath(category: CatalogCategory): string {
  return `/kategori/${CATEGORY_SLUGS[category]}`;
}

export function categoryFromSlug(slug: string): CatalogCategory | null {
  return SLUG_TO_CATEGORY.get(slug) ?? null;
}

export function collectionPath(): string {
  return '/koleksi';
}

export function sectionHref(id: string): string {
  if (id === 'home') return '/';
  if (id === 'koleksi') return collectionPath();
  return `/#${id}`;
}

/**
 * Parse public paths without fetching catalog data. Aliases are accepted for
 * backwards compatibility, but canonicalPath always points to the route used
 * in metadata, internal links, and the sitemap.
 */
export function parsePublicRoute(pathname: string): PublicRoute {
  const path = normalizePathname(pathname);

  if (path === '/' || path === '/index.html') {
    return { kind: 'home', path, canonicalPath: '/' };
  }

  if (path === '/koleksi' || path === '/collection' || path === '/collections') {
    return { kind: 'collection', path, canonicalPath: '/koleksi' };
  }

  const privatePage = PRIVATE_PATHS[path];
  if (privatePage) return { kind: 'private', path, page: privatePage };
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { kind: 'private', path, page: 'admin' };
  }

  const productMatch = path.match(/^\/(?:produk|product|products)\/([^/]+)$/);
  if (productMatch) {
    const slug = decodeSegment(productMatch[1]);
    if (slug && isSlug(slug)) {
      return { kind: 'product', path, canonicalPath: productPath(slug), slug };
    }
  }

  const categoryMatch = path.match(/^\/(?:kategori|category|categories)\/([^/]+)$/);
  if (categoryMatch) {
    const slug = decodeSegment(categoryMatch[1]);
    const category = slug ? categoryFromSlug(slug) : null;
    if (slug && category) {
      return {
        kind: 'category',
        path,
        canonicalPath: categoryPath(category),
        slug,
        category,
      };
    }
  }

  return { kind: 'not-found', path };
}

export function isPrivatePath(pathname: string): boolean {
  return parsePublicRoute(pathname).kind === 'private';
}

export function isCanonicalPath(pathname: string, route: PublicRoute): boolean {
  if (!('canonicalPath' in route)) return false;
  return normalizePathname(pathname) === route.canonicalPath;
}
