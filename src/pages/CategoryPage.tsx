import type { CategoryFilter, Product } from '../data/catalog';
import { Breadcrumb } from '../components/Breadcrumb';
import { ProductCatalog } from '../components/ProductCatalog';
import { categoryPath, type CatalogCategory } from '../lib/routes';
import type { RefObject } from 'react';

interface CategoryPageProps {
  category: CatalogCategory;
  products: Product[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onCategoryChange: (category: CategoryFilter) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onNavigate: (path: string) => void;
}

export function CategoryPage({
  category,
  products,
  searchQuery,
  onSearchChange,
  searchInputRef,
  onCategoryChange,
  onOpenProduct,
  onQuickAdd,
  onNavigate,
}: CategoryPageProps) {
  const count = products.filter((product) => product.category === category).length;
  return (
    <>
      <Breadcrumb
        items={[
          { name: 'Beranda', path: '/' },
          { name: category, path: categoryPath(category) },
        ]}
        onNavigate={onNavigate}
      />
      <section className="bg-background">
        <div className="shell-container px-5 pb-2 pt-8 sm:px-8">
          <h1 className="font-editorial text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[3.25rem]">
            {category}
          </h1>
          <p className="mt-3 max-w-[48ch] text-sm leading-[1.6] text-muted">
            {count} produk dalam kategori {category}. Pilih produk untuk melihat warna, ukuran, dan detail.
          </p>
        </div>
      </section>
      <ProductCatalog
        products={products}
        activeCategory={category}
        onCategoryChange={onCategoryChange}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        searchInputRef={searchInputRef}
        onOpenProduct={onOpenProduct}
        onQuickAdd={onQuickAdd}
      />
    </>
  );
}
