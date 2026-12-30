import { useEffect, type RefObject } from 'react';

/** A small, clamped transform that does not require fixed background attachment. */
export function useParallaxImage(
  imageRef: RefObject<HTMLElement | null>,
  speed = 48,
): void {
  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const update = () => {
      frame = 0;
      if (media.matches) {
        image.style.transform = '';
        return;
      }
      const container = image.parentElement;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      const offset = Math.max(-speed / 2, Math.min(speed / 2, (progress - 0.5) * speed));
      image.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0) scale(1.18)`;
    };

    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', requestUpdate);
    } else {
      media.addListener(requestUpdate);
    }
    update();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
      if (typeof media.removeEventListener === 'function') {
        media.removeEventListener('change', requestUpdate);
      } else {
        media.removeListener(requestUpdate);
      }
      image.style.transform = '';
    };
  }, [imageRef, speed]);
}
