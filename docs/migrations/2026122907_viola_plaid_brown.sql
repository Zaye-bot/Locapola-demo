-- Add the owner-supplied Viola Top Plaid Brown photo and make it the first color image.
-- The statements are idempotent so the migration can be replayed safely.

update public.product_images pi
set is_primary = false
from public.products p
where pi.product_id = p.id
  and p.slug = 'viola-top';

insert into public.product_images (
  product_id,
  variant_id,
  storage_key,
  alt_text,
  sort_order,
  is_primary
)
select
  p.id,
  (
    select pv.id
    from public.product_variants pv
    where pv.product_id = p.id
      and pv.color_name = 'Plaid Brown'
      and pv.is_active
    order by pv.sort_order, pv.size_name
    limit 1
  ),
  '/images/variants/viola-plaid-brown.png',
  'Viola Top - Plaid Brown',
  0,
  true
from public.products p
where p.slug = 'viola-top'
  and exists (
    select 1
    from public.product_variants pv
    where pv.product_id = p.id
      and pv.color_name = 'Plaid Brown'
      and pv.is_active
  )
  and not exists (
    select 1
    from public.product_images existing
    where existing.product_id = p.id
      and existing.storage_key = '/images/variants/viola-plaid-brown.png'
  );

-- Also associate an existing row if one was uploaded before this migration.
update public.product_images pi
set
  variant_id = (
    select pv.id
    from public.products p2
    join public.product_variants pv on pv.product_id = p2.id
    where p2.slug = 'viola-top'
      and pv.color_name = 'Plaid Brown'
      and pv.is_active
    order by pv.sort_order, pv.size_name
    limit 1
  ),
  alt_text = 'Viola Top - Plaid Brown',
  sort_order = 0,
  is_primary = true
from public.products p
where pi.product_id = p.id
  and p.slug = 'viola-top'
  and pi.storage_key = '/images/variants/viola-plaid-brown.png';

-- Keep the remaining Viola color photos in the same order as the catalog.
update public.product_images pi
set
  is_primary = false,
  sort_order = case pi.storage_key
    when '/images/violatopdenim.png' then 1
    when '/images/violatopbluestripe.png' then 2
    when '/images/violatopivory.png' then 3
    else pi.sort_order
  end
from public.products p
where pi.product_id = p.id
  and p.slug = 'viola-top'
  and pi.storage_key in (
    '/images/violatopdenim.png',
    '/images/violatopbluestripe.png',
    '/images/violatopivory.png'
  );
