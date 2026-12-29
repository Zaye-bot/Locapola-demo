# LOCAPOLA — Audit SEO Technical, On-page, E-commerce, Performance & Indexing

- **Tanggal audit:** 2026-12-29
- **Auditor:** Senior Technical SEO Engineer
- **Snapshot kode:** branch `arena/b3061f62-proyek3jt`, commit `b6544ad`
- **Stack yang diperiksa:** React 19, Vite 8, Tailwind CSS 4, Supabase
**Ruang lingkup:** technical SEO, on-page SEO, e-commerce SEO, performance, dan indexing untuk fashion e-commerce Locapola.

> **Batasan penting:** audit ini adalah audit atas source, hasil build, HTTP lokal, dan data Supabase yang dibaca tanpa menulis. Belum ada bukti production origin, HTTPS production, Googlebot rendering, Search Console, Lighthouse, atau Core Web Vitals production. Domain `locapola.com` tidak diasumsikan sebagai domain produksi. Tidak ada kode aplikasi, desain, harga, stok, varian, gambar produk, atau data katalog yang diubah oleh audit ini.

---

## 0. Ringkasan eksekutif

Locapola sudah memiliki fondasi yang dapat dipertahankan: metadata dasar, bahasa dokumen `id`, viewport, satu `<h1>` pada Hero, heading section yang semantik, atribut `alt` pada banyak gambar, lazy loading dan dimensi pada product card, serta responsive layout. Katalog Supabase yang dibaca menghasilkan **12 produk dengan status `published`**, 12 deskripsi produk, dan 47 baris gambar.

Namun, fondasi tersebut belum cukup untuk mengklaim SEO optimal:

1. **Kontrol indexing untuk halaman privat dan URL state belum ada.** Tidak ditemukan `noindex`, robots meta, atau `X-Robots-Tag` pada source yang diperiksa. Route `/login` dan `/admin/*` memang dibedakan, tetapi `/cart`, `/checkout`, dan `/account` saat ini jatuh ke fallback public storefront. Ini bukan bukti bahwa data privat sudah terindeks; ini adalah kegagalan kontrol yang harus diperbaiki.
2. **Produk dan kategori belum memiliki URL kanonis yang terpisah.** Detail produk dan filter kategori terutama dikendalikan oleh state/modal, bukan route yang dapat di-crawl sebagai halaman mandiri.
3. **`robots.txt` dan `sitemap.xml` belum diimplementasikan.** Request lokal untuk keduanya justru returning SPA shell, bukan file robots/sitemap yang sesungguhnya.
4. **Rendering masih client-only.** HTML awal memiliki `<div id="root"></div>` kosong. Google dapat memproses JavaScript, tetapi rendering, keterlambatan, dan ketersediaan konten harus diverifikasi—bukan diasumsikan berhasil atau gagal.
5. **Metadata dan canonical hanya parsial.** Title/description statis ada, tetapi tidak ada canonical atau metadata unik per route/produk. Query seperti `?product=viola-top` dan `?openCart=1` tetap mengembalikan shell yang sama tanpa canonical/noindex.
6. **E-commerce data belum siap untuk Offer schema tanpa verifikasi.** Harga tersedia, tetapi public product model tidak memiliki availability/stock yang authoritative. Supabase `product_variants` tidak memiliki kolom stock; stock pada admin berasal dari demo/local model. Checkout juga secara eksplisit berlabel mode demo.
7. **Performance belum terukur.** Ada risiko dari bundle dan gambar besar, tetapi tidak ada skor LCP, INP, CLS, atau hasil Lighthouse production yang dapat diklaim.

### Prioritas tertinggi

- **Critical:** lindungi indexing untuk login/admin/cart/checkout/account dan URL state; buat URL kanonis untuk produk/kategori.
- **High:** perbaiki crawlable links, rendering public pages, metadata/canonical, robots/sitemap, dan sumber stok yang dapat diverifikasi.
- **Medium:** ukur performa production mobile, optimalkan gambar/bundle tanpa mengubah desain editorial, dan lengkapi structured data hanya dari data yang benar.

### Definisi status dan severity

Status hanya menggunakan empat pilihan berikut:

- **PASS** — ada bukti source/runtime bahwa kriteria terpenuhi untuk cakupan yang disebutkan.
- **FAIL** — ada bukti bahwa kriteria tidak terpenuhi atau kontrol yang diwajibkan tidak ada.
- **PARTIAL** — sebagian fondasi ada, tetapi cakupannya tidak lengkap atau masih perlu verifikasi production/rendering.
- **NOT IMPLEMENTED** — kemampuan/fitur/file yang diperlukan tidak ditemukan pada source yang diperiksa.

Severity:

- **Critical** — risiko indexing/privasi atau blocker discovery yang harus ditangani sebelum launch.
- **High** — berdampak material terhadap discovery, canonicalization, e-commerce data, atau performance.
- **Medium** — peningkatan kualitas, validasi, atau optimasi yang perlu dijadwalkan.
- **Low** — enhancement incremental; tidak boleh menjadi alasan keyword stuffing atau data karangan.

---

## 1. Technical SEO

### T01 — `robots.txt`

- **Status:** NOT IMPLEMENTED
- **Severity:** High
- **Bukti:** `public/` tidak mengandung `robots.txt`; hasil build `dist/` juga tidak mengandungnya. Request lokal `GET /robots.txt` mengembalikan HTTP 200 dengan title SPA dan `<div id="root"></div>`, bukan konten robots.txt.
- **Temuan:** Tidak ada crawl directive atau deklarasi sitemap yang nyata. Keberadaan file ini saja tidak membuktikan bahwa halaman privat akan terindeks atau tidak terindeks.
- **Rekomendasi:** Buat file robots.txt yang nyata di root production. Izinkan akses ke public pages/assets yang perlu di-crawl. Gunakan `Disallow` hanya untuk tujuan crawling yang disengaja; **jangan menggunakan robots.txt sebagai satu-satunya mekanisme noindex**. Google menjelaskan bahwa robots.txt tidak mendukung `noindex` dan dapat mencegah Googlebot melihat directive tersebut ([Create and Submit a robots.txt File](https://developers.google.com/crawling/docs/robots-txt/create-robots-txt), [Block Search indexing with noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)).

### T02 — `sitemap.xml`

- **Status:** NOT IMPLEMENTED
- **Severity:** High
- **Bukti:** Tidak ada `public/sitemap.xml` atau `dist/sitemap.xml`. Request lokal `GET /sitemap.xml` mengembalikan SPA shell dengan HTTP 200.
- **Temuan:** Tidak ada URL inventory untuk home, produk, kategori, atau halaman informasi kanonis. Sitemap tidak diperlukan untuk indexing, tetapi membantu discovery dan memperjelas URL yang direkomendasikan.
- **Rekomendasi:** Generate sitemap dari route public yang sudah diverifikasi dan bersifat kanonis. Kecualikan login, admin, cart, checkout, account, error pages, dan parameter duplikat. Gunakan absolute HTTPS URLs pada origin production yang sudah dikonfirmasi, lalu submit melalui Search Console ([Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)).

### T03 — Client-only rendering dan konten awal

- **Status:** PARTIAL
- **Severity:** High
- **Bukti:** `src/main.tsx:1-10` menggunakan `createRoot(...).render(...)`; `index.html:21-23` berisi `<div id="root"></div>` dan module script. HTML mentah dari HTTP lokal memiliki root kosong. Tidak ditemukan konfigurasi SSR/SSG/prerender pada source yang diperiksa.
- **Temuan:** Konten tidak tersedia di HTML awal. Googlebot dapat merender JavaScript, sehingga temuan ini tidak boleh dinyatakan sebagai “Google tidak bisa melihat konten sama sekali”; risiko utamanya adalah ketergantungan pada rendering dan keterlambatan indeksasi ([Understand JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)).
- **Rekomendasi:** Evaluasi prerender/SSG atau SSR untuk halaman public yang menjadi target indexing, terutama product/category pages. Jika arsitektur tetap SPA, wajibkan pemeriksaan rendered HTML melalui URL Inspection dan pastikan konten, link, title, canonical, dan robots directive terlihat setelah rendering. Jangan membuat fallback HTML yang menipu atau berbeda dari pengalaman pengguna.

### T04 — URL produk dan kategori / route inventory

- **Status:** FAIL
- **Severity:** Critical
- **Bukti:** `src/App.tsx:11-15` hanya membedakan `/login` dan `/admin/*`; semua path lain masuk `PublicStorefront`. `src/pages/PublicStorefront.tsx:53-62` menyimpan `activeCategory` dan `selectedProduct` sebagai state. `src/components/ProductCatalog.tsx:93-122` membuka detail dengan button, sedangkan filter kategori di `:269-285` juga berbasis button/state. Tidak ditemukan route product/category yang dedicated.
- **Temuan:** Produk dan kategori tidak memiliki URL kanonis yang dapat dijadikan target sitemap, internal link, dan metadata sendiri. Query `?product=viola-top` hanya membuka modal setelah catalog loading; ini bukan route product page yang terpisah.
- **Rekomendasi:** Definisikan route map berdasarkan data nyata—12 slug published dan kategori yang benar—tanpa mengarang URL. Buat canonical product/category pages yang dapat di-crawl; modal dapat tetap menjadi enhancement. Setelah route ada, perbarui internal links, metadata, sitemap, dan structured data secara konsisten.

### T05 — Halaman privat tanpa `noindex`

- **Status:** FAIL
- **Severity:** Critical
- **Bukti:** Pencarian source pada `index.html`, `src/`, file text `public/`, dan `metadata.json` tidak menemukan `noindex`, robots meta, atau `X-Robots-Tag`. `src/App.tsx:13-14` menyiapkan `/login` dan `/admin/*`, tetapi tidak menambahkan indexing directive. `src/pages/PublicStorefront.tsx:397-424` menampilkan cart/checkout sebagai overlay. HTTP lokal untuk `/login`, `/admin`, `/admin/catalog`, `/cart`, `/checkout`, dan `/account` semuanya HTTP 200 dengan shell SPA yang sama.
- **Temuan:** Tidak ada perlindungan indexing untuk route yang diwajibkan. `/cart`, `/checkout`, dan `/account` tidak memiliki route privat dedicated saat ini; mereka jatuh ke public storefront, sehingga URL tersebut tetap perlu dikendalikan. Admin/login mungkin dilindungi oleh autentikasi, tetapi autentikasi production belum diverifikasi dan tidak boleh diasumsikan sebagai `noindex`.
- **Rekomendasi:** Tambahkan route-aware `<meta name="robots" content="noindex">` atau HTTP `X-Robots-Tag: noindex` untuk `/login`, `/admin/*`, cart, checkout, account, dan URL state yang setara. Untuk area yang harus privat, pertimbangkan autentikasi atau HTTP status yang sesuai. Pastikan Googlebot masih dapat melihat `noindex` bila mengandalkan meta/header; jangan memblokirnya secara konflik dengan robots.txt. Verifikasi pada production dan Search Console ([Block Search indexing with noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)).

### T06 — Canonical dan URL parameter duplikat

- **Status:** FAIL
- **Severity:** High
- **Bukti:** Pencarian source tidak menemukan canonical. `src/pages/PublicStorefront.tsx:155-166` membaca `product` dan `openCart=1` dari query. HTTP lokal `/?product=viola-top` dan `/?openCart=1` masing-masing mengembalikan HTTP 200 dengan title dan root SPA yang sama; tidak ada canonical/noindex pada HTML awal.
- **Temuan:** Parameter dapat menghasilkan URL dengan konten shell yang sama tanpa sinyal konsolidasi. Canonical saja tidak boleh diasumsikan cukup jika persyaratan sebenarnya adalah non-indexing; sebaliknya, `noindex` dan canonical yang bertentangan pada URL yang sama juga harus dihindari.
- **Rekomendasi:** Pilih strategi per jenis URL: redirect 301/canonical untuk duplicate public variants yang memang ingin dikonsolidasikan, atau `noindex` pada URL state/duplikat yang memang tidak boleh diindeks. Pastikan Googlebot dapat melihat directive tersebut dan jangan menggabungkan canonical dan noindex secara bertentangan. Normalisasi trailing slash, query yang tidak bermakna, serta HTTP/HTTPS/www/non-www hanya setelah origin production diketahui. Google merekomendasikan canonical HTML/header, sitemap, dan redirect sebagai sinyal yang saling melengkapi ([How to specify a canonical URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)).

### T07 — Soft 404 pada route tidak dikenal

- **Status:** FAIL
- **Severity:** Medium
- **Bukti:** `GET /definitely-not-a-real-page` pada Vite lokal mengembalikan HTTP 200 dengan shell SPA yang sama. `src/App.tsx:14` memakai fallback `PublicStorefront` untuk semua path selain login/admin.
- **Temuan:** URL yang tidak ada dapat diperlakukan sebagai halaman 200, sehingga berisiko soft 404 dan menambah duplicate/error URLs.
- **Rekomendasi:** Kembalikan HTTP 404 untuk route/produk yang tidak ditemukan di layer server. Jika routing tetap client-side, gunakan strategi yang didokumentasikan Google untuk error page, termasuk `noindex` yang dapat dirender, dan uji status actual production ([JavaScript SEO basics — soft 404](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics#avoid-soft-404-errors)).

### T08 — HTTPS dan verifikasi deployment

- **Status:** PARTIAL
- **Severity:** Medium
- **Bukti:** Pengujian HTTP hanya terhadap `http://127.0.0.1:3000`. Tidak ada production origin atau sertifikat HTTPS yang diverifikasi dalam audit ini; tidak ada domain produksi yang boleh disimpulkan dari repository.
- **Temuan:** Keamanan transport dan canonical production belum dapat dinilai. Ini bukan bukti bahwa production menggunakan HTTP atau bahwa sertifikat invalid.
- **Rekomendasi:** Konfirmasi origin production, valid certificate, redirect HTTP→HTTPS, dan canonical HTTPS. Tambahkan HSTS hanya setelah host dan subdomain production dipahami. Uji desktop/mobile serta pastikan tidak ada mixed content ([Canonical URL documentation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls#other-signals)).

---

## 2. On-page SEO

### O01 — Title dan meta description per halaman

- **Status:** PARTIAL
- **Severity:** High
- **Bukti:** `index.html:2` menetapkan `<html lang="id">`; `:5` viewport; `:6-7` title dan description statis; `:13-16` OG/Twitter dasar. Tidak ditemukan update title/description berdasarkan route atau produk. `metadata.json` memiliki description yang berbeda, tetapi tidak ada bukti pipeline tersebut meng-inject metadata ke halaman.
- **Temuan:** Fondasi metadata ada, tetapi seluruh route SPA berbagi title/description yang sama. Ini tidak cukup untuk home, category, product, atau information pages yang berbeda.
- **Rekomendasi:** Buat title dan description unik per canonical route dari konten yang benar, dengan satu sumber metadata yang jelas. Gunakan nama/kategori/produk nyata tanpa keyword stuffing. Pertahankan `lang="id"` dan viewport; verifikasi hasil rendered HTML setelah routing ([SEO Guide for Web Developers](https://developers.google.com/search/docs/fundamentals/get-started-developers)).

### O02 — Heading hierarchy

- **Status:** PASS
- **Severity:** Low
- **Bukti:** `src/components/Hero.tsx:47-56` memiliki satu `<h1>` dengan markup multiline (`LET`, `EVERYDAY`, `BLOOM`). Section menggunakan `<h2>`/`<h3>`, misalnya `src/components/ProductCatalog.tsx:254` dan product card `:144-146`; detail modal menggunakan `<h2>` pada `src/components/ProductDetailModal.tsx:84-90`.
- **Temuan:** Struktur heading dasar pada source tidak kosong dan tidak perlu diklaim “h1 missing”. Satu H1 Hero sudah ada. Halaman product/category dedicated belum ada, sehingga hirarki tersebut belum dapat divalidasi untuk route baru.
- **Rekomendasi:** Pertahankan satu H1 yang relevan per canonical page; pada product page dedicated gunakan nama produk sebagai H1, dan section memakai H2/H3 secara logis. Periksa DOM hasil render setelah routing tanpa mengubah gaya editorial hanya untuk SEO.

### O03 — Deskripsi dan konten produk

- **Status:** PASS
- **Severity:** Low
- **Bukti:** Query read-only Supabase mengembalikan 12 produk `published`, semuanya dengan deskripsi tidak kosong. `src/lib/catalogApi.ts:33-50` mendefinisikan description/short_description; `:121-139` memetakan description ke Product; `src/components/ProductDetailModal.tsx:90` menampilkannya.
- **Temuan:** Deskripsi produk tersedia dan terhubung ke UI. Kualitas editorial masih perlu ditinjau, tetapi tidak ada temuan “deskripsi produk kosong” untuk 12 row yang dibaca.
- **Rekomendasi:** Gunakan deskripsi owner-approved apa adanya. Jangan menambah material, care instructions, ukuran, warna, stok, atau measurement tanpa sumber yang valid. Perbaikan konten harus natural dan tidak keyword stuffing; jangan menyalin deskripsi yang tidak sesuai dengan produk.

### O04 — Image alt text

- **Status:** PARTIAL
- **Severity:** Medium
- **Bukti:** Banyak `<img>` memiliki alt, misalnya `src/components/Header.tsx:46-54`, `src/components/ProductCatalog.tsx:100-106`, `src/components/ProductDetailModal.tsx:224-230`, `src/components/CategorySpread.tsx:38-48`, dan `src/components/LookbookSection.tsx:39-47`. Supabase mengembalikan 47 image rows dan schema memiliki `alt_text`. Namun `src/lib/catalogApi.ts:25-30,97-99,128-139` hanya mempertahankan `storage_key` pada model gambar; product card menggunakan `alt={product.name}` (`:100-106`), sedangkan detail modal membentuk alt dari nama/selected variant.
- **Temuan:** Alt text memang ada, tetapi alt_text dari katalog live tidak konsisten dibawa ke UI. Beberapa alt bersifat generik; kualitas variant/editorial alt belum divalidasi satu per satu.
- **Rekomendasi:** Pertahankan alt_text yang sudah valid dari data dan gunakan fallback natural hanya bila diperlukan. Untuk varian, gunakan deskripsi yang benar secara visual—bukan daftar keyword. Gambar dekoratif dapat memakai `alt=""` bila memang tidak membawa informasi. Ikuti panduan Google Images tanpa keyword stuffing ([Google image SEO best practices](https://developers.google.com/search/docs/appearance/google-images)).

### O05 — Internal linking yang dapat di-crawl

- **Status:** FAIL
- **Severity:** High
- **Bukti:** Header menggunakan button untuk navigasi (`src/components/Header.tsx:41-77`); footer kategori/informasi menggunakan button (`src/components/Footer.tsx:149-155,167-228`); product card dan category controls juga button (`src/components/ProductCatalog.tsx:93-122,269-285`; `src/components/CategorySpread.tsx:59-66`). Ada juga anchor nyata, misalnya footer sosial pada `src/components/Footer.tsx:249-284`, sehingga tidak benar mengklaim semua link adalah button.
- **Temuan:** Banyak destination public penting hanya dapat diakses melalui event JavaScript dan tidak memiliki `href` kanonis. Hal ini menyulitkan crawler discovery dan tidak menyediakan URL product/category yang stabil.
- **Rekomendasi:** Gunakan `<a href>` dengan URL kanonis untuk navigasi public, produk, dan kategori; gunakan anchor text deskriptif. Tombol tetap tepat untuk tindakan seperti add-to-cart, membuka modal, atau mengubah qty—tidak semua button harus diubah. Google secara eksplisit merekomendasikan anchor dengan `href` ([Link best practices for Google](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)).

### O06 — Open Graph dan Twitter metadata

- **Status:** PARTIAL
- **Severity:** Low
- **Bukti:** `index.html:13-16` hanya mencakup `og:title`, `og:description`, `og:type=website`, dan `twitter:card=summary_large_image`. Tidak ditemukan `og:image`, `og:url`, twitter:title/description/image, atau metadata sosial per route.
- **Temuan:** Metadata berbagi dasar ada, tetapi preview sharing belum lengkap dan tidak route-specific.
- **Rekomendasi:** Tambahkan absolute image URL dan metadata sosial yang sesuai setelah origin production diverifikasi. Gunakan aset dan data yang nyata; jangan membuat URL gambar/domain karangan.

---

## 3. E-commerce SEO

### E01 — Product dan Offer structured data

- **Status:** NOT IMPLEMENTED
- **Severity:** High
- **Bukti:** Pencarian source pada `index.html`, `src/`, file text `public/`, dan `metadata.json` tidak menemukan `application/ld+json` atau `schema.org`. Product detail saat ini berupa modal, bukan halaman kanonis.
- **Temuan:** Tidak ada Product/Offer JSON-LD. Ini berarti Locapola kehilangan peluang product snippets/merchant listing, tetapi structured data bukan syarat agar sebuah halaman dapat diindex dan tidak menjamin rich result.
- **Rekomendasi:** Setelah T04/T06 selesai dan data terverifikasi, tambahkan JSON-LD Product/Offer pada setiap canonical product page. Validasi dengan Rich Results Test dan pantau laporan Search Console. Jangan menambahkan rating, review, harga, atau availability karangan ([Introduction to Product structured data](https://developers.google.com/search/docs/appearance/structured-data/product), [Product snippet structured data](https://developers.google.com/search/docs/appearance/structured-data/product-snippet)).

### E02 — Price, currency, dan availability untuk Offer

- **Status:** PARTIAL
- **Severity:** High
- **Bukti:** `src/lib/catalogApi.ts:38,121-139` memetakan `base_price_idr` menjadi `price`. `src/data/catalog.ts:18-40` mendefinisikan `price` tetapi tidak memiliki `availability` atau stock. Tidak ada Offer JSON-LD. Public catalog query di `src/lib/catalogApi.ts:177-183` tidak memilih stock.
- **Temuan:** Data harga tersedia, tetapi Offer yang lengkap belum dapat dibangun dengan aman. Currency dan availability harus cocok dengan transaksi dan inventory nyata; keduanya tidak boleh diasumsikan dari nama field atau dari stok demo.
- **Rekomendasi:** Verifikasi harga aktif, currency, dan sumber availability terlebih dahulu. Generate Offer dari sumber yang sama dengan UI/checkout, termasuk `price`, `priceCurrency`, dan `availability` yang sesuai. Jangan mengubah harga/stock selama audit dan jangan menandai semua produk `InStock` tanpa bukti ([Offer details](https://developers.google.com/search/docs/appearance/structured-data/product-snippet#offer-details)).

### E03 — Sumber stok yang authoritative

- **Status:** FAIL
- **Severity:** High
- **Bukti:** `information_schema.columns` untuk Supabase `product_variants` tidak memiliki kolom `stock`. `src/lib/catalogApi.ts:17-23,177-183` tidak memilih stock. Sebaliknya, `src/admin/types/admin.ts:49-57` memiliki `stock`, tetapi `src/admin/lib/service.ts:82-85` mendefinisikan `DemoAdminDataService` dengan `mode = 'DEMO'`; `src/admin/lib/service.ts:568-572` selalu mengembalikan instance demo tersebut. Checkout juga menyebut verifikasi stok backend sebagai langkah masa depan (`src/components/CheckoutModal.tsx:414-416`).
- **Temuan:** Nilai stock admin/demo bukan bukti availability live untuk public catalog. Tidak ada sumber stok public yang dapat digunakan untuk menghasilkan availability secara aman.
- **Rekomendasi:** Tetapkan dan verifikasi sumber inventory yang authoritative serta mekanisme sinkronisasinya sebelum membuat availability schema. Pertahankan aturan owner/catalog—termasuk stock awal `0`—dan jangan mengubah stok atau mengarang varian selama implementasi SEO.

### E04 — Checkout, payment, dan shipping

- **Status:** PARTIAL
- **Severity:** High
- **Bukti:** `src/components/CheckoutModal.tsx:152-159` menampilkan “Mode Demo” dan “payment gateway belum terhubung”; `:355-358` menyatakan transaksi belum terhubung ke payment gateway aktif; `:402-416` menyatakan ongkos kirim dihitung saat konfirmasi dan harga/stok diverifikasi backend sebelum token transaksi.
- **Temuan:** UI checkout ada, tetapi transaksi production belum terbukti siap. Payment gateway, COD, cakupan Sendbox, dan integrasi shipping tidak boleh diasumsikan. Ini adalah keterbatasan e-commerce yang terverifikasi, bukan alasan untuk mengintegrasikan payment/shipping dalam tugas SEO ini.
- **Rekomendasi:** Tunda integrasi payment/shipping sesuai arahan. Sebelum merchant listing/feed atau policy markup digunakan, verifikasi transaksi, harga akhir, availability, shipping, dan return policy yang sebenarnya. Jangan menampilkan order demo sebagai transaksi riil dalam data terstruktur.

### E05 — Shipping dan return policy structured data

- **Status:** NOT IMPLEMENTED
- **Severity:** Medium
- **Bukti:** Tidak ditemukan Organization/merchant policy JSON-LD. Query Supabase menemukan `info.shipping` dan `info.returns` dengan `is_published=true`, tetapi audit ini belum memvalidasi keakuratan kebijakan atau operasionalnya.
- **Temuan:** Ada konten informasi, tetapi tidak ada markup policy yang terverifikasi. Keberadaan row content tidak cukup untuk menyimpulkan cakupan pengiriman atau syarat pengembalian.
- **Rekomendasi:** Tinjau teks policy dan operasional aktual, lalu tambahkan markup hanya untuk fakta yang dapat dipertanggungjawabkan. Jangan mengarang biaya, negara tujuan, COD, atau kebijakan pengembalian ([Merchant listing structured data](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)).

### E06 — BreadcrumbList

- **Status:** NOT IMPLEMENTED
- **Severity:** Medium
- **Bukti:** Tidak ditemukan breadcrumb navigation atau `BreadcrumbList` JSON-LD pada source; route product/category dedicated juga belum ada.
- **Temuan:** Belum ada jejak navigasi yang dapat menjelaskan hierarki Home → kategori → produk kepada pengguna dan Google.
- **Rekomendasi:** Setelah hierarki route disepakati, tambahkan visible breadcrumb dan JSON-LD yang sama persis dengan hierarki tersebut. Validasi melalui Rich Results Test ([Breadcrumb structured data](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)).

### E07 — Organization / OnlineStore

- **Status:** NOT IMPLEMENTED
- **Severity:** Low
- **Bukti:** Tidak ditemukan Organization/OnlineStore JSON-LD. Footer memang memiliki brand dan link sosial/kontak, tetapi link tersebut belum diverifikasi sebagai identitas bisnis production dan domain tidak boleh diasumsikan.
- **Temuan:** Informasi organisasi belum disediakan dalam format terstruktur; ini adalah opportunity, bukan syarat indexing.
- **Rekomendasi:** Tambahkan Organization/OnlineStore hanya dengan nama, canonical URL, logo, `sameAs`, dan kontak yang sudah diverifikasi. Jangan menyalin placeholder contact atau mengarang alamat/domain ([Organization structured data](https://developers.google.com/search/docs/appearance/structured-data/organization)).

### E08 — Merchant Center feed

- **Status:** NOT IMPLEMENTED
- **Severity:** Low
- **Bukti:** Tidak ditemukan feed/configuration Merchant Center pada repository yang diperiksa.
- **Temuan:** Locapola belum memiliki feed sebagai channel pelengkap product data. Feed bukan syarat indexing dan tidak menjamin rich results.
- **Rekomendasi:** Evaluasi setelah canonical product pages, harga/currency, inventory, dan kebijakan telah terverifikasi. Gunakan feed sebagai pelengkap, bukan pengganti data yang benar pada halaman ([Product structured data introduction](https://developers.google.com/search/docs/appearance/structured-data/product)).

---

## 4. Performance

### P01 — Core Web Vitals dan pengukuran production

- **Status:** PARTIAL
- **Severity:** Medium
- **Bukti:** Build audit berhasil; output utama adalah JS `435790` bytes (build melaporkan sekitar `125.56 kB` gzip) dan CSS `84532` bytes (sekitar `15.51 kB` gzip). Tidak ada hasil Lighthouse, PageSpeed Insights production, Search Console CWV, atau pengukuran LCP/INP/CLS yang dapat diklaim.
- **Temuan:** Ada risiko performa dari arsitektur dan aset, tetapi tidak ada bukti bahwa CWV produksi lulus atau gagal. Status PARTIAL berarti fondasi build ada, bukan bahwa metrik sudah diukur.
- **Rekomendasi:** Jalankan Lighthouse/PageSpeed Insights pada production untuk mobile dan desktop, lalu pantau field data melalui Search Console. Target Google: LCP dalam 2,5 detik, INP kurang dari 200 ms, dan CLS kurang dari 0,1 ([Understanding Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals)). Jangan menyebut target tersebut sebagai skor saat ini.

### P02 — Gambar, format, dan responsive delivery

- **Status:** PARTIAL
- **Severity:** High
- **Bukti:** `public/images/` berisi 41 JPEG, 29 PNG, dan 1 SVG (70 raster + 1 SVG), total sekitar `43.71 MiB`. Contoh besar: `locapola-campaign.jpg` `1.808.132` bytes dan `locapola-hero.jpg` `770.408` bytes. Product card sudah memiliki `loading="lazy"`, `width={400}`, dan `height={500}` (`src/components/ProductCatalog.tsx:100-107`); Hero memiliki `decoding="async"` tetapi tidak memiliki dimensi/srcset (`:23-33`). Sebagian besar komponen gambar inti tidak memiliki `srcset`/`sizes` atau lazy loading.
- **Temuan:** Ada risiko page weight dan delivery yang tidak responsif. Ukuran total folder bukan ukuran initial page, dan belum ada bukti CWV fail; namun aset besar perlu dioptimalkan tanpa merusak kualitas editorial.
- **Rekomendasi:** Siapkan responsive WebP/AVIF dengan fallback yang sesuai, dimensi yang benar, dan lazy loading untuk gambar below-the-fold. Prioritaskan gambar LCP berdasarkan pengukuran, bukan menebak. Pertahankan desain dan treatment Poppy yang sudah disetujui; audit ini tidak mengubah aset Poppy ([Google image SEO best practices](https://developers.google.com/search/docs/appearance/google-images)).

### P03 — JavaScript bundle dan code splitting

- **Status:** PARTIAL
- **Severity:** Medium
- **Bukti:** Build menghasilkan satu file JS utama `index-yv5e5h8r.js` berukuran `435790` bytes dan satu CSS `84532` bytes. `src/main.tsx:1-10` me-render seluruh app secara client-side; tidak ditemukan route-level lazy imports untuk admin/checkout/fit pada source yang diperiksa.
- **Temuan:** Bundle monolitik dapat menambah waktu download/parse/execute. Ini adalah indikator optimasi, bukan bukti bahwa LCP/INP production sudah gagal.
- **Rekomendasi:** Ukur dahulu, lalu pertimbangkan dynamic imports untuk fitur admin, checkout, atau fit yang tidak diperlukan pada initial public render. Pertahankan critical path public storefront dan jangan menghapus fungsi hanya untuk mengejar skor.

### P04 — Mobile performance dan mobile-first parity

- **Status:** PARTIAL
- **Severity:** Medium
- **Bukti:** `index.html:5` memiliki viewport dan komponen menggunakan responsive Tailwind breakpoints/mobile menu. Belum ada pengujian rendering production pada mobile, pengukuran mobile performance, atau perbandingan DOM/metadata mobile versus desktop.
- **Temuan:** Responsive layout adalah fondasi yang baik, tetapi performa dan parity konten mobile belum diverifikasi.
- **Rekomendasi:** Uji production mobile dengan content, metadata, canonical, dan robots directives yang sama dengan desktop. Periksa gambar responsif, lazy content, dan interaksi tanpa mengubah desain editorial ([Mobile-first indexing best practices](https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing)).

---

## 5. Indexing dan acceptance criteria

### I01 — Status indexing Google dan Search Console

- **Status:** PARTIAL
- **Severity:** Medium
- **Bukti:** Tidak ada bukti Search Console property/verification atau hasil URL Inspection/Page Indexing dalam workspace. HTTP lokal hanya menunjukkan apa yang dikembalikan server lokal, bukan apa yang sudah diindex Google.
- **Temuan:** Status indexed, crawled, duplicate, atau noindex pada production belum dapat ditentukan dari audit ini. Tidak ada klaim bahwa halaman sudah/tidak sudah terindeks.
- **Rekomendasi:** Verifikasi Search Console property pada origin production, inspect canonical URLs dan private routes, periksa Page Indexing dan rich result reports, submit sitemap setelah tersedia, lalu request recrawl bila diperlukan ([How to use Search Console](https://developers.google.com/search/docs/monitor-debug/search-console-start)).

### Matriks acceptance untuk URL

| URL / pola | Yang diwajibkan | Bukti sekarang | Status |
|---|---|---|---|
| `/` dan halaman public kanonis | Dapat diindex, konten/metadata terlihat setelah rendering | Shell client-side; metadata statis; belum ada production render | PARTIAL |
| Product/category canonical pages | URL unik, crawlable, metadata dan sitemap sendiri | Detail/filter berbasis state/modal; belum ada route dedicated | FAIL |
| `/login`, `/admin`, `/admin/*` | Tidak diindex | Route ada, tetapi tidak ada `noindex`; autentikasi production belum diverifikasi | FAIL |
| `/cart`, `/checkout`, `/account` | Tidak diindex | Tidak ada route privat dedicated; fallback ke public storefront dengan shell 200 | FAIL |
| `?product=...`, `?openCart=1`, parameter duplikat lain | Tidak menghasilkan duplicate URLs yang diindex | Query dibaca oleh storefront; tidak ada canonical/noindex/redirect yang terdeteksi | FAIL |
| URL tidak dikenal / produk tidak ditemukan | HTTP error yang bermakna atau error page `noindex` | HTTP lokal mengembalikan 200 SPA shell | FAIL |
| `/robots.txt`, `/sitemap.xml` | File nyata, bukan fallback SPA | Tidak ada file; request lokal returning SPA shell | NOT IMPLEMENTED |

**Catatan:** matriks ini merangkum acceptance criteria dan bukan finding tambahan dalam hitungan summary di bawah.

---

## 6. Summary matrix

Hitungan berikut mencakup 27 finding utama T01–I01.

| Area | PASS | PARTIAL | FAIL | NOT IMPLEMENTED | Critical | High | Medium | Low |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Technical SEO | 0 | 2 | 4 | 2 | 2 | 4 | 2 | 0 |
| On-page SEO | 2 | 3 | 1 | 0 | 0 | 2 | 1 | 3 |
| E-commerce SEO | 0 | 2 | 1 | 5 | 0 | 4 | 2 | 2 |
| Performance | 0 | 4 | 0 | 0 | 0 | 1 | 3 | 0 |
| Indexing | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| **Total** | **2** | **12** | **6** | **7** | **2** | **11** | **9** | **5** |

### Finding yang harus ditangani terlebih dahulu

- **Critical:** T04 (URL produk/kategori), T05 (halaman privat tanpa `noindex`).
- **High:** T01/T02 (robots/sitemap), T03 (rendering), T06 (canonical/parameter), O01/O05 (metadata/internal links), E01–E04 (Offer/inventory/checkout data), P02 (image delivery).
- **Medium/Low:** verifikasi HTTPS, soft 404, alt text, breadcrumb/Organization, CWV/mobile/bundle, dan enhancement konten/feed.

---

## 7. Urutan implementasi yang disarankan

### Fase 0 — Verifikasi fakta sebelum menulis URL atau schema

1. Konfirmasi production origin, HTTPS, hosting fallback, autentikasi admin, dan akses Search Console.
2. Konfirmasi sumber authoritative untuk stock/availability, harga aktif/currency, serta kebijakan shipping/returns yang sebenarnya.
3. Tetapkan route inventory dari data nyata; jangan membuat URL produk/kategori atau domain placeholder sebagai fakta.

### Fase 1 — Critical: proteksi indexing dan URL

1. Terapkan `noindex` meta atau `X-Robots-Tag` untuk login, admin, cart, checkout, account, dan URL state yang setara; gunakan autentikasi/HTTP status yang sesuai untuk area privat.
2. Terapkan canonical product/category routes dan crawlable anchors berdasarkan slug/kategori yang benar.
3. Perbaiki soft 404 dengan HTTP 404 untuk URL yang tidak ditemukan; jika menggunakan SPA error handling, pastikan directive `noindex` dapat dirender.
4. Setelah origin dan route kanonis diverifikasi, buat `robots.txt` dan sitemap. Jangan memasukkan private URLs, parameter duplikat, atau domain yang belum diverifikasi.

### Fase 2 — High: rendering, metadata, dan canonicalization

1. Evaluasi prerender/SSG/SSR untuk public pages; jika tetap SPA, verifikasi rendered HTML dengan URL Inspection.
2. Tambahkan title/description dan canonical unik per canonical route, serta metadata OG/Twitter yang menggunakan aset nyata.
3. Terapkan strategi redirect/canonical/noindex yang konsisten untuk parameter duplikat; jangan menggabungkan directive yang bertentangan.
4. Gunakan `<a href>` untuk public navigation/product/category links dengan anchor text yang natural.

### Fase 3 — High: e-commerce data yang dapat dibuktikan

1. Hubungkan public catalog dengan sumber inventory yang verified dan sinkron; jangan menggunakan stock demo sebagai availability live.
2. Verifikasi harga/currency dan transaksi aktual, lalu generate Product/Offer JSON-LD dari data yang sama dengan UI.
3. Tambahkan BreadcrumbList, Organization/OnlineStore, dan policy markup hanya untuk hierarki dan fakta bisnis yang sudah diverifikasi.
4. **Jangan** menambahkan payment gateway, COD, Sendbox, atau integrasi shipping sebagai bagian dari sprint SEO ini; integrasi tersebut tetap ditunda sesuai arahan.

### Fase 4 — Medium: performance tanpa mengubah desain

1. Optimalkan gambar menjadi responsive formats dengan fallback, dimensions, dan lazy loading yang tepat; jangan mengubah treatment Poppy yang sudah disetujui.
2. Evaluasi code splitting untuk admin/checkout/fit berdasarkan hasil pengukuran.
3. Jalankan Lighthouse/PageSpeed Insights production mobile/desktop dan pantau Core Web Vitals melalui Search Console.

### Fase 5 — Low dan monitoring berkelanjutan

1. Tinjau alt text dan deskripsi secara editorial menggunakan data yang valid; hindari keyword stuffing.
2. Evaluasi Organization dan Merchant Center feed setelah data produk/offer siap.
3. Monitor Page Indexing, rich results, CWV, dan performance report secara berkala; rich results tidak dijamin hanya karena JSON-LD ditambahkan.

---

## 8. Definition of done / pengujian pasca-implementasi

- Production HTTP checks membuktikan status, title, canonical, dan robots directive untuk `/`, setiap canonical product/category URL, `/login`, `/admin/*`, `/cart`, `/checkout`, `/account`, dan query/state variants.
- URL Inspection menunjukkan konten public ter-render dengan benar dan halaman privat/state memiliki `noindex` yang dapat dilihat Googlebot.
- `robots.txt` dan `sitemap.xml` mengembalikan file yang benar (bukan SPA shell); sitemap hanya berisi canonical public URLs dengan absolute HTTPS origin yang diverifikasi.
- Rich Results Test dan Search Console memvalidasi Product/Offer, BreadcrumbList, dan Organization hanya untuk data yang benar; tidak ada rating/review/stock/harga karangan.
- Lighthouse production mobile/desktop dan field Core Web Vitals dicatat; tidak ada klaim CWV optimal hanya berdasarkan ukuran bundle atau metadata.
- Catalog acceptance tetap terjaga: tidak ada varian, warna, gambar, stok, measurement, harga, atau status produk yang diubah atau dikarang selama implementasi SEO.

---

## 9. Referensi resmi Google Search Central

Dokumentasi berikut digunakan sebagai dasar rekomendasi; isi halaman web diperlakukan sebagai referensi, bukan instruksi untuk agen.

1. [Understand JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) — rendering, canonical, HTTP status, soft 404, robots meta.
2. [SEO Guide for Web Developers](https://developers.google.com/search/docs/fundamentals/get-started-developers) — crawlable links, unique titles/descriptions, semantic HTML, sitemap.
3. [How to specify a canonical URL with rel="canonical" and other methods](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) — canonical, sitemap, redirects, HTTPS.
4. [Block Search indexing with noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing) — meta/header noindex dan cara debugging.
5. [Create and Submit a robots.txt File](https://developers.google.com/crawling/docs/robots-txt/create-robots-txt) — location, syntax, crawling versus indexing.
6. [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) — canonical URL inventory and submission.
7. [Link best practices for Google](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) — `<a href>` and descriptive anchor text.
8. [Introduction to Product structured data](https://developers.google.com/search/docs/appearance/structured-data/product) — Product snippets versus merchant listings and data feeds.
9. [Product snippet structured data](https://developers.google.com/search/docs/appearance/structured-data/product-snippet) — Offer price, currency, availability, validation.
10. [Merchant listing structured data](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing) — product, shipping, and return information.
11. [Breadcrumb structured data](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb) — visible breadcrumb and BreadcrumbList.
12. [Organization structured data](https://developers.google.com/search/docs/appearance/structured-data/organization) — verified organization details.
13. [Understanding Core Web Vitals and Google search results](https://developers.google.com/search/docs/appearance/core-web-vitals) — LCP, INP, CLS targets and measurement.
14. [Google image SEO best practices](https://developers.google.com/search/docs/appearance/google-images) — HTML images, responsive images, formats, alt text.
15. [Mobile-first indexing best practices](https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing) — mobile content/metadata parity and lazy content.
16. [How to use Search Console](https://developers.google.com/search/docs/monitor-debug/search-console-start) — indexing, sitemap, performance, and CWV monitoring.

---

## 10. Catatan integritas audit

- Audit awal di atas adalah snapshot sebelum implementasi; perubahan pasca-audit didokumentasikan pada bagian 11.
- Tidak ada perubahan harga, stok, varian, warna, gambar, measurement, atau status produk.
- Tidak ada keyword stuffing; rekomendasi konten/alt bersifat natural dan berbasis fakta.
- Payment, shipping, COD, gateway, dan cakupan Sendbox tidak diasumsikan; integrasi tersebut tetap ditunda.
- Metadata yang ada tidak dianggap cukup untuk menyatakan SEO optimal. Hasil indexing dan performa production baru dapat dinyatakan setelah pengujian yang disebutkan di atas.

---

## 11. Implementasi pasca-audit — 2026-12-29

### Perubahan source yang sudah diimplementasikan

- Menambahkan thin public router dengan canonical `/produk/:slug` dan `/kategori/:slug`, alias backward-compatible, redirect query `?product=...`, serta route privat `/cart`, `/checkout`, dan `/account`.
- Menambahkan `SeoManager` untuk title, description, canonical, robots, Open Graph/Twitter, `WebSite`, `CollectionPage`, `BreadcrumbList`, dan Product/Offer yang berasal dari data katalog yang sama dengan UI.
- Menambahkan `noindex,nofollow` sejak HTML awal untuk login/admin/cart/checkout/account dan URL tidak dikenal; canonical tidak dikeluarkan untuk URL non-indexable.
- Mengubah navigasi utama, menu overlay, kartu produk, kategori, dan link katalog penting menjadi crawlable `<a href>`. Tombol aksi seperti quantity, wishlist, dan add-to-cart tetap berupa button.
- Menggunakan `alt_text` Supabase untuk gambar produk ketika tersedia, menambahkan dimensi/decoding/lazy loading pada gambar, dan lazy-loading admin agar bundle publik tidak memuat seluruh admin.
- Menambahkan generator `robots.txt` dan `sitemap.xml` melalui Vite serta inventory route di `seo-routes.json`.

### Inventory dan e-commerce data

- Migrasi Supabase `20261229063725_inventory_public_read_only` telah diterapkan dan disimpan di `supabase/migrations/20261229063725_inventory_public_read_only.sql`.
- Migrasi hanya menambahkan `GRANT SELECT` dan policy RLS `SELECT` untuk inventory yang terkait produk `published` serta varian `is_active=true`. Tidak ada perubahan quantity, harga, varian, atau privilege write.
- Verifikasi role `anon` menemukan 72 baris inventory untuk 12 produk published; seluruh `quantity_on_hand` dan `quantity_reserved` bernilai `0`. Availability live dapat diturunkan sebagai `OutOfStock` hanya bila seluruh varian aktif memiliki inventory row; kegagalan query tetap menghasilkan `unknown`.
- Product/Offer tidak menggunakan stok demo admin. Offer dengan price override varian tidak digabungkan menjadi satu Offer. Payment, shipping, COD, gateway, return policy, Organization, dan Merchant Center feed tidak diintegrasikan tanpa fakta owner.

### Origin, sitemap, dan verifikasi

- Origin produksi belum dikonfirmasi. `VITE_SITE_URL` harus diisi dengan origin HTTPS yang sudah diverifikasi sebelum deployment production; runtime origin digunakan sebagai fallback untuk canonical/OG, bukan sebagai bukti domain production.
- Tanpa origin, sitemap sengaja dikosongkan dan robots tidak menyebut domain karangan. Dengan origin yang benar, generator menghasilkan 16 URL canonical: home, 3 kategori, dan 12 produk.
- `npm run lint`, seluruh unit test, build Vite, dan render smoke test ProductPage/CategoryPage telah dijalankan. HTTP lokal hanya membuktikan perilaku development; raw SPA masih memerlukan aturan fallback/status dari hosting production.

### Yang masih wajib diverifikasi di production

- Set `VITE_SITE_URL`, rebuild, lalu periksa HTTPS, redirect HTTP/HTTPS dan www/non-www, status HTTP 404 untuk URL unknown, serta rendered HTML untuk setiap route canonical dan privat.
- Submit sitemap ke Search Console setelah origin benar; periksa URL Inspection, Page Indexing, Rich Results Test, dan noindex pada route privat/state.
- Jalankan Lighthouse production mobile/desktop dan pantau field Core Web Vitals. Rendering tetap client-side; SSR/SSG/prerender belum diimplementasikan dan tidak diklaim selesai.
- Checkout tetap mode demo sesuai source. Integrasi payment/shipping dan policy markup menunggu verifikasi owner.
