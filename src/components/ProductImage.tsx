import { useEffect, useState, type ImgHTMLAttributes } from 'react';

export const PRODUCT_IMAGE_PLACEHOLDER = '/images/product-placeholder.jpg';

interface ProductImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt' | 'onError'> {
  src?: string;
  alt: string;
  fallbackLabel?: string;
  onError?: () => void;
}

/**
 * Keep a consistent image box even when a catalog asset is absent or fails.
 * The generated placeholder is generic and is never presented as a product photo.
 */
export function ProductImage({
  src,
  alt,
  fallbackLabel = 'Foto produk belum tersedia',
  className,
  onError,
  ...imageProps
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [placeholderFailed, setPlaceholderFailed] = useState(false);

  useEffect(() => {
    setFailedSrc(null);
    setPlaceholderFailed(false);
  }, [src]);

  const showPlaceholder = !src || failedSrc === src;

  if (showPlaceholder) {
    if (!placeholderFailed) {
      return (
        <img
          {...imageProps}
          src={PRODUCT_IMAGE_PLACEHOLDER}
          alt={fallbackLabel}
          className={className}
          onError={() => {
            setPlaceholderFailed(true);
            onError?.();
          }}
        />
      );
    }

    return (
      <div
        role="status"
        className={`${className ?? ''} flex items-center justify-center p-4 text-center text-muted`}
      >
        <span className="text-sm leading-relaxed">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      {...imageProps}
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        setFailedSrc(src);
        onError?.();
      }}
    />
  );
}
