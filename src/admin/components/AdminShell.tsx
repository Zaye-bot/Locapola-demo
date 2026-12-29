import type { ReactNode } from 'react';
import {
  Boxes,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  RotateCcw,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { ADMIN_PAGE_PATHS, type AdminPageKey } from '../lib/router';
import { BRAND_ASSETS } from '../../data/catalog';
import type { AdminUser, PermissionSet } from '../types/admin';
import { hasPermission } from '../lib/permissions';
import { DemoBanner } from './ui';

interface NavItem {
  key: AdminPageKey;
  label: string;
  icon: LucideIcon;
  permission: keyof PermissionSet;
  disabledModule?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Overview', icon: LayoutDashboard, permission: 'canViewDashboard' },
  { key: 'catalog', label: 'Gambar & Katalog Website', icon: ImageIcon, permission: 'canManageProducts' },
  { key: 'content', label: 'Teks Website', icon: FileText, permission: 'canManageContent' },
  { key: 'products', label: 'Katalog Produk (DEMO)', icon: Package, permission: 'canManageProducts' },
  { key: 'stock', label: 'Varian & Stok', icon: Boxes, permission: 'canManageStock' },
  { key: 'orders', label: 'Pesanan', icon: ShoppingBag, permission: 'canManageOrders' },
  { key: 'returns', label: 'Batal / Retur / Refund', icon: RotateCcw, permission: 'canManageOrders' },
  { key: 'customers', label: 'Pelanggan', icon: Users, permission: 'canManageCustomers' },
  { key: 'shipping', label: 'Pengiriman', icon: Truck, permission: 'canManageShipping' },
  { key: 'promotions', label: 'Promosi', icon: Tag, permission: 'canManagePromotions', disabledModule: true },
  { key: 'admins', label: 'Admin Management', icon: ShieldCheck, permission: 'canManageAdmins' },
  { key: 'audit', label: 'Audit Log', icon: ScrollText, permission: 'canViewAuditLog' },
  { key: 'settings', label: 'Pengaturan', icon: Settings, permission: 'canManageSettings' },
];

export function AdminShell({
  user,
  activePage,
  onNavigate,
  onSignOut,
  children,
}: {
  user: AdminUser;
  activePage: AdminPageKey | null;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const visibleItems = NAV_ITEMS.filter((item) => hasPermission(user.role, item.permission));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-on-ink"
      >
        Lewati ke konten utama
      </a>

      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="w-full shrink-0 border-b border-line bg-surface md:w-64 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between gap-2 px-5 py-5 md:block">
            <div>
              <div className="flex items-center gap-2">
                <img
                  src={BRAND_ASSETS.logo}
                  alt=""
                  aria-hidden="true"
                  className="brand-mark brand-mark-on-light h-8 w-8 object-contain"
                />
                <p className="brand-wordmark text-2xl text-ink">Locapola</p>
              </div>
              <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-muted">Admin Console</p>
            </div>
            <a
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-card/70 px-2.5 py-1.5 text-[11px] text-ink hover:bg-card md:mt-4"
            >
              <ExternalLink size={12} /> Situs Publik
            </a>
          </div>

          <nav aria-label="Navigasi admin" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pb-6">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigate(ADMIN_PAGE_PATHS[item.key])}
                  aria-current={active ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-ink text-on-ink'
                      : 'text-ink hover:bg-surface'
                  }`}
                >
                  <Icon size={15} className="shrink-0" />
                  <span>{item.label}</span>
                  {item.disabledModule && <Lock size={11} className="ml-auto opacity-70" />}
                </button>
              );
            })}
          </nav>

          <div className="hidden border-t border-line px-5 py-4 md:block">
            <p className="text-xs font-semibold text-ink">{user.name}</p>
            <p className="truncate text-[11px] text-muted">{user.email}</p>
            <p className="mt-1 text-[11px] font-medium text-plum">Peran: {user.role} (dari sesi)</p>
            <button
              type="button"
              onClick={onSignOut}
              className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
            >
              <LogOut size={13} /> Keluar
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-card/70 px-5 py-3 md:px-8">
            <p className="text-xs text-muted">
              Dashboard Operations · <span className="font-medium text-ink">{activePage ?? 'Tidak dikenal'}</span>
            </p>
            <div className="flex items-center gap-3 text-xs">
              <span className="rounded-full border border-line bg-surface px-2.5 py-1 font-medium text-ink">
                {user.role}
              </span>
              <button type="button" onClick={onSignOut} className="inline-flex items-center gap-1 text-muted hover:text-ink md:hidden">
                <LogOut size={13} /> Keluar
              </button>
            </div>
          </header>

          <main id="admin-main" className="mx-auto w-full max-w-7xl flex-1 px-5 py-6 md:px-8">
            <div className="mb-5">
              <DemoBanner />
            </div>
              <div key={activePage} className="motion-page-enter">
                {children}
              </div>
          </main>
        </div>
      </div>
    </div>
  );
}
