import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { signOut } from '../lib/auth';
import { BRAND_ASSETS } from '../data/catalog';

export default function PublicLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentEmail, setCurrentEmail] = useState<string | null>(null);

  const redirectAfterAuth = async () => {
    if (!supabase) return;
    const { data: sessionData } = await supabase.auth.getSession();
    const authUser = sessionData.session?.user;
    if (!authUser) return;
    const { data: row, error } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', authUser.id)
      .maybeSingle();
    if (!error && row?.is_active && (row.role === 'owner' || row.role === 'admin')) {
      window.location.href = '/admin/dashboard';
      return;
    }
    // Never leave a non-admin customer session active after the login attempt.
    await supabase.auth.signOut();
    setError('Akun ini belum terdaftar sebagai owner/admin aktif. Minta Owner menambahkan akun kamu.');
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    // Do not auto-redirect an existing session: the user must be able to switch accounts.
    // Only finish an OAuth redirect when the URL carries its callback parameters.
    const isOAuthCallback =
      new URLSearchParams(window.location.search).has('code') ||
      window.location.hash.includes('access_token');
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setCurrentEmail(data.session?.user?.email ?? null);
      if (data.session && isOAuthCallback) void redirectAfterAuth();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setCurrentEmail(session?.user?.email ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleSwitchAccount = async () => {
    setSubmitting(true);
    setError(null);
    setNotice(null);
    await signOut();
    setCurrentEmail(null);
    setPassword('');
    setSubmitting(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    if (!supabase) {
      setError('Supabase belum dikonfigurasi.');
      setSubmitting(false);
      return;
    }
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (err) {
      setError(err.message);
      setSubmitting(false);
      return;
    }
    await redirectAfterAuth();
    setSubmitting(false);
  };

  const handleOAuth = async (provider: 'google' | 'facebook') => {
    if (!supabase) {
      setError('Supabase belum dikonfigurasi.');
      return;
    }
    setError(null);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin + '/login',
        queryParams:
          provider === 'google'
            ? { prompt: 'select_account' }
            : { auth_type: 'rerequest' },
      },
    });
    if (err) setError(err.message);
  };

  const handleForgot = async () => {
    if (!email.trim() || !supabase) {
      setError('Isi email dulu, lalu klik "Forgot password?".');
      return;
    }
    setError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: window.location.origin + '/login',
    });
    if (err) setError(err.message);
    else setNotice('Tautan reset kata sandi dikirim ke email kamu.');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-black/55 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="relative rounded-2xl bg-card p-7 shadow-xl">
          <button
            type="button"
            onClick={() => { window.location.href = '/'; }}
            aria-label="Tutup"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
          >
            <X size={18} aria-hidden="true" />
          </button>

          <div className="mb-5 flex items-center gap-2">
            <img src={BRAND_ASSETS.logo} alt="" aria-hidden="true" className="brand-mark h-9 w-9 object-contain" />
            <p className="brand-wordmark text-3xl text-ink">Locapola</p>
          </div>
          <p className="text-xs uppercase tracking-[0.22em] text-muted">Halaman Login</p>
          <h1 className="mt-2 font-editorial text-2xl font-semibold text-ink">Masuk</h1>

          {currentEmail && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface/60 px-3.5 py-2.5 text-xs text-ink">
              <span className="min-w-0 truncate">Masuk sebagai {currentEmail}</span>
              <button
                type="button"
                onClick={handleSwitchAccount}
                disabled={submitting}
                className="font-semibold underline underline-offset-2 hover:text-ink disabled:opacity-60"
              >
                Keluar &amp; ganti akun
              </button>
            </div>
          )}
          {notice && <div className="mt-4"><div className="mb-4 flex items-center gap-2 rounded-xl border border-[#C3D8C7] bg-[#E5EFE6] px-3.5 py-2.5 text-xs text-[#2F5B3A]">{notice}</div></div>}
          {error && <div className="mt-3 mb-3 flex items-center gap-2 rounded-xl border border-[#D8CACA] bg-[#EEE3E1] px-3.5 py-2.5 text-xs text-[#8A3F3A]">{error}</div>}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Please enter your Phone or Email"
              autoComplete="username"
              required
              className="w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-ink/20"
            />
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Please enter your password"
                autoComplete="current-password"
                required
                className="w-full rounded-xl border border-line bg-card px-3.5 py-2.5 pr-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-ink/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              >
                {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={handleForgot} disabled={submitting} className="text-xs text-muted hover:text-ink">
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-11 w-full items-center justify-center rounded-xl bg-[#f97316] px-4 text-sm font-bold uppercase tracking-wide text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Lock size={14} aria-hidden="true" className="mr-2" />
              {submitting ? 'Memeriksa…' : 'LOGIN'}
            </button>
          </form>

          <div className="mt-5">
            <p className="text-center text-xs text-muted">Or, login with</p>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                onClick={() => handleOAuth('google')}
                disabled={submitting}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-card px-3 text-sm font-medium text-ink hover:bg-surface disabled:opacity-60"
              >
                <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4.5 24 4.5 12.7 4.5 3.5 13.7 3.5 25S12.7 45.5 24 45.5 44.5 36.3 44.5 25c0-1.5-.2-3-.9-4.5z"/>
                  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16.1 18.9 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4.5 24 4.5 16.2 4.5 9.4 8.7 6.3 14.7z"/>
                  <path fill="#4CAF50" d="M24 45.5c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36.8 26.7 37.8 24 37.8c-5.2 0-9.6-3.3-11.2-8l-6.5 5C9.4 41.3 16.2 45.5 24 45.5z"/>
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.3 5.6l6.2 5.2C41.2 35.3 44.5 30.6 44.5 25c0-1.5-.2-3-.9-4.5z"/>
                </svg>
                Google
              </button>
              <button
                type="button"
                onClick={() => handleOAuth('facebook')}
                disabled={submitting}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-card px-3 text-sm font-medium text-ink hover:bg-surface disabled:opacity-60"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="12" fill="#1877F2" />
                  <path fill="#fff" d="M13.3 19v-6.2h2.1l.3-2.4h-2.4V8.9c0-.7.2-1.2 1.2-1.2h1.3V5.5c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3v1.8H8.6v2.4h2.1V19h2.6z"/>
                </svg>
                Facebook
              </button>
            </div>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-muted">
            Tidak bisa masuk? Pastikan email kamu sudah terdaftar. Minta Owner menambahkan akun admin kamu.
          </p>
        </div>

        <a href="/" className="mt-4 block text-center text-xs text-muted hover:text-ink">
          <ArrowLeft size={12} className="mr-1 inline" aria-hidden="true" /> Kembali ke situs publik
        </a>
      </div>
    </div>
  );
}