import type { StockMovementReason } from '../types/admin';

const IDR = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export const STOCK_REASON_LABELS: Record<StockMovementReason, string> = {
  'Initial stock': 'Stok awal',
  'Manual adjustment': 'Penyesuaian manual',
  'Order reserved': 'Pesanan dipesan',
  'Order cancelled': 'Pesanan dibatalkan',
  'Return received': 'Barang retur diterima',
  Damaged: 'Barang rusak',
  Restock: 'Stok bertambah',
  Correction: 'Koreksi data',
};

export function formatIDR(amount: number): string {
  return IDR.format(amount);
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta);
}
