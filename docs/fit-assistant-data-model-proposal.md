# Fit Assistant: data integration proposal

## Current repository evidence

- No Supabase client dependency or client initialization was found.
- No migration directory or checked-in SQL schema was found.
- `src/data/catalog.ts` is the current storefront catalogue and stores size data as display strings.
- Admin data access is the in-memory `DEMO` adapter in `src/admin/lib/service.ts`.
- The storefront and admin therefore do not currently have a durable product-size source of truth.

No database changes were run. This document is a proposal, not an approved migration.

## Proposed product measurement model

Align foreign keys with the actual product and variant tables after schema access is provided.

### `product_fit_sizes`

| Field | Type | Purpose |
| --- | --- | --- |
| `id` | UUID primary key | Stable size-row identity |
| `product_id` | Existing product PK | Product owner |
| `variant_id` | Existing variant PK, nullable | Optional color/variant-specific sizing |
| `size_label` | text | Store label such as `S/M` or `One Size` |
| `measurement_source` | text | Catalogue, supplier, or physical sample |
| `verification_status` | enum/text check | `unverified` / `verified` |
| `enabled` | boolean | Explicitly allow use by the recommendation engine |
| `created_at`, `updated_at` | timestamptz | Audit timestamps |

### `product_fit_measurements`

| Field | Type | Purpose |
| --- | --- | --- |
| `id` | UUID primary key | Measurement identity |
| `fit_size_id` | FK to `product_fit_sizes` | Parent size |
| `measurement_type` | constrained text | bust, waist, hips, length, sleeve, shoulder, armhole, inseam |
| `minimum_value`, `maximum_value` | numeric | Point measurement or explicitly supplied interval |
| `unit` | constrained text | `cm` for this MVP |
| `measurement_basis` | constrained text | Actual garment measurement vs wearer/body-fit range |
| `measurement_notes` | text, nullable | Source caveats and measurement method |
| `created_at`, `updated_at` | timestamptz | Audit timestamps |

Constraints should reject non-positive values, `maximum_value < minimum_value`, unsupported units, and duplicate measurement types per fit-size row.

## Optional saved body profiles

Do not store body measurements unless a signed-in customer explicitly opts in.
If introduced, use a separate `fit_profiles` table with `user_id` referencing
`auth.users(id)` and body fields kept out of logs and analytics. Enable RLS and
grant authenticated users only the operations needed by the UI; each SELECT,
INSERT, UPDATE, and DELETE policy must bind `user_id` to `(select auth.uid())`.
For UPDATE, enforce ownership in both `USING` and `WITH CHECK`. Customer profile
access must not be conflated with admin product-measurement writes.

Product size data is not private customer data. Its read policy can allow the
storefront to read enabled public rows; writes should go through an authorized
admin/server boundary, not a client-trusted role field. Confirm the existing
admin authorization model before adding policies.

## Integration gate

Before creating a migration or Supabase adapter, provide or approve:

1. Existing product/variant schema and primary-key types.
2. Current RLS policies and grants for catalogue tables.
3. The trusted admin authorization path.
4. Confirmation whether existing catalogue measurements are actual garment measurements and which source/verification state they have.

Until then, customer recommendations use a clearly marked in-memory catalogue fixture, and admin edits are session-only `DEMO` changes.
