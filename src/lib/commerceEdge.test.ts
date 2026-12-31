import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { transform } from 'esbuild';

type RecordValue = Record<string, any>;

class FakeQuery {
  operation = 'select';
  filters: Array<[string, unknown, 'eq' | 'in']> = [];
  rows: any;
  values: RecordValue = {};
  singleResult = false;

  constructor(public admin: FakeAdmin, public table: string) {}

  select() { return this; }
  in(column: string, values: unknown[]) {
    this.filters.push([column, values, 'in']);
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push([column, value, 'eq']);
    return this;
  }
  insert(rows: any) { this.operation = 'insert'; this.rows = rows; return this; }
  update(values: RecordValue) { this.operation = 'update'; this.values = values; return this; }
  maybeSingle() { this.singleResult = true; return this; }
  single() { this.singleResult = true; return this; }
  then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) {
    return this.admin.execute(this).then(resolve, reject);
  }
}

class FakeAdmin {
  state: RecordValue;
  authCalls: string[] = [];

  constructor(state: RecordValue) { this.state = state; }

  auth = {
    getUser: async (token: string) => {
      this.authCalls.push(token);
      if (token !== 'user-jwt') return { data: { user: null }, error: new Error('invalid') };
      return { data: { user: { id: 'user-1' } }, error: null };
    },
  };

  from(table: string) { return new FakeQuery(this, table); }

  async execute(query: FakeQuery): Promise<RecordValue> {
    const matches = (row: RecordValue) => query.filters.every(([column, expected, operator]) => {
      if (operator === 'in') return (expected as unknown[]).includes(row[column]);
      return row[column] === expected;
    });
    if (query.table === 'products') {
      return { data: this.state.products.filter(matches), error: null };
    }
    if (query.table === 'inventory') {
      return { data: this.state.inventory.filter(matches), error: null };
    }
    if (query.table === 'order_items' && query.operation === 'insert') {
      this.state.orderItems.push(...query.rows);
      return { data: null, error: null };
    }
    if (query.table === 'orders' && query.operation === 'insert') {
      const row = { id: `order-${this.state.orders.length + 1}`, ...query.rows };
      this.state.orders.push(row);
      return { data: query.singleResult ? { id: row.id } : [row], error: null };
    }
    if (query.table === 'orders' && query.operation === 'update') {
      const rows = this.state.orders.filter(matches);
      rows.forEach((row: RecordValue) => Object.assign(row, query.values));
      return { data: rows, error: null };
    }
    if (query.table === 'orders') {
      const rows = this.state.orders.filter(matches);
      return { data: query.singleResult ? rows[0] || null : rows, error: null };
    }
    throw new Error(`Unexpected table ${query.table}`);
  }
}

const product = {
  id: 'product-uuid', slug: 'test-product', name: 'Test Product', base_price_idr: 100000, status: 'published',
  product_variants: [
    { id: 'variant-1', color_name: 'Ivory', size_name: 'S', is_active: true, price_override_idr: 120000 },
    { id: 'variant-2', color_name: 'Black', size_name: 'S', is_active: true, price_override_idr: null },
  ],
};

function baseState(overrides: RecordValue = {}): RecordValue {
  return {
    products: [product],
    inventory: [{ variant_id: 'variant-1', quantity_on_hand: 5, quantity_reserved: 1 }],
    orders: [], orderItems: [], ...overrides,
  };
}

function providerPayload(
  body: RecordValue,
  meta: RecordValue = { code: 200, status: 'success' },
): Response {
  return Response.json({ meta, data: body });
}

function makeProvider(
  calls: Array<RecordValue>,
  createResponse: RecordValue = {},
  statusResponse: RecordValue = { payment_id: 'pay-1', status: 'PAID' },
  createMeta: RecordValue = { code: 200, status: 'success' },
) {
  return async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    const rawBody = init?.body ? String(init.body) : null;
    const body = rawBody && headers.get('content-type')?.includes('application/json')
      ? JSON.parse(rawBody)
      : rawBody;
    calls.push({ url, method: init?.method || 'GET', headers: Object.fromEntries(headers), body });
    if (url.endsWith('/api/v1/user/methods')) {
      return providerPayload([
        { payment_type: 'qris', display_name: 'QRIS', min_amount: 1000, max_amount: 10000000, currency: 'IDR' },
        { payment_type: 'va', channel_code: 'bca', display_name: 'BCA', min_amount: 10000, max_amount: 10000000, currency: 'IDR' },
      ]);
    }
    if (url === 'https://api.rajaongkir.com/starter/cost') {
      return Response.json({ rajaongkir: {
        status: { code: 200 }, destination_details: { city_name: 'Semarang', postal_code: '50135' },
        results: [{ costs: [{ code: 'jne', name: 'JNE', service: 'REG', description: 'Reguler', cost: [{ value: 10000, etd: '2' }] }] }],
      } });
    }
    if (url.endsWith('/api/v1/user/payment/create')) {
      return providerPayload({ payment_id: 'pay-1', qr_string: 'qr-data', status: 'PENDING', ...createResponse }, createMeta);
    }
    if (url.includes('/api/v1/user/payment/status/')) return providerPayload(statusResponse);
    throw new Error(`Unexpected provider URL ${url}`);
  };
}

async function loadCommerce(admin: FakeAdmin, providerFetch: typeof fetch) {
  const path = new URL('../../supabase/functions/commerce/index.ts', import.meta.url);
  const source = readFileSync(path, 'utf8')
    .replace(/^import[^\n]*\n/, '')
    .replace('Deno.serve(async (req) => {', 'globalThis.__handler = (async (req) => {');
  const { code } = await transform(source, { loader: 'ts', format: 'cjs', target: 'es2022' });
  const env: RecordValue = {
    SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'server-key',
    KOMERCE_PAYMENT_API_KEY: 'provider-key', RAJAONGKIR_API_KEY: 'shipping-key',
    SHIPPING_ORIGIN_CITY_ID: '399', KOMERCE_API_ENV: 'sandbox',
  };
  const context: RecordValue = {
    Deno: { env: { get: (key: string) => env[key] } },
    createClient: () => admin,
    fetch: providerFetch,
    Request, Response, Headers, URL, URLSearchParams, AbortSignal,
    crypto: globalThis.crypto, TextEncoder, console,
  };
  vm.runInNewContext(code, context);
  return context.__handler as (request: Request) => Promise<Response>;
}

async function invoke(handler: (request: Request) => Promise<Response>, body: RecordValue, authorization?: string) {
  const headers: RecordValue = { 'content-type': 'application/json' };
  if (authorization !== undefined) headers.Authorization = authorization;
  const response = await handler(new Request('https://example.supabase.co/functions/v1/commerce', {
    method: 'POST', headers, body: JSON.stringify(body),
  }));
  return { status: response.status, body: await response.json() };
}

const orderInput = {
  action: 'create', name: 'Buyer', email: 'buyer@example.com', phone: '081234567890',
  address: 'Jalan Melati 1', city: 'Kota Semarang', postal: '50135', destination: '399',
  weight: 1000, courier: 'jne', service: 'REG', paymentType: 'qris',
  items: [{ productId: 'test-product', variantId: 'variant-1', variant: 'Ivory', size: 'S', qty: 2 }],
};

test('commerce handler resolves exact variant and creates a guest order with server prices', async () => {
  const admin = new FakeAdmin(baseState());
  const calls: Array<RecordValue> = [];
  const handler = await loadCommerce(admin, makeProvider(calls) as typeof fetch);
  const result = await invoke(handler, orderInput, '');
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.paymentId, 'pay-1');
  assert.equal(result.body.accessToken.length, 64);
  assert.equal(admin.authCalls.length, 0);
  assert.equal(admin.state.orders[0].subtotal, 240000);
  assert.equal(admin.state.orders[0].discount, 10000);
  assert.equal(admin.state.orders[0].total, 240000);
  assert.equal(admin.state.orders[0].user_id, null);
  assert.equal(admin.state.orderItems[0].variant_id, 'variant-1');
  assert.equal(admin.state.orderItems[0].unit_price, 120000);
  assert.equal(calls.find((call) => call.url.endsWith('/payment/create'))!.body.customer.email, 'buyer@example.com');
});

test('commerce handler rejects insufficient aggregated stock before creating a payment', async () => {
  const admin = new FakeAdmin(baseState({ inventory: [{ variant_id: 'variant-1', quantity_on_hand: 2, quantity_reserved: 1 }] }));
  const calls: Array<RecordValue> = [];
  const handler = await loadCommerce(admin, makeProvider(calls) as typeof fetch);
  const result = await invoke(handler, {
    ...orderInput,
    items: [
      { ...orderInput.items[0], qty: 1 },
      { ...orderInput.items[0], variantId: '', variant: 'Ivory', qty: 1 },
    ],
  }, '');
  assert.equal(result.status, 409);
  assert.equal(calls.some((call) => call.url.endsWith('/payment/create')), false);
  assert.equal(admin.state.orders.length, 0);
});

test('commerce handler rejects malformed inventory instead of treating null as stock', async () => {
  const admin = new FakeAdmin(baseState({ inventory: [{ variant_id: 'variant-1', quantity_on_hand: 5, quantity_reserved: null }] }));
  const handler = await loadCommerce(admin, makeProvider([]) as typeof fetch);
  const result = await invoke(handler, orderInput, '');
  assert.equal(result.status, 409);
  assert.equal(admin.state.orders.length, 0);
});

test('commerce handler authorizes guest status only with the original token', async () => {
  const admin = new FakeAdmin(baseState());
  const calls: Array<RecordValue> = [];
  const handler = await loadCommerce(admin, makeProvider(calls) as typeof fetch);
  const created = await invoke(handler, orderInput, '');
  const token = created.body.accessToken;
  const wrong = await invoke(handler, { action: 'status', orderNumber: created.body.orderNumber, accessToken: 'wrong' }, '');
  assert.equal(wrong.status, 404);
  const right = await invoke(handler, { action: 'status', orderNumber: created.body.orderNumber, accessToken: token }, '');
  assert.equal(right.status, 200);
  assert.equal(right.body.status, 'PAID');
  assert.equal(admin.state.orders[0].payment_status, 'PAID');
});

test('commerce handler does not store an unknown provider status', async () => {
  const admin = new FakeAdmin(baseState());
  const handler = await loadCommerce(admin, makeProvider([], {}, { payment_id: 'pay-1', status: 'UNKNOWN_STATE' }) as typeof fetch);
  const created = await invoke(handler, orderInput, '');
  const result = await invoke(handler, {
    action: 'status', orderNumber: created.body.orderNumber, accessToken: created.body.accessToken,
  }, '');
  assert.equal(result.status, 502);
  assert.equal(admin.state.orders[0].payment_status, 'PENDING');
});

test('commerce handler rejects an HTTP-200 provider error envelope', async () => {
  const admin = new FakeAdmin(baseState());
  const handler = await loadCommerce(admin, makeProvider(
    [], {}, undefined, { code: 400, status: 'error', message: 'provider rejected' },
  ) as typeof fetch);
  const result = await invoke(handler, orderInput, '');
  assert.equal(result.status, 502);
  assert.equal(admin.state.orders[0].payment_status, 'FAILED');
});

test('commerce handler keeps an order pending when the create response is lost', async () => {
  const admin = new FakeAdmin(baseState());
  const provider = makeProvider([]);
  const providerFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    if (String(input).endsWith('/api/v1/user/payment/create')) throw new Error('connection lost');
    return provider(input, init);
  }) as typeof fetch;
  const handler = await loadCommerce(admin, providerFetch);
  const result = await invoke(handler, orderInput, '');

  assert.equal(result.status, 502);
  assert.equal(admin.state.orders[0].payment_status, 'PENDING');
  assert.match(result.body.error, /direkonsiliasi/);
});

test('commerce handler fails closed when the provider omits payment_id', async () => {
  const admin = new FakeAdmin(baseState());
  const handler = await loadCommerce(admin, makeProvider([], { payment_id: null }) as typeof fetch);
  const result = await invoke(handler, orderInput, '');
  assert.equal(result.status, 502);
  assert.match(result.body.error, /payment_id/);
  assert.equal(admin.state.orders[0].payment_status, 'PENDING');
});

test('commerce handler rejects malformed variant prices before order creation', async () => {
  const malformedProduct = {
    ...product,
    product_variants: product.product_variants.map((variant) => variant.id === 'variant-1' ? { ...variant, price_override_idr: '' } : variant),
  };
  const admin = new FakeAdmin(baseState({ products: [malformedProduct] }));
  const handler = await loadCommerce(admin, makeProvider([]) as typeof fetch);
  const result = await invoke(handler, orderInput, '');
  assert.equal(result.status, 502);
  assert.equal(admin.state.orders.length, 0);
});

test('commerce handler uses the verified user session and never creates a guest token for it', async () => {
  const admin = new FakeAdmin(baseState());
  const handler = await loadCommerce(admin, makeProvider([]) as typeof fetch);
  const result = await invoke(handler, orderInput, 'Bearer user-jwt');
  assert.equal(result.status, 200);
  assert.deepEqual(admin.authCalls, ['user-jwt']);
  assert.equal(result.body.accessToken, null);
  assert.equal(admin.state.orders[0].user_id, 'user-1');
  assert.equal(admin.state.orders[0].access_token_hash, null);
});
