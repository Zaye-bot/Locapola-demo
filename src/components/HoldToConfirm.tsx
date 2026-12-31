import { useEffect, useRef, useState } from 'react';

export function HoldToConfirm({
  label,
  onConfirm,
  disabled,
}: {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const start = () => {
    if (disabled) return;
    setHolding(true);
    startRef.current = Date.now();
    timerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startRef.current;
      const pct = Math.min(100, (elapsed / 1200) * 100);
      setProgress(pct);
      if (pct >= 100) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setHolding(false);
        setProgress(0);
        onConfirm();
      }
    }, 50);
  };
  const stop = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setHolding(false);
    setProgress(0);
  };

  useEffect(() => () => stop(), []);

  return (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={start}
      onMouseUp={stop}
      onMouseLeave={stop}
      onTouchStart={start}
      onTouchEnd={stop}
      className="relative overflow-hidden rounded-full border border-line bg-card px-4 py-2 text-sm text-ink transition-colors hover:bg-surface disabled:opacity-50"
    >
      <span className="absolute inset-y-0 left-0 bg-accent/20 transition-all" style={{ width: `${progress}%` }} />
      <span className="relative">{holding ? 'Tahan...' : label}</span>
    </button>
  );
}