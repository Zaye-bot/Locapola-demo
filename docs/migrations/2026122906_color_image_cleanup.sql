-- Remove ambiguous editorial/montage rows after the explicit color-photo migration.
-- These rows either duplicate another product's photo or contain several colors in one image.
-- The source files remain available for editorial use; only catalog associations are removed.

delete from public.product_images pi
using public.products p
where pi.product_id = p.id
  and (
    (p.slug = 'aster-blouse' and pi.storage_key in (
      '/images/locapola-aster.jpg',
      '/images/locapola-aster-alt.jpg'
    ))
    or (p.slug = 'polka-jacket' and pi.storage_key in (
      '/images/locapola-polka.jpg',
      '/images/locapola-polka-alt.jpg'
    ))
    or (p.slug = 'petal-blouse' and pi.storage_key in (
      '/images/locapola-petal-oat.jpg',
      '/images/locapola-petal-black.jpg'
    ))
    or (p.slug = 'ivy-pleats-pants' and pi.storage_key = '/images/locapola-ivy-pants.jpg')
    or (p.slug = 'mariposa-oneset' and pi.storage_key = '/images/mariposaoneset.png')
    or (p.slug = 'balloon-pants' and pi.storage_key = '/images/balloonpants.png')
    or (p.slug = 'dahlia-oneset' and pi.storage_key = '/images/dahliaoneset.png')
  );

-- Keep exactly one cover photo per product with color photos: the first explicit color image.
-- Products without color photos retain their existing primary gallery image.
with first_color_images as (
  select distinct on (product_id) id, product_id
  from public.product_images
  where variant_id is not null
  order by product_id, sort_order, id
)
update public.product_images pi
set is_primary = (fci.id = pi.id)
from first_color_images fci
where pi.product_id = fci.product_id;
