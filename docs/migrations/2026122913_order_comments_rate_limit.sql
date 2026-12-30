-- LOCAPOLA — Migration 13: Order comments with server-side rate limiting
-- Creates order_comments table (if missing) and adds rate limiting trigger.

-- -------------------------------------------------------------------
-- 1. Table (idempotent)
-- -------------------------------------------------------------------
create table if not exists public.order_comments (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null default '',
  customer_email text,
  message text not null check (length(btrim(message)) > 0),
  rating integer not null default 5 check (rating between 1 and 5),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------------------
-- 2. Rate limiting via trigger
-- -------------------------------------------------------------------
create or replace function public.check_comment_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_last timestamptz;
begin
  select max(created_at) into v_last
  from public.order_comments
  where customer_email is not distinct from NEW.customer_email;

  if v_last is not null and NEW.created_at - v_last < interval '60 seconds' then
    raise exception 'Terlalu banyak komentar. Tunggu 60 detik sebelum mengirim lagi.'
      using errcode = 'P0001';
  end if;

  return NEW;
end;
$$;

drop trigger if exists order_comments_rate_limit on public.order_comments;
create trigger order_comments_rate_limit
  before insert on public.order_comments
  for each row execute function public.check_comment_rate_limit();

-- -------------------------------------------------------------------
-- 3. RLS
-- -------------------------------------------------------------------
alter table public.order_comments enable row level security;

-- Anyone can read published comments.
create policy order_comments_public_read on public.order_comments
  for select to anon, authenticated
  using (is_published = true);

-- Anyone can insert (with rate limiting trigger).
create policy order_comments_insert on public.order_comments
  for insert to anon, authenticated
  with check (true);

-- Only admins can update (publish/unpublish).
create policy order_comments_admin_update on public.order_comments
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- -------------------------------------------------------------------
-- 4. Grants
-- -------------------------------------------------------------------
grant select, insert on table public.order_comments to anon, authenticated;
grant update on table public.order_comments to authenticated;
