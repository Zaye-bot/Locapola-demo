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
