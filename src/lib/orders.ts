const ORDERED_EMAILS_KEY = 'locapola_ordered_emails_v1';

function loadOrderedEmails(): string[] {
  try {
    const raw = window.localStorage.getItem(ORDERED_EMAILS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function markOrdered(email: string): void {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;
  try {
    const list = loadOrderedEmails();
    if (!list.includes(normalized)) {
      list.push(normalized);
      window.localStorage.setItem(ORDERED_EMAILS_KEY, JSON.stringify(list));
    }
  } catch {
    // ignore storage errors
  }
}

export function hasOrdered(email: string | undefined): boolean {
  if (!email) return false;
  return loadOrderedEmails().includes(email.trim().toLowerCase());
}
