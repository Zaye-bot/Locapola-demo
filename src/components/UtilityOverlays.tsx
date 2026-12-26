import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { INFO_CONTENT, LOOKBOOK_ITEMS, type InfoModalKey } from '../data/catalog';

interface InfoModalProps {
  infoKey: InfoModalKey | null;
  onClose: () => void;
}

export function InfoModal({ infoKey, onClose }: InfoModalProps) {
  if (!infoKey) return null;
  const content = INFO_CONTENT[infoKey];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252321]/48 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[88vh] w-full max-w-[38rem] overflow-y-auto rounded-[1.5rem] bg-white p-8 text-[#252321] shadow-[0_25px_50px_-12px_rgba(37,35,33,0.28)] sm:p-9">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup informasi"
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-[#E8DED2] text-[#49372F] transition-colors hover:bg-[#DDD1C3]"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>
        <h2 className="font-editorial mb-4 pr-8 text-2xl font-semibold text-[#49372F]">
          {content.title}
        </h2>
        <div className="space-y-3 text-sm leading-[1.6] text-[#252321]/78">
          {content.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

interface LightboxProps {
  index: number | null;
  onClose: () => void;
  onChangeIndex: (next: number) => void;
}

export function Lightbox({ index, onClose, onChangeIndex }: LightboxProps) {
  if (index === null) return null;
  const item = LOOKBOOK_ITEMS[index];
  if (!item) return null;

  const go = (delta: number) => {
    const next = (index + delta + LOOKBOOK_ITEMS.length) % LOOKBOOK_ITEMS.length;
    onChangeIndex(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252321]/94 p-6 text-white"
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
        className="absolute right-6 top-6 grid h-11 w-11 place-items-center rounded-full bg-white/14 text-white transition-colors hover:bg-white/25"
      >
        <X className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={() => go(-1)}
        aria-label="Gambar sebelumnya"
        className="absolute left-6 grid h-11 w-11 place-items-center rounded-full bg-white/14 text-white transition-colors hover:bg-white/25"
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
        className="absolute right-6 grid h-11 w-11 place-items-center rounded-full bg-white/14 text-white transition-colors hover:bg-white/25"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="absolute bottom-6 text-sm text-white/82">{item.cap}</div>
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
      className={`fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-white/18 bg-[#49372F] px-5 py-3 text-[13px] font-medium text-white shadow-[0_12px_30px_rgba(37,35,33,0.25)] transition-all duration-300 ${
        message ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      {message}
    </div>
  );
}
