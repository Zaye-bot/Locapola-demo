import type { CartItem } from '../data/catalog';
import { normalizePaymentStatus, safePaymentUrl } from './commerceLogic';
import type { PaymentResult } from './commerce';

export const GUEST_PAYMENT_KEY = 'locapola_guest_payment';

export interface GuestPaymentStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StoredGuestPayment extends PaymentResult {
  /** Original lines are needed when a guest resumes after a reload. */
  purchasedItems?: CartItem[];
  reconciliationRequired?: boolean;
}

function browserStorage(): GuestPaymentStorage | null {
  return typeof window === 'undefined' ? null : window.sessionStorage;
}

function isStoredCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as CartItem;
  return (
    typeof item.id === 'string' && typeof item.name === 'string' &&
    typeof item.img === 'string' && typeof item.size === 'string' &&
    typeof item.variant === 'string' && Number.isFinite(item.price) &&
    Number.isFinite(item.qty) && item.qty > 0
  );
}

function isValidPayment(value: StoredGuestPayment): boolean {
  return (
    typeof value.orderNumber === 'string' && value.orderNumber.length > 0 &&
    typeof value.accessToken === 'string' && value.accessToken.length > 0 &&
    (value.mode === 'sandbox' || value.mode === 'production') &&
    normalizePaymentStatus(value.status) !== null &&
    Number.isSafeInteger(value.amount) && value.amount >= 0 &&
    (value.paymentId == null || typeof value.paymentId === 'string') &&
    (value.reconciliationRequired === undefined || typeof value.reconciliationRequired === 'boolean') &&
    (value.qrString == null || typeof value.qrString === 'string') &&
    (value.vaNumber == null || typeof value.vaNumber === 'string') &&
    (value.paymentUrl == null ||
      (typeof value.paymentUrl === 'string' && safePaymentUrl(value.paymentUrl, value.mode) !== null)) &&
    (value.purchasedItems === undefined ||
      (Array.isArray(value.purchasedItems) && value.purchasedItems.every(isStoredCartItem)))
  );
}

export function saveGuestPayment(result: StoredGuestPayment, storage = browserStorage()): void {
  if (!result.accessToken || !storage || !isValidPayment(result)) return;
  try {
    storage.setItem(GUEST_PAYMENT_KEY, JSON.stringify(result));
  } catch {
    // Payment remains available in memory when storage is blocked.
  }
}

export function loadGuestPayment(storage = browserStorage()): StoredGuestPayment | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(GUEST_PAYMENT_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as StoredGuestPayment;
    return isValidPayment(value) ? value : null;
  } catch {
    return null;
  }
}

export function clearGuestPayment(storage = browserStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(GUEST_PAYMENT_KEY);
  } catch {
    // Ignore storage restrictions during cleanup.
  }
}
