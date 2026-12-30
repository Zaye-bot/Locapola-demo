import 'dotenv/config';
import express from 'express';
import {
  basicAuthHeader,
  buildOrderId,
  buildSnapPayload,
  calculateTotals,
  isProduction,
  mapPaymentStatus,
  snapEndpoint,
  statusEndpoint,
  verifyMidtransSignature,
} from './midtrans.mjs';
import { PricingError, priceCartItems } from './supabasePricing.mjs';
import { calculateShipping, isShippingConfigured, searchDestinations } from './komerceShipping.mjs';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function readText(value, { min, max, label, pattern }) {
  if (typeof value !== 'string') throw new HttpError(400, `${label} wajib diisi.`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new HttpError(400, `${label} harus ${min} sampai ${max} karakter.`);
  }
  if (pattern && !pattern.test(trimmed)) {
    throw new HttpError(400, `${label} tidak valid.`);
  }
  return trimmed;
}

function readCustomer(input) {
  if (!input || typeof input !== 'object') {
    throw new HttpError(400, 'Data pelanggan tidak lengkap.');
  }
  return {
    name: readText(input.name, { min: 2, max: 80, label: 'Nama penerima' }),
    email: readText(input.email, {
      min: 5,
      max: 120,
      label: 'Email',
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    }),
    phone: readText(input.phone, {
      min: 8,
      max: 20,
      label: 'Nomor telepon',
      pattern: /^[0-9+\-\s()]+$/,
    }),
    address: readText(input.address, { min: 5, max: 300, label: 'Alamat pengiriman' }),
    city: readText(input.city, { min: 2, max: 80, label: 'Kota / kabupaten' }),
    postal: readText(input.postal, {
      min: 4,
      max: 10,
      label: 'Kode pos',
      pattern: /^[0-9]+$/,
    }),
  };
}

function resolveSiteOrigin(req) {
  const candidates = [process.env.SITE_URL, process.env.VITE_SITE_URL, req.headers.origin];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    try {
      const url = new URL(candidate.trim());
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin;
    } catch {
      // Ignore invalid env values and fall through to the request origin.
    }
  }
  return 'http://localhost:3000';
}

function readServerKey() {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey) {
    throw new HttpError(503, 'MIDTRANS_SERVER_KEY belum diatur di file .env.');
  }
  return serverKey;
}

function readMidtransError(data) {
  if (Array.isArray(data?.error_messages) && data.error_messages.length > 0) {
    return String(data.error_messages[0]).slice(0, 200);
  }
  if (typeof data?.error_messages === 'string') return data.error_messages.slice(0, 200);
  return null;
}

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/payments/midtrans', async (req, res) => {
    try {
      const serverKey = readServerKey();
      const customer = readCustomer(req.body?.customer);
      const lines = await priceCartItems(req.body?.items);
      const shippingCost = Number(req.body?.shippingCost);
      const safeShippingCost = Number.isFinite(shippingCost) && shippingCost >= 0 ? shippingCost : 0;
      const shippingLabel = typeof req.body?.shippingLabel === 'string' ? req.body.shippingLabel.trim().slice(0, 80) : '';
      const totals = calculateTotals(lines);
      const total = totals.total + safeShippingCost;
      if (total < 1) {
        throw new HttpError(400, 'Total pembayaran harus lebih dari Rp0.');
      }

      const production = isProduction(process.env.MIDTRANS_IS_PRODUCTION);
      const orderId = buildOrderId();
      const siteOrigin = resolveSiteOrigin(req);
      const payload = buildSnapPayload({
        orderId,
        lines,
        customer,
        finishUrl: `${siteOrigin}/`,
        shipping: { cost: safeShippingCost, label: shippingLabel || 'Ongkos kirim' },
      });

      let snapResponse;
      try {
        snapResponse = await fetch(snapEndpoint(production), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: basicAuthHeader(serverKey),
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(15000),
        });
      } catch {
        throw new HttpError(502, 'Midtrans tidak dapat dihubungi. Coba lagi beberapa saat.');
      }

      const snapData = await snapResponse.json().catch(() => null);
      const redirectUrl = snapData?.redirect_url;
      if (!snapResponse.ok || typeof redirectUrl !== 'string' || !redirectUrl) {
        const detail = readMidtransError(snapData);
        const reason = snapResponse.status === 401 ? 'Server key Midtrans ditolak.' : detail;
        throw new HttpError(502, reason || 'Midtrans menolak permintaan transaksi.');
      }

      res.json({
        orderId,
        token: typeof snapData.token === 'string' ? snapData.token : null,
        redirectUrl,
        total,
      });
    } catch (error) {
      if (error instanceof HttpError || error instanceof PricingError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Terjadi kesalahan saat membuat pembayaran.' });
    }
  });

  app.post('/api/payments/midtrans/notification', (req, res) => {
    const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
    const body = req.body ?? {};
    const valid = verifyMidtransSignature({
      orderId: body.order_id,
      statusCode: body.status_code,
      grossAmount: body.gross_amount,
      signature: body.signature_key,
      serverKey,
    });
    if (!valid) {
      res.status(401).json({ error: 'Signature tidak valid.' });
      return;
    }
    const paymentStatus = mapPaymentStatus(body.transaction_status, body.fraud_status);
    // Orders are not stored in Supabase yet, so this records the verified status only.
    console.info(
      `[midtrans] ${body.order_id} -> ${paymentStatus} (${body.transaction_status}, ${body.status_code})`
    );
    res.json({ received: true, orderId: body.order_id, paymentStatus });
  });

  app.get('/api/payments/midtrans/status/:orderId', async (req, res) => {
    try {
      const serverKey = readServerKey();
      const orderId = req.params.orderId;
      if (!/^[A-Za-z0-9-]{1,50}$/.test(orderId)) {
        throw new HttpError(400, 'Nomor pesanan tidak valid.');
      }
      const production = isProduction(process.env.MIDTRANS_IS_PRODUCTION);
      let response;
      try {
        response = await fetch(statusEndpoint(production, orderId), {
          headers: { Accept: 'application/json', Authorization: basicAuthHeader(serverKey) },
          signal: AbortSignal.timeout(15000),
        });
      } catch {
        throw new HttpError(502, 'Midtrans tidak dapat dihubungi.');
      }
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new HttpError(404, 'Transaksi tidak ditemukan di Midtrans.');
      }
      res.json({
        orderId,
        paymentStatus: mapPaymentStatus(data?.transaction_status, data?.fraud_status),
        transactionStatus: data?.transaction_status ?? null,
        paymentType: data?.payment_type ?? null,
      });
    } catch (error) {
      if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Gagal memeriksa status pembayaran.' });
    }
  });

  app.get('/api/shipping/destinations', async (req, res) => {
    try {
      const query = typeof req.query.search === 'string' ? req.query.search.trim() : '';
      if (query.length < 3) {
        res.json({ data: [] });
        return;
      }
      const data = await searchDestinations(query);
      res.json({ data });
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 503;
      res.status(status).json({ error: error instanceof Error ? error.message : 'Gagal mencari tujuan.' });
    }
  });

  app.post('/api/shipping/cost', async (req, res) => {
    try {
      const destinationId = typeof req.body?.destinationId === 'string' ? req.body.destinationId.trim() : '';
      const weightGrams = Number(req.body?.weightGrams);
      if (!destinationId) throw new HttpError(400, 'Tujuan pengiriman wajib dipilih.');
      if (!Number.isFinite(weightGrams) || weightGrams < 1) {
        throw new HttpError(400, 'Berat pengiriman tidak valid.');
      }
      const data = await calculateShipping({ destinationId, weightGrams });
      res.json({ data });
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 503;
      res.status(status).json({ error: error instanceof Error ? error.message : 'Gagal menghitung ongkos kirim.' });
    }
  });

  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Data pesanan terlalu besar.' });
      return;
    }
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Format data tidak valid.' });
      return;
    }
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  });

  return app;
}
