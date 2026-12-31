import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const RAJAONGKIR_URL = 'https://rajaongkir.komerce.id/api/v1';
const COURIERS = new Set(['jne', 'pos', 'tiki']);

type JsonRecord = Record<string, any>;

class HttpError extends Error {
  status: number;
  reconcile: boolean;
  constructor(message: string, status = 400, reconcile = false) {
    super(message);
    this.status = status;
    this.reconcile = reconcile;
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function adminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new HttpError('Konfigurasi Supabase server belum lengkap.', 503);
  return createClient(url, key, { auth: { persistSession: false } });
}

async function optionalUser(req: Request, admin: ReturnType<typeof adminClient>) {
  const authorization = req.headers.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token) {
    if (authorization) throw new HttpError('Sesi tidak valid. Silakan masuk kembali.', 401);
    return null;
  }
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new HttpError('Sesi tidak valid. Silakan masuk kembali.', 401);
  return data.user;
}

function newGuestToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashGuestToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function paymentBaseUrl(): string {
  // Official examples use /user in the base URL and /api/v1/user in the path.
  return Deno.env.get('KOMERCE_API_ENV') === 'production'
    ? 'https://api.collaborator.komerce.id/user'
    : 'https://api-sandbox.collaborator.komerce.id/user';
}

async function paymentFetch(path: string, init: RequestInit = {}): Promise<JsonRecord> {
  const key = Deno.env.get('KOMERCE_PAYMENT_API_KEY')?.trim();
  if (!key) throw new HttpError('KOMERCE_PAYMENT_API_KEY belum dikonfigurasi.', 503);
  const headers = new Headers(init.headers);
  headers.set('x-api-key', key);
  headers.set('Accept', 'application/json');
  if (init.body) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(`${paymentBaseUrl()}${path}`, {
      ...init,
      headers,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    // The provider may have committed the transaction before the connection failed.
    throw new HttpError('Payment API tidak dapat dihubungi.', 502, true);
  }
  const text = await response.text();
  let payload: JsonRecord = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    throw new HttpError('Payment API mengembalikan response yang tidak valid.', 502, true);
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new HttpError('Payment API mengembalikan response yang tidak valid.', 502, true);
  }
  const rawMetaCode = payload?.meta?.code;
  const metaCode = rawMetaCode == null ? null : Number(rawMetaCode);
  const invalidMetaCode = metaCode !== null && (!Number.isFinite(metaCode) || (metaCode !== 200 && metaCode !== 201));
  const providerStatus = String(payload?.meta?.status || '').toLowerCase();
  const providerFailed = providerStatus === 'error' || providerStatus === 'failed'
    || payload?.meta?.success === false || payload?.meta?.success === 'false'
    || payload?.error != null;
  if (!response.ok || providerFailed || invalidMetaCode) {
    const message = payload?.meta?.message || payload?.message || payload?.error;
    const status = !response.ok ? (response.status === 401 || response.status === 403 ? 502 : response.status) : 502;
    throw new HttpError(typeof message === 'string' ? message.slice(0, 200) : 'Payment API menolak request.', status);
  }
  return payload;
}

function methodLimit(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

function normalizeMethods(payload: JsonRecord): JsonRecord[] {
  const rows = Array.isArray(payload.data) ? payload.data : Array.isArray(payload.methods) ? payload.methods : [];
  const seen = new Set<string>();
  return rows.filter((row) => row && typeof row === 'object').map((row: JsonRecord) => {
    const minAmount = methodLimit(row.min_amount ?? row.minAmount);
    const maxAmount = methodLimit(row.max_amount ?? row.maxAmount);
    const currency = String(row.currency || '').toUpperCase();
    // Missing or malformed limits are not safe to interpret as unlimited.
    if (minAmount === null || maxAmount === null || maxAmount === 0 || minAmount > maxAmount || currency !== 'IDR') {
      return null;
    }
    return {
      paymentType: String(row.payment_type ?? row.type ?? ''),
      displayName: String(row.display_name ?? row.name ?? ''),
      bankCode: String(row.bank_code ?? row.channel_code ?? '').toUpperCase(),
      logoUrl: typeof row.logo_url === 'string' ? row.logo_url : null,
      minAmount,
      maxAmount,
      currency,
    };
  }).filter((row: JsonRecord | null) => {
    if (!row) return false;
    const type = normalize(row.paymentType);
    if (type !== 'qris' && type !== 'va' && type !== 'banktransfer') return false;
    if (type !== 'qris' && !row.bankCode) return false;
    const key = `${type}:${row.bankCode}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function getMethods(): Promise<JsonRecord[]> {
  const payload = await paymentFetch('/api/v1/user/methods');
  return normalizeMethods(payload);
}

function normalize(value: unknown): string {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function text(value: unknown, max = 200): string {
  return String(value ?? '').trim().slice(0, max);
}

const MAX_ORDER_INTEGER = 2_147_483_647;

/** PostgREST normally returns numbers; accept numeric strings but never coerce null/blank. */
function nonNegativeInteger(value: unknown, max = Number.MAX_SAFE_INTEGER): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 && parsed <= max ? parsed : null;
}

function validCustomer(body: JsonRecord) {
  const customer = {
    name: text(body.name, 80),
    email: text(body.email, 160).toLowerCase(),
    phone: text(body.phone, 30),
    address: text(body.address, 500),
    city: text(body.city, 120),
    postal: text(body.postal, 10),
  };
  if (!customer.name || !/^\S+@\S+\.\S+$/.test(customer.email)) {
    throw new HttpError('Nama dan email harus diisi dengan benar.');
  }
  if (!/^[+0-9][0-9\s-]{7,29}$/.test(customer.phone)) {
    throw new HttpError('Nomor telepon/WhatsApp tidak valid.');
  }
  if (!customer.address || !customer.city || !/^\d{5}$/.test(customer.postal)) {
    throw new HttpError('Alamat, kota, dan kode pos harus lengkap.');
  }
  return customer;
}

async function verifiedLines(admin: ReturnType<typeof adminClient>, input: unknown) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 50) {
    throw new HttpError('Keranjang harus berisi 1 sampai 50 item.');
  }
  const requested = new Map<string, JsonRecord>();
  for (const value of input) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new HttpError('Item keranjang tidak valid.');
    }
    const item = value as JsonRecord;
    const productId = text(item.productId, 120);
    const variantId = text(item.variantId, 100);
    const variant = text(item.variant, 100);
    const size = text(item.size, 100);
    const qty = Number(item.qty);
    if (!productId || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new HttpError('Item keranjang tidak valid.');
    }
    const key = JSON.stringify([productId, variantId, normalize(variant), normalize(size)]);
    const previous = requested.get(key);
    if (previous) {
      previous.qty += qty;
      if (previous.qty > 99) throw new HttpError('Quantity per varian maksimal 99.');
    } else requested.set(key, { productId, variantId, variant, size, qty });
  }
  const lines = [...requested.values()];
  const slugs = [...new Set(lines.map((line) => line.productId))];
  const { data: products, error: productError } = await admin
    .from('products')
    .select('id,slug,name,base_price_idr,product_variants(id,color_name,size_name,is_active,price_override_idr,sort_order)')
    .in('slug', slugs)
    .eq('status', 'published');
  if (productError) throw new HttpError('Produk tidak dapat diverifikasi.', 502);
  const variantIds = (products || []).flatMap((product: JsonRecord) =>
    (product.product_variants || []).map((variant: JsonRecord) => variant.id),
  );
  const { data: inventory, error: inventoryError } = variantIds.length
    ? await admin.from('inventory').select('variant_id,quantity_on_hand,quantity_reserved').in('variant_id', variantIds)
    : { data: [], error: null };
  if (inventoryError) throw new HttpError('Inventory tidak dapat diverifikasi.', 502);
  const inventoryById = new Map((inventory || []).map((row: JsonRecord) => [row.variant_id, row]));
  const resolved = new Map<string, JsonRecord>();

  // Resolve first, then aggregate by the database variant ID. This prevents
  // mixed legacy/ID payloads from checking stock separately for the same row.
  for (const line of lines) {
    const product = (products || []).find((row: JsonRecord) => row.slug === line.productId);
    if (!product) throw new HttpError(`Produk ${line.productId} tidak tersedia.`);
    const variants = (product.product_variants || []).filter((row: JsonRecord) => row.is_active);
    const colors = new Set(variants.map((row: JsonRecord) => normalize(row.color_name)));
    const variant = variants.find((row: JsonRecord) => {
      const colorMatches = line.variant
        ? normalize(row.color_name) === normalize(line.variant)
        : line.variantId
          ? true
          : normalize(row.color_name) === 'default' || colors.size === 1;
      const idMatches = !line.variantId || row.id === line.variantId;
      return idMatches && colorMatches && normalize(row.size_name) === normalize(line.size);
    });
    if (!variant) throw new HttpError(`Varian ${line.variant} / ${line.size} tidak tersedia.`);
    const unitPrice = nonNegativeInteger(variant.price_override_idr ?? product.base_price_idr, MAX_ORDER_INTEGER);
    if (unitPrice === null) throw new HttpError('Harga produk tidak valid.', 502);
    const key = JSON.stringify([product.id, variant.id]);
    const previous = resolved.get(key);
    if (previous) {
      previous.qty += line.qty;
      if (previous.qty > 99) throw new HttpError('Quantity per varian maksimal 99.');
      previous.lineTotal = unitPrice * previous.qty;
      if (previous.lineTotal > MAX_ORDER_INTEGER) throw new HttpError('Total item melebihi batas pesanan.', 409);
      continue;
    }
    const lineTotal = unitPrice * line.qty;
    if (lineTotal > MAX_ORDER_INTEGER) throw new HttpError('Total item melebihi batas pesanan.', 409);
    resolved.set(key, {
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: variant.id,
      variant: String(variant.color_name || line.variant),
      size: String(variant.size_name || line.size),
      qty: line.qty,
      unitPrice,
      lineTotal,
    });
  }

  const result = [...resolved.values()];
  for (const line of result) {
    const stock = inventoryById.get(line.variantId);
    if (!stock) throw new HttpError(`Stok ${line.productName} (${line.variant}, ${line.size}) belum terverifikasi.`, 409);
    const onHand = nonNegativeInteger(stock.quantity_on_hand);
    const reserved = nonNegativeInteger(stock.quantity_reserved);
    const available = onHand === null || reserved === null ? null : onHand - reserved;
    if (
      onHand === null || reserved === null || available === null ||
      available < line.qty
    ) {
      throw new HttpError(`Stok ${line.productName} (${line.variant}, ${line.size}) tidak mencukupi atau belum valid.`, 409);
    }
  }
  return result;
}

let shippingOriginCache: string | null = null;

async function rajaongkirRequest(path: string, init: RequestInit = {}): Promise<JsonRecord> {
  const key = Deno.env.get('RAJAONGKIR_API_KEY')?.trim() || Deno.env.get('KOMERCE_SHIPPING_API_KEY')?.trim();
  if (!key) throw new HttpError('Konfigurasi RajaOngkir belum lengkap.', 503);
  const headers = new Headers(init.headers);
  headers.set('key', key);
  headers.set('Accept', 'application/json');
  let response: Response;
  try {
    response = await fetch(`${RAJAONGKIR_URL}${path}`, {
      ...init,
      headers,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new HttpError('RajaOngkir tidak dapat dihubungi.', 502);
  }
  const payload = await response.json().catch(() => null) as JsonRecord | null;
  const meta = payload?.meta && typeof payload.meta === 'object' ? payload.meta as JsonRecord : null;
  if (!response.ok || !payload || !meta || Number(meta.code) !== 200 || meta.status === 'error') {
    throw new HttpError(typeof meta?.message === 'string' ? meta.message : 'Ongkir tidak dapat dihitung.', 502);
  }
  return payload;
}

async function resolveShippingOrigin(): Promise<string> {
  if (shippingOriginCache) return shippingOriginCache;
  const explicit = (
    Deno.env.get('SHIPPING_ORIGIN_DESTINATION_ID')?.trim() ||
    Deno.env.get('RAJAONGKIR_ORIGIN_ID')?.trim() ||
    ''
  );
  if (/^\d+$/.test(explicit)) {
    shippingOriginCache = explicit;
    return shippingOriginCache;
  }
  const search = Deno.env.get('SHIPPING_ORIGIN_SEARCH')?.trim() || 'Semarang';
  const payload = await rajaongkirRequest(
    `/destination/domestic-destination?search=${encodeURIComponent(search)}&limit=10&offset=0`,
  );
  const rows = Array.isArray(payload.data) ? payload.data as JsonRecord[] : [];
  const match = rows.find((row) => String(row.city_name || '').toUpperCase().includes(search.toUpperCase())) || rows[0];
  const id = match?.id === null || match?.id === undefined ? '' : text(match.id, 20);
  if (!/^\d+$/.test(id)) throw new HttpError('Kota asal pengiriman belum dikonfigurasi.', 503);
  shippingOriginCache = id;
  return shippingOriginCache;
}

async function shippingQuote(body: JsonRecord, weight: number) {
  const destination = text(body.destination, 20);
  const courier = text(body.courier, 10).toLowerCase();
  const service = text(body.service, 100);
  if (!/^\d+$/.test(destination)) throw new HttpError('Tujuan pengiriman tidak valid.');
  if (!Number.isInteger(weight) || weight < 1 || weight > 100000) throw new HttpError('Berat paket tidak valid.');
  if (!COURIERS.has(courier)) throw new HttpError('Kurir harus JNE, POS, atau TIKI.');
  const origin = await resolveShippingOrigin();
  const form = new URLSearchParams({
    origin,
    destination,
    weight: String(weight),
    courier,
    price: 'lowest',
  });
  const payload = await rajaongkirRequest('/calculate/domestic-cost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const results = Array.isArray(payload.data) ? payload.data as JsonRecord[] : [];
  const quotes: JsonRecord[] = [];
  for (const row of results) {
    if (!row || typeof row !== 'object') continue;
    const cost = nonNegativeInteger(row.cost, MAX_ORDER_INTEGER);
    if (cost === null) continue;
    const rowCourier = String(row.code || '').toLowerCase();
    if (rowCourier !== courier || !String(row.service || '').trim()) continue;
    quotes.push({
      courier: rowCourier,
      courierName: String(row.name || row.code || courier.toUpperCase()),
      service: String(row.service),
      description: String(row.description || ''),
      cost,
      etd: String(row.etd || ''),
      note: '',
    });
  }
  const quote = quotes.find((row) => normalize(row.service) === normalize(service));
  if (!quote) {
    throw new HttpError('Layanan pengiriman yang dipilih tidak tersedia. Pilih ongkir lagi.', 409);
  }
  return { ...quote, destination: null };
}

function discountFor(totalQty: number): number {
  return totalQty >= 3 ? 20000 : totalQty === 2 ? 10000 : 0;
}

function paymentItems(lines: JsonRecord[], discount: number, quote: JsonRecord): JsonRecord[] {
  let remaining = discount;
  const items: JsonRecord[] = [];
  for (const line of lines) {
    for (let unit = 0; unit < line.qty; unit += 1) {
      const reduction = Math.min(remaining, line.unitPrice);
      remaining -= reduction;
      items.push({
        name: `${line.productName} (${line.variant}, ${line.size})`,
        quantity: 1,
        price: line.unitPrice - reduction,
      });
    }
  }
  if (remaining !== 0) throw new HttpError('Diskon tidak dapat diterapkan pada item.', 502);
  if (quote.cost > 0) {
    items.push({ name: `Ongkos kirim ${quote.courierName} ${quote.service}`, quantity: 1, price: quote.cost });
  }
  return items;
}

function safePaymentUrl(value: unknown, mode: 'sandbox' | 'production'): string | null {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value);
    const allowedHost = mode === 'production' ? 'pay.komerce.id' : 'pay-sandbox.komerce.id';
    if (
      url.protocol === 'https:' && url.hostname === allowedHost &&
      !url.username && !url.password
    ) return url.toString();
  } catch {
    // Ignore malformed provider URLs instead of rendering an unsafe link.
  }
  return null;
}

function scalar(value: unknown): string | number | null {
  return typeof value === 'string' || typeof value === 'number' ? value : null;
}

function normalizePaymentStatus(value: unknown): string | null {
  const status = scalar(value);
  if (status === null || !String(status).trim()) return null;
  const normalized = String(status).trim().toUpperCase();
  if (normalized === 'AWAITING_PAYMENT') return 'PENDING';
  return KNOWN_PAYMENT_STATUSES.has(normalized) ? normalized : null;
}

const PAID_PAYMENT_STATUSES = new Set(['PAID', 'SETTLED', 'SUCCESS', 'COMPLETED', 'CAPTURED']);
const FAILED_PAYMENT_STATUSES = new Set(['FAILED', 'CANCELLED', 'CANCELED', 'REJECTED']);
const REFUNDED_PAYMENT_STATUSES = new Set(['REFUNDED', 'REFUND']);
const FINISHED_PAYMENT_STATUSES = new Set([
  ...PAID_PAYMENT_STATUSES,
  ...FAILED_PAYMENT_STATUSES,
  ...REFUNDED_PAYMENT_STATUSES,
  'EXPIRED',
]);
const KNOWN_PAYMENT_STATUSES = new Set(['PENDING', ...FINISHED_PAYMENT_STATUSES]);

function mergePaymentStatus(current: unknown, incoming: unknown): string {
  const currentStatus = typeof current === 'string' && current.trim()
    ? current.trim().toUpperCase()
    : 'PENDING';
  const incomingStatus = normalizePaymentStatus(incoming);
  if (!incomingStatus) return currentStatus;
  if (typeof current === 'string' && current.trim() && !normalizePaymentStatus(current)) return currentStatus;
  // Refund is completed by the verified return/refund RPC, never by a delayed
  // provider poll or a customer-controlled status request.
  if (REFUNDED_PAYMENT_STATUSES.has(currentStatus)) return currentStatus;
  if (PAID_PAYMENT_STATUSES.has(currentStatus) && !PAID_PAYMENT_STATUSES.has(incomingStatus)) return currentStatus;
  if (FINISHED_PAYMENT_STATUSES.has(currentStatus) && incomingStatus === 'PENDING') return currentStatus;
  return incomingStatus;
}

function paymentDetails(payload: JsonRecord) {
  const rawData = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const data = Array.isArray(rawData) ? rawData[0] || {} : rawData;
  const nested = data?.payment && typeof data.payment === 'object'
    ? data.payment
    : data?.transaction && typeof data.transaction === 'object'
      ? data.transaction
      : {};
  const firstScalar = (keys: string[]): string | number | null => {
    for (const source of [data, nested, payload] as JsonRecord[]) {
      for (const key of keys) {
        const value = scalar(source?.[key]);
        if (value !== null && String(value).trim()) return value;
      }
    }
    return null;
  };
  const paymentToken = scalar(data?.token) ?? scalar(nested?.token) ?? scalar(payload?.token);
  const paymentId = scalar(data?.payment_id)
    ?? scalar(data?.transaction_id)
    ?? scalar(data?.id)
    ?? paymentToken
    ?? scalar(nested?.payment_id)
    ?? scalar(nested?.transaction_id)
    ?? scalar(nested?.id)
    ?? scalar(payload?.payment_id)
    ?? scalar(payload?.transaction_id)
    ?? null;
  const qrString = scalar(data?.qr_string)
    ?? scalar(data?.qris_string)
    ?? scalar(data?.qr_code)
    ?? scalar(data?.qr)
    ?? scalar(nested?.qr_string)
    ?? scalar(nested?.qr_code)
    ?? null;
  const hostedUrl = scalar(data?.payment_url)
    ?? scalar(data?.checkout_url)
    ?? scalar(data?.url)
    ?? scalar(nested?.payment_url)
    ?? scalar(nested?.checkout_url)
    ?? null;
  const mode = Deno.env.get('KOMERCE_API_ENV') === 'production' ? 'production' : 'sandbox';
  const tokenPage = paymentToken !== null && String(paymentToken)
    ? `https://${mode === 'production' ? 'pay.komerce.id' : 'pay-sandbox.komerce.id'}/${encodeURIComponent(String(paymentToken))}`
    : null;
  const paymentUrl = safePaymentUrl(hostedUrl, mode) || safePaymentUrl(tokenPage, mode);
  const rawStatus = data?.payment_status ?? data?.status
    ?? nested?.payment_status ?? nested?.status ?? payload?.payment_status ?? payload?.status;
  const status = normalizePaymentStatus(rawStatus);
  const statusInvalid = rawStatus != null && String(rawStatus).trim() !== '' && status === null;
  const vaNumber = scalar(data?.va_number)
    ?? scalar(data?.virtual_account_number)
    ?? scalar(data?.virtual_account)
    ?? scalar(nested?.va_number)
    ?? scalar(nested?.virtual_account_number)
    ?? scalar(payload?.va_number)
    ?? null;
  const orderIdValue = firstScalar(['order_id', 'merchant_order_id']);
  const orderId = orderIdValue === null ? null : String(orderIdValue).trim();
  const amountValue = firstScalar(['amount', 'total']);
  const parsedAmount = amountValue === null ? null : Number(amountValue);
  const amount = parsedAmount !== null && Number.isSafeInteger(parsedAmount) && parsedAmount >= 0
    ? parsedAmount
    : null;
  const amountInvalid = amountValue !== null && amount === null;
  return {
    data,
    paymentId: paymentId === null ? null : String(paymentId),
    orderId: orderId || null,
    amount,
    amountInvalid,
    qrString: qrString === null ? null : String(qrString),
    paymentUrl,
    status,
    statusInvalid,
    vaNumber: vaNumber === null ? null : String(vaNumber),
  };
}

function validateProviderDetails(
  details: ReturnType<typeof paymentDetails>,
  expected: {
    orderNumber: string;
    paymentId?: string;
    amount: number;
    requireOrderBinding?: boolean;
    previousPaymentData?: JsonRecord;
  },
): void {
  if (details.statusInvalid || details.amountInvalid) {
    throw new HttpError('Payment API mengembalikan data pembayaran yang tidak valid.', 502, true);
  }
  if (details.status && REFUNDED_PAYMENT_STATUSES.has(details.status)) {
    // Refund completion is recorded by the verified admin return/refund RPC.
    // A provider polling response must not bypass that inventory/audit flow.
    throw new HttpError('Status refund hanya dapat dicatat melalui verifikasi retur admin.', 502, true);
  }
  if (details.paymentId && expected.paymentId && details.paymentId !== expected.paymentId) {
    throw new HttpError('Payment API mengembalikan payment_id yang tidak cocok.', 502, true);
  }
  if (details.orderId && details.orderId !== expected.orderNumber) {
    throw new HttpError('Payment API mengembalikan order_id yang tidak cocok.', 502, true);
  }
  if (details.amount !== null && details.amount !== expected.amount) {
    throw new HttpError('Payment API mengembalikan nominal yang tidak cocok.', 502, true);
  }

  const paid = details.status !== null && PAID_PAYMENT_STATUSES.has(details.status);
  const previousPaymentId = scalar(expected.previousPaymentData?.paymentId);
  const previousOrderId = scalar(expected.previousPaymentData?.orderId);
  const previousAmount = nonNegativeInteger(expected.previousPaymentData?.amount, MAX_ORDER_INTEGER);
  const hasVerifiedBinding = expected.paymentId !== undefined
    && previousPaymentId === expected.paymentId
    && previousOrderId === expected.orderNumber
    && previousAmount === expected.amount;
  const completePaidProof = Boolean(
    details.paymentId &&
    (expected.paymentId === undefined || details.paymentId === expected.paymentId) &&
    details.orderId === expected.orderNumber &&
    details.amount !== null
  );
  // A status-only PAID response is not proof of payment. It is acceptable only
  // when the original create response already verified this exact binding.
  if (paid && !completePaidProof && !hasVerifiedBinding) {
    throw new HttpError('Payment API tidak mengembalikan bukti pembayaran yang lengkap.', 502, true);
  }
  // When repairing a missing local payment_id, the status URL alone cannot
  // prove which local order owns the supplier-supplied ID. Require the
  // provider's own order reference and amount instead of trusting the browser.
  const storedBindingCanRepairPaid = paid && hasVerifiedBinding;
  if (expected.requireOrderBinding && !storedBindingCanRepairPaid && (
    details.orderId !== expected.orderNumber ||
    details.amount === null ||
    (expected.paymentId !== undefined && details.paymentId !== expected.paymentId)
  )) {
    throw new HttpError('Payment API tidak dapat mengikat transaksi ke pesanan ini.', 502, true);
  }
}

function safePaymentData(details: ReturnType<typeof paymentDetails>): JsonRecord {
  return {
    paymentId: details.paymentId,
    orderId: details.orderId,
    amount: details.amount,
    qrString: details.qrString,
    paymentUrl: details.paymentUrl,
    vaNumber: details.vaNumber,
    status: details.status,
  };
}

async function createPayment(req: Request, admin: ReturnType<typeof adminClient>) {
  const user = await optionalUser(req, admin);
  const body = await req.json().catch(() => ({})) as JsonRecord;
  const customer = validCustomer(body);
  if (!/^\d{5}$/.test(customer.postal)) throw new HttpError('Kode pos alamat harus lima digit.', 400);
  const lines = await verifiedLines(admin, body.items);
  const weight = Number(body.weight);
  const quote = await shippingQuote(body, weight);
  const totalQty = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  if (!Number.isSafeInteger(subtotal) || subtotal > MAX_ORDER_INTEGER) {
    throw new HttpError('Subtotal pesanan melebihi batas yang didukung.', 409);
  }
  const discount = Math.min(discountFor(totalQty), subtotal);
  const amount = subtotal - discount + quote.cost;
  if (!Number.isSafeInteger(amount) || amount > MAX_ORDER_INTEGER) {
    throw new HttpError('Total pesanan melebihi batas yang didukung.', 409);
  }
  const paymentItemRows = paymentItems(lines, discount, quote);
  const providerTotal = paymentItemRows.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (!Number.isSafeInteger(providerTotal) || providerTotal !== amount) {
    throw new HttpError('Nominal item tidak cocok dengan total pesanan.', 502);
  }
  const requestedType = text(body.paymentType, 30).toLowerCase();
  const isQris = requestedType === 'qris';
  const isVa = requestedType === 'va' || requestedType === 'bank_transfer' || requestedType === 'banktransfer';
  if (!isQris && !isVa) throw new HttpError('Pilih QRIS atau virtual account.');
  const channelCode = text(body.channelCode, 30).toUpperCase();
  if (isVa && !channelCode) throw new HttpError('Pilih bank untuk virtual account.');
  const methods = await getMethods();
  const method = methods.find((row) => {
    const type = normalize(row.paymentType);
    return isQris
      ? type === 'qris'
      : (type === 'va' || type === 'banktransfer') && row.bankCode === channelCode;
  });
  if (!method) throw new HttpError('Metode pembayaran yang dipilih tidak tersedia.', 409);
  if (!Number.isInteger(amount) || amount <= 0) throw new HttpError('Nominal pembayaran tidak valid.', 409);
  if ((method.minAmount > 0 && amount < method.minAmount) || (method.maxAmount > 0 && amount > method.maxAmount)) {
    throw new HttpError(`Nominal pembayaran tidak berada dalam batas metode ini: ${method.minAmount || 0} sampai ${method.maxAmount || 'tidak terbatas'}.`, 409);
  }
  const orderNumber = `LCP-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const guestAccessToken = user ? null : newGuestToken();
  const destination = quote.destination || {};
  const order = {
    order_number: orderNumber,
    user_id: user?.id || null,
    access_token_hash: guestAccessToken ? await hashGuestToken(guestAccessToken) : null,
    customer_name: customer.name,
    email: customer.email,
    phone: customer.phone,
    address: customer.address,
    city: String(destination.city_name || customer.city),
    postal_code: String(destination.postal_code || customer.postal),
    destination_city_id: text(body.destination, 20),
    courier: quote.courier,
    courier_service: quote.service,
    shipping_cost: quote.cost,
    shipping_etd: quote.etd || null,
    subtotal,
    discount,
    total: amount,
    payment_provider: 'komerce',
    payment_type: isQris ? 'qris' : 'bank_transfer',
    payment_channel_code: isQris ? null : channelCode,
    payment_status: 'PENDING',
    // The database reserves stock atomically when checkout items are inserted.
    reservation_required: true,
  };
  const { data: inserted, error: insertError } = await admin.from('orders').insert(order).select('id').single();
  if (insertError || !inserted) throw new HttpError('Pesanan tidak dapat disimpan.', 502);
  const { error: itemsError } = await admin.from('order_items').insert(lines.map((line) => ({
    order_id: inserted.id,
    product_id: line.productId,
    product_slug: line.productSlug,
    product_name: line.productName,
    variant_id: line.variantId,
    variant: line.variant,
    size: line.size,
    quantity: line.qty,
    unit_price: line.unitPrice,
    line_total: line.lineTotal,
  })));
  if (itemsError) {
    await admin.from('orders').update({ payment_status: 'FAILED', updated_at: new Date().toISOString() }).eq('id', inserted.id);
    throw new HttpError('Item pesanan tidak dapat disimpan.', 502);
  }
  const payload: JsonRecord = {
    order_id: orderNumber,
    payment_type: isQris ? 'qris' : 'bank_transfer',
    amount,
    customer: { name: customer.name, email: customer.email, phone: customer.phone },
    items: paymentItemRows,
  };
  if (isVa) {
    payload.channel_code = channelCode;
    payload.expiry_duration = 3600;
  }
  let provider: JsonRecord;
  try {
    provider = await paymentFetch('/api/v1/user/payment/create', { method: 'POST', body: JSON.stringify(payload) });
  } catch (cause) {
    if (cause instanceof HttpError && cause.reconcile) {
      // A lost response is not proof that the provider rejected the transaction.
      throw new HttpError(`Pesanan ${orderNumber} dibuat, tetapi konfirmasi payment API hilang. Pesanan perlu direkonsiliasi admin.`, 502);
    }
    await admin.from('orders').update({ payment_status: 'FAILED', updated_at: new Date().toISOString() }).eq('id', inserted.id);
    throw cause;
  }
  const details = paymentDetails(provider);
  if (details.statusInvalid) {
    throw new HttpError('Provider mengembalikan status pembayaran yang tidak dikenal.', 502, true);
  }
  validateProviderDetails(details, { orderNumber, amount });
  if (!details.paymentId) {
    // A provider transaction may exist even when its response is incomplete.
    // Keep it pending for reconciliation rather than falsely marking it paid/failed.
    throw new HttpError(`Provider tidak mengembalikan payment_id. Pesanan ${orderNumber} perlu direkonsiliasi admin.`, 502);
  }
  const paymentStatus = details.status || 'PENDING';
  const { error: updateError } = await admin.from('orders').update({
    payment_id: details.paymentId,
    payment_status: paymentStatus,
    payment_qr_string: details.qrString,
    payment_url: details.paymentUrl,
    payment_data: safePaymentData(details),
    updated_at: new Date().toISOString(),
  }).eq('id', inserted.id);
  // Do not mark a possibly-created provider transaction as failed when only
  // the local status update failed; the order remains pending for reconciliation.
  if (updateError) throw new HttpError('Transaksi dibuat tetapi status pesanan gagal disimpan. Hubungi admin.', 502);
  return json({
    orderNumber,
    accessToken: guestAccessToken,
    paymentId: details.paymentId,
    qrString: details.qrString,
    paymentUrl: details.paymentUrl,
    status: paymentStatus,
    vaNumber: details.vaNumber,
    amount,
    shipping: quote,
    mode: Deno.env.get('KOMERCE_API_ENV') === 'production' ? 'production' : 'sandbox',
  });
}

async function paymentStatus(req: Request, admin: ReturnType<typeof adminClient>) {
  const user = await optionalUser(req, admin);
  const body = await req.json().catch(() => ({})) as JsonRecord;
  const orderNumber = text(body.orderNumber, 100);
  const accessToken = text(body.accessToken, 200);
  const requestedPaymentId = text(body.paymentId, 200);
  if (!orderNumber) throw new HttpError('Nomor pesanan tidak valid.');
  if (!user && !accessToken) throw new HttpError('Token akses pesanan tamu tidak tersedia.', 401);

  let order: JsonRecord | null = null;
  const orderColumns = 'id,user_id,order_number,total,payment_id,payment_status,payment_data';
  if (user) {
    const { data, error } = await admin.from('orders').select(orderColumns).eq('order_number', orderNumber).eq('user_id', user.id).maybeSingle();
    if (error) throw new HttpError('Pesanan tidak dapat dibaca.', 502);
    order = data;
  }
  // A guest can resume status after signing in, but only with the original token.
  if (!order && accessToken) {
    const { data, error } = await admin.from('orders').select(orderColumns).eq('order_number', orderNumber).eq('access_token_hash', await hashGuestToken(accessToken)).maybeSingle();
    if (error) throw new HttpError('Pesanan tidak dapat dibaca.', 502);
    order = data;
  }
  if (!order) throw new HttpError('Pesanan tidak ditemukan atau token tidak valid.', 404);
  const storedPaymentId = order.payment_id === null || order.payment_id === undefined
    ? null
    : String(order.payment_id);
  if (storedPaymentId && requestedPaymentId && requestedPaymentId !== storedPaymentId) {
    throw new HttpError('Payment ID yang dikirim tidak cocok dengan pesanan.', 409);
  }
  const paymentId = storedPaymentId || requestedPaymentId || null;
  if (!paymentId) {
    // The documented status endpoint requires payment_id. Do not invent an
    // order_id lookup or present an unverified local paid state as provider proof.
    const localStatus = normalizePaymentStatus(order.payment_status);
    const terminalWithoutPaymentId = localStatus && (
      FAILED_PAYMENT_STATUSES.has(localStatus) ||
      REFUNDED_PAYMENT_STATUSES.has(localStatus) ||
      localStatus === 'EXPIRED'
    ) ? localStatus : null;
    return json({
      orderNumber,
      status: terminalWithoutPaymentId || 'PENDING',
      paymentId: null,
      reconciliationRequired: terminalWithoutPaymentId === null,
    });
  }
  const expectedAmount = nonNegativeInteger(order.total, MAX_ORDER_INTEGER);
  if (expectedAmount === null) throw new HttpError('Total pesanan tidak valid untuk rekonsiliasi.', 502);
  const provider = await paymentFetch(`/api/v1/user/payment/status/${encodeURIComponent(paymentId)}`);
  const details = paymentDetails(provider);
  if (details.statusInvalid) {
    throw new HttpError('Provider mengembalikan status pembayaran yang tidak dikenal.', 502, true);
  }
  if (!details.status) {
    throw new HttpError('Payment API tidak mengembalikan status pembayaran.', 502, true);
  }
  const previousData = order.payment_data && typeof order.payment_data === 'object' && !Array.isArray(order.payment_data)
    ? order.payment_data as JsonRecord
    : {};
  validateProviderDetails(details, {
    orderNumber,
    paymentId,
    amount: expectedAmount,
    // A browser-supplied ID can repair a missing local ID when the provider
    // response explicitly binds it, or when a stored verified create binding
    // authorizes a sparse paid response.
    requireOrderBinding: !storedPaymentId,
    previousPaymentData: previousData,
  });
  const status = mergePaymentStatus(order.payment_status, details.status);
  const update: JsonRecord = {
    payment_status: status,
    payment_data: {
      ...previousData,
      paymentId: details.paymentId || paymentId,
      orderId: details.orderId || previousData.orderId || null,
      amount: details.amount ?? previousData.amount ?? null,
      qrString: details.qrString || previousData.qrString || null,
      paymentUrl: details.paymentUrl || previousData.paymentUrl || null,
      vaNumber: details.vaNumber || previousData.vaNumber || null,
      status,
    },
    updated_at: new Date().toISOString(),
  };
  if (!storedPaymentId) update.payment_id = paymentId;
  if (details.qrString) update.payment_qr_string = details.qrString;
  if (details.paymentUrl) update.payment_url = details.paymentUrl;
  const { error: updateError } = await admin.from('orders').update(update).eq('id', order.id);
  if (updateError) throw new HttpError('Status pembayaran tidak dapat disimpan.', 502);
  // Never forward the raw provider payload to the browser.
  return json({ orderNumber, status, paymentId });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    if (req.method !== 'POST') return json({ error: 'Method tidak didukung.' }, 405);
    const body = await req.clone().json().catch(() => ({})) as JsonRecord;
    const action = text(body.action, 30).toLowerCase();
    if (action === 'methods') return json({ methods: await getMethods(), mode: Deno.env.get('KOMERCE_API_ENV') === 'production' ? 'production' : 'sandbox' });
    const admin = adminClient();
    if (action === 'create') return await createPayment(req, admin);
    if (action === 'status') return await paymentStatus(req, admin);
    return json({ error: 'Action tidak dikenal.' }, 404);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'Terjadi kesalahan server.';
    const status = cause instanceof HttpError ? cause.status : 502;
    return json({ error: message }, status);
  }
});
