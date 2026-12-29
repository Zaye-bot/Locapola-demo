import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ADMIN_NAV_ITEMS, getAdminNavigation } from './navigation';

describe('Admin navigation', () => {
  it('keeps every page and groups technical features without changing routes', () => {
    const ownerItems = getAdminNavigation('Owner');
    assert.equal(ADMIN_NAV_ITEMS.length, 13);
    assert.equal(new Set(ADMIN_NAV_ITEMS.map((item) => item.key)).size, 13);
    assert.equal(ownerItems.length, 13);
    assert.equal(ownerItems.find((item) => item.key === 'catalog')?.label, 'Produk & Foto');
    assert.equal(ownerItems.find((item) => item.key === 'dashboard')?.label, 'Beranda');

    for (const key of ['products', 'promotions', 'admins', 'audit', 'settings']) {
      assert.equal(ownerItems.find((item) => item.key === key)?.section, 'advanced');
    }
  });

  it('shows Staff only the permitted daily features', () => {
    const staffItems = getAdminNavigation('Staff');
    assert.deepEqual(staffItems.map((item) => item.key), ['dashboard', 'stock', 'orders', 'returns']);
    assert.equal(staffItems.some((item) => item.section === 'advanced'), false);
  });

  it('keeps Admin advanced pages available without exposing Owner-only tools', () => {
    const adminKeys = getAdminNavigation('Admin').map((item) => item.key);
    assert.equal(adminKeys.includes('products'), true);
    assert.equal(adminKeys.includes('audit'), true);
    assert.equal(adminKeys.includes('settings'), true);
    assert.equal(adminKeys.includes('admins'), false);
    assert.equal(adminKeys.includes('promotions'), false);
  });
});
