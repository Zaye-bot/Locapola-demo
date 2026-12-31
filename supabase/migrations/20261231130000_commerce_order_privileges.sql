-- Edge Functions use the service role for verified server-side order writes.
-- Keep guest and anonymous clients without any table-level order access.
revoke all on public.orders, public.order_items from anon;
revoke insert, update, delete on public.orders, public.order_items from authenticated;
grant select on public.orders, public.order_items to authenticated;
grant select, insert, update on public.orders, public.order_items to service_role;

-- No guest SELECT policy is created: guest status is resolved only by the
-- server after comparing the order number with the hashed access token.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
