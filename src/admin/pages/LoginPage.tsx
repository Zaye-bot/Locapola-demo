import { useState, type FormEvent } from 'react';
import { ArrowLeft, Lock, ShieldAlert } from 'lucide-react';
import { DEMO_IDENTITIES } from '../data/demoData';
import { AuthError, getAuthService } from '../lib/auth';
import { navigateAdmin } from '../lib/router';
import { ADMIN_PAGE_PATHS } from '../lib/router';
import type { AdminSession } from '../types/admin';
import { Button, Card, DemoBanner, Field, InlineAlert, inputClass } from '../components/ui';
import { BRAND_ASSETS } from '../../data/catalog';

export function LoginPage({ onSignedIn }: { onSignedIn: (session: AdminSession) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session = await getAuthService().signIn(email, password);
      onSignedIn(session);
      navigateAdmin(ADMIN_PAGE_PATHS.dashboard, true);
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Gagal masuk. Coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-md">
        <a href="/" className="mb-6 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
          <ArrowLeft size={14} /> Kembali ke situs publik
        </a>

        <Card className="p-7">
          <div className="mb-5">
            <div className="flex items-center gap-2">
              <img
                src={BRAND_ASSETS.logo}
                alt=""
                aria-hidden="true"
                className="brand-mark h-9 w-9 object-contain"
              />
              <p className="brand-wordmark text-3xl text-ink">Locapola</p>
            </div>
            <p className="mt-1 text-xs uppercase tracking-[0.22em] text-muted">Admin Console</p>
            <h1 className="mt-5 font-editorial text-3xl font-semibold">Masuk Admin</h1>
            <p className="mt-1 text-sm text-muted">
              Akses internal untuk Owner, Admin, dan Staff. Tidak tersedia pendaftaran publik.
            </p>
          </div>

          <div className="mb-4">
            <DemoBanner>
              Gunakan identitas DEMO di bawah. Sesi hanya tersimpan di memori; peran berasal dari direktori identitas, bukan dari input form.
            </DemoBanner>
          </div>

          <div className="my-5 grid gap-2">
            {DEMO_IDENTITIES.map((identity) => (
              <button
                key={identity.id}
                type="button"
                onClick={() => {
                  setEmail(identity.email);
                  setPassword(identity.password);
                  setError(null);
                }}
                className="rounded-xl border border-line bg-card px-3.5 py-2.5 text-left transition-colors hover:border-ink"
              >
                <p className="text-xs font-semibold text-ink">{identity.label}</p>
                <p className="text-[11px] text-muted">{identity.description}</p>
                <p className="mt-0.5 font-mono text-[11px] text-muted">
                  {identity.email} / {identity.password}
                </p>
              </button>
            ))}
          </div>

          <InlineAlert error={error} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Email">
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@demo.locapola"
                className={inputClass}
              />
            </Field>
            <Field label="Kata sandi">
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClass}
              />
            </Field>
            <Button type="submit" disabled={submitting} className="w-full py-2.5">
              <Lock size={14} /> {submitting ? 'Memverifikasi…' : 'Masuk (DEMO)'}
            </Button>
          </form>

          <div className="mt-6 flex items-start gap-2 rounded-xl bg-surface/60 p-3 text-[11px] leading-relaxed text-muted">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-ink" />
            <p>
              Di produksi: autentikasi & peran wajib diverifikasi di server dari tabel peran terlindungi
              (RLS), bukan <code>user_metadata</code>, bukan <code>localStorage</code>, dan bukan input klien.
              Owner pertama dibuat melalui provisioning terpercaya.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
