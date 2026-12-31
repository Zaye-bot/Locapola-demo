import { lazy, Suspense } from 'react';
import { isAdminPath, usePathname } from './admin/lib/router';
import PublicStorefront from './pages/PublicStorefront';
import PublicLoginPage from './pages/PublicLoginPage';
import AccountPage from './pages/AccountPage';
import { SeoManager } from './components/SeoManager';
import { parsePublicRoute } from './lib/routes';

// Keep the administrative bundle out of the initial public storefront download.
const AdminApp = lazy(() => import('./admin/AdminApp'));

/**
 * Router tipis berbasis pathname:
 * - /login and /account -> login experience with noindex
 * - /admin/* -> lazy AdminApp with noindex
 * - public product/category routes -> PublicStorefront route layer
 */
export default function App() {
  const pathname = usePathname();
  const route = parsePublicRoute(pathname);

  if (pathname === '/login') {
    return (
      <>
        <SeoManager route={route} />
        <PublicLoginPage />
      </>
    );
  }

  if (pathname === '/account') {
    return (
      <>
        <SeoManager route={route} />
        <AccountPage />
      </>
    );
  }

  if (isAdminPath(pathname)) {
    return (
      <>
        <SeoManager route={route} />
        <Suspense fallback={<p className="p-8 text-sm text-muted">Memuat admin…</p>}>
          <AdminApp />
        </Suspense>
      </>
    );
  }

  return <PublicStorefront />;
}
