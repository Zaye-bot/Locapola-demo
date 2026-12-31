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
        stock: 6 + ((index + cIdx + sIdx) % 12),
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
  const productA = products[0];
  const productB = products[1] ?? productA;
  const variantA = productA.variants[0];
  const variantB = productB.variants[0];
  const variantALabel = `${variantA.color} / ${variantA.size}`;
  const variantBLabel = `${variantB.color} / ${variantB.size}`;

  const customers: CustomerRecord[] = [
    {
      id: 'demo-customer-1',
      name: 'Sinta Dewi',
      email: 'sinta@demo.locapola',
      phone: '0812-1111-2222',
      address: 'Jl. Melati No. 12, Bandung',
      totalOrders: 2,
      totalSpent: variantA.price + variantB.price * 2,
      lastOrderAt: ISO(-1),
    },
    {
      id: 'demo-customer-2',
      name: 'Budi Santoso',
      email: 'budi@demo.locapola',
      phone: '0813-3333-4444',
      address: 'Jl. Kenanga No. 8, Jakarta',
      totalOrders: 1,
      totalSpent: variantB.price,
      lastOrderAt: ISO(-3),
    },
  ];

  const orderItemsA = [{ variantId: variantA.id, productName: productA.name, variantLabel: variantALabel, qty: 1, price: variantA.price }];
  const orderItemsB = [{ variantId: variantB.id, productName: productB.name, variantLabel: variantBLabel, qty: 1, price: variantB.price }];
  const orders: OrderRecord[] = [
    {
      id: 'demo-order-1',
      orderNumber: 'LCP-DEMO-0001',
      customerId: 'demo-customer-1',
      customerName: 'Sinta Dewi',
      customerPhone: '0812-1111-2222',
      customerEmail: 'sinta@demo.locapola',
      address: 'Jl. Melati No. 12, Bandung',
      items: orderItemsA,
      subtotal: variantA.price,
      shippingFee: 15000,
      total: variantA.price + 15000,
      status: 'Return Requested',
      paymentStatus: 'Paid',
      shippingStatus: 'Delivered',
      trackingNumber: 'DEMO-RESI-0001',
      notes: 'Pesanan demo untuk pengajuan pengembalian.',
      createdAt: ISO(-4),
      updatedAt: ISO(-1),
    },
    {
      id: 'demo-order-2',
      orderNumber: 'LCP-DEMO-0002',
      customerId: 'demo-customer-2',
      customerName: 'Budi Santoso',
      customerPhone: '0813-3333-4444',
      customerEmail: 'budi@demo.locapola',
      address: 'Jl. Kenanga No. 8, Jakarta',
      items: orderItemsB,
      subtotal: variantB.price,
      shippingFee: 15000,
      total: variantB.price + 15000,
      status: 'Processing',
      paymentStatus: 'Paid',
      shippingStatus: 'Packed',
      createdAt: ISO(-3),
      updatedAt: ISO(-2),
    },
    {
      id: 'demo-order-3',
      orderNumber: 'LCP-DEMO-0003',
      customerId: 'demo-customer-1',
      customerName: 'Sinta Dewi',
      customerPhone: '0812-1111-2222',
      customerEmail: 'sinta@demo.locapola',
      address: 'Jl. Melati No. 12, Bandung',
      items: orderItemsA,
      subtotal: variantA.price,
      shippingFee: 15000,
      total: variantA.price + 15000,
      status: 'Pending Payment',
      paymentStatus: 'Awaiting Payment',
      shippingStatus: 'Not Shipped',
      createdAt: ISO(-1),
      updatedAt: ISO(-1),
    },
  ];

  const returns: ReturnCase[] = [
    {
      id: 'demo-return-1',
      orderId: 'demo-order-1',
      orderNumber: 'LCP-DEMO-0001',
      customerName: 'Sinta Dewi',
      reason: 'Ukuran tidak sesuai',
      items: orderItemsA,
      requestedAt: ISO(-1),
      inspectionStatus: 'Pending',
      restocked: false,
      refundStatus: 'None',
    },
  ];

  const movements: StockMovement[] = [
    {
      id: 'demo-movement-1',
      variantId: variantA.id,
      productName: productA.name,
      variantLabel: variantALabel,
      delta: 10,
      beforeStock: 0,
      afterStock: 10,
      reason: 'Initial stock',
      note: 'Stok awal demo',
      actorName: 'Locapola Owner',
      actorRole: 'Owner',
      createdAt: ISO(-5),
      referenceType: 'manual',
    },
    {
      id: 'demo-movement-2',
      variantId: variantB.id,
      productName: productB.name,
      variantLabel: variantBLabel,
      delta: 4,
      beforeStock: 2,
      afterStock: 6,
      reason: 'Restock',
      note: 'Restok demo',
      actorName: 'Rani',
      actorRole: 'Admin',
      createdAt: ISO(-2),
      referenceType: 'manual',
    },
  ];

  const auditLog: AuditLogRecord[] = [
    {
      id: 'demo-audit-1',
      action: 'settings.update',
      entityType: 'settings',
      entityId: 'global',
      summary: 'Pengaturan toko demo dimuat',
      actorName: 'Locapola Owner',
      actorRole: 'Owner',
      createdAt: ISO(-2),
      metadata: { mode: 'DEMO' },
    },
    {
      id: 'demo-audit-2',
      action: 'product.update',
      entityType: 'product',
      entityId: productA.id,
      summary: `Produk ${productA.name} diperbarui`,
      actorName: 'Rani',
      actorRole: 'Admin',
      createdAt: ISO(-3),
      metadata: { mode: 'DEMO' },
    },
  ];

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
    movements,
    orders,
    returns,
    customers,
    content,
    auditLog,
    settings,
    shippingMethods,
    sequence: 100,
  };
}