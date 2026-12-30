import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  Truck,
} from 'lucide-react';
import type { Order, Product, PublicSiteData, Service, User } from '../types.ts';
import { apiRequest } from '../lib/api.ts';
import { buildWhatsAppUrl, discountPercent, formatPKR, safeExternalUrl } from '../lib/format.ts';
import { MediaFrame } from './MediaFrame.tsx';

export interface CartEntry {
  product: Product;
  quantity: number;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const IMG_AGENCY_SHOWCASE = '/src/assets/images/agency_digital_showcase_1798620748695.jpg';
const IMG_MARKETPLACE_DISPLAY = '/src/assets/images/marketplace_curated_display_1798620748405.jpg';

interface StoreChromeProps {
  data: PublicSiteData;
  currentUser: User | null;
  cartCount: number;
  onGoHome: (anchor?: string) => void;
  onOpenCart: () => void;
  onOpenAuth: (mode: 'login' | 'register', hintRole?: 'customer' | 'admin' | 'super_admin') => void;
  onEnterDashboard: () => void;
  children: ReactNode;
}

function StoreChrome({
  data,
  currentUser,
  cartCount,
  onGoHome,
  onOpenCart,
  onOpenAuth,
  onEnterDashboard,
  children,
}: StoreChromeProps) {
  const { settings } = data;
  const logoImg = safeExternalUrl(settings.logoImageUrl || '/assets/aistudio/image_02c8c294.png');
  const waGeneral = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.brandName}, I would like to discuss a digital service or product order.`
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080E1E]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onGoHome()}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-bold tracking-tight text-white"
          >
            <img
              src={logoImg}
              alt="TDZ logo"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full object-cover ring-1 ring-amber-400/60"
            />
            <span>{settings.logoText || 'Liaqat Digital'}</span>
          </button>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Store navigation">
            {[
              { label: 'Home', anchor: 'home' },
              { label: 'Services', anchor: 'services' },
              { label: 'Products', anchor: 'products' },
              { label: 'Portfolio', anchor: 'portfolio' },
              { label: 'Contact', anchor: 'contact' },
            ].map((item) => (
              <button
                key={item.anchor}
                type="button"
                onClick={() => onGoHome(item.anchor)}
                className="shrink-0 whitespace-nowrap text-sm font-medium text-slate-300 transition-colors hover:text-white"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open cart page (${cartCount} items)`}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/30 hover:text-white"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="tabular-nums">{cartCount}</span>
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={onEnterDashboard}
                className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
              >
                Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-auto border-t border-white/10 bg-[#080E1E] text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <img
              src={logoImg}
              alt="TDZ official logo"
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-full object-cover ring-1 ring-amber-400/50"
            />
            <span className="font-display font-semibold text-white">{settings.brandName}</span>
            <span aria-hidden="true">·</span>
            <span>{settings.address}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <button type="button" onClick={() => onGoHome('products')} className="hover:text-white">
              Products
            </button>
            <button type="button" onClick={() => onGoHome('services')} className="hover:text-white">
              Services
            </button>
            <a href={waGeneral} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">
              WhatsApp ({settings.contactPhone})
            </a>
            <span aria-hidden="true">·</span>
            <span>
              Developed by{' '}
              <a
                href="https://jronix-software-solutions.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-sky-400 underline decoration-sky-400/40 underline-offset-4 transition-colors hover:text-sky-300"
              >
                Jronix Software Solutions
              </a>
            </span>
          </div>
        </div>
      </footer>

      <a
        href={waGeneral}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Liaqat Digital Agency on WhatsApp"
        className="fixed bottom-5 right-5 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
      >
        <MessageCircle className="h-6 w-6" aria-hidden="true" />
      </a>
    </div>
  );
}

function CheckoutStepper({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { id: 1 as const, num: '01.', label: 'Shopping Bag' },
    { id: 2 as const, num: '02.', label: 'Checkout Details' },
    { id: 3 as const, num: '03.', label: 'Order Confirmation' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-slate-200 pb-5">
      {steps.map((step, idx) => {
        const done = current > step.id;
        const active = current === step.id;
        return (
          <div key={step.id} className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums transition-colors ${
                  done
                    ? 'bg-emerald-600 text-white'
                    : active
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : step.id}
              </span>
              <span
                className={`text-sm font-medium whitespace-nowrap ${
                  active ? 'text-slate-900 font-semibold' : done ? 'text-emerald-700' : 'text-slate-400'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <ChevronRight className="hidden h-4 w-4 text-slate-300 sm:block" aria-hidden="true" />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* =========================================================================
   1. PRODUCT DETAIL PAGE
   ========================================================================= */
interface ProductDetailPageProps {
  data: PublicSiteData;
  product: Product;
  currentUser: User | null;
  cartCount: number;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onSelectProduct: (product: Product) => void;
  onGoHome: (anchor?: string) => void;
  onOpenCart: () => void;
  onOpenAuth: (mode: 'login' | 'register', hintRole?: 'customer' | 'admin' | 'super_admin') => void;
  onEnterDashboard: () => void;
}

export function ProductDetailPage({
  data,
  product,
  currentUser,
  cartCount,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
  onGoHome,
  onOpenCart,
  onOpenAuth,
  onEnterDashboard,
}: ProductDetailPageProps) {
  const { settings, products } = data;
  const gallery = useMemo(() => {
    const unique = Array.from(
      new Set([product.imageUrl, IMG_MARKETPLACE_DISPLAY, IMG_AGENCY_SHOWCASE].filter(Boolean))
    );
    return unique;
  }, [product.imageUrl]);

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedBanner, setAddedBanner] = useState(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'delivery'>('overview');

  const currentSrc = gallery[activeImage] || product.imageUrl;
  const off = discountPercent(product.pricePKR, product.compareAtPKR);
  const savings = Math.max(0, product.compareAtPKR - product.pricePKR);
  const related = useMemo(
    () =>
      products
        .filter((p) => p.id !== product.id)
        .sort((a, b) => (a.category === product.category ? -1 : b.category === product.category ? 1 : 0))
        .slice(0, 4),
    [products, product.id, product.category]
  );

  function handleAdd() {
    onAddToCart(product, quantity);
    setAddedBanner(true);
    window.setTimeout(() => setAddedBanner(false), 3200);
  }

  return (
    <StoreChrome
      data={data}
      currentUser={currentUser}
      cartCount={cartCount}
      onGoHome={onGoHome}
      onOpenCart={onOpenCart}
      onOpenAuth={onOpenAuth}
      onEnterDashboard={onEnterDashboard}
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <button type="button" onClick={() => onGoHome()} className="hover:text-slate-900">
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <button type="button" onClick={() => onGoHome('products')} className="hover:text-slate-900">
            Products
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>{product.category}</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="truncate font-medium text-slate-900">{product.name}</span>
        </nav>

        <button
          type="button"
          onClick={() => onGoHome('products')}
          className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-blue-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Catalog
        </button>

        {/* Main 2-Column Sticky PDP */}
        <div className="mt-6 grid items-start gap-10 lg:grid-cols-12">
          {/* Left: Gallery */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="lg:col-span-7 lg:sticky lg:top-24"
          >
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSrc}
                  initial={{ opacity: 0, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                >
                  <MediaFrame
                    src={currentSrc}
                    alt={product.name}
                    title={product.name}
                    subtitle={product.category}
                    accentTone={product.accentTone}
                    kind="product"
                    className="aspect-[4/3] w-full"
                    imgClassName="hover:scale-105 transition-transform duration-500"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {gallery.length > 1 && (
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {gallery.map((img, i) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    aria-label={`View image ${i + 1}`}
                    className={`overflow-hidden rounded-xl border bg-white transition-all ${
                      activeImage === i
                        ? 'border-blue-600 ring-2 ring-blue-600/20'
                        : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={safeExternalUrl(img)}
                      alt={`${product.name} preview ${i + 1}`}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Right: Contiguous Purchase Module */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
            className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-blue-600">{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{product.sku}</span>
              <span aria-hidden="true">·</span>
              <span className={product.stock > 0 ? 'font-medium text-emerald-700' : 'text-rose-600'}>
                {product.stock > 0 ? `In stock (${product.stock})` : 'Out of stock'}
              </span>
            </div>

            <h1 className="mt-3 text-balance font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-3 border-b border-slate-100 pb-5">
              <span className="font-mono text-3xl font-bold tabular-nums text-slate-900">
                {formatPKR(product.pricePKR)}
              </span>
              {product.compareAtPKR > product.pricePKR && (
                <>
                  <span className="font-mono text-base tabular-nums text-slate-400 line-through">
                    {formatPKR(product.compareAtPKR)}
                  </span>
                  <span className="font-mono text-xs font-semibold text-emerald-700">
                    Save {formatPKR(savings)} ({off}% off)
                  </span>
                </>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {product.description}
            </p>

            {/* Quantity Stepper */}
            <div className="mt-6">
              <label className="block text-xs font-semibold text-slate-700">Quantity</label>
              <div className="mt-2 inline-flex items-center rounded-lg border border-slate-300 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex h-10 w-10 items-center justify-center text-slate-700 transition-colors hover:bg-slate-200/70"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-12 text-center font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="inline-flex h-10 w-10 items-center justify-center text-slate-700 transition-colors hover:bg-slate-200/70"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <span className="ml-4 font-mono text-xs text-slate-500 tabular-nums">
                Subtotal: {formatPKR(product.pricePKR * quantity)}
              </span>
            </div>

            {/* Primary Actions */}
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => onBuyNow(product, quantity)}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                Buy Now — Proceed to Checkout
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={handleAdd}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  Add to Bag
                </button>
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumber,
                    `Hello ${settings.brandName}, I want to order ${quantity}x ${product.name} (${formatPKR(
                      product.pricePKR * quantity
                    )}). SKU: ${product.sku}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-emerald-600 px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp Order
                </a>
              </div>
            </div>

            <AnimatePresence>
              {addedBanner && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="mt-4 flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-3 text-xs text-emerald-800"
                >
                  <span className="font-medium">
                    Added {quantity} × {product.name} to your bag.
                  </span>
                  <button type="button" onClick={onOpenCart} className="font-semibold underline underline-offset-2">
                    View Bag
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Trust Specs */}
            <div className="mt-7 space-y-3 border-t border-slate-100 pt-6 text-xs text-slate-600">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                <span>Verified authentic item curated by Trusted Deals Zone</span>
              </div>
              <div className="flex items-center gap-3">
                <Truck className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                <span>Fast dispatch from {settings.address} (nationwide COD)</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                <span>Support desk open daily · 09:00 – 23:00 PKT</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Detail Tabs */}
        <div className="mt-16 border-t border-slate-200 pt-10">
          <div className="flex items-center gap-8 border-b border-slate-200">
            {[
              { id: 'overview' as const, label: 'Overview & Quality' },
              { id: 'delivery' as const, label: 'Shipping & Payment' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDetailTab(tab.id)}
                className={`relative pb-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                  detailTab === tab.id ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
                {detailTab === tab.id && (
                  <motion.span
                    layoutId="pdpTabUnderline"
                    className="absolute inset-x-0 -bottom-px h-0.5 bg-blue-600"
                  />
                )}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {detailTab === 'overview' ? (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="mt-6 grid gap-8 md:grid-cols-2"
              >
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">Why customers choose this deal</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.description}</p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    Every listing on {settings.brandName} is verified directly against stock availability and current
                    retail pricing before publication, ensuring fair rates for both retail buyers and wholesale orders.
                  </p>
                </div>
                <dl className="divide-y divide-slate-200 border-y border-slate-200 text-sm">
                  <div className="flex justify-between py-3">
                    <dt className="text-slate-500">Category</dt>
                    <dd className="font-medium text-slate-900">{product.category}</dd>
                  </div>
                  <div className="flex justify-between py-3">
                    <dt className="text-slate-500">Reference SKU</dt>
                    <dd className="font-mono font-medium text-slate-900">{product.sku}</dd>
                  </div>
                  <div className="flex justify-between py-3">
                    <dt className="text-slate-500">Unit Price</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatPKR(product.pricePKR)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-3">
                    <dt className="text-slate-500">Available Stock</dt>
                    <dd className="font-mono font-medium tabular-nums text-slate-900">{product.stock} units</dd>
                  </div>
                </dl>
              </motion.div>
            ) : (
              <motion.div
                key="delivery"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="mt-6 grid gap-6 md:grid-cols-3"
              >
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <Truck className="h-5 w-5 text-blue-600" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-sm font-semibold text-slate-900">Local & Nationwide Shipping</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Same-day dispatch across Skardu. Nationwide courier delivery takes 2–5 business days depending on city.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <CreditCard className="h-5 w-5 text-blue-600" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-sm font-semibold text-slate-900">Flexible Payments</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Pay via Cash on Delivery, Bank Transfer, EasyPaisa, or JazzCash at checkout.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <MessageCircle className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-sm font-semibold text-slate-900">Instant Verification</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    After placing your order, receive your order number and confirm dispatch directly on WhatsApp.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Related Products */}
        <section className="mt-16 border-t border-slate-200 pt-12">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Related products
            </h2>
            <button
              type="button"
              onClick={() => onGoHome('products')}
              className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
            >
              View full catalog
            </button>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {related.map((item) => (
              <motion.div
                key={item.id}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white hover:shadow-md"
              >
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveImage(0);
                      setQuantity(1);
                      onSelectProduct(item);
                    }}
                    className="block w-full text-left"
                  >
                    <MediaFrame
                      src={item.imageUrl}
                      alt={item.name}
                      title={item.name}
                      subtitle={item.category}
                      accentTone={item.accentTone}
                      kind="product"
                      className="h-32 w-full sm:h-44"
                      imgClassName="group-hover:scale-105"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveImage(0);
                      setQuantity(1);
                      onSelectProduct(item);
                    }}
                    aria-label={`View details for ${item.name}`}
                    title="View Details"
                    className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-sm transition-all hover:scale-105 hover:bg-blue-600 hover:text-white"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="p-3 sm:p-4">
                  <p className="truncate text-[10px] text-slate-500 sm:text-xs">{item.category}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveImage(0);
                      setQuantity(1);
                      onSelectProduct(item);
                    }}
                    className="mt-1 line-clamp-2 text-left font-display text-xs font-semibold text-slate-900 group-hover:text-blue-600 sm:text-sm"
                  >
                    {item.name}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2.5 sm:px-4 sm:py-3">
                  <span className="font-mono text-xs font-bold tabular-nums text-slate-900 sm:text-sm">
                    {formatPKR(item.pricePKR)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddToCart(item, 1)}
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-500 sm:text-xs whitespace-nowrap"
                  >
                    + Add
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </StoreChrome>
  );
}

/* =========================================================================
   2. SERVICE DETAIL PAGE
   ========================================================================= */
interface ServiceDetailPageProps {
  data: PublicSiteData;
  service: Service;
  currentUser: User | null;
  cartCount: number;
  onRequestService: (service: Service) => void;
  onSelectService: (service: Service) => void;
  onGoHome: (anchor?: string) => void;
  onOpenCart: () => void;
  onOpenAuth: (mode: 'login' | 'register', hintRole?: 'customer' | 'admin' | 'super_admin') => void;
  onEnterDashboard: () => void;
}

export function ServiceDetailPage({
  data,
  service,
  currentUser,
  cartCount,
  onRequestService,
  onSelectService,
  onGoHome,
  onOpenCart,
  onOpenAuth,
  onEnterDashboard,
}: ServiceDetailPageProps) {
  const { settings, services } = data;
  const related = useMemo(
    () => services.filter((s) => s.id !== service.id).slice(0, 3),
    [services, service.id]
  );

  return (
    <StoreChrome
      data={data}
      currentUser={currentUser}
      cartCount={cartCount}
      onGoHome={onGoHome}
      onOpenCart={onOpenCart}
      onOpenAuth={onOpenAuth}
      onEnterDashboard={onEnterDashboard}
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <button type="button" onClick={() => onGoHome()} className="hover:text-slate-900">
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <button type="button" onClick={() => onGoHome('services')} className="hover:text-slate-900">
            Services
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="font-medium text-slate-900">{service.title}</span>
        </nav>

        <div className="mt-8 grid items-stretch gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="lg:col-span-7"
          >
            <MediaFrame
              src={service.imageUrl || IMG_AGENCY_SHOWCASE}
              alt={service.title}
              title={service.title}
              subtitle={service.category}
              kind="service"
              className="aspect-[16/10] w-full rounded-2xl border border-slate-200"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5"
          >
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-blue-600">{service.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Turnaround: {service.turnaround}</span>
              </div>
              <h1 className="mt-3 text-balance font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {service.title}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                {service.description}
              </p>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="text-xs text-slate-500">Investment</p>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-slate-900">
                  {service.priceLabel}
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => onRequestService(service)}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
              >
                Start Project Request
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappNumber,
                  `Hello ${settings.brandName}, I would like to book the service: ${service.title} (${service.priceLabel}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-emerald-600 px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Discuss on WhatsApp
              </a>
            </div>
          </motion.div>
        </div>

        {/* Deliverables */}
        <section className="mt-14 border-t border-slate-200 pt-10">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            What is included
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {service.deliverables.map((item, i) => (
              <div key={i} className="border-t border-slate-300 pt-4">
                <span className="font-mono text-xs font-semibold text-blue-600">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <p className="mt-2 font-display text-xs font-semibold text-slate-900 sm:text-sm">{item}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Services */}
        <section className="mt-16 border-t border-slate-200 pt-12">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Other agency services
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
            {related.map((s) => (
              <motion.button
                key={s.id}
                type="button"
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                onClick={() => onSelectService(s)}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left hover:shadow-md"
              >
                <MediaFrame
                  src={s.imageUrl || IMG_AGENCY_SHOWCASE}
                  alt={s.title}
                  title={s.title}
                  subtitle={s.category}
                  kind="service"
                  className="h-28 w-full sm:h-40"
                  imgClassName="group-hover:scale-105"
                />
                <div className="p-3 sm:p-5">
                  <p className="truncate text-[10px] text-slate-500 sm:text-xs">
                    {s.category} · {s.turnaround}
                  </p>
                  <h3 className="mt-1 line-clamp-2 font-display text-xs font-semibold text-slate-900 group-hover:text-blue-600 sm:text-base">
                    {s.title}
                  </h3>
                  <p className="mt-2 font-mono text-xs font-bold tabular-nums text-slate-900 sm:mt-3 sm:text-sm">{s.priceLabel}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </section>
      </div>
    </StoreChrome>
  );
}

/* =========================================================================
   3. FULL SHOPPING CART PAGE
   ========================================================================= */
interface CartPageProps {
  data: PublicSiteData;
  cart: CartEntry[];
  currentUser: User | null;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onSelectProduct: (product: Product) => void;
  onProceedCheckout: () => void;
  onGoHome: (anchor?: string) => void;
  onOpenAuth: (mode: 'login' | 'register', hintRole?: 'customer' | 'admin' | 'super_admin') => void;
  onEnterDashboard: () => void;
}

export function CartPage({
  data,
  cart,
  currentUser,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onAddToCart,
  onSelectProduct,
  onProceedCheckout,
  onGoHome,
  onOpenAuth,
  onEnterDashboard,
}: CartPageProps) {
  const { settings, products } = data;
  const cartCount = useMemo(() => cart.reduce((acc, i) => acc + i.quantity, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((acc, i) => acc + i.product.pricePKR * i.quantity, 0), [cart]);
  const compareTotal = useMemo(
    () =>
      cart.reduce(
        (acc, i) => acc + Math.max(i.product.pricePKR, i.product.compareAtPKR || 0) * i.quantity,
        0
      ),
    [cart]
  );
  const totalSavings = Math.max(0, compareTotal - subtotal);

  const suggested = useMemo(() => {
    const inBag = new Set(cart.map((c) => c.product.id));
    return products.filter((p) => !inBag.has(p.id)).slice(0, 4);
  }, [products, cart]);

  return (
    <StoreChrome
      data={data}
      currentUser={currentUser}
      cartCount={cartCount}
      onGoHome={onGoHome}
      onOpenCart={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      onOpenAuth={onOpenAuth}
      onEnterDashboard={onEnterDashboard}
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <CheckoutStepper current={1} />

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">Your Shopping Bag</h1>
            <p className="mt-1 text-sm text-slate-600 tabular-nums">
              {cartCount === 0
                ? 'No items selected yet.'
                : `${cartCount} item${cartCount === 1 ? '' : 's'} ready for checkout`}
            </p>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              Clear bag
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"
          >
            <ShoppingBag className="mx-auto h-12 w-12 text-slate-300" aria-hidden="true" />
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">Your bag is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Explore verified skincare, perfumes, hair care, grocery deals, or turnkey websites to build your order.
            </p>
            <button
              type="button"
              onClick={() => onGoHome('products')}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Browse Products
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        ) : (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
            {/* Cart Items List */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-8">
              <ul className="divide-y divide-slate-200">
                <AnimatePresence initial={false}>
                  {cart.map(({ product, quantity }) => (
                    <motion.li
                      key={product.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22 }}
                      className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="shrink-0 overflow-hidden rounded-xl border border-slate-200"
                      >
                        <img
                          src={safeExternalUrl(product.imageUrl)}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="h-24 w-24 object-cover transition-transform hover:scale-105"
                        />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">
                          {product.category} · <span className="font-mono">{product.sku}</span>
                        </p>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="mt-1 text-left font-display text-base font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {product.name}
                        </button>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                            {formatPKR(product.pricePKR)}
                          </span>
                          {product.compareAtPKR > product.pricePKR && (
                            <span className="font-mono text-xs tabular-nums text-slate-400 line-through">
                              {formatPKR(product.compareAtPKR)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                        <span className="font-mono text-base font-bold tabular-nums text-slate-900">
                          {formatPKR(product.pricePKR * quantity)}
                        </span>
                        <div className="flex items-center gap-3">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.id, -1)}
                              aria-label="Decrease quantity"
                              className="inline-flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-200/70"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.id, 1)}
                              aria-label="Increase quantity"
                              className="inline-flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-200/70"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id)}
                            aria-label={`Remove ${product.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>

              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-4">
                <button
                  type="button"
                  onClick={() => onGoHome('products')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Continue Shopping
                </button>
                <span className="text-xs text-slate-500">All prices inclusive of listed deal discounts</span>
              </div>
            </div>

            {/* Summary Sidebar */}
            <aside className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 lg:sticky lg:top-24">
              <h2 className="font-display text-lg font-bold text-slate-900">Order Summary</h2>
              <dl className="mt-5 space-y-3 border-b border-slate-200 pb-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-600">Subtotal ({cartCount} items)</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">{formatPKR(subtotal)}</dd>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Deal Savings</dt>
                    <dd className="font-mono font-semibold tabular-nums">-{formatPKR(totalSavings)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-slate-600">Delivery</dt>
                  <dd className="text-right text-xs font-medium text-slate-700">
                    Free in Skardu · Standard courier confirmed on dispatch
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-900">Estimated Total</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                  {formatPKR(subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={onProceedCheckout}
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <a
                href={buildWhatsAppUrl(
                  settings.whatsappNumber,
                  `Hello ${settings.brandName}, I want to order:\n${cart
                    .map((c) => `- ${c.product.name} x${c.quantity} (${formatPKR(c.product.pricePKR * c.quantity)})`)
                    .join('\n')}\nEstimated Total: ${formatPKR(subtotal)}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-emerald-600 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Send Bag to WhatsApp
              </a>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <p className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                  100% verified products & transparent pricing
                </p>
                <p className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                  Cash on Delivery, Bank, EasyPaisa & JazzCash
                </p>
              </div>
            </aside>
          </div>
        )}

        {/* Recommended Products */}
        {suggested.length > 0 && (
          <section className="mt-16 border-t border-slate-200 pt-12">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {cart.length === 0 ? 'Popular deals right now' : 'Frequently added together'}
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {suggested.map((item) => (
                <motion.div
                  key={item.id}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white hover:shadow-md"
                >
                  <div className="relative">
                    <button type="button" onClick={() => onSelectProduct(item)} className="block w-full text-left">
                      <MediaFrame
                        src={item.imageUrl}
                        alt={item.name}
                        title={item.name}
                        subtitle={item.category}
                        accentTone={item.accentTone}
                        kind="product"
                        className="h-32 w-full sm:h-40"
                        imgClassName="group-hover:scale-105"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      aria-label={`View details for ${item.name}`}
                      title="View Details"
                      className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-sm transition-all hover:scale-105 hover:bg-blue-600 hover:text-white"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="p-3 sm:p-4">
                    <p className="truncate text-[10px] text-slate-500 sm:text-xs">{item.category}</p>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="mt-1 line-clamp-2 text-left font-display text-xs font-semibold text-slate-900 group-hover:text-blue-600 sm:text-sm"
                    >
                      {item.name}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2.5 sm:px-4 sm:py-3">
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-900 sm:text-sm">
                      {formatPKR(item.pricePKR)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddToCart(item, 1)}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-500 sm:text-xs whitespace-nowrap"
                    >
                      + Add
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>
    </StoreChrome>
  );
}

/* =========================================================================
   4. CHECKOUT PAGE & ORDER CONFIRMATION RECEIPT
   ========================================================================= */
interface CheckoutPageProps {
  data: PublicSiteData;
  cart: CartEntry[];
  currentUser: User | null;
  onClearCart: () => void;
  onGoCart: () => void;
  onGoHome: (anchor?: string) => void;
  onOpenAuth: (mode: 'login' | 'register', hintRole?: 'customer' | 'admin' | 'super_admin') => void;
  onEnterDashboard: () => void;
}

const PAYMENT_OPTIONS = [
  {
    id: 'Cash on Delivery',
    title: 'Cash on Delivery',
    desc: 'Pay in cash when your parcel arrives.',
    icon: Banknote,
  },
  {
    id: 'Bank Transfer',
    title: 'Bank Transfer',
    desc: 'Direct online transfer before dispatch.',
    icon: Building2,
  },
  {
    id: 'EasyPaisa',
    title: 'EasyPaisa',
    desc: 'Quick mobile wallet transfer.',
    icon: Smartphone,
  },
  {
    id: 'JazzCash',
    title: 'JazzCash',
    desc: 'Instant mobile account payment.',
    icon: CreditCard,
  },
];

export function CheckoutPage({
  data,
  cart,
  currentUser,
  onClearCart,
  onGoCart,
  onGoHome,
  onOpenAuth,
  onEnterDashboard,
}: CheckoutPageProps) {
  const { settings } = data;

  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [city, setCity] = useState('Skardu');
  const [streetAddress, setStreetAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const cartCount = useMemo(() => cart.reduce((acc, i) => acc + i.quantity, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((acc, i) => acc + i.product.pricePKR * i.quantity, 0), [cart]);
  const compareTotal = useMemo(
    () =>
      cart.reduce(
        (acc, i) => acc + Math.max(i.product.pricePKR, i.product.compareAtPKR || 0) * i.quantity,
        0
      ),
    [cart]
  );
  const totalSavings = Math.max(0, compareTotal - subtotal);

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (cart.length === 0) {
      setError('Your bag is empty. Please add a product first.');
      return;
    }
    const fullAddress = [streetAddress.trim(), city.trim()].filter(Boolean).join(', ');
    if (!fullAddress) {
      setError('Please enter your delivery street address and city.');
      return;
    }

    setBusy(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders/public', {
        method: 'POST',
        body: {
          customerName: fullName.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          shippingAddress: fullAddress,
          paymentMethod,
          notes: notes.trim(),
          items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
        },
      });
      setConfirmedOrder(res.order);
      onClearCart();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete your order right now.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <StoreChrome
      data={data}
      currentUser={currentUser}
      cartCount={cartCount}
      onGoHome={onGoHome}
      onOpenCart={onGoCart}
      onOpenAuth={onOpenAuth}
      onEnterDashboard={onEnterDashboard}
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <CheckoutStepper current={confirmedOrder ? 3 : 2} />

        {/* Confirmed Receipt Screen */}
        {confirmedOrder ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="mx-auto mt-10 max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="bg-[#080E1E] px-6 py-8 text-center text-white sm:px-10">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.12, type: 'spring', stiffness: 260, damping: 18 }}
                className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400"
              >
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </motion.div>
              <p className="mt-4 text-xs font-medium text-sky-400">Order Confirmed · Preparing Dispatch</p>
              <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                Thank you, {confirmedOrder.customerName}
              </h1>
              <p className="mt-2 font-mono text-sm text-slate-300">
                Order Reference: <span className="font-semibold text-white">{confirmedOrder.orderNumber}</span>
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <h2 className="font-display text-sm font-semibold text-slate-900">Order Receipt</h2>
              <ul className="mt-3 divide-y divide-slate-100 border-y border-slate-200">
                {confirmedOrder.items.map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="flex items-center justify-between py-3 text-sm">
                    <span className="text-slate-700">
                      {item.name} <span className="font-mono text-xs text-slate-400">×{item.quantity}</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatPKR(item.unitPricePKR * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-900">Total Amount</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                  {formatPKR(confirmedOrder.totalPKR)}
                </span>
              </div>

              <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-600 sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-slate-900">Delivery Details</p>
                  <p className="mt-1">{confirmedOrder.shippingAddress}</p>
                  <p className="mt-0.5 tabular-nums">{confirmedOrder.customerPhone}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Payment Method</p>
                  <p className="mt-1">{confirmedOrder.paymentMethod}</p>
                  <p className="mt-0.5">{confirmedOrder.customerEmail}</p>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumber,
                    `Hello ${settings.brandName}, I placed Order #${confirmedOrder.orderNumber} (${formatPKR(
                      confirmedOrder.totalPKR
                    )}, ${confirmedOrder.paymentMethod}). Address: ${confirmedOrder.shippingAddress}. Please confirm dispatch.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Confirm on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => onGoHome('products')}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </motion.div>
        ) : cart.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
            <h1 className="mt-4 font-display text-xl font-bold text-slate-900">Nothing to check out yet</h1>
            <p className="mt-2 text-sm text-slate-600">Add at least one item from our catalog to proceed.</p>
            <button
              type="button"
              onClick={() => onGoHome('products')}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="mt-8 grid items-start gap-8 lg:grid-cols-12">
            {/* Left Checkout Steps */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-lg font-bold text-slate-900">01. Contact Details</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="co-name" className="block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <input
                      id="co-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ayesha Siddiqui"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-email" className="block text-xs font-semibold text-slate-700">
                      Email Address *
                    </label>
                    <input
                      id="co-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@email.com"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-phone" className="block text-xs font-semibold text-slate-700">
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      id="co-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 3XX XXXXXXX"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                  <MapPin className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  02. Delivery Address
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="co-city" className="block text-xs font-semibold text-slate-700">
                      City *
                    </label>
                    <input
                      id="co-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Skardu"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="co-street" className="block text-xs font-semibold text-slate-700">
                      Street Address / Landmark *
                    </label>
                    <input
                      id="co-street"
                      type="text"
                      required
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      placeholder="House / Shop number, Road, Area"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-lg font-bold text-slate-900">03. Payment Method</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <Icon
                          className={`mt-0.5 h-5 w-5 shrink-0 ${active ? 'text-blue-600' : 'text-slate-500'}`}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{opt.title}</p>
                          <p className="mt-0.5 text-xs text-slate-600">{opt.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-lg font-bold text-slate-900">04. Order Notes (Optional)</h2>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred delivery window, gift wrapping, or customization notes..."
                  className="mt-3 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}
            </div>

            {/* Right Sticky Summary */}
            <aside className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 lg:sticky lg:top-24">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">Order Summary</h2>
                <button type="button" onClick={onGoCart} className="text-xs font-semibold text-blue-600 hover:underline">
                  Edit bag
                </button>
              </div>

              <ul className="mt-4 max-h-80 divide-y divide-slate-100 overflow-y-auto pr-1">
                {cart.map(({ product, quantity }) => (
                  <li key={product.id} className="flex items-center gap-3 py-3">
                    <img
                      src={safeExternalUrl(product.imageUrl)}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{product.name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Qty {quantity} · {formatPKR(product.pricePKR)}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {formatPKR(product.pricePKR * quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-600">Subtotal ({cartCount} items)</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">{formatPKR(subtotal)}</dd>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Total Savings</dt>
                    <dd className="font-mono font-semibold tabular-nums">-{formatPKR(totalSavings)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-slate-600">Delivery</dt>
                  <dd className="text-xs font-medium text-slate-700">Free in Skardu / Confirmed on dispatch</dd>
                </div>
              </dl>

              <div className="mt-4 flex items-baseline justify-between border-t border-slate-200 pt-4">
                <span className="text-sm font-semibold text-slate-900">Total Payable</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                  {formatPKR(subtotal)}
                </span>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
              >
                {busy ? 'Placing order...' : `Place Order · ${formatPKR(subtotal)}`}
                {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>

              <p className="mt-3 text-center text-xs text-slate-500">
                Your order is saved immediately and appears in the Super Admin Order console.
              </p>
            </aside>
          </form>
        )}
      </div>
    </StoreChrome>
  );
}
