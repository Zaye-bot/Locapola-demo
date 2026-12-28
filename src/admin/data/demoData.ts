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
    label: 'Owner (DEMO)',
    description: 'Akses penuh termasuk Admin Management & Settings',
  },
  {
    id: 'demo-admin',
    email: 'admin@demo.locapola',
    password: 'demo-admin',
    label: 'Admin (DEMO)',
    description: 'Katalog, stok, order, customer, konten, shipping, audit',
  },
  {
    id: 'demo-staff',
    email: 'staff@demo.locapola',
    password: 'demo-staff',
    label: 'Staff (DEMO)',
    description: 'Stok, order, dan pengembalian saja',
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
        stock: [12, 4, 18, 2, 9, 25, 3, 14][(index * 2 + cIdx + sIdx) % 8],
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
      name: 'Rani (DEMO)',
      email: 'admin@demo.locapola',
      role: 'Admin',
      status: 'Active',
      lastLoginAt: ISO(-2),
    },
    {
      id: 'demo-staff',
      name: 'Dika (DEMO)',
      email: 'staff@demo.locapola',
      role: 'Staff',
      status: 'Active',
      lastLoginAt: ISO(-3),
    },
  ];

  const products = buildProducts();
  const firstVariant = products[0].variants[0];
  const secondVariant = products[1].variants[0];
  const thirdVariant = products[2].variants[1] ?? products[2].variants[0];

  const movements: StockMovement[] = [
    {
      id: 'demo-mov-001',
      variantId: firstVariant.id,
      productName: products[0].name,
      variantLabel: `${firstVariant.color} / ${firstVariant.size}`,
      delta: 20,
      beforeStock: 0,
      afterStock: 20,
      reason: 'Initial stock',
      actorName: 'Rani (DEMO)',
      actorRole: 'Admin',
      createdAt: ISO(-12),
      referenceType: 'system',
    },
    {
      id: 'demo-mov-002',
      variantId: firstVariant.id,
      productName: products[0].name,
      variantLabel: `${firstVariant.color} / ${firstVariant.size}`,
      delta: -8,
      beforeStock: 20,
      afterStock: 12,
      reason: 'Order reserved',
      actorName: 'Sistem (DEMO)',
      actorRole: 'Admin',
      createdAt: ISO(-5),
      referenceType: 'order',
      referenceId: 'LC-2026-0104',
    },
    {
      id: 'demo-mov-003',
      variantId: secondVariant.id,
      productName: products[1].name,
      variantLabel: `${secondVariant.color} / ${secondVariant.size}`,
      delta: -2,
      beforeStock: 6,
      afterStock: 4,
      reason: 'Damaged',
      note: 'DEMO: catatan kerusakan saat sortir',
      actorName: 'Dika (DEMO)',
      actorRole: 'Staff',
      createdAt: ISO(-2),
      referenceType: 'manual',
    },
  ];

  const orders: OrderRecord[] = [
    {
      id: 'demo-order-001',
      orderNumber: 'LC-2026-0104',
      customerId: 'demo-cust-001',
      customerName: 'Nadia Putri (DEMO)',
      customerPhone: '0812-0000-0001',
      customerEmail: 'nadia@demo.example',
      address: 'Jl. Contoh No. 1, Jakarta (alamat DEMO)',
      items: [
        {
          variantId: firstVariant.id,
          productName: products[0].name,
          variantLabel: `${firstVariant.color} / ${firstVariant.size}`,
          qty: 2,
          price: firstVariant.price,
        },
      ],
      subtotal: firstVariant.price * 2,
      shippingFee: 15000,
      total: firstVariant.price * 2 + 15000,
      status: 'Paid',
      paymentStatus: 'Paid',
      shippingStatus: 'Not Shipped',
      createdAt: ISO(-5),
      updatedAt: ISO(-5),
    },
    {
      id: 'demo-order-002',
      orderNumber: 'LC-2026-0105',
      customerId: 'demo-cust-002',
      customerName: 'Arga Pratama (DEMO)',
      customerPhone: '0812-0000-0002',
      customerEmail: 'arga@demo.example',
      address: 'Jl. Contoh No. 2, Bandung (alamat DEMO)',
      items: [
        {
          variantId: secondVariant.id,
          productName: products[1].name,
          variantLabel: `${secondVariant.color} / ${secondVariant.size}`,
          qty: 1,
          price: secondVariant.price,
        },
        {
          variantId: thirdVariant.id,
          productName: products[2].name,
          variantLabel: `${thirdVariant.color} / ${thirdVariant.size}`,
          qty: 1,
          price: thirdVariant.price,
        },
      ],
      subtotal: secondVariant.price + thirdVariant.price,
      shippingFee: 20000,
      total: secondVariant.price + thirdVariant.price + 20000,
      status: 'Pending Payment',
      paymentStatus: 'Awaiting Payment',
      shippingStatus: 'Not Shipped',
      createdAt: ISO(-1),
      updatedAt: ISO(-1),
    },
    {
      id: 'demo-order-003',
      orderNumber: 'LC-2026-0103',
      customerId: 'demo-cust-001',
      customerName: 'Nadia Putri (DEMO)',
      customerPhone: '0812-0000-0001',
      customerEmail: 'nadia@demo.example',
      address: 'Jl. Contoh No. 1, Jakarta (alamat DEMO)',
      items: [
        {
          variantId: secondVariant.id,
          productName: products[1].name,
          variantLabel: `${secondVariant.color} / ${secondVariant.size}`,
          qty: 1,
          price: secondVariant.price,
        },
      ],
      subtotal: secondVariant.price,
      shippingFee: 15000,
      total: secondVariant.price + 15000,
      status: 'Return Requested',
      paymentStatus: 'Paid',
      shippingStatus: 'Delivered',
      createdAt: ISO(-9),
      updatedAt: ISO(-2),
    },
  ];

  const customers: CustomerRecord[] = [
    {
      id: 'demo-cust-001',
      name: 'Nadia Putri (DEMO)',
      email: 'nadia@demo.example',
      phone: '0812-0000-0001',
      address: 'Jl. Contoh No. 1, Jakarta (alamat DEMO)',
      totalOrders: 2,
      totalSpent: firstVariant.price * 2 + 15000 + secondVariant.price + 15000,
      lastOrderAt: ISO(-5),
    },
    {
      id: 'demo-cust-002',
      name: 'Arga Pratama (DEMO)',
      email: 'arga@demo.example',
      phone: '0812-0000-0002',
      address: 'Jl. Contoh No. 2, Bandung (alamat DEMO)',
      totalOrders: 1,
      totalSpent: secondVariant.price + thirdVariant.price + 20000,
      lastOrderAt: ISO(-1),
    },
  ];

  const returns: ReturnCase[] = [
    {
      id: 'demo-return-001',
      orderId: 'demo-order-003',
      orderNumber: 'LC-2026-0103',
      customerName: 'Nadia Putri (DEMO)',
      reason: 'Ukuran tidak cocok (DEMO)',
      items: orders[2].items,
      requestedAt: ISO(-2),
      inspectionStatus: 'Pending',
      restocked: false,
      refundStatus: 'None',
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

  const auditLog: AuditLogRecord[] = [
    {
      id: 'demo-audit-001',
      action: 'stock.adjust',
      entityType: 'variant',
      entityId: secondVariant.id,
      summary: 'Penyesuaian stok -2 (Damaged) pada Aster Blouse',
      actorName: 'Dika (DEMO)',
      actorRole: 'Staff',
      createdAt: ISO(-2),
      metadata: { before: 6, after: 4, delta: -2, mode: 'DEMO' },
    },
    {
      id: 'demo-audit-002',
      action: 'order.status_transition',
      entityType: 'order',
      entityId: 'demo-order-003',
      summary: 'Status order LC-2026-0103 -> Return Requested',
      actorName: 'Rani (DEMO)',
      actorRole: 'Admin',
      createdAt: ISO(-2),
      metadata: { mode: 'DEMO' },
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
