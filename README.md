# LOCAPOLA — Contemporary Women's Fashion

Website e-commerce brand fashion wanita LOCAPOLA. Isinya katalog produk, halaman detail dengan pilihan warna dan ukuran, tas belanja, checkout, halaman akun, dan panel admin untuk mengelola toko.

## Latar Belakang

LOCAPOLA menjual blus, atasan, outerwear, dan celana. Sebelumnya penjualan dilakukan lewat marketplace (Shopee, TikTok Shop) dan media sosial. Dari sana muncul tiga masalah utama.

### 1. Produksi

Miskomunikasi dengan pihak konveksi soal produksi baju, baik salah ukuran maupun salah cutting. Belum ada sistem terpusat untuk mencatat spesifikasi ukuran dan pengukuran per produk.

### 2. Biaya admin marketplace

Biaya admin marketplace naik setiap tahun, jadi harga jual harus ikut naik. Margin keuntungan makin tipis.

### 3. Media sosial

Interaksi dengan followers masih kurang dan posting konten belum aktif. Pelanggan juga kesulitan menemukan informasi produk lengkap di satu tempat.

## Solusi

Website ini dibangun untuk mengatasi ketiga masalah tersebut.

### Katalog terpusat

- Spesifikasi ukuran dan pengukuran per produk tersimpan di database.
- Tabel ukuran tampil di halaman detail produk.
- Gambar berganti mengikuti warna yang dipilih.
- Admin bisa mengelola katalog, gambar, dan konten lewat panel admin.

### Penjualan langsung

- Website sendiri mengurangi ketergantungan pada marketplace.
- Biaya admin marketplace tidak lagi menekan harga jual.
- Integrasi WhatsApp untuk komunikasi langsung.
- Link ke Shopee Malaysia, Shopee Singapore, dan TikTok Shop tetap tersedia.

### Konten dan interaksi

- Halaman informasi: Tentang, Pengiriman, Retur, FAQ, dan Dukungan.
- Katalog produk lengkap dengan deskripsi, ukuran, dan gambar.
- SEO (meta tags, structured data, sitemap, robots.txt).
- Link media sosial dan WhatsApp.

## Fitur

| Fitur | Deskripsi |
|-------|-----------|
| Katalog produk | 12 produk dengan filter kategori (Tops, Outerwear, Bottoms) dan pencarian |
| Detail produk | Gambar per warna, tabel ukuran, deskripsi terstruktur, status stok |
| Tas belanja | Tambah, ubah jumlah, hapus, hitung total dengan diskon bundle |
| Checkout | Ongkir RajaOngkir/Komerce, pembayaran QRIS/VA lewat Komerce Payment, checkout tamu |
| Pembayaran Midtrans | Snap sandbox/production lewat server Express, verifikasi signature notifikasi |
| Login | Supabase Auth untuk owner/admin; signup publik dinonaktifkan |
| Panel admin | Katalog, foto, stok, pesanan, retur, pelanggan, konten, pengiriman, akun admin, audit log, pengaturan |
| SEO | Meta tags, JSON-LD, canonical, sitemap.xml, robots.txt |
| Responsif | Tampilan mobile dan desktop |

## Teknologi

- Frontend: React 19, TypeScript, Vite, Tailwind CSS v4
- Backend: Supabase (Auth, Database, Storage, Edge Functions)
- Server API: Express (`server/`) untuk Midtrans dan ongkir
- Hosting: Cloudflare Pages (`dist/`) atau server Node (`npm start`)
- SEO: meta tags, structured data (schema.org), sitemap.xml, robots.txt

## Struktur Folder

```
src/
├── components/   Komponen UI publik (Header, ProductCatalog, CartDrawer, checkout, dll.)
├── data/         Data katalog lokal (catalog.ts)
├── fit/          Data dan logika rekomendasi ukuran (Fit Assistant)
├── hooks/        Hook React
├── lib/          Utilitas (auth, supabase, routes, catalogApi, commerce, inventory, seo)
├── pages/        Halaman publik (PublicStorefront, ProductPage, CategoryPage, CollectionPage, AccountPage, dll.)
├── admin/        Panel admin (AdminApp, pages, lib, components)
└── theme/        Theme provider

server/           API Express: Midtrans, ongkir Komerce/RajaOngkir
supabase/
├── functions/    Edge functions: commerce, rajaongkir, scan-upload
└── migrations/   Migrasi database Supabase
docs/             Dokumen audit, desain, dan migrasi historis
scripts/          Generator sitemap.xml dan robots.txt
tests/            Test Node untuk file SEO
public/           Gambar produk, ikon, dan aset statis
```

## Menjalankan Lokal

Prasyarat: Node.js 20+ dan npm.

```bash
npm install
cp .env.example .env
npm run dev
```

Dev server berjalan di `http://localhost:3000`. Endpoint `/api/*` ikut berjalan di Vite dev server.

Tanpa konfigurasi Supabase, katalog memakai data lokal di `src/data/catalog.ts` dan checkout hanya menampilkan pratinjau pesanan. Tidak ada order atau pembayaran yang dibuat.

### Build dan server production

```bash
npm run build
npm start
```

Server Express menyajikan `dist/` dan endpoint `/api` di port `PORT` (default `3001`).

### Script lain

```bash
npm test        # test unit (tsx --test) + test file SEO
npm run lint    # tsc --noEmit
npm run clean   # hapus dist
```

## Environment

Salin `.env.example` ke `.env`, lalu isi nilainya.

| Variabel | Dipakai di | Keterangan |
|----------|------------|------------|
| `VITE_SUPABASE_URL` | Client | URL project Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client | Publishable key Supabase |
| `VITE_SITE_URL` | Client / build | Origin publik untuk canonical, OG, sitemap.xml, robots.txt |
| `MIDTRANS_SERVER_KEY` | Server Express | Server key Midtrans, jangan pakai prefix `VITE_` |
| `MIDTRANS_IS_PRODUCTION` | Server Express | `false` untuk sandbox, `true` untuk production |
| `SITE_URL` | Server Express | Origin publik untuk redirect Midtrans |
| `KOMERCE_SHIPPING_API_KEY` | Server Express | API key RajaOngkir/Komerce untuk endpoint ongkir |
| `KOMERCE_SHIPPING_BASE_URL` | Server Express | Default `https://rajaongkir.komerce.id` |
| `KOMERCE_ORIGIN_DESTINATION_ID` | Server Express | ID kota asal pengiriman |

Edge function Supabase memakai secret yang diatur terpisah:

```bash
supabase secrets set \
  KOMERCE_PAYMENT_API_KEY=... \
  KOMERCE_API_ENV=sandbox \
  RAJAONGKIR_API_KEY=... \
  SHIPPING_ORIGIN_CITY_ID=... \
  VIRUSTOTAL_API_KEY=...
```

`KOMERCE_API_ENV=production` memakai lingkungan production. `VIRUSTOTAL_API_KEY` opsional untuk scan upload di `scan-upload`. `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` sudah disediakan Supabase untuk edge function.

## Rute Halaman

| Path | Halaman |
|------|---------|
| `/` | Beranda dan katalog |
| `/produk/:slug` | Detail produk |
| `/kategori/tops`, `/kategori/outerwear`, `/kategori/bottoms` | Halaman kategori |
| `/koleksi` | Galeri koleksi |
| `/login` | Login owner/admin (noindex) |
| `/account` | Akun dan pesanan pengguna (noindex) |
| `/admin/*` | Panel admin (noindex, lazy-loaded) |

Alias lama seperti `/product/:slug`, `/products/:slug`, `/category/:slug`, dan `/collection` tetap dikenali. Canonical selalu memakai path utama di atas.

## Checkout dan Pembayaran

- Checkout utama ada di `CommerceCheckoutModal` dan memanggil edge function `commerce` (`action: methods | create | status`).
- `create` memvalidasi harga dan stok varian di server, menghitung ulang total, melakukan reservasi stok, lalu membuat pembayaran Komerce (QRIS/VA).
- Status pembayaran dicek ke provider lewat `action: status`. Tamu memakai access token dari checkout, pengguna login memakai sesi Supabase. Tidak ada endpoint webhook pembayaran di edge function; status mengikuti hasil pengecekan langsung ke provider.
- Checkout tamu didukung. Login dibutuhkan untuk panel admin; signup publik dinonaktifkan di Supabase.
- Berat paket diisi manual dalam gram saat checkout karena berat produk belum ada di katalog.
- Ongkir dihitung lewat `rajaongkir` (edge function) dan endpoint `/api/shipping/destinations` serta `/api/shipping/cost` (server Express).
- Midtrans Snap juga tersedia lewat server Express:
  - `POST /api/payments/midtrans`
  - `POST /api/payments/midtrans/notification` (verifikasi `signature_key`)
  - `GET /api/payments/midtrans/status/:orderId`
- Health check server: `GET /api/health`.

## Database dan Migrasi

Migrasi Supabase ada di `supabase/migrations/` dan dijalankan dengan Supabase CLI:

```bash
supabase db push
# atau untuk local: supabase migration up
```

Seed katalog historis ada di `docs/migrations/`. Edge function dideploy dengan:

```bash
supabase functions deploy commerce rajaongkir scan-upload
```

Tabel `orders` tidak digrant ke `anon`. Edge function memakai `service_role` untuk verifikasi dan penulisan pesanan. Stok dicatat per varian (warna + ukuran).

## Panel Admin

Panel admin tersedia di `/admin` dan hanya dimuat untuk rute admin. Tersedia tiga peran:

- Owner: akses penuh, termasuk akun admin dan pengaturan.
- Admin: mengelola produk, stok, pesanan, pelanggan, konten, pengiriman, audit, dan pengaturan.
- Staff: beranda, stok, pesanan, dan retur.

Halaman admin: Beranda, Produk & Foto, Teks Website, Stok Produk, Pesanan, Batal & Retur, Pelanggan, Pengiriman, Data Produk, Promosi (belum aktif), Akun Admin, Riwayat Perubahan, dan Pengaturan Toko.

Tanpa Supabase, panel admin memakai data demo di memori browser. Dengan Supabase, semua mutasi lewat RPC database yang memeriksa peran di server.

## Kebijakan Retur

1. **Tukar ukuran** berlaku jika ukuran yang dikirim berbeda dari pesanan. Batas maksimal 2 hari setelah barang diterima.
2. **Penggantian barang** dilakukan jika produk cacat, sesuai produk yang dibeli sebelumnya.
3. **Ongkir retur** ditanggung seller jika kesalahan berasal dari seller.
4. **Bukti unboxing** berupa video wajib untuk klaim kerusakan.
5. **WhatsApp resmi** LOCAPOLA menjadi satu kanal untuk pembatalan dan retur.

## SEO

Sitemap dan robots.txt dibuat saat build dari `seo-routes.json` dan `VITE_SITE_URL` lewat `scripts/seo-files.mjs`. Kalau origin belum diisi, sitemap sengaja kosong dan robots.txt tidak mencantumkan URL sitemap.

Halaman publik memakai canonical dan meta description dari `src/lib/seo.ts`. Rute privat (`/login`, `/account`, `/admin`, `/cart`, `/checkout`) memakai `noindex` tanpa canonical.

## Keamanan

- Content Security Policy di `index.html`.
- Security headers di dev server (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
- Validasi magic bytes untuk upload file; `scan-upload` bisa memeriksa file lewat VirusTotal.
- Komentar butuh moderasi dan dibatasi rate-limit lewat trigger database.
- RLS aktif di Supabase; mutasi admin lewat RPC `security definer` dengan pemeriksaan peran.
- Server key Midtrans dan API key provider hanya disimpan di sisi server, bukan di variabel `VITE_*`.

## Build & Deploy

```bash
npm run build
npx wrangler pages deploy dist/ --project-name locapola
```

Atau jalankan server Node:

```bash
npm run build
npm start
```

Isi `VITE_SITE_URL` dengan domain publik sebelum build agar canonical, OG, dan sitemap memakai URL yang benar.

## Catatan

- Katalog live memprioritaskan `products.description` dari database jika panjangnya minimal 80 karakter; deskripsi lokal di `src/data/catalog.ts` menjadi fallback.
- Deskripsi produk memakai format terstruktur: nama, deskripsi model, rincian ukuran per bagian, material jika diketahui, dan catatan unboxing. Batas editor admin 1000 karakter.
- Status stok tampil "unknown" jika data inventory belum lengkap; angka stok hanya tampil setelah terverifikasi.
- Detail kebijakan retur yang belum diputuskan pemilik dicatat di `docs/LOCAPOLA_MASTER_TRACKER.md`.

## Lisensi

Private — © 2026 LOCAPOLA
