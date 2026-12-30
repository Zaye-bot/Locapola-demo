import type { CartItem } from '../data/catalog';

export interface CheckoutCustomer {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal: string;
}

export interface MidtransPayment {
  orderId: string;
  token: string | null;
  redirectUrl: string;
  total: number;
}

export interface ShippingSelection {
  cost: number;
  label: string;
}

export async function createMidtransPayment(
  items: CartItem[],
  customer: CheckoutCustomer,
  shipping?: ShippingSelection,
): Promise<MidtransPayment> {
  let response: Response;
  try {
    response = await fetch('/api/payments/midtrans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map((item) => ({
          id: item.id,
          variant: item.variant,
          size: item.size,
          qty: item.qty,
        })),
        customer,
        shippingCost: shipping?.cost ?? 0,
        shippingLabel: shipping?.label ?? '',
      }),
    });
  } catch {
    throw new Error('Server pembayaran tidak dapat dihubungi. Coba lagi beberapa saat.');
  }

  const data = (await response.json().catch(() => null)) as
    | (Partial<MidtransPayment> & { error?: string })
    | null;

  if (!response.ok) {
    throw new Error(data?.error || 'Pembayaran tidak dapat dimulai.');
  }
  if (!data || typeof data.redirectUrl !== 'string' || !data.redirectUrl) {
    throw new Error('Midtrans tidak mengembalikan halaman pembayaran.');
  }

  return {
    orderId: typeof data.orderId === 'string' ? data.orderId : '',
    token: typeof data.token === 'string' ? data.token : null,
    redirectUrl: data.redirectUrl,
    total: typeof data.total === 'number' ? data.total : 0,
  };
}

export function paymentReturnMessage(transactionStatus: string): string {
  switch (transactionStatus) {
    case 'capture':
    case 'settlement':
      return 'Pembayaran berhasil menurut Midtrans.';
    case 'pending':
      return 'Pembayaran masih menunggu penyelesaian.';
    case 'deny':
    case 'failure':
      return 'Pembayaran gagal. Kamu bisa mencoba lagi.';
    case 'cancel':
      return 'Pembayaran dibatalkan.';
    case 'expire':
      return 'Batas waktu pembayaran sudah lewat.';
    default:
      return 'Status pembayaran sudah diterima dari Midtrans.';
  }
}
