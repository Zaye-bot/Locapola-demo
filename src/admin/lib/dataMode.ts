import type { AdminPageKey } from './router';

export function shouldShowDemoDataBanner(
  page: AdminPageKey | null,
  sessionMode: 'DEMO' | 'SERVER',
  dataServiceMode: 'DEMO' | 'SUPABASE',
): boolean {
  if (page === 'catalog' || page === 'content') return sessionMode === 'DEMO';
  if (page === 'promotions') return sessionMode === 'DEMO';
  return dataServiceMode === 'DEMO';
}
