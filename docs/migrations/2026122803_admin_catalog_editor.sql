-- LOCAPOLA — Migration 03: Admin catalog/image editor access
-- Project: yfuaeebzpujijttgvsas (Locapola)
-- Purpose: lets a signed-in admin (row in public.admin_users) edit the storefront catalog,
--          product images (Storage bucket catalog-images), and info content blocks.
--          Also adds a one-time bootstrap RPC for the first owner account.
-- Scope: additive policies, grants, helper functions, and one public Storage bucket. No data changes.

-- ---------------------------------------------------------------------------
-- 1. Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.user_id = (select auth.uid())
      and au.is_active
      and au.role in ('owner', 'admin')
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.first_owner_available()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.admin_users);
$$;

revoke all on function public.first_owner_available() from public;
grant execute on function public.first_owner_available() to anon, authenticated;

-- One-time bootstrap: only works while admin_users is empty. Serialized with an advisory lock.
create or replace function public.claim_first_owner(p_display_name text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'Harus masuk terlebih dahulu.';
  end if;
  perform pg_advisory_xact_lock(7823649102345678);
  if exists (select 1 from public.admin_users) then
    raise exception 'Akun owner pertama sudah ada.';
  end if;
  insert into public.admin_users (user_id, display_name, role, is_active)
  values (uid, coalesce(nullif(btrim(p_display_name), ''), 'Owner'), 'owner', true);
  return 'owner';
end;
$$;

revoke all on function public.claim_first_owner(text) from public, anon;
grant execute on function public.claim_first_owner(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Admin read access to own role row
-- ---------------------------------------------------------------------------
grant select on table public.admin_users to authenticated;

create policy admin_users_select_own on public.admin_users
  for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 3. Catalog + content write access for active admins (owner/admin roles only)
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on table
  public.products,
  public.product_variants,
  public.product_images,
  public.content_blocks
to authenticated;

create policy categories_admin_read on public.categories
  for select to authenticated
  using (public.is_admin());

create policy products_admin_read on public.products
  for select to authenticated
  using (public.is_admin());
create policy products_admin_insert on public.products
  for insert to authenticated
  with check (public.is_admin());
create policy products_admin_update on public.products
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy products_admin_delete on public.products
  for delete to authenticated
  using (public.is_admin());

create policy product_variants_admin_read on public.product_variants
  for select to authenticated
  using (public.is_admin());
create policy product_variants_admin_insert on public.product_variants
  for insert to authenticated
  with check (public.is_admin());
create policy product_variants_admin_update on public.product_variants
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy product_variants_admin_delete on public.product_variants
  for delete to authenticated
  using (public.is_admin());

create policy product_images_admin_read on public.product_images
  for select to authenticated
  using (public.is_admin());
create policy product_images_admin_insert on public.product_images
  for insert to authenticated
  with check (public.is_admin());
create policy product_images_admin_update on public.product_images
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy product_images_admin_delete on public.product_images
  for delete to authenticated
  using (public.is_admin());

create policy content_blocks_admin_read on public.content_blocks
  for select to authenticated
  using (public.is_admin());
create policy content_blocks_admin_insert on public.content_blocks
  for insert to authenticated
  with check (public.is_admin());
create policy content_blocks_admin_update on public.content_blocks
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy content_blocks_admin_delete on public.content_blocks
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Public image bucket for catalog photos, upload limited to admins
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-images', 'catalog-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create policy catalog_images_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'catalog-images' and public.is_admin());

create policy catalog_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'catalog-images' and public.is_admin())
  with check (bucket_id = 'catalog-images' and public.is_admin());

create policy catalog_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'catalog-images' and public.is_admin());
