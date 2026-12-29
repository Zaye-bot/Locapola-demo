# LOCAPOLA — SEO Audit

Audit date: 2026-12-29
Auditor: Senior Technical SEO Engineer
Project: LOCAPOLA (Contemporary Women's Fashion E-commerce)
Stack: React 19 + Vite 8, Supabase, Tailwind CSS 4

---

## 1. Technical SEO

### 1.1 robots.txt
- **Status:** NOT IMPLEMENTED
- **Severity:** Critical
- **Evidence:** `public/` directory contains only `icons/` and `images/`. No `robots.txt` file exists.
- **Finding:** Search engines have no crawl directives. Private pages (cart, checkout, account, admin) are not blocked from crawling.
- **Recommendation:** Create `public/robots.txt` with:
  ```
  User-agent: *
  Allow: /
  Disallow: /admin/
  Disallow: /login
  Disallow: /*?*cart*
  Disallow: /*?*checkout*
  Sitemap: https://locapola.com/sitemap.xml
  ```

### 1.2 sitemap.xml
- **Status:** NOT IMPLEMENTED
- **Severity:** Critical
- **Evidence:** No `sitemap.xml` in `public/` or `dist/`. Only `dist/index.html` exists in build output.
- **Finding:** Search engines cannot discover all pages efficiently. No URL inventory is provided.
- **Recommendation:** Generate `public/sitemap.xml` (or build-time generation) listing all indexable URLs: home, about, collection, contact, and individual product pages once they exist as routable URLs.

### 1.3 Canonical URL
- **Status:** NOT IMPLEMENTED
- **Severity:** High
- **Evidence:** `index.html` has no `<link rel="canonical">`. No canonical tag is set anywhere in `src/`.
- **Finding:** Without canonical tags, duplicate content from URL parameters or trailing slashes cannot be consolidated.
- **Recommendation:** Add `<link rel="canonical" href="...">` to `index.html` and update dynamically per route when routing is implemented.

### 1.4 Metadata
- **Status:** PARTIAL
- **Severity:** High
- **Evidence:** `index.html` lines 6-7:
  ```html
  <title>LOCAPOLA — Contemporary Women's Fashion</title>
  <meta name="description" content="Contemporary women's blouses, tops, and outerwear designed for everyday dressing." />
  ```
- **Finding:** Only a single static title and description exist for the entire SPA. Every page (home, about, collection, contact, product) shares the same metadata. No per-page or per-product metadata.
- **Recommendation:** Implement dynamic metadata per route. Use `document.title` updates or a library like `react-helmet-async`. Add Open Graph and Twitter Card tags with images.

### 1.5 Indexing and Crawlability
- **Status:** FAIL
- **Severity:** Critical
- **Evidence:** `src/App.tsx` renders a single-page application. All content is injected via JavaScript (`createRoot` in `src/main.tsx`). No server-side rendering (SSR) or static site generation (SSG).
- **Finding:** Search engine crawlers that do not execute JavaScript will see an empty `<div id="root"></div>`. Product content, descriptions, and navigation are invisible to crawlers.
- **Recommendation:** Consider pre-rendering (SSG) for key pages or implementing SSR. At minimum, add fallback content in `index.html` for crawlers. Alternatively, use a service like Prerender.io.

### 1.6 HTTPS
- **Status:** NOT IMPLEMENTED (deployment-dependent)
- **Severity:** Medium
- **Evidence:** No HTTPS configuration found in `vite.config.ts` or project files. Deployment target unknown.
- **Finding:** HTTPS is required for SEO ranking and user trust. Cannot verify without knowing the hosting platform.
- **Recommendation:** Ensure the production deployment uses HTTPS with a valid SSL certificate. Add HSTS headers.

### 1.7 URL Structure
- **Status:** FAIL
- **Severity:** High
- **Evidence:** `src/App.tsx`:
  ```tsx
  if (pathname === '/login') return <PublicLoginPage />;
  return isAdminPath(pathname) ? <AdminApp /> : <PublicStorefront />;
  ```
- **Finding:** The storefront is a single route (`/`). Products, categories, and sections are not addressable via unique URLs. There are no `/products/viola-top` or `/category/tops` routes. All navigation is hash/scroll-based within one page.
- **Recommendation:** Implement client-side routing (e.g., React Router) with unique URLs for products and categories. Use `/products/:slug` and `/category/:slug` patterns.

### 1.8 Duplicate Content
- **Status:** FAIL
- **Severity:** Medium
- **Evidence:** All content lives on a single URL (`/`). Product detail modals (`src/components/ProductDetailModal.tsx`) open as overlays without changing the URL. Filter and sort state are not reflected in URLs.
- **Finding:** Search engines see one page with all content. No per-product indexable URLs. URL parameters (if added later) could create duplicate content without canonical tags.
- **Recommendation:** Create unique, crawlable URLs for each product and category. Add canonical tags to prevent parameter-based duplicates.

---

## 2. On-page SEO

### 2.1 Title and Meta Description Per Page
- **Status:** FAIL
- **Severity:** High
- **Evidence:** `index.html` has one title and one description. No route-based metadata updates anywhere in `src/`.
- **Finding:** All pages share identical title and description. Search engines cannot distinguish home, about, collection, or contact pages.
- **Recommendation:** Implement per-route metadata. Update `document.title` and meta description based on the current view. Add Open Graph and Twitter Card meta tags.

### 2.2 Heading Hierarchy
- **Status:** PARTIAL
- **Severity:** Medium
- **Evidence:** `src/components/Footer.tsx` uses `<h2>` for "TETAP TERHUBUNG" and `<h3>` for section headers. `src/components/ProductDetailModal.tsx` uses `<h2 id="pdpTitle">` for product names. `src/components/Hero.tsx` and other sections need review.
- **Finding:** Heading structure appears reasonable in some components. However, without per-page routing, heading hierarchy cannot be validated for individual pages. The main `h1` for the brand/home page is not confirmed in the audited files.
- **Recommendation:** Ensure each page has exactly one `<h1>`. Verify heading order (h1 → h2 → h3) is logical. Add an `<h1>` to the home page if missing.

### 2.3 Product Descriptions
- **Status:** PASS
- **Severity:** Low
- **Evidence:** `src/data/catalog.ts` contains `description` fields for all 12 products (e.g., Viola Top: "Atasan dengan dua pilihan ukuran (S/M dan L/XL) dalam tampilan kotak, garis, denim, dan ivory."). Product detail modal displays descriptions.
- **Finding:** Product descriptions exist and are displayed. Quality is adequate but could be enriched with more detail for SEO.
- **Recommendation:** Keep descriptions unique and descriptive. Avoid keyword stuffing. Consider adding material, care instructions, and styling tips.

### 2.4 Image Alt Text
- **Status:** PARTIAL
- **Severity:** Medium
- **Evidence:** Some images have alt text:
  - `src/components/Footer.tsx`: `alt="Logo LOCAPOLA"` ✓
  - `src/components/Header.tsx`: `alt="Logo LOCAPOLA"` ✓
  - `src/components/ProductDetailModal.tsx`: `alt={activeProduct.name}` ✓ (uses product name)
  - `src/data/catalog.ts`: `BRAND_ASSETS.heroCollage` has alt text ✓
  - Category cards have alt text ✓
- **Finding:** Product images in the catalog modal use the product name as alt text, which is acceptable but generic. Many product images in `public/images/` may lack descriptive alt text when rendered in lists. Lookbook items have captions but images may not have alt attributes.
- **Recommendation:** Add descriptive alt text to all product images, including color/variant details (e.g., "Viola Top warna Plaid Brown"). Ensure lookbook and category images have meaningful alt text.

### 2.5 Internal Linking
- **Status:** FAIL
- **Severity:** High
- **Evidence:** `src/components/Footer.tsx` uses `<button onClick={onNavigate}>` and `<button onClick={onSelectCategory}>` instead of `<a href>`. `src/components/Header.tsx` uses `<button onClick={onNavigate}>` for navigation. No `<a href="/products/...">` links exist.
- **Finding:** Navigation is JavaScript-driven via buttons. Search engine crawlers cannot follow these as links. No crawlable internal links to products or categories exist.
- **Recommendation:** Use semantic `<a href>` elements for all navigation. Implement proper URLs (`/products/viola-top`, `/category/tops`) so crawlers can discover and index content.

---

## 3. E-commerce SEO

### 3.1 Product Structured Data (JSON-LD)
- **Status:** NOT IMPLEMENTED
- **Severity:** Critical
- **Evidence:** No `application/ld+json` script tags found anywhere in `src/` or `index.html`. Searched across all source files.
- **Finding:** Product pages have no structured data. Google cannot display rich results (price, availability, ratings) in search.
- **Recommendation:** Add `Product` schema (JSON-LD) for each product page:
  ```json
  {
    "@type": "Product",
    "name": "Viola Top",
    "description": "...",
    "image": "...",
    "offers": {
      "@type": "Offer",
      "price": "179000",
      "priceCurrency": "IDR",
      "availability": "https://schema.org/InStock"
    }
  }
  ```

### 3.2 Offer and Availability
- **Status:** NOT IMPLEMENTED
- **Severity:** High
- **Evidence:** No structured data for offers. Product data in `src/data/catalog.ts` has `price` but no `availability` or `stock` field in the Product interface.
- **Finding:** Without Offer schema, search engines cannot display price and availability in rich results.
- **Recommendation:** Add `availability` field to Product type and include in JSON-LD Offer. Mark out-of-stock items appropriately.

### 3.3 BreadcrumbList
- **Status:** NOT IMPLEMENTED
- **Severity:** Medium
- **Evidence:** No breadcrumb navigation or BreadcrumbList schema found in any component.
- **Finding:** No breadcrumb trails for product → category → home navigation. Missed opportunity for search result enhancement.
- **Recommendation:** Implement breadcrumb navigation (Home > Tops > Viola Top) with BreadcrumbList JSON-LD schema.

### 3.4 Organization Schema
- **Status:** NOT IMPLEMENTED
- **Severity:** Medium
- **Evidence:** No Organization or LocalBusiness schema found in `index.html` or `src/`.
- **Finding:** Brand information (name, logo, social profiles, contact) is not structured for search engines.
- **Recommendation:** Add Organization schema to `index.html` or home page:
  ```json
  {
    "@type": "Organization",
    "name": "LOCAPOLA",
    "url": "https://locapola.com",
    "logo": "https://locapola.com/images/locapola-mark.png",
    "sameAs": ["https://instagram.com/locapola", ...]
  }
  ```

### 3.5 Product and Category URLs
- **Status:** NOT IMPLEMENTED
- **Severity:** Critical
- **Evidence:** `src/components/ProductCatalog.tsx` and `src/pages/PublicStorefront.tsx` render products as modals. No URL changes occur when viewing a product. Categories are filtered client-side.
- **Finding:** Products and categories have no dedicated, crawlable URLs. Search engines cannot index individual products.
- **Recommendation:** Implement routing: `/products/:slug` for products, `/category/:slug` for categories. Update sitemap accordingly.

---

## 4. Performance

### 4.1 Core Web Vitals
- **Status:** NOT TESTED
- **Severity:** Medium
- **Evidence:** No Lighthouse or Core Web Vitals measurements found in the project. No performance monitoring (e.g., web-vitals library) in dependencies.
- **Finding:** Cannot assess LCP, INP, or CLS without measurement. The SPA architecture and large bundle may impact LCP.
- **Recommendation:** Run Lighthouse audit on production build. Add `web-vitals` library for real-user monitoring. Target: LCP < 2.5s, INP < 200ms, CLS < 0.1.

### 4.2 Image Optimization
- **Status:** PARTIAL
- **Severity:** Medium
- **Evidence:** 
  - Images are JPEG format (not WebP/AVIF).
  - `src/components/ProductDetailModal.tsx` uses `loading` not set (no lazy loading attribute).
  - Some images are large (product photos ~1MB each).
  - `referrerPolicy="no-referrer"` is set on images.
  - No `srcset` or responsive image sizes.
- **Finding:** Images are not optimized for web delivery. Large JPEGs increase page weight and LCP. No responsive image serving.
- **Recommendation:** Convert images to WebP/AVIF. Add `loading="lazy"` to below-fold images. Implement responsive images with `srcset`. Use Vite's built-in image optimization or a plugin.

### 4.3 JavaScript Rendering
- **Status:** FAIL
- **Severity:** High
- **Evidence:** `src/main.tsx` renders the entire app client-side:
  ```tsx
  createRoot(document.getElementById('root')!).render(<App />)
  ```
  Build output is a single JS bundle (~650KB gzipped ~183KB). No code splitting or lazy loading.
- **Finding:** Large JavaScript bundle must download, parse, and execute before any content is visible. This delays FCP and LCP. Search engines may not wait for full rendering.
- **Recommendation:** Implement code splitting with `React.lazy()` and dynamic imports. Split admin routes. Consider SSR/SSG for SEO-critical pages.

### 4.4 Mobile Performance
- **Status:** PARTIAL
- **Severity:** Low
- **Evidence:** Responsive design exists (Tailwind breakpoints, mobile menu, responsive grids). `index.html` has proper viewport meta:
  ```html
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ```
- **Finding:** Mobile layout is responsive. However, performance on mobile may suffer from the large JS bundle and unoptimized images.
- **Recommendation:** Test on mobile devices. Optimize touch targets (already adequate). Reduce bundle size for mobile. Consider mobile-specific image sizes.

---

## 5. Indexing

### 5.1 Indexable Pages
- **Status:** PARTIAL
- **Severity:** High
- **Evidence:** Only one indexable URL exists (`/`). Content is rendered via JavaScript.
- **Finding:** Home page content is not reliably indexable due to SPA architecture. About, collection, and contact sections have no separate URLs.
- **Recommendation:** Create unique URLs for each section. Add server-side rendering or pre-rendering. Ensure main content is in initial HTML.

### 5.2 Private Pages (noindex)
- **Status:** FAIL
- **Severity:** Critical
- **Evidence:** `src/pages/PublicLoginPage.tsx` (route `/login`) and `src/admin/AdminApp.tsx` (route `/admin/*`) have no `noindex` directive. Cart and checkout are modals without URLs but could be exposed.
- **Finding:** Login, admin, cart, and checkout pages are not marked as `noindex`. If they become routable, they could be indexed.
- **Recommendation:** Add `<meta name="robots" content="noindex, nofollow">` to login, admin, cart, and checkout pages. Add `Disallow` rules in robots.txt.

### 5.3 Duplicate Pages
- **Status:** NOT IMPLEMENTED
- **Severity:** Medium
- **Evidence:** No canonical tags, no URL parameters handling, no redirect rules.
- **Finding:** Without canonical tags and URL normalization, duplicate content issues may arise (trailing slashes, www vs non-www, HTTP vs HTTPS).
- **Recommendation:** Implement canonical tags. Set up 301 redirects for non-canonical URLs. Normalize URL structure.

### 5.4 Product Discovery via Internal Links
- **Status:** FAIL
- **Severity:** Critical
- **Evidence:** `src/components/ProductCatalog.tsx` renders product cards as buttons that open modals. No `<a href="/products/...">` links. `src/components/Footer.tsx` category links are buttons, not anchors.
- **Finding:** Products are not discoverable by crawlers because they are only accessible via JavaScript click handlers. No crawlable path to product content exists.
- **Recommendation:** Add semantic anchor links to products and categories. Implement product detail pages at unique URLs. Ensure all products are reachable within 3 clicks from home.

---

## Summary

| Category | PASS | PARTIAL | FAIL | NOT IMPLEMENTED | NOT TESTED |
|----------|------|---------|------|-----------------|------------|
| Technical SEO | 0 | 1 | 3 | 4 | 0 |
| On-page SEO | 1 | 2 | 2 | 0 | 0 |
| E-commerce SEO | 0 | 0 | 0 | 5 | 0 |
| Performance | 0 | 2 | 1 | 0 | 1 |
| Indexing | 0 | 1 | 3 | 1 | 0 |

**Total findings: 24**

### Critical (must fix before launch):
1. No robots.txt
2. No sitemap.xml
3. SPA rendering without SSR/SSG (crawlers see empty page)
4. No product/category URLs
5. No Product structured data (JSON-LD)
6. Products not discoverable via internal links
7. Private pages not marked noindex

### High (fix soon):
8. No canonical URLs
9. Static metadata only (no per-page)
10. No internal linking (buttons instead of anchors)
11. Large JS bundle (no code splitting)
12. No Offer/availability schema
13. No per-product URLs

### Medium (plan for next iteration):
14. No HTTPS verification
15. Duplicate content risk
16. No breadcrumb navigation
17. No Organization schema
18. Image optimization (WebP, lazy loading)
19. Core Web Vitals not measured
20. Image alt text incomplete
21. Heading hierarchy needs verification

### Low (nice to have):
22. Mobile performance optimization
23. Product descriptions could be enriched
24. No favicon/manifest (minor)

---

## Implementation Order

### Phase 1 — Critical (before launch)
1. Create `public/robots.txt`
2. Create `public/sitemap.xml`
3. Add `<meta name="robots" content="noindex">` to login, admin, cart, checkout
4. Implement product/category URLs (client-side routing)
5. Add semantic `<a href>` links for navigation
6. Add Product JSON-LD structured data

### Phase 2 — High (first month)
7. Implement dynamic metadata per route
8. Add canonical URLs
9. Add Offer/availability schema
10. Code splitting (React.lazy)
11. Add Organization schema

### Phase 3 — Medium (ongoing)
12. Image optimization (WebP, lazy loading, srcset)
13. Breadcrumb navigation + schema
14. Core Web Vitals measurement
15. Heading hierarchy audit
16. Image alt text improvements

### Phase 4 — Low (future)
17. SSR/SSG evaluation for SEO-critical pages
18. Favicon and manifest
19. Product description enrichment
20. Mobile performance optimization

---

## Notes

- This audit is based on static code analysis. Runtime behavior (actual rendered HTML, network requests, Lighthouse scores) was not measured.
- The project is a React SPA with no server-side rendering. Search engine indexing reliability depends on JavaScript execution capability of crawlers.
- Design was not modified. All recommendations preserve the existing editorial minimal aesthetic.
- No product data, prices, or descriptions were altered during this audit.
- SEO skill reference: `.agents/skills/seo/SKILL.md` available in project for implementation guidance.
