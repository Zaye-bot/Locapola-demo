import { createClient } from '@supabase/supabase-js';

const MAX_ITEMS = 50;
const MAX_QTY = 20;

export class PricingError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'PricingError';
    this.status = status;
  }
}

function readText(value, max, label) {
  if (typeof value !== 'string') throw new PricingError(`${label} tidak valid.`);
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) throw new PricingError(`${label} tidak valid.`);
  return trimmed;
}

export function parseCartItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > MAX_ITEMS) {
    throw new PricingError('Keranjang belanja kosong atau tidak valid.');
  }
  return rawItems.map((raw) => {
    if (!raw || typeof raw !== 'object') throw new PricingError('Item keranjang tidak valid.');
    const id = readText(raw.id, 80, 'Produk keranjang');
    const qty = raw.qty;
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      throw new PricingError('Jumlah produk tidak valid.');
    }
    const variant = typeof raw.variant === 'string' ? raw.variant.trim().slice(0, 60) : '';
    const size = typeof raw.size === 'string' ? raw.size.trim().slice(0, 60) : '';
    return { id, variant, size, qty };
  });
}

function sameText(a, b) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export async function priceCartItems(rawItems) {
  const items = parseCartItems(rawItems);
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new PricingError('Supabase belum dikonfigurasi untuk verifikasi harga.', 503);
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const slugs = [...new Set(items.map((item) => item.id))];
  const { data, error } = await supabase
    .from('products')
    .select(
      'slug,name,base_price_idr,product_variants(color_name,size_name,is_active,price_override_idr)'
    )
    .in('slug', slugs)
    .eq('status', 'published');

  if (error) {
    throw new PricingError('Gagal memeriksa harga produk di database.', 503);
  }

  const products = new Map((data ?? []).map((product) => [product.slug, product]));
  return items.map((item) => {
    const product = products.get(item.id);
    if (!product) {
      throw new PricingError('Ada produk di keranjang yang sudah tidak dijual.');
    }
    const variants = (product.product_variants ?? []).filter((variant) => variant.is_active);
    const bySize = variants.filter((variant) => !item.size || sameText(variant.size_name, item.size));
    const variant = item.variant
      ? bySize.find((candidate) => sameText(candidate.color_name, item.variant))
      : bySize[0];
    if (!variant) {
      throw new PricingError(`${product.name} tidak tersedia untuk pilihan warna dan ukuran itu.`);
    }
    const unitPrice = Number(variant.price_override_idr ?? product.base_price_idr);
    if (!Number.isInteger(unitPrice) || unitPrice < 1) {
      throw new PricingError(`Harga ${product.name} belum valid.`);
    }
    return {
      id: product.slug,
      name: product.name,
      variant: variant.color_name,
      size: variant.size_name,
      unitPrice,
      qty: item.qty,
    };
  });
}
