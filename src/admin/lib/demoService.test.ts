import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DemoAdminDataService } from './service';
import type { AdminUser } from '../types/admin';

const owner: AdminUser = {
  id: 'demo-owner', name: 'Owner', email: 'owner@demo.locapola', role: 'Owner', status: 'Active',
};

describe('Demo admin data fallback', () => {
  it('persists optional content publication state without changing the real site', async () => {
    const service = new DemoAdminDataService();
    const block = await service.updateContent(
      'content-shipping', 'Pengiriman demo', 'Isi demo yang diperbarui.', owner, false,
    );
    assert.equal(block.isPublished, false);
    assert.equal(block.title, 'Pengiriman demo');
    assert.equal((await service.listContent())[1].isPublished, false);
  });

  it('saves support phone and preserves read-only integration flags', async () => {
    const service = new DemoAdminDataService();
    const settings = await service.updateSettings({
      storeName: 'Toko Demo',
      supportEmail: 'support@demo.locapola',
      supportPhone: '0812-3456-7890',
      lowStockThreshold: 8,
      paymentGatewayIntegrated: true,
    }, owner);
    assert.equal(settings.supportPhone, '0812-3456-7890');
    assert.equal(settings.lowStockThreshold, 8);
    assert.equal(settings.paymentGatewayIntegrated, false);
  });

  it('does not apply a stock adjustment twice for the same idempotency key', async () => {
    const service = new DemoAdminDataService();
    const variant = (await service.listProducts())[0].variants[0];
    const before = variant.stock;
    const movementCount = (await service.listStockMovements()).length;
    const input = {
      variantId: variant.id,
      delta: 2,
      reason: 'Manual adjustment' as const,
      idempotencyKey: 'demo-stock-retry',
    };
    const first = await service.adjustStock(input, owner);
    const retry = await service.adjustStock(input, owner);
    assert.equal(retry.id, first.id);
    assert.equal((await service.listProducts())[0].variants[0].stock, before + 2);
    assert.equal((await service.listStockMovements()).length, movementCount + 1);
  });

  it('requires a refund reference in both adapters', async () => {
    const service = new DemoAdminDataService();
    const returnCase = (await service.listReturns())[0];
    await service.transitionOrderStatus(returnCase.orderId, 'Returned', owner);
    await assert.rejects(
      service.markRefundProcessed(returnCase.id, '  ', owner),
      /Referensi refund wajib/i,
    );
  });
});
