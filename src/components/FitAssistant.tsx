import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Product } from '../data/catalog';
import {
  recommendSize,
  getRequiredBodyMeasurements,
  validateBodyMeasurements,
  type BodyMeasurements,
  type FitPreference,
} from '../fit/recommendation';
import { buildFitProduct } from '../fit/productFitData';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface FitAssistantProps {
  product: Product;
  selectedVariant: string;
  onClose: () => void;
  onSelectSize: (size: string) => void;
}

const EMPTY_BODY: BodyMeasurements = {
  bust: null,
  waist: null,
  hips: null,
  height: null,
  weight: null,
};

const PREFERENCE_LABELS: Record<FitPreference, { title: string; description: string }> = {
  fitted: { title: 'Fitted', description: 'Lebih mengikuti siluet tubuh.' },
  regular: { title: 'Regular', description: 'Ruang gerak seimbang untuk sehari-hari.' },
  loose: { title: 'Loose', description: 'Terasa lebih lapang dan santai.' },
};

export function FitAssistant({ product, selectedVariant, onClose, onSelectSize }: FitAssistantProps) {
  const fitProduct = useMemo(() => buildFitProduct(product), [product]);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [body, setBody] = useState<BodyMeasurements>(EMPTY_BODY);
  const [preference, setPreference] = useState<FitPreference>('regular');
  const dialogRef = useRef<HTMLElement>(null);
  useDialogFocus(true, dialogRef, onClose);
  const recommendation = fitProduct && step === 3
    ? recommendSize(fitProduct, body, preference, selectedVariant)
    : undefined;
  const validation = validateBodyMeasurements(body);
  const requiredMeasurements = fitProduct ? getRequiredBodyMeasurements(fitProduct.category) : [];

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const updateMeasurement = (key: keyof BodyMeasurements, raw: string) => {
    const value = raw === '' ? null : Number(raw);
    setBody((current) => ({ ...current, [key]: value }));
  };

  const field = (
    key: keyof BodyMeasurements,
    label: string,
    unit: string,
    required: boolean,
    hint: string,
  ) => (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-sm text-ink">
        <span>{label}</span>
        <span className="text-xs text-muted">{required ? 'Diperlukan' : 'Opsional'}</span>
      </span>
      <span className="flex items-center border-b border-subtle focus-within:border-ink">
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.1"
          value={body[key] ?? ''}
          onChange={(event) => updateMeasurement(key, event.target.value)}
          aria-label={`${label}, ${unit}`}
          aria-describedby={`${key}-hint`}
          className="w-full bg-transparent py-2 text-base text-foreground outline-none"
        />
        <span className="pr-1 text-sm text-muted">{unit}</span>
      </span>
      <span id={`${key}-hint`} className="mt-1 block text-xs leading-5 text-muted">{hint}</span>
      {validation.errors[key] && <span className="mt-1 block text-xs text-[var(--locapola-danger)]">{validation.errors[key]}</span>}
    </label>
  );

  return (
    <div
      className="motion-backdrop fixed inset-0 z-[70] grid place-items-center bg-graphite/65 p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fit-assistant-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="motion-dialog relative max-h-[92vh] dialog-max-height w-full max-w-xl overflow-y-auto bg-background px-5 py-7 text-foreground sm:px-9 sm:py-9"
      >
        <button type="button" onClick={onClose} aria-label="Tutup Fit Assistant" className="absolute right-4 top-4 grid h-10 w-10 place-items-center text-ink">
          <X size={18} />
        </button>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          FIT ASSISTANT · {step} / 3
        </p>
        <h2 id="fit-assistant-title" className="pr-10 font-editorial text-3xl font-semibold text-ink">
          {step === 1 ? 'Mulai dari ukuran tubuh' : step === 2 ? 'Pilih rasa pakai' : 'Estimasi ukuran Anda'}
        </h2>
        <p className="mt-2 text-sm text-muted">{product.name}</p>

        {step === 1 && (
          <div className="mt-6 space-y-4">
            <p className="text-sm leading-6 text-ink">
              Ukur lingkar tubuh dengan pita ukur yang rata dan tidak terlalu ketat. Tinggi dan berat bersifat opsional—tidak digunakan untuk menebak lingkar tubuh.
            </p>
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {field('bust', 'Lingkar dada', 'cm', requiredMeasurements.includes('bust'), 'Ukur melingkar di bagian dada yang paling penuh.')}
              {field('waist', 'Lingkar pinggang', 'cm', requiredMeasurements.includes('waist'), 'Ukur di bagian pinggang alami.')}
              {field('hips', 'Lingkar pinggul', 'cm', requiredMeasurements.includes('hips'), 'Ukur di bagian pinggul yang paling penuh.')}
              {field('height', 'Tinggi badan', 'cm', false, 'Berdiri tegak tanpa alas kaki.')}
              {field('weight', 'Berat badan', 'kg', false, 'Opsional dan bukan pengganti ukuran lingkar.')}
            </div>
            {!fitProduct && <p className="text-sm text-muted">Data ukuran produk belum tersedia.</p>}
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={!fitProduct || !validation.valid || requiredMeasurements.some((key) => body[key] == null)}
              className="button-primary mt-2 w-full disabled:cursor-not-allowed"
            >
              LANJUTKAN
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="mt-7">
            <fieldset>
              <legend className="mb-4 text-sm text-ink">Bagaimana Anda ingin pakaian ini terasa?</legend>
              <div className="space-y-2">
                {(Object.keys(PREFERENCE_LABELS) as FitPreference[]).map((option) => (
                  <label key={option} className={`flex cursor-pointer items-center gap-3 border-b px-1 py-4 ${preference === option ? 'border-ink' : 'border-line'}`}>
                    <input type="radio" name="fit-preference" value={option} checked={preference === option} onChange={() => setPreference(option)} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{PREFERENCE_LABELS[option].title}</span>
                      <span className="mt-1 block text-xs text-muted">{PREFERENCE_LABELS[option].description}</span>
                    </span>
                    <span aria-hidden="true" className={`h-3 w-3 rounded-full ${option === 'fitted' ? 'bg-ash' : option === 'regular' ? 'bg-pumice' : 'bg-surface-2'}`} />
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-7 flex gap-3">
              <button type="button" onClick={() => setStep(1)} className="button-secondary flex-1 px-4">KEMBALI</button>
              <button type="button" onClick={() => setStep(3)} className="button-primary flex-1 px-4">LIHAT ESTIMASI</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-6">
            {recommendation?.kind === 'best-match' ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">UKURAN YANG PALING MENDEKATI</p>
                <p className="mt-1 font-editorial text-4xl font-semibold text-ink">{recommendation.recommended.sizeLabel}</p>
                <p className="mt-3 text-sm leading-6 text-ink">
                  Dipilih berdasarkan ruang ukuran pakaian terhadap lingkar tubuh dan preferensi {PREFERENCE_LABELS[preference].title.toLowerCase()} Anda. Ini bukan probabilitas atau jaminan fit.
                </p>
                <ul className="mt-4 space-y-2 border-y border-line py-4 text-sm text-ink">
                  {recommendation.recommended.details.map((detail) => <li key={detail}>{detail}</li>)}
                </ul>
                {recommendation.alternative && (
                  <p className="mt-4 text-sm text-ink">
                    Alternatif: <strong>{recommendation.alternative.sizeLabel}</strong> — ruang pakaian berbeda sekitar {Math.round(Math.abs(recommendation.alternative.ease - recommendation.recommended.ease))} cm pada ukuran utama.
                  </p>
                )}
                <p className="mt-4 text-xs leading-5 text-muted">{recommendation.note} Model, konstruksi, toleransi ukur, dan bahan yang belum diketahui dapat memengaruhi hasil.</p>
                <button
                  type="button"
                  onClick={() => { onSelectSize(recommendation.recommended.sizeLabel); onClose(); }}
                  className="button-primary mt-6 w-full"
                >
                  PILIH {recommendation.recommended.sizeLabel}
                </button>
              </>
            ) : (
              <div className="border-y border-line py-5">
                <h3 className="font-editorial text-2xl font-semibold text-ink">Belum dapat menentukan ukuran</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {recommendation?.reasons.join(' ') || 'Data ukuran produk belum tersedia.'} Silakan lihat detail produk atau hubungi customer service Locapola.
                </p>
              </div>
            )}
            <button type="button" onClick={() => setStep(1)} className="mt-4 text-sm text-ink underline underline-offset-4">Ubah ukuran tubuh</button>
          </div>
        )}
      </section>
    </div>
  );
}
