# LOCAPOLA — Contemporary Women's Fashion

Website e-commerce untuk brand fashion wanita LOCAPOLA. Menampilkan katalog produk, detail produk dengan pilihan warna dan ukuran, tas belanja, checkout demo, dan panel admin untuk pengelolaan toko.

## Fitur

- **Katalog produk** — 12 produk dari katalog 2027 (blus, atasan, outerwear, celana, oneset)
- **Detail produk** — gambar berganti sesuai warna yang dipilih, panduan ukuran, tabel pengukuran
- **Tas belanja** — tambah, ubah jumlah, hapus item
- **Checkout demo** — ringkasan pesanan, input data pengiriman, pratinjau ulasan
- **Login pengguna** — email/password dan Google/Facebook via Supabase Auth
- **Panel admin** — login, katalog, gambar, konten, pesanan, pengaturan toko
- **SEO** — meta tags, structured data, sitemap, robots.txt
- **Responsive** — tampilan mobile dan desktop

## Teknologi

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Supabase (Auth + Database + Storage)
- Cloudflare Pages (hosting)

## Menjalankan Lokal

```bash
npm install
npm run dev
```

Buka http://localhost:3000/

## Build & Deploy

```bash
npm run build
npx wrangler pages deploy dist/ --project-name locapola
```

## Struktur Folder

```
src/
├── components/     # Komponen UI (Header, Footer, ProductCatalog, dll)
├── data/           # Data katalog (catalog.ts)
├── lib/            # Utilitas (auth, supabase, routes, catalogApi)
├── pages/          # Halaman (PublicStorefront, ProductPage, PublicLoginPage)
└── admin/          # Panel admin (LoginPage, AdminApp, pages)
```

## Lisensi

Private — © 2026 LOCAPOLA
