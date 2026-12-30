import { useEffect, useRef, type RefObject } from 'react';

/**
 * Apply a subtle vertical parallax to an element based on scroll position.
 * Disabled automatically when the user prefers reduced motion or on touch
 * devices where fixed backgrounds break (iOS Safari).
 */
export function useParallax<T extends HTMLElement>(
  speed = 0.12,
  maxOffset = 80
): RefObject<T | null> {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    // Skip on coarse pointers (mobile) where transform parallax can jank.
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (coarse) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < 0 || rect.top > vh) return;
      const center = rect.top + rect.height / 2;
      const progress = (center - vh / 2) / (vh / 2);
      const offset = Math.max(-maxOffset, Math.min(maxOffset, progress * -speed * 100));
      node.style.transform = `translate3d(0, ${offset}px, 0)`;
    };

    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [speed, maxOffset]);

  return ref;
}
