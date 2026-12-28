import { DEMO_IDENTITIES } from '../data/demoData';
import type { AdminSession, AdminUser } from '../types/admin';

export interface AuthService {
  readonly mode: 'DEMO' | 'SERVER';
  getSession(): Promise<AdminSession | null>;
  signIn(email: string, password: string): Promise<AdminSession>;
  signOut(): Promise<void>;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

/**
 * Adapter DEMO: sesi hanya disimpan di memori (tidak pernah di localStorage),
 * sehingga refresh halaman mengharuskan login ulang. Peran berasal dari direktori
 * identitas DEMO di sisi "server" tiruan, bukan dari input peran pengguna.
 *
 * Untuk produksi, ganti dengan adapter SERVER yang:
 * - memverifikasi sesi/token di server (HttpOnly cookie / server-side session),
 * - membaca peran dari tabel peran/admin terlindungi (RLS), BUKAN user_metadata,
 * - tidak pernah menerima peran dari form login atau payload klien.
 */
class DemoAuthService implements AuthService {
  readonly mode = 'DEMO' as const;
  private session: AdminSession | null = null;

  async getSession(): Promise<AdminSession | null> {
    return this.session;
  }

  async signIn(email: string, password: string): Promise<AdminSession> {
    const normalizedEmail = email.trim().toLowerCase();
    const identity = DEMO_IDENTITIES.find((item) => item.email === normalizedEmail);
    if (!identity || identity.password !== password) {
      throw new AuthError('Email atau kata sandi DEMO tidak sesuai.');
    }
    const user: AdminUser = {
      id: identity.id,
      name: identity.label.replace(' (DEMO)', ''),
      email: identity.email,
      role: identity.id === 'demo-owner' ? 'Owner' : identity.id === 'demo-admin' ? 'Admin' : 'Staff',
      status: 'Active',
      lastLoginAt: new Date().toISOString(),
    };
    this.session = {
      user,
      mode: 'DEMO',
      signedInAt: new Date().toISOString(),
    };
    return this.session;
  }

  async signOut(): Promise<void> {
    this.session = null;
  }
}

const demoAuthService = new DemoAuthService();

export function getAuthService(): AuthService {
  // Titik pergantian ke adapter SERVER setelah backend/Supabase disetujui & diprovisioning.
  return demoAuthService;
}
