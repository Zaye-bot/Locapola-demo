import { useEffect, useMemo } from 'react';
import type { Product } from '../data/catalog';
import {
  applySeo,
  describeRoute,
  getRuntimeOrigin,
  type RouteSeoInput,
} from '../lib/seo';
import type { PublicRoute } from '../lib/routes';

interface SeoManagerProps {
  route: PublicRoute;
  products?: ReadonlyArray<Product>;
  catalogStatus?: RouteSeoInput['catalogStatus'];
}

/** Keeps document metadata in sync with the thin pathname router. */
export function SeoManager({
  route,
  products = [],
  catalogStatus = 'ready',
}: SeoManagerProps) {
  const origin = getRuntimeOrigin();
  const descriptor = useMemo(
    () => describeRoute({ route, products, catalogStatus, origin }),
    [route, products, catalogStatus, origin],
  );

  useEffect(() => {
    applySeo(descriptor, origin);
  }, [descriptor, origin]);

  return null;
}
