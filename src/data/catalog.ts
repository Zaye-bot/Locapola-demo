export type CategoryFilter = 'All' | 'Tops' | 'Outerwear' | 'Bottoms';
export type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'newest';
export type InfoModalKey = 'size' | 'shipping' | 'returns' | 'faq' | 'privacy' | 'terms' | 'support';

export interface CategoryItem {
  id: Exclude<CategoryFilter, 'All'>;
  num: string;
  title: string;
  img: string;
  alt: string;
}

export interface ProductSizeTable {
  head: string;
  rows: string[];
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<CategoryFilter, 'All'>;
  price: number;
  featured: boolean;
  newArrival: boolean;
  images: string[];
  img: string;
  imgBack: string;
  originalPrice?: number;
  discountPercent?: number;
  promoEndsAt?: string;
  variants: string[];
  swatchColors: Record<string, string>;
  sizes: string[];
  measurements: Record<string, string>;
  sizeTable: ProductSizeTable;
  deets: string;
  description: string;
}

export interface LookbookItem {
  src: string;
  cap: string;
  productId: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  img: string;
  size: string;
  variant: string;
  qty: number;
}

export const BRAND_ASSETS = {
  logo: '/images/locapola-mark.png',
  heroBase: '/images/locapola-hero.jpg',
  heroCollage: [
    {
      src: '/images/locapola-collage-petal.jpg',
      alt: 'Tampilan penuh busana LOCAPOLA',
    },
    {
      src: '/images/locapola-polka-alt.jpg',
      alt: 'Detail kancing pakaian LOCAPOLA',
    },
    {
      src: '/images/locapola-aster-alt.jpg',
      alt: 'Gaya blus lipit LOCAPOLA',
    },
    {
      src: '/images/locapola-viola.jpg',
      alt: 'LOCAPOLA Viola Top',
    },
  ],
  campaign: '/images/locapola-campaign.jpg',
};

export const WHATSAPP_CONTACT = {
  href: 'https://wa.me/message/KQJBBWLPZZYAM1',
  number: '+62 813-5219-094',
  icon: '/icons/social/whatsapp.svg',
} as const;

export type SocialLinkId = 'shopee-my' | 'shopee-sg' | 'tiktok-shop' | 'whatsapp';

export interface SocialLink {
  id: SocialLinkId;
  label: string;
  href: string;
  icon: string;
  detail?: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'shopee-my',
    label: 'Shopee Malaysia',
    href: 'https://shopee.com.my/locapolaa6.my',
    icon: '/icons/social/shopee.svg',
  },
  {
    id: 'shopee-sg',
    label: 'Shopee Singapore',
    href: 'https://shopee.sg/locapola4j.sg',
    icon: '/icons/social/shopee.svg',
  },
  {
    id: 'tiktok-shop',
    label: 'TikTok Shop',
    href: 'https://www.tiktok.com/@locapola.id?_t=8hcsoxo3tmz&_r=1',
    icon: '/icons/social/tiktok.svg',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    href: WHATSAPP_CONTACT.href,
    icon: WHATSAPP_CONTACT.icon,
    detail: WHATSAPP_CONTACT.number,
  },
];

export const PROMOTIONS = {
  bundle: {
    buy2Discount: 10000,
    buy3Discount: 20000,
  },
  paymentGateway: {
    provider: 'Midtrans / Xendit',
    modeLabel: 'Mode Demo (Belum Terintegrasi Backend)',
  },
};

export const CATEGORIES: CategoryItem[] = [
  {
    id: 'Tops',
    num: '01',
    title: 'TOPS',
    img: '/images/locapola-category-tops.jpg',
    alt: 'Model Locapola kategori Tops',
  },
  {
    id: 'Outerwear',
    num: '02',
    title: 'OUTERWEAR',
    img: '/images/locapola-category-outerwear.jpg',
    alt: 'Model Locapola kategori Outerwear',
  },
  {
    id: 'Bottoms',
    num: '03',
    title: 'BOTTOMS',
    img: '/images/locapola-category-bottoms.jpg',
    alt: 'Model Locapola kategori Bottoms',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'viola-top',
    name: 'Viola Top',
    category: 'Tops',
    price: 179000,
    featured: true,
    newArrival: true,
    images: ['/images/locapola-viola.jpg', '/images/locapola-viola-alt.jpg'],
    img: '/images/locapola-viola.jpg',
    imgBack: '/images/locapola-viola-alt.jpg',
    variants: ['Plaid Brown', 'Denim', 'Blue Stripe', 'Ivory'],
    swatchColors: {
      'Plaid Brown': '#7A6356',
      Denim: '#4A6582',
      'Blue Stripe': '#95B2CF',
      Ivory: '#F7F2E7',
    },
    sizes: ['S/M', 'L/XL'],
    measurements: {
      'S/M': 'LD 100 cm · Panjang 60 cm',
      'L/XL': 'LD 110 cm · Panjang 60 cm',
    },
    sizeTable: {
      head: 'Size | Bust | Length',
      rows: ['S/M | 100 cm | 60 cm', 'L/XL | 110 cm | 60 cm'],
    },
    deets: 'Tersedia S/M & L/XL',
    description:
      'Atasan dengan dua pilihan ukuran (S/M dan L/XL) dalam tampilan kotak, garis, denim, dan ivory.',
  },
  {
    id: 'aster-blouse',
    name: 'Aster Blouse',
    category: 'Tops',
    price: 150000,
    featured: true,
    newArrival: false,
    images: [
      '/images/locapola-aster.jpg',
      '/images/locapola-aster-alt.jpg',
    ],
    img: '/images/locapola-aster.jpg',
    imgBack:
      '/images/locapola-aster-alt.jpg',
    variants: ['Mahogany', 'Broken White', 'Baby Pink', 'Butter', 'Soft Blue'],
    swatchColors: {
      Mahogany: '#643B46',
      'Broken White': '#F7F4EE',
      'Baby Pink': '#EBC2C6',
      Butter: '#F1E0A5',
      'Soft Blue': '#B7CBE0',
    },
    sizes: ['S-M', 'L-XL'],
    measurements: {
      'S-M': 'LD 102 cm · Panjang 58 cm',
      'L-XL': 'LD 110 cm · Panjang 60 cm',
    },
    sizeTable: {
      head: 'Size | Bust | Length',
      rows: ['S-M | 102 cm | 58 cm', 'L-XL | 110 cm | 60 cm'],
    },
    deets: 'Tersedia S-M & L-XL',
    description:
      'Blus dengan lima variasi warna dan pilihan ukuran S-M serta L-XL.',
  },
  {
    id: 'polka-jacket',
    name: 'Polka Jacket',
    category: 'Outerwear',
    price: 189000,
    featured: true,
    newArrival: true,
    images: [
      '/images/locapola-polka.jpg',
      '/images/locapola-polka-alt.jpg',
    ],
    img: '/images/locapola-polka.jpg',
    imgBack:
      '/images/locapola-polka-alt.jpg',
    variants: [],
    swatchColors: {},
    sizes: ['One Size'],
    measurements: { 'One Size': 'LD 100 cm · Panjang 50 cm' },
    sizeTable: {
      head: 'Ukuran | Bust | Length',
      rows: ['One Size | 100 cm | 50 cm'],
    },
    deets: 'One Size · LD 100 cm',
    description:
      'Jaket motif polka ukuran One Size dengan lingkar dada 100 cm dan panjang 50 cm.',
  },
  {
    id: 'petal-blouse',
    name: 'Petal Blouse',
    category: 'Tops',
    price: 175000,
    featured: true,
    newArrival: true,
    images: [
      '/images/locapola-petal-mahogany.jpg',
      '/images/locapola-petal-oat.jpg',
      '/images/locapola-petal-black.jpg',
    ],
    img: '/images/locapola-petal-mahogany.jpg',
    imgBack: '/images/locapola-petal-oat.jpg',
    variants: ['Mahogany', 'Black', 'Oat'],
    swatchColors: { Mahogany: '#643B46', Black: '#1A1918', Oat: '#E3D9C8' },
    sizes: ['One Size'],
    measurements: { 'One Size': 'LD 100 cm · Panjang 60 cm' },
    sizeTable: {
      head: 'Ukuran | Bust | Length',
      rows: ['One Size | 100 cm | 60 cm'],
    },
    deets: 'Tali samping dapat disesuaikan',
    description:
      'Blus ukuran One Size dengan tali samping yang dapat disesuaikan.',
  },
  {
    id: 'ivy-pleats-pants',
    name: 'Ivy Pleats Pants',
    category: 'Bottoms',
    price: 199000,
    featured: true,
    newArrival: true,
    images: [
      '/images/locapola-ivy-pants.jpg',
    ],
    img: '/images/locapola-ivy-pants.jpg',
    imgBack: '',
    variants: ['Ivory', 'Beige', 'Mahogany', 'Black'],
    swatchColors: {
      Ivory: '#F7F2E7',
      Beige: '#DFD2C0',
      Mahogany: '#643B46',
      Black: '#1A1918',
    },
    sizes: ['S/M', 'L/XL'],
    measurements: {
      'S/M': 'Pinggang 66–72 cm · Pinggul 94 cm · Panjang 100 cm',
      'L/XL': 'Pinggang 70–85 cm · Pinggul 100 cm · Panjang 100 cm',
    },
    sizeTable: {
      head: 'Size | Waist | Hips | Length',
      rows: [
        'S/M | 66–72 cm | 94 cm | 100 cm',
        'L/XL | 70–85 cm | 100 cm | 100 cm',
      ],
    },
    deets: 'Tersedia S/M & L/XL',
    description:
      'Celana lipit depan dengan pilihan ukuran S/M dan L/XL.',
  },
];

export const LOOKBOOK_ITEMS: LookbookItem[] = [
  {
    src: BRAND_ASSETS.heroBase,
    cap: 'Gaya 01 — Viola Top',
    productId: 'viola-top',
  },
  {
    src: BRAND_ASSETS.heroCollage[1].src,
    cap: 'Gaya 02 — Detail Polka Jacket',
    productId: 'polka-jacket',
  },
  {
    src: '/images/locapola-ivy-pants.jpg',
    cap: 'Gaya 03 — Ivy Pleats Pants',
    productId: 'ivy-pleats-pants',
  },
  {
    src: '/images/locapola-aster.jpg',
    cap: 'Gaya 04 — Aster Blouse warna Mahogany',
    productId: 'aster-blouse',
  },
  {
    src: '/images/locapola-petal-mahogany.jpg',
    cap: 'Gaya 05 — Petal Blouse warna Mahogany',
    productId: 'petal-blouse',
  },
];

export const INFO_CONTENT: Record<InfoModalKey, { title: string; paragraphs: string[] }> = {
  size: {
    title: 'Panduan Ukuran (Katalog 2027)',
    paragraphs: [
      'Aster Blouse: S-M (LD 102 cm · P 58 cm) · L-XL (LD 110 cm · P 60 cm)',
      'Viola Top: S/M (LD 100 cm · P 60 cm) · L/XL (LD 110 cm · P 60 cm)',
      'Petal Blouse: One Size (LD 100 cm · P 60 cm)',
      'Polka Jacket: One Size (LD 100 cm · P 50 cm)',
      'Ivy Pleats Pants: S/M (Pinggang 66–72 cm · P 100 cm) · L/XL (Pinggang 70–85 cm · P 100 cm)',
      'Toleransi pengukuran manual 1–2 cm. Detail lengkap tersedia pada jendela detail masing-masing produk.',
    ],
  },
  shipping: {
    title: 'Informasi Pengiriman',
    paragraphs: [
      'Pesanan dikirim dari Indonesia melalui jasa ekspedisi reguler atau instan. Estimasi waktu pengiriman dan biaya ongkos kirim dihitung berdasarkan alamat tujuan saat proses checkout.',
    ],
  },
  returns: {
    title: 'Penukaran & Pengembalian',
    paragraphs: [
      'Permintaan penukaran ukuran atau keluhan produk dapat diajukan melalui kanal layanan pelanggan resmi LOCAPOLA dengan menyertakan nomor pesanan dan dokumentasi unboxing. Ketentuan detail mengikuti kebijakan resmi toko.',
    ],
  },
  faq: {
    title: 'Pertanyaan yang Sering Diajukan',
    paragraphs: [
      'Bagaimana cara memesan? Pilih produk, warna, dan ukuran yang diinginkan, masukkan ke tas belanja, lalu lanjutkan ke halaman checkout.',
      'Bagaimana status pembayaran di website ini? Checkout menampilkan ringkasan pesanan dalam mode demo. Payment gateway belum terhubung.',
    ],
  },
  privacy: {
    title: 'Kebijakan Privasi',
    paragraphs: [
      'Data nama, nomor WhatsApp, email, dan alamat pengiriman yang kamu masukkan saat checkout hanya digunakan untuk memproses ringkasan pesanan di sesi ini dan tidak dibagikan ke pihak ketiga.',
    ],
  },
  terms: {
    title: 'Syarat & Ketentuan',
    paragraphs: [
      'Harga produk mengacu pada daftar harga resmi LOCAPOLA terbaru. Ketersediaan warna dan ukuran mengikuti stok katalog resmi saat pemesanan dikonfirmasi.',
    ],
  },
  support: {
    title: 'Layanan Pelanggan',
    paragraphs: [
      'Untuk bantuan pemesanan, pertanyaan ukuran, atau konfirmasi stok, silakan hubungi admin resmi LOCAPOLA melalui WhatsApp atau DM Instagram resmi.',
    ],
  },
};

export const FILTER_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'All', label: 'SEMUA (5)' },
  { id: 'Tops', label: 'TOPS' },
  { id: 'Outerwear', label: 'OUTERWEAR' },
  { id: 'Bottoms', label: 'BOTTOMS' },
];

export const NAV_ITEMS = [
  { id: 'home', idx: '01', label: 'Beranda' },
  { id: 'about', idx: '02', label: 'Tentang' },
  { id: 'collection', idx: '03', label: 'Koleksi' },
  { id: 'contact', idx: '04', label: 'Kontak' },
] as const;

export function formatRp(n: number): string {
  return 'Rp' + Number(n).toLocaleString('id-ID');
}

export function formatIdr(n: number): string {
  return 'IDR ' + Number(n).toLocaleString('id-ID');
}

export function calculateCartTotals(cart: CartItem[]) {
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount =
    totalQty >= 3
      ? PROMOTIONS.bundle.buy3Discount
      : totalQty === 2
        ? PROMOTIONS.bundle.buy2Discount
        : 0;
  const discountLabel =
    totalQty >= 3
      ? 'Diskon Bundle (Buy 3+)'
      : totalQty === 2
        ? 'Diskon Bundle (Buy 2)'
        : '';

  return {
    totalQty,
    subtotal,
    discount,
    discountLabel,
    total: Math.max(0, subtotal - discount),
  };
}
