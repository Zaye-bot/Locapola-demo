-- Follow-up hardening for direct SQL and concurrent payment transitions.
-- The guard requires an audited cancellation movement for every affected
-- variant; the admin RPC writes that movement before final cancellation.

-- Final integrity guard for payment-driven inventory transitions.
-- The existing reservation triggers remain responsible for the actual ledger
-- entries. This guard rejects inconsistent transitions before they can release
-- or double-apply stock; it does not restock refunds or returns implicitly.

create or replace function public.guard_order_payment_integrity()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_old_payment text := upper(btrim(coalesce(old.payment_status, '')));
  v_new_payment text := upper(btrim(coalesce(new.payment_status, '')));
  v_old_paid boolean;
  v_new_paid boolean;
  v_old_refunded boolean;
  v_new_refunded boolean;
  v_cancellation_transition boolean;
  v_refund_transition boolean;
  v_item record;
  v_has_stock_movement boolean;
begin
  v_old_paid := v_old_payment in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED');
  v_new_paid := v_new_payment in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED');
  v_old_refunded := v_old_payment in ('REFUNDED', 'REFUND');
  v_new_refunded := v_new_payment in ('REFUNDED', 'REFUND');
  v_cancellation_transition := new.order_status = 'Cancelled'
    and old.order_status is distinct from new.order_status
    and (v_old_paid or v_new_paid or v_old_refunded or v_new_refunded);
  v_refund_transition := (v_new_refunded and not v_old_refunded)
    or (new.order_status = 'Refunded' and old.order_status is distinct from new.order_status);

  -- A delayed provider response must never regress a verified payment. The
  -- only allowed non-paid successor is the explicitly verified refund state.
  if v_old_payment in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED')
    and v_new_payment not in (
      'PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED', 'REFUNDED', 'REFUND'
    ) then
    raise exception 'Status pembayaran yang sudah terverifikasi tidak dapat mundur.';
  end if;
  if v_old_payment in ('REFUNDED', 'REFUND')
    and v_new_payment not in ('REFUNDED', 'REFUND') then
    raise exception 'Status refund yang sudah terverifikasi tidak dapat diubah.';
  end if;

  -- A verified payment cannot be cancelled by an unauthenticated SQL update.
  -- The admin RPC repeats this permission check and performs the stock ledger
  -- transition; pending unpaid cancellation remains a separate safe path.
  if v_cancellation_transition then
    perform public.admin_require_permission('canManageOrders');
    if old.order_status not in ('Paid', 'Processing', 'Cancellation Requested') then
      raise exception 'Pembatalan pembayaran terverifikasi hanya melalui transisi admin yang valid.';
    end if;

    -- Do not trust an administrator's JWT alone as proof that stock was
    -- restored. Every variant with a sale or remaining reservation must have
    -- its own idempotent cancellation movement before the final status write.
    for v_item in
      select oi.variant_id
      from public.order_items oi
      where oi.order_id = old.id
      group by oi.variant_id
    loop
      if v_item.variant_id is null then
        raise exception 'Varian order tidak lengkap untuk verifikasi pembatalan.';
      end if;
      select coalesce(sum(im.delta_reserved), 0) > 0
        or exists (
          select 1 from public.inventory_movements sold
          where sold.reference_type = 'order' and sold.reference_id = old.id::text
            and sold.variant_id = v_item.variant_id and sold.movement_type = 'sale_confirm'
        )
      into v_has_stock_movement
      from public.inventory_movements im
      where im.reference_type = 'order' and im.reference_id = old.id::text
        and im.variant_id = v_item.variant_id;
      if v_has_stock_movement and not exists (
        select 1 from public.inventory_movements cancelled
        where cancelled.reference_type = 'order' and cancelled.reference_id = old.id::text
          and cancelled.variant_id = v_item.variant_id
          and cancelled.idempotency_key = 'order-cancel:' || old.id::text || ':' || v_item.variant_id::text
      ) then
        raise exception 'Pembatalan pembayaran terverifikasi belum memiliki restock yang tercatat.';
      end if;
    end loop;
  end if;

  -- Refund is a verified return/audit operation, never an implicit restock or
  -- a provider-polling side effect. The RPC records the return proof first.
  if v_refund_transition then
    if not (v_old_paid or v_old_refunded) then
      raise exception 'Refund hanya dapat dicatat untuk pembayaran yang sudah terverifikasi.';
    end if;
    if old.order_status not in ('Returned', 'Refunded') then
      raise exception 'Refund hanya dapat dicatat setelah order retur diterima.';
    end if;
    perform public.admin_require_permission('canManageOrders');
    if not exists (
      select 1 from public.return_cases r
      where r.order_id = old.id
        and r.refund_status = 'Refunded'
        and r.refund_reference is not null
        and btrim(r.refund_reference) <> ''
        and r.refunded_at is not null
    ) then
      raise exception 'Refund belum memiliki bukti retur dan referensi yang terverifikasi.';
    end if;
  end if;

  -- If a sale confirmation already exists, a failed/expired update must not
  -- release the reservation as though the sale had never happened.
  if v_new_payment in ('FAILED', 'CANCELLED', 'CANCELED', 'REJECTED', 'EXPIRED')
    and v_old_payment not in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED', 'REFUNDED', 'REFUND')
    and exists (
      select 1 from public.inventory_movements im
      where im.reference_type = 'order' and im.reference_id = old.id::text
        and im.movement_type = 'sale_confirm'
    ) then
    raise exception 'Reservasi sudah dikonversi menjadi sale_confirm; perubahan gagal tidak dapat melepaskannya.';
  end if;

  return new;
end;
$$;

drop trigger if exists orders_payment_integrity_guard on public.orders;
create trigger orders_payment_integrity_guard
before update of payment_status, order_status on public.orders
for each row execute function public.guard_order_payment_integrity();

revoke all on function public.guard_order_payment_integrity() from public, anon, authenticated, service_role;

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
  v_defer_status_update boolean;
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

  -- Paid cancellation restores stock before the final status write so the
  -- integrity guard can verify the ledger instead of trusting the caller.
  v_defer_status_update := v_next = 'Cancelled'
    and v_previous in ('Paid', 'Processing', 'Cancellation Requested');
  if not v_defer_status_update then
    update public.orders set order_status = v_next, updated_at = now() where id = v_order.id;
  end if;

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

  if v_defer_status_update then
    update public.orders set order_status = v_next, updated_at = now() where id = v_order.id;
  end if;

  perform public.admin_audit(
    v_actor, 'order.status_transition', 'order', v_order.id::text,
    v_order.order_number || ': ' || v_previous || ' -> ' || v_next,
    jsonb_build_object('before', v_previous), jsonb_build_object('after', v_next)
  );
end;
$$;
