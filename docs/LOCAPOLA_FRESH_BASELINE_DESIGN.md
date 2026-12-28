# LOCAPOLA — FRESH BASELINE DATABASE DESIGN (FOR REVIEW ONLY)

**Status:** ARCHITECTURE PROPOSAL — AWAITING OWNER REVIEW. **Update 2026-12-28:** Migration 01 (`docs/migrations/2026122801_fresh_baseline_01_core_catalog.sql`: 10 core tables + RLS) and Seed 02 (`docs/migrations/2026122802_fresh_baseline_02_seed_catalog.sql`: 3 categories, 5 products, 30 variants, 10 images, 7 info content blocks, inventory at 0) have been applied to Supabase project `yfuaeebzpujijttgvsas`. Tables for orders, payments, shipping, promotions, and returns remain unbuilt pending owner decisions; no application code has been connected to Supabase yet.

**Framing rule:** This is a **fresh-baseline design**, not a continuation, patch, or correction of `locapola_migration_v8.sql`. The attached v8 SQL, the PRD/architecture/implementation markdown drafts, and the earlier v9 design notes are **historical evidence and requirement inputs only**. Nothing in v8 is assumed to exist in the target database. No column, table, constraint, or business rule is carried forward merely because v8 contained it.

**Evidence levels used throughout:**
- **[VERIFIED]** — observed directly in the local repository or in the attached read-only files.
- **[DECISION]** — business/technical decision previously confirmed by the owner.
- **[PROPOSED]** — design recommendation in this document; requires owner approval.
- **[UNKNOWN / OQ]** — explicitly unresolved; **must not be invented or hard-coded into SQL**.

**Baseline database assumption [UNVERIFIED]:** The target Supabase `public` schema is reported empty. That report was not independently verified (no authorized read-only Supabase access). The design below targets a fresh empty `public` schema and includes a preflight check requirement; if any application tables already exist, implementation must stop and reconcile before proceeding.

---

## 1. Every Known Business Requirement

### 1.1 Brand, scope, and actors [VERIFIED from PRD]

- **LOCAPOLA** — contemporary women's fashion e-commerce (Indonesian market, IDR pricing).
- Actors: **Pengunjung** (public browsing), **Pembeli** (cart/checkout/order confirmation), **Owner/Admin** (catalog, stock, promo, content, orders).
- Admin authentication is mandatory and authorization must be enforced server-side, never only by hiding frontend menus.
- Customer account vs guest checkout: **[UNKNOWN — OQ-02]**, but see [DECISION] in §1.10 (auth before checkout was separately established; final reconciliation required).
- Won't for MVP: multi-vendor marketplace, complex loyalty, recommendation engine, native app.

### 1.2 Catalog master data and prices [VERIFIED from PRD]

12 known products with base prices (all editable by admin):

| # | Product | Base Price (IDR) |
|---|---------|-----------------:|
| 1 | Mariposa Oneset | 395.000 |
| 2 | Leody Oneset | 399.000 |
| 3 | Kenanga Tunik | 285.000 |
| 4 | Viola Top | 179.000 |
| 5 | Aster Blouse | 150.000 |
| 6 | Polka Jacket | 189.000 |
| 7 | Poppy Smock Top | 175.000 |
| 8 | Camelia Blouse | 250.000 |
| 9 | Petal Blouse | 175.000 |
| 10 | Balloon Pants | 199.000 |
| 11 | Dahlia Oneset | 295.000 |
| 12 | Ivy Pleats Pants | 199.000 |

Known specifications (cm labels and units preserved verbatim; interpretation unresolved — OQ-13):

- **Mariposa Oneset:** top bust hingga 115 cm; panjang 55–85 cm; lengan 51 cm; lingkar lubang lengan 50 cm. Pants waist 60–85 cm; panjang 95 cm; hip 100 cm. Warna: Olive, Nude, Black.
- **Leody Oneset:** bust top 100 dan 110 cm; panjang 55–85 cm; lengan 51 cm; lingkar lubang lengan 50 cm. Rok waist 60–85 cm; panjang 95 cm; hip 100 cm. Warna **belum tercantum (OQ-15)**.
- **Kenanga Tunik:** bust 100 dan 110 cm; panjang 55–85 cm; lengan 51 cm; lingkar lubang lengan 50 cm. Warna: Sage Green, Soft Pink, Rose Pink, Ivory.
- **Viola Top:** S/M bust 100 cm, panjang 60 cm; L/XL bust 110 cm, panjang 60 cm.
- **Aster Blouse:** S–M bust 102 cm, panjang 58 cm; L–XL bust 110 cm, panjang 60 cm.
- **Polka Jacket:** One Size; bust 100 cm; panjang 50 cm.
- **Poppy Smock Top:** One Size; bust dapat meregang hingga 120 cm; panjang 58 cm.
- **Camelia Blouse:** One Size; bust 120 cm; panjang 60 cm. Warna: Espresso, Porcelain, Dusty Pink.
- **Petal Blouse:** One Size; bust 100 cm; panjang 60 cm; adjustable side strap.
- **Balloon Pants:** All Size hingga XL; waist 66–100 cm; panjang 100 cm. Warna: Ivory, Mahogany, Black, Beige.
- **Dahlia Oneset:** S/M bust 100 cm, panjang 60 cm; L/XL bust 110 cm, panjang 63 cm. Warna: Cream, Dark Brown, Brown. **Perlu verifikasi ulang sebelum publikasi (OQ-14).**
- **Ivy Pleats Pants:** S/M waist 66–72 cm, hip 94 cm, panjang 100 cm; L/XL waist 70–85 cm, hip 100 cm, panjang 100 cm.

**Catalog integrity rules [VERIFIED from PRD]:**
- Do not guess unlisted colors; do not invent material, care instructions, stock quantities, quality claims, or technical descriptions.
- Do not conclude whether bust/waist/hip numbers describe garment or body measurements (OQ-13).
- Preserve labels and cm units; verify interpretation before publication.
- Sizes, prices, colors, and images must be editable by admin; incomplete products may be saved as `draft`.

### 1.3 Promotion rules [VERIFIED from PRD; scope unresolved]

- Buy 2 items → discount **Rp10.000**; buy 3 or more items → discount **Rp20.000**; 1 item → Rp0.
- Tentative interpretation: count **total units**, not distinct SKUs. **Owner confirmation required (OQ-06).**
- Whether promo applies across products, applies to defect sale (OQ-07), and stacks with other promos: **TBD**.
- Discount applied once unless owner defines otherwise.
- Test cases from PRD (under tentative unit-count/cross-SKU assumption): 1 unit → 0; 2 units → 10.000; 3 units → 20.000; 2 different SKUs totaling 2 units → 10.000; 1 SKU qty 3 → 20.000.
- HR/HOME-06: active promo on homepage with clear terms; promo must follow server rules.

### 1.4 Defect sale [VERIFIED from PRD; meaning unresolved]

- Pink sticker: **Rp50.000**; Yellow sticker: **Rp80.000**; Green sticker: **Rp100.000**.
- Whether these are final fixed prices or condition categories: **must be confirmed (OQ-08)**.
- Defect items must carry an owner-approved label and condition description.
- Whether promo applies to defect items: **TBD (OQ-07)**.

### 1.5 Functional requirements (complete FR inventory) [VERIFIED from PRD]

**Homepage:** FR-HOME-01 admin-managed announcement bar; FR-HOME-02 header/logo/nav/search/cart; FR-HOME-03 editorial hero + shop CTA; FR-HOME-04 shop by category (Should); FR-HOME-05 admin-selected featured/new products (Should); FR-HOME-06 active promo with clear terms; FR-HOME-07 admin CMS brand story (Should); FR-HOME-08 footer and customer guide. Acceptance: responsive, working CTA, no placeholder when content empty, server-authoritative promo, image fallback and alt text.

**Catalog & search:** FR-CAT-01 only published/active products shown; FR-CAT-02 case-insensitive name search; FR-CAT-03 category filter; FR-CAT-04 color filter if data available; FR-CAT-05 price range filter (Could); FR-CAT-06 price/newest sort; FR-CAT-07 empty state; FR-CAT-08 stock status sourced from inventory. Filters combinable, reset works, draft/archived hidden, catalog and PDP consistent.

**Product detail:** FR-PDP-01 approved name/price/photos/description; FR-PDP-02 genuinely available colors/sizes; FR-PDP-03 measurement from catalog/admin data; FR-PDP-04 mandatory variant selection when product requires it; FR-PDP-05 quantity selector; FR-PDP-06 relevant promo (Should); FR-PDP-07 photo gallery (Should); FR-PDP-08 accurate stock status. Price consistent, variant validated, qty > 0, out-of-stock unpurchasable, size labels not misleading.

**Cart:** add/update quantity/remove; display photo, name, variant, price, subtotal, discount, total; persistence strategy TBD (see §1.10); **server recomputes price, promo, and stock at checkout**; notify customer if price/stock changed; empty state + CTA.

**Checkout & order:** planned fields — recipient name, phone, address, city/regency, district (kecamatan), postal code, optional notes; final fields follow provider/owner. Acceptance: required-field validation, unique order number, repeated clicks must not duplicate order, server-computed totals, snapshots of price/name/variant at transaction time, success redirect is **not** proof of payment, payment/shipping provider TBD.

**Admin:** login/logout; server-side protection for all admin routes/APIs; product CRUD; photo upload; category/color/size/variant management; price & stock management; draft/publish/archive; view order details/status; promotion & content management; audit of important changes. Acceptance: non-admin rejected, validated price/stock, referenced products archived rather than hard-deleted, upload validated, clear success/failure feedback.

### 1.6 Non-functional requirements [VERIFIED from PRD]

- **Performance:** responsive images, modern formats if supported, lazy loading, minimal JS, measure Core Web Vitals after baseline.
- **Accessibility:** semantic HTML, keyboard navigation, visible focus, form labels, contrast, errors not color-only.
- **Reliability:** server-side validation, checkout/webhook idempotency, safe stock transactions, error handling, backup & restore.
- **Maintainability:** separated modules, TypeScript where supported, versioned migrations, `.env.example`, lint/typecheck/test/build.
- **Privacy:** collect minimal customer data, restrict access, never log passwords/tokens/sensitive data.
- **Analytics (proposed, no numeric targets yet):** product views, search/no-result rate, add-to-cart, cart abandonment, checkout completion, order count, AOV, most-viewed/purchased products; must follow privacy rules.
- **Definition of Done:** FR acceptance met, no invented data, server validation/authorization on sensitive ops, mobile/desktop tested, loading/empty/success/error states, relevant tests pass, no secrets in frontend/repo, docs updated, build succeeds, owner approves customer-visible behavior.

### 1.7 Established technical/architecture directions [VERIFIED from attached architecture.md]

- Modular monolith (ADR-001, Proposed), relational PostgreSQL (ADR-002, Proposed), server-authoritative pricing (ADR-003, Required), payment provider TBD (ADR-004), framework/hosting compatibility TBD (ADR-005).
- Money as **integer IDR**, timestamps UTC, stable IDs (UUID), immutable order snapshots of name/SKU/variant/price, foreign keys + constraints + versioned migrations, no hard-delete of order-referenced data.
- Pricing formula: `lineSubtotal = unitPrice × quantity`; `subtotal = Σ lineSubtotal`; `discount = server-side promotion result`; `grandTotal = subtotal − discount + shipping + explicitly approved fees`.
- Order status (`PENDING_PAYMENT`, `PAID`, `PROCESSING`, `SHIPPED`, `COMPLETED`, `CANCELLED`, `REFUNDED`) separate from payment status (`UNPAID`, `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `REFUNDED`); transitions validated server-side and recorded in history.
- Conceptual API boundaries: public (`GET /api/products`, `/api/products/:slug`, `/api/categories`, `POST /api/cart/validate`, `POST /api/orders`), admin (`POST/PATCH /api/admin/products`, image upload, inventory, orders, promotions), payment (`POST /api/payments/create`, `POST /api/webhooks/payment/:provider`). All validated server-side, pagination/query limits, webhook verified and idempotent.
- Auth: secure/HttpOnly/SameSite session cookie, no plaintext passwords, CSRF controls, rate limiting, safe access recovery, no secrets in `NEXT_PUBLIC_*`/browser bundle/repo, no permanent default admin credentials.
- Images: object storage with DB metadata/storage key; validate MIME, size, dimensions, extension; unique filenames; reject executables; short-lived signed upload URL if supported; optimized renditions if supported; do not delete assets still needed by orders/pages.
- Payment boundary: adapter so order domain is provider-agnostic; redirect success is not proof; no card data stored.
- Shipping boundary: support address snapshot, service/method, fee, nullable tracking, shipment status, manual entry if approved; no invented estimates/fees.
- Security threats/controls: admin takeover, secret leakage, price manipulation, overselling/races, fake/replayed webhooks, XSS/CSRF/SQLi, malicious uploads, customer data leak → server authorization, parameterized queries/ORM, input validation/output encoding, CSRF + rate limit, secure headers, webhook signature verification, idempotency, least privilege, env secrets, audit logs, encrypted limited backups.

### 1.8 Established owner decisions [DECISION]

1. **Inventory granularity:** per **variant** (color + size).
2. **Authentication before checkout:** customer must authenticate before checkout (reconcile with OQ-02 below).
3. **Anonymous carts:** stored in `localStorage`; merged into the user's server cart after login.
4. **Separate customer/admin roles**; **admin assignment trusted** (not derived from client-supplied metadata).
5. **Server-side authority** for pricing, discount, stock, and order creation.
6. **Trusted backend / webhook** for payment verification.
7. **Atomic, concurrency-safe stock** mutations.
8. **Order item snapshots** for names, SKU/variant, and prices.
9. **Mandatory order idempotency** keyed by `(user_id, idempotency_key)`, validated (non-null, non-empty, bounded length), with concurrent-duplicate prevention.

### 1.9 Established prior v9-era design goals (inputs to fresh design, not v8 patch) [VERIFIED from recovered notes]

- Fix non-idempotent restocking; item-level partial returns with purchased-quantity cap, condition, inspection result, inspector, and timestamp.
- Refund approval is distinct from physical restocking; only eligible inspected goods increase `quantity_on_hand`; duplicate restock prevention; full audit trail.
- Enforced state machines; mandatory `(user_id, idempotency_key)` order idempotency; full transactional stock lifecycle.
- Full security audit: RLS, `SECURITY DEFINER` with fixed `search_path`, REVOKE/GRANT, last-admin protection, webhook/service-role authorization, audit integrity.

### 1.10 Historical v8 evidence (READ-ONLY; NOT a baseline) [VERIFIED from attached v8 SQL]

Recorded solely so the fresh design does not repeat known problems:

- `is_admin()` reads `profiles.role`; `set_user_role()`/`deactivate_user()` use advisory lock `7823649102345678` with last-admin protection.
- `create_order()` requires non-empty `idempotency_key` ≤128 chars, uses `hashtextextended(user_id || '|' || key, 0)` advisory lock, but `orders.idempotency_key` column is nullable with `UNIQUE (user_id, idempotency_key)` (NULL ≠ NULL).
- `shipping_total` nullable and `grand_total = subtotal`; comment warns not to activate production payment before shipping is implemented.
- `promotions`/`promotion_rules` exist but are inactive by default; `discount_total` always 0 in `create_order()`.
- Line 863: `ALTER SEQUENCE order_number_seq OWNED BY orders.order_number;` targets a `text` column (defective if executed).
- `SECURITY DEFINER` functions use `SET search_path = public, pg_catalog` (not empty).
- `restock_returned_items(p_order_id)` has **no internal authorization check** (relies only on `GRANT ... TO service_role`), is **non-idempotent**, has **no `return_items` / inspection / condition / inspector tracking**, and blindly adds `oi.quantity` for all `stock_status='released'` items — including cancellations and refunds where goods were never returned.
- `release_order_stock()` handles both cancel/failed and refund paths; refund path releases `confirmed` items **without** raising `on_hand`, coupling financial refund to physical stock release.
- `order_items.variant_id` is nullable with `ON DELETE SET NULL`; `get_inventory_availability(uuid, boolean)` is granted to `anon`, `authenticated`, `service_role`.
- v8 SQL ends with `Status: AWAITING APPROVAL — SQL BELUM DIEKSEKUSI`.

---

## 2. Missing Schema Details and Unresolved Business Decisions

### 2.1 Owner open questions (OQ-01–OQ-15) — DO NOT INVENT

| ID | Question | Schema/behavior impact |
|----|----------|------------------------|
| OQ-01 | Manual payment, COD, or gateway? Which provider? | `payments` fields, webhook vs manual confirmation flow, settlement/refund capability |
| OQ-02 | Mandatory customer account or guest checkout? | `orders.user_id` nullability, idempotency scope, order lookup, RLS |
| OQ-03 | Manual or integrated shipping fee? | `shipping_total_idr` source, `shipments` fields, checkout total |
| OQ-04 | Stock per product or per color/size variant? | **Resolved by [DECISION]:** per variant |
| OQ-05 | Are SKUs used? Format/owner? | `product_variants.sku` nullability/uniqueness, `order_items.sku_snapshot` |
| OQ-06 | Does 2/3-unit promo span products? Unit count vs distinct SKUs? | Promo evaluation function; `order_promo_applied` |
| OQ-07 | Does promo apply to defect sale? Can promos stack? | Eligibility flags, stacking policy |
| OQ-08 | Meaning of pink/yellow/green defect sticker prices (final price vs condition category)? | Defect pricing model (`price_override_idr` vs `defect_tier`) |
| OQ-09 | Cancellation, return, and refund policy (windows, eligibility, who approves, partial returns)? | `return_requests`, `return_items`, `refunds`, state machines |
| OQ-10 | Official contact and social media? | `content_blocks` footer data |
| OQ-11 | Domain and hosting? | Deployment/auth/secret boundary (not schema) |
| OQ-12 | Additional photos per color available? | `product_images.variant_id` usage |
| OQ-13 | Do catalog measurements describe garment or body? | `products.measurement_spec` semantics / PDP labels |
| OQ-14 | Is Dahlia Oneset data verified? | Whether product may be `published` |
| OQ-15 | Are Leody Oneset colors available? | Whether variants can be created/published |

**Reconciliation flag:** OQ-02 says "TBD", while [DECISION] says "customer auth before checkout". Recommendation: keep `orders.user_id NOT NULL` and `idempotency_key NOT NULL` scoped to `(user_id, idempotency_key)` pending explicit owner confirmation that guest checkout is excluded for MVP. If the owner chooses guest checkout, the schema must add an anonymous-session identity and a distinct idempotency scope — this is a **blocking decision** before SQL.

### 2.2 Additional schema decisions missing from PRD/architecture

| ID | Missing detail | Provisional design [PROPOSED] | Owner decision needed |
|----|----------------|-------------------------------|-----------------------|
| MD-01 | Exact checkout address fields (PRD adds kecamatan; v8 had none) | name, email, phone, address, city/regency, district, postal, notes | Confirm final required fields per provider |
| MD-02 | `grand_total` composition & zero-shipping default | `grand_total = subtotal − discount + shipping`; shipping 0 until OQ-03 decided; promo rows inactive until OQ-06–08 | Confirm |
| MD-03 | Payment confirmation authority for manual transfer (if OQ-01 manual) | Only verified webhook OR signed service-role admin confirmation; never browser redirect | Confirm if manual |
| MD-04 | Order expiry window for `pending_payment` | Provisional 30 minutes, configurable server-side | Confirm duration & release behavior |
| MD-05 | Return request initiation (self-service vs admin-only) | Customer can request, admin approves/receives/inspects | Confirm |
| MD-06 | Return inspection criteria & condition labels | `unopened`, `opened_unworn`, `defect`, `damaged`, `other`; pass/fail; resellable flag | Confirm with OQ-09 |
| MD-07 | Partial line-item returns & purchased-qty cap | Supported via `return_items.quantity ≤ order_item.quantity − already_returned` | Confirm allowed |
| MD-08 | Restock eligibility | `inspection_result='pass'` AND resellable condition AND `restocked_quantity=0` | Confirm |
| MD-09 | Refund approval vs restock ordering | Independent: refund may be approved before goods arrive; restock only after inspection | Confirm |
| MD-10 | Cancellation vs refund stock semantics | Cancel/expire releases reservation; refund releases confirmed stock; **neither auto-increments `on_hand`** | Confirm |
| MD-11 | Order number / return number format | Server-generated unique sequence with human-readable prefix; immutable | Confirm format |
| MD-12 | SKU requirement | Nullable unique SKU if OQ-05 unconfirmed; snapshot stores `sku_snapshot` nullable | OQ-05 |
| MD-13 | Variant identity when a product has no color/size | Single explicit `Default` variant per product, never NULL variant | Confirm |
| MD-14 | Audit log integrity | Append-only trigger + redaction; hash-chain optional | Confirm tamper-evidence need |
| MD-15 | Idempotency key validation & retention | Non-null, trimmed, 8–128 chars, safe charset; unique `(user_id, idempotency_key)`; no TTL unless owner sets one | Confirm key format/TTL |
| MD-16 | Money precision and overflow bounds | `bigint` IDR; check `>= 0`; clamp max quantity and max total | Confirm limits |
| MD-17 | Image storage provider & upload limits | Object storage + `storage_key`; 5 MB; JPEG/PNG/WebP verified by magic bytes and re-encoded | OQ-11 / provider |
| MD-18 | Analytics persistence | No analytics tables in baseline; event logging separate and privacy-reviewed | Confirm scope |
| MD-19 | Last-admin / role hierarchy | `owner`, `admin`, `staff`; at least one active `owner` always | Confirm role names |
| MD-20 | Multi-admin approval for refunds/restock | Single active admin sufficient unless owner requires dual control | Confirm |

### 2.3 Explicit "do not invent" list

No invented: stock quantities, colors for Leody, measurement interpretation, defect sticker meaning, shipping fees, promo scope/stacking, payment provider, COD support, guest checkout fields, cancellation/return windows, refund approval thresholds, contact/social handles, domain/hosting, material/care text, or v8 SQL structures treated as authoritative.

---

## 3. Proposed Complete Architecture: Entities, Relationships, Constraints, State Machines

### 3.1 Architecture layers

```
Browser SPA (React/TS/Vite [VERIFIED existing] or agreed host)
   ├── public read (RLS: published catalog, active promo, published content, availability)
   ├── customer mutations via granted RPCs + own-cart RLS
   └── admin UI (authenticated; privileged actions routed through trusted backend)
                        │
Trusted Backend (service_role; holds secrets; validates webhook signatures;
                 resolves active admin actor for privileged RPCs)
                        │
PostgreSQL / Supabase public schema (fresh baseline; RLS on every table)
   ├── catalog + media + content
   ├── inventory + inventory_movements
   ├── carts + cart_items
   ├── orders + order_items + order_status_history
   ├── payments + payment_events + refunds + shipments
   ├── return_requests + return_items
   ├── promotions + promotion_rules + order_promo_applied
   ├── profiles + admin_users
   └── audit_logs (append-only)
```

### 3.2 Entity definitions [PROPOSED]

Types: `uuid` IDs, `bigint` IDR money, `integer` quantities, `timestamptz` UTC. Every table has `created_at`, and mutable tables have `updated_at`. All tables: RLS enabled, least-privilege grants.

#### Identity & Admin

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `profiles` | `id` → `auth.users(id)`, `full_name`, `phone`, `created_at`, `updated_at` | PK `id`; **no `role` column** (role removed from client-reachable profile) |
| `admin_users` | `user_id` → `auth.users(id)`, `display_name`, `role`, `is_active`, `created_by`, `created_at`, `updated_at` | PK `user_id`; `role IN ('owner','admin','staff')`; writes only via trusted service-role RPC; last-active-owner guard |

#### Catalog & Content

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `categories` | `id`, `slug`, `name`, `description`, `sort_order`, `is_active`, timestamps | `slug UNIQUE`; `sort_order >= 0` |
| `products` | `id`, `slug`, `name`, `short_description`, `description`, `base_price_idr`, `status`, `category_id`, `measurement_spec jsonb`, `is_featured`, `is_new`, `published_at`, timestamps | `slug UNIQUE`; `base_price_idr >= 0`; `status IN ('draft','published','archived')`; `category_id ON DELETE SET NULL`; `measurement_spec` stores approved labels+cm only, no invented semantics; publish requires approved data (Dahlia gated on OQ-14) |
| `product_variants` | `id`, `product_id`, `sku`, `color_name`, `size_name`, `price_override_idr`, `is_active`, `sort_order`, timestamps | `product_id ON DELETE RESTRICT`; `sku UNIQUE` (nullable until OQ-05); `price_override_idr >= 0`; `UNIQUE (product_id, normalized_color, normalized_size)` via generated/explicit columns (NULL-safe with `''` sentinel); every sellable product has at least one active variant (Default if no color/size — MD-13) |
| `product_images` | `id`, `product_id`, `variant_id NULL`, `storage_key`, `alt_text`, `sort_order`, `is_primary`, timestamps | `product_id ON DELETE RESTRICT`; `variant_id ON DELETE RESTRICT`; trigger enforces `variant.product_id = product_id`; at most one primary image per product; `alt_text NOT NULL` (empty allowed only if approved) |
| `content_blocks` | `key` (PK), `title`, `body`, `media_key`, `is_published`, `updated_by`, `updated_at` | Keys include announcement bar, hero, brand story, footer/guide (OQ-10) |

#### Inventory (authoritative stock ledger)

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `inventory` | `variant_id` → `product_variants(id)`, `quantity_on_hand integer`, `quantity_reserved integer`, `low_stock_threshold integer`, `updated_at` | PK `variant_id`; `ON DELETE RESTRICT`; `quantity_on_hand >= 0`; `quantity_reserved >= 0`; **`quantity_on_hand >= quantity_reserved`**; available = `on_hand − reserved` |
| `inventory_movements` | `id`, `variant_id`, `order_id NULL`, `return_item_id NULL`, `movement_type`, `delta_on_hand int`, `delta_reserved int`, `actor_user_id NULL`, `idempotency_key text`, `note`, `created_at` | `variant_id ON DELETE RESTRICT`; `movement_type IN ('initial','adjustment','reserve','unreserve','sale_confirm','return_restock')`; **`idempotency_key UNIQUE NOT NULL`** (covers double restock, double confirm, duplicate reserve); append-only |

#### Cart

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `carts` | `id`, `user_id NULL` → `profiles(id)`, `anonymous_token NULL`, `status`, timestamps | Exactly one of `user_id`/`anonymous_token` (`CHECK`); `status IN ('active','converted','abandoned')`; one active cart per `user_id` (partial unique) |
| `cart_items` | `id`, `cart_id`, `variant_id`, `quantity`, `created_at`, `updated_at` | `cart_id ON DELETE CASCADE`; `variant_id ON DELETE RESTRICT`; `quantity > 0`; `UNIQUE (cart_id, variant_id)` |

#### Orders

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `orders` | `id`, `order_number text`, `user_id NOT NULL` → `profiles(id)`, `idempotency_key text NOT NULL`, customer/shipping snapshot fields, `currency='IDR'`, `subtotal_idr`, `discount_total_idr`, `shipping_total_idr`, `grand_total_idr`, `order_status`, `payment_status`, `placed_at`, `paid_at`, `cancelled_at`, `completed_at`, timestamps | `order_number UNIQUE`; **`UNIQUE (user_id, idempotency_key)`**; key 8–128 safe chars; `discount_total_idr >= 0 AND <= subtotal_idr`; `shipping_total_idr >= 0`; **`grand_total_idr = subtotal_idr − discount_total_idr + shipping_total_idr`**; `order_status` and `payment_status` CHECK sets; `user_id ON DELETE RESTRICT` |
| `order_items` | `id`, `order_id`, `product_id`, `variant_id`, snapshots (`product_name_snapshot`, `sku_snapshot`, `color_snapshot`, `size_snapshot`, `unit_price_idr`), `quantity`, `line_subtotal_idr`, `discount_allocation_idr`, `stock_status`, `created_at` | `order_id ON DELETE RESTRICT`; `product_id`/`variant_id ON DELETE RESTRICT` (no SET NULL — preserves auditability); `line_subtotal_idr = unit_price_idr × quantity`; `stock_status IN ('reserved','confirmed','released')`; `UNIQUE (order_id, variant_id)` [PROPOSED]; returned quantities derived from `return_items` with cap check, not a mutable counter |
| `order_status_history` | `id`, `order_id`, `from_status`, `to_status`, `actor_user_id NULL`, `actor_type`, `note`, `created_at` | `actor_type IN ('customer','admin','system','provider')`; append-only trigger |

#### Payments, Refunds, Shipments

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `payments` | `id`, `order_id`, `provider`, `provider_reference`, `amount_idr`, `status`, `paid_at`, `raw_event_id`, timestamps | `order_id ON DELETE RESTRICT`; `status IN ('pending','paid','failed','expired','refunded','partially_refunded')`; **`UNIQUE (provider, raw_event_id)`** (where non-null) |
| `payment_events` | `id`, `provider`, `event_id`, `event_type`, `payload_redacted jsonb`, `signature_verified_at`, `processed_at`, `created_at` | **`UNIQUE (provider, event_id)`**; raw sensitive payload never stored |
| `refunds` | `id`, `order_id`, `payment_id`, `amount_idr`, `status`, `reason`, `approved_by`, `approved_at`, `provider_reference`, timestamps | `status IN ('requested','approved','rejected','processing','succeeded','failed')`; approval is a separate action from restock; total approved refund ≤ `payments.amount_idr` |
| `shipments` | `id`, `order_id`, `courier`, `service`, `tracking_number`, `status`, `shipping_cost_idr`, `shipped_at`, `delivered_at`, timestamps | `status IN ('pending','packed','shipped','delivered','returned','lost')`; manual entry supported if OQ-03 approves |

#### Returns & Restocking (item-level, inspection-gated)

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `return_requests` | `id`, `return_number UNIQUE`, `order_id`, `user_id`, `status`, `reason`, `requested_at`, `approved_by`, `approved_at`, `received_at`, `inspected_by`, `inspected_at`, `inspection_notes`, timestamps | `order_id ON DELETE RESTRICT`; `status IN ('requested','approved','rejected','received','inspection_pending','inspected','closed','cancelled')` |
| `return_items` | `id`, `return_request_id`, `order_item_id`, `quantity`, `item_condition`, `inspection_result`, `resellable boolean`, `inspector_user_id`, `inspected_at`, `restock_status`, `restocked_quantity`, `restocked_at`, `restock_movement_id`, `note` | `quantity > 0`; `item_condition IN ('unopened','opened_unworn','defect','damaged','other')`; `inspection_result IN ('pending','pass','fail')`; `restock_status IN ('pending_restock','restocked','not_restockable')`; `UNIQUE (return_request_id, order_item_id)`; `restock_status='restocked'` ⇒ `restocked_quantity = quantity` and `inspector_user_id IS NOT NULL` and `inspected_at IS NOT NULL`; **cap:** `Σ return_items.quantity ≤ order_items.quantity` enforced in RPC under row lock |

#### Promotions

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `promotions` | `id`, `name`, `type`, `is_active DEFAULT false`, `starts_at`, `ends_at`, `config jsonb`, timestamps | `is_active=false` by default; **no seeded active promo** until OQ-06/07/08 decided |
| `promotion_rules` | `id`, `promotion_id`, `min_quantity`, `discount_amount_idr`, `discount_pct`, timestamps | `min_quantity > 0`; at most one discount expression per rule |
| `order_promo_applied` | `order_id`, `promotion_id`, `discount_amount_idr`, `calculation_note` | PK `(order_id, promotion_id)`; makes server-side discount auditable |

#### Audit

| Table | Columns | Key constraints |
|-------|---------|-----------------|
| `audit_logs` | `id`, `actor_user_id NULL`, `actor_role`, `action`, `entity_type`, `entity_id`, `old_value jsonb`, `new_value jsonb`, `request_id`, `ip_address inet`, `created_at` | Append-only trigger (block UPDATE/DELETE); redaction of PII/tokens; admin/service-role read only |

### 3.3 Relationship map

```
auth.users ──1:1── profiles ──1:N── orders ──1:N── order_items ──1:N── return_items
     │                 │            ├──1:N── order_status_history      │
     └──1:1── admin_users            ├──1:N── payments ──1:N── payment_events
                                     ├──1:N── refunds                  │
categories ──1:N── products          └──1:N── shipments      return_requests ──N:1── orders
products ──1:N── product_variants ──1:1── inventory ──1:N── inventory_movements
products ──1:N── product_images (variant_id → product_variants, same product)
products ──1:N── cart_items ──N:1── carts (user_id OR anonymous_token)
promotions ──1:N── promotion_rules; promotions ──1:N── order_promo_applied
```

All FK delete actions are `RESTRICT` for transactional/historical entities; only `cart_items` cascades from `carts`, and `categories` uses `SET NULL` on `products`. No hard deletes of order-, inventory-, or audit-referenced rows.

### 3.4 State machines [PROPOSED]

**Product:** `draft → published → archived`; `archived → published` only after re-validation; `published → draft` disallowed while active carts/orders reference it (otherwise archive). No physical delete.

**Order:**

```
pending_payment ──(paid webhook)──▶ paid ──▶ processing ──▶ shipped ──▶ completed
       │                             │           │            │            │
       └─(cancel/expire)──▶ cancelled │           │            │            └─(approved return/refund)─▶ refunded
                                      └─(refund)──┴────────────┴──(refund)─▶ refunded
```

Allowed transitions enforced by RPC/trigger + `order_status_history`: `pending_payment→paid|cancelled`; `paid→processing|cancelled|refunded`; `processing→shipped|cancelled|refunded`; `shipped→completed|refunded`; `completed→refunded`; `cancelled`, `refunded` terminal. Exactly one active transition per call; no direct browser-supplied status.

**Payment:** `unpaid → pending → paid | failed | expired`; `paid → partially_refunded | refunded`. Only verified webhook (or explicitly authorized manual confirmation if OQ-01 manual) may set `paid`. Browser success redirect never changes payment status.

**Order item stock status:** `reserved → confirmed` (payment paid); `reserved → released` (cancel/expire/failed); `confirmed → released` (approved refund/return). `released` is terminal for that reservation; **`released` never implies physical restock**.

**Return request:** `requested → approved → received → inspection_pending → inspected → closed`, with `requested → rejected|cancelled` and `approved → cancelled`. `inspected` reached only when every `return_items` row has a recorded inspection result.

**Return item:** `pending_inspection → pass → pending_restock → restocked` OR `pending_inspection → fail → not_restockable`. `restocked` requires `inspection_result='pass'`, `resellable=true`, `inspector_user_id`, `inspected_at`, `restocked_quantity = quantity`, and a unique `inventory_movements.idempotency_key`.

**Refund:** `requested → approved | rejected`; `approved → processing → succeeded | failed`. **Independent of restock** — a refund can be approved before goods are received; restocking happens only after physical receipt and inspection.

### 3.5 Pricing algorithm (server-authoritative)

1. Validate `idempotency_key` and caller `auth.uid()`; acquire idempotency advisory lock; return existing order if the key already exists for this user.
2. Read cart lines (or explicit variant lines), lock `product_variants` and `inventory` in **ascending `variant_id` order** (deadlock avoidance); verify active variant + published product + `available = on_hand − reserved ≥ qty`.
3. Compute `unit_price_idr = COALESCE(price_override_idr, base_price_idr)` from DB; never trust client prices.
4. `line_subtotal_idr = unit_price_idr × quantity`; `subtotal_idr = Σ line_subtotal_idr`.
5. If owner-approved active promotion exists, compute discount by the approved rule (OQ-06/07/08); otherwise `discount_total_idr = 0`. Record `order_promo_applied`.
6. `shipping_total_idr = 0` until OQ-03 decides otherwise; `grand_total_idr = subtotal − discount + shipping`.
7. Insert `orders`, `order_items` (snapshots), `inventory_movements` (`reserve`, unique idempotency key), `order_status_history`; increment `quantity_reserved`; mark cart `converted`. All in one transaction.

### 3.6 Conceptual RPC inventory (signatures only — NO SQL)

| RPC | Caller | Atomic responsibilities |
|-----|--------|-------------------------|
| `create_order(lines, shipping, idempotency_key)` | `authenticated` | Steps §3.5; idempotent by `(user_id, key)` |
| `merge_anonymous_cart(items)` | `authenticated` | Merge localStorage cart into active user cart, validate variants/stock, deduplicate quantities |
| `request_return(order_id, lines, reason)` | `authenticated` (if MD-05) | Validate delivered/completed order, purchased-qty cap, insert `return_requests` + `return_items` |
| `confirm_payment(provider, event_id, verified_payload)` | `service_role` only | Replay guard `payment_events(provider,event_id)`, update `payments`, set `paid`, confirm order, `confirm_order_stock` |
| `confirm_order_stock(order_id)` | `service_role` only | `reserved → confirmed`: `reserved -= q`, `on_hand -= q`, movement `sale_confirm`, idempotent via movement key |
| `release_order_stock(order_id, reason)` | `service_role` only | Cancel/expire (`reserved → released`) or refund (`confirmed → released`): `reserved -= q`; **no `on_hand` increase** |
| `approve_refund(order_id, amount, actor_admin_id)` | `service_role` + active admin | Authorize, insert `refunds` approved, trigger release path if approved by policy |
| `inspect_return_item(return_item_id, condition, result, resellable, inspector_admin_id)` | `service_role` + active admin | Record inspection, inspector, timestamp; set `restock_status` to `pending_restock` or `not_restockable` |
| `restock_returned_items(return_id_or_item_id, actor_admin_id)` | `service_role` + active admin | Lock `return_items → inventory`; require inspected + pass + resellable + not restocked; `on_hand += q`; unique movement key; audit |
| `adjust_inventory(variant_id, delta, reason, actor_admin_id)` | `service_role` + active admin | Audited stock correction with movement key, invariant checks |
| `set_user_role` / `deactivate_user` | `service_role` + active admin | Advisory lock + last-active-owner protection + audit |
| `manage_promotion` / `manage_catalog` / `manage_content` | `service_role` + active admin or RLS admin for catalog/content | Validated admin mutations + audit |

**Lock order (must be uniform to avoid deadlocks):** `admin_users` → `orders`/`return_requests`/`return_items` → `order_items` → `inventory` → `inventory_movements`. For `create_order`, lock `product_variants`/`inventory` ordered by `variant_id ASC`. Idempotency advisory locks use dedicated namespaced keys (not v8's seed). Every RPC runs in one transaction (no internal `COMMIT`).

---

## 4. Cross-Cutting Mechanics

### 4.1 RLS and authorization

- **Every table in `public` has RLS enabled**; `REVOKE ALL ON SCHEMA public FROM PUBLIC, anon, authenticated;` then minimal `GRANT USAGE`.
- **Public read:** active `categories`; `products WHERE status='published'` and approved data; active `product_variants` of published products; `product_images` of published products; `promotions` active in window (**none active by default**); `content_blocks WHERE is_published=true`; availability only through bounded `get_inventory_availability(variant_id, boolean)` returning boolean/limited availability, **never raw `on_hand`/`reserved` counts and never granted to `service_role` unnecessarily**.
- **Customer read:** own `profiles`, own `carts`/`cart_items`, own `orders`/`order_items`/`order_status_history`/`payments`/`shipments`/`return_requests`/`return_items`; no direct read of `admin_users`, `audit_logs`, `payment_events`, `inventory`, `inventory_movements`, `refunds` (except own return/refund status if approved).
- **Customer write:** only own active `carts`/`cart_items` and granted RPCs (`create_order`, `merge_anonymous_cart`, `request_return` if enabled). No direct writes to orders, order items, payments, inventory, or status history.
- **Admin identity:** `admin_users` membership with `is_active=true`, checked by `is_admin()` `SECURITY DEFINER` with `SET search_path = ''` and schema-qualified objects. **Never trust `profiles.role` or `auth.users.raw_user_meta_data`.**
- **Privileged RPC boundary:** `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon, authenticated; GRANT EXECUTE ... TO service_role;` plus **explicit in-function authorization** (`auth.role()='service_role'` and/or active `admin_users` actor verification). Functions still verify authorization even if called by `service_role` (defense in depth; `service_role` bypasses RLS).
- **SECURITY DEFINER discipline:** every definer function sets `SET search_path = ''` (empty), qualifies all tables/functions as `public.*`, and sets `STABLE`/`VOLATILE` correctly. `SECURITY INVOKER` by default everywhere else.
- **Last-admin protection:** advisory transaction lock + count of active `owner` rows; cannot deactivate/demote the last active owner; cannot remove own active owner status.
- **Webhook authorization:** server verifies provider signature and timestamp before calling `confirm_payment`; `payment_events(provider,event_id)` unique constraint rejects replays; service-role key never shipped to browser.

### 4.2 Concurrency and idempotency

- **Order creation:** mandatory `(user_id, idempotency_key)` unique with `NOT NULL`, validated key format, `pg_advisory_xact_lock` on a namespaced hash of `(user_id, key)` **before** reading existing order; concurrent duplicate calls serialize and the second returns the first order. Unique constraint is the final backstop.
- **Stock:** `SELECT ... FOR UPDATE` on `inventory` rows in sorted `variant_id` order; invariant `quantity_on_hand >= quantity_reserved` checked after every mutation; unique `inventory_movements.idempotency_key` prevents double reserve/confirm/restock/adjust.
- **Webhook:** `UNIQUE(provider, event_id)` on `payment_events` and `UNIQUE(provider, raw_event_id)` on `payments`; out-of-order/duplicate events handled deterministically (terminal states never regress).
- **Return cap:** `order_items` locked `FOR UPDATE` before summing `return_items` quantities; cap enforced in RPC + database trigger as backstop.
- **Restock:** `return_items FOR UPDATE` first, then `inventory FOR UPDATE`; unique movement key `'return_restock:' || return_item_id`; second concurrent call observes `restock_status='restocked'` and is a no-op (or cleanly rejected), never double-increments `on_hand`.

### 4.3 Payments

- Provider-agnostic boundary [VERIFIED from architecture.md]; OQ-01 blocks choosing concrete provider.
- `pending_payment` order reserves stock; payment intent created by trusted backend; browser displays official instructions/redirect only.
- Verified webhook → `confirm_payment` → `payments.paid` + `orders.paid` + `confirm_order_stock` atomically.
- Failure/expiry → `payment_status=failed|expired`, `order_status=cancelled`, `release_order_stock` (reserved released; `on_hand` unchanged).
- Manual transfer (if OQ-01 chooses it) must require an explicit signed service-role admin confirmation with actor audit; never client-side "I paid" button.

### 4.4 Inventory lifecycle

```
create_order      : reserved += q                      (on_hand unchanged; stock_status='reserved')
payment confirmed : reserved -= q; on_hand -= q        (stock_status='confirmed')
cancel / expire   : reserved -= q                      (stock_status='reserved'→'released'; on_hand unchanged)
refund approved   : (no reserved left)                 (stock_status='confirmed'→'released'; on_hand unchanged)
return inspected pass + restock : on_hand += q         (inventory_movements unique key; audit)
admin adjustment  : on_hand += delta (or reserved)     (audited, reason required)
```

Every step writes `inventory_movements` with a deterministic unique idempotency key.

### 4.5 Returns, refunds, and restocking

- Return is **item-level**, capped by `order_items.quantity` minus previously accepted return quantities, with condition and inspection fields.
- **Refund approval ≠ restocking.** Financial approval is recorded in `refunds`; physical inventory increases **only** through `restock_returned_items()` after receipt and inspection with `inspection_result='pass'` and `resellable=true`, once per `return_item_id`, with inspector ID and timestamp.
- Cancelled/expired orders (never shipped) and failed inspections **never** enter the restock path.
- Full audit trail links `return_requests → return_items → order_items → inventory_movements → audit_logs`.

### 4.6 Audit trail and security posture

- Append-only `audit_logs` for admin role changes, catalog price/status changes, inventory adjustments, promo activation, order status transitions, payment confirmation, refund approval, return inspection, and restocking.
- Redact secrets/PII in `audit_logs.new_value` and `payment_events.payload_redacted`; no password/token logging.
- No hardcoded secrets; secrets only in environment variables / hosting secret manager; no secrets in browser bundle or repository.
- Rate limiting on login, checkout, and webhook endpoints; server-side input validation and output encoding; safe image upload validation (content-derived MIME, size/pixel limits, re-encode, server-generated names, `nosniff`).
- Preflight safety: migration must fail loudly if `public` contains unexpected application tables; no `IF NOT EXISTS` masking drift.

---

## 5. Explicit Assumptions

### 5.1 Confirmed decisions [DECISION] (carried from prior owner approvals)

1. Inventory per variant (color + size).
2. Customer authentication before checkout; anonymous `localStorage` carts merged after login.
3. Separate customer/admin roles; admin assignment trusted, not client-controlled.
4. Server-side pricing, discount, stock, and order creation; snapshots on order items.
5. Trusted backend/webhook payment verification.
6. Atomic, concurrency-safe stock; mandatory `(user_id, idempotency_key)` order idempotency.
7. Item-level partial returns, inspection-gated restocking, refund approval distinct from restock, duplicate-restock prevention, full audit, enforced state machines.
8. Promo rows inactive by default; shipping fee 0 unless owner decides otherwise.

### 5.2 Provisional design assumptions [PROPOSED — pending owner approval, NOT yet decided]

- A1: Supabase PostgreSQL with Supabase Auth (`auth.users`) and `service_role` trusted backend.
- A2: `orders.user_id NOT NULL` (guest checkout excluded until OQ-02 explicitly says otherwise).
- A3: `grand_total = subtotal − discount + shipping`, with shipping `0` until OQ-03 and discount `0` until OQ-06/07/08 are decided.
- A4: `quantity_on_hand` includes `quantity_reserved`; available = `on_hand − reserved`.
- A5: One order line per variant (`UNIQUE(order_id, variant_id)`).
- A6: `pending_payment` expiry is 30 minutes (configurable server-side).
- A7: Every sellable product has at least one active variant, using an explicit `Default` variant when color/size do not apply.
- A8: Admin roles `owner`/`admin`/`staff`; single active admin approval sufficient for refund/restock.
- A9: Return items use `unopened|opened_unworn|defect|damaged|other` conditions; `pass` + `resellable` required for restock.
- A10: `audit_logs` is append-only via trigger, without hash chaining.

### 5.3 Explicitly NOT assumed [UNKNOWN / OQ]

- No payment provider, COD support, or payment confirmation mechanism (OQ-01).
- No guest checkout schema (OQ-02 pending reconciliation with A2).
- No shipping provider, rate table, or fee (OQ-03).
- No SKU format/requirement (OQ-05).
- No promo scope, defect eligibility, stacking, or activation (OQ-06/07/08).
- No cancellation/return/refund window or policy (OQ-09).
- No contact/social data (OQ-10), domain/hosting (OQ-11), extra color photos (OQ-12).
- No measurement interpretation (OQ-13), no Dahlia verification (OQ-14), no Leody colors (OQ-15).
- No existing v8 tables, columns, functions, policies, or sequence objects are assumed present.

---

## 6. Review Gate — What Is Needed Before Any SQL

**No SQL will be generated, executed, or applied until the owner reviews this architecture and answers the blocking decisions below.**

Blocking decisions (highest impact on schema shape):
1. **OQ-02 / A2:** Confirm mandatory customer account (keeps `orders.user_id NOT NULL` + `(user_id, idempotency_key)`), or specify guest checkout (requires a new identity/idempotency design).
2. **OQ-01 / MD-03:** Payment method/provider and whether manual-transfer confirmation is allowed.
3. **OQ-03 / A3:** Shipping fee source; confirm starting `shipping_total = 0`.
4. **OQ-05 / MD-12:** SKUs required? If yes, who assigns format?
5. **OQ-06, OQ-07, OQ-08:** Promo unit-count vs distinct SKU, cross-product scope, defect eligibility, stacking, and defect sticker meaning. Confirm promos remain inactive by default.
6. **OQ-09 / MD-05–MD-10:** Cancellation, return, partial-return, inspection, and refund policy; confirm refund approval is separate from restock and that only inspected resellable goods restock.
7. **MD-01, MD-04, MD-13, MD-14, MD-19, MD-20:** Final checkout fields, order expiry, Default variant rule, audit integrity, role names, approval threshold.
8. **A1:** Confirm Supabase Postgres/Auth + trusted backend with `service_role` as the target platform.

Non-blocking for schema (can be decided later): OQ-10, OQ-11, OQ-12, OQ-13, OQ-14, OQ-15, MD-17, MD-18 — though OQ-13/14/15 gate which catalog rows may be `published`.

**Verification note:** No tests, lint, build, SQL execution, or Supabase connection were performed in preparing this document. The remote `public` schema state remains unverified; a read-only preflight check is required before implementation begins.

**Deliverable after approval:** one new, standalone fresh-baseline migration artifact (written to a new file only; existing project files and v8 untouched), with no claims of being a v8 continuation or correction, and SQL execution only under separate explicit authorization.
