# LOCAPOLA — Contemporary Women's Fashion

Website e-commerce brand fashion wanita LOCAPOLA. Menampilkan katalog produk, detail produk dengan pilihan warna dan ukuran, tas belanja, checkout RajaOngkir + Komerce Payment (QRIS/VA), login owner/admin, dan panel admin untuk pengelolaan toko.

## Latar Belakang

LOCAPOLA adalah brand fashion wanita kontemporer yang menjual blus, atasan, outerwear, dan celana. Sebelumnya penjualan dilakukan lewat marketplace (Shopee, TikTok Shop) dan media sosial. Dari sana muncul tiga masalah utama.

### 1. Produksi
Miskomunikasi dengan pihak konveksi soal produksi baju, baik salah ukuran maupun salah cutting. Tidak ada sistem terpusat untuk mencatat spesifikasi ukuran dan pengukuran per produk.

### 2. Biaya Admin Marketplace
Biaya admin marketplace naik setiap tahun. Harga jual harus ikut naik mengikuti kenaikan admin.

### 3. Social Media
Interaksi dengan followers masih kurang dan posting konten belum terlalu aktif. Pelanggan kesulitan menemukan informasi produk lengkap di satu tempat.

## Solusi

Website ini dibangun untuk mengatasi ketiga masalah di atas.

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
| Checkout | Ongkir RajaOngkir, QRIS/VA Komerce Payment, ringkasan pesanan, dan fallback demo saat Supabase belum dikonfigurasi |
| Login | Email/password, Google, Facebook via Supabase Auth untuk owner/admin; signup publik dinonaktifkan |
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

## Catatan checkout

- Checkout tamu didukung; login tetap opsional untuk owner/admin. Sesi pengguna yang aktif tetap dikirim ke edge function.
- `KOMERCE_API_ENV=sandbox` memakai lingkungan sandbox Komerce. Production memerlukan key, origin RajaOngkir, verifikasi callback HMAC, dan pengujian transaksi live.
- Fallback tanpa Supabase hanya menampilkan pratinjau: tidak membuat pesanan/pembayaran dan tidak menghapus keranjang.
- Pesanan nyata memerlukan stok varian yang terverifikasi dan berat paket aktual dalam gram. Berat produk belum tersedia di katalog sehingga checkout meminta input manual.
- Pemeriksaan stok dilakukan di server, tetapi reservation/decrement atomik belum diimplementasikan. Jangan gunakan checkout untuk penjualan nyata sampai race condition stok diselesaikan dan diverifikasi.
- Tabel pesanan tidak digrant ke `anon`; edge function memakai `service_role` untuk verifikasi dan penulisan server.
- Signup publik dinonaktifkan di Supabase; halaman login hanya menerima akun owner/admin yang aktif.
- Reservation/decrement atomik dan verifikasi callback HMAC masih harus diselesaikan sebelum checkout dipakai untuk penjualan production.

## Keamanan

- Content Security Policy (CSP)
- Validasi magic bytes untuk upload file
- Rate limiting komentar (server-side via DB trigger)
- Fallback demo hanya untuk konfigurasi lokal tanpa Supabase; bukan bukti pembayaran production
- Komentar memerlukan moderasi
- Security headers

## Pembayaran (Midtrans Sandbox)

Checkout memakai Midtrans Snap mode sandbox. Server key hanya disimpan di sisi server (`.env`), tidak pernah dikirim ke browser.

1. Ambil Server Key sandbox dari Midtrans Dashboard (`Settings > Access Keys`).
2. Isi di `.env`:

```bash
MIDTRANS_SERVER_KEY="SB-Mid-server-..."
MIDTRANS_IS_PRODUCTION="false"
# opsional, origin publik untuk redirect setelah bayar
SITE_URL="https://domain-kamu.example"
```

3. Jalankan `npm run dev` untuk pengembangan. Endpoint API (`/api/payments/midtrans`, `/api/payments/midtrans/notification`, `/api/payments/midtrans/status/:orderId`) berjalan langsung di Vite dev server.
4. Untuk production, jalankan `npm run build` lalu `npm start`. Server Express menyajikan `dist/` dan endpoint `/api` di port `PORT` (default 3001).
5. Atur URL notifikasi di Midtrans Dashboard (`Settings > Configuration`) ke `https://domain-kamu.example/api/payments/midtrans/notification`.

Endpoint create memvalidasi harga dari tabel `products` di Supabase dan menghitung ulang total sebelum membuat transaksi. Webhook memverifikasi `signature_key` Midtrans. Tabel `orders` belum ada di database, jadi status pembayaran dari webhook baru dicatat di log server.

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
