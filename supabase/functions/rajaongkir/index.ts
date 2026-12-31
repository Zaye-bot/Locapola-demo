const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const BASE_URL = 'https://rajaongkir.komerce.id/api/v1';
const COURIERS = new Set(['jne', 'pos', 'tiki']);
const MAX_ORDER_INTEGER = 2_147_483_647;

function nonNegativeInteger(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 && parsed <= MAX_ORDER_INTEGER ? parsed : null;
}

type JsonRecord = Record<string, unknown>;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function error(message: string, status = 400): Response {
  return json({ error: message }, status);
}

function apiKey(): string | null {
  return (
    Deno.env.get('RAJAONGKIR_API_KEY')?.trim() ||
    Deno.env.get('KOMERCE_SHIPPING_API_KEY')?.trim() ||
    null
  );
}

class ProviderError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

async function rajaongkirFetch(path: string, init: RequestInit = {}): Promise<JsonRecord> {
  const key = apiKey();
  if (!key) throw new ProviderError('RAJAONGKIR_API_KEY belum dikonfigurasi.', 503);
  const headers = new Headers(init.headers);
  headers.set('key', key);
  headers.set('Accept', 'application/json');
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...init, headers, signal: AbortSignal.timeout(15000) });
  } catch {
    throw new ProviderError('RajaOngkir tidak dapat dihubungi.', 502);
  }
  const text = await response.text();
  let payload: JsonRecord;
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid');
    payload = parsed as JsonRecord;
  } catch {
    throw new ProviderError('RajaOngkir mengembalikan response yang tidak valid.', 502);
  }
  const meta = payload.meta && typeof payload.meta === 'object' ? (payload.meta as JsonRecord) : null;
  const metaCode = meta ? Number(meta.code) : NaN;
  if (!response.ok || !meta || metaCode !== 200 || meta.status === 'error') {
    const message = typeof meta?.message === 'string' ? meta.message : null;
    const status = response.status === 401 || response.status === 403 ? 502 : 502;
    throw new ProviderError(message || 'RajaOngkir menolak permintaan.', status);
  }
  return payload;
}

function dataRows(payload: JsonRecord): JsonRecord[] {
  return Array.isArray(payload.data) ? (payload.data as JsonRecord[]).filter(
    (row) => row && typeof row === 'object' && !Array.isArray(row),
  ) : [];
}

async function searchDestinations(query: string, limit = 10): Promise<JsonRecord[]> {
  const payload = await rajaongkirFetch(
    `/destination/domestic-destination?search=${encodeURIComponent(query)}&limit=${limit}&offset=0`,
  );
  return dataRows(payload).map((row) => ({
    id: String(row.id ?? ''),
    label: String(row.label ?? [row.subdistrict_name, row.district_name, row.city_name, row.province_name, row.zip_code].filter(Boolean).join(', ')),
    subdistrict: String(row.subdistrict_name ?? ''),
    district: String(row.district_name ?? ''),
    city: String(row.city_name ?? ''),
    province: String(row.province_name ?? ''),
    postalCode: String(row.zip_code ?? ''),
  })).filter((row) => row.id && row.label);
}

let originCache: string | null = null;

async function resolveOriginId(): Promise<string> {
  if (originCache) return originCache;
  const explicit = (
    Deno.env.get('SHIPPING_ORIGIN_DESTINATION_ID')?.trim() ||
    Deno.env.get('RAJAONGKIR_ORIGIN_ID')?.trim() ||
    ''
  );
  if (/^\d+$/.test(explicit)) {
    originCache = explicit;
    return originCache;
  }
  const search = Deno.env.get('SHIPPING_ORIGIN_SEARCH')?.trim() || 'Semarang';
  const rows = await searchDestinations(search, 10);
  const match = rows.find((row) => String(row.city).toUpperCase().includes(search.toUpperCase())) || rows[0];
  if (!match) throw new ProviderError('Kota asal pengiriman tidak ditemukan di RajaOngkir.', 502);
  originCache = match.id;
  return originCache;
}

async function listProvinces(): Promise<Response> {
  const payload = await rajaongkirFetch('/destination/province');
  const rows = dataRows(payload);
  return json({
    provinces: rows.map((row) => ({
      id: String(row.id ?? ''),
      name: String(row.name ?? ''),
    })).filter((row) => row.id && row.name),
  });
}

async function listCities(body: JsonRecord): Promise<Response> {
  const province = String(body.province ?? '').trim();
  if (!/^\d+$/.test(province)) return error('ID provinsi tidak valid.');
  const payload = await rajaongkirFetch(`/destination/city/${province}`);
  const rows = dataRows(payload);
  return json({
    cities: rows.map((row) => ({
      id: String(row.id ?? ''),
      provinceId: province,
      province: '',
      type: 'Kota',
      name: String(row.name ?? ''),
      postalCode: '',
    })).filter((row) => row.id && row.name),
  });
}

async function shippingCost(body: JsonRecord): Promise<Response> {
  const destination = String(body.destination ?? '').trim();
  const weight = Number(body.weight);
  const courier = String(body.courier ?? '').trim().toLowerCase();
  if (!/^\d+$/.test(destination)) return error('Pilih kecamatan/kota tujuan yang valid.');
  if (!Number.isInteger(weight) || weight < 1 || weight > 100000) {
    return error('Berat paket harus berupa bilangan bulat antara 1 sampai 100.000 gram.');
  }
  if (!COURIERS.has(courier)) return error('Kurir harus JNE, POS, atau TIKI.');
  const origin = await resolveOriginId();
  const form = new URLSearchParams({
    origin,
    destination,
    weight: String(weight),
    courier,
    price: 'lowest',
  });
  let payload: JsonRecord;
  try {
    payload = await rajaongkirFetch('/calculate/domestic-cost', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
  } catch (cause) {
    // Some couriers are not available for every lane; show an empty list, not an error.
    if (cause instanceof ProviderError && /not found/i.test(cause.message)) {
      return json({ origin: null, destination: null, costs: [] });
    }
    throw cause;
  }
  const rows = dataRows(payload);
  const costs: JsonRecord[] = [];
  for (const row of rows) {
    const cost = nonNegativeInteger(row.cost);
    const rowCourier = String(row.code ?? '').toLowerCase();
    const service = String(row.service ?? '').trim();
    if (cost === null || !service || rowCourier !== courier) continue;
    costs.push({
      courier: rowCourier,
      courierName: String(row.name ?? row.code ?? courier.toUpperCase()),
      service,
      description: String(row.description ?? ''),
      cost,
      etd: String(row.etd ?? ''),
      note: '',
    });
  }
  return json({ origin: null, destination: null, costs });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const url = new URL(req.url);
    let body: JsonRecord = {};
    if (req.method === 'POST') {
      const text = await req.text();
      if (text) {
        const parsed = JSON.parse(text) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return error('Body harus berupa object JSON.');
        body = parsed as JsonRecord;
      }
    }
    const action = String(url.searchParams.get('action') || body.action || 'cities').toLowerCase();
    if (action === 'provinces') return await listProvinces();
    if (action === 'cities') return await listCities(body);
    if (action === 'search') {
      const query = String(body.search ?? url.searchParams.get('search') ?? '').trim();
      if (query.length < 3) return json({ destinations: [] });
      const destinations = await searchDestinations(query.slice(0, 80), 10);
      return json({ destinations });
    }
    if (action === 'cost' && req.method === 'POST') return await shippingCost(body);
    return error('Action tidak dikenal. Gunakan provinces, cities, search, atau cost.', 404);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'Terjadi kesalahan server.';
    const status = cause instanceof ProviderError ? cause.status : 502;
    // Do not return provider response bodies or credentials to the browser.
    return error(message, status);
  }
});
