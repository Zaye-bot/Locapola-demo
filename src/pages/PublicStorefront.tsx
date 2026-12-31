import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { PurchaseChoiceModal } from '../components/PurchaseChoiceModal';
import { InfoModal, Lightbox, Toast } from '../components/UtilityOverlays';
import { runViewTransition } from '../lib/viewTransitions';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  cartItemKey,
  createCartItem,
  createPurchaseRequest,
  getSelectedCartItems,
  removePurchasedCartItems,
  type PurchaseRequest,
} from '../lib/cart';
import { getCurrentUser, onAuthUserChange, signOut, type AuthUser } from '../lib/auth';
import { paymentReturnMessage } from '../lib/payments';
import { SeoManager } from '../components/SeoManager';
import { ProductPage } from './ProductPage';
import { CategoryPage } from './CategoryPage';
import { NotFoundPage } from './NotFoundPage';
import {
  PUBLIC_NAVIGATION_EVENT,
  categoryPath,
  normalizePathname,
  parsePublicRoute,
  productPath,
  sectionHref,
} from '../lib/routes';

const CART_KEY = 'locapola_cart_v1';
const SECTION_IDS = ['home', 'collection', 'about', 'contact'];

type PendingPurchaseAction = {
  product: Product;
  size?: string;
  qty?: number;
  variant?: string;
  mode?: 'cart' | 'buy-now';
};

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
  const [pathname, setPathname] = useState(() => normalizePathname(window.location.pathname));
  const route = useMemo(() => parsePublicRoute(pathname), [pathname]);
  const [products, setProducts] = useState<Product[]>([]);
  const [infoContent, setInfoContent] = useState(INFO_CONTENT);
  const [lookbookItems, setLookbookItems] = useState(LOOKBOOK_ITEMS);
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const pendingCartActionRef = useRef<PendingPurchaseAction | null>(null);

  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('home');

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [purchaseRequest, setPurchaseRequest] = useState<PurchaseRequest | null>(null);
  const [directCheckoutItems, setDirectCheckoutItems] = useState<CartItem[] | null>(null);
  const [infoKey, setInfoKey] = useState<InfoModalKey | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const handleAddToCartRef = useRef<(product: Product, size?: string, qty?: number, variant?: string) => void>(() => {});
  const handleBuyNowRef = useRef<
    (product: Product, size?: string, qty?: number, variant?: string) => void | Promise<void>
  >(() => {});

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('order_id');
    const transactionStatus = params.get('transaction_status');
    if (!orderId || !transactionStatus) return;
    showToast(paymentReturnMessage(transactionStatus));
    window.history.replaceState({}, '', window.location.pathname);
  }, [showToast]);

  const navigatePublic = useCallback((path: string, replace = false) => {
    const nextPath = path.startsWith('/') ? path : `/${path}`;
    if (replace) window.history.replaceState({}, '', nextPath);
    else window.history.pushState({}, '', nextPath);
    window.dispatchEvent(new Event(PUBLIC_NAVIGATION_EVENT));
  }, []);

  useEffect(() => {
    const syncPathname = () => setPathname(normalizePathname(window.location.pathname));
    window.addEventListener('popstate', syncPathname);
    window.addEventListener(PUBLIC_NAVIGATION_EVENT, syncPathname);
    return () => {
      window.removeEventListener('popstate', syncPathname);
      window.removeEventListener(PUBLIC_NAVIGATION_EVENT, syncPathname);
    };
  }, []);

  // Consolidate the legacy modal/state URLs instead of indexing duplicates.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get('product');
    if (productParam) {
      navigatePublic(productPath(productParam), true);
      return;
    }
    if (params.get('openCart') === '1') {
      navigatePublic('/cart', true);
      setCartOpen(true);
    }
  }, [navigatePublic]);

  useEffect(() => {
    if ('canonicalPath' in route && route.canonicalPath !== pathname) {
      navigatePublic(route.canonicalPath, true);
    }
  }, [navigatePublic, pathname, route]);

  useEffect(() => {
    if (route.kind === 'private' && route.page === 'cart') {
      setCartOpen(true);
      setCheckoutOpen(false);
      setDirectCheckoutItems(null);
    } else if (route.kind === 'private' && route.page === 'checkout') {
      setCheckoutOpen(true);
      setCartOpen(false);
    } else {
      setCartOpen(false);
      setCheckoutOpen(false);
      setDirectCheckoutItems(null);
    }
    if (route.kind !== 'home') setSelectedProduct(null);
  }, [route]);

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
            mode?: 'cart' | 'buy-now';
          };
          const product = products.find((p) => p.id === parsed.productId);
          if (product) {
            pending = {
              product,
              size: parsed.size,
              qty: parsed.qty,
              variant: parsed.variant,
              mode: parsed.mode === 'buy-now' ? 'buy-now' : 'cart',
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
    const { product, size, qty, variant, mode = 'cart' } = pending;
    window.setTimeout(() => {
      if (mode === 'buy-now') void handleBuyNowRef.current?.(product, size, qty, variant);
      else handleAddToCartRef.current?.(product, size, qty, variant);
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
    const anyOverlayOpen =
      cartOpen ||
      checkoutOpen ||
      selectedProduct !== null ||
      purchaseRequest !== null ||
      infoKey !== null ||
      lightboxIdx !== null;

    if (!anyOverlayOpen) return;
    const body = document.body;
    const root = document.documentElement;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverflow = root.style.overflow;
    body.style.overflow = 'hidden';
    root.style.overflow = 'hidden';
    return () => {
      body.style.overflow = previousBodyOverflow;
      root.style.overflow = previousRootOverflow;
    };
  }, [cartOpen, checkoutOpen, selectedProduct, purchaseRequest, infoKey, lightboxIdx]);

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
        if (purchaseRequest !== null) setPurchaseRequest(null);
        else if (lightboxIdx !== null) setLightboxIdx(null);
        else if (infoKey !== null) setInfoKey(null);
        else if (selectedProduct !== null) setSelectedProduct(null);
        else if (checkoutOpen) {
          setCheckoutOpen(false);
          if (route.kind === 'private' && route.page === 'checkout') navigatePublic('/cart');
        } else if (cartOpen) {
          setCartOpen(false);
          if (route.kind === 'private' && route.page === 'cart') navigatePublic(sectionHref('shop'));
        }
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
  }, [lightboxIdx, infoKey, selectedProduct, purchaseRequest, checkoutOpen, cartOpen, lookbookItems.length, navigatePublic, route]);

  const scrollToSection = useCallback((id: string) => {
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback(
    (id: string) => {
      if (route.kind === 'home') {
        scrollToSection(id);
        return;
      }
      navigatePublic(sectionHref(id));
      if (id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
      else window.setTimeout(() => scrollToSection(id), 160);
    },
    [navigatePublic, route.kind, scrollToSection]
  );

  const handleSelectCategoryAndScroll = useCallback(
    (cat: CategoryFilter) => {
      if (cat !== 'All') {
        navigatePublic(categoryPath(cat));
        return;
      }
      if (route.kind === 'home') {
        setActiveCategory('All');
        scrollToSection('shop');
      } else {
        navigatePublic(sectionHref('shop'));
      }
    },
    [navigatePublic, route.kind, scrollToSection]
  );

  const handleOpenProduct = useCallback(
    (product: Product) => {
      if (route.kind === 'home') runViewTransition(() => setSelectedProduct(product));
      else navigatePublic(productPath(product.id));
    },
    [navigatePublic, route.kind]
  );

  const handleRequestPurchase = useCallback(
    (product: Product, size?: string, qty = 1, variant?: string) => {
      setSelectedProduct(null);
      setPurchaseRequest(createPurchaseRequest(product, size, qty, variant));
    },
    [],
  );

  const handleSearchClick = useCallback(() => {
    if (route.kind === 'home') {
      scrollToSection('shop');
      window.setTimeout(() => searchInputRef.current?.focus(), 420);
      return;
    }
    navigatePublic(sectionHref('shop'));
    window.setTimeout(() => {
      scrollToSection('shop');
      searchInputRef.current?.focus();
    }, 180);
  }, [navigatePublic, route.kind, scrollToSection]);

  const handleOpenBag = useCallback(() => navigatePublic('/cart'), [navigatePublic]);

  const closeCart = useCallback(() => {
    setCartOpen(false);
    if (route.kind === 'private' && route.page === 'cart') navigatePublic(sectionHref('shop'));
  }, [navigatePublic, route]);

  const closeCheckout = useCallback(() => {
    setCheckoutOpen(false);
    setDirectCheckoutItems(null);
    if (route.kind === 'private' && route.page === 'checkout') navigatePublic('/cart');
  }, [navigatePublic, route]);

  const redirectWithPendingPurchase = useCallback(
    (
      product: Product,
      size: string | undefined,
      qty: number,
      variant: string | undefined,
      mode: 'cart' | 'buy-now',
    ) => {
      pendingCartActionRef.current = { product, size, qty, variant, mode };
      try {
        window.sessionStorage.setItem(
          'locapola_pending_cart_action',
          JSON.stringify({ productId: product.id, size, qty, variant, mode }),
        );
      } catch {
        // The in-memory fallback still covers the current page lifetime.
      }
      showToast(
        mode === 'buy-now'
          ? 'Silakan masuk dulu untuk melanjutkan pesanan.'
          : 'Silakan masuk dulu untuk menambah ke tas.',
      );
      window.location.href = '/login';
    },
    [showToast],
  );

  const handleAddToCart = useCallback(
    (product: Product, size?: string, qty = 1, variant?: string) => {
      if (!authUser) {
        redirectWithPendingPurchase(product, size, qty, variant, 'cart');
        return;
      }
      const newItem = createCartItem(product, size, qty, variant);
      const key = cartItemKey(newItem);
      setCart((prev) => {
        const idx = prev.findIndex((item) => cartItemKey(item) === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + newItem.qty, selected: true };
          return next;
        }
        return [...prev, newItem];
      });
      const detail = [newItem.variant, newItem.size].filter(Boolean).join(', ');
      showToast(`${product.name} (${detail}) masuk ke tas`);
    },
    [showToast, authUser, redirectWithPendingPurchase]
  );

  const handleBuyNow = useCallback(
    async (product: Product, size?: string, qty = 1, variant?: string) => {
      if (!authUser) {
        redirectWithPendingPurchase(product, size, qty, variant, 'buy-now');
        return;
      }
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          redirectWithPendingPurchase(product, size, qty, variant, 'buy-now');
          return;
        }
      }
      setDirectCheckoutItems([createCartItem(product, size, qty, variant)]);
      setPurchaseRequest(null);
      setCartOpen(false);
      navigatePublic('/checkout');
    },
    [authUser, navigatePublic, redirectWithPendingPurchase]
  );

  useEffect(() => {
    handleAddToCartRef.current = handleAddToCart;
  }, [handleAddToCart]);

  useEffect(() => {
    handleBuyNowRef.current = handleBuyNow;
  }, [handleBuyNow]);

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

  const handleToggleCartItem = useCallback((index: number) => {
    setCart((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index ? { ...item, selected: !(item.selected !== false) } : item,
      ),
    );
  }, []);

  const handleToggleAllCartItems = useCallback(() => {
    setCart((prev) => {
      const allSelected = prev.every((item) => item.selected !== false);
      return prev.map((item) => ({ ...item, selected: !allSelected }));
    });
  }, []);

  const handleCheckout = useCallback(async () => {
    const itemsToCheckout = getSelectedCartItems(cart);
    if (itemsToCheckout.length === 0) {
      showToast('Pilih minimal satu item untuk checkout.');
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
    setDirectCheckoutItems(null);
    setCartOpen(false);
    navigatePublic('/checkout');
  }, [cart, navigatePublic, showToast]);

  const handleCompleteOrder = useCallback(
    (purchasedItems?: CartItem[], orderId?: string) => {
      if (directCheckoutItems) {
        setDirectCheckoutItems(null);
        return;
      }
      if (purchasedItems) setCart((prev) => removePurchasedCartItems(prev, purchasedItems));
      if (orderId) {
        try {
          const record = {
            id: orderId,
            createdAt: new Date().toISOString(),
            items: (purchasedItems ?? []).map((item) => ({
              name: item.name,
              qty: item.qty,
              price: item.price,
              variant: item.variant,
              size: item.size,
            })),
            total: (purchasedItems ?? []).reduce((sum, item) => sum + item.price * item.qty, 0),
          };
          const prevRaw = window.localStorage.getItem('locapola_orders_v1');
          const prev = prevRaw ? JSON.parse(prevRaw) : [];
          const next = Array.isArray(prev) ? [record, ...prev].slice(0, 20) : [record];
          window.localStorage.setItem('locapola_orders_v1', JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
      }
    },
    [directCheckoutItems],
  );

  const selectedCartItems = getSelectedCartItems(cart);
  const checkoutItems = directCheckoutItems ?? selectedCartItems;
  const totalBagCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const loadingCatalog = (
    <section id="shop" className="bg-background">
      <div className="shell-container px-5 pb-20 pt-12 sm:px-8 lg:pb-28">
        <p className="text-sm text-muted">Memuat katalog dari Supabase…</p>
      </div>
    </section>
  );

  const renderMain = () => {
    if (route.kind === 'not-found') return <NotFoundPage />;

    if (route.kind === 'product') {
      if (catalogStatus === 'loading') return loadingCatalog;
      const product = products.find((item) => item.id === route.slug);
      if (!product) return <NotFoundPage />;
      return (
        <ProductPage
          product={product}
          onPurchase={handleRequestPurchase}
          onOpenSizeGuide={() => setInfoKey('size')}
          onNavigate={navigatePublic}
        />
      );
    }

    if (route.kind === 'category') {
      if (catalogStatus === 'loading') return loadingCatalog;
      return (
        <CategoryPage
          category={route.category}
          products={products}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchInputRef={searchInputRef}
          onCategoryChange={handleSelectCategoryAndScroll}
          onOpenProduct={handleOpenProduct}
          onQuickAdd={handleRequestPurchase}
          onNavigate={navigatePublic}
        />
      );
    }

    // Cart and checkout keep the storefront behind their private overlays.
    return (
      <>
        <Hero />
        <AboutSection />
        <CampaignBanner onExplore={() => handleNavigate('shop')} />

        <div id="collection" className="scroll-mt-20" />
        {catalogStatus === 'loading' ? (
          loadingCatalog
        ) : (
          <ProductCatalog
            products={products}
            activeCategory={activeCategory}
            onCategoryChange={handleSelectCategoryAndScroll}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
            onOpenProduct={handleOpenProduct}
            onQuickAdd={handleRequestPurchase}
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
      </>
    );
  };

  return (
    <div className="motion-page-enter min-h-screen bg-background text-foreground">
      <SeoManager route={route} products={products} catalogStatus={catalogStatus} />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-on-ink"
      >
        Skip to content
      </a>

      <Header
        bagCount={totalBagCount}
        activeSection={activeSection}
        authUser={authUser}
        onSignOut={async () => {
          await signOut();
          setAuthUser(null);
          showToast('Kamu sudah keluar.');
        }}
        onNavigate={handleNavigate}
        onSearchClick={handleSearchClick}
        onOpenBag={handleOpenBag}
      />

      <main id="main">{renderMain()}</main>

      <Footer
        products={products}
        onNavigate={handleNavigate}
        onSelectCategory={handleSelectCategoryAndScroll}
        onOpenInfo={setInfoKey}
        onToast={showToast}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={closeCart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onToggleSelect={handleToggleCartItem}
        onToggleSelectAll={handleToggleAllCartItems}
        onContinueShopping={() => {
          setCartOpen(false);
          navigatePublic(sectionHref('shop'));
        }}
        onCheckout={handleCheckout}
      />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => runViewTransition(() => setSelectedProduct(null))}
        onPurchase={handleRequestPurchase}
        onOpenSizeGuide={() => setInfoKey('size')}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={checkoutItems}
        onClose={closeCheckout}
        onCompleteOrder={handleCompleteOrder}
      />

      <PurchaseChoiceModal
        request={purchaseRequest}
        onClose={() => setPurchaseRequest(null)}
        onBuyNow={(request) => {
          setPurchaseRequest(null);
          void handleBuyNow(request.product, request.size, request.qty, request.variant);
        }}
        onAddToCart={(request) => {
          setPurchaseRequest(null);
          handleAddToCart(request.product, request.size, request.qty, request.variant);
        }}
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
