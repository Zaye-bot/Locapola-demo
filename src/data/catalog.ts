import type { ProductAvailability } from '../lib/inventory';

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
  variantImages?: Record<string, string>;
  variantBackImages?: Record<string, string>;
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
  /** Live inventory is unknown for the local fallback catalog. */
  availability?: ProductAvailability;
  /** Available stock quantity when inventory is verified. */
  stock?: number;
  /** Customer rating (0-5) for display. */
  rating?: number;
  reviewCount?: number;
  /** Preserve owner-provided image alt text when it is available. */
  imageAlts?: Record<string, string>;
  /** Do not emit a single Offer when variant prices need separate offers. */
  hasPriceOverrides?: boolean;
  /** Exact active color/size rows when supplied by the live catalog. */
  variantOptions?: ProductVariantOption[];
}

export interface LookbookItem {
  src: string;
  cap: string;
  productId: string;
}

export interface ProductVariantOption {
  id: string;
  color: string;
  size: string;
  price: number;
  availability: ProductAvailability;
  stock?: number;
}

function variantLabel(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Resolve the exact live color/size row. An omitted color is only safe for a
 * Default row or a product with one active color; otherwise it stays ambiguous.
 */
export function findProductVariant(
  product: Pick<Product, 'variantOptions'>,
  size: string,
  variant = '',
  variantId?: string,
): ProductVariantOption | undefined {
  const options = product.variantOptions ?? [];
  const colors = new Set(options.map((option) => variantLabel(option.color)));
  return options.find((option) => {
    const colorMatches = variant
      ? variantLabel(option.color) === variantLabel(variant)
      : variantId
        ? true
        : variantLabel(option.color) === 'default' || colors.size === 1;
    const idMatches = !variantId || option.id === variantId;
    return idMatches && colorMatches && variantLabel(option.size) === variantLabel(size);
  });
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  img: string;
  size: string;
  variant: string;
  /** Exact live catalog row; legacy saved cart items may not have one. */
  variantId?: string;
  qty: number;
  /** UI-only checkout selection; never treated as backend order data. */
  selected?: boolean;
}

export const BRAND_ASSETS = {
  logo: '/images/locapola-mark.png',
  wordmark: '/images/locapola-logo.svg',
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
      src: '/images/violatopdenim.png',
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
    provider: 'Komerce Payment',
    modeLabel: 'QRIS / Virtual Account via Supabase; fallback demo saat konfigurasi tidak tersedia',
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
    images: [
      '/images/variants/viola-plaid-brown.png',
      '/images/violatopdenim.png',
      '/images/violatopbluestripe.png',
      '/images/violatopivory.png',
    ],
    img: '/images/variants/viola-plaid-brown.png',
    imgBack: '',
    variantImages: {
      'Plaid Brown': '/images/variants/viola-plaid-brown.png',
      Denim: '/images/violatopdenim.png',
      'Blue Stripe': '/images/violatopbluestripe.png',
      Ivory: '/images/violatopivory.png',
    },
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
      'Viola Top adalah atasan harian dengan siluet kotak dan potongan rapi yang mudah dipadukan dengan celana lipit, rok, maupun outerwear. Tersedia dalam empat pilihan warna — Plaid Brown, Denim, Blue Stripe, dan Ivory. Ukuran S/M memiliki lingkar dada 100 cm dan panjang 60 cm, sedangkan L/XL memiliki lingkar dada 110 cm dan panjang 60 cm.',
  },
  {
    id: 'aster-blouse',
    name: 'Aster Blouse',
    category: 'Tops',
    price: 150000,
    featured: true,
    newArrival: false,
    images: [
      '/images/asterblousemahogany.png',
      '/images/asterblousebrokenwhite.png',
      '/images/asterblousebabypink.png',
      '/images/asterblousebutter.png',
      '/images/asterblousesoftblue.png',
    ],
    img: '/images/asterblousemahogany.png',
    imgBack: '',
    variantImages: {
      Mahogany: '/images/asterblousemahogany.png',
      'Broken White': '/images/asterblousebrokenwhite.png',
      'Baby Pink': '/images/asterblousebabypink.png',
      Butter: '/images/asterblousebutter.png',
      'Soft Blue': '/images/asterblousesoftblue.png',
    },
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
      'Aster Blouse adalah blus berpotongan lembut yang nyaman dipakai untuk kegiatan santai hingga kerja sehari-hari. Tersedia dalam lima pilihan warna: Mahogany, Broken White, Baby Pink, Butter, dan Soft Blue. Ukuran S-M memiliki lingkar dada 102 cm dan panjang 58 cm, sedangkan L-XL memiliki lingkar dada 110 cm dan panjang 60 cm. Mudah dipadukan dengan celana lipit, rok, atau outerwear.',
  },
  {
    id: 'polka-jacket',
    name: 'Polka Jacket',
    category: 'Outerwear',
    price: 189000,
    featured: true,
    newArrival: true,
    images: [
      '/images/polkadarkchoco.png',
      '/images/polkawhiteblack.png',
      '/images/polkaoat.png',
      '/images/polkahazelnut.png',
    ],
    img: '/images/polkadarkchoco.png',
    imgBack: '',
    variantImages: {
      'dark choco': '/images/polkadarkchoco.png',
      'white-black': '/images/polkawhiteblack.png',
      oat: '/images/polkaoat.png',
      hazelnut: '/images/polkahazelnut.png',
    },
    variants: ['dark choco', 'white-black', 'oat', 'hazelnut'],
    swatchColors: {
      'dark choco': '#3B2A1E',
      'white-black': '#F7F4EE',
      oat: '#E3D9C8',
      hazelnut: '#A0522D',
    },
    sizes: ['One Size'],
    measurements: { 'One Size': 'LD 100 cm · Panjang 50 cm' },
    sizeTable: {
      head: 'Ukuran | Bust | Length',
      rows: ['One Size | 100 cm | 50 cm'],
    },
    deets: 'One Size · LD 100 cm',
    description:
      'Polka Jacket adalah outerwear bermotif polka dengan empat pilihan warna: dark choco, white-black, oat, dan hazelnut. Ukuran One Size dengan lingkar dada 100 cm dan panjang 50 cm. Potongannya pas untuk layering di atas blouse, tunik, atau atasan harian tanpa membuat tampilan terasa berat.',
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
      '/images/petaloat.png',
      '/images/petalblack.png',
    ],
    img: '/images/locapola-petal-mahogany.jpg',
    imgBack: '',
    variantImages: {
      Mahogany: '/images/locapola-petal-mahogany.jpg',
      Oat: '/images/petaloat.png',
      Black: '/images/petalblack.png',
    },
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
      'Petal Blouse adalah blus ukuran One Size dengan tali samping yang dapat disesuaikan mengikuti bentuk tubuh. Tersedia dalam warna Mahogany, Black, dan Oat. Lingkar dada 100 cm dengan panjang 60 cm, nyaman dipakai untuk acara santai maupun sehari-hari.',
  },
  {
    id: 'ivy-pleats-pants',
    name: 'Ivy Pleats Pants',
    category: 'Bottoms',
    price: 199000,
    featured: true,
    newArrival: true,
    images: [
      '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Ivory.webp',
      '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Beige.webp',
      '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Brown.webp',
      '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Black.webp',
    ],
    img: '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Ivory.webp',
    imgBack: '',
    variantImages: {
      Ivory: '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Ivory.webp',
      Beige: '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Beige.webp',
      Mahogany: '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Brown.webp',
      Black: '/images/variants/Ivy%20Pleats%20Pants/Ivy%20Pleats%20Pants-Black.webp',
    },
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
      'Ivy Pleats Pants adalah celana dengan lipit depan yang menambah volume rapi pada siluet. Tersedia dalam empat pilihan warna: Ivory, Beige, Mahogany, dan Black. Ukuran S/M memiliki pinggang 66–72 cm, pinggul 94 cm, dan panjang 100 cm; ukuran L/XL memiliki pinggang 70–85 cm, pinggul 100 cm, dan panjang 100 cm.',
  },
  {
    id: 'mariposa-oneset',
    name: 'Mariposa Oneset',
    category: 'Tops',
    price: 395000,
    featured: true,
    newArrival: true,
    images: [
      '/images/variants/mariposa-olive.jpg',
      '/images/variants/mariposa-nude.jpg',
      '/images/variants/mariposa-black.jpg',
    ],
    img: '/images/variants/mariposa-olive.jpg',
    imgBack: '',
    variantImages: {
      olive: '/images/variants/mariposa-olive.jpg',
      nude: '/images/variants/mariposa-nude.jpg',
      black: '/images/variants/mariposa-black.jpg',
    },
    variants: ['olive', 'nude', 'black'],
    swatchColors: { olive: '#7A7A5A', nude: '#D4C4B0', black: '#1A1918' },
    sizes: ['S/M', 'L/XL'],
    measurements: {
      'S/M': 'Bust fit to 115 cm · Panjang 55–85 cm · Lengan 51 cm',
      'L/XL': 'Bust fit to 115 cm · Panjang 55–85 cm · Lengan 51 cm',
    },
    sizeTable: {
      head: 'Size | Bust | Length | Sleeve',
      rows: ['S/M | fit to 115 cm | 55–85 cm | 51 cm', 'L/XL | fit to 115 cm | 55–85 cm | 51 cm'],
    },
    deets: 'Top + Pants · Pinggang 60–85 cm · Panjang 95 cm',
    description:
      'Mariposa Oneset adalah set atasan dan celana dalam satu paket dengan tiga pilihan warna: olive, nude, dan black. Tersedia ukuran S/M dan L/XL. Atasan memiliki bust fit to 115 cm, panjang 55–85 cm, dan lengan 51 cm, sedangkan celana memiliki pinggang 60–85 cm dan panjang 95 cm.',
  },
  {
    id: 'leody-oneset',
    name: 'Leody Oneset',
    category: 'Tops',
    price: 399000,
    featured: true,
    newArrival: true,
    images: ['/images/leodyoneset.png'],
    img: '/images/leodyoneset.png',
    imgBack: '',
    variants: [],
    swatchColors: {},
    sizes: ['S/M', 'L/XL'],
    measurements: {
      'S/M': 'Bust 100 cm · Panjang 55–85 cm · Lengan 51 cm',
      'L/XL': 'Bust 110 cm · Panjang 55–85 cm · Lengan 51 cm',
    },
    sizeTable: {
      head: 'Size | Bust | Length | Sleeve',
      rows: ['S/M | 100 cm | 55–85 cm | 51 cm', 'L/XL | 110 cm | 55–85 cm | 51 cm'],
    },
    deets: 'Top + Skirt · Pinggang 60–85 cm · Panjang 95 cm',
    description:
      'Leody Oneset adalah set atasan dan rok dalam satu paket untuk tampilan serasi tanpa perlu repot memadukan. Tersedia ukuran S/M dengan bust 100 cm dan L/XL dengan bust 110 cm. Panjang atasan 55–85 cm dengan lengan 51 cm, serta rok dengan pinggang 60–85 cm dan panjang 95 cm.',
  },
  {
    id: 'kenanga-tunik',
    name: 'Kenanga Tunik',
    category: 'Tops',
    price: 285000,
    featured: true,
    newArrival: true,
    images: [
      '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Sage.webp',
      '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Soft%20Pink.webp',
      '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Rose%20Pink.webp',
      '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Ivory.webp',
    ],
    img: '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Sage.webp',
    imgBack: '',
    variantImages: {
      'Sage Green': '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Sage.webp',
      'Soft Pink': '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Soft%20Pink.webp',
      'Rose Pink': '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Rose%20Pink.webp',
      Ivory: '/images/variants/Kenanga%20Tunik/Kenanga%20Tunik-Ivory.webp',
    },
    variants: ['Sage Green', 'Soft Pink', 'Rose Pink', 'Ivory'],
    swatchColors: {
      'Sage Green': '#9CAF9C',
      'Soft Pink': '#EBC2C6',
      'Rose Pink': '#C77E89',
      Ivory: '#F7F2E7',
    },
    sizes: ['S/M', 'L/XL'],
    measurements: {
      'S/M': 'Bust 100 cm · Panjang 55–85 cm · Lengan 51 cm',
      'L/XL': 'Bust 110 cm · Panjang 55–85 cm · Lengan 51 cm',
    },
    sizeTable: {
      head: 'Size | Bust | Length | Sleeve',
      rows: ['S/M | 100 cm | 55–85 cm | 51 cm', 'L/XL | 110 cm | 55–85 cm | 51 cm'],
    },
    deets: 'Tersedia S/M & L/XL',
    description:
      'Kenanga Tunik adalah tunik berpotongan nyaman untuk aktivitas sehari-hari. Tersedia dalam empat warna: Sage Green, Soft Pink, Rose Pink, dan Ivory. Ukuran S/M memiliki bust 100 cm dan ukuran L/XL memiliki bust 110 cm, dengan panjang 55–85 cm dan lengan 51 cm.',
  },
  {
    id: 'poppy-smock-top',
    name: 'Poppy Smock Top',
    category: 'Tops',
    price: 175000,
    featured: true,
    newArrival: true,
    images: [
      '/images/variants/poppy-butter-cream.jpg',
      '/images/variants/poppy-polka-white.jpg',
      '/images/variants/poppy-gingham-pinkbrown.jpg',
      '/images/variants/poppy-oat.jpg',
      '/images/variants/poppy-mahogany.jpg',
      '/images/variants/poppy-soft-yellow-floral.jpg',
      '/images/variants/poppy-floral-blue.jpg',
      '/images/variants/poppy-polka-brown.jpg',
    ],
    img: '/images/variants/poppy-butter-cream.jpg',
    imgBack: '',
    variantImages: {
      'Butter cream': '/images/variants/poppy-butter-cream.jpg',
      'Polka white': '/images/variants/poppy-polka-white.jpg',
      'Gingham pinkbrown': '/images/variants/poppy-gingham-pinkbrown.jpg',
      Oat: '/images/variants/poppy-oat.jpg',
      Mahogany: '/images/variants/poppy-mahogany.jpg',
      'Soft yellow (floral)': '/images/variants/poppy-soft-yellow-floral.jpg',
      'Floral blue': '/images/variants/poppy-floral-blue.jpg',
      'Polka brown': '/images/variants/poppy-polka-brown.jpg',
    },
    variants: [
      'Butter cream',
      'Polka white',
      'Gingham pinkbrown',
      'Oat',
      'Mahogany',
      'Soft yellow (floral)',
      'Floral blue',
      'Polka brown',
    ],
    swatchColors: {
      'Butter cream': '#FEEBA8',
      'Polka white': '#FDFDFD',
      'Gingham pinkbrown': '#AF8B80',
      Oat: '#E3DAC5',
      Mahogany: '#603A46',
      'Soft yellow (floral)': '#C5AA86',
      'Floral blue': '#90A6C7',
      'Polka brown': '#3F2B23',
    },
    sizes: ['One Size'],
    measurements: { 'One Size': 'Bust stretch up to 120 cm · Panjang 58 cm' },
    sizeTable: {
      head: 'Ukuran | Bust | Length',
      rows: ['One Size | stretch up to 120 cm | 58 cm'],
    },
    deets: 'One Size · Bust stretch up to 120 cm',
    description:
      'Poppy Smock Top hadir dalam delapan pilihan warna dan motif: Butter cream, Polka white, Gingham pinkbrown, Oat, Mahogany, Soft yellow (floral), Floral blue, dan Polka brown. Ukuran One Size dengan bust stretch hingga 120 cm dan panjang 58 cm, sehingga fleksibel untuk berbagai bentuk tubuh.',
  },
  {
    id: 'camelia-blouse',
    name: 'Camelia Blouse',
    category: 'Tops',
    price: 250000,
    featured: true,
    newArrival: true,
    images: [
      '/images/variants/Camelia%20Blouse/Camelia%20Blouse-Porcelain.webp',
      '/images/variants/Camelia%20Blouse/Camelia%20Blouse-Dusty%20Pink.webp',
      '/images/variants/Camelia%20Blouse/Camelia%20Blouse-Espresso.webp',
    ],
    img: '/images/variants/Camelia%20Blouse/Camelia%20Blouse-Porcelain.webp',
    imgBack: '',
    variantImages: {
      Porcelain: '/images/variants/Camelia%20Blouse/Camelia%20Blouse-Porcelain.webp',
      'Dusty Pink': '/images/variants/Camelia%20Blouse/Camelia%20Blouse-Dusty%20Pink.webp',
      Espresso: '/images/variants/Camelia%20Blouse/Camelia%20Blouse-Espresso.webp',
    },
    variants: ['Porcelain', 'Dusty Pink', 'Espresso'],
    swatchColors: { Porcelain: '#F7F4EE', 'Dusty Pink': '#EBC2C6', Espresso: '#3B2A1E' },
    sizes: ['One Size'],
    measurements: { 'One Size': 'Bust 120 cm · Panjang 60 cm' },
    sizeTable: {
      head: 'Ukuran | Bust | Length',
      rows: ['One Size | 120 cm | 60 cm'],
    },
    deets: 'One Size · Bust 120 cm',
    description:
      'Camelia Blouse adalah blus berukuran One Size dengan lingkar dada 120 cm dan panjang 60 cm. Tersedia dalam warna Porcelain, Dusty Pink, dan Espresso. Siluetnya lapang dan mudah dipadukan untuk tampilan santai maupun acara setengah formal.',
  },
  {
    id: 'balloon-pants',
    name: 'Balloon Pants',
    category: 'Bottoms',
    price: 199000,
    featured: true,
    newArrival: true,
    images: [
      '/images/variants/balloon-ivory.jpg',
      '/images/variants/balloon-mahogany.jpg',
      '/images/variants/balloon-black.jpg',
      '/images/variants/balloon-beige.jpg',
    ],
    img: '/images/variants/balloon-ivory.jpg',
    imgBack: '',
    variantImages: {
      ivory: '/images/variants/balloon-ivory.jpg',
      mahogany: '/images/variants/balloon-mahogany.jpg',
      black: '/images/variants/balloon-black.jpg',
      beige: '/images/variants/balloon-beige.jpg',
    },
    variants: ['ivory', 'mahogany', 'black', 'beige'],
    swatchColors: { ivory: '#F7F2E7', mahogany: '#643B46', black: '#1A1918', beige: '#DFD2C0' },
    sizes: ['All Size'],
    measurements: { 'All Size': 'Pinggang 66–100 cm · Panjang 100 cm' },
    sizeTable: {
      head: 'Size | Waist | Length',
      rows: ['All Size | 66–100 cm | 100 cm'],
    },
    deets: 'All Size (fit to XL) · Pinggang 66–100 cm',
    description:
      'Balloon Pants adalah celana berpotongan balloon yang nyaman dengan pinggang 66–100 cm (fit to XL) dan panjang 100 cm. Tersedia dalam empat pilihan warna: ivory, mahogany, black, dan beige. Cocok dipadukan dengan blouse, tunik, maupun atasan harian.',
  },
  {
    id: 'dahlia-oneset',
    name: 'Dahlia Oneset',
    category: 'Tops',
    price: 295000,
    featured: true,
    newArrival: true,
    images: [
      '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Oat.webp',
      '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Cream.webp',
      '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Blouse%20Cream.webp',
      '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Dark%20Brown.webp',
      '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Blouse%20Dark%20Brown.webp',
      '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Brown.webp',
      '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Blouse%20Brown.webp',
      '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Black.webp',
    ],
    img: '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Oat.webp',
    imgBack: '',
    variantImages: {
      oat: '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Oat.webp',
      cream: '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Cream.webp',
      'dark brown': '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Dark%20Brown.webp',
      brown: '/images/variants/Dahlia%20Oneset/Dahlia%20Oneset-Oneset%20Brown.webp',
    },
    variants: ['oat', 'cream', 'dark brown', 'brown'],
    swatchColors: { oat: '#E3D9C8', cream: '#F7F4EE', 'dark brown': '#3B2A1E', brown: '#7A6356' },
    sizes: ['S/M', 'L/XL'],
    measurements: {
      'S/M': 'Bust 100 cm · Panjang 60 cm',
      'L/XL': 'Bust 110 cm · Panjang 63 cm',
    },
    sizeTable: {
      head: 'Size | Bust | Length',
      rows: ['S/M | 100 cm | 60 cm', 'L/XL | 110 cm | 63 cm'],
    },
    deets: 'Top + Pants · Pinggang 66–72/70–85 cm · Panjang 100 cm',
    description:
      'Dahlia Oneset adalah set atasan dan celana dengan empat pilihan warna: oat, cream, dark brown, dan brown. Ukuran S/M memiliki bust 100 cm, panjang atasan 60 cm, dan pinggang celana 66–72 cm. Ukuran L/XL memiliki bust 110 cm, panjang atasan 63 cm, dan pinggang celana 70–85 cm. Panjang celana 100 cm untuk kedua ukuran.',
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
    title: 'Panduan Ukuran',
    paragraphs: ['Toleransi pengukuran manual 1–2 cm. Detail ukuran tersedia pada jendela detail produk.'],
  },
  shipping: {
    title: 'Informasi Pengiriman',
    paragraphs: [
      'Pesanan dikirim melalui JNE, POS Indonesia, atau TIKI. Estimasi waktu dan biaya ongkos kirim dihitung dari kota asal, kota tujuan, berat paket, serta layanan kurir yang dipilih saat checkout.',
    ],
  },
  returns: {
    title: 'Penukaran & Pengembalian',
    paragraphs: [
      'Penukaran ukuran atau keluhan produk bisa diajukan lewat kanal layanan pelanggan resmi LOCAPOLA, dengan menyertakan nomor pesanan dan video unboxing. Ketentuan detail mengikuti kebijakan resmi toko.',
    ],
  },
  faq: {
    title: 'Pertanyaan yang Sering Diajukan',
    paragraphs: [
      'Bagaimana cara memesan? Pilih produk, warna, dan ukuran yang diinginkan, masukkan ke tas belanja, lalu lanjutkan ke halaman checkout.',
      'Status pembayaran di website ini? Dengan konfigurasi Supabase, checkout memakai RajaOngkir untuk ongkir dan Komerce Payment untuk QRIS atau virtual account. Tanpa konfigurasi, ringkasan pesanan demo tetap ditampilkan.',
    ],
  },
  privacy: {
    title: 'Kebijakan Privasi',
    paragraphs: [
      'Data nama, nomor WhatsApp, email, dan alamat pengiriman digunakan untuk memproses pesanan, ongkir, dan pembayaran melalui Supabase serta provider yang dipilih. API key provider tetap disimpan di sisi server.',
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
      `Untuk bantuan pemesanan, pertanyaan ukuran, atau konfirmasi stok, hubungi admin resmi LOCAPOLA lewat WhatsApp di ${WHATSAPP_CONTACT.number} atau DM Instagram @locapola.id.`,
    ],
  },
};

export const FILTER_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'All', label: 'SEMUA (12)' },
  { id: 'Tops', label: 'TOPS' },
  { id: 'Outerwear', label: 'OUTERWEAR' },
  { id: 'Bottoms', label: 'BOTTOMS' },
];

export const NAV_ITEMS = [
  { id: 'home', idx: '01', label: 'Beranda' },
  { id: 'shop', idx: '02', label: 'Katalog' },
  { id: 'about', idx: '03', label: 'Tentang' },
  { id: 'koleksi', idx: '04', label: 'Koleksi' },
  { id: 'faq', idx: '05', label: 'FAQ' },
  { id: 'contact', idx: '06', label: 'Kontak' },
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
  const bundleDiscount =
    totalQty >= 3
      ? PROMOTIONS.bundle.buy3Discount
      : totalQty === 2
        ? PROMOTIONS.bundle.buy2Discount
        : 0;
  const discount = Math.min(bundleDiscount, subtotal);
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
