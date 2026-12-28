# LOCAPOLA — Tahap 1: Audit Kesenjangan & Rencana Implementasi Admin Dashboard

**Status:** Arsitektur / rencana + implementasi UI `DEMO` (isolated mock), **bukan** produksi.
**Tanggal:** 2026-12-28
**Dokumen terkait:** `docs/LOCAPOLA_FRESH_BASELINE_DESIGN.md` (arsitektur DB untuk review pemilik; **belum ada SQL yang dibuat/dijalankan**).

---

## 0. Klasifikasi Bukti

| Label | Arti |
|---|---|
| **[VERIFIED]** | Diamati langsung dari file/repositori atau respons Supabase MCP baca-saja. |
| **[INFERRED]** | Kesimpulan logis dari kode/arsitektur yang ada, bukan keputusan pemilik. |
| **[UNKNOWN]** | Belum diputuskan pemilik; **dilarang mengarang** detail bisnis/teknis. |
| **[DEMO]** | Perilaku tiruan di memori browser untuk review UI, bukan data persisten. |

**Batasan penting:** Tidak ada perubahan skema/data Supabase, tidak ada SQL yang dijalankan, tidak ada kredensial yang dibuat/ditampilkan, dan belum ada suite test otomatis yang dijalankan pada dokumen ini.

---

## 1. Audit Repositori (VERIFIKASI)

### 1.1 Tumpukan teknis [VERIFIED]
- `package.json`: React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), `lucide-react`, Express + dotenv; skrip `dev`, `build`, `preview`, `clean`, `lint` (`tsc --noEmit`).
- **Tidak ada** dependency `react-router`, `@supabase/supabase-js`, Zustand, atau test runner.
- `src/main.tsx`: `createRoot` → `<App />` + `./index.css`.
- `src/index.css`: `@theme` token brand ivory `#F7F4EF`, charcoal `#252321`, dark brown `#49372F`, beige `#E8DED2`, plum `#5E3743`, font editorial `Cormorant Garamond` + sans `Onest`, serta dukungan `prefers-reduced-motion`.
- `src/data/catalog.ts`: katalog statis (`PRODUCTS`, `CATEGORIES`, `LOOKBOOK_ITEMS`, `BRAND_ASSETS`). `PROMOTIONS` saat ini **hanya** memuat `paymentGateway` (`provider: 'Midtrans / Xendit'`, `modeLabel: 'Mode Demo (Belum Terintegrasi Backend)'`); tidak ada objek `bundle` lagi.

### 1.2 Frontend publik yang sudah ada [VERIFIED]
- `src/App.tsx` sebelumnya adalah seluruh storefront publik (state keranjang, kategori, modal detail/produk/checkout, toast, navigasi section scroll).
- Keranjang dipersistenkan di `localStorage` dengan kunci `locapola_cart_v1`; `src/pages/PublicStorefront.tsx` adalah salinan **verbatim** dari `App.tsx` lama (hanya import `./` → `../` dan nama fungsi `App` → `PublicStorefront`).
- `App.tsx` kini menjadi router tipis: `/admin/*` → `AdminApp`, selain itu → `PublicStorefront`. **Storefront publik tidak diganti dan tidak dihapus.**
- `src/components/PromoSection.tsx` masih merujuk `PROMOTIONS.bundle.buy2Discount` / `buy3Discount`, yang sudah tidak ada di `catalog.ts`. Ini adalah **kesalahan tipe pra-ada dari working tree pemilik** sebelum tugas admin dimulai; sengaja **tidak disentuh** agar tidak mengubah pekerjaan publik yang sedang berjalan.

### 1.3 Backend / Supabase [VERIFIED, baca-saja]
- Proyek Supabase `yfuaeebzpujijttgvsas` (org `etturytzdvphwstooqwy`, region `ap-southeast-1`, status `ACTIVE_HEALTHY`) terhubung melalui MCP.
- Skema `public` dan `supabase_migrations` mengembalikan `[]` — **belum ada tabel atau migrasi**.
- Tidak ada tabel admin/peran, order, produk, stok, atau audit log yang dapat dipakai dashboard saat ini.

### 1.4 Kesenjangan utama [INFERRED]
| Area | Kondisi aktual | Kebutuhan produksi |
|---|---|---|
| Autentikasi admin | Tidak ada | Sesi server yang diverifikasi (HttpOnly cookie / token server), **bukan** `localStorage` |
| Peran & izin | Tidak ada | Tabel peran terlindungi RLS; peran dibaca server, **bukan** `user_metadata` / input klien |
| Katalog & stok | `PRODUCTS` statis; tanpa ID varian DB, tanpa stok | `products` + `product_variants` + `stock_movements` dengan pencatatan wajib |
| Order & pembayaran | Checkout modal demo tanpa backend | Harga/subtotal/ongkir/total dihitung & divalidasi server; status bayar hanya dari verifikasi gateway/backend tepercaya |
| Pengiriman | Teks info statis | Status pengiriman & resi manual tercatat; tanpa integrasi carrier palsu |
| Retur / refund | Tidak ada | Inspeksi → restok & refund terpisah; audit trail |
| Konten & pengaturan | Teks hardcode di komponen | `content_blocks` & `admin_settings` yang dikelola admin |
| Promosi | Referensi `bundle` usang di `PromoSection` | **MVP: dinonaktifkan**; tidak ada voucher/bundling/promo otomatis |
| Audit log | Tidak ada | Catatan append-only untuk semua aksi penting |

---

## 2. Arsitektur Dashboard Admin (yang dibangun)

### 2.1 Prinsip
1. **Tidak mengubah stack:** React + TypeScript + Vite + Tailwind 4; routing admin memakai History API native (`src/admin/lib/router.ts`), tanpa menambah dependency.
2. **Isolasi penuh:** seluruh kode admin berada di `src/admin/`; `src/App.tsx` hanya melakukan pemilihan berdasar pathname.
3. **Brand consistency:** memakai token CSS yang sama (`background`, `foreground`, `ink`, `muted`, `line`, `surface`, `plum`, `font-editorial`, `brand-wordmark`).
4. **DEMO eksplisit:** setiap halaman menampilkan badge/banner `DEMO`; data tiruan hanya di memori, hilang saat reload; tidak ada klaim tersimpan/terintegrasi.
5. **Service-layer swap point:** UI memanggil interface `AdminDataService` & `AuthService`, bukan Supabase langsung.

### 2.2 Peta file [VERIFIED]
```
src/App.tsx                         Router tipis (/admin/* vs publik)
src/pages/PublicStorefront.tsx      Salinan verbatim storefront publik lama
src/admin/AdminApp.tsx              Sesi guard, permission guard, pemilihan halaman
src/admin/types/admin.ts            Domain types (role, order, variant, movement, return, audit, settings)
src/admin/lib/permissions.ts        ROLE_PERMISSIONS (Owner / Admin / Staff)
src/admin/lib/router.ts             ADMIN_PAGE_PATHS, usePathname, useNavigateAdmin
src/admin/lib/auth.ts               AuthService + DemoAuthService (memori saja)
src/admin/lib/service.ts            AdminDataService + DemoAdminDataService (guard & aturan domain)
src/admin/lib/orderRules.ts         ALLOWED_ORDER_TRANSITIONS, aturan pelepasan stok
src/admin/lib/format.ts             formatIDR, formatDateTime, formatDelta
src/admin/lib/useAsyncData.ts       Hook pemuatan data + reload()
src/admin/data/demoData.ts          DEMO_IDENTITIES & seed data tiruan
src/admin/components/ui.tsx         Primitif reusable: Badge, DemoBanner, PageHeader, Card, StatCard, Button, Field, DataTable, Modal, InlineAlert
src/admin/components/AdminShell.tsx Sidebar/topbar, DEMO banner, navigasi sesuai izin
src/admin/pages/                    12 halaman: Login, Overview, Products, Stock, Orders, Returns,
                                    Customers, Shipping, Content, Promotions, AdminUsers, AuditLog, Settings
```

### 2.3 Rute & kontrol akses
| Rute | Halaman | Izin minimum |
|---|---|---|
| `/admin/login` | Login (identitas DEMO dipilih dari direktori service) | Publik (tidak ada registrasi admin) |
| `/admin/dashboard` | Overview | `canViewDashboard` |
| `/admin/products` | Katalog Produk (status publish/draft/archive) | `canManageProducts` |
| `/admin/stock` | Varian & Stok + riwayat pergerakan | `canManageStock` |
| `/admin/orders` | Pesanan + transisi status terkendali | `canManageOrders` |
| `/admin/returns` | Batal / Retur / Refund | `canManageOrders` |
| `/admin/customers` | Direktori pelanggan | `canManageCustomers` |
| `/admin/shipping` | Pengiriman manual | `canManageShipping` |
| `/admin/content` | Konten website | `canManageContent` |
| `/admin/promotions` | **Nonaktif (MVP)** | `canManagePromotions` (Owner) |
| `/admin/admins` | Admin Management (Owner only) | `canManageAdmins` |
| `/admin/audit` | Audit Log | `canViewAuditLog` |
| `/admin/settings` | Pengaturan & status integrasi | `canManageSettings` |

**Matriks peran [DEMO — kandidat untuk disetujui pemilik]:**
| Peran | Dashboard | Produk | Stok | Order/Retur | Pelanggan | Kirim | Konten | Promo | Admin | Audit | Settings |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Owner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | (nonaktif) | ✓ | ✓ | ✓ |
| Admin | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ | ✓ | ✓ |
| Staff | ✓ | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

> Peran di UI **hanya** lapisan tambahan. Setiap mutasi di `DemoAdminDataService` memanggil `assert(actor, permission)` terhadap aktor dari sesi, bukan dari payload form.

### 2.4 Aturan domain yang dijaga di service [DEMO]
- **Stok per varian**, diidentifikasi ID varian DB (tanpa kewajiban SKU; `sku?: string`).
- **Satu fungsi `applyStockChange`** tanpa `await` di antara baca dan tulis: memvalidasi delta bilangan bulat ≠ 0, `|delta| ≤ 1000`, alasan dari whitelist, stok akhir `≥ 0`, lalu menulis stok + `StockMovement` (varian, delta, sebelum/sesudah, alasan, catatan, aktor, waktu, referensi) **bersamaan**, dan menulis `audit_log`.
- **Transisi order** dibatasi `ALLOWED_ORDER_TRANSITIONS`; status pembayaran **tidak** menjadi parameter transisi order.
- **Pelepasan stok hanya pada pembatalan final** (`Cancelled` dari status yang memegang stok), **bukan** saat `Cancellation Requested`.
- **Retur:** ` inspeksi (Approved/Rejected)` → restok **hanya** jika inspeksi `Approved` dan belum direstok → refund dicatat **terpisah** dari restok. Refund pada order hanya dapat ditandai setelah kasus retur berstatus `Refunded`.
- **Pengiriman:** pencatatan manual `Packed`/`Shipped` + resi input petugas; tidak ada generator/verifikasi resi atau integrasi carrier.
- **Admin Management:** tidak dapat menonaktifkan diri sendiri; minimal satu `Owner` aktif harus tersisa.
- **Integrasi & promosi:** `paymentGatewayIntegrated`, `shippingProviderIntegrated`, `promotionModuleEnabled` bertipe literal `false` dan tidak dapat dinyalakan dari UI.

### 2.5 Titik pergantian ke produksi
| Abstraksi | DEMO saat ini | Adapter produksi (setelah persetujuan) |
|---|---|---|
| `getAuthService()` | `DemoAuthService`, sesi di memori | Verifikasi sesi server + peran dari tabel peran RLS; cookie HttpOnly; **tanpa** `user_metadata`, **tanpa** `localStorage` |
| `getAdminDataService()` | `DemoAdminDataService`, store in-memory | RPC/transaksi Postgres dengan `FOR UPDATE` untuk stok, `SECURITY DEFINER`最小权限, validasi server, audit append-only |
| `service_role` | **Tidak ada di frontend** | Hanya di trusted backend/server; never di bundle klien |

---

## 3. Analisis Kesenjangan per Fitur MVP

| Fitur | Status DEMO | Yang belum ada / harus diputuskan pemilik |
|---|---|---|
| Overview | Ringkasan omzet, order, stok rendah, aktivitas terbaru | Definisi omzet final (apakah refund mengurangi omzet), metrik tambahan |
| Katalog Produk | Ubah status Published/Draft/Archived; cari | CRUD nama/deskripsi/harga/gambar, upload aset, aturan publish (OQ-13/14/15), persetujuan data Dahlia/Leody |
| Varian & Stok | Penyesuaian atomik + riwayat lengkap | Pemisahan `on_hand` vs `reserved` seperti `LOCAPOLA_FRESH_BASELINE_DESIGN.md`; SKU (OQ-05); Default variant (MD-13); konkurensi DB |
| Pesanan | Daftar, detail, transisi status | Sumber order nyata, nomor order (MD-11), batas waktu pending payment (MD-04), validasi harga/on-gkir server |
| Batal / Retur / Refund | Alur inspeksi → restok → pencatatan refund terpisah | Kebijakan jendela retur, partial return, siapa menyetujui (OQ-09, MD-05–MD-10), verifikasi refund gateway (OQ-01), dual control (MD-20) |
| Pelanggan | Direktori + pencarian | Akun customer vs guest (OQ-02), RLS data pribadi, riwayat pesanan detail |
| Pengiriman | Status manual + resi input petugas | Provider & tarif ongkir (OQ-03), integrasi resi (jika disetujui), format alamat (MD-01) |
| Konten Website | Edit judul/isi blok DEMO | Daftar blok resmi & kontak/sosmed (OQ-10), sanitasi HTML bila rich text diperlukan, publish ke storefront |
| Promosi | **Halaman terkunci nonaktif** | Tetap nonaktif sampai OQ-06/07/08 diputuskan; tidak ada kode voucher/bundle/diskon otomatis |
| Admin Management | Owner aktif/nonaktifkan admin | Provisioning Owner pertama & pembuatan admin di server (bukan registrasi publik), rotasi kredensial, MFA (jika diinginkan) |
| Audit Log | Tampilkan & cari entri | Append-only trigger DB, redaction data sensitif, retensi, opsi hash-chain (MD-14) |
| Settings | Nama toko, email support, ambang stok | Flag integrasi tetap `false`; persetujuan perubahan integrasi oleh pemilik |

---

## 4. Kontrol Keamanan

### 4.1 Sudah diterapkan pada lapisan DEMO [VERIFIED]
- Sesi admin **hanya di memori** proses `DemoAuthService`; tidak ada `localStorage`/`sessionStorage` untuk auth.
- Peran berasal dari `DEMO_IDENTITIES` di sisi service (`demo-owner` → Owner, `demo-admin` → Admin, `demo-staff` → Staff), bukan dari input form atau field peran yang dikirim klien.
- Setiap mutasi memeriksa izin lewat `assert(actor, permission)` dan mencatat `audit_log` dengan aktor + waktu.
- Tidak ada kunci `service_role`, kunci API, atau kredensial produksi di source; kredensial DEMO hanya untuk tiruan lokal.
- Semua teks dirender sebagai teks React (escape otomatis); tidak ada `dangerouslySetInnerHTML`.
- Input dibatasi: panjang string, bilangan bulat delta stok, batas stok non-negatif, whitelist alasan & status, regex email support.
- Tidak ada perubahan status pembayaran dari tombol order biasa; status `Refunded` hanya melalui alur kasus retur DEMO yang diberi label jelas "tanpa verifikasi gateway".

### 4.2 Wajib pada adapter produksi [BELUM DITERAPKAN]
1. Autentikasi & peran diverifikasi di server dari tabel peran terlindungi RLS; **bukan** `user_metadata`, **bukan** `localStorage`, **bukan** body request.
2. `service_role` hanya di trusted backend; frontend memakai sesi/API server yang membatasi data per peran.
3. Harga satuan, subtotal, ongkir, total, dan ketersediaan stok dihitung ulang & divalidasi server saat order dibuat; klien tidak dipercaya mengirim harga.
4. Perubahan status `paid` / `refunded` **hanya** dari webhook terverifikasi atau konfirmasi manual bertanda tangan yang secara eksplisit disetujui pemilik (OQ-01/MD-03); redirect browser tidak pernah mengubah status pembayaran.
5. Mutasi stok memakai transaksi DB dengan penguncian baris (`FOR UPDATE`) atau RPC atomik + idempotency key agar race-safe.
6. `audit_logs` append-only di level DB, dengan redaction data sensitif.
7. Rate limiting pada endpoint mutasi & login, CSP/header aman, validasi upload berbasis magic bytes + re-encode jika gambar diizinkan.

---

## 5. Verifikasi yang Telah Dijalankan

| Pemeriksaan | Hasil | Catatan |
|---|---|---|
| `npm run lint` (`tsc --noEmit`) | **GAGAL (2 error pra-ada)** | Keduanya di `src/components/PromoSection.tsx:34,40` (`PROMOTIONS.bundle` tidak ada). **Tidak ada error** di `src/App.tsx` maupun `src/admin/**`. File publik sengaja tidak diubah. |
| `npm run build` (`vite build`) | **LULUS** | 1699 modul, output `dist/assets/index-*.js` & `index-*.css`; peringatan `vite.config.ts:22` (`__dirname`) bersifat non-fatal dan pra-ada. |
| Test otomatis / coverage | **TIDAK DIJALANKAN** | Belum ada test runner di `package.json`; tidak ada klaim coverage 80%. |
| Migrasi / SQL / perubahan Supabase | **TIDAK DIJALANKAN** | Sesuai batasan review-only. |

### Catatan TDD
Tidak ada kerangka test di proyek ini. Untuk memenuhi standar TDD/coverage 80% sebelum produksi, pemilik perlu menyetujui penambahan runner (mis. Vitest + React Testing Library) dan menulis test untuk: guard peran, transisi status order, atomisitas & pencatatan stock movement, inspeksi→restok→refund, dan isolasi rute publik vs admin.

---

## 6. Keputusan Pemilik yang Memblokir Produksi

Lihat `docs/LOCAPOLA_FRESH_BASELINE_DESIGN.md` §6 untuk daftar lengkap. Yang paling memblokir implementasi backend admin:

- **OQ-01 / MD-03:** metode pembayaran & otoritas konfirmasi (gateway vs transfer manual).
- **OQ-02 / A2:** akun customer wajib vs guest checkout.
- **OQ-03:** ongkir manual vs integrasi provider.
- **OQ-05 / MD-12:** SKU dipakai atau tidak.
- **OQ-09 / MD-05–MD-10:** kebijakan batal/retur/refund, inspeksi, partial return, dual approval (MD-20).
- **MD-01, MD-04, MD-13, MD-14, MD-19:** field alamat, expiry order, Default variant, integritas audit, konfirmasi nama peran.
- **A1:** konfirmasi Supabase Postgres/Auth + trusted backend dengan `service_role`.
- **Konten & identitas toko (OQ-10):** kontak resmi, sosial media, dan teks footer yang boleh dipublikasikan.

---

## 7. Urutan Implementasi Berikutnya (setelah persetujuan)

1. **Perbaikan pra-ada (terpisah, atas persetujuan pemilik):** selaraskan `PromoSection.tsx` dengan `PROMOTIONS` yang sudah tidak memuat `bundle`, agar `npm run lint` bersih.
2. **Test harness:** tambah runner test + test unit untuk `permissions.ts`, `orderRules.ts`, `service.ts` (DEMO guard) dan test rute `App.tsx`.
3. **Backend tepercaya:** provisioning Supabase/Auth + tabel peran RLS + RPC stok atomik + audit append-only (hanya setelah OQ/A disetujui; **tidak ada SQL sebelum persetujuan**).
4. **Ganti adapter:** implementasikan `ServerAuthService` & `SupabaseAdminDataService` di balik `getAuthService()` / `getAdminDataService()`; verifikasi server untuk harga, total, stok, dan status pembayaran.
5. **Integrasi storefront:** sambungkan katalog/stok/order publik ke backend yang sama; pastikan `PublicStorefront.tsx` tetap menjadi satu-satunya sumber UI publik.
6. **Verifikasi menyeluruh:** lint, build, test + coverage ≥ 80%, security review, dan smoke test pada sandbox sebelum produksi.
