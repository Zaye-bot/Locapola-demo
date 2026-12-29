# LOCAPOLA — Master Tracker (Audit Kebijakan Bisnis Terbaru)

**Tanggal audit:** 2026-12-29
**Status:** Audit dokumen & kode. Tidak ada perubahan kode, database, atau konfigurasi production.

## 1. Ringkasan

Dokumen ini mencatat kebutuhan bisnis terbaru (size exchange, produk cacat, ongkir retur, WhatsApp resmi, isu operasional) dan membandingkannya dengan sistem saat ini. Kebijakan yang belum dikonfirmasi ditandai sebagai pertanyaan terbuka. Tidak ada implementasi dilakukan tanpa persetujuan pemilik.

## 2. Audit Dukungan Sistem Saat Ini

### A. Penukaran Ukuran (Size Exchange)

| Kebutuhan | Dukungan sistem saat ini | Status |
|---|---|---|
| Pengajuan penukaran ukuran | `ReturnCase` hanya mencatat retur/refund; tidak ada tipe "exchange" | Belum didukung |
| Batas 2 hari setelah barang diterima | Tidak ada field tanggal penerimaan / batas waktu | Belum didukung |
| Admin memeriksa pengajuan | `inspectReturn` ada (Approved/Rejected) | Sebagian didukung |
| Ukuran pengganti harus tersedia | Tidak ada pengecekan stok varian untuk ukuran pengganti | Belum didukung |
| Catat ukuran awal & pengganti | `ReturnCase.items` tidak menyimpan ukuran awal/pengganti | Belum didukung |
| Dampak inventory | `restockReturn` menambah stok; tidak ada pengurangan stok untuk barang pengganti | Belum didukung |
| Ongkir untuk ketidakcocokan ukuran | Tidak ada aturan ongkir exchange | Tidak dikonfirmasi |

### B. Produk Cacat (Defective Product)

| Kebutuhan | Dukungan sistem saat ini | Status |
|---|---|---|
| Ganti dengan produk sama seperti pesanan awal | Tidak ada alur penggantian (replacement) terpisah | Belum didukung |
| Video unboxing wajib untuk klaim kerusakan | Tidak ada field/bukti video pada `ReturnCase` | Belum didukung |
| Admin memeriksa bukti & menyetujui | `inspectReturn` ada, tapi tanpa bukti video | Sebagian didukung |
| Penggantian memperhatikan stok | Tidak ada pengecekan stok pengganti | Belum didukung |

### C. Ongkir Retur (Return Shipping)

| Kebutuhan | Dukungan sistem saat ini | Status |
|---|---|---|
| Jika kesalahan seller, ongkir retur ditanggung seller | Tidak ada field pihak yang bertanggung jawab | Belum didukung |
| Catat pihak yang bertanggung jawab atas ongkir | Tidak ada field `shippingCostPayer` | Belum didukung |
| Ongkir penukaran ukuran | Tidak dikonfirmasi (lihat A) | Tidak dikonfirmasi |

### D. WhatsApp Resmi

| Kebutuhan | Dukungan sistem saat ini | Status |
|---|---|---|
| Satu nomor WhatsApp resmi untuk koordinasi pembatalan/retur | `WHATSAPP_CONTACT` di `src/data/catalog.ts` hardcoded | Sebagian didukung (hardcoded) |
| Nomor dikelola via konfigurasi admin | `AdminSettings` tidak memiliki field nomor WhatsApp | Belum didukung |
| Jangan membuat nomor fiktif | Nomor saat ini `+62 813-5219-094` (existing); tidak membuat nomor baru | OK |

### E. Isu Operasional

| Kebutuhan | Klasifikasi | Status |
|---|---|---|
| Dokumentasi spesifikasi produksi (untuk konveksi) | Berikutnya | Belum ada |
| Quality control ukuran & cutting | Berikutnya | Belum ada |
| Kalkulasi harga jual dari biaya produksi & biaya admin marketplace | Berikutnya | Belum ada |
| Kalender konten & pencatatan aktivitas media sosial | Berikutnya (atau MVP ringan) | Belum ada |

## 3. Konflik dengan Implementasi Saat Ini

1. **ReturnCase saat ini hanya mendukung retur/refund**, bukan penukaran ukuran atau penggantian produk cacat. Perlu penambahan tipe kasus (exchange / defective) dan field tambahan.
2. **Stok saat ini hanya bertambah saat restock retur**; tidak ada pengurangan stok untuk barang pengganti (exchange/defective). Berisiko oversell jika tidak ditangani.
3. **Tidak ada bukti video** untuk klaim kerusakan; perlu field upload bukti.
4. **WhatsApp hardcoded** di `catalog.ts` dan `Footer.tsx` (`wa.me/6281200000000`); perlu dipusatkan ke konfigurasi admin.
5. **AdminSettings** tidak menyimpan nomor WhatsApp; perlu perubahan skema (butuh persetujuan).
6. **Tidak ada batas waktu 2 hari** untuk pengajuan penukaran; perlu field tanggal penerimaan + validasi.

## 4. Pertanyaan yang Masih Belum Terjawab

- Ongkir untuk penukaran ukuran karena ketidakcocokan: ditanggung siapa? (belum dikonfirmasi)
- Apakah penukaran ukuran mengurangi stok varian lama? (mekanisme exchange)
- Format & ukuran maksimal video unboxing yang diterima?
- Apakah penggantian produk cacat memerlukan pengembalian barang cacat (retur fisik)?
- Siapa yang menanggung ongkir penggantian produk cacat (seller/kurir)?
- Apakah nomor WhatsApp resmi sama dengan yang ada di `WHATSAPP_CONTACT` saat ini, atau nomor baru? (jangan buat fiktif)
- Apakah kalender konten termasuk MVP atau tahap berikutnya?
- Apakah kalkulasi harga jual perlu disimpan di database atau hanya alat bantu admin?

## 5. Klasifikasi MVP vs Berikutnya

### MVP (disarankan)
- Tambah tipe kasus retur: `size_exchange`, `defective`.
- Field ukuran awal & pengganti, pihak ongkir, bukti video.
- Validasi batas 2 hari untuk penukaran ukuran.
- Pengecekan stok untuk barang pengganti.
- Pusatkan nomor WhatsApp ke konfigurasi admin (tanpa mengubah nomor existing tanpa persetujuan).

### Berikutnya
- Dokumentasi spesifikasi produksi.
- Quality control ukuran & cutting.
- Kalkulasi harga jual.
- Kalender konten & pencatatan aktivitas media sosial.

## 6. Catatan

- Audit ini tidak mengubah kode, database, atau konfigurasi production.
- Perubahan skema (tabel/kolom baru) memerlukan persetujuan pemilik sebelum dijalankan.
- Nomor WhatsApp tidak dibuat fiktif; gunakan nomor existing sampai pemilik menetapkan nomor resmi.