import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getAdminDataService } from './service';
import type { AdminUser } from '../types/admin';
import type { FitProduct } from '../../fit/recommendation';

const admin: AdminUser = {
  id: 'fit-test-admin',
  name: 'Fit Test Admin',
  email: 'fit-test@example.invalid',
  role: 'Admin',
  status: 'Active',
};

const staff: AdminUser = { ...admin, role: 'Staff' };

const fitProduct: FitProduct = {
  productId: 'viola-top',
  category: 'tops',
  enabled: true,
  sizes: [
    {
      sizeLabel: 'S/M',
      measurements: [{
        type: 'bust', min: 100, max: 100, unit: 'cm', source: 'sample',
        basis: 'garment', verified: false,
      }],
    },
  ],
};

describe('Fit Assistant admin data validation', () => {
  it('requires product-management permission', async () => {
    await assert.rejects(
      getAdminDataService().saveFitProduct(fitProduct, staff),
      /tidak memiliki izin/i,
    );
  });

  it('rejects duplicate size labels', async () => {
    const duplicate = {
      ...fitProduct,
      sizes: [fitProduct.sizes[0], { ...fitProduct.sizes[0] }],
    };
    await assert.rejects(
      getAdminDataService().saveFitProduct(duplicate, admin),
      /unik/i,
    );
  });

  it('does not enable incomplete fit measurements', async () => {
    const incomplete: FitProduct = {
      ...fitProduct,
      sizes: [{ sizeLabel: 'S/M', measurements: [] }],
    };
    await assert.rejects(
      getAdminDataService().saveFitProduct(incomplete, admin),
      /sebelum semua dimensi penting terisi/i,
    );
  });

  it('requires a verification source before accepting verified data', async () => {
    const verifiedWithoutSource: FitProduct = {
      ...fitProduct,
      sizes: [{
        sizeLabel: 'S/M',
        measurements: [{
          ...fitProduct.sizes[0].measurements[0],
          verified: true,
        }],
      }],
    };
    await assert.rejects(
      getAdminDataService().saveFitProduct(verifiedWithoutSource, admin),
      /sumber pemeriksaan/i,
    );
  });
});
