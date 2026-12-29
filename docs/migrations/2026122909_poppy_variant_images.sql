-- Configure Poppy Smock Top from the eight explicitly supplied collage positions.
-- Keep the existing One Size measurement specification and owner-supplied zero stock.

create temporary table locapola_poppy_variant_seed (
  color_name text not null,
  size_name text not null,
  sort_order integer not null
);

insert into locapola_poppy_variant_seed (color_name, size_name, sort_order)
values
  ('Butter cream', 'One Size', 0),
  ('Polka white', 'One Size', 1),
  ('Gingham pinkbrown', 'One Size', 2),
  ('Oat', 'One Size', 3),
  ('Mahogany', 'One Size', 4),
  ('Soft yellow (floral)', 'One Size', 5),
  ('Floral blue', 'One Size', 6),
  ('Polka brown', 'One Size', 7);

-- Retire the old generic default choice while preserving its historical row.
update public.product_variants pv
set is_active = false, updated_at = now()
from public.products p
where p.id = pv.product_id
  and p.slug = 'poppy-smock-top'
  and coalesce(pv.normalized_color, '') = 'default';

insert into public.product_variants (
  product_id, sku, color_name, size_name, price_override_idr, is_active, sort_order
)
select
  p.id, null, seed.color_name, seed.size_name, null, true, seed.sort_order
from locapola_poppy_variant_seed seed
join public.products p on true
where p.slug = 'poppy-smock-top'
on conflict (product_id, normalized_color, normalized_size) do update set
  color_name = excluded.color_name,
  size_name = excluded.size_name,
  is_active = true,
  sort_order = excluded.sort_order,
  updated_at = now();

create temporary table locapola_poppy_image_seed (
  color_name text not null,
  size_name text not null,
  storage_key text not null,
  alt_text text not null,
  sort_order integer not null,
  is_primary boolean not null
);

insert into locapola_poppy_image_seed (
  color_name, size_name, storage_key, alt_text, sort_order, is_primary
)
values
  ('Butter cream', 'One Size', '/images/variants/poppy-butter-cream.jpg', 'Poppy Smock Top - Butter cream', 0, true),
  ('Polka white', 'One Size', '/images/variants/poppy-polka-white.jpg', 'Poppy Smock Top - Polka white', 1, false),
  ('Gingham pinkbrown', 'One Size', '/images/variants/poppy-gingham-pinkbrown.jpg', 'Poppy Smock Top - Gingham pinkbrown', 2, false),
  ('Oat', 'One Size', '/images/variants/poppy-oat.jpg', 'Poppy Smock Top - Oat', 3, false),
  ('Mahogany', 'One Size', '/images/variants/poppy-mahogany.jpg', 'Poppy Smock Top - Mahogany', 4, false),
  ('Soft yellow (floral)', 'One Size', '/images/variants/poppy-soft-yellow-floral.jpg', 'Poppy Smock Top - Soft yellow (floral)', 5, false),
  ('Floral blue', 'One Size', '/images/variants/poppy-floral-blue.jpg', 'Poppy Smock Top - Floral blue', 6, false),
  ('Polka brown', 'One Size', '/images/variants/poppy-polka-brown.jpg', 'Poppy Smock Top - Polka brown', 7, false);

-- Replace only the audited generic collage and images owned by this seed.
delete from public.product_images pi
using public.products p
where pi.product_id = p.id
  and p.slug = 'poppy-smock-top'
  and (
    pi.storage_key = '/images/poppy%20snoucktop.png'
    or exists (
      select 1 from locapola_poppy_image_seed seed
      where seed.storage_key = pi.storage_key
    )
  );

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
from locapola_poppy_image_seed seed
join public.products p on p.slug = 'poppy-smock-top'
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
where p.slug = 'poppy-smock-top'
  and pv.is_active
  and coalesce(pv.normalized_color, '') <> 'default'
on conflict (variant_id) do nothing;

drop table locapola_poppy_image_seed;
drop table locapola_poppy_variant_seed;
