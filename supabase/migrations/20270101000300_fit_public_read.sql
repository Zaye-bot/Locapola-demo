-- Publish only enabled Fit Assistant recommendations to storefront readers.
-- Disabled rows remain visible only through the existing admin policy.
alter table public.product_fit_assistant enable row level security;

drop policy if exists product_fit_assistant_public_read on public.product_fit_assistant;
create policy product_fit_assistant_public_read
on public.product_fit_assistant for select to anon, authenticated
using (enabled = true);

grant select on public.product_fit_assistant to anon;
grant select on public.product_fit_assistant to authenticated;
