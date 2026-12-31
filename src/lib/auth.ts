import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type AuthUser = Pick<User, 'id' | 'email'> & {
  name?: string;
  avatarUrl?: string;
};

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return normalizeUser(data.user);
}

export function onAuthUserChange(callback: (user: AuthUser | null) => void) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ? normalizeUser(session.user) : null);
  });
  return () => data.subscription.unsubscribe();
}

export async function signInWithGoogle(): Promise<{ error?: string }> {
  if (!supabase) {
    return { error: 'Login Google belum tersedia karena Supabase belum dikonfigurasi.' };
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin + window.location.pathname,
    },
  });
  if (error) return { error: error.message };
  return {};
}

const FLASH_TOAST_KEY = 'locapola_flash_toast';

export function setFlashToast(message: string): void {
  try {
    window.sessionStorage.setItem(FLASH_TOAST_KEY, message);
  } catch {
    // ignore storage errors
  }
}

export function consumeFlashToast(): string | null {
  try {
    const message = window.sessionStorage.getItem(FLASH_TOAST_KEY);
    if (message) window.sessionStorage.removeItem(FLASH_TOAST_KEY);
    return message;
  } catch {
    return null;
  }
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  try {
    // Local scope always clears this browser session, even when the network fails.
    await supabase.auth.signOut({ scope: 'local' });
  } catch {
    // Fall through to the token cleanup below.
  }
  try {
    await supabase.auth.signOut();
  } catch {
    // The session is already cleared locally.
  }
  try {
    const clearAuthKeys = (storage: Storage) => {
      Object.keys(storage)
        .filter((key) => key.startsWith('sb-') && key.includes('auth-token'))
        .forEach((key) => storage.removeItem(key));
    };
    clearAuthKeys(window.localStorage);
    clearAuthKeys(window.sessionStorage);
  } catch {
    // ignore storage errors
  }
}

function normalizeUser(user: User): AuthUser {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    undefined;
  const avatarUrl =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    undefined;
  return { id: user.id, email: user.email ?? undefined, name, avatarUrl };
}
