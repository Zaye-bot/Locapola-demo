-- LOCAPOLA — Safe product editing and publishing
-- Adds an atomic admin update operation and centralizes publish readiness checks.
-- Existing rows are not seeded or rewritten by this migration.

create or replace function public.assert_store_product_publishable(p_product_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_missing_colors text;
begin
  if not exists (select 1 from public.products p where p.id = p_product_id) then
    raise exception 'Produk tidak ditemukan.';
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

  if exists (
    select 1 from public.product_variants pv
    where pv.product_id = p_product_id
      and pv.is_active
      and btrim(pv.size_name) = ''
  ) then
    raise exception 'Semua varian yang aktif harus memiliki ukuran.';
  end if;

  -- A photo must be explicitly related to a variant of the same color.
  -- Generic photos never substitute for a missing color photo. Empty and
  -- "default" colors represent products without a color choice in the UI.
  select string_agg(missing.color_name, ', ' order by missing.color_name)
  into v_missing_colors
  from (
    select distinct pv.color_name
    from public.product_variants pv
    where pv.product_id = p_product_id
      and pv.is_active
      and coalesce(pv.normalized_color, '') not in ('', 'default')
      and not exists (
        select 1
        from public.product_variants pv2
        join public.product_images pi on pi.variant_id = pv2.id
        where pv2.product_id = pv.product_id
          and pv2.is_active
          and coalesce(pv2.normalized_color, '') = pv.normalized_color
      )
  ) missing;

  if v_missing_colors is not null then
    raise exception 'Foto warna berikut belum dilengkapi: %.', v_missing_colors;
  end if;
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
  if v_status = 'archived' then
    raise exception 'Produk yang diarsipkan tidak dapat diterbitkan langsung.';
  end if;

  -- Validate even when the row is already published. This is called by the
  -- atomic update function after detail edits as well as by the publish button.
  perform public.assert_store_product_publishable(p_product_id);

  if v_status = 'published' then
    return;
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

create or replace function public.update_store_product(
  p_product_id uuid,
  p_name text,
  p_description text,
  p_base_price_idr bigint,
  p_category_id uuid,
  p_detail text,
  p_status text
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
  v_old_status text;
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'Akses ditolak. Hanya Owner atau Admin yang dapat mengubah produk.';
  end if;

  select au.role into v_role
  from public.admin_users au
  where au.user_id = v_uid and au.is_active;

  p_name := btrim(p_name);
  p_description := coalesce(btrim(p_description), '');
  p_detail := coalesce(btrim(p_detail), '');

  if p_name is null or length(p_name) = 0 or length(p_name) > 120 then
    raise exception 'Nama produk wajib diisi (maksimal 120 karakter).';
  end if;
  if length(p_description) > 1000 or length(p_detail) > 1000 then
    raise exception 'Deskripsi dan detail ukuran maksimal 1000 karakter.';
  end if;
  if p_base_price_idr is null or p_base_price_idr < 0 then
    raise exception 'Harga produk harus berupa angka bulat dan tidak boleh minus.';
  end if;
  if p_status is null or p_status not in ('draft', 'published') then
    raise exception 'Status produk tidak valid.';
  end if;
  if p_category_id is not null and not exists (
    select 1 from public.categories c
    where c.id = p_category_id and c.is_active
  ) then
    raise exception 'Kategori produk tidak valid.';
  end if;

  select p.status into v_old_status
  from public.products p
  where p.id = p_product_id
  for update;
  if not found then
    raise exception 'Produk tidak ditemukan.';
  end if;
  if v_old_status = 'archived' and p_status = 'published' then
    raise exception 'Produk yang diarsipkan tidak dapat diterbitkan langsung.';
  end if;

  -- The status is changed only by publish_store_product or the explicit draft
  -- branch below. Any readiness error rolls back this entire transaction.
  update public.products
  set name = p_name,
      description = p_description,
      base_price_idr = p_base_price_idr,
      category_id = p_category_id,
      measurement_spec = case
        when p_detail = '' then measurement_spec - 'deets'
        else measurement_spec || jsonb_build_object('deets', p_detail)
      end
  where id = p_product_id;

  if p_status = 'published' then
    perform public.publish_store_product(p_product_id);
  else
    update public.products
    set status = 'draft'
    where id = p_product_id;
  end if;

  insert into public.audit_logs (
    actor_user_id,
    actor_role,
    action,
    entity_type,
    entity_id,
    old_value,
    new_value
  ) values (
    v_uid,
    v_role,
    'product.updated',
    'product',
    p_product_id::text,
    jsonb_build_object('status', v_old_status),
    jsonb_build_object('status', p_status)
  );
end;
$$;

revoke all on function public.assert_store_product_publishable(uuid) from public, anon;
grant execute on function public.assert_store_product_publishable(uuid) to authenticated;
revoke all on function public.publish_store_product(uuid) from public, anon;
grant execute on function public.publish_store_product(uuid) to authenticated;
revoke all on function public.update_store_product(uuid, text, text, bigint, uuid, text, text) from public, anon;
grant execute on function public.update_store_product(uuid, text, text, bigint, uuid, text, text) to authenticated;
