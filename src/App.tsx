import AdminApp from './admin/AdminApp';
import { isAdminPath, usePathname } from './admin/lib/router';
import PublicStorefront from './pages/PublicStorefront';
import PublicLoginPage from './pages/PublicLoginPage';

/**
 * Router tipis berbasis pathname (tanpa dependensi router baru):
 * - /admin/* -> AdminApp (sesi & peran divalidasi di service/backend)
 * - selain itu -> PublicStorefront yang sudah ada, tanpa perubahan perilaku
 */
export default function App() {
  const pathname = usePathname();
  if (pathname === '/login') return <PublicLoginPage />;
  return isAdminPath(pathname) ? <AdminApp /> : <PublicStorefront />;
}
