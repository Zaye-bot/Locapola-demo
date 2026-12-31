-- Reconcile Commerce payment status with inventory. The Edge Function already
-- verifies the provider and updates orders.payment_status; this trigger makes
-- the corresponding stock transition atomic and idempotent.

create or replace function public.apply_inventory_change(
  p_variant_id uuid,
  p_delta_on_hand integer,
  p_delta_reserved integer,
  p_reason text,
  p_note text,
  p_reference_type text,
  p_reference_id text,
  p_idempotency_key text,
  p_actor jsonb
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_on_hand integer;
  v_reserved integer;
  v_before_available integer;
  v_after_on_hand integer;
  v_after_reserved integer;
  v_after_available integer;
  v_movement_id uuid;
  v_existing_id uuid;
  v_movement_type text;
begin
  if p_delta_on_hand is null or p_delta_reserved is null
    or (p_delta_on_hand = 0 and p_delta_reserved = 0)
    or p_delta_on_hand < -1000 or p_delta_on_hand > 1000
    or p_delta_reserved < -1000 or p_delta_reserved > 1000 then
    raise exception 'Perubahan stok harus bilangan bulat bukan nol (maks. 1000).';
  end if;
  if p_reason is null or p_reason not in ('Initial stock', 'Manual adjustment', 'Order reserved', 'Order cancelled', 'Return received', 'Damaged', 'Restock', 'Correction') then
    raise exception 'Alasan perubahan stok tidak valid.';
  end if;
  if p_reference_type is null or p_reference_type not in ('manual', 'order', 'return', 'system') then
    raise exception 'Referensi perubahan stok tidak valid.';
  end if;
  if p_idempotency_key is null or btrim(p_idempotency_key) = ''
    or length(p_idempotency_key) > 200 or p_idempotency_key ~ '[[:cntrl:]]' then
    raise exception 'Kunci idempotency perubahan stok tidak valid.';
  end if;
  if p_note is not null and (length(p_note) > 500 or p_note ~ '[[:cntrl:]]') then
    raise exception 'Catatan perubahan stok tidak valid.';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_idempotency_key)::bigint);
  select id into v_existing_id from public.inventory_movements where idempotency_key = p_idempotency_key;
  if found then return v_existing_id; end if;

  select quantity_on_hand, quantity_reserved into v_on_hand, v_reserved
  from public.inventory where variant_id = p_variant_id for update;
  if not found then raise exception 'Varian atau baris inventory tidak ditemukan.'; end if;

  select id into v_existing_id from public.inventory_movements where idempotency_key = p_idempotency_key;
  if found then return v_existing_id; end if;

  v_before_available := v_on_hand - v_reserved;
  v_after_on_hand := v_on_hand + p_delta_on_hand;
  v_after_reserved := v_reserved + p_delta_reserved;
  if v_after_on_hand < 0 or v_after_reserved < 0 or v_after_on_hand < v_after_reserved then
    raise exception 'Stok tidak mencukupi atau stok akhir tidak valid.';
  end if;
  v_after_available := v_after_on_hand - v_after_reserved;

  update public.inventory
  set quantity_on_hand = v_after_on_hand,
      quantity_reserved = v_after_reserved,
      updated_at = now()
  where variant_id = p_variant_id;

  if p_reference_type = 'order' and p_delta_on_hand < 0 then
    v_movement_type := 'sale_confirm';
  elsif p_delta_reserved > 0 or (p_delta_reserved = 0 and p_reason = 'Order reserved') then
    v_movement_type := 'reserve';
  elsif p_delta_reserved < 0 then
    v_movement_type := 'unreserve';
  elsif p_reason = 'Initial stock' then
    v_movement_type := 'initial';
  elsif p_reason = 'Return received' then
    v_movement_type := 'return_restock';
  else
    v_movement_type := 'adjustment';
  end if;

  insert into public.inventory_movements (
    variant_id, movement_type, delta_on_hand, delta_reserved,
    actor_user_id, actor_name, actor_role, idempotency_key, note,
    before_stock, after_stock, reason, reference_type, reference_id
  ) values (
    p_variant_id, v_movement_type, p_delta_on_hand, p_delta_reserved,
    (p_actor->>'id')::uuid, p_actor->>'name', p_actor->>'role', p_idempotency_key,
    nullif(btrim(coalesce(p_note, '')), ''), v_before_available, v_after_available,
    p_reason, p_reference_type, p_reference_id
  ) returning id into v_movement_id;
  return v_movement_id;
end;
$$;

create or replace function public.sync_order_payment_stock()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_reserved_qty integer;
  v_release_reserved integer;
begin
  if new.payment_status is null
    or upper(btrim(new.payment_status)) not in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED') then
    return new;
  end if;
  if old.payment_status is not null
    and upper(btrim(old.payment_status)) in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED') then
    return new;
  end if;

  select * into v_order from public.orders o where o.id = new.id for update;
  if not found then return new; end if;
  if upper(btrim(old.payment_status)) = 'REFUNDED'
    or v_order.order_status in ('Cancelled', 'Return Requested', 'Returned', 'Refunded') then
    raise exception 'Pembayaran tidak dapat diproses untuk order yang sudah dibatalkan, diretur, atau dikembalikan dananya.';
  end if;
  if not exists (select 1 from public.order_items oi where oi.order_id = v_order.id) then
    raise exception 'Order tidak memiliki item; pembayaran tidak dapat dikonfirmasi.';
  end if;

  for v_item in
    select oi.variant_id, sum(oi.quantity)::integer as quantity
    from public.order_items oi where oi.order_id = v_order.id
    group by oi.variant_id
  loop
    if v_item.variant_id is null then
      raise exception 'Varian pada order tidak lengkap; pembayaran tidak dapat dikonfirmasi.';
    end if;

    -- Include reserve, unreserve, and sale conversion rows so an existing
    -- reservation is converted rather than counted as available stock twice.
    select coalesce(sum(im.delta_reserved), 0)::integer into v_reserved_qty
    from public.inventory_movements im
    where im.reference_type = 'order' and im.reference_id = v_order.id::text
      and im.variant_id = v_item.variant_id;
    v_release_reserved := least(v_item.quantity, greatest(v_reserved_qty, 0));

    perform public.apply_inventory_change(
      v_item.variant_id, -v_item.quantity, -v_release_reserved, 'Order reserved',
      'Pembayaran ' || v_order.order_number, 'order', v_order.id::text,
      'order-sale:' || v_order.id::text || ':' || v_item.variant_id::text,
      '{"name":"Sistem","role":"system"}'::jsonb
    );
  end loop;

  if v_order.order_status = 'Pending Payment' then
    update public.orders set order_status = 'Paid', updated_at = now() where id = v_order.id;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_payment_stock_sync on public.orders;
create trigger orders_payment_stock_sync
after update of payment_status on public.orders
for each row execute function public.sync_order_payment_stock();

create or replace function public.admin_transition_order_status(p_order_id uuid, p_next_status text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageOrders');
  v_order public.orders%rowtype;
  v_previous text;
  v_next text := btrim(coalesce(p_next_status, ''));
  v_allowed boolean := false;
  v_items jsonb;
  v_item record;
  v_has_reserve boolean;
  v_has_sale boolean;
  v_reserved_qty integer;
  v_remaining_reserved integer;
  v_release integer;
  v_seen_variants text[] := array[]::text[];
begin
  select * into v_order from public.orders o where o.id = p_order_id for update;
  if not found then raise exception 'Order tidak ditemukan.'; end if;
  v_previous := v_order.order_status;

  v_allowed :=
    (v_previous = 'Pending Payment' and v_next = 'Cancelled') or
    (v_previous = 'Paid' and v_next in ('Processing', 'Cancellation Requested')) or
    (v_previous = 'Processing' and v_next in ('Shipped', 'Cancellation Requested')) or
    (v_previous = 'Shipped' and v_next = 'Delivered') or
    (v_previous = 'Delivered' and v_next in ('Completed', 'Return Requested')) or
    (v_previous = 'Completed' and v_next = 'Return Requested') or
    (v_previous = 'Cancellation Requested' and v_next in ('Cancelled', 'Processing')) or
    (v_previous = 'Return Requested' and v_next in ('Returned', 'Completed')) or
    (v_previous = 'Returned' and v_next = 'Refunded');
  if not v_allowed then
    raise exception 'Transisi % -> % tidak diizinkan.', v_previous, v_next;
  end if;
  if v_next = 'Refunded' and not exists (
    select 1 from public.return_cases r where r.order_id = v_order.id and r.refund_status = 'Refunded'
  ) then
    raise exception 'Status Refunded hanya boleh setelah refund pada retur terverifikasi.';
  end if;

  update public.orders set order_status = v_next, updated_at = now() where id = v_order.id;

  if v_next = 'Return Requested' and not exists (
    select 1 from public.return_cases r where r.order_id = v_order.id
  ) then
    select coalesce(jsonb_agg(jsonb_build_object(
      'variantId', oi.variant_id,
      'productName', oi.product_name,
      'variantLabel', concat_ws(' / ', nullif(btrim(oi.variant), ''), nullif(btrim(oi.size), '')),
      'qty', oi.quantity,
      'price', oi.unit_price
    ) order by oi.id), '[]'::jsonb)
    into v_items from public.order_items oi where oi.order_id = v_order.id;
    insert into public.return_cases (order_id, order_number, customer_name, reason, items, requested_at)
    values (v_order.id, v_order.order_number, v_order.customer_name, 'Permintaan retur dari pelanggan', v_items, now())
    on conflict (order_id) do nothing;
  end if;

  if v_next = 'Cancelled' and v_previous in ('Paid', 'Processing', 'Cancellation Requested') then
    for v_item in
      select oi.variant_id, sum(oi.quantity)::integer as quantity
      from public.order_items oi where oi.order_id = v_order.id
      group by oi.variant_id
    loop
      if v_item.variant_id is null then
        raise exception 'Varian pada order tidak lengkap; pelepasan stok tidak dapat diverifikasi.';
      end if;
      if v_item.variant_id::text = any(v_seen_variants) then raise exception 'Varian order ganda.'; end if;
      v_seen_variants := v_seen_variants || v_item.variant_id::text;

      select exists (
        select 1 from public.inventory_movements im
        where im.reference_type = 'order' and im.reference_id = v_order.id::text
          and im.variant_id = v_item.variant_id and im.movement_type = 'reserve'
      ), exists (
        select 1 from public.inventory_movements im
        where im.reference_type = 'order' and im.reference_id = v_order.id::text
          and im.variant_id = v_item.variant_id and im.movement_type = 'sale_confirm'
      ) into v_has_reserve, v_has_sale;

      if v_has_sale then
        -- A sale may have converted a reservation. Restore physical stock and
        -- release any reservation remainder left by an over-reserved order.
        select coalesce(sum(im.delta_reserved), 0)::integer into v_remaining_reserved
        from public.inventory_movements im
        where im.reference_type = 'order' and im.reference_id = v_order.id::text
          and im.variant_id = v_item.variant_id;
        perform public.apply_inventory_change(
          v_item.variant_id, v_item.quantity, -greatest(v_remaining_reserved, 0), 'Order cancelled',
          'Pembatalan ' || v_order.order_number, 'order', v_order.id::text,
          'order-cancel:' || v_order.id::text || ':' || v_item.variant_id::text, v_actor
        );
      elsif v_has_reserve then
        select coalesce(sum(im.delta_reserved), 0)::integer into v_reserved_qty
        from public.inventory_movements im
        where im.reference_type = 'order' and im.reference_id = v_order.id::text
          and im.variant_id = v_item.variant_id;
        v_release := greatest(v_reserved_qty, 0);
        if v_release > 0 then
          perform public.apply_inventory_change(
            v_item.variant_id, 0, -v_release, 'Order cancelled',
            'Pembatalan ' || v_order.order_number, 'order', v_order.id::text,
            'order-cancel:' || v_order.id::text || ':' || v_item.variant_id::text, v_actor
          );
        end if;
      end if;
      -- If neither movement exists, checkout only checked availability and no
      -- stock was changed; adding stock again would inflate inventory.
    end loop;
  end if;

  perform public.admin_audit(
    v_actor, 'order.status_transition', 'order', v_order.id::text,
    v_order.order_number || ': ' || v_previous || ' -> ' || v_next,
    jsonb_build_object('before', v_previous), jsonb_build_object('after', v_next)
  );
end;
$$;
