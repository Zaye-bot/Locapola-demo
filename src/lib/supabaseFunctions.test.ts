import assert from 'node:assert/strict';
import test from 'node:test';
import { createClient } from '@supabase/supabase-js';

test('guest invoke keeps Authorization empty instead of using a publishable API key as Bearer', async () => {
  const sentHeaders: Headers[] = [];
  const client = createClient('https://example.supabase.co', 'sb_publishable_test', {
    auth: { persistSession: false },
    global: {
      fetch: async (_input, init) => {
        sentHeaders.push(new Headers(init?.headers));
        return Response.json({ methods: [], mode: 'sandbox' });
      },
    },
  });
  const { error } = await client.functions.invoke('commerce', {
    body: { action: 'methods' },
    headers: { Authorization: '' },
  });
  assert.equal(error, null);
  const headers = sentHeaders[0];
  assert.ok(headers);
  assert.equal(headers.get('authorization'), '');
  assert.equal(headers.get('apikey'), 'sb_publishable_test');
});

test('an explicit empty guest header also suppresses legacy API-key Bearer fallback', async () => {
  const sentHeaders: Headers[] = [];
  const client = createClient('https://example.supabase.co', 'legacy-anon-key', {
    auth: { persistSession: false },
    global: {
      fetch: async (_input, init) => {
        sentHeaders.push(new Headers(init?.headers));
        return Response.json({ methods: [], mode: 'sandbox' });
      },
    },
  });
  const { error } = await client.functions.invoke('commerce', {
    body: { action: 'methods' },
    headers: { Authorization: '' },
  });
  assert.equal(error, null);
  const headers = sentHeaders[0];
  assert.ok(headers);
  assert.equal(headers.get('authorization'), '');
});
