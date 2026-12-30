import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { Check, ShoppingBag } from 'lucide-react';
import type { Product, PublicSiteData, Service, User, UserRole } from './types.ts';
import { apiRequest } from './lib/api.ts';
import { PublicSite } from './components/PublicSite.tsx';
import { CartPage, CheckoutPage, ProductDetailPage, ServiceDetailPage } from './components/StorePages.tsx';
import type { CartEntry } from './components/StorePages.tsx';
import { AuthView } from './components/AuthView.tsx';
import { CustomerDashboard } from './components/CustomerDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { PageLoader } from './components/PageLoader.tsx';

type AppView = 'public' | 'product-detail' | 'service-detail' | 'cart' | 'checkout' | 'auth' | 'dashboard';

const LOADER_DURATION_MS = 2200;

const VIEW_LABELS: Record<AppView, string> = {
  public: 'Opening Liaqat Digital Agency...',
  'product-detail': 'Loading product details...',
  'service-detail': 'Loading service details...',
  cart: 'Preparing your shopping bag...',
  checkout: 'Loading secure checkout...',
  auth: 'Opening account portal...',
  dashboard: 'Loading your dashboard...',
};

export default function App() {
  const [view, setView] = useState<AppView>('public');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authHintRole, setAuthHintRole] = useState<UserRole | undefined>(undefined);

  // Branded logo loader (initial 2.2s boot + every page transition)
  const [bootDone, setBootDone] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [loaderLabel, setLoaderLabel] = useState('Welcome to Liaqat Digital Agency...');
  const loaderTimerRef = useRef<number | null>(null);

  // Selected catalog items for dedicated detail pages
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [prefillService, setPrefillService] = useState<Service | null>(null);

  // Unified cart state shared across Home, Product Detail, Cart Page, and Checkout Page
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Session token strictly held in React memory (never persisted to localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [publicData, setPublicData] = useState<PublicSiteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);

  useEffect(() => {
    const t = window.setTimeout(() => setBootDone(true), LOADER_DURATION_MS);
    return () => {
      window.clearTimeout(t);
      if (loaderTimerRef.current) window.clearTimeout(loaderTimerRef.current);
    };
  }, []);

  const navigateWithLoader = useCallback((nextView: AppView, afterSwitch?: () => void, customLabel?: string) => {
    if (loaderTimerRef.current) window.clearTimeout(loaderTimerRef.current);
    setLoaderLabel(customLabel || VIEW_LABELS[nextView]);
    setRouteLoading(true);
    setView(nextView);
    window.scrollTo({ top: 0 });
    loaderTimerRef.current = window.setTimeout(() => {
      setRouteLoading(false);
      afterSwitch?.();
    }, LOADER_DURATION_MS);
  }, []);

  const fetchPublicData = useCallback(async () => {
    try {
      const data = await apiRequest<PublicSiteData>('/api/public');
      setPublicData(data);
      if (data.settings.seoTitle) {
        document.title = data.settings.seoTitle;
      }
      const descEl = document.querySelector('meta[name="description"]');
      if (descEl && data.settings.seoDescription) {
        descEl.setAttribute('content', data.settings.seoDescription);
      }
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to Liaqat Digital Agency backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPublicData();
  }, [fetchPublicData]);

  function showCartToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }

  function addToCart(product: Product, quantity = 1) {
    const qty = Math.max(1, quantity);
    setCart((prev) => {
      const existing = prev.find((e) => e.product.id === product.id);
      if (existing) {
        return prev.map((e) =>
          e.product.id === product.id ? { ...e, quantity: e.quantity + qty } : e
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    showCartToast(`Added ${qty} × ${product.name}`);
  }

  function buyNow(product: Product, quantity = 1) {
    const qty = Math.max(1, quantity);
    setCart((prev) => {
      const existing = prev.find((e) => e.product.id === product.id);
      if (existing) {
        return prev.map((e) =>
          e.product.id === product.id ? { ...e, quantity: e.quantity + qty } : e
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    navigateWithLoader('checkout');
  }

  function updateCartQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((e) => (e.product.id === productId ? { ...e, quantity: e.quantity + delta } : e))
        .filter((e) => e.quantity > 0)
    );
  }

  function removeCartItem(productId: string) {
    setCart((prev) => prev.filter((e) => e.product.id !== productId));
  }

  function clearCart() {
    setCart([]);
  }

  function openProductDetail(product: Product) {
    setSelectedProduct(product);
    navigateWithLoader('product-detail', undefined, `Loading ${product.name}...`);
  }

  function openServiceDetail(service: Service) {
    setSelectedService(service);
    navigateWithLoader('service-detail', undefined, `Loading ${service.title}...`);
  }

  function goHome(anchor?: string) {
    if (view === 'public') {
      if (anchor && anchor !== 'home') {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    navigateWithLoader(
      'public',
      () => {
        if (anchor && anchor !== 'home') {
          window.setTimeout(() => {
            document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
          }, 120);
        }
      },
      'Returning to homepage...'
    );
  }

  function openAuth(mode: 'login' | 'register', hintRole?: UserRole) {
    setAuthMode(mode);
    setAuthHintRole(hintRole);
    navigateWithLoader('auth');
  }

  function handleAuthSuccess(newToken: string, loggedInUser: User) {
    setToken(newToken);
    setUser(loggedInUser);
    navigateWithLoader('dashboard');
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    navigateWithLoader('public', undefined, 'Signing you out...');
  }

  function handleViewPublic() {
    void fetchPublicData();
    navigateWithLoader('public');
  }

  function handleRequestServiceFromDetail(service: Service) {
    setPrefillService(service);
    navigateWithLoader('public', undefined, 'Opening inquiry form...');
  }

  const showLoader = loading || !bootDone || routeLoading;

  if (loadError && !loading && bootDone) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Connection issue</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">{loadError || 'Failed to load site content.'}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void fetchPublicData();
          }}
          className="mt-5 h-10 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-500"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* Branded 2.2s Logo Loader across initial load & every page transition */}
      <AnimatePresence>
        {showLoader && (
          <PageLoader
            logoUrl={publicData?.settings.logoImageUrl || '/assets/aistudio/image_02c8c294.png'}
            brandName={publicData?.settings.brandName || 'Liaqat Digital Agency'}
            label={loaderLabel}
            durationMs={LOADER_DURATION_MS}
          />
        )}
      </AnimatePresence>

      {publicData && (
        <AnimatePresence mode="wait">
          {view === 'auth' && (
            <motion.div
              key="view-auth"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <AuthView
                initialMode={authMode}
                hintRole={authHintRole}
                brandName={publicData.settings.brandName}
                onSuccess={handleAuthSuccess}
                onBack={() => navigateWithLoader('public')}
              />
            </motion.div>
          )}

          {view === 'dashboard' && token && user && (
            <motion.div
              key="view-dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {user.role === 'customer' ? (
                <CustomerDashboard
                  token={token}
                  user={user}
                  brandName={publicData.settings.brandName}
                  onUserUpdated={setUser}
                  onViewPublic={handleViewPublic}
                  onLogout={handleLogout}
                />
              ) : (
                <AdminDashboard
                  token={token}
                  user={user}
                  onUserUpdated={setUser}
                  onPublicDataChanged={fetchPublicData}
                  onViewPublic={handleViewPublic}
                  onLogout={handleLogout}
                />
              )}
            </motion.div>
          )}

          {view === 'product-detail' && selectedProduct && (
            <motion.div
              key={`view-product-${selectedProduct.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <ProductDetailPage
                data={publicData}
                product={selectedProduct}
                currentUser={user}
                cartCount={cartCount}
                onAddToCart={addToCart}
                onBuyNow={buyNow}
                onSelectProduct={openProductDetail}
                onGoHome={goHome}
                onOpenCart={() => navigateWithLoader('cart')}
                onOpenAuth={openAuth}
                onEnterDashboard={() => navigateWithLoader('dashboard')}
              />
            </motion.div>
          )}

          {view === 'service-detail' && selectedService && (
            <motion.div
              key={`view-service-${selectedService.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <ServiceDetailPage
                data={publicData}
                service={selectedService}
                currentUser={user}
                cartCount={cartCount}
                onRequestService={handleRequestServiceFromDetail}
                onSelectService={openServiceDetail}
                onGoHome={goHome}
                onOpenCart={() => navigateWithLoader('cart')}
                onOpenAuth={openAuth}
                onEnterDashboard={() => navigateWithLoader('dashboard')}
              />
            </motion.div>
          )}

          {view === 'cart' && (
            <motion.div
              key="view-cart"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <CartPage
                data={publicData}
                cart={cart}
                currentUser={user}
                onUpdateQty={updateCartQty}
                onRemoveItem={removeCartItem}
                onClearCart={clearCart}
                onAddToCart={addToCart}
                onSelectProduct={openProductDetail}
                onProceedCheckout={() => navigateWithLoader('checkout')}
                onGoHome={goHome}
                onOpenAuth={openAuth}
                onEnterDashboard={() => navigateWithLoader('dashboard')}
              />
            </motion.div>
          )}

          {view === 'checkout' && (
            <motion.div
              key="view-checkout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <CheckoutPage
                data={publicData}
                cart={cart}
                currentUser={user}
                onClearCart={clearCart}
                onGoCart={() => navigateWithLoader('cart')}
                onGoHome={goHome}
                onOpenAuth={openAuth}
                onEnterDashboard={() => navigateWithLoader('dashboard')}
              />
            </motion.div>
          )}

          {view === 'public' && (
            <motion.div
              key="view-public"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <PublicSite
                data={publicData}
                currentUser={user}
                cart={cart}
                prefillService={prefillService}
                onPrefillConsumed={() => setPrefillService(null)}
                onAddToCart={addToCart}
                onBuyNow={buyNow}
                onUpdateCartQty={updateCartQty}
                onRemoveCartItem={removeCartItem}
                onSelectProduct={openProductDetail}
                onSelectService={openServiceDetail}
                onOpenCartPage={() => navigateWithLoader('cart')}
                onOpenCheckoutPage={() => navigateWithLoader('checkout')}
                onOpenAuth={openAuth}
                onEnterDashboard={() => navigateWithLoader('dashboard')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Subtle Floating Cart Feedback Toast */}
      <AnimatePresence>
        {toast && view !== 'cart' && view !== 'checkout' && !showLoader && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-5 left-5 z-40 flex items-center gap-3 rounded-xl border border-white/10 bg-[#080E1E] px-4 py-3 text-xs font-medium text-white shadow-xl"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="max-w-[200px] truncate">{toast}</span>
            <button
              type="button"
              onClick={() => {
                setToast(null);
                navigateWithLoader('cart');
              }}
              className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-sky-400 hover:text-sky-300"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              View Bag
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
