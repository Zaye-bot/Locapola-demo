import { useEffect, useState } from 'react';

export function useExitPresence(present: boolean, durationMs = 280): boolean {
  const [mounted, setMounted] = useState(present);

  useEffect(() => {
    if (present) {
      setMounted(true);
      return;
    }
    if (!mounted) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setMounted(false), reduced ? 0 : durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, mounted, present]);

  return mounted;
}
