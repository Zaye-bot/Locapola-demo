import type { SupabaseClient } from '@supabase/supabase-js';
import {
  getFitDataStatus,
  type FitProduct,
} from '../../fit/recommendation';
import { contentSectionLabel } from './siteApi';
import { fitCategoryForProductCategory } from '../../fit/productFitData';
import { canTransitionOrder, ORDER_STATUS_LABELS } from './orderRules';
import { hasPermission } from './permissions';
import { DomainError, PermissionError } from './errors';
import type {
  AdminSettings,
  AdminUser,
  AdminRole,
  AdjustStockInput,
  AuditLogRecord,
  ContentBlock,
  CustomerRecord,
  OrderItem,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  PermissionSet,
  ProductRecord,
  ProductVariant,
  ReturnCase,
  ShippingMethod,
  StockMovement,
  StockMovementReason,
} from '../types/admin';

type DbRow = Record<string, any>;
type Catalog = {
  products: ProductRecord[];
  rows: DbRow[];
  variants: DbRow[];
  categories: DbRow[];
};

const VALID_REASONS = new Set<StockMovementReason>([
  'Initial stock',
  'Manual adjustment',
  'Order reserved',
  'Order cancelled',
  'Return received',
  'Damaged',
  'Restock',
  'Correction',
]);
const ORDER_STATUSES = new Set<OrderStatus>([
  'Pending Payment', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Completed',
  'Cancellation Requested', 'Cancelled', 'Return Requested', 'Returned', 'Refunded',
]);
const SHIPPING_STATUSES = new Set<OrderRecord['shippingStatus']>([
  'Not Shipped', 'Packed', 'Shipped', 'Delivered',
]);
const PAID_PAYMENT_STATUSES = new Set(['PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED']);
const FAILED_PAYMENT_STATUSES = new Set(['FAILED', 'CANCELLED', 'CANCELED', 'REJECTED']);

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message ?? '');
  }
  return '';
}

function friendlyError(error: unknown, fallback: string): Error {
  const message = messageOf(error);
  if (/row-level security|permission denied|akses ditolak/i.test(message)) {
    return new PermissionError(message || 'Akses ditolak. Pastikan akun admin Anda aktif.');
  }
  return new DomainError(message || fallback);
}

function toRole(value: unknown): AdminUser['role'] {
  const role = String(value ?? '').toLowerCase();
  if (role === 'owner') return 'Owner';
  return 'Admin';
}

function toProductStatus(value: unknown): ProductRecord['status'] {
  const status = String(value ?? '').toLowerCase();
  if (status === 'published') return 'Published';
  if (status === 'archived') return 'Archived';
  return 'Draft';
}

function normalizePayment(value: unknown): string {
  return String(value ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
}

function toPaymentStatus(value: unknown): PaymentStatus {
  const status = normalizePayment(value);
  if (!status || status === 'PENDING' || status === 'AWAITING_PAYMENT') return 'Awaiting Payment';
  if (PAID_PAYMENT_STATUSES.has(status) || status === 'PAID') return 'Paid';
  if (status === 'REFUNDED' || status === 'REFUND') return 'Refunded';
  if (status === 'REFUND_PENDING' || status === 'REFUNDPENDING') return 'Refund Pending';
  if (status === 'EXPIRED') return 'Expired';
  if (FAILED_PAYMENT_STATUSES.has(status)) return 'Failed';
  // Unknown provider states must never be presented as a verified payment.
  return 'Failed';
}

function toOrderStatus(value: unknown, payment: unknown): OrderStatus {
  const raw = String(value ?? '').trim();
  const found = [...ORDER_STATUSES].find((status) => status.toLowerCase() === raw.toLowerCase());
  if (found) return found;
  return PAID_PAYMENT_STATUSES.has(normalizePayment(payment)) ? 'Paid' : 'Pending Payment';
}

function toShippingStatus(value: unknown): OrderRecord['shippingStatus'] {
  const raw = String(value ?? '').trim().toLowerCase();
  return [...SHIPPING_STATUSES].find((status) => status.toLowerCase() === raw) ?? 'Not Shipped';
}

function numberValue(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function dateValue(value: unknown): string {
  return value == null ? '' : String(value);
}

function variantLabel(variant: unknown, size: unknown): string {
  return [String(variant ?? '').trim(), String(size ?? '').trim()].filter(Boolean).join(' / ');
}

function addressOf(row: DbRow): string {
  return [row.address, row.city, row.postal_code]
    .map((value) => String(value ?? '').trim())
    .filter(Boolean)
    .join(', ');
}

function mapOrderItem(row: DbRow): OrderItem {
  return {
    variantId: String(row.variant_id ?? row.variantId ?? ''),
    productName: String(row.product_name ?? row.productName ?? ''),
    variantLabel: String(row.variantLabel ?? variantLabel(row.variant, row.size)),
    qty: numberValue(row.quantity ?? row.qty),
    price: numberValue(row.unit_price ?? row.price),
  };
}

function mapOrder(row: DbRow, items: DbRow[]): OrderRecord {
  const email = String(row.email ?? '').trim().toLowerCase();
  const guestKey = email || String(row.phone ?? '').trim() || String(row.id);
  return {
    id: String(row.id),
    orderNumber: String(row.order_number ?? ''),
    customerId: row.user_id ? String(row.user_id) : `guest:${guestKey}`,
    customerName: String(row.customer_name ?? ''),
    customerPhone: String(row.phone ?? ''),
    customerEmail: String(row.email ?? ''),
    address: addressOf(row),
    items: items.map(mapOrderItem),
    subtotal: numberValue(row.subtotal),
    shippingFee: numberValue(row.shipping_cost),
    total: numberValue(row.total),
    status: toOrderStatus(row.order_status, row.payment_status),
    paymentStatus: toPaymentStatus(row.payment_status),
    shippingStatus: toShippingStatus(row.shipping_status),
    trackingNumber: row.tracking_number ? String(row.tracking_number) : undefined,
    notes: row.notes ? String(row.notes) : undefined,
    createdAt: dateValue(row.created_at),
    updatedAt: dateValue(row.updated_at ?? row.created_at),
  };
}

function mapReturn(row: DbRow): ReturnCase {
  const items = Array.isArray(row.items) ? row.items.map(mapOrderItem) : [];
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    orderNumber: String(row.order_number ?? ''),
    customerName: String(row.customer_name ?? ''),
    reason: String(row.reason ?? ''),
    items,
    requestedAt: dateValue(row.requested_at),
    inspectionStatus: row.inspection_status === 'Approved' || row.inspection_status === 'Rejected'
      ? row.inspection_status
      : 'Pending',
    inspectionNote: row.inspection_note ? String(row.inspection_note) : undefined,
    inspectedBy: row.inspected_by_name ? String(row.inspected_by_name) : undefined,
    inspectedAt: row.inspected_at ? dateValue(row.inspected_at) : undefined,
    restocked: Boolean(row.restocked),
    restockedAt: row.restocked_at ? dateValue(row.restocked_at) : undefined,
    refundStatus: row.refund_status === 'Pending' || row.refund_status === 'Refunded'
      ? row.refund_status
      : 'None',
    refundReference: row.refund_reference ? String(row.refund_reference) : undefined,
    refundedAt: row.refunded_at ? dateValue(row.refunded_at) : undefined,
  };
}

function mapAdmin(row: DbRow): AdminUser {
  return {
    id: String(row.user_id),
    name: String(row.display_name ?? ''),
    email: String(row.email ?? ''),
    role: toRole(row.role),
    status: row.is_active ? 'Active' : 'Inactive',
    lastLoginAt: row.last_login_at ? dateValue(row.last_login_at) : undefined,
  };
}

function mapContent(row: DbRow): ContentBlock {
  return {
    id: String(row.key),
    section: contentSectionLabel(String(row.key)),
    title: String(row.title ?? ''),
    body: String(row.body ?? ''),
    updatedAt: dateValue(row.updated_at),
    updatedBy: String(row.updated_by_name ?? 'System'),
    isPublished: Boolean(row.is_published),
  };
}

function mapSettings(row: DbRow): AdminSettings {
  return {
    storeName: String(row.store_name ?? 'Locapola'),
    supportEmail: String(row.support_email ?? ''),
    supportPhone: String(row.support_phone ?? ''),
    currency: 'IDR',
    lowStockThreshold: numberValue(row.low_stock_threshold),
    promotionModuleEnabled: Boolean(row.promotion_module_enabled),
    paymentGatewayIntegrated: Boolean(row.payment_gateway_integrated),
    shippingProviderIntegrated: Boolean(row.shipping_provider_integrated),
    updatedAt: dateValue(row.updated_at),
    updatedBy: String(row.updated_by_name ?? 'System'),
  };
}

function scalarMetadata(value: unknown): Record<string, string | number | boolean | null> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Record<string, string | number | boolean | null> = {};
  for (const [key, item] of Object.entries(value as DbRow)) {
    result[key] = item == null || ['string', 'number', 'boolean'].includes(typeof item)
      ? item as string | number | boolean | null
      : JSON.stringify(item);
  }
  return result;
}

function newIdempotencyKey(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}:${random}`;
}

export class SupabaseAdminDataService {
  readonly mode = 'SUPABASE' as const;

  constructor(private readonly db: SupabaseClient) {}

  private assert(actor: AdminUser, permission: keyof PermissionSet): void {
    if (!hasPermission(actor.role, permission)) throw new PermissionError();
  }

  private async select(
    table: string,
    columns = '*',
    configure?: (query: any) => any,
    single = false,
  ): Promise<any> {
    let query = (this.db.from(table) as any).select(columns);
    if (configure) query = configure(query);
    const result = single ? await query.maybeSingle() : await query;
    if (result.error) throw friendlyError(result.error, `Gagal memuat ${table}.`);
    return single ? result.data : (result.data ?? []);
  }

  private async rpc(name: string, args: Record<string, unknown>): Promise<any> {
    const { data, error } = await (this.db.rpc as any)(name, args);
    if (error) throw friendlyError(error, 'Gagal menyimpan perubahan.');
    return data;
  }

  private async loadCatalog(): Promise<Catalog> {
    const [rows, categories, variants, inventory, images] = await Promise.all([
      this.select('products', 'id,slug,name,description,short_description,base_price_idr,status,category_id,created_at')
        .then((value: DbRow[]) => value),
      this.select('categories', 'id,name,slug'),
      this.select('product_variants', 'id,product_id,color_name,size_name,sku,price_override_idr,is_active,sort_order'),
      this.select('inventory', 'variant_id,quantity_on_hand,quantity_reserved,low_stock_threshold'),
      this.select('product_images', 'product_id,variant_id,storage_key,is_primary,sort_order'),
    ]) as [DbRow[], DbRow[], DbRow[], DbRow[], DbRow[]];

    const categoryById = new Map(categories.map((row) => [String(row.id), row]));
    const inventoryByVariant = new Map(inventory.map((row) => [String(row.variant_id), row]));
    const products: ProductRecord[] = rows.map((row) => {
      const category = categoryById.get(String(row.category_id));
      const categoryName = String(category?.name ?? 'Tanpa kategori');
      const normalizedCategory = categoryName.toLowerCase();
      const productVariants: ProductVariant[] = variants
        .filter((variant) => String(variant.product_id) === String(row.id))
        .sort((a, b) => numberValue(a.sort_order) - numberValue(b.sort_order))
        .map((variant) => {
          const stockRow = inventoryByVariant.get(String(variant.id));
          const onHand = numberValue(stockRow?.quantity_on_hand);
          const reserved = numberValue(stockRow?.quantity_reserved);
          return {
            id: String(variant.id),
            productId: String(row.id),
            color: String(variant.color_name ?? ''),
            size: String(variant.size_name ?? ''),
            sku: variant.sku ? String(variant.sku) : undefined,
            price: numberValue(variant.price_override_idr ?? row.base_price_idr),
            // The admin and checkout availability rules use unreserved stock.
            stock: onHand - reserved,
            isActive: Boolean(variant.is_active),
          };
        });
      const productImages = images
        .filter((image) => String(image.product_id) === String(row.id))
        .sort((a, b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)) || numberValue(a.sort_order) - numberValue(b.sort_order));
      const cover = productImages[0];
      return {
        id: String(row.id),
        name: String(row.name ?? ''),
        category: normalizedCategory === 'bottoms' ? 'Bottoms' : normalizedCategory === 'outerwear' ? 'Outerwear' : normalizedCategory === 'tops' ? 'Tops' : categoryName,
        description: String(row.description ?? row.short_description ?? ''),
        image: cover ? String(cover.storage_key ?? '') : '',
        status: toProductStatus(row.status),
        variants: productVariants,
        createdAt: dateValue(row.created_at),
      };
    });
    return { products, rows, variants, categories };
  }

  private mapMovement(row: DbRow, catalog: Catalog): StockMovement {
    const variant = catalog.variants.find((item) => String(item.id) === String(row.variant_id));
    const product = catalog.products.find((item) => item.id === String(variant?.product_id));
    const deltaOnHand = numberValue(row.delta_on_hand);
    const deltaReserved = numberValue(row.delta_reserved);
    const delta = deltaOnHand - deltaReserved;
    const beforeStock = row.before_stock == null ? 0 : numberValue(row.before_stock);
    const afterStock = row.after_stock == null ? beforeStock + delta : numberValue(row.after_stock);
    const reasonByType: Record<string, StockMovementReason> = {
      initial: 'Initial stock',
      reserve: 'Order reserved',
      unreserve: 'Order cancelled',
      return_restock: 'Return received',
      sale_confirm: 'Correction',
      adjustment: 'Manual adjustment',
    };
    const reason: StockMovementReason = row.movement_type === 'sale_confirm'
      ? 'Correction'
      : VALID_REASONS.has(row.reason) ? row.reason : reasonByType[row.movement_type] ?? 'Manual adjustment';
    const referenceType = ['manual', 'order', 'return', 'system'].includes(row.reference_type)
      ? row.reference_type
      : undefined;
    return {
      id: String(row.id),
      variantId: String(row.variant_id),
      productName: product?.name ?? String(variant?.product_name ?? 'Varian tidak ditemukan'),
      variantLabel: variantLabel(variant?.color_name, variant?.size_name),
      delta,
      beforeStock,
      afterStock,
      reason,
      note: row.note ? String(row.note) : undefined,
      actorName: String(row.actor_name ?? 'Sistem'),
      actorRole: toRole(row.actor_role),
      createdAt: dateValue(row.created_at),
      referenceType,
      referenceId: row.reference_id ? String(row.reference_id) : undefined,
    };
  }

  private async getMovement(id: string): Promise<StockMovement> {
    const [row, catalog] = await Promise.all([
      this.select('inventory_movements', '*', (query) => query.eq('id', id), true),
      this.loadCatalog(),
    ]);
    if (!row) throw new DomainError('Perubahan stok tidak ditemukan.');
    return this.mapMovement(row, catalog);
  }

  private async getOrder(id: string): Promise<OrderRecord> {
    const row = await this.select('orders', '*', (query) => query.eq('id', id), true);
    if (!row) throw new DomainError('Order tidak ditemukan.');
    const items = await this.select('order_items', '*', (query) => query.eq('order_id', id).order('id', { ascending: true }));
    return mapOrder(row, items);
  }

  private async getReturn(id: string): Promise<ReturnCase> {
    const row = await this.select('return_cases', '*', (query) => query.eq('id', id), true);
    if (!row) throw new DomainError('Kasus retur tidak ditemukan.');
    return mapReturn(row);
  }

  private async getAdmin(id: string): Promise<AdminUser> {
    const row = await this.select('admin_users', '*', (query) => query.eq('user_id', id), true);
    if (!row) throw new DomainError('Admin tidak ditemukan.');
    return mapAdmin(row);
  }

  async getOverview() {
    const [orders, movements, products, settings] = await Promise.all([
      this.listOrders(), this.listStockMovements(), this.listProducts(), this.getSettings(),
    ]);
    let recentAudit: AuditLogRecord[] = [];
    try {
      recentAudit = (await this.listAuditLog()).slice(0, 5);
    } catch (error) {
      // Users without audit-log permission can still use the dashboard.
      if (!(error instanceof PermissionError) && !/row-level security|permission denied|akses ditolak/i.test(messageOf(error))) {
        throw error;
      }
    }
    const totalRevenue = orders
      .filter((order) => order.paymentStatus === 'Paid' || order.paymentStatus === 'Refunded')
      .reduce((sum, order) => sum + order.total, 0);
    return {
      totalRevenue,
      orderCount: orders.length,
      pendingOrders: orders.filter((order) => order.status === 'Pending Payment' || order.status === 'Paid').length,
      lowStockVariantCount: products.flatMap((product) => product.variants)
        .filter((variant) => variant.stock <= settings.lowStockThreshold).length,
      activeProductCount: products.filter((product) => product.status === 'Published').length,
      recentOrders: orders.slice(0, 5),
      recentMovements: movements.slice(0, 5),
      recentAudit,
    };
  }

  async listProducts(): Promise<ProductRecord[]> {
    return (await this.loadCatalog()).products;
  }

  private validateFitBasics(product: FitProduct): void {
    if (!product.productId || !Array.isArray(product.sizes) || product.sizes.length === 0) {
      throw new DomainError('Produk dan setidaknya satu ukuran wajib tersedia.');
    }
    const sizeLabels = product.sizes.map((size) =>
      `${size.variantLabel?.trim().toLowerCase() ?? '*'}:${size.sizeLabel?.trim().toLowerCase() ?? ''}`,
    );
    if (sizeLabels.some((label) => label.endsWith(':')) || new Set(sizeLabels).size !== sizeLabels.length) {
      throw new DomainError('Label ukuran wajib unik dan tidak boleh kosong.');
    }
    for (const size of product.sizes) {
      if (!size || typeof size.sizeLabel !== 'string' || !size.sizeLabel.trim()
        || !Array.isArray(size.measurements)
        || size.measurements.some((measurement) => !measurement || typeof measurement !== 'object')) {
        throw new DomainError('Struktur ukuran produk tidak valid.');
      }
      if (Boolean(size.variantId) !== Boolean(size.variantLabel)) {
        throw new DomainError(`Varian ukuran ${size.sizeLabel} harus memiliki ID dan label yang sesuai.`);
      }
      const measurementTypes = size.measurements.map((measurement) => measurement.type);
      if (new Set(measurementTypes).size !== measurementTypes.length) {
        throw new DomainError(`Dimensi ukuran ${size.sizeLabel} tidak boleh duplikat.`);
      }
      for (const measurement of size.measurements) {
        if (!Number.isFinite(measurement.min) || !Number.isFinite(measurement.max)
          || measurement.min <= 0 || measurement.max < measurement.min || measurement.unit !== 'cm'
          || typeof measurement.source !== 'string' || !measurement.source.trim()
          || (measurement.verified && !measurement.verificationSource?.trim())) {
          throw new DomainError('Pastikan nilai dan sumber ukuran valid; verifikasi memerlukan sumber pemeriksaan.');
        }
      }
    }
    if (product.enabled && getFitDataStatus(product) === 'Incomplete') {
      throw new DomainError('Produk tidak dapat diaktifkan sebelum semua dimensi penting terisi.');
    }
  }

  async saveFitProduct(product: FitProduct, actor: AdminUser): Promise<void> {
    this.assert(actor, 'canManageProducts');
    this.validateFitBasics(product);
    const catalog = await this.loadCatalog();
    const row = catalog.rows.find((item) => String(item.id) === product.productId || String(item.slug) === product.productId);
    if (!row) throw new DomainError('Produk tidak ditemukan di katalog Supabase.');
    const category = catalog.categories.find((item) => String(item.id) === String(row.category_id));
    const expectedCategory = fitCategoryForProductCategory(category?.slug || category?.name);
    if (!expectedCategory || product.category !== expectedCategory) {
      throw new DomainError('Kategori Fit Assistant tidak sesuai dengan produk katalog.');
    }
    const variants = catalog.variants.filter((item) => String(item.product_id) === String(row.id));
    for (const size of product.sizes) {
      if (!variants.some((variant) => String(variant.size_name) === size.sizeLabel)) {
        throw new DomainError(`Ukuran ${size.sizeLabel} tidak tersedia pada varian katalog.`);
      }
      if (size.variantId) {
        const variant = variants.find((item) => String(item.id) === size.variantId);
        if (!variant || String(variant.size_name) !== size.sizeLabel || String(variant.color_name) !== size.variantLabel) {
          throw new DomainError(`Varian untuk ukuran ${size.sizeLabel} tidak cocok dengan katalog.`);
        }
      }
    }
    if (product.enabled) {
      const assignedVariants = product.sizes.filter((size) => size.variantId);
      for (const variant of variants.filter((item) => item.is_active)) {
        const hasMeasurementRow = product.sizes.some((size) =>
          size.variantId === String(variant.id) || (!size.variantId && size.sizeLabel === String(variant.size_name)),
        );
        if (!hasMeasurementRow && assignedVariants.length > 0) {
          throw new DomainError(`Ukuran Fit Assistant untuk varian ${variant.color_name} / ${variant.size_name} belum lengkap.`);
        }
      }
    }
    await this.rpc('admin_save_fit_product', {
      p_product_id: row.id,
      p_category: product.category,
      p_enabled: product.enabled,
      p_sizes: product.sizes,
    });
  }

  async setProductStatus(productId: string, status: ProductRecord['status'], actor: AdminUser): Promise<ProductRecord> {
    this.assert(actor, 'canManageProducts');
    if (!['Published', 'Draft', 'Archived'].includes(status)) throw new DomainError('Status produk tidak valid.');
    await this.rpc('admin_set_product_status', { p_product_id: productId, p_status: status });
    const product = (await this.loadCatalog()).products.find((item) => item.id === productId);
    if (!product) throw new DomainError('Produk tidak ditemukan.');
    return product;
  }

  async listStockMovements(): Promise<StockMovement[]> {
    const [rows, catalog] = await Promise.all([
      this.select('inventory_movements', '*', (query) => query.order('created_at', { ascending: false })),
      this.loadCatalog(),
    ]);
    return rows.map((row: DbRow) => this.mapMovement(row, catalog));
  }

  private validateStockInput(input: AdjustStockInput): void {
    if (!Number.isInteger(input.delta) || input.delta === 0 || Math.abs(input.delta) > 1000) {
      throw new DomainError('Perubahan stok harus bilangan bulat bukan nol (maks. 1000).');
    }
    if (!VALID_REASONS.has(input.reason)) throw new DomainError('Alasan perubahan stok tidak valid.');
    if (input.note && (input.note.length > 500 || /[\r\n\t]/.test(input.note))) {
      throw new DomainError('Catatan perubahan stok tidak valid.');
    }
  }

  async adjustStock(input: AdjustStockInput, actor: AdminUser): Promise<StockMovement> {
    this.assert(actor, 'canManageStock');
    this.validateStockInput(input);
    const idempotencyKey = input.idempotencyKey ?? newIdempotencyKey('admin-stock');
    const result = await this.rpc('admin_adjust_stock', {
      p_variant_id: input.variantId,
      p_delta: input.delta,
      p_reason: input.reason,
      p_note: input.note?.trim() || null,
      p_idempotency_key: idempotencyKey,
    });
    const id = typeof result === 'string' ? result : result?.id ?? result?.movement_id;
    if (id) return this.getMovement(String(id));
    const row = await this.select('inventory_movements', '*', (query) => query.eq('idempotency_key', idempotencyKey), true);
    if (!row) throw new DomainError('Perubahan stok tidak ditemukan setelah disimpan.');
    return this.getMovement(String(row.id));
  }

  async listOrders(): Promise<OrderRecord[]> {
    const [rows, items] = await Promise.all([
      this.select('orders', '*', (query) => query.order('created_at', { ascending: false })),
      this.select('order_items', '*', (query) => query.order('id', { ascending: true })),
    ]);
    const itemsByOrder = new Map<string, DbRow[]>();
    for (const item of items) {
      const key = String(item.order_id);
      itemsByOrder.set(key, [...(itemsByOrder.get(key) ?? []), item]);
    }
    return rows.map((row: DbRow) => mapOrder(row, itemsByOrder.get(String(row.id)) ?? []));
  }

  async transitionOrderStatus(orderId: string, nextStatus: OrderStatus, actor: AdminUser): Promise<OrderRecord> {
    this.assert(actor, 'canManageOrders');
    const current = await this.getOrder(orderId);
    if (!canTransitionOrder(current.status, nextStatus)) {
      throw new DomainError(`Transisi ${ORDER_STATUS_LABELS[current.status]} -> ${ORDER_STATUS_LABELS[nextStatus]} tidak diizinkan.`);
    }
    if (nextStatus === 'Refunded') {
      const returns = await this.select('return_cases', '*', (query) => query.eq('order_id', orderId), true);
      if (!returns || returns.refund_status !== 'Refunded') {
        throw new DomainError('Status Refunded hanya boleh ditandai setelah proses refund terverifikasi pada kasus retur.');
      }
    }
    await this.rpc('admin_transition_order_status', { p_order_id: orderId, p_next_status: nextStatus });
    return this.getOrder(orderId);
  }

  async updateShippingStatus(
    orderId: string,
    shippingStatus: OrderRecord['shippingStatus'],
    manualTracking: string,
    actor: AdminUser,
  ): Promise<OrderRecord> {
    this.assert(actor, 'canManageShipping');
    if (!SHIPPING_STATUSES.has(shippingStatus)) throw new DomainError('Status pengiriman tidak valid.');
    const tracking = manualTracking.trim();
    if (tracking.length > 60 || /[\r\n\t]/.test(tracking)) {
      throw new DomainError('Nomor resi manual tidak valid (maks. 60 karakter).');
    }
    const current = await this.getOrder(orderId);
    if (current.status !== 'Processing' && current.status !== 'Shipped') {
      throw new DomainError('Status pengiriman hanya dapat diubah pada order Diproses atau Dikirim.');
    }
    await this.rpc('admin_update_shipping_status', {
      p_order_id: orderId,
      p_shipping_status: shippingStatus,
      p_expected_shipping_status: current.shippingStatus,
      p_tracking: tracking,
    });
    return this.getOrder(orderId);
  }

  async listReturns(): Promise<ReturnCase[]> {
    const rows = await this.select('return_cases', '*', (query) => query.order('requested_at', { ascending: false }));
    return rows.map(mapReturn);
  }

  async inspectReturn(caseId: string, decision: 'Approved' | 'Rejected', note: string, actor: AdminUser): Promise<ReturnCase> {
    this.assert(actor, 'canManageOrders');
    if (!['Approved', 'Rejected'].includes(decision)) throw new DomainError('Keputusan inspeksi tidak valid.');
    if (note.length > 500 || /[\r\n\t]/.test(note)) throw new DomainError('Catatan inspeksi tidak valid.');
    await this.rpc('admin_inspect_return', { p_case_id: caseId, p_decision: decision, p_note: note.trim() || null });
    return this.getReturn(caseId);
  }

  async restockReturn(caseId: string, actor: AdminUser): Promise<ReturnCase> {
    this.assert(actor, 'canManageOrders');
    this.assert(actor, 'canManageStock');
    await this.rpc('admin_restock_return', { p_case_id: caseId });
    return this.getReturn(caseId);
  }

  async markRefundProcessed(caseId: string, reference: string, actor: AdminUser): Promise<ReturnCase> {
    this.assert(actor, 'canManageOrders');
    const ref = reference.trim();
    if (!ref || ref.length > 80 || /[\r\n\t]/.test(ref)) {
      throw new DomainError('Referensi refund wajib diisi (maks. 80 karakter).');
    }
    await this.rpc('admin_mark_refund_processed', { p_case_id: caseId, p_reference: ref });
    return this.getReturn(caseId);
  }

  async listCustomers(): Promise<CustomerRecord[]> {
    const rows = await this.select('orders', 'user_id,id,customer_name,email,phone,address,city,postal_code,total,payment_status,order_status,created_at');
    const customers = new Map<string, CustomerRecord & { lastTimestamp: number }>();
    for (const row of rows) {
      const email = String(row.email ?? '').trim().toLowerCase();
      const key = row.user_id ? `user:${row.user_id}` : `guest:${email || row.phone || row.id}`;
      const timestamp = new Date(dateValue(row.created_at)).getTime() || 0;
      const existing = customers.get(key);
      const paymentStatus = toPaymentStatus(row.payment_status);
      const spent = paymentStatus === 'Paid' || paymentStatus === 'Refunded' ? numberValue(row.total) : 0;
      if (!existing) {
        customers.set(key, {
          id: String(row.user_id ?? key),
          name: String(row.customer_name ?? ''),
          email,
          phone: String(row.phone ?? ''),
          address: addressOf(row),
          totalOrders: row.order_status === 'Cancelled' ? 0 : 1,
          totalSpent: spent,
          lastOrderAt: dateValue(row.created_at),
          lastTimestamp: timestamp,
        });
      } else {
        existing.totalOrders += row.order_status === 'Cancelled' ? 0 : 1;
        existing.totalSpent += spent;
        if (timestamp >= existing.lastTimestamp) {
          existing.name = String(row.customer_name ?? existing.name);
          existing.phone = String(row.phone ?? existing.phone);
          existing.address = addressOf(row) || existing.address;
          existing.lastOrderAt = dateValue(row.created_at);
          existing.lastTimestamp = timestamp;
        }
      }
    }
    return [...customers.values()]
      .sort((a, b) => b.lastTimestamp - a.lastTimestamp)
      .map(({ lastTimestamp: _lastTimestamp, ...customer }) => customer);
  }

  async listContent(): Promise<ContentBlock[]> {
    const rows = await this.select('content_blocks', '*', (query) => query.order('key', { ascending: true }));
    return rows.map(mapContent);
  }

  async updateContent(
    id: string,
    title: string,
    body: string,
    actor: AdminUser,
    isPublished?: boolean,
  ): Promise<ContentBlock> {
    this.assert(actor, 'canManageContent');
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || cleanTitle.length > 120 || !cleanBody || cleanBody.length > 4000) {
      throw new DomainError('Judul (1-120) atau isi (1-4000) konten tidak valid.');
    }
    await this.rpc('admin_update_content', {
      p_key: id,
      p_title: cleanTitle,
      p_body: cleanBody,
      p_is_published: typeof isPublished === 'boolean' ? isPublished : null,
    });
    const row = await this.select('content_blocks', '*', (query) => query.eq('key', id), true);
    if (!row) throw new DomainError('Blok konten tidak ditemukan.');
    return mapContent(row);
  }

  async listShippingMethods(): Promise<ShippingMethod[]> {
    const rows = await this.select('shipping_methods', '*', (query) => query.eq('is_active', true).order('sort_order', { ascending: true }));
    return rows.map((row: DbRow) => ({
      id: String(row.id),
      name: String(row.name ?? ''),
      estimatedDays: String(row.estimated_days ?? '-'),
      note: String(row.note ?? ''),
      integrated: Boolean(row.integrated),
    }));
  }

  async listAdmins(): Promise<AdminUser[]> {
    const rows = await this.select('admin_users', '*', (query) => query.order('created_at', { ascending: true }));
    return rows.map(mapAdmin);
  }

  async createAdmin(input: { name: string; email: string; role?: AdminRole }, actor: AdminUser): Promise<AdminUser> {
    this.assert(actor, 'canManageAdmins');
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    if (!name || name.length > 80) throw new DomainError('Nama admin tidak valid.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new DomainError('Email admin tidak valid.');
    const role: AdminRole = input.role === 'Owner' ? 'Owner' : 'Admin';
    await this.rpc('admin_create_admin', {
      p_display_name: name,
      p_email: email,
      p_role: role.toLowerCase(),
    });
    const admins = await this.listAdmins();
    const created = admins.find((admin) => admin.email.toLowerCase() === email);
    if (!created) throw new DomainError('Admin tidak ditemukan setelah dibuat.');
    return created;
  }

  async addAdmin(input: { name: string; email: string; role?: AdminRole }, actor: AdminUser): Promise<AdminUser> {
    return this.createAdmin(input, actor);
  }

  async setAdminStatus(adminId: string, status: AdminUser['status'], actor: AdminUser): Promise<AdminUser> {
    this.assert(actor, 'canManageAdmins');
    if (!['Active', 'Inactive'].includes(status)) throw new DomainError('Status admin tidak valid.');
    await this.rpc('admin_set_admin_status', { p_admin_id: adminId, p_status: status });
    return this.getAdmin(adminId);
  }

  async listAuditLog(): Promise<AuditLogRecord[]> {
    const rows = await this.select('audit_logs', '*', (query) => query.order('created_at', { ascending: false }));
    return rows.map((row: DbRow) => ({
      id: String(row.id),
      action: String(row.action ?? ''),
      entityType: String(row.entity_type ?? ''),
      entityId: String(row.entity_id ?? ''),
      summary: String(row.summary ?? row.action ?? ''),
      actorName: String(row.actor_name ?? 'Sistem'),
      actorRole: toRole(row.actor_role),
      createdAt: dateValue(row.created_at),
      metadata: Object.keys(scalarMetadata(row.new_value)).length
        ? { ...scalarMetadata(row.old_value), ...scalarMetadata(row.new_value) }
        : undefined,
    }));
  }

  async getSettings(): Promise<AdminSettings> {
    const row = await this.select('store_settings', '*', (query) => query.eq('id', 1), true);
    if (!row) throw new DomainError('Pengaturan toko belum tersedia. Jalankan migrasi Supabase.');
    return mapSettings(row);
  }

  async updateSettings(patch: Partial<AdminSettings>, actor: AdminUser): Promise<AdminSettings> {
    this.assert(actor, 'canManageSettings');
    const current = await this.getSettings();
    const storeName = patch.storeName?.trim() ?? current.storeName;
    const supportEmail = patch.supportEmail?.trim() ?? current.supportEmail;
    const supportPhone = patch.supportPhone?.trim() ?? current.supportPhone;
    const lowStockThreshold = patch.lowStockThreshold ?? current.lowStockThreshold;
    if (!storeName || storeName.length > 80) throw new DomainError('Nama toko tidak valid.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) throw new DomainError('Email support tidak valid.');
    if (supportPhone.length > 30 || /[\r\n\t]/.test(supportPhone)) throw new DomainError('Telepon support tidak valid.');
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 1000) {
      throw new DomainError('Ambang stok rendah harus 0-1000.');
    }
    await this.rpc('admin_update_settings', {
      p_store_name: storeName,
      p_support_email: supportEmail,
      p_support_phone: supportPhone,
      p_low_stock_threshold: lowStockThreshold,
    });
    return this.getSettings();
  }
}
