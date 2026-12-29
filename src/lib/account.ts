export interface AccountIdentity {
  name?: string;
  email?: string;
}

export function getAccountInitials(user: AccountIdentity): string {
  const source = user.name?.trim() || user.email?.split('@')[0]?.trim() || '';
  const parts = source.split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return initials || 'A';
}

export function getSafeAvatarUrl(value: string | undefined): string | undefined {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    if (url.username || url.password) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}
