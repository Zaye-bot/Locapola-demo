import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { transform } from 'esbuild';

function asFetch(fn: (...args: any[]) => Promise<Response>): typeof fetch {
  return fn as typeof fetch;
}

async function loadRajaongkir(fetchImpl: typeof fetch, origin = '399') {
  const source = readFileSync(new URL('../../supabase/functions/rajaongkir/index.ts', import.meta.url), 'utf8')
    .replace('Deno.serve(async (req) => {', 'globalThis.__handler = (async (req) => {');
  const { code } = await transform(source, { loader: 'ts', format: 'cjs', target: 'es2022' });
  const env: Record<string, string> = {
    RAJAONGKIR_API_KEY: 'shipping-key', SHIPPING_ORIGIN_CITY_ID: origin,
  };
  const context: Record<string, unknown> = {
    Deno: { env: { get: (key: string) => env[key] } },
    fetch: fetchImpl, Request, Response, Headers, URL, URLSearchParams, AbortSignal, console,
  };
  vm.runInNewContext(code, context);
  return context.__handler as (request: Request) => Promise<Response>;
}

async function invoke(handler: (request: Request) => Promise<Response>, body: Record<string, unknown>) {
  const response = await handler(new Request('https://example.supabase.co/functions/v1/rajaongkir', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  }));
  return { status: response.status, body: await response.json() };
}

function shippingPayload() {
  return Response.json({ rajaongkir: {
    status: { code: 200 },
    results: [{ costs: [
      { code: 'jne', name: 'JNE', service: 'REG', cost: [{ value: 10000, etd: '2' }] },
      { code: 'jne', name: 'JNE', service: 'BLANK', cost: [{ value: '' }] },
      { code: 'pos', name: 'POS', service: 'REG', cost: [{ value: 5000 }] },
    ] }],
  } });
}

test('rajaongkir handler returns validated province rows', async () => {
  const handler = await loadRajaongkir(asFetch(async () => Response.json({ rajaongkir: {
    status: { code: 200 }, results: [{ province_id: 12, province: 'Jawa Tengah' }],
  } })));
  const result = await invoke(handler, { action: 'provinces' });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { provinces: [{ id: '12', name: 'Jawa Tengah' }] });
});

test('rajaongkir handler rejects a missing provider status instead of returning empty success', async () => {
  const handler = await loadRajaongkir(asFetch(async () => Response.json({ rajaongkir: { status: { code: 200 } } })));
  const result = await invoke(handler, { action: 'provinces' });
  assert.equal(result.status, 502);
  assert.match(result.body.error, /tidak valid/);
});

test('rajaongkir handler filters courier and blank cost values', async () => {
  const handler = await loadRajaongkir(asFetch(async () => shippingPayload()));
  const result = await invoke(handler, { action: 'cost', destination: '399', weight: 1000, courier: 'jne' });
  assert.equal(result.status, 200);
  assert.equal(result.body.costs.length, 1);
  assert.equal(result.body.costs[0].service, 'REG');
  assert.equal(result.body.costs[0].cost, 10000);
});

test('rajaongkir handler rejects invalid input before calling provider', async () => {
  let calls = 0;
  const handler = await loadRajaongkir(asFetch(async () => { calls += 1; return shippingPayload(); }));
  const result = await invoke(handler, { action: 'cost', destination: 'bad', weight: 0, courier: 'jne' });
  assert.equal(result.status, 400);
  assert.equal(calls, 0);
});
