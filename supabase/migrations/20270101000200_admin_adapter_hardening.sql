-- Hardening for the admin adapter RPCs. This migration only replaces functions;
-- table grants, RLS policies, and existing data are left unchanged.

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
  v_existing_id uuid;
begin
  if p_delta is null or p_delta = 0 or p_delta < -1000 or p_delta > 1000 then
    raise exception 'Perubahan stok harus bilangan bulat bukan nol (maks. 1000).';
  end if;
  if p_reason is null or p_reason not in ('Initial stock', 'Manual adjustment', 'Order reserved', 'Order cancelled', 'Return received', 'Damaged', 'Restock', 'Correction') then
    raise exception 'Alasan perubahan stok tidak valid.';
  end if;
  if p_idempotency_key is null or btrim(p_idempotency_key) = ''
    or length(p_idempotency_key) > 200 or p_idempotency_key ~ '[[:cntrl:]]' then
    raise exception 'Kunci idempotency perubahan stok tidak valid.';
  end if;

  -- Hold the same advisory lock used by apply_inventory_change across the
  -- existence check and insert. A retry therefore returns the original ID
  -- without writing a second stock movement or audit entry.
  perform pg_advisory_xact_lock(hashtext(p_idempotency_key)::bigint);
  select id into v_existing_id
  from public.inventory_movements
  where idempotency_key = p_idempotency_key;
  if found then return v_existing_id; end if;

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
    if length(v_variant_label) > 80 then raise exception 'Label varian tidak valid.'; end if;
    if (v_variant_label = '') <> (coalesce(v_size->>'variantId', '') = '') then
      raise exception 'Varian ukuran harus memiliki ID dan label yang sesuai.';
    end if;
    v_label_key := lower(coalesce(v_variant_label, '*') || ':' || v_size_label);
    if v_label_key = any(v_labels) then raise exception 'Label ukuran wajib unik.'; end if;
    v_labels := v_labels || v_label_key;

    if v_variant_label = '' then
      -- Generic size rows must still refer to a real catalog size. Otherwise
      -- a crafted RPC could enable Fit data for a size that does not exist.
      if not exists (
        select 1 from public.product_variants pv
        where pv.product_id = p_product_id and pv.size_name = v_size_label
      ) then
        raise exception 'Ukuran tidak tersedia pada varian katalog.';
      end if;
    else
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
      if v_measurement->'min' is null or jsonb_typeof(v_measurement->'min') is distinct from 'number'
        or v_measurement->'max' is null or jsonb_typeof(v_measurement->'max') is distinct from 'number' then
        raise exception 'Nilai dimensi harus berupa angka.';
      end if;
      v_min := (v_measurement->>'min')::numeric;
      v_max := (v_measurement->>'max')::numeric;
      if v_min is null or v_max is null or v_min <= 0 or v_max < v_min then raise exception 'Rentang dimensi tidak valid.'; end if;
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
  v_variant record;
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

    -- Enabling Fit data requires coverage for every active variant. Generic
    -- size rows cover all colors with the same size label.
    for v_variant in
      select pv.id, pv.size_name from public.product_variants pv
      where pv.product_id = p_product_id and pv.is_active
    loop
      if not exists (
        select 1 from jsonb_array_elements(p_sizes) s
        where nullif(s.value->>'variantId', '')::uuid = v_variant.id
          or (coalesce(s.value->>'variantId', '') = '' and s.value->>'sizeLabel' = v_variant.size_name)
      ) then
        raise exception 'Ukuran Fit Assistant untuk seluruh varian aktif belum lengkap.';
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
  if p_expected_shipping_status is null or v_order.shipping_status <> p_expected_shipping_status then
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
