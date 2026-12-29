-- LOCAPOLA — Admin product creation and safe publishing
-- Creates new products as draft only. Existing catalog rows are not changed.
-- New variants receive an explicit zero stock ledger row; no stock is guessed.

create or replace function public.create_store_product(
  p_slug text,
  p_name text,
  p_description text,
  p_base_price_idr bigint,
  p_category_id uuid,
  p_measurement_spec jsonb,
  p_variants jsonb
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
  v_product_id uuid;
  v_variant_id uuid;
  v_variant jsonb;
  v_color text;
  v_size text;
  v_variants jsonb := '[]'::jsonb;
  v_index integer;
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'Akses ditolak. Hanya Owner atau Admin yang dapat menambah produk.';
  end if;

  select au.role into v_role
  from public.admin_users au
  where au.user_id = v_uid and au.is_active;

  p_slug := lower(btrim(p_slug));
  p_name := btrim(p_name);
  p_description := coalesce(btrim(p_description), '');

  if p_slug is null or p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug produk tidak valid.';
  end if;
  if p_name is null or length(p_name) = 0 or length(p_name) > 120 then
    raise exception 'Nama produk wajib diisi (maksimal 120 karakter).';
  end if;
  if length(p_description) > 1000 then
    raise exception 'Deskripsi produk maksimal 1000 karakter.';
  end if;
  if p_base_price_idr is null or p_base_price_idr < 0 then
    raise exception 'Harga produk harus berupa angka bulat dan tidak boleh minus.';
  end if;
  if p_category_id is null or not exists (
    select 1 from public.categories c
    where c.id = p_category_id and c.is_active
  ) then
    raise exception 'Kategori produk tidak valid.';
  end if;
  if p_measurement_spec is null or jsonb_typeof(p_measurement_spec) <> 'object' then
    raise exception 'Spesifikasi produk harus berupa objek JSON.';
  end if;
  if p_variants is null
    or jsonb_typeof(p_variants) <> 'array'
    or jsonb_array_length(p_variants) = 0
    or jsonb_array_length(p_variants) > 50 then
    raise exception 'Tambahkan minimal satu dan maksimal 50 varian produk.';
  end if;

  insert into public.products (
    slug,
    name,
    description,
    base_price_idr,
    status,
    category_id,
    measurement_spec,
    is_featured,
    is_new,
    published_at
  ) values (
    p_slug,
    p_name,
    p_description,
    p_base_price_idr,
    'draft',
    p_category_id,
    p_measurement_spec,
    false,
    false,
    null
  ) returning id into v_product_id;

  for v_index in 0..(jsonb_array_length(p_variants) - 1) loop
    v_variant := p_variants->v_index;
    if jsonb_typeof(v_variant) <> 'object' then
      raise exception 'Data varian produk tidak valid.';
    end if;

    v_color := coalesce(btrim(v_variant->>'color_name'), '');
    v_size := btrim(v_variant->>'size_name');
    if v_size is null or length(v_size) = 0 or length(v_size) > 80 then
      raise exception 'Ukuran varian wajib diisi (maksimal 80 karakter).';
    end if;
    if length(v_color) > 80 then
      raise exception 'Nama warna varian maksimal 80 karakter.';
    end if;

    insert into public.product_variants (
      product_id,
      color_name,
      size_name,
      is_active,
      sort_order
    ) values (
      v_product_id,
      v_color,
      v_size,
      true,
      v_index
    ) returning id into v_variant_id;

    -- Owner-supplied stock remains zero until the owner explicitly adjusts it.
    insert into public.inventory (
      variant_id,
      quantity_on_hand,
      quantity_reserved,
      low_stock_threshold
    ) values (v_variant_id, 0, 0, 0);

    v_variants := v_variants || jsonb_build_array(
      jsonb_build_object(
        'id', v_variant_id,
        'color_name', v_color,
        'size_name', v_size
      )
    );
  end loop;

  insert into public.audit_logs (
    actor_user_id,
    actor_role,
    action,
    entity_type,
    entity_id,
    new_value
  ) values (
    v_uid,
    v_role,
    'product.created',
    'product',
    v_product_id::text,
    jsonb_build_object('slug', p_slug, 'status', 'draft')
  );

  return jsonb_build_object(
    'product_id', v_product_id,
    'variants', v_variants
  );
exception
  when unique_violation then
    raise exception 'Slug produk atau kombinasi warna/ukuran sudah digunakan.';
end;
$$;

create or replace function public.publish_store_product(p_product_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
  v_status text;
  v_missing_colors text;
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'Akses ditolak. Hanya Owner atau Admin yang dapat menerbitkan produk.';
  end if;

  select au.role into v_role
  from public.admin_users au
  where au.user_id = v_uid and au.is_active;

  select p.status into v_status
  from public.products p
  where p.id = p_product_id;
  if not found then
    raise exception 'Produk tidak ditemukan.';
  end if;
  if v_status = 'published' then
    return;
  end if;
  if v_status = 'archived' then
    raise exception 'Produk yang diarsipkan tidak dapat diterbitkan langsung.';
  end if;

  if not exists (
    select 1 from public.product_images pi
    where pi.product_id = p_product_id
  ) then
    raise exception 'Tambahkan minimal satu foto sebelum menerbitkan produk.';
  end if;

  if not exists (
    select 1 from public.product_variants pv
    where pv.product_id = p_product_id
      and pv.is_active
      and btrim(pv.size_name) <> ''
  ) then
    raise exception 'Tambahkan minimal satu ukuran sebelum menerbitkan produk.';
  end if;

  -- A color may share one verified photo across its sizes, but every color
  -- must have an explicitly related image. Generic photos are never guessed
  -- as a substitute for a missing color photo.
  select string_agg(missing.color_name, ', ' order by missing.color_name)
  into v_missing_colors
  from (
    select distinct pv.color_name
    from public.product_variants pv
    where pv.product_id = p_product_id
      and pv.is_active
      and pv.normalized_color <> ''
      and not exists (
        select 1
        from public.product_variants pv2
        join public.product_images pi on pi.variant_id = pv2.id
        where pv2.product_id = pv.product_id
          and pv2.is_active
          and pv2.normalized_color = pv.normalized_color
      )
  ) missing;

  if v_missing_colors is not null then
    raise exception 'Foto warna berikut belum dilengkapi: %.', v_missing_colors;
  end if;

  update public.products
  set status = 'published',
      published_at = coalesce(published_at, now())
  where id = p_product_id;

  insert into public.audit_logs (
    actor_user_id,
    actor_role,
    action,
    entity_type,
    entity_id,
    new_value
  ) values (
    v_uid,
    v_role,
    'product.published',
    'product',
    p_product_id::text,
    jsonb_build_object('status', 'published')
  );
end;
$$;

revoke all on function public.create_store_product(text, text, text, bigint, uuid, jsonb, jsonb) from public, anon;
grant execute on function public.create_store_product(text, text, text, bigint, uuid, jsonb, jsonb) to authenticated;
revoke all on function public.publish_store_product(uuid) from public, anon;
grant execute on function public.publish_store_product(uuid) to authenticated;
