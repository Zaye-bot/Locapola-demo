import { useCallback, useEffect, useState } from 'react';

export type AdminPageKey =
  | 'dashboard'
  | 'catalog'
  | 'catalog-create'
  | 'products'
  | 'stock'
  | 'stock-edit'
  | 'orders'
  | 'returns'
  | 'customers'
  | 'shipping'
  | 'content'
  | 'promotions'
  | 'admins'
  | 'audit'
  | 'settings';

export const ADMIN_PAGE_PATHS: Record<AdminPageKey, string> = {
  dashboard: '/admin/dashboard',
  catalog: '/admin/catalog',
  'catalog-create': '/admin/catalog/new',
  products: '/admin/products',
  stock: '/admin/stock',
  'stock-edit': '/admin/stock/edit',
  orders: '/admin/orders',
  returns: '/admin/returns',
  customers: '/admin/customers',
  shipping: '/admin/shipping',
  content: '/admin/content',
  promotions: '/admin/promotions',
  admins: '/admin/admins',
  audit: '/admin/audit',
  settings: '/admin/settings',
};

export const ADMIN_LOGIN_PATH = '/admin/login';

const PATH_TO_PAGE = new Map<string, AdminPageKey>(
  (Object.entries(ADMIN_PAGE_PATHS) as [AdminPageKey, string][]).map(([key, path]) => [
    path,
    key,
  ])
);

const NAVIGATION_EVENT = 'locapola:admin-navigate';

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function normalizePath(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

export function parseAdminPage(pathname: string): AdminPageKey | null {
  const path = normalizePath(pathname);
  if (path === '/admin') return 'dashboard';
  return PATH_TO_PAGE.get(path) ?? null;
}

export function navigateAdmin(path: string, replace = false): void {
  if (normalizePath(window.location.pathname) === normalizePath(path)) return;
  if (replace) {
    window.history.replaceState({}, '', path);
  } else {
    window.history.pushState({}, '', path);
  }
  window.dispatchEvent(new Event(NAVIGATION_EVENT));
  window.scrollTo({ top: 0 });
}

export function usePathname(): string {
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const sync = () => setPathname(normalizePath(window.location.pathname));
    window.addEventListener('popstate', sync);
    window.addEventListener(NAVIGATION_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAVIGATION_EVENT, sync);
    };
  }, []);

  return pathname;
}

export function useNavigateAdmin(): (path: string, replace?: boolean) => void {
  return useCallback((path: string, replace = false) => navigateAdmin(path, replace), []);
}
