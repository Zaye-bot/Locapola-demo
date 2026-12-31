import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Boxes,
  ChevronDown,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  RotateCcw,
  ScrollText,
  Settings,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ADMIN_PAGE_PATHS, type AdminPageKey } from '../lib/router';
import { ADMIN_NAV_ITEMS, getAdminNavigation, type AdminNavItem } from '../lib/navigation';
import { BRAND_ASSETS } from '../../data/catalog';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { AdminUser } from '../types/admin';

const NAV_ICONS: Record<AdminPageKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  catalog: ImageIcon,
  products: Package,
  stock: Boxes,
  orders: ShoppingBag,
  returns: RotateCcw,
  customers: Users,
  shipping: Truck,
  content: FileText,
  promotions: Tag,
  admins: ShieldCheck,
  audit: ScrollText,
  settings: Settings,
};

function SidebarContent({
  idPrefix,
  user,
  mainItems,
  advancedItems,
  advancedOpen,
  onToggleAdvanced,
  activePage,
  onNavigate,
  onSignOut,
}: {
  idPrefix: string;
  user: AdminUser;
  mainItems: AdminNavItem[];
  advancedItems: AdminNavItem[];
  advancedOpen: boolean;
  onToggleAdvanced: () => void;
  activePage: AdminPageKey | null;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}) {
  const renderItem = (item: AdminNavItem) => {
    const Icon = NAV_ICONS[item.key];
    const active = activePage === item.key;
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => onNavigate(ADMIN_PAGE_PATHS[item.key])}
        aria-current={active ? 'page' : undefined}
        className={`flex w-full shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
          item.section === 'advanced' ? 'pl-8' : ''
        } ${active ? 'bg-ink text-on-ink' : 'text-ink hover:bg-surface'}`}
      >
        <Icon size={15} className="shrink-0" />
        <span>{item.label}</span>
        {item.disabledModule && <Lock size={11} className="ml-auto opacity-70" />}
      </button>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-col gap-3 px-5 py-5">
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
          <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-muted">Pengelolaan Toko</p>
        </div>
        <a
          href="/"
          className="inline-flex w-fit items-center gap-1 rounded-lg border border-line bg-card/70 px-2.5 py-1.5 text-[11px] text-ink hover:bg-card"
        >
          <ExternalLink size={12} /> Lihat Website
        </a>
      </div>

      <nav aria-label="Navigasi admin" className="flex-1 overflow-y-auto px-3 pb-3 md:pb-6">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          Menu utama
        </p>
        <div className="flex flex-col gap-1">{mainItems.map(renderItem)}</div>

        {advancedItems.length > 0 && (
          <div className="mt-2 border-t border-line pt-2">
            <button
              type="button"
              onClick={onToggleAdvanced}
              aria-expanded={advancedOpen}
              aria-controls={`${idPrefix}-advanced-nav`}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-ink hover:bg-background"
            >
              <Settings2 size={15} className="shrink-0" />
              <span>Pengaturan Lanjutan</span>
              <ChevronDown size={14} className={`ml-auto transition-transform ${advancedOpen ? 'rotate-180' : ''}`} />
            </button>
            <div id={`${idPrefix}-advanced-nav`} className={`mt-1 flex flex-col gap-1 ${advancedOpen ? '' : 'hidden'}`}>
              {advancedItems.map(renderItem)}
            </div>
          </div>
        )}
      </nav>

      <div className="mt-auto border-t border-line px-5 py-4">
        <p className="text-xs font-semibold text-ink">{user.name}</p>
        <p className="truncate text-[11px] text-muted">{user.email}</p>
        <p className="mt-1 text-[11px] font-medium text-plum">Masuk sebagai {user.role}</p>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
        >
          <LogOut size={13} /> Keluar
        </button>
      </div>
    </div>
  );
}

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
  const visibleItems = getAdminNavigation(user.role);
  const mainItems = visibleItems.filter((item) => item.section === 'main');
  const advancedItems = visibleItems.filter((item) => item.section === 'advanced');
  const activeIsAdvanced = advancedItems.some((item) => item.key === activePage);
  const [advancedOpen, setAdvancedOpen] = useState(activeIsAdvanced);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const activeLabel = ADMIN_NAV_ITEMS.find((item) => item.key === activePage)?.label ?? 'Halaman Admin';

  useDialogFocus(sidebarOpen, drawerRef, () => setSidebarOpen(false));

  useEffect(() => {
    if (activeIsAdvanced) setAdvancedOpen(true);
  }, [activeIsAdvanced]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const desktop = window.matchMedia('(min-width: 768px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setSidebarOpen(false);
    };
    desktop.addEventListener('change', closeOnDesktop);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      desktop.removeEventListener('change', closeOnDesktop);
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  const handleSidebarNavigate = (path: string) => {
    setSidebarOpen(false);
    onNavigate(path);
  };

  const handleSidebarSignOut = () => {
    setSidebarOpen(false);
    onSignOut();
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-on-ink"
      >
        Lewati ke konten utama
      </a>

      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="hidden w-64 shrink-0 border-r border-line bg-surface md:sticky md:top-0 md:flex md:h-screen md:flex-col">
          <SidebarContent
            idPrefix="admin-desktop"
            user={user}
            mainItems={mainItems}
            advancedItems={advancedItems}
            advancedOpen={advancedOpen}
            onToggleAdvanced={() => setAdvancedOpen((open) => !open)}
            activePage={activePage}
            onNavigate={onNavigate}
            onSignOut={onSignOut}
          />
        </aside>

        {sidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="absolute inset-0 bg-graphite/50"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <div
              ref={drawerRef}
              id="admin-mobile-sidebar"
              role="dialog"
              aria-modal="true"
              aria-label="Menu admin"
              tabIndex={-1}
              className="motion-drawer relative flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-surface shadow-xl focus:outline-none"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Menu admin</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Tutup menu admin"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink hover:bg-background"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <SidebarContent
                  idPrefix="admin-mobile"
                  user={user}
                  mainItems={mainItems}
                  advancedItems={advancedItems}
                  advancedOpen={advancedOpen}
                  onToggleAdvanced={() => setAdvancedOpen((open) => !open)}
                  activePage={activePage}
                  onNavigate={handleSidebarNavigate}
                  onSignOut={handleSidebarSignOut}
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-card/70 px-5 py-3 md:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka menu admin"
                aria-expanded={sidebarOpen}
                aria-controls="admin-mobile-sidebar"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:bg-background md:hidden"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
              <p className="text-xs text-muted">
                Admin Locapola · <span className="font-medium text-ink">{activeLabel}</span>
              </p>
            </div>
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
            <div key={activePage} className="motion-page-enter">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
