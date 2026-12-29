import type { ProductAvailability } from '../lib/inventory';
import { formatProductAvailability, PRODUCT_RATING_LABEL } from '../lib/productMeta';

interface ProductMetaProps {
  availability?: ProductAvailability;
  className?: string;
}

export function ProductMeta({ availability, className = '' }: ProductMetaProps) {
  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5 text-muted ${className}`}>
      <span>{formatProductAvailability(availability)}</span>
      <span aria-hidden="true">·</span>
      <span>{PRODUCT_RATING_LABEL}</span>
    </div>
  );
}
