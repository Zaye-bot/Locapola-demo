export type JsonRecord = Record<string, any>;

export class HttpError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export const PAID_PAYMENT_STATUSES = new Set([
  'PAID',
  'SETTLED',
  'SUCCESS',
  'COMPLETED',
  'CAPTURED',
]);
export const FAILED_PAYMENT_STATUSES = new Set([
  'FAILED',
  'CANCELLED',
  'CANCELED',
  'REJECTED',
]);
export const REFUNDED_PAYMENT_STATUSES = new Set(['REFUNDED', 'REFUND']);
export const FINISHED_PAYMENT_STATUSES = new Set([
  ...PAID_PAYMENT_STATUSES,
  ...FAILED_PAYMENT_STATUSES,
  ...REFUNDED_PAYMENT_STATUSES,
  'EXPIRED',
]);
const KNOWN_PAYMENT_STATUSES = new Set(['PENDING', ...FINISHED_PAYMENT_STATUSES]);

export function normalize(value: unknown): string {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function text(value: unknown, max = 200): string {
  return String(value ?? '').trim().slice(0, max);
}

export function validCustomer(body: JsonRecord) {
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

/** Match the exact color/size row; only an omitted color may use the sole/default color. */
export function findMatchingVariant(
  variants: JsonRecord[],
  line: { variant: string; size: string; variantId?: string },
) {
  const colors = new Set(variants.map((row) => normalize(row.color_name)));
  return variants.find((row) => {
    const colorMatches = line.variant
      ? normalize(row.color_name) === normalize(line.variant)
      : line.variantId
        ? true
        : normalize(row.color_name) === 'default' || colors.size === 1;
    const idMatches = !line.variantId || row.id === line.variantId;
    return idMatches && colorMatches && normalize(row.size_name) === normalize(line.size);
  });
}

export function discountFor(totalQty: number): number {
  return totalQty >= 3 ? 20000 : totalQty === 2 ? 10000 : 0;
}

export function paymentItems(lines: JsonRecord[], discount: number, quote: JsonRecord): JsonRecord[] {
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

export function safePaymentUrl(value: unknown, mode: 'sandbox' | 'production'): string | null {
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

export function normalizePaymentStatus(value: unknown): string | null {
  const status = scalar(value);
  if (status === null || !String(status).trim()) return null;
  const normalized = String(status).trim().toUpperCase();
  if (normalized === 'AWAITING_PAYMENT') return 'PENDING';
  return KNOWN_PAYMENT_STATUSES.has(normalized) ? normalized : null;
}

export function isPaidPaymentStatus(value: unknown): boolean {
  const status = normalizePaymentStatus(value);
  return status !== null && PAID_PAYMENT_STATUSES.has(status);
}

export function isFinishedPaymentStatus(value: unknown): boolean {
  const status = normalizePaymentStatus(value);
  return status !== null && FINISHED_PAYMENT_STATUSES.has(status);
}

/** A paid order must never be regressed by a delayed or malformed provider response. */
export function mergePaymentStatus(current: unknown, incoming: unknown): string {
  const currentStatus = typeof current === 'string' && current.trim()
    ? current.trim().toUpperCase()
    : 'PENDING';
  const incomingStatus = normalizePaymentStatus(incoming);
  if (!incomingStatus) return currentStatus;
  if (typeof current === 'string' && current.trim() && !normalizePaymentStatus(current)) return currentStatus;
  // Refund completion belongs to the verified return/refund RPC, not polling.
  if (REFUNDED_PAYMENT_STATUSES.has(currentStatus)) return currentStatus;
  if (PAID_PAYMENT_STATUSES.has(currentStatus) && !PAID_PAYMENT_STATUSES.has(incomingStatus)) {
    return currentStatus;
  }
  if (FINISHED_PAYMENT_STATUSES.has(currentStatus) && incomingStatus === 'PENDING') {
    return currentStatus;
  }
  return incomingStatus;
}

export function paymentDetails(payload: JsonRecord, mode: 'sandbox' | 'production') {
  const rawData = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const data = Array.isArray(rawData) ? rawData[0] || {} : rawData;
  const nested = data?.payment && typeof data.payment === 'object'
    ? data.payment
    : data?.transaction && typeof data.transaction === 'object'
      ? data.transaction
      : {};
  const paymentToken = scalar(data?.token) ?? scalar(nested?.token);
  const paymentId = scalar(data?.payment_id)
    ?? scalar(data?.transaction_id)
    ?? scalar(data?.id)
    ?? paymentToken
    ?? scalar(nested?.payment_id)
    ?? scalar(nested?.transaction_id)
    ?? scalar(nested?.id)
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
  const tokenPage = paymentToken !== null && String(paymentToken)
    ? `https://${mode === 'production' ? 'pay.komerce.id' : 'pay-sandbox.komerce.id'}/${encodeURIComponent(String(paymentToken))}`
    : null;
  const paymentUrl = safePaymentUrl(hostedUrl, mode) || safePaymentUrl(tokenPage, mode);
  const rawStatus = data?.payment_status ?? data?.status
    ?? nested?.payment_status ?? nested?.status;
  const status = normalizePaymentStatus(rawStatus);
  const statusInvalid = rawStatus != null && String(rawStatus).trim() !== '' && status === null;
  const vaNumber = scalar(data?.va_number)
    ?? scalar(data?.virtual_account_number)
    ?? scalar(data?.virtual_account)
    ?? scalar(nested?.va_number)
    ?? scalar(nested?.virtual_account_number)
    ?? null;
  // Do not return the raw provider payload to the browser; it may contain internals.
  return {
    paymentId: paymentId === null ? null : String(paymentId),
    qrString: qrString === null ? null : String(qrString),
    paymentUrl,
    status,
    statusInvalid,
    vaNumber: vaNumber === null ? null : String(vaNumber),
  };
}

export function normalizeMethods(payload: JsonRecord): JsonRecord[] {
  const rows = Array.isArray(payload.data) ? payload.data : Array.isArray(payload.methods) ? payload.methods : [];
  const seen = new Set<string>();
  return rows.filter((row) => row && typeof row === 'object').map((row: JsonRecord) => {
    const minAmount = Number(row.min_amount ?? row.minAmount ?? 0);
    const maxAmount = Number(row.max_amount ?? row.maxAmount ?? 0);
    const logoUrl = row.logo_url ?? row.logoUrl;
    return {
      paymentType: String(row.payment_type ?? row.paymentType ?? row.type ?? ''),
      displayName: String(row.display_name ?? row.displayName ?? row.name ?? ''),
      bankCode: String(row.bank_code ?? row.bankCode ?? row.channel_code ?? row.channelCode ?? '').toUpperCase(),
      logoUrl: typeof logoUrl === 'string' ? logoUrl : null,
      minAmount: Number.isFinite(minAmount) && minAmount >= 0 ? minAmount : 0,
      maxAmount: Number.isFinite(maxAmount) && maxAmount >= 0 ? maxAmount : 0,
      currency: String(row.currency || 'IDR'),
    };
  }).filter((row: JsonRecord) => {
    const type = normalize(row.paymentType);
    if (type !== 'qris' && type !== 'va' && type !== 'banktransfer') return false;
    if (type !== 'qris' && !row.bankCode) return false;
    const key = `${type}:${row.bankCode}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Convert upstream failures to a safe 502 instead of trusting an HTTP-200 error body. */
export function paymentProviderError(payload: JsonRecord, responseOk: boolean): { message: string; status: number } | null {
  const rawMetaCode = payload?.meta?.code;
  const metaCode = rawMetaCode == null ? null : Number(rawMetaCode);
  const invalidMetaCode = metaCode !== null && (!Number.isFinite(metaCode) || (metaCode !== 200 && metaCode !== 201));
  const providerStatus = String(payload?.meta?.status || '').toLowerCase();
  const providerFailed = providerStatus === 'error'
    || providerStatus === 'failed'
    || payload?.meta?.success === false
    || payload?.meta?.success === 'false'
    || payload?.error != null;
  if (responseOk && !providerFailed && !invalidMetaCode) return null;
  return { message: 'Payment API menolak request.', status: 502 };
}
