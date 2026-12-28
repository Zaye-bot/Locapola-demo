-- LOCAPOLA — Fresh Baseline, Migration 01: Core Catalog, Inventory, Identity, Audit
-- Project: yfuaeebzpujijttgvsas (Locapola)
-- Scope: foundation tables that do NOT depend on unresolved business decisions
--        (payment, shipping, promotions, returns, guest checkout).
-- Source design: docs/LOCAPOLA_FRESH_BASELINE_DESIGN.md (sections 3.2, 4.1)
-- Applied: 2026-12-28

-- ---------------------------------------------------------------------------
-- 0. Schema privilege baseline
-- ---------------------------------------------------------------------------
revoke all on schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;

-- Objects created later by this migration role stay private unless explicitly granted.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_row_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Table %.% is append-only; % is not allowed',
    tg_table_schema, tg_table_name, tg_op
    using errcode = '55000';
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.prevent_row_mutation() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Identity & admin
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null check (length(btrim(display_name)) > 0),
  role text not null check (role in ('owner', 'admin', 'staff')),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Catalog & content
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug = lower(btrim(slug)) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) > 0),
  description text,
  sort_order integer not null default 0 check (sort_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug = lower(btrim(slug)) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) > 0),
  short_description text,
  description text,
  base_price_idr bigint not null check (base_price_idr >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  category_id uuid references public.categories(id) on delete set null,
  measurement_spec jsonb not null default '{}'::jsonb check (jsonb_typeof(measurement_spec) = 'object'),
  is_featured boolean not null default false,
  is_new boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  sku text unique check (sku is null or length(btrim(sku)) > 0),
  color_name text not null default '',
  size_name text not null default '',
  normalized_color text generated always as (lower(btrim(color_name))) stored,
  normalized_size text generated always as (lower(btrim(size_name))) stored,
  price_override_idr bigint check (price_override_idr >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, normalized_color, normalized_size),
  unique (id, product_id)
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  variant_id uuid,
  storage_key text not null check (length(btrim(storage_key)) > 0),
  alt_text text not null default '',
  sort_order integer not null default 0 check (sort_order >= 0),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_images_variant_same_product_fk
    foreign key (variant_id, product_id)
    references public.product_variants(id, product_id) on delete restrict
);

-- At most one primary image per product.
create unique index product_images_one_primary_per_product
  on public.product_images (product_id)
  where is_primary;

create table public.content_blocks (
  key text primary key check (key ~ '^[a-z0-9_.-]+$'),
  title text not null default '',
  body text not null default '',
  media_key text,
  is_published boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. Inventory (authoritative stock ledger)
-- ---------------------------------------------------------------------------
create table public.inventory (
  variant_id uuid primary key references public.product_variants(id) on delete restrict,
  quantity_on_hand integer not null default 0 check (quantity_on_hand >= 0),
  quantity_reserved integer not null default 0 check (quantity_reserved >= 0),
  low_stock_threshold integer not null default 0 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now(),
  check (quantity_on_hand >= quantity_reserved)
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  movement_type text not null check (movement_type in (
    'initial', 'adjustment', 'reserve', 'unreserve', 'sale_confirm', 'return_restock'
  )),
  delta_on_hand integer not null,
  delta_reserved integer not null,
  actor_user_id uuid references auth.users(id) on delete set null,
  idempotency_key text not null unique check (length(btrim(idempotency_key)) > 0),
  note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. Audit
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_role text,
  action text not null check (length(btrim(action)) > 0),
  entity_type text not null check (length(btrim(entity_type)) > 0),
  entity_id text,
  old_value jsonb,
  new_value jsonb,
  request_id text,
  ip_address inet,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. Indexes
-- ---------------------------------------------------------------------------
create index products_category_id_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create index product_variants_product_id_idx on public.product_variants (product_id);
create index product_images_product_id_idx on public.product_images (product_id);
create index product_images_variant_id_idx on public.product_images (variant_id);
create index inventory_movements_variant_created_idx on public.inventory_movements (variant_id, created_at desc);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- 7. Triggers
-- ---------------------------------------------------------------------------
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger admin_users_set_updated_at
  before update on public.admin_users
  for each row execute function public.set_updated_at();

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger product_variants_set_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

create trigger product_images_set_updated_at
  before update on public.product_images
  for each row execute function public.set_updated_at();

create trigger content_blocks_set_updated_at
  before update on public.content_blocks
  for each row execute function public.set_updated_at();

create trigger inventory_set_updated_at
  before update on public.inventory
  for each row execute function public.set_updated_at();

-- Append-only ledgers: updates and deletes are rejected for every role.
create trigger inventory_movements_no_update_delete
  before update or delete on public.inventory_movements
  for each row execute function public.prevent_row_mutation();

create trigger audit_logs_no_update_delete
  before update or delete on public.audit_logs
  for each row execute function public.prevent_row_mutation();

-- ---------------------------------------------------------------------------
-- 8. Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.content_blocks enable row level security;
alter table public.inventory enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.audit_logs enable row level security;

-- Customer: own profile only.
create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Storefront: published/active rows only.
create policy categories_public_read on public.categories
  for select to anon, authenticated
  using (is_active = true);

create policy products_public_read on public.products
  for select to anon, authenticated
  using (status = 'published');

create policy product_variants_public_read on public.product_variants
  for select to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1
      from public.products p
      where p.id = product_variants.product_id
        and p.status = 'published'
    )
  );

create policy product_images_public_read on public.product_images
  for select to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_images.product_id
        and p.status = 'published'
    )
  );

create policy content_blocks_public_read on public.content_blocks
  for select to anon, authenticated
  using (is_published = true);

-- admin_users, inventory, inventory_movements, audit_logs: no client policies.
-- Access is intentionally limited to the trusted service_role backend.

-- ---------------------------------------------------------------------------
-- 9. Privileges (least privilege)
-- ---------------------------------------------------------------------------
revoke all on table
  public.profiles,
  public.admin_users,
  public.categories,
  public.products,
  public.product_variants,
  public.product_images,
  public.content_blocks,
  public.inventory,
  public.inventory_movements,
  public.audit_logs
from public, anon, authenticated;

-- Customer-owned profile rows (limited by RLS policies above).
grant select, insert, update on table public.profiles to authenticated;

-- Public storefront reads (limited by RLS policies above).
grant select on table
  public.categories,
  public.products,
  public.product_variants,
  public.product_images,
  public.content_blocks
to anon, authenticated;

-- Trusted backend (service_role bypasses RLS; never ship this key to the browser).
grant all on table
  public.profiles,
  public.admin_users,
  public.categories,
  public.products,
  public.product_variants,
  public.product_images,
  public.content_blocks,
  public.inventory,
  public.inventory_movements,
  public.audit_logs
to service_role;
