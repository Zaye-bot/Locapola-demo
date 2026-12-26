import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LOOKBOOK_ITEMS,
  PRODUCTS,
  type CartItem,
  type CategoryFilter,
  type InfoModalKey,
  type Product,
} from './data/catalog';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CategorySpread } from './components/CategorySpread';
import { ProductCatalog } from './components/ProductCatalog';
import { PromoSection } from './components/PromoSection';
import { CampaignBanner } from './components/CampaignBanner';
import { LookbookSection } from './components/LookbookSection';
import { CustomerInfoSection } from './components/CustomerInfoSection';
import { AboutSection } from './components/AboutSection';
import { Footer } from './components/Footer';
import { NavMenuOverlay } from './components/NavMenuOverlay';
import { CartDrawer } from './components/CartDrawer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CheckoutModal } from './components/CheckoutModal';
import { InfoModal, Lightbox, Toast } from './components/UtilityOverlays';

const CART_KEY = 'locapola_cart_v1';
const SECTION_IDS = ['home', 'collection', 'shop', 'promo', 'about', 'contact'];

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

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('home');

  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [infoKey, setInfoKey] = useState<InfoModalKey | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get('product');
    if (productParam) {
      const found = PRODUCTS.find((p) => p.id === productParam);
      if (found) setSelectedProduct(found);
    }
    if (params.get('openCart') === '1') {
      window.setTimeout(() => setCartOpen(true), 250);
    }
  }, []);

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
          idx === null ? null : (idx - 1 + LOOKBOOK_ITEMS.length) % LOOKBOOK_ITEMS.length
        );
      } else if (lightboxIdx !== null && e.key === 'ArrowRight') {
        setLightboxIdx((idx) => (idx === null ? null : (idx + 1) % LOOKBOOK_ITEMS.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, infoKey, selectedProduct, checkoutOpen, cartOpen, menuOpen]);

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
      if (cat === 'Bottoms') {
        showToast('Menampilkan koleksi Bottoms termasuk Ivy Pleats Pants.');
      }
    },
    [scrollToSection, showToast]
  );

  const handleSearchClick = useCallback(() => {
    scrollToSection('shop');
    window.setTimeout(() => searchInputRef.current?.focus(), 420);
  }, [scrollToSection]);

  const handleAddToCart = useCallback(
    (product: Product, size?: string, qty = 1, variant?: string) => {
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
    [showToast]
  );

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

  const handleCheckout = useCallback(() => {
    if (cart.length === 0) {
      showToast('Tas belanja kamu masih kosong.');
      return;
    }
    setCartOpen(false);
    setCheckoutOpen(true);
  }, [cart.length, showToast]);

  const handleSocialClick = useCallback(() => {
    showToast('Tautan media sosial belum terhubung di mode pratinjau.');
  }, [showToast]);

  const totalBagCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="min-h-screen bg-[#F7F4EF] text-[#252321]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-[#49372F] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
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

      <main id="main">
        <Hero />

        <CategorySpread onSelectCategory={(cat) => handleSelectCategoryAndScroll(cat)} />

        <ProductCatalog
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchInputRef={searchInputRef}
          onOpenProduct={setSelectedProduct}
          onQuickAdd={(product) => handleAddToCart(product)}
        />

        <PromoSection />

        <CampaignBanner onExplore={() => scrollToSection('shop')} />

        <LookbookSection onOpenLightbox={(idx) => setLightboxIdx(idx)} />

        <CustomerInfoSection onOpenProduct={setSelectedProduct} />

        <AboutSection
          onOpenProduct={setSelectedProduct}
          onExploreCatalog={() => scrollToSection('shop')}
        />
      </main>

      <Footer
        onNavigate={scrollToSection}
        onSelectCategory={handleSelectCategoryAndScroll}
        onOpenInfo={setInfoKey}
        onSocialClick={handleSocialClick}
        onToast={showToast}
      />

      <NavMenuOverlay
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={scrollToSection}
        onSelectCategory={handleSelectCategoryAndScroll}
        onOpenProduct={setSelectedProduct}
        onSocialClick={handleSocialClick}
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
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onOpenSizeGuide={() => setInfoKey('size')}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        onClose={() => setCheckoutOpen(false)}
        onCompleteOrder={() => setCart([])}
      />

      <InfoModal infoKey={infoKey} onClose={() => setInfoKey(null)} />

      <Lightbox
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />

      <Toast message={toastMsg} />
    </div>
  );
}
