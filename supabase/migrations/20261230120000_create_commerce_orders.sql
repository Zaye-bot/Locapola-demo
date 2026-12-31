create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete cascade,
  access_token_hash text,
  customer_name text not null,
  email text not null,
  phone text not null,
  address text not null,
  city text not null,
  postal_code text not null,
  destination_city_id text not null,
  courier text not null,
  courier_service text not null,
  shipping_cost integer not null check (shipping_cost >= 0),
  shipping_etd text,
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  total integer not null check (total >= 0),
  payment_provider text not null default 'komerce',
  payment_type text not null,
  payment_channel_code text,
  payment_id text,
  payment_status text not null default 'PENDING',
  payment_qr_string text,
  payment_url text,
  payment_data jsonb,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_slug text not null,
  product_name text not null,
  variant_id uuid references public.product_variants(id) on delete set null,
  variant text not null default '',
  size text not null default '',
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  line_total integer not null check (line_total >= 0)
);

create index if not exists orders_user_id_idx on public.orders(user_id);
create index if not exists orders_payment_id_idx on public.orders(payment_id);
create index if not exists order_items_order_id_idx on public.order_items(order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists orders_owner_select on public.orders;
create policy orders_owner_select on public.orders
for select to authenticated
using (auth.uid() = user_id);

drop policy if exists order_items_owner_select on public.order_items;
create policy order_items_owner_select on public.order_items
for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = auth.uid()
  )
);

grant select on public.orders, public.order_items to authenticated;
revoke insert, update, delete on public.orders, public.order_items from anon, authenticated;
