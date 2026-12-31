export type AdminRole = 'Owner' | 'Admin' | 'Staff';

export type OrderStatus =
  | 'Pending Payment'
  | 'Paid'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Completed'
  | 'Cancellation Requested'
  | 'Cancelled'
  | 'Return Requested'
  | 'Returned'
  | 'Refunded';

export type PaymentStatus =
  | 'Awaiting Payment'
  | 'Paid'
  | 'Failed'
  | 'Expired'
  | 'Refund Pending'
  | 'Refunded';

export type StockMovementReason =
  | 'Initial stock'
  | 'Manual adjustment'
  | 'Order reserved'
  | 'Order cancelled'
  | 'Return received'
  | 'Damaged'
  | 'Restock'
  | 'Correction';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'Active' | 'Inactive';
  lastLoginAt?: string;
}

export interface AdminSession {
  user: AdminUser;
  mode: 'DEMO' | 'SERVER';
  signedInAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  color: string;
  size: string;
  sku?: string;
  price: number;
  stock: number;
  isActive: boolean;
}

export interface ProductRecord {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
  status: 'Published' | 'Draft' | 'Archived';
  variants: ProductVariant[];
  createdAt: string;
}

export interface StockMovement {
  id: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  delta: number;
  beforeStock: number;
  afterStock: number;
  reason: StockMovementReason;
  note?: string;
  actorName: string;
  actorRole: AdminRole;
  createdAt: string;
  referenceType?: 'manual' | 'order' | 'return' | 'system';
  referenceId?: string;
}

export interface OrderItem {
  variantId: string;
  productName: string;
  variantLabel: string;
  qty: number;
  price: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  address: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingStatus: 'Not Shipped' | 'Packed' | 'Shipped' | 'Delivered';
  trackingNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: string;
}

export interface AuditLogRecord {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  actorName: string;
  actorRole: AdminRole;
  createdAt: string;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface PermissionSet {
  canViewDashboard: boolean;
  canManageProducts: boolean;
  canManageStock: boolean;
  canManageOrders: boolean;
  canManageCustomers: boolean;
  canManageContent: boolean;
  canManageShipping: boolean;
  canManagePromotions: boolean;
  canManageAdmins: boolean;
  canViewAuditLog: boolean;
  canManageSettings: boolean;
}

export interface ReturnCase {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  reason: string;
  items: OrderItem[];
  requestedAt: string;
  inspectionStatus: 'Pending' | 'Approved' | 'Rejected';
  inspectionNote?: string;
  inspectedBy?: string;
  inspectedAt?: string;
  restocked: boolean;
  restockedAt?: string;
  refundStatus: 'None' | 'Pending' | 'Refunded';
  refundReference?: string;
  refundedAt?: string;
}

export interface ContentBlock {
  id: string;
  section: string;
  title: string;
  body: string;
  updatedAt: string;
  updatedBy: string;
  isPublished?: boolean;
}

export interface ShippingMethod {
  id: string;
  name: string;
  estimatedDays: string;
  note: string;
  integrated: boolean;
}

export interface AdminSettings {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  currency: 'IDR';
  lowStockThreshold: number;
  promotionModuleEnabled: boolean;
  paymentGatewayIntegrated: boolean;
  shippingProviderIntegrated: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface OverviewData {
  totalRevenue: number;
  orderCount: number;
  pendingOrders: number;
  lowStockVariantCount: number;
  activeProductCount: number;
  recentOrders: OrderRecord[];
  recentMovements: StockMovement[];
  recentAudit: AuditLogRecord[];
}

export interface AdjustStockInput {
  variantId: string;
  delta: number;
  reason: StockMovementReason;
  note?: string;
  /** Optional caller-supplied key for safe retries of the same adjustment. */
  idempotencyKey?: string;
}

export interface DemoIdentity {
  id: string;
  email: string;
  password: string;
  label: string;
  description: string;
}

