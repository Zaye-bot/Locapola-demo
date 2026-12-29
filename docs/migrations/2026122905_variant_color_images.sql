-- Associate each verified color photo with a concrete product variant.
-- Generic gallery images remain available, but are never used as a color fallback.
-- Photos for colors without a verified asset are intentionally not inserted.

create temporary table locapola_variant_image_seed (
  product_slug text not null,
  color_name text not null,
  storage_key text not null,
  alt_text text not null,
  sort_order integer not null
);

insert into locapola_variant_image_seed (product_slug, color_name, storage_key, alt_text, sort_order)
values
  ('viola-top', 'Denim', '/images/violatopdenim.png', 'Viola Top - Denim', 0),
  ('viola-top', 'Blue Stripe', '/images/violatopbluestripe.png', 'Viola Top - Blue Stripe', 1),
  ('viola-top', 'Ivory', '/images/violatopivory.png', 'Viola Top - Ivory', 2),
  ('aster-blouse', 'Mahogany', '/images/asterblousemahogany.png', 'Aster Blouse - Mahogany', 0),
  ('aster-blouse', 'Broken White', '/images/asterblousebrokenwhite.png', 'Aster Blouse - Broken White', 1),
  ('aster-blouse', 'Baby Pink', '/images/asterblousebabypink.png', 'Aster Blouse - Baby Pink', 2),
  ('aster-blouse', 'Butter', '/images/asterblousebutter.png', 'Aster Blouse - Butter', 3),
  ('aster-blouse', 'Soft Blue', '/images/asterblousesoftblue.png', 'Aster Blouse - Soft Blue', 4),
  ('polka-jacket', 'dark choco', '/images/polkadarkchoco.png', 'Polka Jacket - dark choco', 0),
  ('polka-jacket', 'white-black', '/images/polkawhiteblack.png', 'Polka Jacket - white-black', 1),
  ('polka-jacket', 'oat', '/images/polkaoat.png', 'Polka Jacket - oat', 2),
  ('polka-jacket', 'hazelnut', '/images/polkahazelnut.png', 'Polka Jacket - hazelnut', 3),
  ('petal-blouse', 'Mahogany', '/images/locapola-petal-mahogany.jpg', 'Petal Blouse - Mahogany', 0),
  ('petal-blouse', 'Black', '/images/petalblack.png', 'Petal Blouse - Black', 1),
  ('petal-blouse', 'Oat', '/images/petaloat.png', 'Petal Blouse - Oat', 2),
  ('ivy-pleats-pants', 'Ivory', '/images/ivyivory.png', 'Ivy Pleats Pants - Ivory', 0),
  ('ivy-pleats-pants', 'Beige', '/images/ivybeige.png', 'Ivy Pleats Pants - Beige', 1),
  ('ivy-pleats-pants', 'Mahogany', '/images/variants/ivy-mahogany.jpg', 'Ivy Pleats Pants - Mahogany', 2),
  ('ivy-pleats-pants', 'Black', '/images/ivyblack.png', 'Ivy Pleats Pants - Black', 3),
  ('mariposa-oneset', 'olive', '/images/variants/mariposa-olive.jpg', 'Mariposa Oneset - olive', 0),
  ('mariposa-oneset', 'nude', '/images/variants/mariposa-nude.jpg', 'Mariposa Oneset - nude', 1),
  ('mariposa-oneset', 'black', '/images/variants/mariposa-black.jpg', 'Mariposa Oneset - black', 2),
  ('camelia-blouse', 'Espresso', '/images/variants/camelia-espresso.jpg', 'Camelia Blouse - Espresso', 0),
  ('camelia-blouse', 'Porcelain', '/images/variants/camelia-porcelain.jpg', 'Camelia Blouse - Porcelain', 1),
  ('camelia-blouse', 'Dusty Pink', '/images/variants/camelia-dusty-pink.jpg', 'Camelia Blouse - Dusty Pink', 2),
  ('balloon-pants', 'ivory', '/images/variants/balloon-ivory.jpg', 'Balloon Pants - ivory', 0),
  ('balloon-pants', 'mahogany', '/images/variants/balloon-mahogany.jpg', 'Balloon Pants - mahogany', 1),
  ('balloon-pants', 'black', '/images/variants/balloon-black.jpg', 'Balloon Pants - black', 2),
  ('balloon-pants', 'beige', '/images/variants/balloon-beige.jpg', 'Balloon Pants - beige', 3),
  ('dahlia-oneset', 'oat', '/images/variants/dahlia-oat.jpg', 'Dahlia Oneset - oat', 0),
  ('dahlia-oneset', 'cream', '/images/variants/dahlia-cream.jpg', 'Dahlia Oneset - cream', 1),
  ('dahlia-oneset', 'dark brown', '/images/variants/dahlia-dark-brown.jpg', 'Dahlia Oneset - dark brown', 2),
  ('dahlia-oneset', 'brown', '/images/variants/dahlia-brown.jpg', 'Dahlia Oneset - brown', 3);

-- Remove only known broken legacy references. Valid gallery photos are retained.
delete from public.product_images pi
using public.products p
where pi.product_id = p.id
  and (
    (p.slug = 'viola-top' and pi.storage_key in ('/images/locapola-viola.jpg', '/images/locapola-viola-alt.jpg'))
    or (p.slug = 'petal-blouse' and pi.storage_key in ('/images/locapola-petal-1.jpg', '/images/locapola-petal-2.jpg'))
    or (p.slug = 'ivy-pleats-pants' and pi.storage_key = '/images/locapola-ivy-1.jpg')
  );

-- Update existing rows in place so their primary/gallery status is preserved.
update public.product_images pi
set
  variant_id = (
    select pv.id
    from public.product_variants pv
    join public.products p2 on p2.id = pv.product_id
    where p2.slug = seed.product_slug
      and pv.color_name = seed.color_name
      and pv.is_active
    order by pv.sort_order, pv.size_name
    limit 1
  ),
  alt_text = seed.alt_text,
  sort_order = seed.sort_order
from locapola_variant_image_seed seed
join public.products p on p.slug = seed.product_slug
where pi.product_id = p.id
  and pi.storage_key = seed.storage_key;

-- Insert missing color photos, choosing the first size variant for each color.
insert into public.product_images (product_id, variant_id, storage_key, alt_text, sort_order, is_primary)
select
  p.id,
  (
    select pv.id
    from public.product_variants pv
    where pv.product_id = p.id
      and pv.color_name = seed.color_name
      and pv.is_active
    order by pv.sort_order, pv.size_name
    limit 1
  ),
  seed.storage_key,
  seed.alt_text,
  seed.sort_order,
  seed.sort_order = 0 and not exists (
    select 1
    from public.product_images existing
    where existing.product_id = p.id
      and existing.is_primary
  )
from locapola_variant_image_seed seed
join public.products p on p.slug = seed.product_slug
where exists (
    select 1
    from public.product_variants pv
    where pv.product_id = p.id
      and pv.color_name = seed.color_name
      and pv.is_active
  )
  and not exists (
    select 1
    from public.product_images existing
    where existing.product_id = p.id
      and existing.storage_key = seed.storage_key
  );

-- Repair a missing primary without changing an existing primary choice.
with candidates as (
  select distinct on (pi.product_id) pi.id, pi.product_id
  from public.product_images pi
  join public.products p on p.id = pi.product_id
  where p.slug in (select distinct product_slug from locapola_variant_image_seed)
    and not exists (
      select 1
      from public.product_images other
      where other.product_id = pi.product_id
        and other.is_primary
    )
  order by pi.product_id, pi.sort_order, pi.id
)
update public.product_images pi
set is_primary = true
from candidates
where pi.id = candidates.id;

drop table locapola_variant_image_seed;
