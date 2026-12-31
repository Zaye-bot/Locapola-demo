import { PRODUCTS } from '../../data/catalog';
import type {
  AdminSettings,
  AdminUser,
  AuditLogRecord,
  ContentBlock,
  CustomerRecord,
  DemoIdentity,
  OrderRecord,
  ProductRecord,
  ProductVariant,
  ReturnCase,
  ShippingMethod,
  StockMovement,
} from '../types/admin';

export interface DemoDataStore {
  admins: AdminUser[];
  products: ProductRecord[];
  movements: StockMovement[];
  orders: OrderRecord[];
  returns: ReturnCase[];
  customers: CustomerRecord[];
  content: ContentBlock[];
  auditLog: AuditLogRecord[];
  settings: AdminSettings;
  shippingMethods: ShippingMethod[];
  sequence: number;
}

export const DEMO_IDENTITIES: DemoIdentity[] = [
  {
    id: 'demo-owner',
    email: 'owner@demo.locapola',
    password: 'demo-owner',
    label: 'Owner',
    description: 'Akses penuh untuk mengelola toko',
  },
  {
    id: 'demo-admin',
    email: 'admin@demo.locapola',
    password: 'demo-admin',
    label: 'Admin',
    description: 'Produk, pesanan, stok, dan pengaturan toko',
  },
];

const ISO = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * 86_400_000).toISOString();

function buildProducts(): ProductRecord[] {
  return PRODUCTS.map((product, index) => {
    const colors = product.variants.length > 0 ? product.variants.slice(0, 2) : ['Default'];
    const variantList: ProductVariant[] = colors.flatMap((color, cIdx) =>
      product.sizes.map((size, sIdx) => ({
        id: `demo-var-${product.id}-${cIdx}-${sIdx}`,
        productId: product.id,
        color,
        size,
        price: product.price,
        stock: 0,
        isActive: true,
      }))
    );
    return {
      id: product.id,
      name: product.name,
      category: product.category,
      description: product.description,
      image: product.img,
      status: index === PRODUCTS.length - 1 ? 'Draft' : 'Published',
      variants: variantList,
      createdAt: ISO(-30 + index),
    };
  });
}

export function createDemoDataStore(): DemoDataStore {
  const admins: AdminUser[] = [
    {
      id: 'demo-owner',
      name: 'Locapola Owner',
      email: 'owner@demo.locapola',
      role: 'Owner',
      status: 'Active',
      lastLoginAt: ISO(-1),
    },
    {
      id: 'demo-admin',
      name: 'Rani',
      email: 'admin@demo.locapola',
      role: 'Admin',
      status: 'Active',
      lastLoginAt: ISO(-2),
    },
  ];

  const products = buildProducts();

  const content: ContentBlock[] = [
    {
      id: 'content-hero',
      section: 'Hero',
      title: 'Locapola',
      body: 'Koleksi pakaian kasual dengan siluet bersih dan palet hangat. (Teks DEMO)',
      updatedAt: ISO(-20),
      updatedBy: 'Locapola Owner',
    },
    {
      id: 'content-shipping',
      section: 'Informasi Pengiriman',
      title: 'Pengiriman',
      body: 'Estimasi & tarif pengiriman belum terhubung ke provider nyata. (Teks DEMO)',
      updatedAt: ISO(-20),
      updatedBy: 'Locapola Owner',
    },
    {
      id: 'content-returns',
      section: 'Informasi Pengembalian',
      title: 'Pengembalian',
      body: 'Kebijakan pengembalian menunggu konfirmasi pemilik. (Teks DEMO)',
      updatedAt: ISO(-20),
      updatedBy: 'Locapola Owner',
    },
  ];

  const settings: AdminSettings = {
    storeName: 'Locapola',
    supportEmail: 'support@demo.locapola',
    supportPhone: '-',
    currency: 'IDR',
    lowStockThreshold: 5,
    promotionModuleEnabled: false,
    paymentGatewayIntegrated: false,
    shippingProviderIntegrated: false,
    updatedAt: ISO(-30),
    updatedBy: 'Locapola Owner',
  };

  const shippingMethods: ShippingMethod[] = [
    {
      id: 'shipping-unset-1',
      name: 'Reguler (belum terintegrasi)',
      estimatedDays: '-',
      note: 'Placeholder DEMO. Tarif & resi memerlukan integrasi provider yang disetujui.',
      integrated: false,
    },
    {
      id: 'shipping-unset-2',
      name: 'Ekspres (belum terintegrasi)',
      estimatedDays: '-',
      note: 'Placeholder DEMO. Tidak ada pemanggilan API carrier.',
      integrated: false,
    },
  ];

  return {
    admins,
    products,
    movements: [],
    orders: [],
    returns: [],
    customers: [],
    content,
    auditLog: [],
    settings,
    shippingMethods,
    sequence: 100,
  };
}