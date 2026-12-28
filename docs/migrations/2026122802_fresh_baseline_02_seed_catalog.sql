-- LOCAPOLA — Fresh Baseline, Seed 02: Catalog + Info Content from src/data/catalog.ts
-- Project: yfuaeebzpujijttgvsas (Locapola)
-- Source of truth: src/data/catalog.ts (5 products, 3 categories, 7 info pages)
-- Stock is intentionally seeded as 0: real quantities are not present in the catalog
-- and must be entered by the owner via inventory adjustments.

-- 1. Categories
insert into public.categories (slug, name, description, sort_order, is_active)
values
  ('tops', 'TOPS', null, 1, true),
  ('outerwear', 'OUTERWEAR', null, 2, true),
  ('bottoms', 'BOTTOMS', null, 3, true)
on conflict (slug) do update set
  name = excluded.name,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

-- 2. Products
insert into public.products (slug, name, short_description, description, base_price_idr, status, category_id, measurement_spec, is_featured, is_new, published_at)
select
  v.slug, v.name, v.short_description, v.description, v.base_price_idr,
  'published', c.id, v.measurement_spec::jsonb, v.is_featured, v.is_new, now()
from (values
  ('viola-top', 'Viola Top', 'Tersedia S/M & L/XL', 'Atasan dengan dua pilihan ukuran (S/M dan L/XL) dalam tampilan kotak, garis, denim, dan ivory.', 179000, 'tops', '{"deets":"Tersedia S/M & L/XL","measurements":{"S/M":"LD 100 cm · Panjang 60 cm","L/XL":"LD 110 cm · Panjang 60 cm"},"size_table":{"head":"Size | Bust | Length","rows":["S/M | 100 cm | 60 cm","L/XL | 110 cm | 60 cm"]},"swatch_colors":{"Plaid Brown":"#7A6356","Denim":"#4A6582","Blue Stripe":"#95B2CF","Ivory":"#F7F2E7"}}', true, true),
  ('aster-blouse', 'Aster Blouse', 'Tersedia S-M & L-XL', 'Blus dengan lima variasi warna dan pilihan ukuran S-M serta L-XL.', 150000, 'tops', '{"deets":"Tersedia S-M & L-XL","measurements":{"S-M":"LD 102 cm · Panjang 58 cm","L-XL":"LD 110 cm · Panjang 60 cm"},"size_table":{"head":"Size | Bust | Length","rows":["S-M | 102 cm | 58 cm","L-XL | 110 cm | 60 cm"]},"swatch_colors":{"Mahogany":"#643B46","Broken White":"#F7F4EE","Baby Pink":"#EBC2C6","Butter":"#F1E0A5","Soft Blue":"#B7CBE0"}}', true, false),
  ('polka-jacket', 'Polka Jacket', 'One Size · LD 100 cm', 'Jaket motif polka ukuran One Size dengan lingkar dada 100 cm dan panjang 50 cm.', 189000, 'outerwear', '{"deets":"One Size · LD 100 cm","measurements":{"One Size":"LD 100 cm · Panjang 50 cm"},"size_table":{"head":"Ukuran | Bust | Length","rows":["One Size | 100 cm | 50 cm"]},"swatch_colors":{}}', true, true),
  ('petal-blouse', 'Petal Blouse', 'Tali samping dapat disesuaikan', 'Blus ukuran One Size dengan tali samping yang dapat disesuaikan.', 175000, 'tops', '{"deets":"Tali samping dapat disesuaikan","measurements":{"One Size":"LD 100 cm · Panjang 60 cm"},"size_table":{"head":"Ukuran | Bust | Length","rows":["One Size | 100 cm | 60 cm"]},"swatch_colors":{"Mahogany":"#643B46","Black":"#1A1918","Oat":"#E3D9C8"}}', true, true),
  ('ivy-pleats-pants', 'Ivy Pleats Pants', 'Tersedia S/M & L/XL', 'Celana lipit depan dengan pilihan ukuran S/M dan L/XL.', 199000, 'bottoms', '{"deets":"Tersedia S/M & L/XL","measurements":{"S/M":"Pinggang 66–72 cm · Pinggul 94 cm · Panjang 100 cm","L/XL":"Pinggang 70–85 cm · Pinggul 100 cm · Panjang 100 cm"},"size_table":{"head":"Size | Waist | Hips | Length","rows":["S/M | 66–72 cm | 94 cm | 100 cm","L/XL | 70–85 cm | 100 cm | 100 cm"]},"swatch_colors":{"Ivory":"#F7F2E7","Beige":"#DFD2C0","Mahogany":"#643B46","Black":"#1A1918"}}', true, true)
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

-- 3. Product variants (every color x size; Default variant when no color variants exist)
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
  ('polka-jacket', 'Default', 'One Size', 0),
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
  ('ivy-pleats-pants', 'Black', 'L/XL', 7)
) as v(product_slug, color_name, size_name, sort_order)
join public.products p on p.slug = v.product_slug
on conflict (product_id, normalized_color, normalized_size) do update set
  color_name = excluded.color_name,
  size_name = excluded.size_name,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

-- 4. Product images (paths from public/images; first image is primary)
delete from public.product_images
where product_id in (
  select id from public.products where slug in ('viola-top', 'aster-blouse', 'polka-jacket', 'petal-blouse', 'ivy-pleats-pants')
);

insert into public.product_images (product_id, variant_id, storage_key, alt_text, sort_order, is_primary)
select p.id, null, v.storage_key, v.alt_text, v.sort_order, v.is_primary
from (values
  ('viola-top', '/images/locapola-viola.jpg', 'Viola Top - foto 1', 0, true),
  ('viola-top', '/images/locapola-viola-alt.jpg', 'Viola Top - foto 2', 1, false),
  ('aster-blouse', '/images/locapola-aster.jpg', 'Aster Blouse - foto 1', 0, true),
  ('aster-blouse', '/images/locapola-aster-alt.jpg', 'Aster Blouse - foto 2', 1, false),
  ('polka-jacket', '/images/locapola-polka.jpg', 'Polka Jacket - foto 1', 0, true),
  ('polka-jacket', '/images/locapola-polka-alt.jpg', 'Polka Jacket - foto 2', 1, false),
  ('petal-blouse', '/images/locapola-petal-mahogany.jpg', 'Petal Blouse - foto 1', 0, true),
  ('petal-blouse', '/images/locapola-petal-oat.jpg', 'Petal Blouse - foto 2', 1, false),
  ('petal-blouse', '/images/locapola-petal-black.jpg', 'Petal Blouse - foto 3', 2, false),
  ('ivy-pleats-pants', '/images/locapola-ivy-pants.jpg', 'Ivy Pleats Pants - foto 1', 0, true)
) as v(product_slug, storage_key, alt_text, sort_order, is_primary)
join public.products p on p.slug = v.product_slug;

-- 5. Inventory rows at 0 (real stock counts must be supplied by the owner)
insert into public.inventory (variant_id, quantity_on_hand, quantity_reserved, low_stock_threshold)
select pv.id, 0, 0, 0
from public.product_variants pv
join public.products p on p.id = pv.product_id
where p.slug in ('viola-top', 'aster-blouse', 'polka-jacket', 'petal-blouse', 'ivy-pleats-pants')
on conflict (variant_id) do nothing;

-- 6. Published info content blocks from INFO_CONTENT
insert into public.content_blocks (key, title, body, media_key, is_published)
values
  ('info.size', 'Panduan Ukuran (Katalog 2027)', 'Aster Blouse: S-M (LD 102 cm · P 58 cm) · L-XL (LD 110 cm · P 60 cm)

Viola Top: S/M (LD 100 cm · P 60 cm) · L/XL (LD 110 cm · P 60 cm)

Petal Blouse: One Size (LD 100 cm · P 60 cm)

Polka Jacket: One Size (LD 100 cm · P 50 cm)

Ivy Pleats Pants: S/M (Pinggang 66–72 cm · P 100 cm) · L/XL (Pinggang 70–85 cm · P 100 cm)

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
