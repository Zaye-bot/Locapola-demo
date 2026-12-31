import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { BRAND_ASSETS, NAV_ITEMS } from '../data/catalog';
import { sectionHref } from '../lib/routes';
import type { AuthUser } from '../lib/auth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { AccountAvatar } from './AccountAvatar';
import { HeaderUtilityIcon } from './HeaderUtilityIcon';

interface HeaderProps {
  bagCount: number;
  activeSection: string;
  authUser?: AuthUser | null;
  onSignOut?: () => void;
  onNavigate: (id: string) => void;
  onSearchClick: () => void;
  onOpenBag: () => void;
}

export function Header({
  bagCount,
  activeSection,
  authUser = null,
  onSignOut,
  onNavigate,
  onSearchClick,
  onOpenBag,
}: HeaderProps) {
  const [tone, setTone] = useState<'top' | 'up' | 'down'>('top');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [adminRole, setAdminRole] = useState<string | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!authUser || !isSupabaseConfigured || !supabase) {
      setAdminRole(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      const { data } = await supabase
        .from('admin_users')
        .select('role,is_active')
        .eq('user_id', authUser.id)
        .maybeSingle();
      if (cancelled) return;
      if (data && data.is_active) setAdminRole(String(data.role));
      else setAdminRole(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [authUser]);
  const accountLabel = authUser?.name || authUser?.email || 'akun';

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [accountMenuOpen]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 24) setTone('top');
      else if (y > lastY + 2) setTone('down');
      else if (y < lastY - 2) setTone('up');
      lastY = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const dark = tone === 'down';

  return (
    <header
      id="siteHeader"
      style={tone === 'top' ? { background: 'transparent', borderBottomColor: 'transparent' } : undefined}
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        dark
          ? tone === 'top'
            ? 'site-header--dark !bg-transparent !border-transparent'
            : 'site-header--dark'
          : tone === 'up'
            ? 'glass border-line/85'
            : tone === 'top'
              ? 'border-transparent bg-transparent'
              : 'border-transparent bg-background/95'
      }`}
    >
      <div className="shell-container flex items-center justify-between gap-2 px-3 py-3.5 sm:gap-4 sm:px-8 sm:py-4">
        <a
          href="/"
          onClick={(event) => {
            event.preventDefault();
            onNavigate('home');
          }}
          className={`flex shrink-0 items-center gap-1.5 transition-transform duration-200 hover:scale-[1.02] sm:gap-2.5 ${
            dark ? 'text-chalk' : 'text-ink'
          }`}
        >
          <img
            src={BRAND_ASSETS.logo}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="brand-mark h-7 w-7 shrink-0 object-contain sm:h-8 sm:w-8"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <img
            src={BRAND_ASSETS.wordmark}
            alt="LOCAPOLA"
            referrerPolicy="no-referrer"
            className="header-wordmark h-6 w-auto shrink-0 object-contain sm:h-7"
          />
        </a>

        <nav className="hidden lg:flex" aria-label="Navigasi utama">
          <ul className="flex items-center gap-6 text-sm font-medium xl:gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={sectionHref(item.id)}
                    onClick={(event) => {
                      event.preventDefault();
                      onNavigate(item.id);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:opacity-100 ${
                      dark
                        ? isActive
                          ? 'font-semibold text-chalk opacity-100'
                          : 'text-chalk/75 hover:text-chalk'
                        : isActive
                          ? 'font-semibold text-ink opacity-100'
                          : 'text-foreground opacity-80'
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="header-utilities flex shrink-0 items-center gap-3 sm:gap-5 lg:gap-6">
          {authUser ? (
            <div ref={accountMenuRef} className="relative flex items-center gap-1">
              <a
                href="/account"
                aria-label={`Akun ${accountLabel}`}
                title={accountLabel}
                className="header-utility"
              >
                <AccountAvatar user={authUser} />
              </a>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                aria-label="Buka menu akun"
                aria-expanded={accountMenuOpen}
                aria-controls="account-menu"
                aria-haspopup="menu"
                className={`grid h-8 w-6 place-items-center rounded-full transition-colors ${
                  dark
                    ? 'text-chalk/80 hover:bg-chalk/15 hover:text-chalk'
                    : 'text-muted hover:bg-surface hover:text-ink'
                }`}
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {accountMenuOpen && (
                <div
                  id="account-menu"
                  className="absolute right-0 top-full mt-2 w-44 rounded-xl border border-line bg-card py-1 shadow-lg z-50"
                >
                  <p className="px-3 py-2 text-xs text-muted truncate">{accountLabel}</p>
                  <a
                    href="/account"
                    onClick={() => setAccountMenuOpen(false)}
                    className="block px-3 py-2 text-sm text-ink hover:bg-surface"
                  >
                    Akun
                  </a>
                  {adminRole && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        window.location.assign('/admin');
                      }}
                      className="w-full px-3 py-2 text-left text-sm text-ink hover:bg-surface"
                    >
                      Developer
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      void onSignOut?.();
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-ink hover:bg-surface"
                  >
                    Keluar
                  </button>
                </div>
              )}
            </div>
          ) : (
            <a
              href="/login"
              aria-label="Masuk owner/admin"
              className="header-utility"
            >
              <HeaderUtilityIcon name="user" />
              <span className="header-utility-label hidden whitespace-nowrap sm:inline">Masuk</span>
            </a>
          )}
          <button
            type="button"
            onClick={onSearchClick}
            aria-label="Cari produk"
            className="header-utility"
          >
            <HeaderUtilityIcon name="search" />
          </button>

          <button
            type="button"
            onClick={onOpenBag}
            aria-label={`Buka tas belanja (${bagCount} item)`}
            className="header-utility"
          >
            <HeaderUtilityIcon name="bag" />
            <span className="header-utility-count tabular-price">
              {bagCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
