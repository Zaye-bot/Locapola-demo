import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldShowDemoDataBanner } from './dataMode';

test('demo banner follows the data source rather than the login session', () => {
  assert.equal(shouldShowDemoDataBanner('dashboard', 'SERVER', 'DEMO'), true);
  assert.equal(shouldShowDemoDataBanner('orders', 'SERVER', 'DEMO'), true);
  assert.equal(shouldShowDemoDataBanner('catalog', 'SERVER', 'DEMO'), false);
  assert.equal(shouldShowDemoDataBanner('content', 'SERVER', 'DEMO'), false);
  assert.equal(shouldShowDemoDataBanner('catalog', 'DEMO', 'SUPABASE'), true);
  assert.equal(shouldShowDemoDataBanner('dashboard', 'SERVER', 'SUPABASE'), false);
});
