-- Additive Commerce reservation reconciliation. Existing orders default to
-- reservation_required=false; the Commerce Edge Function opts new checkouts in.
-- All stock changes remain in apply_inventory_change and use row/advisory locks.

alter table public.orders
  add column if not exists reservation_required boolean not null default false;

-- Reserve each inserted checkout item. A multi-row INSERT is one PostgreSQL
-- statement, so if any row fails, both its item rows and all reservations roll
-- back together. Legacy/order-import rows do not opt in and are unchanged.
create or replace function public.reserve_order_item_stock()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_order public.orders%rowtype;
  v_product_id uuid;
begin
  select * into v_order from public.orders o where o.id = new.order_id for update;
  if not found then raise exception 'Order untuk item tidak ditemukan.'; end if;
  if not v_order.reservation_required then return new; end if;
  if v_order.order_status <> 'Pending Payment'
    or upper(btrim(v_order.payment_status)) not in ('PENDING', 'AWAITING_PAYMENT') then
    raise exception 'Order tidak lagi menunggu pembayaran; reservasi tidak dapat dibuat.';
  end if;
  if new.variant_id is null or new.product_id is null then
    raise exception 'Varian checkout tidak lengkap; reservasi tidak dapat dibuat.';
  end if;
  select pv.product_id into v_product_id
  from public.product_variants pv where pv.id = new.variant_id;
  if not found or v_product_id <> new.product_id then
    raise exception 'Varian checkout tidak cocok dengan produk.';
  end if;
  if new.quantity is null or new.quantity <= 0 then
    raise exception 'Quantity checkout tidak valid.';
  end if;

  perform public.apply_inventory_change(
    new.variant_id, 0, new.quantity, 'Order reserved',
    'Reservasi checkout ' || left(v_order.order_number, 80),
    'order', v_order.id::text,
    'order-reserve:' || v_order.id::text || ':' || new.id::text,
    '{"name":"Sistem","role":"system"}'::jsonb
  );
  return new;
end;
$$;

-- A failed/expired checkout must release only reservations, never physical
-- stock already confirmed by a successful payment.
create or replace function public.release_failed_order_reservation()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_reserved_qty integer;
  v_release integer;
  v_key text;
begin
  if new.payment_status is null
    or upper(btrim(new.payment_status)) not in ('FAILED', 'CANCELLED', 'CANCELED', 'REJECTED', 'EXPIRED') then
    return new;
  end if;
  if old.payment_status = new.payment_status then return new; end if;
  if old.payment_status is not null
    and upper(btrim(old.payment_status)) in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED', 'REFUNDED') then
    return new;
  end if;

  select * into v_order from public.orders o where o.id = new.id for update;
  if not found or not v_order.reservation_required then return new; end if;

  for v_item in
    select oi.variant_id, sum(oi.quantity)::integer as quantity
    from public.order_items oi where oi.order_id = v_order.id
    group by oi.variant_id
  loop
    if v_item.variant_id is null then
      raise exception 'Varian pada order tidak lengkap; reservasi tidak dapat dilepaskan.';
    end if;
    select coalesce(sum(im.delta_reserved), 0)::integer into v_reserved_qty
    from public.inventory_movements im
    where im.reference_type = 'order' and im.reference_id = v_order.id::text
      and im.variant_id = v_item.variant_id;
    v_release := greatest(v_reserved_qty, 0);
    if v_release > 0 then
      v_key := 'order-release:' || v_order.id::text || ':' || v_item.variant_id::text
        || ':' || coalesce(new.updated_at::text, new.payment_status);
      perform public.apply_inventory_change(
        v_item.variant_id, 0, -v_release, 'Order cancelled',
        'Pembatalan pembayaran ' || left(v_order.order_number, 80),
        'order', v_order.id::text, v_key,
        '{"name":"Sistem","role":"system"}'::jsonb
      );
    end if;
  end loop;
  return new;
end;
$$;

-- Pending orders can also be cancelled before payment. Release any reservation
-- left by checkout; paid/processing cancellation continues to use the existing
-- admin RPC so its verified actor and order rules remain unchanged.
create or replace function public.release_pending_order_reservation()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_item record;
  v_reserved_qty integer;
  v_release integer;
  v_uid uuid := auth.uid();
  v_actor jsonb := '{"name":"Sistem","role":"system"}'::jsonb;
begin
  if old.order_status <> 'Pending Payment' or new.order_status <> 'Cancelled'
    or not new.reservation_required then
    return new;
  end if;

  if v_uid is not null then
    select jsonb_build_object('id', au.user_id, 'name', au.display_name, 'role', au.role)
    into v_actor from public.admin_users au
    where au.user_id = v_uid and au.is_active;
    if not found then v_actor := '{"name":"Sistem","role":"system"}'::jsonb; end if;
  end if;

  for v_item in
    select oi.variant_id, sum(oi.quantity)::integer as quantity
    from public.order_items oi where oi.order_id = new.id
    group by oi.variant_id
  loop
    if v_item.variant_id is null then
      raise exception 'Varian pada order tidak lengkap; reservasi tidak dapat dilepaskan.';
    end if;
    select coalesce(sum(im.delta_reserved), 0)::integer into v_reserved_qty
    from public.inventory_movements im
    where im.reference_type = 'order' and im.reference_id = new.id::text
      and im.variant_id = v_item.variant_id;
    v_release := greatest(v_reserved_qty, 0);
    if v_release > 0 then
      perform public.apply_inventory_change(
        v_item.variant_id, 0, -v_release, 'Order cancelled',
        'Pembatalan ' || left(new.order_number, 80),
        'order', new.id::text,
        'order-cancel:' || new.id::text || ':' || v_item.variant_id::text, v_actor
      );
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists order_items_reservation on public.order_items;
create trigger order_items_reservation
after insert on public.order_items
for each row execute function public.reserve_order_item_stock();

drop trigger if exists orders_failed_payment_release on public.orders;
create trigger orders_failed_payment_release
after update of payment_status on public.orders
for each row execute function public.release_failed_order_reservation();

drop trigger if exists orders_pending_cancellation_release on public.orders;
create trigger orders_pending_cancellation_release
after update of order_status on public.orders
for each row execute function public.release_pending_order_reservation();

revoke all on function public.reserve_order_item_stock() from public, anon, authenticated, service_role;
revoke all on function public.release_failed_order_reservation() from public, anon, authenticated, service_role;
revoke all on function public.release_pending_order_reservation() from public, anon, authenticated, service_role;
