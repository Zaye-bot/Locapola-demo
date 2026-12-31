import { useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { INFO_CONTENT, LOOKBOOK_ITEMS, type InfoModalKey, type LookbookItem } from '../data/catalog';
import { useExitPresence } from '../hooks/useExitPresence';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { overlayExitClasses } from '../lib/overlayClasses';

type InfoContent = typeof INFO_CONTENT;

interface InfoModalProps {
  infoKey: InfoModalKey | null;
  contentMap?: InfoContent;
  onClose: () => void;
}

export function InfoModal({ infoKey, contentMap, onClose }: InfoModalProps) {
  const mounted = useExitPresence(infoKey !== null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(infoKey !== null && mounted, dialogRef, onClose);
  if (!mounted) return null;
  const map = contentMap ?? INFO_CONTENT;
  const content = map[infoKey ?? 'size'];

  return (
    <div
      aria-hidden={!infoKey}
      inert={!infoKey}
      className={`motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-graphite/55 p-3 sm:p-4 ${overlayExitClasses(infoKey !== null)}`}
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={dialogRef} tabIndex={-1} className={`motion-dialog shadow-dialog dialog-info-max-height relative flex max-h-[88vh] w-full max-w-[38rem] flex-col overflow-hidden rounded-2xl bg-card text-foreground ${infoKey ? '' : 'motion-exit'}`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup informasi"
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>
        <div className="info-modal-scroll min-h-0 flex-1 overflow-y-auto p-8 sm:p-9">
          <h2 className="font-editorial mb-4 pr-8 text-2xl font-semibold text-ink">
            {content.title}
          </h2>
          <div className="space-y-3 text-sm leading-[1.6] text-foreground/78">
            {content.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface LightboxProps {
  index: number | null;
  items?: LookbookItem[];
  onClose: () => void;
  onChangeIndex: (next: number) => void;
}

export function Lightbox({ index, items, onClose, onChangeIndex }: LightboxProps) {
  const list = items ?? LOOKBOOK_ITEMS;
  const mounted = useExitPresence(index !== null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(index !== null && mounted, dialogRef, onClose);
  if (!mounted) return null;
  const activeIndex = index ?? 0;
  const item = list[activeIndex];
  if (!item) return null;

  const go = (delta: number) => {
    const next = (activeIndex + delta + list.length) % list.length;
    onChangeIndex(next);
  };

  return (
    <div
      aria-hidden={index === null}
      inert={index === null}
      ref={dialogRef}
      tabIndex={-1}
      className={`motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-graphite/94 p-6 text-chalk ${overlayExitClasses(index !== null)}`}
      role="dialog"
      aria-modal="true"
      aria-label={item.cap}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup pratinjau"
        className="absolute right-6 top-6 grid h-11 w-11 place-items-center rounded-full bg-chalk/14 text-chalk transition-colors hover:bg-chalk/25"
      >
        <X className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={() => go(-1)}
        aria-label="Gambar sebelumnya"
        className="absolute left-6 grid h-11 w-11 place-items-center rounded-full bg-chalk/14 text-chalk transition-colors hover:bg-chalk/25"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <img
        src={item.src}
        alt={item.cap}
        referrerPolicy="no-referrer"
        className="max-h-[80vh] max-w-[min(90vw,56rem)] rounded-[1.25rem] object-contain"
      />

      <button
        type="button"
        onClick={() => go(1)}
        aria-label="Gambar berikutnya"
        className="absolute right-6 grid h-11 w-11 place-items-center rounded-full bg-chalk/14 text-chalk transition-colors hover:bg-chalk/25"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="absolute bottom-6 text-sm text-chalk/82">{item.cap}</div>
    </div>
  );
}

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-chalk/18 bg-graphite px-5 py-3 text-[13px] font-medium text-chalk shadow-[0_12px_30px_rgba(41,39,35,0.35)] transition-all duration-300 ${
        message ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      {message}
      {message && (
        <span
          key={message}
          aria-hidden="true"
          className="toast-progress absolute bottom-0 left-5 right-5 h-px origin-left bg-chalk/55"
        />
      )}
    </div>
  );
}
