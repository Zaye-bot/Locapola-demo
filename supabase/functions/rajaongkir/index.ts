const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const STARTER_URL = 'https://api.rajaongkir.com/starter';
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
  return Deno.env.get('RAJAONGKIR_API_KEY')?.trim() || null;
}

async function rajaongkirFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const key = apiKey();
  if (!key) throw new Error('RAJAONGKIR_API_KEY belum dikonfigurasi.');
  const headers = new Headers(init.headers);
  headers.set('key', key);
  headers.set('Accept', 'application/json');
  return fetch(`${STARTER_URL}${path}`, { ...init, headers, signal: AbortSignal.timeout(15000) });
}

async function readJson(response: Response): Promise<JsonRecord> {
  const text = await response.text();
  try {
    const value = JSON.parse(text) as JsonRecord;
    return value && typeof value === 'object' ? value : {};
  } catch {
    throw new Error('RajaOngkir mengembalikan response yang tidak valid.');
  }
}

function providerError(payload: JsonRecord): string | null {
  const status = payload.rajaongkir as JsonRecord | undefined;
  const meta = status?.status as JsonRecord | undefined;
  const code = Number(meta?.code);
  if (!Number.isInteger(code)) return 'RajaOngkir mengembalikan status yang tidak valid.';
  if (code !== 200) return String(meta?.description || 'Request RajaOngkir gagal.');
  return null;
}

function normalizeCity(row: JsonRecord): JsonRecord {
  return {
    id: String(row.city_id ?? row.id ?? ''),
    provinceId: String(row.province_id ?? ''),
    province: String(row.province ?? ''),
    type: String(row.type ?? ''),
    name: String(row.city_name ?? row.name ?? ''),
    postalCode: String(row.postal_code ?? ''),
  };
}

async function listProvinces(): Promise<Response> {
  const response = await rajaongkirFetch('/province');
  const payload = await readJson(response);
  const providerMessage = providerError(payload);
  if (!response.ok || providerMessage) return error(providerMessage || 'RajaOngkir tidak dapat dihubungi.', 502);
  const envelope = payload.rajaongkir as JsonRecord | undefined;
  if (!Array.isArray(envelope?.results)) return error('RajaOngkir mengembalikan daftar provinsi yang tidak valid.', 502);
  const rows = envelope.results;
  return json({
    provinces: rows.map((row) => ({
      id: String(row.province_id ?? row.id ?? ''),
      name: String(row.province ?? row.name ?? ''),
    })),
  });
}

async function listCities(url: URL, body: JsonRecord): Promise<Response> {
  const province = url.searchParams.get('province')?.trim() || String(body.province ?? '').trim();
  const id = url.searchParams.get('id')?.trim() || String(body.id ?? '').trim();
  if ((province && !/^\d+$/.test(province)) || (id && !/^\d+$/.test(id))) {
    return error('ID provinsi atau kota tidak valid.');
  }
  const query = new URLSearchParams();
  if (province) query.set('province', province);
  if (id) query.set('id', id);
  const response = await rajaongkirFetch(`/city?${query.toString()}`);
  const payload = await readJson(response);
  const providerMessage = providerError(payload);
  if (!response.ok || providerMessage) return error(providerMessage || 'RajaOngkir tidak dapat dihubungi.', 502);
  const envelope = payload.rajaongkir as JsonRecord | undefined;
  if (!Array.isArray(envelope?.results)) return error('RajaOngkir mengembalikan daftar kota yang tidak valid.', 502);
  const rows = envelope.results;
  return json({ cities: rows.map(normalizeCity) });
}

async function shippingCost(body: JsonRecord): Promise<Response> {
  const destination = String(body.destination ?? '').trim();
  const weight = Number(body.weight);
  const courier = String(body.courier ?? '').trim().toLowerCase();
  if (!/^\d+$/.test(destination)) return error('Pilih kota/kabupaten tujuan yang valid.');
  if (!Number.isInteger(weight) || weight < 1 || weight > 100000) {
    return error('Berat paket harus berupa bilangan bulat antara 1 sampai 100.000 gram.');
  }
  if (!COURIERS.has(courier)) return error('Kurir harus JNE, POS, atau TIKI.');
  const origin = Deno.env.get('SHIPPING_ORIGIN_CITY_ID')?.trim();
  if (!origin || !/^\d+$/.test(origin)) {
    return error('Asal pengiriman belum dikonfigurasi.', 503);
  }
  const form = new URLSearchParams({
    origin,
    destination,
    weight: String(weight),
    courier,
  });
  const response = await rajaongkirFetch('/cost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const payload = await readJson(response);
  const providerMessage = providerError(payload);
  if (!response.ok || providerMessage) return error(providerMessage || 'RajaOngkir tidak dapat dihubungi.', 502);
  const envelope = payload.rajaongkir as JsonRecord | undefined;
  if (!Array.isArray(envelope?.results)) return error('RajaOngkir mengembalikan response ongkir yang tidak valid.', 502);
  const results = envelope.results;
  const costs: JsonRecord[] = [];
  for (const result of results) {
    if (!result || typeof result !== 'object') continue;
    const row = result as JsonRecord;
    const serviceRows = Array.isArray(row.costs) ? row.costs : [];
    for (const service of serviceRows) {
      if (!service || typeof service !== 'object') continue;
      const item = service as JsonRecord;
      const detail = Array.isArray(item.cost) ? (item.cost[0] as JsonRecord | undefined) : undefined;
      const cost = nonNegativeInteger(detail?.value);
      const rowCourier = String(item.code ?? '').toLowerCase();
      if (
        !detail || cost === null || rowCourier !== courier ||
        !String(item.service ?? '').trim()
      ) continue;
      costs.push({
        courier: rowCourier,
        courierName: String(item.name ?? item.code ?? courier.toUpperCase()),
        service: String(item.service),
        description: String(item.description ?? ''),
        cost,
        etd: String(detail.etd ?? ''),
        note: String(detail.note ?? ''),
      });
    }
  }
  return json({
    origin: envelope?.origin_details ?? null,
    destination: envelope?.destination_details ?? null,
    costs,
  });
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
    if (action === 'cities') return await listCities(url, body);
    if (action === 'cost' && req.method === 'POST') return await shippingCost(body);
    return error('Action tidak dikenal. Gunakan cities atau cost.', 404);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'Terjadi kesalahan server.';
    // Do not return provider response bodies or credentials to the browser.
    return error(message, 502);
  }
});
