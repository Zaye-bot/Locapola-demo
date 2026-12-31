const BASE_URL = (process.env.KOMERCE_SHIPPING_BASE_URL || 'https://rajaongkir.komerce.id').replace(/\/$/, '') + '/api/v1';
const API_KEY = (process.env.KOMERCE_SHIPPING_API_KEY || process.env.RAJAONGKIR_API_KEY || '').trim();
const ORIGIN_ID = (process.env.SHIPPING_ORIGIN_DESTINATION_ID || process.env.KOMERCE_ORIGIN_DESTINATION_ID || '').trim();

let originCache = /^\d+$/.test(ORIGIN_ID) ? ORIGIN_ID : null;

function headers() {
  return { key: API_KEY, Accept: 'application/json' };
}

export function isShippingConfigured() {
  return Boolean(API_KEY);
}

async function providerFetch(path, init = {}) {
  if (!API_KEY) throw new Error('KOMERCE_SHIPPING_API_KEY belum diisi.');
  const response = await fetch(`${BASE_URL}${path}`, { ...init, headers: { ...headers(), ...(init.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  const meta = data?.meta && typeof data.meta === 'object' ? data.meta : null;
  if (!response.ok || !meta || Number(meta.code) !== 200 || meta.status === 'error') {
    throw new Error(meta?.message || data?.message || 'RajaOngkir menolak permintaan.');
  }
  return Array.isArray(data?.data) ? data.data : [];
}

export async function searchDestinations(query) {
  const rows = await providerFetch(
    `/destination/domestic-destination?search=${encodeURIComponent(query)}&limit=10&offset=0`,
  );
  return rows.map((row) => ({
    id: String(row.id ?? ''),
    label: String(row.label ?? [row.subdistrict_name, row.district_name, row.city_name, row.province_name, row.zip_code].filter(Boolean).join(', ')),
    subdistrict: String(row.subdistrict_name ?? ''),
    district: String(row.district_name ?? ''),
    city: String(row.city_name ?? ''),
    province: String(row.province_name ?? ''),
    postalCode: String(row.zip_code ?? ''),
  })).filter((row) => row.id && row.label);
}

async function resolveOriginId() {
  if (originCache) return originCache;
  const search = (process.env.SHIPPING_ORIGIN_SEARCH || 'Semarang').trim() || 'Semarang';
  const rows = await searchDestinations(search);
  const match = rows.find((row) => row.city.toUpperCase().includes(search.toUpperCase())) || rows[0];
  if (!match) throw new Error('Kota asal pengiriman tidak ditemukan di RajaOngkir.');
  originCache = match.id;
  return originCache;
}

export async function calculateShipping({ destinationId, weightGrams, courier = 'jne' }) {
  const originId = await resolveOriginId();
  const form = new URLSearchParams({
    origin: originId,
    destination: destinationId,
    weight: String(weightGrams),
    courier,
    price: 'lowest',
  });
  const rows = await providerFetch('/calculate/domestic-cost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  return rows.map((row) => ({
    courier: String(row.code ?? row.courier ?? ''),
    courierName: String(row.name ?? row.code ?? ''),
    service: String(row.service ?? ''),
    description: String(row.description ?? ''),
    cost: Number(row.cost ?? 0),
    etd: String(row.etd ?? ''),
  })).filter((row) => row.courier && row.service && row.cost > 0);
}
