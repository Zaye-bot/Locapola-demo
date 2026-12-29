-- Read-only availability for published products and active variants.
-- No inventory quantities or write privileges are changed.
grant select on public.inventory to anon, authenticated;

create policy inventory_public_read on public.inventory
for select to anon, authenticated
using (
  exists (
    select 1
    from public.product_variants v
    join public.products p on p.id = v.product_id
    where v.id = inventory.variant_id
      and v.is_active = true
      and p.status = 'published'
  )
);
