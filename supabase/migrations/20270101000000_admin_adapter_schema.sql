-- Supabase adapter for the complete admin data service.
-- This migration is additive: existing catalog, checkout, and guest-order
-- policies are retained unless an admin-specific policy with the same name is
-- explicitly replaced below.

alter table public.admin_users add column if not exists email text;
alter table public.admin_users add column if not exists last_login_at timestamp with time zone;
update public.admin_users au
set email = u.email
from auth.users u
where u.id = au.user_id and au.email is null;

alter table public.audit_logs add column if not exists actor_name text;
alter table public.audit_logs add column if not exists summary text;
alter table public.inventory_movements add column if not exists actor_name text;
alter table public.inventory_movements add column if not exists actor_role text;
alter table public.inventory_movements add column if not exists before_stock integer;
alter table public.inventory_movements add column if not exists after_stock integer;
alter table public.inventory_movements add column if not exists reason text;
alter table public.inventory_movements add column if not exists reference_type text;
alter table public.inventory_movements add column if not exists reference_id text;

-- Keep the original payment_status as the source of truth for payment. The
-- new order_status is the fulfillment state used by the admin UI.
alter table public.orders add column if not exists order_status text;
alter table public.orders add column if not exists shipping_status text;
alter table public.orders add column if not exists tracking_number text;
alter table public.orders add column if not exists notes text;
update public.orders
set order_status = case
  when upper(payment_status) in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED') then 'Paid'
  else 'Pending Payment'
end
where order_status is null;
alter table public.orders alter column order_status set default 'Pending Payment';
alter table public.orders alter column order_status set not null;
update public.orders set shipping_status = 'Not Shipped' where shipping_status is null;
alter table public.orders alter column shipping_status set default 'Not Shipped';
alter table public.orders alter column shipping_status set not null;
alter table public.content_blocks add column if not exists updated_by_name text;

create table if not exists public.return_cases (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  order_number text not null,
  customer_name text not null,
  reason text not null default '',
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  requested_at timestamp with time zone not null default now(),
  inspection_status text not null default 'Pending' check (inspection_status in ('Pending', 'Approved', 'Rejected')),
  inspection_note text,
  inspected_by uuid references auth.users(id) on delete set null,
  inspected_by_name text,
  inspected_at timestamp with time zone,
  restocked boolean not null default false,
  restocked_at timestamp with time zone,
  refund_status text not null default 'None' check (refund_status in ('None', 'Pending', 'Refunded')),
  refund_reference text,
  refunded_at timestamp with time zone,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'Locapola',
  support_email text not null default '',
  support_phone text not null default '',
  currency text not null default 'IDR' check (currency = 'IDR'),
  low_stock_threshold integer not null default 5 check (low_stock_threshold between 0 and 1000),
  promotion_module_enabled boolean not null default false,
  payment_gateway_integrated boolean not null default false,
  shipping_provider_integrated boolean not null default false,
  updated_at timestamp with time zone not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  updated_by_name text not null default 'System'
);

create table if not exists public.shipping_methods (
  id text primary key,
  name text not null,
  estimated_days text not null default '-',
  note text not null default '',
  integrated boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.product_fit_assistant (
  product_id uuid primary key references public.products(id) on delete cascade,
  category text not null check (category in ('tops', 'tunic', 'pants', 'oneset')),
  enabled boolean not null default false,
  sizes jsonb not null default '[]'::jsonb check (jsonb_typeof(sizes) = 'array'),
  updated_by uuid references auth.users(id) on delete set null,
  updated_by_name text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

insert into public.shipping_methods (id, name, estimated_days, note, integrated, sort_order)
values
  ('jne', 'JNE', '-', 'Belum terintegrasi; status dan resi dicatat manual.', false, 1),
  ('pos', 'POS Indonesia', '-', 'Belum terintegrasi; status dan resi dicatat manual.', false, 2),
  ('tiki', 'TIKI', '-', 'Belum terintegrasi; status dan resi dicatat manual.', false, 3)
on conflict (id) do nothing;

create index if not exists orders_admin_created_idx on public.orders(created_at desc);
create index if not exists orders_admin_status_idx on public.orders(order_status);
create index if not exists orders_admin_shipping_idx on public.orders(shipping_status);
create index if not exists return_cases_requested_idx on public.return_cases(requested_at desc);
create index if not exists inventory_movements_created_idx on public.inventory_movements(created_at desc);
create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);
create index if not exists inventory_movements_reference_idx
  on public.inventory_movements(reference_type, reference_id, variant_id);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'orders_order_status_check' and conrelid = 'public.orders'::regclass) then
    alter table public.orders add constraint orders_order_status_check
      check (order_status in ('Pending Payment', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Completed', 'Cancellation Requested', 'Cancelled', 'Return Requested', 'Returned', 'Refunded'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'orders_shipping_status_check' and conrelid = 'public.orders'::regclass) then
    alter table public.orders add constraint orders_shipping_status_check
      check (shipping_status in ('Not Shipped', 'Packed', 'Shipped', 'Delivered'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'inventory_movements_reason_check' and conrelid = 'public.inventory_movements'::regclass) then
    alter table public.inventory_movements add constraint inventory_movements_reason_check
      check (reason is null or reason in ('Initial stock', 'Manual adjustment', 'Order reserved', 'Order cancelled', 'Return received', 'Damaged', 'Restock', 'Correction'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'inventory_movements_reference_type_check' and conrelid = 'public.inventory_movements'::regclass) then
    alter table public.inventory_movements add constraint inventory_movements_reference_type_check
      check (reference_type is null or reference_type in ('manual', 'order', 'return', 'system'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'inventory_movements_actor_role_check' and conrelid = 'public.inventory_movements'::regclass) then
    alter table public.inventory_movements add constraint inventory_movements_actor_role_check
      check (actor_role is null or actor_role in ('owner', 'admin', 'staff', 'system'));
  end if;
end $$;

-- These helpers are SECURITY DEFINER so RLS cannot recursively query
-- admin_users while evaluating a policy. They never accept a user id from the
-- browser; auth.uid() is the only identity source.
create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1 from public.admin_users au
    where au.user_id = (select auth.uid()) and au.is_active
  );
$$;

create or replace function public.has_admin_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.user_id = (select auth.uid())
      and au.is_active
      and case au.role
        when 'owner' then true
        when 'admin' then p_permission in (
          'canViewDashboard', 'canManageProducts', 'canManageStock', 'canManageOrders',
          'canManageCustomers', 'canManageContent', 'canManageShipping', 'canViewAuditLog',
          'canManageSettings'
        )
        when 'staff' then p_permission in ('canViewDashboard', 'canManageStock', 'canManageOrders')
        else false
      end
  );
$$;

create or replace function public.admin_require_permission(p_permission text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_actor public.admin_users%rowtype;
begin
  if v_uid is null or not public.has_admin_permission(p_permission) then
    raise exception 'Akses ditolak. Peran Anda tidak memiliki izin ini.';
  end if;
  select * into v_actor from public.admin_users au where au.user_id = v_uid and au.is_active;
  if not found then
    raise exception 'Akses ditolak. Akun admin tidak aktif.';
  end if;
  return jsonb_build_object('id', v_actor.user_id, 'name', v_actor.display_name, 'role', v_actor.role);
end;
$$;

-- Internal audit writer. Its execute privilege is revoked from browser roles;
-- public admin RPCs call it after deriving the actor from auth.uid().
create or replace function public.admin_audit(
  p_actor jsonb,
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_summary text,
  p_old_value jsonb default null,
  p_new_value jsonb default null
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  insert into public.audit_logs (
    actor_user_id, actor_role, actor_name, action, entity_type, entity_id,
    summary, old_value, new_value
  ) values (
    (p_actor->>'id')::uuid, p_actor->>'role', p_actor->>'name', p_action,
    p_entity_type, p_entity_id, p_summary, p_old_value, p_new_value
  );
end;
$$;

create or replace function public.admin_audit_defaults()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if new.actor_name is null and new.actor_user_id is not null then
    select display_name into new.actor_name
    from public.admin_users au where au.user_id = new.actor_user_id;
  end if;
  if new.actor_role is null and new.actor_user_id is not null then
    select role into new.actor_role
    from public.admin_users au where au.user_id = new.actor_user_id;
  end if;
  if new.summary is null or btrim(new.summary) = '' then
    new.summary := new.action || ' pada ' || new.entity_type;
  end if;
  return new;
end;
$$;

create or replace function public.admin_inventory_actor_default()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if new.actor_name is null and new.actor_user_id is not null then
    select display_name into new.actor_name
    from public.admin_users au where au.user_id = new.actor_user_id;
  end if;
  if new.actor_role is null and new.actor_user_id is not null then
    select role into new.actor_role
    from public.admin_users au where au.user_id = new.actor_user_id;
  end if;
  return new;
end;
$$;

create or replace function public.admin_content_actor_default()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if new.updated_by is not null then
    select display_name into new.updated_by_name
    from public.admin_users au where au.user_id = new.updated_by;
  end if;
  return new;
end;
$$;

drop trigger if exists audit_logs_admin_defaults on public.audit_logs;
create trigger audit_logs_admin_defaults
before insert on public.audit_logs
for each row execute function public.admin_audit_defaults();

drop trigger if exists inventory_movements_admin_actor on public.inventory_movements;
create trigger inventory_movements_admin_actor
before insert on public.inventory_movements
for each row execute function public.admin_inventory_actor_default();

drop trigger if exists content_blocks_admin_actor on public.content_blocks;
create trigger content_blocks_admin_actor
before insert or update on public.content_blocks
for each row execute function public.admin_content_actor_default();

alter table public.return_cases enable row level security;
alter table public.store_settings enable row level security;
alter table public.shipping_methods enable row level security;
alter table public.product_fit_assistant enable row level security;
alter table public.audit_logs enable row level security;
alter table public.inventory_movements enable row level security;

-- Admin catalog reads include drafts and inactive variants, unlike the public
-- policies. Staff can read what the stock dashboard needs.
drop policy if exists products_admin_read on public.products;
create policy products_admin_read on public.products for select to authenticated using (public.is_active_admin());
drop policy if exists product_variants_admin_read on public.product_variants;
create policy product_variants_admin_read on public.product_variants for select to authenticated using (public.is_active_admin());
drop policy if exists product_images_admin_read on public.product_images;
create policy product_images_admin_read on public.product_images for select to authenticated using (public.is_active_admin());
drop policy if exists categories_admin_read on public.categories;
create policy categories_admin_read on public.categories for select to authenticated using (public.is_active_admin());
drop policy if exists inventory_admin_read on public.inventory;
create policy inventory_admin_read on public.inventory for select to authenticated using (public.is_active_admin());

drop policy if exists orders_admin_read on public.orders;
create policy orders_admin_read on public.orders for select to authenticated using (public.is_active_admin());
drop policy if exists order_items_admin_read on public.order_items;
create policy order_items_admin_read on public.order_items for select to authenticated using (public.is_active_admin());
drop policy if exists inventory_movements_admin_read on public.inventory_movements;
create policy inventory_movements_admin_read on public.inventory_movements for select to authenticated using (public.is_active_admin());
drop policy if exists store_settings_admin_read on public.store_settings;
create policy store_settings_admin_read on public.store_settings for select to authenticated using (public.is_active_admin());

-- Preserve the existing catalog/image mutation policies used by siteApi. New
-- admin mutations below use RPCs so domain rules and audit records are atomic.
drop policy if exists content_blocks_admin_read on public.content_blocks;
create policy content_blocks_admin_read on public.content_blocks for select to authenticated using (public.has_admin_permission('canManageContent'));
drop policy if exists admin_users_manage_read on public.admin_users;
create policy admin_users_manage_read on public.admin_users for select to authenticated using (public.has_admin_permission('canManageAdmins'));
drop policy if exists audit_logs_admin_read on public.audit_logs;
create policy audit_logs_admin_read on public.audit_logs for select to authenticated using (public.has_admin_permission('canViewAuditLog'));
drop policy if exists return_cases_admin_read on public.return_cases;
create policy return_cases_admin_read on public.return_cases for select to authenticated using (public.has_admin_permission('canManageOrders'));
drop policy if exists shipping_methods_admin_read on public.shipping_methods;
create policy shipping_methods_admin_read on public.shipping_methods for select to authenticated using (public.has_admin_permission('canManageShipping'));
drop policy if exists product_fit_assistant_admin_read on public.product_fit_assistant;
create policy product_fit_assistant_admin_read on public.product_fit_assistant for select to authenticated using (public.has_admin_permission('canManageProducts'));

-- New tables are read-only to browser roles. All domain writes go through the
-- RPC migration, which checks the database session rather than actor objects.
revoke all on public.return_cases, public.store_settings, public.shipping_methods, public.product_fit_assistant from anon, authenticated;
grant select on public.return_cases, public.store_settings, public.shipping_methods, public.product_fit_assistant to authenticated;
grant all on public.return_cases, public.store_settings, public.shipping_methods, public.product_fit_assistant to service_role;
revoke all on public.audit_logs from authenticated;
grant select on public.audit_logs to authenticated;
revoke all on public.inventory_movements from authenticated;
grant select on public.inventory_movements to authenticated;
revoke insert, update, delete on public.orders, public.order_items from authenticated;
revoke insert, update, delete on public.admin_users from authenticated;

revoke all on function public.is_active_admin() from public, anon;
revoke all on function public.has_admin_permission(text) from public, anon;
grant execute on function public.is_active_admin() to authenticated;
grant execute on function public.has_admin_permission(text) to authenticated;
revoke all on function public.admin_require_permission(text) from public, anon, authenticated, service_role;
revoke all on function public.admin_audit(jsonb, text, text, text, text, jsonb, jsonb) from public, anon, authenticated, service_role;
