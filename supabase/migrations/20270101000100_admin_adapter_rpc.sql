-- Transaction-safe mutations for the Supabase admin adapter.
-- Browser-supplied actor objects are never trusted: every public RPC derives
-- the actor from auth.uid() through admin_require_permission().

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

  -- Serialize retries of the same key even when they target different rows.
  perform pg_advisory_xact_lock(hashtext(p_idempotency_key)::bigint);
  select id into v_existing_id from public.inventory_movements where idempotency_key = p_idempotency_key;
  if found then return v_existing_id; end if;

  select quantity_on_hand, quantity_reserved into v_on_hand, v_reserved
  from public.inventory where variant_id = p_variant_id for update;
  if not found then raise exception 'Varian atau baris inventory tidak ditemukan.'; end if;

  -- Recheck after taking the row lock so concurrent retries cannot apply twice.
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

  if p_delta_reserved > 0 or (p_delta_reserved = 0 and p_reason = 'Order reserved') then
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

create or replace function public.admin_adjust_stock(
  p_variant_id uuid,
  p_delta integer,
  p_reason text,
  p_note text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageStock');
  v_movement_id uuid;
begin
  if p_delta is null or p_delta = 0 or p_delta < -1000 or p_delta > 1000 then
    raise exception 'Perubahan stok harus bilangan bulat bukan nol (maks. 1000).';
  end if;
  if p_reason is null or p_reason not in ('Initial stock', 'Manual adjustment', 'Order reserved', 'Order cancelled', 'Return received', 'Damaged', 'Restock', 'Correction') then
    raise exception 'Alasan perubahan stok tidak valid.';
  end if;
  v_movement_id := public.apply_inventory_change(
    p_variant_id, p_delta, 0, p_reason, p_note, 'manual', null, p_idempotency_key, v_actor
  );
  perform public.admin_audit(
    v_actor, 'stock.adjust', 'variant', p_variant_id::text,
    'Penyesuaian stok ' || p_delta || ' · ' || p_reason,
    null, jsonb_build_object('delta', p_delta, 'reason', p_reason)
  );
  return v_movement_id;
end;
$$;

create or replace function public.admin_set_product_status(p_product_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageProducts');
  v_product public.products%rowtype;
  v_status text := lower(btrim(coalesce(p_status, '')));
begin
  if v_status not in ('published', 'draft', 'archived') then
    raise exception 'Status produk tidak valid.';
  end if;
  select * into v_product from public.products p where p.id = p_product_id for update;
  if not found then raise exception 'Produk tidak ditemukan.'; end if;
  if v_product.status = 'archived' and v_status = 'published' then
    raise exception 'Produk yang diarsipkan tidak dapat diterbitkan langsung.';
  end if;
  if v_status = 'published' then
    perform public.assert_store_product_publishable(v_product.id);
  end if;
  update public.products
  set status = v_status,
      published_at = case when v_status = 'published' then coalesce(published_at, now()) else published_at end,
      updated_at = now()
  where id = v_product.id;
  perform public.admin_audit(
    v_actor, 'product.status', 'product', v_product.id::text,
    v_product.name || ': ' || v_product.status || ' -> ' || v_status,
    jsonb_build_object('status', v_product.status), jsonb_build_object('status', v_status)
  );
end;
$$;

-- Validate the JSON at the database boundary as well as in TypeScript. This
-- prevents a crafted RPC call from storing malformed Fit Assistant data.
create or replace function public.admin_validate_fit_sizes(p_product_id uuid, p_sizes jsonb)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_size jsonb;
  v_measurement jsonb;
  v_size_label text;
  v_variant_label text;
  v_variant_id uuid;
  v_measurements jsonb;
  v_type text;
  v_min numeric;
  v_max numeric;
  v_verified boolean;
  v_types text[] := array[]::text[];
  v_labels text[] := array[]::text[];
  v_label_key text;
  v_variant record;
begin
  if p_sizes is null or jsonb_typeof(p_sizes) <> 'array'
    or jsonb_array_length(p_sizes) = 0 or jsonb_array_length(p_sizes) > 100 then
    raise exception 'Struktur ukuran Fit Assistant tidak valid.';
  end if;

  for v_size in select value from jsonb_array_elements(p_sizes) loop
    if jsonb_typeof(v_size) <> 'object' then raise exception 'Struktur ukuran tidak valid.'; end if;
    v_size_label := btrim(coalesce(v_size->>'sizeLabel', ''));
    v_variant_label := btrim(coalesce(v_size->>'variantLabel', ''));
    if v_size_label = '' or length(v_size_label) > 80 then raise exception 'Label ukuran tidak boleh kosong.'; end if;
    if (v_variant_label = '') <> (coalesce(v_size->>'variantId', '') = '') then
      raise exception 'Varian ukuran harus memiliki ID dan label yang sesuai.';
    end if;
    v_label_key := lower(coalesce(v_variant_label, '*') || ':' || v_size_label);
    if v_label_key = any(v_labels) then raise exception 'Label ukuran wajib unik.'; end if;
    v_labels := v_labels || v_label_key;

    if v_variant_label <> '' then
      if v_size->>'variantId' !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
        raise exception 'ID varian ukuran tidak valid.';
      end if;
      v_variant_id := (v_size->>'variantId')::uuid;
      select * into v_variant from public.product_variants pv
      where pv.id = v_variant_id and pv.product_id = p_product_id;
      if not found then raise exception 'Varian tidak cocok dengan produk.'; end if;
      if v_variant.size_name <> v_size_label or v_variant.color_name <> v_variant_label then
        raise exception 'Varian untuk ukuran tidak cocok dengan katalog.';
      end if;
    end if;

    v_measurements := v_size->'measurements';
    if v_measurements is null or jsonb_typeof(v_measurements) <> 'array' then
      raise exception 'Struktur dimensi ukuran tidak valid.';
    end if;
    v_types := array[]::text[];
    for v_measurement in select value from jsonb_array_elements(v_measurements) loop
      if jsonb_typeof(v_measurement) <> 'object' then raise exception 'Struktur dimensi tidak valid.'; end if;
      v_type := coalesce(v_measurement->>'type', '');
      if v_type not in ('bust', 'waist', 'hips', 'length', 'sleeve', 'shoulder', 'armhole', 'inseam') then
        raise exception 'Jenis dimensi tidak valid.';
      end if;
      if v_type = any(v_types) then raise exception 'Dimensi ukuran tidak boleh duplikat.'; end if;
      v_types := v_types || v_type;
      if jsonb_typeof(v_measurement->'min') <> 'number' or jsonb_typeof(v_measurement->'max') <> 'number' then
        raise exception 'Nilai dimensi harus berupa angka.';
      end if;
      v_min := (v_measurement->>'min')::numeric;
      v_max := (v_measurement->>'max')::numeric;
      if v_min <= 0 or v_max < v_min then raise exception 'Rentang dimensi tidak valid.'; end if;
      if coalesce(v_measurement->>'unit', '') <> 'cm'
        or btrim(coalesce(v_measurement->>'source', '')) = ''
        or coalesce(v_measurement->>'basis', '') not in ('garment', 'body-fit-range') then
        raise exception 'Satuan, sumber, atau dasar dimensi tidak valid.';
      end if;
      if v_measurement ? 'verified' and jsonb_typeof(v_measurement->'verified') <> 'boolean' then
        raise exception 'Penanda verifikasi tidak valid.';
      end if;
      v_verified := coalesce((v_measurement->>'verified')::boolean, false);
      if v_verified and btrim(coalesce(v_measurement->>'verificationSource', '')) = '' then
        raise exception 'Verifikasi memerlukan sumber pemeriksaan.';
      end if;
    end loop;
  end loop;
end;
$$;

create or replace function public.admin_save_fit_product(
  p_product_id uuid,
  p_category text,
  p_enabled boolean,
  p_sizes jsonb
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageProducts');
  v_size jsonb;
begin
  if not exists (select 1 from public.products p where p.id = p_product_id) then
    raise exception 'Produk tidak ditemukan.';
  end if;
  if p_category is null or p_category not in ('tops', 'tunic', 'pants', 'oneset') then
    raise exception 'Kategori Fit Assistant tidak valid.';
  end if;
  perform public.admin_validate_fit_sizes(p_product_id, p_sizes);

  if coalesce(p_enabled, false) then
    for v_size in select value from jsonb_array_elements(p_sizes) loop
      if p_category in ('tops', 'tunic', 'oneset') and not exists (
        select 1 from jsonb_array_elements(v_size->'measurements') m
        where m.value->>'type' = 'bust' and m.value->>'basis' = 'garment'
      ) then
        raise exception 'Produk tidak dapat diaktifkan sebelum semua dimensi penting terisi.';
      end if;
      if p_category in ('pants', 'tunic', 'oneset') and not exists (
        select 1 from jsonb_array_elements(v_size->'measurements') m
        where m.value->>'type' = 'hips' and m.value->>'basis' = 'garment'
      ) then
        raise exception 'Produk tidak dapat diaktifkan sebelum semua dimensi penting terisi.';
      end if;
      if p_category in ('pants', 'oneset') and not exists (
        select 1 from jsonb_array_elements(v_size->'measurements') m
        where m.value->>'type' = 'waist' and m.value->>'basis' = 'garment'
      ) then
        raise exception 'Produk tidak dapat diaktifkan sebelum semua dimensi penting terisi.';
      end if;
    end loop;
  end if;

  insert into public.product_fit_assistant (
    product_id, category, enabled, sizes, updated_by, updated_by_name, updated_at
  ) values (
    p_product_id, p_category, coalesce(p_enabled, false), p_sizes,
    (v_actor->>'id')::uuid, v_actor->>'name', now()
  )
  on conflict (product_id) do update set
    category = excluded.category,
    enabled = excluded.enabled,
    sizes = excluded.sizes,
    updated_by = excluded.updated_by,
    updated_by_name = excluded.updated_by_name,
    updated_at = now();
  perform public.admin_audit(
    v_actor, 'product.fit.measurements.update', 'product', p_product_id::text,
    'Data Fit Assistant diperbarui', null,
    jsonb_build_object('sizeCount', jsonb_array_length(p_sizes), 'enabled', coalesce(p_enabled, false))
  );
end;
$$;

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

      if v_has_reserve then
        select coalesce(sum(im.delta_reserved), 0)::integer into v_reserved_qty
        from public.inventory_movements im
        where im.reference_type = 'order' and im.reference_id = v_order.id::text
          and im.variant_id = v_item.variant_id and im.movement_type = 'reserve';
        v_release := least(v_item.quantity, greatest(v_reserved_qty, 0));
        if v_release > 0 then
          perform public.apply_inventory_change(
            v_item.variant_id, 0, -v_release, 'Order cancelled',
            'Pembatalan ' || v_order.order_number, 'order', v_order.id::text,
            'order-cancel:' || v_order.id::text || ':' || v_item.variant_id::text, v_actor
          );
        end if;
      elsif v_has_sale then
        -- Legacy orders may have a sale confirmation without a reserve row.
        -- Restore only the physical quantity that was actually sold.
        perform public.apply_inventory_change(
          v_item.variant_id, v_item.quantity, 0, 'Order cancelled',
          'Pembatalan ' || v_order.order_number, 'order', v_order.id::text,
          'order-cancel:' || v_order.id::text || ':' || v_item.variant_id::text, v_actor
        );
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

create or replace function public.admin_update_shipping_status(
  p_order_id uuid,
  p_shipping_status text,
  p_expected_shipping_status text,
  p_tracking text
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageShipping');
  v_order public.orders%rowtype;
  v_tracking text := btrim(coalesce(p_tracking, ''));
begin
  if p_shipping_status is null or p_shipping_status not in ('Not Shipped', 'Packed', 'Shipped', 'Delivered') then
    raise exception 'Status pengiriman tidak valid.';
  end if;
  if length(v_tracking) > 60 or v_tracking ~ '[[:cntrl:]]' then
    raise exception 'Nomor resi manual tidak valid (maks. 60 karakter).';
  end if;
  select * into v_order from public.orders o where o.id = p_order_id for update;
  if not found then raise exception 'Order tidak ditemukan.'; end if;
  if v_order.order_status not in ('Processing', 'Shipped') then
    raise exception 'Status pengiriman hanya dapat diubah pada order Diproses atau Dikirim.';
  end if;
  if v_order.shipping_status <> p_expected_shipping_status then
    raise exception 'Status pengiriman berubah sejak data dimuat. Muat ulang order.';
  end if;
  if p_shipping_status = 'Delivered' and v_order.order_status <> 'Shipped' then
    raise exception 'Order harus berstatus Dikirim sebelum ditandai Terkirim.';
  end if;
  if v_order.shipping_status = 'Delivered' and p_shipping_status <> 'Delivered' then
    raise exception 'Status pengiriman yang sudah Terkirim tidak dapat mundur.';
  end if;
  update public.orders
  set shipping_status = p_shipping_status,
      tracking_number = nullif(v_tracking, ''),
      order_status = case
        when p_shipping_status = 'Shipped' and order_status = 'Processing' then 'Shipped'
        when p_shipping_status = 'Delivered' and order_status = 'Shipped' then 'Delivered'
        else order_status
      end,
      updated_at = now()
  where id = v_order.id;
  perform public.admin_audit(
    v_actor, 'shipping.manual_update', 'order', v_order.id::text,
    v_order.order_number || ': ' || v_order.shipping_status || ' -> ' || p_shipping_status,
    jsonb_build_object('before', v_order.shipping_status),
    jsonb_build_object('after', p_shipping_status, 'tracking', nullif(v_tracking, ''))
  );
end;
$$;

create or replace function public.admin_inspect_return(
  p_case_id uuid,
  p_decision text,
  p_note text
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageOrders');
  v_return public.return_cases%rowtype;
begin
  if p_decision is null or p_decision not in ('Approved', 'Rejected') then raise exception 'Keputusan inspeksi tidak valid.'; end if;
  if p_note is not null and (length(p_note) > 500 or p_note ~ '[[:cntrl:]]') then
    raise exception 'Catatan inspeksi tidak valid.';
  end if;
  select * into v_return from public.return_cases r where r.id = p_case_id for update;
  if not found then raise exception 'Kasus retur tidak ditemukan.'; end if;
  if v_return.inspection_status <> 'Pending' then raise exception 'Inspeksi sudah dilakukan.'; end if;
  update public.return_cases
  set inspection_status = p_decision,
      inspection_note = nullif(btrim(coalesce(p_note, '')), ''),
      inspected_by = (v_actor->>'id')::uuid,
      inspected_by_name = v_actor->>'name',
      inspected_at = now(), updated_at = now()
  where id = v_return.id;
  perform public.admin_audit(
    v_actor, 'return.inspection', 'return', v_return.id::text,
    'Inspeksi ' || v_return.order_number || ': ' || p_decision,
    null, jsonb_build_object('decision', p_decision, 'note', nullif(btrim(coalesce(p_note, '')), ''))
  );
end;
$$;

create or replace function public.admin_restock_return(p_case_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageOrders');
  v_return public.return_cases%rowtype;
  v_item jsonb;
  v_variant_id uuid;
  v_qty numeric;
  v_seen_variants text[] := array[]::text[];
begin
  perform public.admin_require_permission('canManageStock');
  select * into v_return from public.return_cases r where r.id = p_case_id for update;
  if not found then raise exception 'Kasus retur tidak ditemukan.'; end if;
  if v_return.inspection_status <> 'Approved' then raise exception 'Restok hanya setelah inspeksi disetujui.'; end if;
  if v_return.restocked then raise exception 'Barang retur ini sudah direstok.'; end if;
  if jsonb_typeof(v_return.items) <> 'array' or jsonb_array_length(v_return.items) = 0 then
    raise exception 'Item retur tidak tersedia untuk direstok.';
  end if;

  for v_item in select value from jsonb_array_elements(v_return.items) loop
    if jsonb_typeof(v_item) <> 'object' or v_item->>'variantId' is null
      or v_item->>'variantId' !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
      or jsonb_typeof(v_item->'qty') <> 'number' then
      raise exception 'Varian atau quantity retur tidak valid.';
    end if;
    v_variant_id := (v_item->>'variantId')::uuid;
    v_qty := (v_item->>'qty')::numeric;
    if v_qty <= 0 or v_qty <> trunc(v_qty) or v_qty > 1000 or v_variant_id::text = any(v_seen_variants) then
      raise exception 'Quantity atau varian retur tidak valid.';
    end if;
    v_seen_variants := v_seen_variants || v_variant_id::text;
    if not exists (
      select 1 from public.order_items oi
      where oi.order_id = v_return.order_id and oi.variant_id = v_variant_id
    ) then
      raise exception 'Varian retur tidak cocok dengan order.';
    end if;
    perform public.apply_inventory_change(
      v_variant_id, v_qty::integer, 0, 'Return received', 'Restok retur ' || v_return.order_number,
      'return', v_return.id::text, 'return-restock:' || v_return.id::text || ':' || v_variant_id::text, v_actor
    );
  end loop;

  update public.return_cases
  set restocked = true, restocked_at = now(), updated_at = now()
  where id = v_return.id;
  perform public.admin_audit(
    v_actor, 'return.restock', 'return', v_return.id::text,
    'Restok ' || v_return.order_number || ' selesai (terpisah dari refund)', null, null
  );
end;
$$;

create or replace function public.admin_mark_refund_processed(p_case_id uuid, p_reference text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageOrders');
  v_return public.return_cases%rowtype;
  v_order public.orders%rowtype;
  v_reference text := btrim(coalesce(p_reference, ''));
begin
  if v_reference = '' or length(v_reference) > 80 or v_reference ~ '[[:cntrl:]]' then
    raise exception 'Referensi refund wajib diisi (maks. 80 karakter).';
  end if;
  select * into v_return from public.return_cases r where r.id = p_case_id for update;
  if not found then raise exception 'Kasus retur tidak ditemukan.'; end if;
  if v_return.refund_status <> 'None' then raise exception 'Refund sudah dicatat pada kasus ini.'; end if;
  select * into v_order from public.orders o where o.id = v_return.order_id for update;
  if not found then raise exception 'Order tidak ditemukan.'; end if;
  if v_order.order_status not in ('Returned', 'Refunded') then
    raise exception 'Refund hanya dapat dicatat setelah order berstatus Retur Diterima.';
  end if;
  update public.return_cases
  set refund_status = 'Refunded', refund_reference = v_reference, refunded_at = now(), updated_at = now()
  where id = v_return.id;
  update public.orders
  set payment_status = 'Refunded', order_status = 'Refunded', updated_at = now()
  where id = v_order.id;
  perform public.admin_audit(
    v_actor, 'refund.recorded', 'return', v_return.id::text,
    'Refund dicatat untuk ' || v_return.order_number,
    null, jsonb_build_object('reference', v_reference)
  );
end;
$$;

create or replace function public.admin_set_admin_status(p_admin_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageAdmins');
  v_admin public.admin_users%rowtype;
begin
  if p_status is null or p_status not in ('Active', 'Inactive') then raise exception 'Status admin tidak valid.'; end if;
  perform pg_advisory_xact_lock(918273645);
  select * into v_admin from public.admin_users au where au.user_id = p_admin_id for update;
  if not found then raise exception 'Admin tidak ditemukan.'; end if;
  if v_admin.user_id = (v_actor->>'id')::uuid and p_status = 'Inactive' then
    raise exception 'Tidak dapat menonaktifkan akun sendiri.';
  end if;
  if v_admin.role = 'owner' and p_status = 'Inactive' and (
    select count(*) from public.admin_users au where au.role = 'owner' and au.is_active
  ) <= 1 then
    raise exception 'Minimal satu Owner aktif harus tersisa.';
  end if;
  update public.admin_users set is_active = (p_status = 'Active'), updated_at = now() where user_id = v_admin.user_id;
  perform public.admin_audit(
    v_actor, 'admin.status', 'admin', v_admin.user_id::text,
    v_admin.display_name || ': ' || case when v_admin.is_active then 'Active' else 'Inactive' end || ' -> ' || p_status,
    jsonb_build_object('before', case when v_admin.is_active then 'Active' else 'Inactive' end),
    jsonb_build_object('after', p_status)
  );
end;
$$;

create or replace function public.admin_update_settings(
  p_store_name text,
  p_support_email text,
  p_support_phone text,
  p_low_stock_threshold integer
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageSettings');
  v_name text := btrim(coalesce(p_store_name, ''));
  v_email text := lower(btrim(coalesce(p_support_email, '')));
  v_phone text := btrim(coalesce(p_support_phone, ''));
begin
  if v_name = '' or length(v_name) > 80 then raise exception 'Nama toko tidak valid.'; end if;
  if v_email !~ '^[^@]+@[^@]+[.][^@]+$' then raise exception 'Email support tidak valid.'; end if;
  if length(v_phone) > 30 or v_phone ~ '[[:cntrl:]]' then raise exception 'Telepon support tidak valid.'; end if;
  if p_low_stock_threshold is null or p_low_stock_threshold < 0 or p_low_stock_threshold > 1000 then
    raise exception 'Ambang stok rendah harus 0-1000.';
  end if;
  insert into public.store_settings (id) values (1) on conflict (id) do nothing;
  update public.store_settings
  set store_name = v_name, support_email = v_email, support_phone = v_phone,
      low_stock_threshold = p_low_stock_threshold,
      updated_by = (v_actor->>'id')::uuid, updated_by_name = v_actor->>'name', updated_at = now()
  where id = 1;
  perform public.admin_audit(
    v_actor, 'settings.update', 'settings', 'global', 'Pengaturan toko diperbarui', null, null
  );
end;
$$;

create or replace function public.admin_update_content(
  p_key text,
  p_title text,
  p_body text,
  p_is_published boolean default null
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_actor jsonb := public.admin_require_permission('canManageContent');
  v_title text := btrim(coalesce(p_title, ''));
  v_body text := btrim(coalesce(p_body, ''));
begin
  if p_key is null or p_key !~ '^[a-z0-9_.-]+$' then raise exception 'Kunci konten tidak valid.'; end if;
  if v_title = '' or length(v_title) > 120 or v_body = '' or length(v_body) > 4000 then
    raise exception 'Judul (1-120) atau isi (1-4000) konten tidak valid.';
  end if;
  update public.content_blocks
  set title = v_title, body = v_body,
      is_published = coalesce(p_is_published, is_published),
      updated_by = (v_actor->>'id')::uuid, updated_by_name = v_actor->>'name', updated_at = now()
  where key = p_key;
  if not found then raise exception 'Blok konten tidak ditemukan.'; end if;
  perform public.admin_audit(
    v_actor, 'content.update', 'content', p_key, 'Konten ' || p_key || ' diperbarui', null, null
  );
end;
$$;

-- Internal helpers are not callable by browser roles. Public admin RPCs are
-- executable by authenticated admins and the service role; each repeats its
-- own permission check.
revoke all on function public.apply_inventory_change(uuid, integer, integer, text, text, text, text, text, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.admin_validate_fit_sizes(uuid, jsonb) from public, anon, authenticated, service_role;

do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as signature
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'admin_adjust_stock', 'admin_set_product_status', 'admin_save_fit_product',
      'admin_transition_order_status', 'admin_update_shipping_status',
      'admin_inspect_return', 'admin_restock_return', 'admin_mark_refund_processed',
      'admin_set_admin_status', 'admin_update_settings', 'admin_update_content'
    )
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', r.signature);
    execute format('grant execute on function %s to authenticated, service_role', r.signature);
  end loop;
end $$;
