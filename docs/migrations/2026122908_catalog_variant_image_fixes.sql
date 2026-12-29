-- Correct catalog variants and explicit color-photo relations.
-- Leody has one generic photo and no color variants.
-- Kenanga has the four colors listed in the supplied catalog reference.
-- Camelia defaults to Porcelain. Poppy data and Mariposa variant relations are unchanged.

create temporary table locapola_catalog_fix_variants (
  product_slug text not null,
  color_name text not null,
  size_name text not null,
  sort_order integer not null
);

insert into locapola_catalog_fix_variants (product_slug, color_name, size_name, sort_order)
values
  ('leody-oneset', 'Default', 'S/M', 0),
  ('leody-oneset', 'Default', 'L/XL', 1),
  ('kenanga-tunik', 'Sage Green', 'S/M', 0),
  ('kenanga-tunik', 'Sage Green', 'L/XL', 1),
  ('kenanga-tunik', 'Soft Pink', 'S/M', 2),
  ('kenanga-tunik', 'Soft Pink', 'L/XL', 3),
  ('kenanga-tunik', 'Rose Pink', 'S/M', 4),
  ('kenanga-tunik', 'Rose Pink', 'L/XL', 5),
  ('kenanga-tunik', 'Ivory', 'S/M', 6),
  ('kenanga-tunik', 'Ivory', 'L/XL', 7);

-- Remove the incorrect color choices from Leody and the default choices from Kenanga.
update public.product_variants pv
set is_active = false
from public.products p
where p.id = pv.product_id
  and (
    (p.slug = 'leody-oneset' and coalesce(pv.normalized_color, '') <> 'default')
    or (p.slug = 'kenanga-tunik' and coalesce(pv.normalized_color, '') = 'default')
  );

-- Upsert the verified size/color combinations without inventing stock or prices.
insert into public.product_variants (
  product_id, sku, color_name, size_name, price_override_idr, is_active, sort_order
)
select
  p.id, null, seed.color_name, seed.size_name, null, true, seed.sort_order
from locapola_catalog_fix_variants seed
join public.products p on p.slug = seed.product_slug
on conflict (product_id, normalized_color, normalized_size) do update set
  color_name = excluded.color_name,
  size_name = excluded.size_name,
  is_active = true,
  sort_order = excluded.sort_order,
  updated_at = now();

-- Make Porcelain the first Camelia choice so it is also the default detail image.
update public.product_variants pv
set sort_order = seed.sort_order,
    is_active = true
from public.products p,
     (values
       ('Porcelain', 0),
       ('Dusty Pink', 1),
       ('Espresso', 2)
     ) as seed(color_name, sort_order)
where p.id = pv.product_id
  and p.slug = 'camelia-blouse'
  and pv.color_name = seed.color_name;

-- Keep the catalog swatches aligned with the verified catalog reference.
update public.products
set measurement_spec = jsonb_set(
  coalesce(measurement_spec, '{}'::jsonb),
  '{swatch_colors}',
  '{}'::jsonb,
  true
)
where slug = 'leody-oneset';

update public.products
set measurement_spec = jsonb_set(
  coalesce(measurement_spec, '{}'::jsonb),
  '{swatch_colors}',
  '{"Sage Green":"#9CAF9C","Soft Pink":"#EBC2C6","Rose Pink":"#C77E89","Ivory":"#F7F2E7"}'::jsonb,
  true
)
where slug = 'kenanga-tunik';

update public.products
set measurement_spec = jsonb_set(
  coalesce(measurement_spec, '{}'::jsonb),
  '{swatch_colors}',
  '{"Porcelain":"#F7F4EE","Dusty Pink":"#EBC2C6","Espresso":"#3B2A1E"}'::jsonb,
  true
)
where slug = 'camelia-blouse';

-- Replace only the known image sets for the three products being corrected.
delete from public.product_images pi
using public.products p
where pi.product_id = p.id
  and p.slug in ('leody-oneset', 'kenanga-tunik', 'camelia-blouse');

insert into public.product_images (
  product_id, variant_id, storage_key, alt_text, sort_order, is_primary
)
select p.id, null, '/images/leodyoneset.png', 'Leody Oneset - foto 1', 0, true
from public.products p
where p.slug = 'leody-oneset';

create temporary table locapola_catalog_fix_images (
  product_slug text not null,
  color_name text not null,
  size_name text not null,
  storage_key text not null,
  alt_text text not null,
  sort_order integer not null,
  is_primary boolean not null
);

insert into locapola_catalog_fix_images (
  product_slug, color_name, size_name, storage_key, alt_text, sort_order, is_primary
)
values
  ('kenanga-tunik', 'Sage Green', 'S/M', '/images/variants/kenanga-sage-green.jpg', 'Kenanga Tunik - Sage Green', 0, true),
  ('kenanga-tunik', 'Soft Pink', 'S/M', '/images/variants/kenanga-soft-pink.jpg', 'Kenanga Tunik - Soft Pink', 1, false),
  ('kenanga-tunik', 'Rose Pink', 'S/M', '/images/variants/kenanga-rose-pink.jpg', 'Kenanga Tunik - Rose Pink', 2, false),
  ('kenanga-tunik', 'Ivory', 'S/M', '/images/variants/kenanga-ivory.jpg', 'Kenanga Tunik - Ivory', 3, false),
  ('camelia-blouse', 'Porcelain', 'One Size', '/images/variants/camelia-porcelain.jpg', 'Camelia Blouse - Porcelain', 0, true),
  ('camelia-blouse', 'Dusty Pink', 'One Size', '/images/variants/camelia-dusty-pink.jpg', 'Camelia Blouse - Dusty Pink', 1, false),
  ('camelia-blouse', 'Espresso', 'One Size', '/images/variants/camelia-espresso.jpg', 'Camelia Blouse - Espresso', 2, false);

insert into public.product_images (
  product_id, variant_id, storage_key, alt_text, sort_order, is_primary
)
select
  p.id,
  pv.id,
  seed.storage_key,
  seed.alt_text,
  seed.sort_order,
  seed.is_primary
from locapola_catalog_fix_images seed
join public.products p on p.slug = seed.product_slug
join public.product_variants pv
  on pv.product_id = p.id
  and pv.color_name = seed.color_name
  and pv.size_name = seed.size_name
  and pv.is_active;

-- New active variants retain the owner-supplied zero stock default.
insert into public.inventory (variant_id, quantity_on_hand, quantity_reserved, low_stock_threshold)
select pv.id, 0, 0, 0
from public.product_variants pv
join public.products p on p.id = pv.product_id
where p.slug in ('leody-oneset', 'kenanga-tunik')
  and pv.is_active
on conflict (variant_id) do nothing;

drop table locapola_catalog_fix_images;
drop table locapola_catalog_fix_variants;
