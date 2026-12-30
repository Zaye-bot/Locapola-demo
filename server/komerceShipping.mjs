const BASE_URL = (process.env.KOMERCE_SHIPPING_BASE_URL || 'https://rajaongkir.komerce.id').replace(/\/$/, '');
const API_KEY = process.env.KOMERCE_SHIPPING_API_KEY || '';
const ORIGIN_ID = process.env.KOMERCE_ORIGIN_DESTINATION_ID || '';

let originCache = ORIGIN_ID || null;

function headers() {
  return { 'x-api-key': API_KEY, Accept: 'application/json' };
}

export function isShippingConfigured() {
  return Boolean(API_KEY);
}

export async function searchDestinations(query) {
  if (!API_KEY) throw new Error('KOMERCE_SHIPPING_API_KEY belum diisi.');
  const url = `${BASE_URL}/api/v1/destination?search=${encodeURIComponent(query)}`;
  const response = await fetch(url, { headers: headers() });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.meta?.message || data?.message || 'Gagal mencari tujuan.');
  const rows = Array.isArray(data?.data) ? data.data : [];
  return rows.map((row) => ({
    id: String(row.id ?? row.destination_id ?? ''),
    label: String(row.label ?? row.name ?? row.city_name ?? row.subdistrict_name ?? ''),
  })).filter((row) => row.id && row.label);
}

async function resolveOriginId() {
  if (originCache) return originCache;
  const rows = await searchDestinations('Semarang');
  if (!rows.length) throw new Error('Kota asal pengiriman tidak ditemukan di Komerce.');
  originCache = rows[0].id;
  return originCache;
}

export async function calculateShipping({ destinationId, weightGrams }) {
  if (!API_KEY) throw new Error('KOMERCE_SHIPPING_API_KEY belum diisi.');
  const originId = await resolveOriginId();
  const url = `${BASE_URL}/api/v1/calculate?origin=${encodeURIComponent(originId)}&destination=${encodeURIComponent(destinationId)}&weight=${encodeURIComponent(weightGrams)}&courier=all`;
  const response = await fetch(url, { headers: headers() });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.meta?.message || data?.message || 'Gagal menghitung ongkos kirim.');
  const rows = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.data?.costs) ? data.data.costs : []);
  return rows.map((row) => ({
    courier: String(row.code ?? row.courier ?? row.name ?? ''),
    courierName: String(row.name ?? row.courier_name ?? row.code ?? ''),
    service: String(row.service ?? row.service_type ?? ''),
    description: String(row.description ?? ''),
    cost: Number(row.cost ?? row.value ?? 0),
    etd: String(row.etd ?? row.estimated_days ?? ''),
  })).filter((row) => row.cost > 0);
}
