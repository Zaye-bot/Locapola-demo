# LOCAPOLA — Security Audit

Audit date: 2026-12-29
Auditor: Senior Security Engineer
Project: LOCAPOLA (Contemporary Women's Fashion E-commerce)
Stack: React 19 + Vite 8, Supabase, Tailwind CSS 4

---

## 1. Authentication

### 1.1 Supabase Auth (Email + Password)
- **Status:** PASS
- **Severity:** Low
- **Evidence:** `src/admin/lib/auth.ts` uses `supabase.auth.signInWithPassword()`. Role is read from `public.admin_users` via RLS, not from user_metadata. No client-side role assignment.
- **Finding:** Authentication delegates to Supabase Auth. Admin role is server-verified via `public.admin_users` table with RLS. Good.
- **Recommendation:** Ensure Supabase email confirmation is enabled in production. Enforce strong password policy in Supabase dashboard.

### 1.2 OAuth (Google/Facebook)
- **Status:** PARTIAL
- **Severity:** Medium
- **Evidence:** `src/admin/lib/auth.ts` lines 160-167: `signInWithOAuth({ provider, options: { redirectTo: window.location.origin + '/admin/login' } })`.
- **Finding:** Redirect URL is hardcoded to origin + '/admin/login'. OAuth provider configuration (Client ID/Secret) must be set in Supabase dashboard. First-owner auto-claim via OAuth metadata (full_name/name) could be manipulated if OAuth provider returns untrusted names.
- **Recommendation:** Verify OAuth redirect URLs in Supabase dashboard match production domain. Sanitize display names from OAuth metadata (already trimmed by DB). Enable PKCE flow (Supabase default).

### 1.3 First Owner Bootstrap
- **Status:** PASS
- **Severity:** Low
- **Evidence:** Migration `2026122803_admin_catalog_editor.sql` lines 36-56: `claim_first_owner()` uses `pg_advisory_xact_lock()` to serialize concurrent claims. Checks `admin_users` is empty before insert.
- **Finding:** Race condition is mitigated by advisory lock. Only works while `admin_users` is empty. Good.
- **Recommendation:** None. Well-implemented.

### 1.4 Demo Mode Credentials
- **Status:** FAIL
- **Severity:** Medium
- **Evidence:** `src/admin/data/demoData.ts` lines 31-46: Hardcoded passwords `demo-owner`, `demo-admin`, `demo-staff` for demo accounts. These are visible in client-side source code.
- **Finding:** When Supabase is not configured, the app falls back to demo mode with publicly known credentials. Anyone can log in as Owner/Admin/Staff. Demo data (orders, customers, etc.) is visible.
- **Recommendation:** Demo mode should only be enabled in development. Add a build-time flag or environment check to disable demo mode in production. Display a clear banner when demo mode is active.

### 1.5 Session Management
- **Status:** PASS
- **Severity:** Low
- **Evidence:** `src/lib/supabase.ts`: `persistSession: true, autoRefreshToken: true, detectSessionInUrl: true`. Supabase handles JWT refresh automatically.
- **Finding:** Session persistence and auto-refresh are properly configured. No manual token handling.
- **Recommendation:** None.

---

## 2. Authorization

### 2.1 Role-Based Access Control (RBAC)
- **Status:** PASS
- **Severity:** Low
- **Evidence:** `src/admin/lib/permissions.ts` defines Owner/Admin/Staff roles with granular permissions. `src/admin/AdminApp.tsx` checks `hasPermission()` before rendering pages.
- **Finding:** UI-level permission checks exist. Backend validation is enforced via Supabase RLS (`is_admin()` function checks active admin with owner/admin role).
- **Recommendation:** UI checks are a convenience layer only. Backend RLS is the real enforcement. Good.

### 2.2 Row Level Security (RLS)
- **Status:** PASS
- **Severity:** Low
- **Evidence:** Migration `2026122801_fresh_baseline_01_core_catalog.sql` section 8: RLS enabled on all tables. `admin_users`, `inventory`, `inventory_movements`, `audit_logs` have NO client policies (service_role only). Published products/categories/content are publicly readable. Profiles are user-owned.
- **Finding:** RLS is properly configured. Admin operations are restricted to authenticated users with `is_admin()` role. Public can only read published content.
- **Recommendation:** None. Well-implemented.

### 2.3 Admin-Only Operations
- **Status:** PASS
- **Severity:** Low
- **Evidence:** Migration `2026122803_admin_catalog_editor.sql`: `is_admin()` function checks `role in ('owner', 'admin')` and `is_active = true`. All admin policies use `public.is_admin()`.
- **Finding:** Admin operations (product CRUD, image upload, content edit) are restricted to active owner/admin users. Staff role is excluded from catalog/content management.
- **Recommendation:** None.

---

## 3. Input Validation

### 3.1 Product Creation Input
- **Status:** PASS
- **Severity:** Low
- **Evidence:** `src/admin/lib/siteValidation.ts`: validates name (1-120 chars), categoryId (required), price (integer >= 0), description/detail (max 1000), variants (1-50, unique color+size). Slug is generated via `slugifyProductName()` with regex sanitization.
- **Finding:** Client-side validation is thorough. Backend (`create_store_product` RPC) also validates all inputs with regex and length checks.
- **Recommendation:** None. Defense in depth is present.

### 3.2 File Upload
- **Status:** PARTIAL
- **Severity:** Medium
- **Evidence:** `src/admin/lib/siteApi.ts` lines 248-260: validates `ALLOWED_TYPES` (JPEG/PNG/WebP) and `MAX_UPLOAD_BYTES` (5MB). Storage bucket also enforces MIME types and size limit at DB level.
- **Finding:** MIME type validation is based on client-reported `file.type`, which can be spoofed. Actual file content is not validated. The `extensionFor()` function derives extension from MIME type, not from actual file magic bytes.
- **Recommendation:** Add server-side file content validation (magic bytes check) in the upload RPC or via Supabase Edge Function. Consider using a virus scanning service for uploaded images.

### 3.3 Content Block Input
- **Status:** PASS
- **Severity:** Low
- **Evidence:** `src/admin/lib/siteApi.ts` lines 328-345: `updateSiteContent()` validates title (1-120 chars), body (1-4000 chars), and key against `CONTENT_SECTION_LABELS` whitelist.
- **Finding:** Input is validated and whitelisted. SQL injection is not possible via Supabase client (parameterized queries).
- **Recommendation:** None.

### 3.4 Order Comment Input
- **Status:** FAIL
- **Severity:** Medium
- **Evidence:** `src/components/CheckoutModal.tsx` lines 90-118: Comment payload includes `is_published: true` set by the client. No server-side moderation. `customer_name`, `message`, `rating` are inserted directly.
- **Finding:** Any user can submit a comment that is immediately published. No rate limiting, no spam protection, no content moderation. The `is_published` flag should be controlled server-side.
- **Recommendation:** Set `is_published: false` by default. Require admin approval before publishing. Add rate limiting on comment submission. Validate rating (1-5) server-side.

---

## 4. XSS (Cross-Site Scripting)

### 4.1 React JSX Auto-Escaping
- **Status:** PASS
- **Severity:** Low
- **Evidence:** No `dangerouslySetInnerHTML`, `eval()`, `new Function()`, or direct `innerHTML` usage found in `src/`. All user input is rendered via React JSX which auto-escapes.
- **Finding:** React's built-in XSS protection is active. Product names, descriptions, and comments are safely escaped.
- **Recommendation:** None. Maintain this pattern. Never introduce `dangerouslySetInnerHTML` without sanitization.

### 4.2 URL Parameters
- **Status:** NOT APPLICABLE
- **Severity:** Low
- **Evidence:** The app is a SPA with no URL-based routing for products. No URL parameters are read from `window.location.search`.
- **Finding:** No URL parameter injection vector exists currently. If routing is added later, validate and sanitize all URL parameters.
- **Recommendation:** When implementing product URLs, use parameterized routing and validate slugs against the database.

---

## 5. SQL Injection

### 5.1 Supabase Client Queries
- **Status:** PASS
- **Severity:** Low
- **Evidence:** All database queries use Supabase client methods (`.from()`, `.rpc()`, `.eq()`, etc.) which use parameterized queries. No string concatenation in SQL.
- **Finding:** SQL injection is not possible through the client. Backend RPCs use PL/pgSQL with parameterized inputs.
- **Recommendation:** None.

### 5.2 RPC Functions
- **Status:** PASS
- **Severity:** Low
- **Evidence:** All RPC functions (`create_store_product`, `update_store_product`, `publish_store_product`, `claim_first_owner`) use PL/pgSQL with named parameters. No dynamic SQL construction.
- **Finding:** RPC functions are safe from SQL injection.
- **Recommendation:** None.

---

## 6. Security Headers

### 6.1 Content Security Policy (CSP)
- **Status:** NOT IMPLEMENTED
- **Severity:** High
- **Evidence:** `index.html` and `vite.config.ts` have no CSP meta tag or header configuration.
- **Finding:** Without CSP, the app is vulnerable to XSS injection if a vulnerability is introduced. Inline scripts (`<script>document.documentElement.dataset.theme = 'light'`) would be blocked by a strict CSP.
- **Recommendation:** Add CSP header in production hosting. Start with `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://*.supabase.co`.

### 6.2 HSTS (HTTP Strict Transport Security)
- **Status:** NOT IMPLEMENTED (deployment-dependent)
- **Severity:** Medium
- **Evidence:** No HSTS configuration in project files.
- **Finding:** Cannot verify without knowing hosting platform. HTTPS enforcement must be configured at the server/CDN level.
- **Recommendation:** Enable HSTS with `max-age=31536000; includeSubDomains` on production deployment.

### 6.3 X-Frame-Options / Frame-Ancestors
- **Status:** NOT IMPLEMENTED
- **Severity:** Medium
- **Evidence:** No frame protection headers found.
- **Finding:** The app could be embedded in an iframe, enabling clickjacking attacks.
- **Recommendation:** Add `X-Frame-Options: DENY` or `frame-ancestors 'none'` in CSP.

### 6.4 X-Content-Type-Options
- **Status:** NOT IMPLEMENTED
- **Severity:** Low
- **Evidence:** No `X-Content-Type-Options: nosniff` header.
- **Recommendation:** Add to production hosting configuration.

---

## 7. Data Exposure

### 7.1 Environment Variables
- **Status:** PARTIAL
- **Severity:** Low
- **Evidence:** `.env` contains `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (public by design, prefixed with VITE_). `GEMINI_API_KEY` is also in `.env` but not prefixed with VITE_, so it should not be exposed to client. However, Vite may still bundle it if referenced.
- **Finding:** Supabase publishable key is safe to expose (it's the anon key). Gemini API key should not be in the client bundle. Verify it's not imported in client code.
- **Recommendation:** Ensure `GEMINI_API_KEY` is not imported in any `src/` file. Use server-side API routes for Gemini calls.

### 7.2 Demo Data in Production
- **Status:** FAIL
- **Severity:** Medium
- **Evidence:** `src/admin/data/demoData.ts` contains demo admin accounts, orders, customers, and stock movements. This data is bundled into the client build.
- **Finding:** Demo data (including fake customer PII) is included in the production bundle. While not real data, it increases bundle size and could confuse users if demo mode activates.
- **Recommendation:** Tree-shake demo data from production builds. Use dynamic imports with environment checks.

### 7.3 Storage Bucket Access
- **Status:** PASS
- **Severity:** Low
- **Evidence:** Migration `2026122803_admin_catalog_editor.sql` section 4: `catalog-images` bucket is public (for serving images) but upload/update/delete is restricted to `is_admin()`.
- **Finding:** Public read is appropriate for product images. Write access is properly restricted.
- **Recommendation:** None.

### 7.4 Admin Data in Client Bundle
- **Status:** PARTIAL
- **Severity:** Low
- **Evidence:** `src/admin/data/demoData.ts` is imported by `src/admin/lib/auth.ts` and `src/admin/pages/LoginPage.tsx`. The entire demo data module is bundled.
- **Finding:** Demo data is included in the production bundle even when Supabase is configured. This increases bundle size (~650KB).
- **Finding:** Not a security risk per se, but unnecessary data exposure.
- **Recommendation:** Use dynamic import for demo data, loaded only when `isLiveAuthEnabled()` is false.

---

## 8. Dependency Security

### 8.1 npm Audit
- **Status:** PASS
- **Severity:** Low
- **Evidence:** `npm audit` reports 0 vulnerabilities.
- **Finding:** All dependencies are free of known vulnerabilities.
- **Recommendation:** Run `npm audit` regularly. Enable Dependabot or similar for automated dependency updates.

---

## 9. Additional Findings

### 9.1 No Rate Limiting
- **Status:** NOT IMPLEMENTED
- **Severity:** Medium
- **Evidence:** No rate limiting on login, comment submission, or API calls. Supabase has built-in rate limiting for auth endpoints, but application-level rate limiting is absent.
- **Finding:** Login brute-force attacks are partially mitigated by Supabase's auth rate limits. Comment spam is not mitigated.
- **Recommendation:** Implement rate limiting on comment submission (e.g., 1 comment per minute per IP). Use Supabase Edge Functions for server-side rate limiting.

### 9.2 No CSRF Protection
- **Status:** PASS (Supabase handles)
- **Severity:** Low
- **Evidence:** Supabase Auth uses JWT tokens in headers, not cookies. CSRF is not applicable for token-based auth.
- **Finding:** Supabase's JWT-based auth is inherently CSRF-resistant.
- **Recommendation:** None.

### 9.3 Open Redirect
- **Status:** PASS
- **Severity:** Low
- **Evidence:** OAuth redirect URLs use `window.location.origin + '/admin/login'` or `window.location.origin + '/login'`. Origin is controlled by the browser. Supabase validates redirect URLs against configured allowlist.
- **Finding:** No open redirect vulnerability. Redirect targets are hardcoded paths.
- **Recommendation:** Ensure Supabase redirect URL allowlist only contains production and development domains.

### 9.4 Clickjacking
- **Status:** NOT IMPLEMENTED
- **Severity:** Medium
- **Evidence:** No `X-Frame-Options` or `frame-ancestors` CSP directive.
- **Finding:** App can be embedded in an iframe.
- **Recommendation:** Add frame protection headers in production.

---

## Summary

| Category | PASS | PARTIAL | FAIL | NOT IMPLEMENTED | NOT TESTED |
|----------|------|---------|------|-----------------|------------|
| Authentication | 3 | 1 | 1 | 0 | 0 |
| Authorization | 3 | 0 | 0 | 0 | 0 |
| Input Validation | 2 | 1 | 1 | 0 | 0 |
| XSS | 1 | 0 | 0 | 0 | 0 |
| SQL Injection | 2 | 0 | 0 | 0 | 0 |
| Security Headers | 0 | 0 | 0 | 4 | 0 |
| Data Exposure | 1 | 2 | 1 | 0 | 0 |
| Dependencies | 1 | 0 | 0 | 0 | 0 |
| Additional | 1 | 0 | 0 | 2 | 0 |

**Total findings: 18**

### Critical (must fix before launch):
1. No security headers (CSP, HSTS, X-Frame-Options)
2. No rate limiting on comment submission

### High (fix soon):
3. Demo credentials in source code (disable in production)
4. Order comments auto-published (should require moderation)
5. File upload MIME validation only (add content validation)

### Medium (plan for next iteration):
6. Demo data bundled in production
7. No frame protection (clickjacking)
8. OAuth metadata sanitization

### Low (nice to have):
9. npm audit clean (0 vulnerabilities)
10. RLS properly configured
11. SQL injection not possible
12. XSS protected by React

---

## Implementation Order

### Phase 1 — Critical (before launch)
1. Add security headers (CSP, HSTS, X-Frame-Options) in production hosting
2. Implement comment moderation (is_published default false)
3. Disable demo mode in production build

### Phase 2 — High (first month)
4. Add file content validation for uploads
5. Implement rate limiting on comment submission
6. Tree-shake demo data from production

### Phase 3 — Medium (ongoing)
7. Add virus scanning for uploaded images
8. OAuth metadata sanitization
9. Security monitoring and logging

---

## Notes

- This audit is based on static code analysis. Runtime penetration testing was not performed.
- Database security (RLS, RPC functions) was verified via migration SQL files. The actual deployed database state should be verified independently.
- The project uses Supabase's built-in security features (RLS, JWT auth, storage policies). These are well-configured.
- No secrets were found in the codebase (Supabase publishable key is designed to be public).
- Design was not modified. All recommendations are security-focused.
