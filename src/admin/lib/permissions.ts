import type { AdminRole, PermissionSet } from '../types/admin';

export const ROLE_PERMISSIONS: Record<AdminRole, PermissionSet> = {
  Owner: {
    canViewDashboard: true,
    canManageProducts: true,
    canManageStock: true,
    canManageOrders: true,
    canManageCustomers: true,
    canManageContent: true,
    canManageShipping: true,
    canManagePromotions: true,
    canManageAdmins: true,
    canViewAuditLog: true,
    canManageSettings: true,
  },
  Admin: {
    canViewDashboard: true,
    canManageProducts: true,
    canManageStock: true,
    canManageOrders: true,
    canManageCustomers: true,
    canManageContent: true,
    canManageShipping: true,
    canManagePromotions: false,
    canManageAdmins: false,
    canViewAuditLog: true,
    canManageSettings: true,
  },
  Staff: {
    canViewDashboard: true,
    canManageProducts: false,
    canManageStock: true,
    canManageOrders: true,
    canManageCustomers: false,
    canManageContent: false,
    canManageShipping: false,
    canManagePromotions: false,
    canManageAdmins: false,
    canViewAuditLog: false,
    canManageSettings: false,
  },
};

export function hasPermission(role: AdminRole, permission: keyof PermissionSet): boolean {
  return ROLE_PERMISSIONS[role][permission];
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  Owner: 'Owner',
  Admin: 'Admin',
  Staff: 'Staff',
};
