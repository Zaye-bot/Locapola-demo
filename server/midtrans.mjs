import crypto from 'node:crypto';

export const BUNDLE_DISCOUNTS = {
  buy2: 10000,
  buy3: 20000,
};

function cut(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

export function isProduction(value) {
  return String(value ?? '').trim().toLowerCase() === 'true';
}

export function snapEndpoint(production) {
  return production
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
}

export function statusEndpoint(production, orderId) {
  const base = production ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
  return `${base}/v2/${encodeURIComponent(orderId)}/status`;
}

export function buildOrderId(now = Date.now(), random = Math.random) {
  const suffix = random().toString(36).slice(2, 6).toUpperCase() || '0000';
  return `LCP-${now.toString(36).toUpperCase()}-${suffix}`;
}

export function basicAuthHeader(serverKey) {
  return `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;
}

export function calculateTotals(lines) {
  const totalQty = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const discount =
    totalQty >= 3 ? BUNDLE_DISCOUNTS.buy3 : totalQty === 2 ? BUNDLE_DISCOUNTS.buy2 : 0;
  const total = Math.max(0, subtotal - discount);

  const itemDetails = lines.map((line, index) => {
    const label = [line.variant, line.size].filter(Boolean).join(', ');
    const rawId = [line.id, line.variant, line.size].filter(Boolean).join('-').replace(/\s+/g, '-');
    return {
      id: `${cut(rawId, 46)}-${index + 1}`,
      name: cut(label ? `${line.name} (${label})` : line.name, 50),
      price: line.unitPrice,
      quantity: line.qty,
    };
  });

  if (discount > 0 && total > 0) {
    itemDetails.push({
      id: 'BUNDLE-DISCOUNT',
      name: totalQty >= 3 ? 'Diskon Bundle (Buy 3+)' : 'Diskon Bundle (Buy 2)',
      price: -discount,
      quantity: 1,
    });
  }

  return { totalQty, subtotal, discount, total, itemDetails };
}

function splitName(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  return {
    first: cut(parts[0] ?? '', 20),
    last: cut(parts.slice(1).join(' '), 20),
  };
}

export function buildSnapPayload({ orderId, lines, customer, finishUrl, expiryHours = 24, shipping = null }) {
  const totals = calculateTotals(lines);
  const shippingCost = Number(shipping?.cost) || 0;
  const shippingLabel = shipping?.label || 'Ongkos kirim';
  const itemDetails = [...totals.itemDetails];
  let total = totals.total;
  if (shippingCost > 0) {
    itemDetails.push({
      id: 'SHIPPING-COST',
      name: String(shippingLabel).slice(0, 50),
      price: shippingCost,
      quantity: 1,
    });
    total += shippingCost;
  }
  const name = splitName(customer.name);
  const address = {
    first_name: name.first,
    last_name: name.last || undefined,
    email: cut(customer.email, 45),
    phone: cut(customer.phone, 19),
    address: cut(customer.address, 200),
    city: cut(customer.city, 20),
    postal_code: cut(customer.postal, 10),
  };

  return {
    transaction_details: { order_id: orderId, gross_amount: total },
    item_details: itemDetails,
    customer_details: {
      first_name: name.first,
      last_name: name.last || undefined,
      email: cut(customer.email, 45),
      phone: cut(customer.phone, 19),
      billing_address: address,
      shipping_address: address,
    },
    callbacks: { finish: finishUrl },
    expiry: { unit: 'hour', duration: expiryHours },
  };
}

export function verifyMidtransSignature({ orderId, statusCode, grossAmount, signature, serverKey }) {
  if (!orderId || !statusCode || !grossAmount || !signature || !serverKey) return false;
  const expected = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const actualBuffer = Buffer.from(String(signature).toLowerCase(), 'utf8');
  return (
    expectedBuffer.length === actualBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, actualBuffer)
  );
}

export function mapPaymentStatus(transactionStatus, fraudStatus) {
  switch (transactionStatus) {
    case 'capture':
      if (fraudStatus === 'deny') return 'failed';
      if (fraudStatus === 'challenge') return 'pending';
      return 'paid';
    case 'settlement':
      return 'paid';
    case 'pending':
      return 'pending';
    case 'deny':
    case 'failure':
      return 'failed';
    case 'cancel':
      return 'cancelled';
    case 'expire':
      return 'expired';
    case 'refund':
    case 'partial_refund':
      return 'refunded';
    default:
      return 'unknown';
  }
}
