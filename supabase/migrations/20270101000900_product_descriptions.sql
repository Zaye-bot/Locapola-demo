-- LOCAPOLA product descriptions in structured seller format (Excel catalog update).
-- Keeps descriptions within the 1000-character admin editor limit.

update public.products as p
set description = v.description
from (values
  ('viola-top', 'Viola Top

Blouse dengan model peplum fitted yang memberikan siluet lebih ramping. Dilengkapi tali di bagian belakang yang bisa di-adjust sesuai bentuk badan, sehingga nyaman dipakai dan tetap terlihat rapi. Cocok untuk daily wear, kerja, hingga acara semi formal.

Size S/M:
- Lingkar dada: 100 cm
- Panjang baju: 60 cm

Size L/XL:
- Lingkar dada: 110 cm
- Panjang baju: 60 cm

Material menurut warna:
- Denim: soft jeans
- Blue Stripe: cotton linen
- Plaid Brown: cotton flannel
- Ivory: soft jeans

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('aster-blouse', 'Aster Blouse (Lengan Panjang)

Blouse peplum/pleated dengan kerah mandarin dan potongan fitted bergaya basic minimalis. Nyaman dipakai untuk sehari-hari maupun ke kantor.

Ukuran S-M:
- Lingkar dada: 102 cm
- Lingkar ketiak: 46 cm
- Panjang baju: 58 cm
- Panjang tangan: 53 cm

Ukuran L-XL:
- Lingkar dada: 110 cm
- Lingkar ketiak: 50 cm
- Panjang baju: 63 cm
- Panjang tangan: 53 cm

Material: katun poplin & katun denim (khusus denim).
Karakteristik: breathable, menyerap keringat, lembut, dan nyaman dipakai untuk sehari-hari.

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('polka-jacket', 'Polka Jacket

Outerwear cropped high neck dengan motif polkadot. Cocok dipakai sebagai jaket casual untuk aktivitas harian hingga acara formal, mudah dipadukan dengan atasan maupun tunik.

Ukuran One Size:
- Lingkar dada: 100 cm
- Panjang baju: 50 cm

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('petal-blouse', 'Petal Blouse

Atasan tali fitted asimetris dari linen dengan tali samping yang dapat disesuaikan mengikuti bentuk tubuh. Cocok sebagai summer top untuk acara santai maupun sehari-hari.

Ukuran One Size:
- Lingkar dada: 100 cm
- Panjang baju: 60 cm

Material: linen.

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('ivy-pleats-pants', 'Ivy Pleats Pants

Celana dengan lipit depan yang menambah volume rapi pada siluet. Nyaman dipadukan dengan blouse, atasan, maupun outerwear.

Ukuran S/M:
- Lingkar pinggang: 66–72 cm
- Lingkar pinggul: 94 cm
- Panjang celana: 100 cm

Ukuran L/XL:
- Lingkar pinggang: 70–85 cm
- Lingkar pinggul: 100 cm
- Panjang celana: 100 cm

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('mariposa-oneset', 'Mariposa Oneset

Satu set atasan batwing dan celana dengan motif emboss kupu-kupu. Bahan jatuh, tebal tidak menerawang meskipun warna cerah, karakteristik lembut dan dingin. Sangat nyaman dipakai di hari raya.

Atasan:
- Lingkar dada: fit to 115 cm
- Panjang: 55–85 cm
- Panjang tangan: 51 cm
- Lingkar ketiak: 50 cm

Celana:
- Lingkar pinggang: 60–85 cm (karet pinggang belakang)
- Pinggul: 100 cm
- Panjang: 95 cm

Material: satin silk jacquard.
*Toleransi ukuran 2-3 cm*

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('leody-oneset', 'Leody Oneset

Set atasan dan rok dalam satu paket untuk tampilan serasi tanpa perlu repot memadukan. Nyaman dipakai untuk acara santai maupun semi formal.

Atasan:
- Lingkar dada S/M: 100 cm
- Lingkar dada L/XL: 110 cm
- Panjang: 55–85 cm
- Panjang tangan: 51 cm
- Lingkar ketiak: 50 cm

Rok:
- Lingkar pinggang: 60–85 cm
- Panjang: 95 cm

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('kenanga-tunik', 'Kenanga Tunik

Tunik dengan bordir bunga premium untuk tampilan kondangan dan Lebaran. Potongan nyaman untuk aktivitas sehari-hari maupun acara spesial.

Ukuran S/M:
- Lingkar dada: 100 cm
- Panjang: 55–85 cm
- Panjang tangan: 51 cm
- Lingkar ketiak: 50 cm

Ukuran L/XL:
- Lingkar dada: 110 cm
- Panjang: 55–85 cm
- Panjang tangan: 51 cm
- Lingkar ketiak: 50 cm

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('poppy-smock-top', 'Poppy Smock Top

Atasan peplum smock wanita untuk daily wear maupun summer top. Hadir dalam pilihan nuansa floral, polos, dan polkadot.

Ukuran One Size:
- Lingkar dada: stretch up to 120 cm
- Panjang baju: 58 cm

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('camelia-blouse', 'Camelia Blouse

Blouse motif bunga yang elegan untuk acara kondangan, pesta, dan Lebaran Raya. Siluetnya lapang dan nyaman dipakai sepanjang hari.

Ukuran One Size:
- Lingkar dada: 120 cm
- Panjang baju: 60 cm

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('balloon-pants', 'Balloon Pants

Celana berpotongan balloon yang nyaman dengan pinggang fleksibel hingga ukuran XL. Cocok dipadukan dengan blouse, tunik, maupun atasan harian.

Ukuran All Size:
- Lingkar pinggang: 66–100 cm
- Panjang celana: 100 cm

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
  ('dahlia-oneset', 'Dahlia Oneset

Set atasan dan celana dalam satu paket untuk tampilan serasi. Tersedia dalam empat pilihan warna yang mudah dipadukan untuk acara santai maupun semi formal.

Atasan & celana S/M:
- Lingkar dada: 100 cm
- Panjang atasan: 60 cm
- Lingkar pinggang celana: 66–72 cm
- Panjang celana: 100 cm

Atasan & celana L/XL:
- Lingkar dada: 110 cm
- Panjang atasan: 63 cm
- Lingkar pinggang celana: 70–85 cm
- Panjang celana: 100 cm

Wajib video unboxing untuk klaim pengembalian apabila terdapat kerusakan pada produk.'),
) as v(slug, description)
where p.slug = v.slug;

-- Aster Blouse measurements synced with the Excel update (armhole and sleeve).
update public.products
set measurement_spec = jsonb_set(
      coalesce(measurement_spec, '{}'::jsonb),
      '{measurements,size_table}',
      jsonb_build_object(
        'measurements', '{"S-M":"LD 102 cm · Ketiak 46 cm · Panjang 58 cm · Tangan 53 cm","L-XL":"LD 110 cm · Ketiak 50 cm · Panjang 63 cm · Tangan 53 cm"}'::jsonb,
        'size_table', '{"head":"Size | Bust | Armhole | Length | Sleeve","rows":["S-M | 102 cm | 46 cm | 58 cm | 53 cm","L-XL | 110 cm | 50 cm | 63 cm | 53 cm"]}'::jsonb
      ),
      true
    )
where slug = 'aster-blouse';
