import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, CreditCard, KeyRound, LogOut, Package, Save, User, Wallet } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getCurrentUser, onAuthUserChange, signOut, type AuthUser } from '../lib/auth';
import { AccountAvatar } from '../components/AccountAvatar';
import PublicLoginPage from './PublicLoginPage';

interface ProfileRow {
  full_name: string | null;
  phone: string | null;
  created_at: string | null;
}

interface SavedOrder {
  id: string;
  createdAt: string;
  items: { name: string; qty: number; price: number; variant?: string; size?: string }[];
  total: number;
}

const ORDERS_KEY = 'locapola_orders_v1';

function loadSavedOrders(): SavedOrder[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AccountPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [orders, setOrders] = useState<SavedOrder[]>(loadSavedOrders);
  const [trackId, setTrackId] = useState('');
  const [trackResult, setTrackResult] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    void getCurrentUser().then((u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return onAuthUserChange((u) => setUser(u));
  }, []);

  useEffect(() => {
    if (!user || !isSupabaseConfigured || !supabase) return;
    let cancelled = false;
    void (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name, phone, created_at')
        .eq('id', user.id)
        .maybeSingle();
      if (cancelled) return;
      const row = (data as ProfileRow | null) ?? null;
      setProfile(row);
      setName(row?.full_name || user.name || '');
      setPhone(row?.phone || '');
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (authLoading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted">Memuat akun…</div>;
  }
  if (!user) return <PublicLoginPage />;

  const isAdmin = false;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name: name.trim(),
        phone: phone.trim() || null,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      setProfileMsg('Profil berhasil disimpan.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || newPassword.length < 6) {
      setPasswordMsg('Kata sandi minimal 6 karakter.');
      return;
    }
    setSavingPassword(true);
    setPasswordMsg(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setPasswordMsg('Kata sandi berhasil diubah.');
      setNewPassword('');
    } catch (err) {
      setPasswordMsg(err instanceof Error ? err.message : 'Gagal mengubah kata sandi.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    const id = trackId.trim();
    if (!id) return;
    setTracking(true);
    setTrackResult(null);
    try {
      const res = await fetch(`/api/payments/midtrans/status/${encodeURIComponent(id)}`);
      const data = (await res.json().catch(() => null)) as { transaction_status?: string; order_status?: string; error?: string } | null;
      if (!res.ok) throw new Error(data?.error || 'Gagal melacak pesanan.');
      setTrackResult(`Status: ${data?.transaction_status ?? data?.order_status ?? 'tidak diketahui'}`);
    } catch (err) {
      setTrackResult(err instanceof Error ? err.message : 'Gagal melacak pesanan.');
    } finally {
      setTracking(false);
    }
  };

  const memberSince = profile?.created_at ? new Date(profile.created_at).toLocaleDateString('id-ID') : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="shell-container px-4 py-8 sm:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="font-editorial text-2xl font-semibold text-ink">Akun Saya</h1>
          <button
            type="button"
            onClick={async () => { await signOut(); window.location.href = '/'; }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-sm text-ink hover:bg-surface"
          >
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="rounded-2xl border border-line bg-card p-5">
            <div className="flex items-center gap-3">
              <AccountAvatar user={user} className="h-12 w-12" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{name || user.email}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div className="rounded-xl bg-surface px-3 py-2">
                <p className="text-xs text-muted">Saldo Wallet</p>
                <p className="font-semibold text-ink">Rp 0</p>
              </div>
              <div className="rounded-xl bg-surface px-3 py-2">
                <p className="text-xs text-muted">Pesanan Tersimpan</p>
                <p className="font-semibold text-ink">{orders.length}</p>
              </div>
              {memberSince && (
                <div className="rounded-xl bg-surface px-3 py-2">
                  <p className="text-xs text-muted">Bergabung</p>
                  <p className="font-semibold text-ink">{memberSince}</p>
                </div>
              )}
            </div>
          </aside>

          <main className="space-y-6">
            <section className="rounded-2xl border border-line bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <User className="h-5 w-5 text-ink" />
                <h2 className="font-semibold text-ink">Informasi Akun</h2>
              </div>
              <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-muted">Nama</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="field-control w-full" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-muted">Email</label>
                  <input value={user.email ?? ''} disabled className="field-control w-full opacity-70" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-muted">No. HP</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="field-control w-full" />
                </div>
                <div className="sm:col-span-2">
                  {profileMsg && <p className="mb-2 text-xs text-muted">{profileMsg}</p>}
                  <button type="submit" disabled={savingProfile} className="button-primary inline-flex items-center gap-2">
                    <Save className="h-4 w-4" /> {savingProfile ? 'Menyimpan…' : 'Simpan Profil'}
                  </button>
                </div>
              </form>
            </section>

            <section className="rounded-2xl border border-line bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <Wallet className="h-5 w-5 text-ink" />
                <h2 className="font-semibold text-ink">Wallet</h2>
              </div>
              <p className="text-sm text-muted">Saldo saat ini: <span className="font-semibold text-ink">Rp 0</span></p>
              <p className="mt-1 text-xs text-muted">Fitur top up dan riwayat transaksi akan segera tersedia.</p>
              <button type="button" disabled className="button-secondary mt-3 opacity-60">Top Up (Segera)</button>
            </section>

            <section className="rounded-2xl border border-line bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <Package className="h-5 w-5 text-ink" />
                <h2 className="font-semibold text-ink">Lacak Pesanan</h2>
              </div>
              <form onSubmit={handleTrack} className="flex gap-2">
                <input
                  value={trackId}
                  onChange={(e) => setTrackId(e.target.value)}
                  placeholder="Masukkan nomor pesanan"
                  className="field-control flex-1"
                />
                <button type="submit" disabled={tracking} className="button-primary px-4">
                  {tracking ? 'Melacak…' : 'Lacak'}
                </button>
              </form>
              {trackResult && <p className="mt-3 text-sm text-muted">{trackResult}</p>}

              {orders.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Pesanan Tersimpan</p>
                  {orders.map((order) => (
                    <div key={order.id} className="rounded-xl border border-line bg-surface px-3 py-2 text-sm">
                      <p className="font-medium text-ink">{order.id}</p>
                      <p className="text-xs text-muted">{new Date(order.createdAt).toLocaleString('id-ID')} · {order.items.length} item</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-ink" />
                <h2 className="font-semibold text-ink">Ubah Kata Sandi</h2>
              </div>
              <form onSubmit={handleChangePassword} className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kata sandi baru"
                  className="field-control flex-1"
                />
                <button type="submit" disabled={savingPassword} className="button-primary">
                  {savingPassword ? 'Menyimpan…' : 'Ubah'}
                </button>
              </form>
              {passwordMsg && <p className="mt-2 text-xs text-muted">{passwordMsg}</p>}
            </section>
          </main>
        </div>

        <a href="/" className="mt-8 inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke beranda
        </a>
      </div>
    </div>
  );
}
