import fs from 'node:fs';

const inventory = JSON.parse(
  fs.readFileSync(new URL('../seo-routes.json', import.meta.url), 'utf8'),
);

export function normalizeSeoOrigin(value) {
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

export function getSeoRoutePaths() {
  return [
    '/',
    '/koleksi',
    ...inventory.categories.map((slug) => `/kategori/${slug}`),
    ...inventory.products.map((slug) => `/produk/${slug}`),
  ];
}

function escapeXml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Generate crawl files at build/dev time. An empty sitemap is intentional when
 * no origin is configured; it must never contain a guessed production domain.
 */
export function generateSeoFiles(env = process.env) {
  const origin = normalizeSeoOrigin(env.VITE_SITE_URL || env.APP_URL);
  const paths = getSeoRoutePaths();
  const sitemap = origin
    ? `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
        .map((path) => `  <url><loc>${escapeXml(`${origin}${path}`)}</loc></url>`)
        .join('\n')}\n</urlset>\n`
    : `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <!-- Set VITE_SITE_URL to the confirmed production origin before deployment. -->\n</urlset>\n`;
  const robots = [
    'User-agent: *',
    'Allow: /',
    '# Private and state URLs use meta noindex; keep them crawlable.',
    origin ? `Sitemap: ${origin}/sitemap.xml` : '# Sitemap directive pending VITE_SITE_URL.',
    '',
  ].join('\n');

  return {
    'robots.txt': robots,
    'sitemap.xml': sitemap,
  };
}
