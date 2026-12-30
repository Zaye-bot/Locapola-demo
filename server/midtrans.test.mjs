import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import {
  buildOrderId,
  buildSnapPayload,
  calculateTotals,
  mapPaymentStatus,
  verifyMidtransSignature,
} from './midtrans.mjs';

const lines = [
  { id: 'viola-top', name: 'Viola Top', variant: 'Plaid Brown', size: 'S/M', unitPrice: 179000, qty: 1 },
];

const customer = {
  name: 'Siti Aminah',
  email: 'siti@example.com',
  phone: '081234567890',
  address: 'Jl. Merdeka No. 1',
  city: 'Bandung',
  postal: '40115',
};

describe('Midtrans payload', () => {
  it('keeps item sum equal to gross_amount with bundle discount', () => {
    const twoItems = [{ ...lines[0], qty: 2 }];
    const totals = calculateTotals(twoItems);
    assert.equal(totals.discount, 10000);
    assert.equal(totals.total, 348000);
    const itemSum = totals.itemDetails.reduce((sum, item) => sum + item.price * item.quantity, 0);
    assert.equal(itemSum, totals.total);

    const threeItems = [{ ...lines[0], qty: 3 }];
    const totalsThree = calculateTotals(threeItems);
    assert.equal(totalsThree.discount, 20000);
    assert.equal(totalsThree.total, 517000);
    const sumThree = totalsThree.itemDetails.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    assert.equal(sumThree, totalsThree.total);
  });

  it('builds a snap payload with gross amount and finish callback', () => {
    const payload = buildSnapPayload({
      orderId: 'LCP-TEST-1',
      lines,
      customer,
      finishUrl: 'http://localhost:3000/',
    });
    assert.equal(payload.transaction_details.order_id, 'LCP-TEST-1');
    assert.equal(payload.transaction_details.gross_amount, 179000);
    assert.equal(payload.callbacks.finish, 'http://localhost:3000/');
    assert.equal(payload.customer_details.first_name, 'Siti');
    assert.equal(payload.customer_details.shipping_address.postal_code, '40115');
    for (const item of payload.item_details) {
      assert.ok(item.name.length <= 50);
      assert.ok(item.id.length <= 50);
    }
  });

  it('creates a short unique order id', () => {
    const orderId = buildOrderId(1767000000000, () => 0.5);
    assert.match(orderId, /^LCP-[A-Z0-9]+-[A-Z0-9]+$/);
    assert.ok(orderId.length <= 50);
  });
});

describe('Midtrans notification', () => {
  const serverKey = 'SB-Mid-server-test';
  const goodSignature = crypto
    .createHash('sha512')
    .update(`LCP-1${'200'}179000.00${serverKey}`)
    .digest('hex');

  it('accepts a valid signature and rejects a wrong one', () => {
    assert.equal(
      verifyMidtransSignature({
        orderId: 'LCP-1',
        statusCode: '200',
        grossAmount: '179000.00',
        signature: goodSignature,
        serverKey,
      }),
      true
    );
    assert.equal(
      verifyMidtransSignature({
        orderId: 'LCP-1',
        statusCode: '200',
        grossAmount: '179000.00',
        signature: 'deadbeef',
        serverKey,
      }),
      false
    );
  });

  it('maps transaction status to a payment status', () => {
    assert.equal(mapPaymentStatus('settlement', 'accept'), 'paid');
    assert.equal(mapPaymentStatus('capture', 'challenge'), 'pending');
    assert.equal(mapPaymentStatus('capture', 'deny'), 'failed');
    assert.equal(mapPaymentStatus('pending', 'accept'), 'pending');
    assert.equal(mapPaymentStatus('expire', 'accept'), 'expired');
    assert.equal(mapPaymentStatus('cancel', 'accept'), 'cancelled');
    assert.equal(mapPaymentStatus('deny', 'accept'), 'failed');
    assert.equal(mapPaymentStatus('refund', 'accept'), 'refunded');
    assert.equal(mapPaymentStatus('something', 'accept'), 'unknown');
  });
});
