import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseAdminDataService } from './supabaseService';
import type { AdminUser } from '../types/admin';
import type { FitProduct } from '../../fit/recommendation';

const owner: AdminUser = {
  id: 'owner-1', name: 'Owner', email: 'owner@example.test', role: 'Owner', status: 'Active',
};
const staff: AdminUser = { ...owner, id: 'staff-1', role: 'Staff' };

class FakeQuery {
  private filters: Array<[string, unknown]> = [];
  constructor(private readonly rows: Array<Record<string, unknown>>) {}
  eq(column: string, value: unknown) {
    this.filters.push([column, value]);
    return this;
  }
  order() { return this; }
  private result() {
    const rows = this.rows.filter((row) => this.filters.every(([column, value]) => String(row[column]) === String(value)));
    return { data: rows, error: null };
  }
  maybeSingle() {
    const result = this.result();
    return Promise.resolve({ data: result.data[0] ?? null, error: null });
  }
  then<TResult1 = unknown, TResult2 = never>(
    onfulfilled?: ((value: ReturnType<FakeQuery['result']>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return Promise.resolve(this.result()).then(onfulfilled, onrejected);
  }
}

class FakeSupabase {
  readonly rpcCalls: Array<{ name: string; args: Record<string, unknown> }> = [];
  rpcResults: Record<string, unknown> = {};
  onRpc?: (name: string, args: Record<string, unknown>) => void;
  constructor(readonly tables: Record<string, Array<Record<string, unknown>>>) {}
  from(table: string) {
    return { select: () => new FakeQuery(this.tables[table] ?? []) };
  }
  async rpc(name: string, args: Record<string, unknown>) {
    this.rpcCalls.push({ name, args });
    this.onRpc?.(name, args);
    return { data: this.rpcResults[name] ?? null, error: null };
  }
  asClient(): SupabaseClient {
    return this as unknown as SupabaseClient;
  }
}

function catalogTables() {
  return {
    products: [{
      id: 'product-1', slug: 'viola-top', name: 'Viola Top', description: 'Deskripsi',
      short_description: null, base_price_idr: 179000, status: 'published', category_id: 'category-1',
      created_at: '2026-01-01T00:00:00.000Z',
    }],
    categories: [{ id: 'category-1', name: 'TOPS', slug: 'tops' }],
    product_variants: [{
      id: 'variant-1', product_id: 'product-1', color_name: 'Black', size_name: 'M', sku: 'V-Black-M',
      price_override_idr: null, is_active: true, sort_order: 0,
    }],
    inventory: [{ variant_id: 'variant-1', quantity_on_hand: 10, quantity_reserved: 2, low_stock_threshold: 0 }],
    product_images: [{
      product_id: 'product-1', variant_id: 'variant-1', storage_key: 'https://images.example/viola.jpg',
      is_primary: true, sort_order: 0,
    }],
  };
}

describe('Supabase admin data adapter', () => {
  it('maps catalog rows and uses unreserved stock', async () => {
    const db = new FakeSupabase(catalogTables());
    const service = new SupabaseAdminDataService(db.asClient());
    const products = await service.listProducts();
    assert.equal(products.length, 1);
    assert.equal(products[0].category, 'Tops');
    assert.equal(products[0].variants[0].stock, 8);
    assert.equal(products[0].variants[0].price, 179000);
    assert.equal(products[0].image, 'https://images.example/viola.jpg');
  });

  it('maps orders, items, payment state, and guest customer identity', async () => {
    const db = new FakeSupabase({
      orders: [{
        id: 'order-1', order_number: 'LCP-1', user_id: null, customer_name: 'Guest',
        email: 'guest@example.test', phone: '08123', address: 'Jl. Satu', city: 'Semarang', postal_code: '50000',
        subtotal: 1000, shipping_cost: 200, total: 1200, payment_status: 'PAID', order_status: 'Paid',
        shipping_status: 'Not Shipped', created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-02T00:00:00.000Z',
      }],
      order_items: [{
        id: 'item-1', order_id: 'order-1', variant_id: 'variant-1', product_name: 'Viola Top',
        variant: 'Black', size: 'M', quantity: 2, unit_price: 500, line_total: 1000,
      }],
    });
    const service = new SupabaseAdminDataService(db.asClient());
    const orders = await service.listOrders();
    assert.equal(orders[0].status, 'Paid');
    assert.equal(orders[0].paymentStatus, 'Paid');
    assert.equal(orders[0].customerId, 'guest:guest@example.test');
    assert.equal(orders[0].address, 'Jl. Satu, Semarang, 50000');
    assert.deepEqual(orders[0].items[0], {
      variantId: 'variant-1', productName: 'Viola Top', variantLabel: 'Black / M', qty: 2, price: 500,
    });
  });

  it('uses a transactional stock RPC without trusting the browser actor', async () => {
    const tables = {
      ...catalogTables(),
      inventory_movements: [{
        id: 'movement-1', variant_id: 'variant-1', movement_type: 'adjustment', delta_on_hand: 3,
        delta_reserved: 0, actor_user_id: 'owner-1', actor_name: 'Owner', actor_role: 'owner',
        idempotency_key: 'stock-test', note: null, before_stock: 8, after_stock: 11,
        reason: 'Manual adjustment', reference_type: 'manual', reference_id: null,
        created_at: '2026-01-03T00:00:00.000Z',
      }],
    };
    const db = new FakeSupabase(tables);
    db.rpcResults.admin_adjust_stock = 'movement-1';
    const service = new SupabaseAdminDataService(db.asClient());
    const movement = await service.adjustStock({
      variantId: 'variant-1', delta: 3, reason: 'Manual adjustment', idempotencyKey: 'stock-test',
    }, owner);
    assert.equal(movement.delta, 3);
    assert.equal(movement.beforeStock, 8);
    assert.equal(movement.afterStock, 11);
    assert.equal(db.rpcCalls[0].name, 'admin_adjust_stock');
    assert.equal(db.rpcCalls[0].args.p_idempotency_key, 'stock-test');
    assert.equal('actor' in db.rpcCalls[0].args, false);
    assert.equal('p_actor' in db.rpcCalls[0].args, false);
  });

  it('rejects a staff product mutation before calling RPC', async () => {
    const db = new FakeSupabase(catalogTables());
    const service = new SupabaseAdminDataService(db.asClient());
    await assert.rejects(service.setProductStatus('product-1', 'Draft', staff), /tidak memiliki izin/i);
    assert.equal(db.rpcCalls.length, 0);
  });

  it('saves Fit Assistant data against the resolved database product id', async () => {
    const db = new FakeSupabase(catalogTables());
    const service = new SupabaseAdminDataService(db.asClient());
    const product: FitProduct = {
      productId: 'viola-top', category: 'tops', enabled: false,
      sizes: [{ sizeLabel: 'M', measurements: [] }],
    };
    await service.saveFitProduct(product, owner);
    assert.equal(db.rpcCalls[0].name, 'admin_save_fit_product');
    assert.equal(db.rpcCalls[0].args.p_product_id, 'product-1');
    assert.equal('actor' in db.rpcCalls[0].args, false);
  });

  it('validates Fit category against the actual catalog category', async () => {
    const tables = catalogTables();
    tables.categories[0] = { id: 'category-1', name: 'TUNICS', slug: 'tunics' };
    const db = new FakeSupabase(tables);
    const service = new SupabaseAdminDataService(db.asClient());
    const product: FitProduct = {
      productId: 'viola-top', category: 'tunic', enabled: false,
      sizes: [{ sizeLabel: 'M', measurements: [] }],
    };
    await service.saveFitProduct(product, owner);
    assert.equal(db.rpcCalls[0].args.p_category, 'tunic');

    await assert.rejects(
      service.saveFitProduct({ ...product, category: 'tops' }, owner),
      /Kategori Fit Assistant tidak sesuai/,
    );
    assert.equal(db.rpcCalls.length, 1);
  });

  it('labels payment sale confirmation as a correction', async () => {
    const db = new FakeSupabase({
      ...catalogTables(),
      inventory_movements: [{
        id: 'movement-sale', variant_id: 'variant-1', movement_type: 'sale_confirm',
        delta_on_hand: -2, delta_reserved: -2, actor_user_id: null, actor_name: 'System', actor_role: 'system',
        idempotency_key: 'sale-test', note: null, before_stock: 8, after_stock: 8,
        reason: 'Order reserved', reference_type: 'order', reference_id: 'order-1',
        created_at: '2026-01-03T00:00:00.000Z',
      }],
    });
    const service = new SupabaseAdminDataService(db.asClient());
    const [movement] = await service.listStockMovements();
    assert.equal(movement.reason, 'Correction');
    assert.equal(movement.delta, 0);
    assert.equal(movement.beforeStock, 8);
    assert.equal(movement.afterStock, 8);
  });

  it('passes content publication state to the transactional RPC', async () => {
    const db = new FakeSupabase({
      content_blocks: [{
        key: 'info.faq', title: 'FAQ lama', body: 'Isi lama', is_published: true,
        updated_at: '2026-01-01T00:00:00.000Z', updated_by_name: 'System',
      }],
    });
    db.onRpc = (name, args) => {
      if (name === 'admin_update_content') {
        const row = db.tables.content_blocks[0];
        row.title = String(args.p_title);
        row.body = String(args.p_body);
        row.is_published = args.p_is_published;
      }
    };
    const service = new SupabaseAdminDataService(db.asClient());
    const block = await service.updateContent('info.faq', ' FAQ baru ', ' Isi baru ', owner, false);
    assert.equal(block.title, 'FAQ baru');
    assert.equal(block.isPublished, false);
    assert.equal(db.rpcCalls[0].args.p_key, 'info.faq');
    assert.equal(db.rpcCalls[0].args.p_is_published, false);
    assert.equal('actor' in db.rpcCalls[0].args, false);
  });

  it('merges settings patches and preserves integration flags', async () => {
    const db = new FakeSupabase({
      store_settings: [{
        id: 1, store_name: 'Locapola', support_email: 'old@example.test', support_phone: '',
        low_stock_threshold: 5, promotion_module_enabled: false, payment_gateway_integrated: false,
        shipping_provider_integrated: false, updated_at: '2026-01-01T00:00:00.000Z', updated_by_name: 'System',
      }],
    });
    db.onRpc = (name, args) => {
      if (name === 'admin_update_settings') {
        db.tables.store_settings[0].store_name = String(args.p_store_name);
        db.tables.store_settings[0].support_email = String(args.p_support_email);
        db.tables.store_settings[0].support_phone = String(args.p_support_phone);
        db.tables.store_settings[0].low_stock_threshold = Number(args.p_low_stock_threshold);
      }
    };
    const service = new SupabaseAdminDataService(db.asClient());
    const settings = await service.updateSettings({ storeName: '  Toko Baru  ', lowStockThreshold: 7 }, owner);
    assert.equal(settings.storeName, 'Toko Baru');
    assert.equal(settings.supportEmail, 'old@example.test');
    assert.equal(settings.lowStockThreshold, 7);
    assert.equal(settings.paymentGatewayIntegrated, false);
    assert.equal(db.rpcCalls[0].args.p_support_phone, '');
  });

  it('aggregates customers from real orders rather than demo fixtures', async () => {
    const db = new FakeSupabase({
      orders: [
        { id: 'o1', user_id: null, customer_name: 'Guest', email: 'guest@example.test', phone: '1', address: 'A', city: '', postal_code: '', total: 100, payment_status: 'PAID', order_status: 'Paid', created_at: '2026-01-01T00:00:00.000Z' },
        { id: 'o2', user_id: null, customer_name: 'Guest', email: 'guest@example.test', phone: '1', address: 'B', city: '', postal_code: '', total: 200, payment_status: 'PENDING', order_status: 'Pending Payment', created_at: '2026-01-02T00:00:00.000Z' },
      ],
    });
    const service = new SupabaseAdminDataService(db.asClient());
    const customers = await service.listCustomers();
    assert.equal(customers.length, 1);
    assert.equal(customers[0].totalOrders, 2);
    assert.equal(customers[0].totalSpent, 100);
    assert.equal(customers[0].address, 'B');
  });
});
