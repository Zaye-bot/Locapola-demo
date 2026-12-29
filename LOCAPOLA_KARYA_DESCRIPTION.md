# LOCAPOLA — Deskripsi Karya

## Latar Belakang

LOCAPOLA adalah brand fashion wanita kontemporer yang menjual blus, atasan, outerwear, dan celana. Sebelumnya, penjualan dilakukan melalui marketplace (Shopee, TikTok Shop) dan media sosial. Hal ini menimbulkan beberapa masalah:

### 1. Produksi
Miskomunikasi dengan pihak konveksi terkait produksi baju, baik salah ukuran maupun salah cutting. Tidak ada sistem terpusat untuk mencatat spesifikasi ukuran dan pengukuran per produk, sehingga kesalahan produksi sulit dilacak dan dicegah.

### 2. Biaya Admin Marketplace
Biaya admin marketplace terus meningkat setiap tahun. Hal ini berpengaruh pada harga jual yang harus dinaikkan mengikuti kenaikan admin. Margin keuntungan semakin tipis.

### 3. Social Media
Kurangnya interaksi terhadap followers dan belum terlalu aktif posting konten. Pelanggan kesulitan menemukan informasi produk secara lengkap di satu tempat.

## Solusi: Website E-Commerce LOCAPOLA

Website ini dibangun sebagai solusi untuk mengatasi ketiga masalah di atas:

### 1. Sistem Katalog Terpusat
- Spesifikasi ukuran dan pengukuran per produk tersimpan di database (bust, length, waist, hips, sleeve)
- Tabel ukuran (size table) ditampilkan di halaman detail produk
- Panduan ukuran per produk tersedia di modal informasi
- Gambar berganti sesuai warna yang dipilih, memudahkan pelanggan melihat variasi
- Admin dapat mengelola katalog, gambar, dan konten melalui panel admin

### 2. Penjualan Langsung (Direct-to-Consumer)
- Website sendiri mengurangi ketergantungan pada marketplace
- Mengurangi biaya admin marketplace
- Harga jual lebih stabil karena tidak mengikuti kenaikan fee marketplace
- Integrasi WhatsApp untuk komunikasi langsung dengan pelanggan
- Link ke Shopee Malaysia, Shopee Singapore, dan TikTok Shop tetap tersedia sebagai channel tambahan

### 3. Konten dan Interaksi
- Halaman "Tentang" untuk cerita brand
- Katalog produk lengkap dengan deskripsi, ukuran, dan gambar
- Form kontak dan informasi pengiriman, retur, FAQ
- SEO optimization agar mudah ditemukan di Google
- Social media links (TikTok, WhatsApp)

## Fitur Website

| Fitur | Deskripsi |
|-------|-----------|
| Katalog Produk | 12 produk dengan filter kategori (Tops, Outerwear, Bottoms) dan pencarian |
| Detail Produk | Gambar variant, tabel ukuran, panduan pengukuran, deskripsi |
| Tas Belanja | Tambah, ubah jumlah, hapus, hitung total dengan diskon bundle |
| Checkout Demo | Ringkasan pesanan, data pengiriman, pratinjau ulasan |
| Login | Email/password, Google, Facebook via Supabase Auth |
| Panel Admin | Kelola katalog, gambar, konten, pesanan, pengaturan |
| SEO | Meta tags, structured data, sitemap, robots.txt |
| Responsive | Tampilan mobile dan desktop |

## Kebijakan Retur (Terintegrasi di Website)

Berdasarkan kebijakan LOCAPOLA:

1. **Tukar ukuran** — berlaku jika ukuran yang dikirim berbeda dari pesanan, atau pelanggan merasa tidak cocok. Batas maksimal 2 hari setelah barang diterima.
2. **Penggantian barang** — jika produk cacat, barang diganti sesuai produk yang dibeli sebelumnya.
3. **Ongkir retur** — ditanggung seller jika kesalahan berasal dari seller.
4. **Bukti unboxing** — wajib video unboxing untuk klaim kerusakan, baik kerusakan produk maupun akibat pengiriman.
5. **WhatsApp resmi** — satu nomor WhatsApp resmi LOCAPOLA untuk seluruh proses pembatalan dan retur.

Website menyediakan halaman informasi (FAQ, Pengiriman, Retur, Dukungan) yang dapat diakses pelanggan untuk mengetahui kebijakan ini.

## Teknologi

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Backend:** Supabase (Auth, Database, Storage)
- **Hosting:** Cloudflare Pages
- **SEO:** Meta tags, structured data (schema.org), sitemap.xml, robots.txt

## Arsitektur

```
src/
├── components/     # Komponen UI (Header, Footer, ProductCatalog, dll)
├── data/           # Data katalog (catalog.ts) dengan spesifikasi lengkap
├── lib/            # Utilitas (auth, supabase, routes, catalogApi)
├── pages/          # Halaman (PublicStorefront, ProductPage, PublicLoginPage)
└── admin/          # Panel admin (LoginPage, AdminApp, pages)
```

## Keamanan

- Content Security Policy (CSP) di index.html
- Validasi magic bytes untuk upload file
- Rate limiting komentar (server-side via DB trigger)
- Demo mode dinonaktifkan di production
- Komentar memerlukan moderasi (is_published=false)
- Security headers di dev server

## Kesimpulan

Website LOCAPOLA dibangun untuk:
1. **Mengatasi masalah produksi** — sistem katalog terpusat dengan spesifikasi ukuran lengkap
2. **Mengurangi biaya marketplace** — penjualan langsung ke konsumen
3. **Meningkatkan interaksi** — konten produk lengkap, SEO, dan integrasi social media

Website ini menjadi solusi digital yang membantu LOCAPOLA mengelola bisnis fashion secara lebih efisien dan profesional.
