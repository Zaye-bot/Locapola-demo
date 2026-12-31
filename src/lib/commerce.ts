import { supabase } from './supabase';
import { normalize, normalizeMethods, normalizePaymentStatus } from './commerceLogic';

export interface ShippingProvince {
  id: string;
  name: string;
}

export interface ShippingCity {
  id: string;
  provinceId: string;
  province: string;
  type: string;
  name: string;
  postalCode: string;
}

export interface ShippingDestination {
  id: string;
  label: string;
  subdistrict: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface ShippingCost {
  courier: string;
  courierName: string;
  service: string;
  description: string;
  cost: number;
  etd: string;
  note: string;
}

export interface ShippingQuote {
  origin?: { city_name?: string; province?: string } | null;
  destination?: { city_name?: string; postal_code?: string } | null;
  costs: ShippingCost[];
}

export interface PaymentMethod {
  paymentType: string;
  displayName: string;
  bankCode: string;
  logoUrl: string | null;
  minAmount: number;
  maxAmount: number;
  currency: string;
}

export interface PaymentOrderInput {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal: string;
  destination: string;
  weight: number;
  courier: string;
  service: string;
  paymentType: 'qris' | 'va';
  channelCode?: string;
  items: Array<{ productId: string; variantId?: string; variant: string; size: string; qty: number }>;
}

export interface PaymentResult {
  orderNumber: string;
  accessToken?: string | null;
  paymentId: string | null;
  status: string;
  qrString: string | null;
  paymentUrl: string | null;
  vaNumber: string | null;
  amount: number;
  mode: 'sandbox' | 'production';
  shipping: ShippingCost & { destination?: { city_name?: string; postal_code?: string } | null };
}

export interface PaymentStatusResult {
  orderNumber: string;
  status: string;
  paymentId: string | null;
  reconciliationRequired?: boolean;
}

export function isQrisPaymentMethod(method: Pick<PaymentMethod, 'paymentType'>): boolean {
  return normalize(method.paymentType) === 'qris';
}

export function paymentMethodValue(method: Pick<PaymentMethod, 'paymentType' | 'bankCode'>): string {
  return isQrisPaymentMethod(method) ? 'qris' : `va:${method.bankCode}`;
}

export function calculateCheckoutTotal(totalBeforeShipping: number, shipping: number): number {
  return Math.max(0, totalBeforeShipping + shipping);
}

async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  const { data, error } = await supabase.functions.invoke(name, {
    body,
    // Do not let a legacy anon key become a Bearer credential for guest orders.
    headers: { Authorization: accessToken ? `Bearer ${accessToken}` : '' },
  });
  if (error) {
    let message = error.message || 'Request tidak berhasil.';
    try {
      const context = (error as Error & { context?: Response }).context;
      const payload = context ? await context.json() : null;
      if (payload && typeof payload.error === 'string') message = payload.error;
    } catch {
      // Keep the SDK error when the response is not JSON.
    }
    throw new Error(message);
  }
  if (!data) throw new Error('Server tidak mengembalikan data.');
  return data as T;
}

export async function fetchShippingProvinces(): Promise<ShippingProvince[]> {
  const result = await invoke<{ provinces: ShippingProvince[] }>('rajaongkir', { action: 'provinces' });
  return result.provinces;
}

export async function fetchShippingCities(province?: string): Promise<ShippingCity[]> {
  const result = await invoke<{ cities: ShippingCity[] }>('rajaongkir', {
    action: 'cities',
    ...(province ? { province } : {}),
  });
  return result.cities;
}

export async function searchShippingDestinations(search: string): Promise<ShippingDestination[]> {
  const query = search.trim();
  if (query.length < 3) return [];
  const result = await invoke<{ destinations: ShippingDestination[] }>('rajaongkir', {
    action: 'search',
    search: query,
  });
  return result.destinations;
}

export async function fetchShippingCosts(input: {
  destination: string;
  weight: number;
  courier: string;
}): Promise<ShippingQuote> {
  return invoke<ShippingQuote>('rajaongkir', { action: 'cost', ...input });
}

export async function fetchPaymentMethods(): Promise<{ methods: PaymentMethod[]; mode: 'sandbox' | 'production' }> {
  const result = await invoke<{ methods: PaymentMethod[]; mode: 'sandbox' | 'production' }>('commerce', { action: 'methods' });
  return {
    methods: normalizeMethods({ data: result.methods }) as unknown as PaymentMethod[],
    mode: result.mode === 'production' ? 'production' : 'sandbox',
  };
}

export function createPaymentOrder(input: PaymentOrderInput): Promise<PaymentResult> {
  return invoke<PaymentResult>('commerce', { action: 'create', ...input });
}

export async function checkPaymentStatus(
  orderNumber: string,
  accessToken?: string | null,
  paymentId?: string | null,
): Promise<PaymentStatusResult> {
  const result = await invoke<PaymentStatusResult>('commerce', {
    action: 'status',
    orderNumber,
    ...(accessToken ? { accessToken } : {}),
    ...(paymentId ? { paymentId } : {}),
  });
  const status = normalizePaymentStatus(result.status);
  if (!status) throw new Error('Server tidak mengembalikan status pembayaran yang valid.');
  return { ...result, status };
}
