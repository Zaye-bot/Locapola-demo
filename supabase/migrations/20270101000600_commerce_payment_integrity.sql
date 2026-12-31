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
  v_paid boolean;
  v_refunded boolean;
begin
  v_paid := v_old_payment in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED')
    or v_new_payment in ('PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED');
  v_refunded := v_old_payment in ('REFUNDED', 'REFUND')
    or v_new_payment in ('REFUNDED', 'REFUND');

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

  -- Pending cancellation is only for an unpaid reservation. Paid cancellation
  -- must go through admin_transition_order_status, which restores sale stock
  -- and keeps refund/restock as a separate, audited operation.
  if old.order_status = 'Pending Payment' and new.order_status = 'Cancelled'
    and (v_paid or v_refunded) then
    raise exception 'Pembatalan pending tidak boleh melepaskan reservasi untuk pembayaran yang sudah terverifikasi.';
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
