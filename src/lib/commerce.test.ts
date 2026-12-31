import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateCartTotals, findProductVariant, type CartItem } from '../data/catalog';
import {
  calculateCheckoutTotal,
  isQrisPaymentMethod,
  paymentMethodValue,
  type PaymentResult,
} from './commerce';
import {
  discountFor,
  isFinishedPaymentStatus,
  isPaidPaymentStatus,
  mergePaymentStatus,
  normalizeMethods,
  normalizePaymentStatus,
  paymentDetails,
  paymentItems,
  paymentProviderError,
  safePaymentUrl,
  validCustomer,
} from './commerceLogic';
import { GUEST_PAYMENT_KEY, clearGuestPayment, loadGuestPayment, saveGuestPayment } from './guestPayment';

test('QRIS and virtual account methods produce distinct checkout selections', () => {
  const qris = { paymentType: 'QRIS', bankCode: '' };
  const bank = { paymentType: 'va', bankCode: 'bca' };
  assert.equal(isQrisPaymentMethod(qris), true);
  assert.equal(isQrisPaymentMethod(bank), false);
  assert.equal(paymentMethodValue(qris), 'qris');
  assert.equal(paymentMethodValue(bank), 'va:bca');
});

test('checkout total includes shipping and never becomes negative', () => {
  assert.equal(calculateCheckoutTotal(179000, 25000), 204000);
  assert.equal(calculateCheckoutTotal(0, 0), 0);
  assert.equal(calculateCheckoutTotal(-100, 0), 0);
});

test('bundle discount cannot exceed the cart subtotal', () => {
  const item: CartItem = {
    id: 'cheap-test', name: 'Test', price: 5000, img: '', size: 'One Size', variant: '', qty: 3,
  };
  const totals = calculateCartTotals([item]);
  assert.equal(totals.discount, 15000);
  assert.equal(totals.total, 0);
});

test('customer validation rejects incomplete address and malformed phone', () => {
  const customer = validCustomer({
    name: '  Pembeli  ', email: ' BUYER@EXAMPLE.COM ', phone: '0812-3456-7890',
    address: ' Jalan Melati 1 ', city: ' Kota Semarang ', postal: '50135',
  });
  assert.equal(customer.email, 'buyer@example.com');
  assert.equal(customer.postal, '50135');
  assert.throws(() => validCustomer({ ...customer, postal: '123' }), /Kode pos|Alamat/);
  assert.throws(() => validCustomer({ ...customer, phone: 'abc' }), /telepon/);
});

test('variant matching uses exact color/size and only safe default fallback', () => {
  const product = {
    variantOptions: [
      { id: 'ivory-s', color: 'Ivory', size: 'S/M', price: 100, availability: 'in_stock' as const },
      { id: 'black-s', color: 'Black', size: 'S/M', price: 120, availability: 'out_of_stock' as const },
      { id: 'ivory-l', color: 'Ivory', size: 'L/XL', price: 100, availability: 'in_stock' as const },
    ],
  };
  assert.equal(findProductVariant(product, 'S/M', 'ivory')?.id, 'ivory-s');
  assert.equal(findProductVariant(product, 'S/M', '')?.id, undefined);
  assert.equal(findProductVariant({ variantOptions: [product.variantOptions[0]] }, 'S/M', '')?.id, 'ivory-s');
  assert.equal(findProductVariant({
    variantOptions: [{ id: 'default', color: 'Default', size: 'One Size', price: 100, availability: 'in_stock' as const }],
  }, 'One Size', '')?.id, 'default');
});

test('payment items preserve discount and add the verified shipping quote', () => {
  const items = paymentItems([
    { productName: 'Test', variant: 'Ivory', size: 'S/M', qty: 3, unitPrice: 5000 },
  ], 15000, { cost: 25000, courierName: 'JNE', service: 'REG' });
  assert.deepEqual(items.map((item) => item.price), [0, 0, 0, 25000]);
  assert.equal(discountFor(2), 10000);
  assert.equal(discountFor(3), 20000);
});

test('payment URLs are limited to HTTPS Komerce payment hosts', () => {
  assert.equal(safePaymentUrl('https://pay-sandbox.komerce.id/token', 'sandbox'), 'https://pay-sandbox.komerce.id/token');
  assert.equal(safePaymentUrl('https://pay.komerce.id/token', 'sandbox'), null);
  assert.equal(safePaymentUrl('https://pay.komerce.id/token', 'production'), 'https://pay.komerce.id/token');
  assert.equal(safePaymentUrl('javascript:alert(1)', 'sandbox'), null);
  assert.equal(safePaymentUrl('https://example.com/phish', 'sandbox'), null);
  assert.equal(safePaymentUrl('https://user@pay.komerce.id/token', 'production'), null);
});

test('payment details read nested provider fields without exposing raw payload', () => {
  const details = paymentDetails({ data: { payment: { payment_id: 'pay-1', qr_string: '000201', status: 'pending' } } }, 'sandbox');
  assert.equal(details.paymentId, 'pay-1');
  assert.equal(details.qrString, '000201');
  assert.equal(details.status, 'PENDING');
  assert.equal(details.statusInvalid, false);
  assert.equal('data' in details, false);
  assert.equal(paymentDetails({ data: { payment_id: 'pay-2', status: 'unknown-provider-state' } }, 'sandbox').statusInvalid, true);
});

test('method normalization accepts provider and edge-function shapes and removes duplicates', () => {
  const methods = normalizeMethods({ data: [
    { payment_type: 'QRIS', display_name: 'QRIS', min_amount: 1000 },
    { paymentType: 'qris', displayName: 'Duplicate' },
    { payment_type: 'va', channel_code: 'bca', display_name: 'BCA VA' },
    { payment_type: 'e_wallet', name: 'Unsupported' },
    { payment_type: 'va', channel_code: '', name: 'Missing bank' },
  ] });
  assert.deepEqual(methods.map((method) => [method.paymentType, method.bankCode]), [['QRIS', ''], ['va', 'BCA']]);
});

test('paid and finished statuses cannot be regressed by delayed responses', () => {
  assert.equal(isPaidPaymentStatus('settled'), true);
  assert.equal(isFinishedPaymentStatus('expired'), true);
  assert.equal(mergePaymentStatus('PAID', 'PENDING'), 'PAID');
  assert.equal(mergePaymentStatus('PAID', 'FAILED'), 'PAID');
  assert.equal(mergePaymentStatus('EXPIRED', 'PENDING'), 'EXPIRED');
  assert.equal(mergePaymentStatus('PENDING', 'paid'), 'PAID');
  assert.equal(mergePaymentStatus('PENDING', 'unknown-provider-state'), 'PENDING');
  assert.equal(mergePaymentStatus('LEGACY_STATE', 'PENDING'), 'LEGACY_STATE');
  assert.equal(isFinishedPaymentStatus('REFUNDED'), true);
  assert.equal(mergePaymentStatus('REFUNDED', 'PAID'), 'REFUNDED');
  assert.equal(mergePaymentStatus('PAID', 'REFUNDED'), 'PAID');
  assert.equal(normalizePaymentStatus('AWAITING_PAYMENT'), 'PENDING');
  assert.equal(mergePaymentStatus('AWAITING_PAYMENT', 'PAID'), 'PAID');
});

test('provider HTTP-200 error envelopes are rejected', () => {
  assert.equal(paymentProviderError({ meta: { code: 200, status: 'success' } }, true), null);
  assert.equal(paymentProviderError({ meta: { code: 400, message: 'bad' } }, true)?.status, 502);
  assert.equal(paymentProviderError({ meta: { success: false } }, true)?.status, 502);
});

const guestResult: PaymentResult = {
  orderNumber: 'LCP-test', accessToken: 'guest-secret', paymentId: 'pay-1', status: 'PENDING',
  qrString: null, paymentUrl: null, vaNumber: null, amount: 11000, mode: 'sandbox',
  shipping: { courier: 'jne', courierName: 'JNE', service: 'REG', description: '', cost: 1000, etd: '1', note: '' },
};

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

test('guest payment token survives the same storage key and can be cleared', () => {
  const storage = memoryStorage();
  saveGuestPayment({ ...guestResult, reconciliationRequired: true }, storage);
  assert.equal(loadGuestPayment(storage)?.accessToken, 'guest-secret');
  assert.equal(loadGuestPayment(storage)?.orderNumber, 'LCP-test');
  assert.equal(loadGuestPayment(storage)?.reconciliationRequired, true);
  clearGuestPayment(storage);
  assert.equal(loadGuestPayment(storage), null);
});

test('guest storage preserves the original purchased lines for resume', () => {
  const storage = memoryStorage();
  const purchasedItems = [{
    id: 'test-product', name: 'Test', price: 100000, img: '', size: 'S', variant: 'Ivory',
    variantId: 'variant-1', qty: 2, selected: true,
  }];
  saveGuestPayment({ ...guestResult, purchasedItems }, storage);
  assert.deepEqual(loadGuestPayment(storage)?.purchasedItems, purchasedItems);
  storage.values.set(GUEST_PAYMENT_KEY, JSON.stringify({ ...guestResult, purchasedItems: [{ id: 'bad' }] }));
  assert.equal(loadGuestPayment(storage), null);
});

test('guest storage rejects malformed data and never stores an authenticated-only result', () => {
  const storage = memoryStorage();
  saveGuestPayment({ ...guestResult, accessToken: null }, storage);
  assert.equal(storage.values.size, 0);
  storage.values.set(GUEST_PAYMENT_KEY, '{not-json');
  assert.equal(loadGuestPayment(storage), null);
  storage.values.set(GUEST_PAYMENT_KEY, JSON.stringify({ orderNumber: 'LCP-test' }));
  assert.equal(loadGuestPayment(storage), null);
  storage.values.set(GUEST_PAYMENT_KEY, JSON.stringify({ ...guestResult, paymentUrl: 'javascript:alert(1)' }));
  assert.equal(loadGuestPayment(storage), null);
  storage.values.set(GUEST_PAYMENT_KEY, JSON.stringify({ ...guestResult, mode: 'live' }));
  assert.equal(loadGuestPayment(storage), null);
});
