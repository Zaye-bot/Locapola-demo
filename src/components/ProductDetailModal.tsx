import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { formatIdr, type Product } from '../data/catalog';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, qty: number, variant: string) => void;
  onOpenSizeGuide: () => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onOpenSizeGuide,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [viewMode, setViewMode] = useState<'front' | 'back'>('front');

  useEffect(() => {
    if (!product) return;
    setSelectedVariant(product.variants[0] || '');
    setSelectedSize(product.sizes[0] || 'One Size');
    setQty(1);
    setViewMode('front');
  }, [product]);

  if (!product) return null;

  const activeImg = viewMode === 'back' && product.imgBack ? product.imgBack : product.img;
  const activeMeasurement = product.measurements[selectedSize];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252321]/48 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdpTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-[48rem] overflow-y-auto rounded-[1.5rem] bg-white text-[#252321] shadow-[0_25px_50px_-12px_rgba(37,35,33,0.28)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-[#E8DED2] text-[#49372F] transition-colors hover:bg-[#DDD1C3]"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        <div className="grid grid-cols-1 bg-white sm:grid-cols-[1fr_1.08fr] sm:items-stretch">
          <div className="flex min-w-0 flex-col justify-between gap-5 p-6 sm:p-8">
            <div className="flex flex-col gap-3">
              <div className="tabular-price inline-flex self-start rounded-full bg-[#5E3743] px-5 py-1.5 text-[17px] font-medium tracking-[0.02em] text-white">
                {formatIdr(product.price)}
              </div>
              <h2
                id="pdpTitle"
                className="font-editorial text-2xl font-semibold leading-[1.15] tracking-[-0.01em] text-[#49372F]"
              >
                {product.name}
              </h2>
              <p className="text-sm leading-[1.55] text-[#252321]/76">{product.description}</p>

              {product.variants.length > 0 && (
                <div className="mt-1">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7C7169]">
                    Pilihan Warna
                  </div>
                  <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Pilihan warna">
                    {product.variants.map((variant) => {
                      const active = variant === selectedVariant;
                      const hex = product.swatchColors[variant] || '#E8DED2';
                      return (
                        <button
                          key={variant}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setSelectedVariant(variant)}
                          className="inline-flex items-center gap-3 self-start text-left"
                        >
                          <span
                            className={`h-8 w-8 shrink-0 rounded-full border-[1.5px] border-[#252321] transition-transform duration-200 ${
                              active ? 'scale-105 ring-2 ring-[#5E3743] ring-offset-2' : ''
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                          <span
                            className={`text-[15px] ${
                              active ? 'font-semibold text-[#5E3743]' : 'text-[#252321]'
                            }`}
                          >
                            {variant}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-1">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7C7169]">
                    Ukuran
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSizeGuide}
                    className="text-xs text-[#7C7169] underline hover:text-[#49372F]"
                  >
                    Panduan Ukuran
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                          active
                            ? 'border-[#49372F] bg-[#49372F] text-white'
                            : 'border-[#E2D9CE] bg-white text-[#49372F] hover:border-[#49372F]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
                {activeMeasurement && (
                  <p className="mt-2 text-xs italic text-[#49372F]">{activeMeasurement}</p>
                )}
              </div>

              {product.deets && (
                <div className="pr-1 text-right text-[13px] italic text-[#49372F]">
                  {product.deets}
                </div>
              )}
            </div>

            <div className="border-y border-[#E2D9CE] py-3 text-center">
              <div className="mb-1 text-sm font-bold text-[#111111]">{product.sizeTable.head}</div>
              {product.sizeTable.rows.map((row) => (
                <div key={row} className="tabular-price text-sm leading-[1.55] text-[#252321]">
                  {row}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-[#E2D9CE] bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="grid h-10 w-9 place-items-center text-[#49372F] hover:opacity-70"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-price min-w-[1.75rem] text-center text-sm font-semibold">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Tambah jumlah"
                  className="grid h-10 w-9 place-items-center text-[#49372F] hover:opacity-70"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, selectedSize, qty, selectedVariant);
                  onClose();
                }}
                className="flex-1 rounded-full bg-[#49372F] px-6 py-3 text-[13px] font-medium tracking-[0.02em] text-white transition-colors hover:bg-[#252321]"
              >
                TAMBAH KE TAS
              </button>
            </div>
          </div>

          <div className="relative aspect-[3/4] min-w-0 overflow-hidden bg-white p-5 pt-0 sm:aspect-auto sm:h-full sm:min-h-[29rem] sm:p-5 sm:pl-2">
            {activeImg ? (
              <img
                src={activeImg}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="block h-full w-full rounded-2xl object-cover object-[center_15%]"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
              />
            ) : (
              <div className="flex h-full min-h-[20rem] w-full flex-col items-center justify-center gap-2 rounded-2xl bg-[#E8DED2] p-8 text-center">
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#7C7169]">
                  {product.category}
                </span>
                <span className="font-editorial text-3xl font-medium text-[#49372F]">
                  {product.name}
                </span>
                <span className="text-xs text-[#7C7169]">Katalog Resmi 2027</span>
              </div>
            )}

            {product.imgBack && (
              <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border border-[#E2D9CE] bg-white/92 p-1 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setViewMode('front')}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    viewMode === 'front'
                      ? 'bg-[#49372F] text-white'
                      : 'text-[#49372F] hover:bg-[#E8DED2]'
                  }`}
                >
                  Depan
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('back')}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    viewMode === 'back'
                      ? 'bg-[#49372F] text-white'
                      : 'text-[#49372F] hover:bg-[#E8DED2]'
                  }`}
                >
                  Tampilan Lain
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
