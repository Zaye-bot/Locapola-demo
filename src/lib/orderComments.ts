export const ORDER_COMMENTS_KEY = 'locapola_order_comments_v1';
export const ORDER_COMMENTS_EVENT = 'locapola:order-comments-changed';

export interface LocalOrderComment {
  id: string;
  name: string;
  message: string;
  rating: number;
  createdAt: string;
}

const MAX_COMMENTS = 11;
const MAX_NAME_LENGTH = 80;
const MAX_MESSAGE_LENGTH = 1000;

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text || text.length > maxLength) return null;
  return text;
}

function normalizeComment(value: unknown): LocalOrderComment | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Record<string, unknown>;
  const id = cleanText(candidate.id, 120);
  const name = cleanText(candidate.name, MAX_NAME_LENGTH);
  const message = cleanText(candidate.message, MAX_MESSAGE_LENGTH);
  const rating = candidate.rating;
  const createdAt = cleanText(candidate.createdAt, 40);
  if (!id || !name || !message || !Number.isInteger(rating) || Number(rating) < 1 || Number(rating) > 5 || !createdAt) {
    return null;
  }
  if (Number.isNaN(Date.parse(createdAt))) return null;
  return { id, name, message, rating: Number(rating), createdAt };
}

export function parseLocalComments(raw: string | null): LocalOrderComment[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeComment)
      .filter((comment): comment is LocalOrderComment => comment !== null)
      .slice(0, MAX_COMMENTS);
  } catch {
    return [];
  }
}

export function loadLocalComments(): LocalOrderComment[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseLocalComments(window.localStorage.getItem(ORDER_COMMENTS_KEY));
  } catch {
    return [];
  }
}

export function createLocalOrderComment(
  input: { name: string; message: string; rating: number },
  now: Date = new Date(),
): LocalOrderComment | null {
  const name = cleanText(input.name, MAX_NAME_LENGTH);
  const message = cleanText(input.message, MAX_MESSAGE_LENGTH);
  if (!name || !message || !Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5 || Number.isNaN(now.getTime())) {
    return null;
  }
  return {
    id: `local-${now.getTime()}`,
    name,
    message,
    rating: input.rating,
    createdAt: now.toISOString(),
  };
}

export function saveLocalOrderComment(input: {
  name: string;
  message: string;
  rating: number;
}): LocalOrderComment | null {
  if (typeof window === 'undefined') return null;
  const comment = createLocalOrderComment(input);
  if (!comment) return null;
  try {
    const next = [comment, ...loadLocalComments()].slice(0, MAX_COMMENTS);
    window.localStorage.setItem(ORDER_COMMENTS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(ORDER_COMMENTS_EVENT));
    return comment;
  } catch {
    return null;
  }
}

export function subscribeToLocalComments(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === ORDER_COMMENTS_KEY) callback();
  };
  window.addEventListener(ORDER_COMMENTS_EVENT, callback);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(ORDER_COMMENTS_EVENT, callback);
    window.removeEventListener('storage', handleStorage);
  };
}
