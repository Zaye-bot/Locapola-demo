export type CategoryFilter = 'All' | 'Tops' | 'Outerwear' | 'Sets' | 'Tunics' | 'Bottoms';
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
  logo: 'https://lh3.googleusercontent.com/aida/ALJJyrDndXEdqvt9ugFryxh4yGCg7EqOsKqybO0B1Ec3kXcihI4f4uiu_eEt8wNyGQPKPxNFNXKYU1__NSEIIdk8RX-b2D5T3GugEvSN2Qen9BSm1Zboldgm-fEL2L-_EH6FPdLh8LD0c-IFEBBEgNeCk3MZRNCB8WOYwjmm3CwrmvwkCbjukp7KRWKSQUEe1oLK2DkO22TsRCsP1eZ6K7xXNY6NGKHr5cesLbSrx-duCP9RCYL1DM7OCCMW51NWZy_o10uxjgb5',
  heroBase: 'https://lh3.googleusercontent.com/aida/ALJJyrCVD5q_TYacbOujA4rs3P7-Kgq2Zv8H707HTmRKHAQX9-ZGihwsmpyVES5GDMw_SPzsdzLqnIgcahGm1nDufz_82DJBpZHrMbtQiajZ4Y9wLV88H-kaxW3Zg5CoY0yL_51JH0sBLUoxHJLw88I_i_xLPBStWnlK80UZn4KSqxjLSeCw8qwao8i1Ur682bD3F8G3nyrWlBIiizuxgP_CrQV6CnH22y_4iq6_TAcB5Rct9c95S25EOOVQ3v9t6f0',
  heroCollage: [
    {
      src: 'https://lh3.googleusercontent.com/aida/ALJJyrC4CmmYDxLU4yTCGrJcLnhJrcUoi1TEYc0K40m8Qxy0buvdzC2tuwXeastdbAp5jeCzqZzIdpjkENRS9WiBqdaIvvwwieIWTiw4HmAoUngC4pMgsyzRV1tVNmgP_nybyX8JCmH7p9EoYwacFsjf0K6W46XeEdTjSxP_54dHd8pYmB4_ivNB-mlCR_DBut-RAdyPN2uYKiGITt6rvwGTlTQqwInv7MqMTQOdA0tDfqJGwED4byyYilBtGnAZnBHEaEVawrw',
      alt: 'Tampilan penuh busana LOCAPOLA',
    },
    {
      src: 'https://lh3.googleusercontent.com/aida/ALJJyrDYuw4dgv4whwow2QYELiuZDSwe0tOzcqvMaKAVG1UlUgqRdtTJXyy5xxb8PTip03h00rUUeXGgrTQ68lRR0HKwYUpgiddruqnS7slurpz_d_PqbYNYPJ_wk4Kk_eeY3IfeS1EZC6OIKUuy7IXxxosrjJaAyv6Q-QRB60VWnTk1RfjJH0yWdD6qYRKDrUtQX6VyltWHCt6UA5uAjUNoNsVYaLeCkGMubSByIetdoThir6XWXmOfz74SNyLkrPOffWgBkw',
      alt: 'Detail kancing pakaian LOCAPOLA',
    },
    {
      src: 'https://lh3.googleusercontent.com/aida/ALJJyrDAiJX986YkW56yU09Fshyc_fk5o7lQZboDurGtaBamTyz3672yVNRTRCy-pe_1q36o2UnpTdJzi3omX1w5yl5gwd5LoJV2z_9ur3WwesKjmWQoHVTgbyoUdsIYP-oliuDB1uwBw6maam97TdQQAEbKOwHkLNrY1sre4uyqePxRnEPe6vqZnpwqeHhu-2tE3N2_cPCBgDoCiAe_CMp4-AYyYBR7JPg_Z3gXKlIcVfoUy75bsoJWjCND6SeBo3UxjY3Z',
      alt: 'Gaya blus lipit LOCAPOLA',
    },
    {
      src: 'https://lh3.googleusercontent.com/aida/ALJJyrD82_sCUuo2ZxT0BNJASwWP3wErnoczkpFkZSQJfnJoQDJA_VmC2h-dtVcqstgERWsah0dAtQbGVSjLAuHg3EQ04u4LF9J1iHDRbRKa-Qnt_2GBZR7O8PXmRfwSNp7SAtShuC5xh2-94c44KQesasJBchKuOEp4nkbgfagbMm4BBPE3Ms-YPaxchCnfG9abk5LmKDF8XV7HzRDamryUa36PsUD8A432-yzn2SGDsQm9v-jBNTwjxiNU5yQFTic',
      alt: 'LOCAPOLA Viola Top',
    },
  ],
  campaign: 'https://lh3.googleusercontent.com/aida/ALJJyrCgxQNWF4IS2tvWh6qFmWPCSuaSgXvfPfYONPVilz1YFkIPHbLutxuokW0amYhQDNCAE152AMDtMN_7bmRUllwzufSHnYStaXyio2xLUbTQmSv4MV8OQkso0hUfVf9UJje88foQz-o9nkexEmF3D-Okaveq8H6LC47YIFyNtLFTJiAojIuImomn5w0dswvsopT7goGYsCWn7egYdDsc2jAVyCWI-4H4fejFq03ZvVILFxlBtV4pfWRnF7-umQ',
};

export const PROMOTIONS = {
  bundle: {
    buy2Discount: 10000,
    buy3Discount: 20000,
  },
  defectSale: [
    { sticker: 'Pink Sticker', price: 50000 },
    { sticker: 'Yellow Sticker', price: 80000 },
    { sticker: 'Green Sticker', price: 100000 },
  ],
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
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrAObbKiPK4ShV_nScNBavgg4DleueRTQjPcYuvQdrZfpl3j10n89WyAQ6We9gsjSdJMQ9jEMaNOuMQx3eljKGVR3yoCxGe1GlBAKRkWOWGFthryj4xxq2TIX7Rpy_MF2_zf9hapf4kw-rxb5BRiBXun7H6-TANpsI7v9et29x5iSVxVFDTKG3H5FmCoXJg0W_fmN8ZeT9RX8sPzhgPTtTXzEozD54aDOdHgltbT-t1lZ18aGD2sjS2RMjSYe-sW',
    alt: 'Model Locapola kategori Tops',
  },
  {
    id: 'Outerwear',
    num: '02',
    title: 'OUTERWEAR',
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrDLqvpdjv89wsfQECGl0e_ybB5ILg-SglZ25Ygo0rAopC5NXO4INP69I8PACdb-yrAYByngFwwAlHOzxqfTitW8Z8NEaVHKj883aXR6_S1Kt9dOWazSIr-vVNDjsDfT27RpXcAP2myXhcIAetXf4dlKOrihlxq37zSV26SH-rqRHgzsJahx7-qMM2-po97ms86Iyn_Pfb9ehkcsYZp16jUiQJhLAAny6io3ARpIa4QZ6iZqqqazgF8BrdLXkLQsNZ8',
    alt: 'Model Locapola kategori Outerwear',
  },
  {
    id: 'Sets',
    num: '03',
    title: 'SETS',
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrB0q1iAtn7w78gBfVjriUCZ6Jtuk51zWBFCJid85AOtNlXvpc6sd4EGzC9DJdyBDafxr-E_r89zBGakxX6dvNcMjOaEhaOpeb2DxQkU6_s9rTl2L5tbRdGozYnhWkoo_IXzt4lyjY25Z2ZaZCDj8d4A-uiGI0c-tDwVAvL5JTVZVYLbbO17RLZ_9h_8QimMovjZWkJo0-puzluAnVYTko8exbsMQ9aeOzXf6fVaSBVidaQduhRn9Ip1TOn4pA',
    alt: 'Model Locapola kategori Sets',
  },
  {
    id: 'Tunics',
    num: '04',
    title: 'TUNICS',
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrAObbKiPK4ShV_nScNBavgg4DleueRTQjPcYuvQdrZfpl3j10n89WyAQ6We9gsjSdJMQ9jEMaNOuMQx3eljKGVR3yoCxGe1GlBAKRkWOWGFthryj4xxq2TIX7Rpy_MF2_zf9hapf4kw-rxb5BRiBXun7H6-TANpsI7v9et29x5iSVxVFDTKG3H5FmCoXJg0W_fmN8ZeT9RX8sPzhgPTtTXzEozD54aDOdHgltbT-t1lZ18aGD2sjS2RMjSYe-sW',
    alt: 'Model Locapola kategori Tunics',
  },
  {
    id: 'Bottoms',
    num: '05',
    title: 'BOTTOMS',
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrCV7K92wih62eOAJDmlDKUXTrcXD6jt5_3bpSjZoPpnz7qPERzdWzw4R3_0xTnaOtCDLerqsHVFoJ1wM9nXI8s_AizO-zpKh1JZELDLH6u2X5PTgNRPHT1HvQUMQnwsT68V3N0tKg65gBokmrVXUXLRPKYsfqwCkSAZ0nchi12kmj2SW6QrOrAFjrwIcPv6bGsGYZwtW3w_p5-aywaNpg82lAP9_wQxq6uKXRi8XbuXAoKYze2Osplgsq6hpeAs',
    alt: 'Model Locapola kategori Bottoms',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'mariposa-oneset',
    name: 'Mariposa Oneset',
    category: 'Sets',
    price: 395000,
    featured: true,
    newArrival: true,
    images: [],
    img: '',
    imgBack: '',
    variants: ['Olive', 'Nude', 'Black'],
    swatchColors: { Olive: '#6E7353', Nude: '#DFCBB8', Black: '#1A1918' },
    sizes: ['One Size'],
    measurements: {
      'One Size':
        'Atasan: LD s/d 115 cm, P 55–85 cm, Lengan 51 cm, Lingkar Ketiak 50 cm · Celana: Pinggang 60–85 cm, P 95 cm, Pinggul 100 cm',
    },
    sizeTable: {
      head: 'Bagian | Spesifikasi',
      rows: [
        'Atasan | LD s/d 115 cm · P 55–85 cm · Lengan 51 cm · Ketiak 50 cm',
        'Celana | Pinggang 60–85 cm · Pinggul 100 cm · P 95 cm',
      ],
    },
    deets: 'Set atasan & celana',
    description:
      'Setelan atasan dan celana dari katalog 2027 dalam pilihan warna Olive, Nude, dan Black.',
  },
  {
    id: 'leody-oneset',
    name: 'Leody Oneset',
    category: 'Sets',
    price: 399000,
    featured: true,
    newArrival: true,
    images: [],
    img: '',
    imgBack: '',
    variants: [],
    swatchColors: {},
    sizes: ['Bust 100 cm', 'Bust 110 cm'],
    measurements: {
      'Bust 100 cm':
        'Atasan: LD 100 cm, P 55–85 cm, Lengan 51 cm, Ketiak 50 cm · Rok: Pinggang 60–85 cm, P 95 cm, Pinggul 100 cm',
      'Bust 110 cm':
        'Atasan: LD 110 cm, P 55–85 cm, Lengan 51 cm, Ketiak 50 cm · Rok: Pinggang 60–85 cm, P 95 cm, Pinggul 100 cm',
    },
    sizeTable: {
      head: 'Bagian | Spesifikasi',
      rows: [
        'Atasan | LD 100 / 110 cm · P 55–85 cm · Lengan 51 cm · Ketiak 50 cm',
        'Rok | Pinggang 60–85 cm · Pinggul 100 cm · P 95 cm',
      ],
    },
    deets: 'Set atasan & rok',
    description:
      'Setelan atasan dan rok dengan dua pilihan lingkar dada (100 cm dan 110 cm).',
  },
  {
    id: 'kenanga-tunik',
    name: 'Kenanga Tunik',
    category: 'Tunics',
    price: 285000,
    featured: true,
    newArrival: true,
    images: [],
    img: '',
    imgBack: '',
    variants: ['Sage Green', 'Soft Pink', 'Rose Pink', 'Ivory'],
    swatchColors: {
      'Sage Green': '#9CAF9C',
      'Soft Pink': '#EBC2C6',
      'Rose Pink': '#C77E89',
      Ivory: '#F7F2E7',
    },
    sizes: ['Bust 100 cm', 'Bust 110 cm'],
    measurements: {
      'Bust 100 cm': 'LD 100 cm · P 55–85 cm · Lengan 51 cm · Lingkar Ketiak 50 cm',
      'Bust 110 cm': 'LD 110 cm · P 55–85 cm · Lengan 51 cm · Lingkar Ketiak 50 cm',
    },
    sizeTable: {
      head: 'Pilihan | LD | Panjang | Lengan | Ketiak',
      rows: [
        'Bust 100 cm | 100 cm | 55–85 cm | 51 cm | 50 cm',
        'Bust 110 cm | 110 cm | 55–85 cm | 51 cm | 50 cm',
      ],
    },
    deets: 'Tunik lengan panjang',
    description:
      'Tunik katalog 2027 dengan dua pilihan lingkar dada dan empat warna pilihan.',
  },
  {
    id: 'viola-top',
    name: 'Viola Top',
    category: 'Tops',
    price: 179000,
    featured: true,
    newArrival: true,
    images: [
      'https://lh3.googleusercontent.com/aida/ALJJyrD82_sCUuo2ZxT0BNJASwWP3wErnoczkpFkZSQJfnJoQDJA_VmC2h-dtVcqstgERWsah0dAtQbGVSjLAuHg3EQ04u4LF9J1iHDRbRKa-Qnt_2GBZR7O8PXmRfwSNp7SAtShuC5xh2-94c44KQesasJBchKuOEp4nkbgfagbMm4BBPE3Ms-YPaxchCnfG9abk5LmKDF8XV7HzRDamryUa36PsUD8A432-yzn2SGDsQm9v-jBNTwjxiNU5yQFTic',
      'https://lh3.googleusercontent.com/aida/ALJJyrCVD5q_TYacbOujA4rs3P7-Kgq2Zv8H707HTmRKHAQX9-ZGihwsmpyVES5GDMw_SPzsdzLqnIgcahGm1nDufz_82DJBpZHrMbtQiajZ4Y9wLV88H-kaxW3Zg5CoY0yL_51JH0sBLUoxHJLw88I_i_xLPBStWnlK80UZn4KSqxjLSeCw8qwao8i1Ur682bD3F8G3nyrWlBIiizuxgP_CrQV6CnH22y_4iq6_TAcB5Rct9c95S25EOOVQ3v9t6f0',
    ],
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrD82_sCUuo2ZxT0BNJASwWP3wErnoczkpFkZSQJfnJoQDJA_VmC2h-dtVcqstgERWsah0dAtQbGVSjLAuHg3EQ04u4LF9J1iHDRbRKa-Qnt_2GBZR7O8PXmRfwSNp7SAtShuC5xh2-94c44KQesasJBchKuOEp4nkbgfagbMm4BBPE3Ms-YPaxchCnfG9abk5LmKDF8XV7HzRDamryUa36PsUD8A432-yzn2SGDsQm9v-jBNTwjxiNU5yQFTic',
    imgBack:
      'https://lh3.googleusercontent.com/aida/ALJJyrCVD5q_TYacbOujA4rs3P7-Kgq2Zv8H707HTmRKHAQX9-ZGihwsmpyVES5GDMw_SPzsdzLqnIgcahGm1nDufz_82DJBpZHrMbtQiajZ4Y9wLV88H-kaxW3Zg5CoY0yL_51JH0sBLUoxHJLw88I_i_xLPBStWnlK80UZn4KSqxjLSeCw8qwao8i1Ur682bD3F8G3nyrWlBIiizuxgP_CrQV6CnH22y_4iq6_TAcB5Rct9c95S25EOOVQ3v9t6f0',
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
      'https://lh3.googleusercontent.com/aida/ALJJyrACkW539aqbYafW9caMNkzRS3ONJsT8jG5FuyV-yJj8ABN_M4xd1zocDLVMlLs2uhzqSOJtdJmSulP6gBE1jBTyR8A5s-rTNQ6YllzP3qwrpdq_KY9UJfkSqqaxjpniFg-OEphUd9ekKsEhMes9RZMgFI5I2R0uMhJXpyWEy7Ud7I_yiYg4bwEVRnECwheXpCfTQPrmVkZjHb33icCPzhQtGIaemGMjwKP-mNwORzeBUqzYmIeZ95dl-0SmW2Ag',
      'https://lh3.googleusercontent.com/aida/ALJJyrDAiJX986YkW56yU09Fshyc_fk5o7lQZboDurGtaBamTyz3672yVNRTRCy-pe_1q36o2UnpTdJzi3omX1w5yl5gwd5LoJV2z_9ur3WwesKjmWQoHVTgbyoUdsIYP-oliuDB1uwBw6maam97TdQQAEbKOwHkLNrY1sre4uyqePxRnEPe6vqZnpwqeHhu-2tE3N2_cPCBgDoCiAe_CMp4-AYyYBR7JPg_Z3gXKlIcVfoUy75bsoJWjCND6SeBo3UxjY3Z',
    ],
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrACkW539aqbYafW9caMNkzRS3ONJsT8jG5FuyV-yJj8ABN_M4xd1zocDLVMlLs2uhzqSOJtdJmSulP6gBE1jBTyR8A5s-rTNQ6YllzP3qwrpdq_KY9UJfkSqqaxjpniFg-OEphUd9ekKsEhMes9RZMgFI5I2R0uMhJXpyWEy7Ud7I_yiYg4bwEVRnECwheXpCfTQPrmVkZjHb33icCPzhQtGIaemGMjwKP-mNwORzeBUqzYmIeZ95dl-0SmW2Ag',
    imgBack:
      'https://lh3.googleusercontent.com/aida/ALJJyrDAiJX986YkW56yU09Fshyc_fk5o7lQZboDurGtaBamTyz3672yVNRTRCy-pe_1q36o2UnpTdJzi3omX1w5yl5gwd5LoJV2z_9ur3WwesKjmWQoHVTgbyoUdsIYP-oliuDB1uwBw6maam97TdQQAEbKOwHkLNrY1sre4uyqePxRnEPe6vqZnpwqeHhu-2tE3N2_cPCBgDoCiAe_CMp4-AYyYBR7JPg_Z3gXKlIcVfoUy75bsoJWjCND6SeBo3UxjY3Z',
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
      'https://lh3.googleusercontent.com/aida/ALJJyrBSZKwnWZc-P5fHkefP6Pm4ExpCZDvvIKPINYWiTxz4QedmDEEslkGMD7qkUv8g5pnCgm_OXhqX4s_Q01P0wnMCt1_EbcjalOIU72cFpx3Fi4DMQRCq5VjhPeB2_5vuJ98GujhgemysHguFe_gkDJsHICVGxhdAq1VOhXBXRprDK2ZdLnavj-DyrqHBZqKmzutQPGX2pYH32IY_FN7KAu2ENiKHUa9wljjLYgjiOYkMW9xnaFf1bkxOcnzBo9jO',
      'https://lh3.googleusercontent.com/aida/ALJJyrDYuw4dgv4whwow2QYELiuZDSwe0tOzcqvMaKAVG1UlUgqRdtTJXyy5xxb8PTip03h00rUUeXGgrTQ68lRR0HKwYUpgiddruqnS7slurpz_d_PqbYNYPJ_wk4Kk_eeY3IfeS1EZC6OIKUuy7IXxxosrjJaAyv6Q-QRB60VWnTk1RfjJH0yWdD6qYRKDrUtQX6VyltWHCt6UA5uAjUNoNsVYaLeCkGMubSByIetdoThir6XWXmOfz74SNyLkrPOffWgBkw',
    ],
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrBSZKwnWZc-P5fHkefP6Pm4ExpCZDvvIKPINYWiTxz4QedmDEEslkGMD7qkUv8g5pnCgm_OXhqX4s_Q01P0wnMCt1_EbcjalOIU72cFpx3Fi4DMQRCq5VjhPeB2_5vuJ98GujhgemysHguFe_gkDJsHICVGxhdAq1VOhXBXRprDK2ZdLnavj-DyrqHBZqKmzutQPGX2pYH32IY_FN7KAu2ENiKHUa9wljjLYgjiOYkMW9xnaFf1bkxOcnzBo9jO',
    imgBack:
      'https://lh3.googleusercontent.com/aida/ALJJyrDYuw4dgv4whwow2QYELiuZDSwe0tOzcqvMaKAVG1UlUgqRdtTJXyy5xxb8PTip03h00rUUeXGgrTQ68lRR0HKwYUpgiddruqnS7slurpz_d_PqbYNYPJ_wk4Kk_eeY3IfeS1EZC6OIKUuy7IXxxosrjJaAyv6Q-QRB60VWnTk1RfjJH0yWdD6qYRKDrUtQX6VyltWHCt6UA5uAjUNoNsVYaLeCkGMubSByIetdoThir6XWXmOfz74SNyLkrPOffWgBkw',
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
      'https://lh3.googleusercontent.com/aida/ALJJyrDg__P8yQK-fR8LGRggQPy2J95Ubuv6_CqrEY9_psVVPSOz6ZaerTKTZBFj2oKF9Lyzq2wr_7Mv8P7nKa_nJq0I7NIhLncbJo7kV0ZcZrIcEQ-25wQ4zEELDNpdRw39bm7A55bDyGVKSRVT-Rdm0OK3PJf15TDMz0KBMnUnETMs_yjsLJBNEUC5bP_yP7bN2535c8qvFyts7jB6jPK_PWMJn9yO3illXfYwsDMbrslsbKIBVFQUEhvg-iwXF30_',
      'https://lh3.googleusercontent.com/aida/ALJJyrA_NaY77ALUyZjELYs_9mjRpym416Um4vKYOSyGItFcXAU2d-vfP4tdqKs2cNpdFeUTvagSlUOCLMcQW05ToF9cUV3jwZJFM2Ae85lXFHUigOCT5tbHqEo3tck0svE9fdTu0yhz-rfBSmBxABO-DJ427eULYsqm8OapvJgabGDTQCXw1ASd0ehGBX6KdTofdhrH2eKaGydTJ9rzec_ituiTpuyoIjFT_swG1Pl5iCkpBwtwg4k46sKzkNR_mVtVjmBr',
      'https://lh3.googleusercontent.com/aida/ALJJyrC4CmmYDxLU4yTCGrJcLnhJrcUoi1TEYc0K40m8Qxy0buvdzC2tuwXeastdbAp5jeCzqZzIdpjkENRS9WiBqdaIvvwwieIWTiw4HmAoUngC4pMgsyzRV1tVNmgP_nybyX8JCmH7p9EoYwacFsjf0K6W46XeEdTjSxP_54dHd8pYmB4_ivNB-mlCR_DBut-RAdyPN2uYKiGITt6rvwGTlTQqwInv7MqMTQOdA0tDfqJGwED4byyYilBtGnAZnBHEaEVawrw',
    ],
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrDg__P8yQK-fR8LGRggQPy2J95Ubuv6_CqrEY9_psVVPSOz6ZaerTKTZBFj2oKF9Lyzq2wr_7Mv8P7nKa_nJq0I7NIhLncbJo7kV0ZcZrIcEQ-25wQ4zEELDNpdRw39bm7A55bDyGVKSRVT-Rdm0OK3PJf15TDMz0KBMnUnETMs_yjsLJBNEUC5bP_yP7bN2535c8qvFyts7jB6jPK_PWMJn9yO3illXfYwsDMbrslsbKIBVFQUEhvg-iwXF30_',
    imgBack:
      'https://lh3.googleusercontent.com/aida/ALJJyrA_NaY77ALUyZjELYs_9mjRpym416Um4vKYOSyGItFcXAU2d-vfP4tdqKs2cNpdFeUTvagSlUOCLMcQW05ToF9cUV3jwZJFM2Ae85lXFHUigOCT5tbHqEo3tck0svE9fdTu0yhz-rfBSmBxABO-DJ427eULYsqm8OapvJgabGDTQCXw1ASd0ehGBX6KdTofdhrH2eKaGydTJ9rzec_ituiTpuyoIjFT_swG1Pl5iCkpBwtwg4k46sKzkNR_mVtVjmBr',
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
      'https://lh3.googleusercontent.com/aida/ALJJyrCWJyI5N0zRHCgqrE1Hs_aYIJ4R8U9jnqgOWZ1BSvo7fXUhLxXNNAdtgTo-66kLpQ1q1_i5XGbE29CIxs8AXcwMtMp9O6YqMyAIwbD6wNiZrFJiv0baG5yOKBedR_Vj0kwIFATAJlKgzLb-xgK6T3p-Crf78IFtr8y8WING9C_aBs6j6iMSOnx1ZjyuphFZfpsuxsDynstK77SiK40MA2bP8jbWksnNPLTMR4-ne0wUlhcwx77GmHUw1HzQOmf36A',
    ],
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrCWJyI5N0zRHCgqrE1Hs_aYIJ4R8U9jnqgOWZ1BSvo7fXUhLxXNNAdtgTo-66kLpQ1q1_i5XGbE29CIxs8AXcwMtMp9O6YqMyAIwbD6wNiZrFJiv0baG5yOKBedR_Vj0kwIFATAJlKgzLb-xgK6T3p-Crf78IFtr8y8WING9C_aBs6j6iMSOnx1ZjyuphFZfpsuxsDynstK77SiK40MA2bP8jbWksnNPLTMR4-ne0wUlhcwx77GmHUw1HzQOmf36A',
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
  {
    id: 'poppy-smock-top',
    name: 'Poppy Smock Top',
    category: 'Tops',
    price: 175000,
    featured: false,
    newArrival: true,
    images: [],
    img: '',
    imgBack: '',
    variants: [],
    swatchColors: {},
    sizes: ['One Size'],
    measurements: { 'One Size': 'LD melar hingga 120 cm · Panjang 58 cm' },
    sizeTable: {
      head: 'Ukuran | Bust | Length',
      rows: ['One Size | melar s/d 120 cm | 58 cm'],
    },
    deets: 'One Size · Smock elastis',
    description:
      'Atasan smock ukuran One Size dengan lingkar dada melar hingga 120 cm dan panjang 58 cm.',
  },
  {
    id: 'camelia-blouse',
    name: 'Camelia Blouse',
    category: 'Tops',
    price: 250000,
    featured: false,
    newArrival: true,
    images: [],
    img: '',
    imgBack: '',
    variants: ['Espresso', 'Porcelain', 'Dusty Pink'],
    swatchColors: {
      Espresso: '#49372F',
      Porcelain: '#F4F1EA',
      'Dusty Pink': '#D6A9AD',
    },
    sizes: ['One Size'],
    measurements: { 'One Size': 'LD 120 cm · Panjang 60 cm' },
    sizeTable: {
      head: 'Ukuran | Bust | Length',
      rows: ['One Size | 120 cm | 60 cm'],
    },
    deets: 'One Size · LD 120 cm',
    description:
      'Blus ukuran One Size dengan pilihan warna Espresso, Porcelain, dan Dusty Pink.',
  },
  {
    id: 'balloon-pants',
    name: 'Balloon Pants',
    category: 'Bottoms',
    price: 199000,
    featured: false,
    newArrival: true,
    images: [],
    img: '',
    imgBack: '',
    variants: ['Ivory', 'Mahogany', 'Black', 'Beige'],
    swatchColors: {
      Ivory: '#F7F2E7',
      Mahogany: '#643B46',
      Black: '#1A1918',
      Beige: '#DFD2C0',
    },
    sizes: ['All Size (Fits up to XL)'],
    measurements: {
      'All Size (Fits up to XL)': 'Pinggang 66–100 cm · Panjang 100 cm',
    },
    sizeTable: {
      head: 'Ukuran | Waist | Length',
      rows: ['All Size (fit to XL) | 66–100 cm | 100 cm'],
    },
    deets: 'All Size (fits up to XL)',
    description:
      'Celana All Size (muat hingga XL) dalam pilihan warna Ivory, Mahogany, Black, dan Beige.',
  },
  {
    id: 'dahlia-oneset',
    name: 'Dahlia Oneset',
    category: 'Sets',
    price: 295000,
    featured: false,
    newArrival: true,
    images: [],
    img: '',
    imgBack: '',
    variants: ['Cream', 'Dark Brown', 'Brown'],
    swatchColors: {
      Cream: '#EFE7D8',
      'Dark Brown': '#3E2A23',
      Brown: '#7A5643',
    },
    sizes: ['S/M', 'L/XL'],
    measurements: {
      'S/M': 'LD 100 cm · Panjang 60 cm',
      'L/XL': 'LD 110 cm · Panjang 63 cm',
    },
    sizeTable: {
      head: 'Size | Bust | Length',
      rows: ['S/M | 100 cm | 60 cm', 'L/XL | 110 cm | 63 cm'],
    },
    deets: 'Tersedia S/M & L/XL',
    description:
      'Setelan dalam pilihan warna Cream, Dark Brown, dan Brown dengan ukuran S/M dan L/XL.',
  },
];

export const LOOKBOOK_ITEMS: LookbookItem[] = [
  {
    src: BRAND_ASSETS.heroBase,
    cap: 'Gaya 01 — Viola Top',
    productId: 'viola-top',
  },
  {
    src: BRAND_ASSETS.heroCollage[0].src,
    cap: 'Gaya 02 — Petal Blouse warna Black',
    productId: 'petal-blouse',
  },
  {
    src: BRAND_ASSETS.heroCollage[1].src,
    cap: 'Gaya 03 — Detail Polka Jacket',
    productId: 'polka-jacket',
  },
  {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrCWJyI5N0zRHCgqrE1Hs_aYIJ4R8U9jnqgOWZ1BSvo7fXUhLxXNNAdtgTo-66kLpQ1q1_i5XGbE29CIxs8AXcwMtMp9O6YqMyAIwbD6wNiZrFJiv0baG5yOKBedR_Vj0kwIFATAJlKgzLb-xgK6T3p-Crf78IFtr8y8WING9C_aBs6j6iMSOnx1ZjyuphFZfpsuxsDynstK77SiK40MA2bP8jbWksnNPLTMR4-ne0wUlhcwx77GmHUw1HzQOmf36A',
    cap: 'Gaya 04 — Ivy Pleats Pants',
    productId: 'ivy-pleats-pants',
  },
  {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrACkW539aqbYafW9caMNkzRS3ONJsT8jG5FuyV-yJj8ABN_M4xd1zocDLVMlLs2uhzqSOJtdJmSulP6gBE1jBTyR8A5s-rTNQ6YllzP3qwrpdq_KY9UJfkSqqaxjpniFg-OEphUd9ekKsEhMes9RZMgFI5I2R0uMhJXpyWEy7Ud7I_yiYg4bwEVRnECwheXpCfTQPrmVkZjHb33icCPzhQtGIaemGMjwKP-mNwORzeBUqzYmIeZ95dl-0SmW2Ag',
    cap: 'Gaya 05 — Aster Blouse warna Mahogany',
    productId: 'aster-blouse',
  },
  {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrDg__P8yQK-fR8LGRggQPy2J95Ubuv6_CqrEY9_psVVPSOz6ZaerTKTZBFj2oKF9Lyzq2wr_7Mv8P7nKa_nJq0I7NIhLncbJo7kV0ZcZrIcEQ-25wQ4zEELDNpdRw39bm7A55bDyGVKSRVT-Rdm0OK3PJf15TDMz0KBMnUnETMs_yjsLJBNEUC5bP_yP7bN2535c8qvFyts7jB6jPK_PWMJn9yO3illXfYwsDMbrslsbKIBVFQUEhvg-iwXF30_',
    cap: 'Gaya 06 — Petal Blouse warna Mahogany',
    productId: 'petal-blouse',
  },
];

export const INFO_CONTENT: Record<InfoModalKey, { title: string; paragraphs: string[] }> = {
  size: {
    title: 'Panduan Ukuran (Katalog 2027)',
    paragraphs: [
      'Aster Blouse: S-M (LD 102 cm · P 58 cm) · L-XL (LD 110 cm · P 60 cm)',
      'Viola Top: S/M (LD 100 cm · P 60 cm) · L/XL (LD 110 cm · P 60 cm)',
      'Petal Blouse & Polka Jacket: One Size (LD 100 cm · P 60 cm / 50 cm)',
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
      'Bagaimana cara menggunakan promo bundle? Promo otomatis diterapkan di tas belanja: beli 2 produk potongan Rp10.000, beli 3 produk atau lebih potongan Rp20.000.',
      'Apakah Defect Sale berlaku otomatis di keranjang? Tidak. Item Defect Sale (Pink Sticker Rp50.000, Yellow Sticker Rp80.000, Green Sticker Rp100.000) berlaku khusus untuk produk bertanda stiker tersebut.',
      'Bagaimana status pembayaran di website ini? Checkout menampilkan ringkasan pesanan dan simulasi integrasi payment gateway (Midtrans / Xendit) dalam mode demo.',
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
  { id: 'All', label: 'SEMUA (12)' },
  { id: 'Tops', label: 'TOPS' },
  { id: 'Outerwear', label: 'OUTERWEAR' },
  { id: 'Sets', label: 'SETS' },
  { id: 'Tunics', label: 'TUNICS' },
  { id: 'Bottoms', label: 'BOTTOMS' },
];

export const NAV_ITEMS = [
  { id: 'home', idx: '01', label: 'Beranda' },
  { id: 'shop', idx: '02', label: 'Belanja' },
  { id: 'collection', idx: '03', label: 'Koleksi' },
  { id: 'promo', idx: '04', label: 'Promo' },
  { id: 'about', idx: '05', label: 'Tentang' },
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
  let discount = 0;
  let discountLabel = '';
  if (totalQty >= 3) {
    discount = PROMOTIONS.bundle.buy3Discount;
    discountLabel = 'Diskon Bundle (Buy 3+)';
  } else if (totalQty === 2) {
    discount = PROMOTIONS.bundle.buy2Discount;
    discountLabel = 'Diskon Bundle (Buy 2)';
  }
  const total = Math.max(0, subtotal - discount);
  return { totalQty, subtotal, discount, discountLabel, total };
}
