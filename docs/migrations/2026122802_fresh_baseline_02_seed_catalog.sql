-- LOCAPOLA catalog seed: all products from src/data/catalog.ts
-- Project: yfuaeebzpujijttgvsas (Locapola)
-- Prices follow the owner-supplied pricelist; stock remains owner-supplied.

insert into public.categories (slug, name, description, sort_order, is_active)
values
  ('tops', 'TOPS', null, 1, true),
  ('outerwear', 'OUTERWEAR', null, 2, true),
  ('bottoms', 'BOTTOMS', null, 3, true)
on conflict (slug) do update set
  name = excluded.name,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

insert into public.products (slug, name, short_description, description, base_price_idr, status, category_id, measurement_spec, is_featured, is_new, published_at)
select
  v.slug, v.name, v.short_description, v.description, v.base_price_idr,
  'published', c.id, v.measurement_spec::jsonb, v.is_featured, v.is_new, now()
from (values
  ('viola-top', 'Viola Top', 'Tersedia S/M & L/XL', 'Atasan dengan dua pilihan ukuran (S/M dan L/XL) dalam tampilan kotak, garis, denim, dan ivory.', 179000, 'tops', '{"deets":"Tersedia S/M & L/XL","measurements":{"S/M":"LD 100 cm · Panjang 60 cm","L/XL":"LD 110 cm · Panjang 60 cm"},"size_table":{"head":"Size | Bust | Length","rows":["S/M | 100 cm | 60 cm","L/XL | 110 cm | 60 cm"]},"swatch_colors":{"Plaid Brown":"#7A6356","Denim":"#4A6582","Blue Stripe":"#95B2CF","Ivory":"#F7F2E7"}}', true, true),
  ('aster-blouse', 'Aster Blouse', 'Tersedia S-M & L-XL', 'Blus dengan lima variasi warna dan pilihan ukuran S-M serta L-XL.', 150000, 'tops', '{"deets":"Tersedia S-M & L-XL","measurements":{"S-M":"LD 102 cm · Panjang 58 cm","L-XL":"LD 110 cm · Panjang 60 cm"},"size_table":{"head":"Size | Bust | Length","rows":["S-M | 102 cm | 58 cm","L-XL | 110 cm | 60 cm"]},"swatch_colors":{"Mahogany":"#643B46","Broken White":"#F7F4EE","Baby Pink":"#EBC2C6","Butter":"#F1E0A5","Soft Blue":"#B7CBE0"}}', true, false),
  ('polka-jacket', 'Polka Jacket', 'One Size · LD 100 cm', 'Jaket motif polka ukuran One Size dengan lingkar dada 100 cm dan panjang 50 cm.', 189000, 'outerwear', '{"deets":"One Size · LD 100 cm","measurements":{"One Size":"LD 100 cm · Panjang 50 cm"},"size_table":{"head":"Ukuran | Bust | Length","rows":["One Size | 100 cm | 50 cm"]},"swatch_colors":{"dark choco":"#3B2A1E","white-black":"#F7F4EE","oat":"#E3D9C8","hazelnut":"#A0522D"}}', true, true),
  ('petal-blouse', 'Petal Blouse', 'Tali samping dapat disesuaikan', 'Blus ukuran One Size dengan tali samping yang dapat disesuaikan.', 175000, 'tops', '{"deets":"Tali samping dapat disesuaikan","measurements":{"One Size":"LD 100 cm · Panjang 60 cm"},"size_table":{"head":"Ukuran | Bust | Length","rows":["One Size | 100 cm | 60 cm"]},"swatch_colors":{"Mahogany":"#643B46","Black":"#1A1918","Oat":"#E3D9C8"}}', true, true),
  ('ivy-pleats-pants', 'Ivy Pleats Pants', 'Tersedia S/M & L/XL', 'Celana lipit depan dengan pilihan ukuran S/M dan L/XL.', 199000, 'bottoms', '{"deets":"Tersedia S/M & L/XL","measurements":{"S/M":"Pinggang 66–72 cm · Pinggul 94 cm · Panjang 100 cm","L/XL":"Pinggang 70–85 cm · Pinggul 100 cm · Panjang 100 cm"},"size_table":{"head":"Size | Waist | Hips | Length","rows":["S/M | 66–72 cm | 94 cm | 100 cm","L/XL | 70–85 cm | 100 cm | 100 cm"]},"swatch_colors":{"Ivory":"#F7F2E7","Beige":"#DFD2C0","Mahogany":"#643B46","Black":"#1A1918"}}', true, true),
  ('mariposa-oneset', 'Mariposa Oneset', 'Top + Pants · Pinggang 60–85 cm · Panjang 95 cm', 'Oneset Mariposa (atasan + celana) dengan bust fit to 115 cm dan panjang 55–85 cm.', 395000, 'tops', '{"deets":"Top + Pants · Pinggang 60–85 cm · Panjang 95 cm","measurements":{"S/M":"Bust fit to 115 cm · Panjang 55–85 cm · Lengan 51 cm","L/XL":"Bust fit to 115 cm · Panjang 55–85 cm · Lengan 51 cm"},"size_table":{"head":"Size | Bust | Length | Sleeve","rows":["S/M | fit to 115 cm | 55–85 cm | 51 cm","L/XL | fit to 115 cm | 55–85 cm | 51 cm"]},"swatch_colors":{"olive":"#7A7A5A","nude":"#D4C4B0","black":"#1A1918"}}', true, true),
  ('leody-oneset', 'Leody Oneset', 'Top + Skirt · Pinggang 60–85 cm · Panjang 95 cm', 'Oneset Leody (atasan + rok) dengan bust 100/110 cm dan panjang 55–85 cm.', 399000, 'tops', '{"deets":"Top + Skirt · Pinggang 60–85 cm · Panjang 95 cm","measurements":{"S/M":"Bust 100 cm · Panjang 55–85 cm · Lengan 51 cm","L/XL":"Bust 110 cm · Panjang 55–85 cm · Lengan 51 cm"},"size_table":{"head":"Size | Bust | Length | Sleeve","rows":["S/M | 100 cm | 55–85 cm | 51 cm","L/XL | 110 cm | 55–85 cm | 51 cm"]},"swatch_colors":{"sage green":"#9CAF88","soft pink":"#EBC2C6","riose pink":"#D4A0A0","ivory":"#F7F2E7"}}', true, true),
  ('kenanga-tunik', 'Kenanga Tunik', 'Tersedia S/M & L/XL', 'Tunik dengan bust 100/110 cm dan panjang 55–85 cm.', 285000, 'tops', '{"deets":"Tersedia S/M & L/XL","measurements":{"S/M":"Bust 100 cm · Panjang 55–85 cm · Lengan 51 cm","L/XL":"Bust 110 cm · Panjang 55–85 cm · Lengan 51 cm"},"size_table":{"head":"Size | Bust | Length | Sleeve","rows":["S/M | 100 cm | 55–85 cm | 51 cm","L/XL | 110 cm | 55–85 cm | 51 cm"]},"swatch_colors":{}}', true, true),
  ('poppy-smock-top', 'Poppy Smock Top', 'One Size · Bust stretch up to 120 cm', 'Smock top ukuran One Size dengan bust stretch up to 120 cm dan panjang 58 cm.', 175000, 'tops', '{"deets":"One Size · Bust stretch up to 120 cm","measurements":{"One Size":"Bust stretch up to 120 cm · Panjang 58 cm"},"size_table":{"head":"Ukuran | Bust | Length","rows":["One Size | stretch up to 120 cm | 58 cm"]},"swatch_colors":{}}', true, true),
  ('camelia-blouse', 'Camelia Blouse', 'One Size · Bust 120 cm', 'Blus ukuran One Size dengan bust 120 cm dan panjang 60 cm.', 250000, 'tops', '{"deets":"One Size · Bust 120 cm","measurements":{"One Size":"Bust 120 cm · Panjang 60 cm"},"size_table":{"head":"Ukuran | Bust | Length","rows":["One Size | 120 cm | 60 cm"]},"swatch_colors":{"Espresso":"#3B2A1E","Porcelain":"#F7F4EE","Dusty Pink":"#EBC2C6"}}', true, true),
  ('balloon-pants', 'Balloon Pants', 'All Size (fit to XL) · Pinggang 66–100 cm', 'Celana balloon ukuran All Size (fit to XL) dengan pinggang 66–100 cm dan panjang 100 cm.', 199000, 'bottoms', '{"deets":"All Size (fit to XL) · Pinggang 66–100 cm","measurements":{"All Size":"Pinggang 66–100 cm · Panjang 100 cm"},"size_table":{"head":"Size | Waist | Length","rows":["All Size | 66–100 cm | 100 cm"]},"swatch_colors":{"ivory":"#F7F2E7","mahogany":"#643B46","black":"#1A1918","beige":"#DFD2C0"}}', true, true),
  ('dahlia-oneset', 'Dahlia Oneset', 'Top + Pants · Pinggang 66–72/70–85 cm · Panjang 100 cm', 'Oneset Dahlia (atasan + celana) dengan bust 100/110 cm dan panjang 60/63 cm.', 295000, 'tops', '{"deets":"Top + Pants · Pinggang 66–72/70–85 cm · Panjang 100 cm","measurements":{"S/M":"Bust 100 cm · Panjang 60 cm","L/XL":"Bust 110 cm · Panjang 63 cm"},"size_table":{"head":"Size | Bust | Length","rows":["S/M | 100 cm | 60 cm","L/XL | 110 cm | 63 cm"]},"swatch_colors":{"oat":"#E3D9C8","cream":"#F7F4EE","dark brown":"#3B2A1E","brown":"#7A6356"}}', true, true)
) as v(slug, name, short_description, description, base_price_idr, category_slug, measurement_spec, is_featured, is_new)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do update set
  name = excluded.name,
  short_description = excluded.short_description,
  description = excluded.description,
  base_price_idr = excluded.base_price_idr,
  status = excluded.status,
  category_id = excluded.category_id,
  measurement_spec = excluded.measurement_spec,
  is_featured = excluded.is_featured,
  is_new = excluded.is_new,
  published_at = coalesce(public.products.published_at, excluded.published_at);

update public.product_variants pv
set is_active = false
from public.products p
where p.id = pv.product_id
  and pv.normalized_color = 'default'
  and coalesce(p.measurement_spec->'swatch_colors', '{}'::jsonb) <> '{}'::jsonb;

insert into public.product_variants (product_id, sku, color_name, size_name, price_override_idr, is_active, sort_order)
select p.id, null, v.color_name, v.size_name, null, true, v.sort_order
from (values
  ('viola-top', 'Plaid Brown', 'S/M', 0),
  ('viola-top', 'Plaid Brown', 'L/XL', 1),
  ('viola-top', 'Denim', 'S/M', 2),
  ('viola-top', 'Denim', 'L/XL', 3),
  ('viola-top', 'Blue Stripe', 'S/M', 4),
  ('viola-top', 'Blue Stripe', 'L/XL', 5),
  ('viola-top', 'Ivory', 'S/M', 6),
  ('viola-top', 'Ivory', 'L/XL', 7),
  ('aster-blouse', 'Mahogany', 'S-M', 0),
  ('aster-blouse', 'Mahogany', 'L-XL', 1),
  ('aster-blouse', 'Broken White', 'S-M', 2),
  ('aster-blouse', 'Broken White', 'L-XL', 3),
  ('aster-blouse', 'Baby Pink', 'S-M', 4),
  ('aster-blouse', 'Baby Pink', 'L-XL', 5),
  ('aster-blouse', 'Butter', 'S-M', 6),
  ('aster-blouse', 'Butter', 'L-XL', 7),
  ('aster-blouse', 'Soft Blue', 'S-M', 8),
  ('aster-blouse', 'Soft Blue', 'L-XL', 9),
  ('polka-jacket', 'dark choco', 'One Size', 0),
  ('polka-jacket', 'white-black', 'One Size', 1),
  ('polka-jacket', 'oat', 'One Size', 2),
  ('polka-jacket', 'hazelnut', 'One Size', 3),
  ('petal-blouse', 'Mahogany', 'One Size', 0),
  ('petal-blouse', 'Black', 'One Size', 1),
  ('petal-blouse', 'Oat', 'One Size', 2),
  ('ivy-pleats-pants', 'Ivory', 'S/M', 0),
  ('ivy-pleats-pants', 'Ivory', 'L/XL', 1),
  ('ivy-pleats-pants', 'Beige', 'S/M', 2),
  ('ivy-pleats-pants', 'Beige', 'L/XL', 3),
  ('ivy-pleats-pants', 'Mahogany', 'S/M', 4),
  ('ivy-pleats-pants', 'Mahogany', 'L/XL', 5),
  ('ivy-pleats-pants', 'Black', 'S/M', 6),
  ('ivy-pleats-pants', 'Black', 'L/XL', 7),
  ('mariposa-oneset', 'olive', 'S/M', 0),
  ('mariposa-oneset', 'olive', 'L/XL', 1),
  ('mariposa-oneset', 'nude', 'S/M', 2),
  ('mariposa-oneset', 'nude', 'L/XL', 3),
  ('mariposa-oneset', 'black', 'S/M', 4),
  ('mariposa-oneset', 'black', 'L/XL', 5),
  ('leody-oneset', 'sage green', 'S/M', 0),
  ('leody-oneset', 'sage green', 'L/XL', 1),
  ('leody-oneset', 'soft pink', 'S/M', 2),
  ('leody-oneset', 'soft pink', 'L/XL', 3),
  ('leody-oneset', 'riose pink', 'S/M', 4),
  ('leody-oneset', 'riose pink', 'L/XL', 5),
  ('leody-oneset', 'ivory', 'S/M', 6),
  ('leody-oneset', 'ivory', 'L/XL', 7),
  ('kenanga-tunik', 'Default', 'S/M', 0),
  ('kenanga-tunik', 'Default', 'L/XL', 1),
  ('poppy-smock-top', 'Default', 'One Size', 0),
  ('camelia-blouse', 'Espresso', 'One Size', 0),
  ('camelia-blouse', 'Porcelain', 'One Size', 1),
  ('camelia-blouse', 'Dusty Pink', 'One Size', 2),
  ('balloon-pants', 'ivory', 'All Size', 0),
  ('balloon-pants', 'mahogany', 'All Size', 1),
  ('balloon-pants', 'black', 'All Size', 2),
  ('balloon-pants', 'beige', 'All Size', 3),
  ('dahlia-oneset', 'oat', 'S/M', 0),
  ('dahlia-oneset', 'oat', 'L/XL', 1),
  ('dahlia-oneset', 'cream', 'S/M', 2),
  ('dahlia-oneset', 'cream', 'L/XL', 3),
  ('dahlia-oneset', 'dark brown', 'S/M', 4),
  ('dahlia-oneset', 'dark brown', 'L/XL', 5),
  ('dahlia-oneset', 'brown', 'S/M', 6),
  ('dahlia-oneset', 'brown', 'L/XL', 7)
) as v(product_slug, color_name, size_name, sort_order)
join public.products p on p.slug = v.product_slug
on conflict (product_id, normalized_color, normalized_size) do update set
  color_name = excluded.color_name,
  size_name = excluded.size_name,
  sort_order = excluded.sort_order,
  is_active = true;

insert into public.product_images (product_id, variant_id, storage_key, alt_text, sort_order, is_primary)
select
  p.id, null, v.storage_key, v.alt_text, v.sort_order,
  v.sort_order = 0 and not exists (
    select 1 from public.product_images existing
    where existing.product_id = p.id
  )
from (values
  ('viola-top', '/images/violatopdenim.png', 'Viola Top - foto 1', 0),
  ('viola-top', '/images/violatopbluestripe.png', 'Viola Top - foto 2', 1),
  ('viola-top', '/images/violatopivory.png', 'Viola Top - foto 3', 2),
  ('aster-blouse', '/images/locapola-aster.jpg', 'Aster Blouse - foto 1', 0),
  ('aster-blouse', '/images/locapola-aster-alt.jpg', 'Aster Blouse - foto 2', 1),
  ('aster-blouse', '/images/asterblousemahogany.png', 'Aster Blouse - foto 3', 2),
  ('aster-blouse', '/images/asterblousebrokenwhite.png', 'Aster Blouse - foto 4', 3),
  ('aster-blouse', '/images/asterblousebabypink.png', 'Aster Blouse - foto 5', 4),
  ('aster-blouse', '/images/asterblousebutter.png', 'Aster Blouse - foto 6', 5),
  ('aster-blouse', '/images/asterblousesoftblue.png', 'Aster Blouse - foto 7', 6),
  ('polka-jacket', '/images/locapola-polka.jpg', 'Polka Jacket - foto 1', 0),
  ('polka-jacket', '/images/locapola-polka-alt.jpg', 'Polka Jacket - foto 2', 1),
  ('polka-jacket', '/images/polkadarkchoco.png', 'Polka Jacket - foto 3', 2),
  ('polka-jacket', '/images/polkawhiteblack.png', 'Polka Jacket - foto 4', 3),
  ('polka-jacket', '/images/polkaoat.png', 'Polka Jacket - foto 5', 4),
  ('polka-jacket', '/images/polkahazelnut.png', 'Polka Jacket - foto 6', 5),
  ('petal-blouse', '/images/locapola-petal-mahogany.jpg', 'Petal Blouse - foto 1', 0),
  ('petal-blouse', '/images/locapola-petal-oat.jpg', 'Petal Blouse - foto 2', 1),
  ('petal-blouse', '/images/locapola-petal-black.jpg', 'Petal Blouse - foto 3', 2),
  ('petal-blouse', '/images/petaloat.png', 'Petal Blouse - foto 4', 3),
  ('petal-blouse', '/images/petalblack.png', 'Petal Blouse - foto 5', 4),
  ('ivy-pleats-pants', '/images/locapola-ivy-pants.jpg', 'Ivy Pleats Pants - foto 1', 0),
  ('ivy-pleats-pants', '/images/ivyivory.png', 'Ivy Pleats Pants - foto 2', 1),
  ('ivy-pleats-pants', '/images/ivybeige.png', 'Ivy Pleats Pants - foto 3', 2),
  ('ivy-pleats-pants', '/images/ivyblack.png', 'Ivy Pleats Pants - foto 4', 3),
  ('mariposa-oneset', '/images/mariposaoneset.png', 'Mariposa Oneset - foto 1', 0),
  ('leody-oneset', '/images/leodyoneset.png', 'Leody Oneset - foto 1', 0),
  ('kenanga-tunik', '/images/kenangatunik.png', 'Kenanga Tunik - foto 1', 0),
  ('poppy-smock-top', '/images/poppy%20snoucktop.png', 'Poppy Smock Top - foto 1', 0),
  ('balloon-pants', '/images/balloonpants.png', 'Balloon Pants - foto 1', 0),
  ('dahlia-oneset', '/images/dahliaoneset.png', 'Dahlia Oneset - foto 1', 0)
) as v(product_slug, storage_key, alt_text, sort_order)
join public.products p on p.slug = v.product_slug
where not exists (
  select 1 from public.product_images existing
  where existing.product_id = p.id
);

insert into public.inventory (variant_id, quantity_on_hand, quantity_reserved, low_stock_threshold)
select pv.id, 0, 0, 0
from public.product_variants pv
join public.products p on p.id = pv.product_id
where p.slug in ('viola-top', 'aster-blouse', 'polka-jacket', 'petal-blouse', 'ivy-pleats-pants', 'mariposa-oneset', 'leody-oneset', 'kenanga-tunik', 'poppy-smock-top', 'camelia-blouse', 'balloon-pants', 'dahlia-oneset')
  and pv.is_active
on conflict (variant_id) do nothing;

insert into public.content_blocks (key, title, body, media_key, is_published)
values
  ('info.size', 'Panduan Ukuran (Katalog 2027)', 'Aster Blouse: S-M (LD 102 cm · P 58 cm) · L-XL (LD 110 cm · P 60 cm)

Viola Top: S/M (LD 100 cm · P 60 cm) · L/XL (LD 110 cm · P 60 cm)

Petal Blouse: One Size (LD 100 cm · P 60 cm)

Polka Jacket: One Size (LD 100 cm · P 50 cm)

Ivy Pleats Pants: S/M (Pinggang 66–72 cm · P 100 cm) · L/XL (Pinggang 70–85 cm · P 100 cm)

Mariposa Oneset: Top (Bust fit to 115 cm · P 55–85 cm) · Pants (Pinggang 60–85 cm · P 95 cm)

Leody Oneset: Top (Bust 100/110 cm · P 55–85 cm) · Skirt (Pinggang 60–85 cm · P 95 cm)

Kenanga Tunik: Bust 100/110 cm · P 55–85 cm

Poppy Smock Top: One Size (Bust stretch up to 120 cm · P 58 cm)

Camelia Blouse: One Size (Bust 120 cm · P 60 cm)

Balloon Pants: All Size (Pinggang 66–100 cm · P 100 cm)

Dahlia Oneset: Top S/M (Bust 100 · P 60) / L/XL (Bust 110 · P 63) · Pants S/M (Pinggang 66–72 · P 100) / L/XL (Pinggang 70–85 · P 100)

Toleransi pengukuran manual 1–2 cm. Detail lengkap tersedia pada jendela detail masing-masing produk.', null, true),
  ('info.shipping', 'Informasi Pengiriman', 'Pesanan dikirim dari Indonesia melalui jasa ekspedisi reguler atau instan. Estimasi waktu pengiriman dan biaya ongkos kirim dihitung berdasarkan alamat tujuan saat proses checkout.', null, true),
  ('info.returns', 'Penukaran & Pengembalian', 'Permintaan penukaran ukuran atau keluhan produk dapat diajukan melalui kanal layanan pelanggan resmi LOCAPOLA dengan menyertakan nomor pesanan dan dokumentasi unboxing. Ketentuan detail mengikuti kebijakan resmi toko.', null, true),
  ('info.faq', 'Pertanyaan yang Sering Diajukan', 'Bagaimana cara memesan? Pilih produk, warna, dan ukuran yang diinginkan, masukkan ke tas belanja, lalu lanjutkan ke halaman checkout.

Bagaimana status pembayaran di website ini? Checkout menampilkan ringkasan pesanan dalam mode demo. Payment gateway belum terhubung.', null, true),
  ('info.privacy', 'Kebijakan Privasi', 'Data nama, nomor WhatsApp, email, dan alamat pengiriman yang kamu masukkan saat checkout hanya digunakan untuk memproses ringkasan pesanan di sesi ini dan tidak dibagikan ke pihak ketiga.', null, true),
  ('info.terms', 'Syarat & Ketentuan', 'Harga produk mengacu pada daftar harga resmi LOCAPOLA terbaru. Ketersediaan warna dan ukuran mengikuti stok katalog resmi saat pemesanan dikonfirmasi.', null, true),
  ('info.support', 'Layanan Pelanggan', 'Untuk bantuan pemesanan, pertanyaan ukuran, atau konfirmasi stok, silakan hubungi admin resmi LOCAPOLA melalui WhatsApp atau DM Instagram resmi.', null, true)
on conflict (key) do update set
  title = excluded.title,
  body = excluded.body,
  is_published = excluded.is_published;
