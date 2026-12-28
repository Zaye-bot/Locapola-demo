import type { OrderStatus, PaymentStatus } from '../types/admin';

/**
 * Transisi status order yang diizinkan. Pemangkasan status (mis. Paid -> Delivered
 * tanpa Processing/Shipped) ditolak. Status pembayaran TIDAK pernah diubah lewat
 * transisi manual: hanya webhook/verifikasi gateway di backend yang boleh mengubahnya.
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  'Pending Payment': ['Cancelled'],
  Paid: ['Processing', 'Cancellation Requested'],
  Processing: ['Shipped', 'Cancellation Requested'],
  Shipped: ['Delivered'],
  Delivered: ['Completed', 'Return Requested'],
  Completed: ['Return Requested'],
  'Cancellation Requested': ['Cancelled', 'Processing'],
  Cancelled: [],
  'Return Requested': ['Returned', 'Completed'],
  Returned: ['Refunded'],
  Refunded: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  'Pending Payment': 'Menunggu Pembayaran',
  Paid: 'Dibayar',
  Processing: 'Diproses',
  Shipped: 'Dikirim',
  Delivered: 'Terkirim',
  Completed: 'Selesai',
  'Cancellation Requested': 'Permintaan Batal',
  Cancelled: 'Dibatalkan',
  'Return Requested': 'Permintaan Retur',
  Returned: 'Retur Diterima',
  Refunded: 'Dana Dikembalikan',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  'Awaiting Payment': 'Menunggu Pembayaran',
  Paid: 'Dibayar (Terverifikasi)',
  Failed: 'Gagal',
  Expired: 'Kedaluwarsa',
  'Refund Pending': 'Refund Diproses',
  Refunded: 'Dikembalikan',
};

/** Status yang memperbolehkan pembatalan dengan pelepasan stok. */
export function canReleaseStockOnCancel(status: OrderStatus): boolean {
  return status === 'Paid' || status === 'Processing' || status === 'Cancellation Requested';
}
