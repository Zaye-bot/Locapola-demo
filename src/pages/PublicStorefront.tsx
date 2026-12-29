import { useCallback, useEffect, useRef, useState } from 'react';
import {
  INFO_CONTENT,
  LOOKBOOK_ITEMS,
  PRODUCTS,
  type CartItem,
  type CategoryFilter,
  type InfoModalKey,
  type Product,
} from '../data/catalog';
import { fetchCatalogData, buildLookbookItems } from '../lib/catalogApi';
import { Header } from '../components/Header';
import { Hero } from '../components/Hero';
import { ProductCatalog } from '../components/ProductCatalog';
import { CampaignBanner } from '../components/CampaignBanner';
import { CustomerInfoSection } from '../components/CustomerInfoSection';
import { AboutSection } from '../components/AboutSection';
import { Footer } from '../components/Footer';
import { CartDrawer } from '../components/CartDrawer';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { CheckoutModal } from '../components/CheckoutModal';
import { NavMenuOverlay } from '../components/NavMenuOverlay';
import { InfoModal, Lightbox, Toast } from '../components/UtilityOverlays';
import { runViewTransition } from '../lib/viewTransitions';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getCurrentUser, onAuthUserChange, type AuthUser } from '../lib/auth';

const CART_KEY = 'locapola_cart_v1';
const SECTION_IDS = ['home', 'collection', 'about', 'contact'];

function loadCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function PublicStorefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [infoContent, setInfoContent] = useState(INFO_CONTENT);
  const [lookbookItems, setLookbookItems] = useState(LOOKBOOK_ITEMS);
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const pendingCartActionRef = useRef<{ product: Product; size?: string; qty?: number; variant?: string } | null>(null);

  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('home');

  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [infoKey, setInfoKey] = useState<InfoModalKey | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const handleAddToCartRef = useRef<(product: Product, size?: string, qty?: number, variant?: string) => void>(() => {});

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  useEffect(() => {
    void getCurrentUser().then(setAuthUser);
    return onAuthUserChange(setAuthUser);
  }, []);

  useEffect(() => {
    if (!authUser) return;
    let pending = pendingCartActionRef.current;
    if (!pending) {
      try {
        const raw = window.sessionStorage.getItem('locapola_pending_cart_action');
        if (raw) {
          const parsed = JSON.parse(raw) as {
            productId: string;
            size?: string;
            qty?: number;
            variant?: string;
          };
          const product = products.find((p) => p.id === parsed.productId);
          if (product) {
            pending = {
              product,
              size: parsed.size,
              qty: parsed.qty,
              variant: parsed.variant,
            };
          }
        }
      } catch {
        // ignore
      }
    }
    if (!pending) return;
    pendingCartActionRef.current = null;
    try {
      window.sessionStorage.removeItem('locapola_pending_cart_action');
    } catch {
      // ignore
    }
    const { product, size, qty, variant } = pending;
    window.setTimeout(() => {
      handleAddToCartRef.current?.(product, size, qty, variant);
    }, 0);
  }, [authUser, products]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchCatalogData();
        if (cancelled) return;
        setProducts(data.products);
        setInfoContent(data.infoContent);
        setLookbookItems(buildLookbookItems(data.products));
        setCatalogStatus('ready');
      } catch (err) {
        if (cancelled) return;
        // Fallback to local catalog so the site still works during local dev
        // when Supabase env vars are not configured.
        console.error('Gagal memuat katalog dari Supabase, pakai data lokal:', err);
        setProducts(PRODUCTS);
        setInfoContent(INFO_CONTENT);
        setLookbookItems(LOOKBOOK_ITEMS);
        setCatalogError(err instanceof Error ? err.message : 'Gagal memuat katalog.');
        setCatalogStatus('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    if (catalogStatus === 'loading') return;
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get('product');
    if (productParam) {
      const found = products.find((p) => p.id === productParam);
      if (found) setSelectedProduct(found);
    }
    if (params.get('openCart') === '1') {
      window.setTimeout(() => setCartOpen(true), 250);
    }
  }, [catalogStatus, products]);

  useEffect(() => {
    const anyOverlayOpen =
      menuOpen ||
      cartOpen ||
      checkoutOpen ||
      selectedProduct !== null ||
      infoKey !== null ||
      lightboxIdx !== null;

    document.body.style.overflow = anyOverlayOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen, cartOpen, checkoutOpen, selectedProduct, infoKey, lightboxIdx]);

  useEffect(() => {
    const onScroll = () => {
      const scrollY = window.scrollY + 180;
      let current = 'home';
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollY) current = id;
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxIdx !== null) setLightboxIdx(null);
        else if (infoKey !== null) setInfoKey(null);
        else if (selectedProduct !== null) setSelectedProduct(null);
        else if (checkoutOpen) setCheckoutOpen(false);
        else if (cartOpen) setCartOpen(false);
        else if (menuOpen) setMenuOpen(false);
      } else if (lightboxIdx !== null && e.key === 'ArrowLeft') {
        setLightboxIdx((idx) =>
          idx === null ? null : (idx - 1 + lookbookItems.length) % lookbookItems.length
        );
      } else if (lightboxIdx !== null && e.key === 'ArrowRight') {
        setLightboxIdx((idx) => (idx === null ? null : (idx + 1) % lookbookItems.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, infoKey, selectedProduct, checkoutOpen, cartOpen, menuOpen, lookbookItems.length]);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, []);

  const handleSelectCategoryAndScroll = useCallback(
    (cat: CategoryFilter) => {
      setActiveCategory(cat);
      scrollToSection('shop');
    },
    [scrollToSection]
  );

  const handleSearchClick = useCallback(() => {
    scrollToSection('shop');
    window.setTimeout(() => searchInputRef.current?.focus(), 420);
  }, [scrollToSection]);

  const handleAddToCart = useCallback(
    (product: Product, size?: string, qty = 1, variant?: string) => {
      if (!authUser) {
        pendingCartActionRef.current = { product, size, qty, variant };
        try {
          window.sessionStorage.setItem(
            'locapola_pending_cart_action',
            JSON.stringify({ productId: product.id, size, qty, variant })
          );
        } catch {
          // ignore
        }
        showToast('Silakan masuk dulu untuk menambah ke tas.');
        window.location.href = '/login';
        return;
      }
      const chosenSize = size || product.sizes[0] || 'One Size';
      const chosenVariant = variant || product.variants[0] || '';
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.id === product.id && i.size === chosenSize && i.variant === chosenVariant
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + qty };
          return next;
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            img: product.img,
            size: chosenSize,
            variant: chosenVariant,
            qty,
          },
        ];
      });
      const detail = [chosenVariant, chosenSize].filter(Boolean).join(', ');
      showToast(`${product.name} (${detail}) masuk ke tas`);
    },
    [showToast, authUser]
  );

  useEffect(() => {
    handleAddToCartRef.current = handleAddToCart;
  }, [handleAddToCart]);

  const handleUpdateQty = useCallback((index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const item = next[index];
      if (!item) return prev;
      const newQty = item.qty + delta;
      if (newQty <= 0) next.splice(index, 1);
      else next[index] = { ...item, qty: newQty };
      return next;
    });
  }, []);

  const handleRemoveItem = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleCheckout = useCallback(async () => {
    if (cart.length === 0) {
      showToast('Tas belanja kamu masih kosong.');
      return;
    }
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        showToast('Silakan masuk dulu untuk melanjutkan pesanan.');
        window.location.href = '/login';
        return;
      }
    }
    setCartOpen(false);
    setCheckoutOpen(true);
  }, [cart.length, showToast]);

  const totalBagCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="motion-page-enter min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-on-ink"
      >
        Skip to content
      </a>

      <Header
        bagCount={totalBagCount}
        activeSection={activeSection}
        onNavigate={scrollToSection}
        onSearchClick={handleSearchClick}
        onOpenBag={() => setCartOpen(true)}
        onOpenMenu={() => setMenuOpen(true)}
      />
      <NavMenuOverlay
        open={menuOpen}
        products={products}
        onClose={() => setMenuOpen(false)}
        onNavigate={scrollToSection}
        onSelectCategory={handleSelectCategoryAndScroll}
        onOpenProduct={(product) => runViewTransition(() => setSelectedProduct(product))}
      />

      <main id="main">
        <Hero onExplore={() => scrollToSection('shop')} />

        <AboutSection />

        <CampaignBanner onExplore={() => scrollToSection('shop')} />

        <div id="collection" className="scroll-mt-20" />
        {catalogStatus === 'loading' ? (
          <section id="shop" className="bg-background">
            <div className="shell-container px-5 pb-20 pt-12 sm:px-8 lg:pb-28">
              <p className="text-sm text-muted">Memuat katalog dari Supabase…</p>
            </div>
          </section>
        ) : (
          <ProductCatalog
            products={products}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
            onOpenProduct={(product) => runViewTransition(() => setSelectedProduct(product))}
            onQuickAdd={(product) => handleAddToCart(product)}
          />
        )}

        {catalogStatus === 'error' && catalogError ? (
          <div className="shell-container px-5 pb-6 sm:px-8">
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Katalog ditampilkan dari data lokal karena koneksi Supabase gagal: {catalogError}
            </p>
          </div>
        ) : null}

        <CustomerInfoSection infoContent={infoContent} />

      </main>

      <Footer
        products={products}
        onNavigate={scrollToSection}
        onSelectCategory={handleSelectCategoryAndScroll}
        onOpenInfo={setInfoKey}
        onToast={showToast}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onContinueShopping={() => {
          setCartOpen(false);
          scrollToSection('shop');
        }}
        onCheckout={handleCheckout}
      />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => runViewTransition(() => setSelectedProduct(null))}
        onAddToCart={handleAddToCart}
        onOpenSizeGuide={() => setInfoKey('size')}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        onClose={() => setCheckoutOpen(false)}
        onCompleteOrder={() => setCart([])}
      />

      <InfoModal infoKey={infoKey} contentMap={infoContent} onClose={() => setInfoKey(null)} />

      <Lightbox
        index={lightboxIdx}
        items={lookbookItems}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />

      <Toast message={toastMsg} />
    </div>
  );
}
