# LOCAPOLA — Contemporary Women's Fashion

Website e-commerce untuk brand fashion wanita LOCAPOLA. Menampilkan katalog produk, detail produk dengan pilihan warna dan ukuran, tas belanja, checkout demo, login pengguna, dan panel admin untuk pengelolaan toko.

## Latar Belakang

LOCAPOLA adalah brand fashion wanita kontemporer yang menjual blus, atasan, outerwear, dan celana. Sebelumnya, penjualan dilakukan melalui marketplace (Shopee, TikTok Shop) dan media sosial. Hal ini menimbulkan beberapa masalah:

### 1. Produksi
Miskomunikasi dengan pihak konveksi terkait produksi baju, baik salah ukuran maupun salah cutting. Tidak ada sistem terpusat untuk mencatat spesifikasi ukuran dan pengukuran per produk.

### 2. Biaya Admin Marketplace
Biaya admin marketplace terus meningkat setiap tahun. Hal ini berpengaruh pada harga jual yang harus dinaikkan mengikuti kenaikan admin.

### 3. Social Media
Kurangnya interaksi terhadap followers dan belum terlalu aktif posting konten. Pelanggan kesulitan menemukan informasi produk secara lengkap di satu tempat.

## Solusi

Website ini dibangun sebagai solusi untuk mengatasi ketiga masalah di atas:

### 1. Sistem Katalog Terpusat
- Spesifikasi ukuran dan pengukuran per produk tersimpan di database
- Tabel ukuran ditampilkan di halaman detail produk
- Gambar berganti sesuai warna yang dipilih
- Admin dapat mengelola katalog, gambar, dan konten melalui panel admin

### 2. Penjualan Langsung (Direct-to-Consumer)
- Website sendiri mengurangi ketergantungan pada marketplace
- Mengurangi biaya admin marketplace
- Harga jual lebih stabil
- Integrasi WhatsApp untuk komunikasi langsung
- Link ke Shopee Malaysia, Shopee Singapore, dan TikTok Shop tetap tersedia

### 3. Konten dan Interaksi
- Halaman informasi (Tentang, Pengiriman, Retur, FAQ, Dukungan)
- Katalog produk lengkap dengan deskripsi, ukuran, dan gambar
- SEO optimization agar mudah ditemukan di Google
- Social media links

## Fitur

| Fitur | Deskripsi |
|-------|-----------|
| Katalog Produk | 12 produk dengan filter kategori dan pencarian |
| Detail Produk | Gambar variant, tabel ukuran, panduan pengukuran, deskripsi |
| Tas Belanja | Tambah, ubah jumlah, hapus, hitung total dengan diskon bundle |
| Checkout Demo | Ringkasan pesanan, data pengiriman, pratinjau ulasan |
| Login | Email/password, Google, Facebook via Supabase Auth |
| Panel Admin | Kelola katalog, gambar, konten, pesanan, pengaturan |
| SEO | Meta tags, structured data, sitemap, robots.txt |
| Responsive | Tampilan mobile dan desktop |

## Kebijakan Retur

1. **Tukar ukuran** — berlaku jika ukuran yang dikirim berbeda dari pesanan. Batas maksimal 2 hari setelah barang diterima.
2. **Penggantian barang** — jika produk cacat, barang diganti sesuai produk yang dibeli sebelumnya.
3. **Ongkir retur** — ditanggung seller jika kesalahan berasal dari seller.
4. **Bukti unboxing** — wajib video unboxing untuk klaim kerusakan.
5. **WhatsApp resmi** — satu nomor WhatsApp resmi untuk seluruh proses pembatalan dan retur.

## Teknologi

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Backend:** Supabase (Auth, Database, Storage)
- **Hosting:** Cloudflare Pages
- **SEO:** Meta tags, structured data (schema.org), sitemap.xml, robots.txt

## Struktur Folder

```
src/
├── components/     # Komponen UI
├── data/           # Data katalog dengan spesifikasi lengkap
├── lib/            # Utilitas (auth, supabase, routes, catalogApi)
├── pages/          # Halaman (PublicStorefront, ProductPage, PublicLoginPage)
└── admin/          # Panel admin
```

## Keamanan

- Content Security Policy (CSP)
- Validasi magic bytes untuk upload file
- Rate limiting komentar (server-side via DB trigger)
- Demo mode dinonaktifkan di production
- Komentar memerlukan moderasi
- Security headers

## Menjalankan Lokal

```bash
npm install
npm run dev
```

## Build & Deploy

```bash
npm run build
npx wrangler pages deploy dist/ --project-name locapola
```

## Lisensi

Private — © 2026 LOCAPOLA
