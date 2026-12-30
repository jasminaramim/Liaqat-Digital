import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  Eye,
  Globe,
  Layers,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import type { HomepageSection, Product, PublicSiteData, Service, User } from '../types.ts';
import { apiRequest } from '../lib/api.ts';
import { buildWhatsAppUrl, discountPercent, formatPKR, safeExternalUrl } from '../lib/format.ts';
import { MediaFrame } from './MediaFrame.tsx';
import { ShowcaseReel } from './ShowcaseReel.tsx';
import type { CartEntry } from './StorePages.tsx';

interface PublicSiteProps {
  data: PublicSiteData;
  currentUser: User | null;
  cart: CartEntry[];
  prefillService?: Service | null;
  onPrefillConsumed?: () => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onBuyNow: (product: Product, quantity?: number) => void;
  onUpdateCartQty: (productId: string, delta: number) => void;
  onRemoveCartItem: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onSelectService: (service: Service) => void;
  onOpenCartPage: () => void;
  onOpenCheckoutPage: () => void;
  onOpenAuth: (mode: 'login' | 'register', hintRole?: 'customer' | 'admin' | 'super_admin') => void;
  onEnterDashboard: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const IMG_AGENCY_SHOWCASE = '/src/assets/images/agency_digital_showcase_1798620748695.jpg';
const IMG_MARKETPLACE_DISPLAY = '/src/assets/images/marketplace_curated_display_1798620748405.jpg';
const IMG_ECOMMERCE_STAGE = '/src/assets/images/ecommerce_editorial_stage.jpg';

interface RevealProps {
  children: ReactNode;
  delay?: number;
  x?: number;
  y?: number;
  scale?: number;
  className?: string;
}

function Reveal({ children, delay = 0, x = 0, y = 20, scale = 1, className = '' }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x, y, scale }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PublicSite({
  data,
  currentUser,
  cart,
  prefillService,
  onPrefillConsumed,
  onAddToCart,
  onBuyNow,
  onUpdateCartQty,
  onRemoveCartItem,
  onSelectProduct,
  onSelectService,
  onOpenCartPage,
  onOpenCheckoutPage,
  onOpenAuth,
  onEnterDashboard,
}: PublicSiteProps) {
  const { settings, services, products, portfolio, pricingPlans, testimonials, faqs, summary } = data;

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [serviceFilter, setServiceFilter] = useState('All');
  const [productFilter, setProductFilter] = useState('All');
  const [productSearch, setProductSearch] = useState('');
  const [portfolioFilter, setPortfolioFilter] = useState('All');
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id || null);
  const [cartOpen, setCartOpen] = useState(false);

  // Inquiry form state
  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqCompany, setInqCompany] = useState('');
  const [inqSubject, setInqSubject] = useState('');
  const [inqServiceContext, setInqServiceContext] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqBusy, setInqBusy] = useState(false);
  const [inqError, setInqError] = useState('');
  const [inqSuccess, setInqSuccess] = useState('');

  // Interactive 3D tilt state for Hero preview
  const [tilt, setTilt] = useState({ rotateX: 4, rotateY: -7 });

  useEffect(() => {
    if (prefillService) {
      setInqServiceContext(prefillService.title);
      setInqSubject(`Inquiry: ${prefillService.title}`);
      setInqMessage(
        `Hello ${settings.brandName}, I would like to learn more about "${prefillService.title}" (${prefillService.priceLabel}) and plan the timeline.`
      );
      window.setTimeout(() => {
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      onPrefillConsumed?.();
    }
  }, [prefillService, settings.brandName, onPrefillConsumed]);

  const serviceCategories = useMemo(
    () => ['All', ...Array.from(new Set(services.map((s) => s.category)))],
    [services]
  );
  const productCategories = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );
  const portfolioCategories = useMemo(
    () => ['All', ...Array.from(new Set(portfolio.map((p) => p.category)))],
    [portfolio]
  );

  const filteredServices = useMemo(
    () => (serviceFilter === 'All' ? services : services.filter((s) => s.category === serviceFilter)),
    [services, serviceFilter]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch = productFilter === 'All' || p.category === productFilter;
      const searchMatch = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [products, productFilter, productSearch]);

  const filteredPortfolio = useMemo(
    () => (portfolioFilter === 'All' ? portfolio : portfolio.filter((p) => p.category === portfolioFilter)),
    [portfolio, portfolioFilter]
  );

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((acc, item) => acc + item.product.pricePKR * item.quantity, 0), [cart]);

  function requestService(service: Service) {
    setInqServiceContext(service.title);
    setInqSubject(`Inquiry: ${service.title}`);
    setInqMessage(
      `Hello ${settings.brandName}, I would like to learn more about "${service.title}" (${service.priceLabel}) and start timeline planning.`
    );
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  }

  function selectPlan(planName: string, price: string) {
    setInqServiceContext(planName);
    setInqSubject(`Package Request: ${planName}`);
    setInqMessage(`I would like to proceed with the ${planName} package (${price}). Please share onboarding steps.`);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setInqError('');
    setInqSuccess('');
    setInqBusy(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/inquiries', {
        method: 'POST',
        body: {
          name: inqName,
          email: inqEmail,
          phone: inqPhone,
          company: inqCompany,
          subject: inqSubject || 'General Agency Inquiry',
          serviceContext: inqServiceContext,
          message: inqMessage,
        },
      });
      setInqSuccess(res.message);
      setInqName('');
      setInqEmail('');
      setInqPhone('');
      setInqCompany('');
      setInqSubject('');
      setInqServiceContext('');
      setInqMessage('');
    } catch (err) {
      setInqError(err instanceof Error ? err.message : 'Failed to submit inquiry.');
    } finally {
      setInqBusy(false);
    }
  }

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Services', href: '#services' },
    { label: 'Products', href: '#products' },
    { label: 'Portfolio', href: '#portfolio' },
    { label: 'Projects', href: '#projects' },
    { label: 'Contact', href: '#contact' },
  ];

  const pillars = [
    { num: '01.', title: 'Verified marketplace deals', body: 'Authentic skincare, fragrances, hair care, grocery packs, and turnkey website packages priced transparently.' },
    { num: '02.', title: 'Live CMS & section ordering', body: 'Super Admin reorders homepage sections, updates prices, adds media assets, and publishes offers without code.' },
    { num: '03.', title: 'Transparent client portal', body: 'Customers log in to view active project progress, post notes, check order history, and send service requests.' },
    { num: '04.', title: 'Fast WhatsApp dispatch', body: 'Direct Skardu support desk (09:00 – 23:00 PKT) with pre-filled WhatsApp orders and community updates.' },
  ];

  const deliverySteps = [
    { step: '01', title: 'Discovery & Architecture', timing: 'Days 1–3', desc: 'Map categories, service packages, pricing tiers, and customer workflows.' },
    { step: '02', title: 'Design & Catalog Build', timing: 'Days 4–10', desc: 'Craft responsive public storefront, product photography cards, and dashboard UI.' },
    { step: '03', title: 'Backend, Auth & QA', timing: 'Days 11–16', desc: 'Connect role-based portals, order tracking, CMS editor, and WhatsApp links.' },
    { step: '04', title: 'Launch & Ads Growth', timing: 'Ongoing', desc: 'Go live with Google & Meta ad campaigns, SEO metadata, and daily support.' },
  ];

  const waGeneral = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.brandName}, I would like to discuss a digital service or product order.`
  );
  const waGroupUrl = safeExternalUrl(settings.whatsappGroupUrl);
  const igUrl = safeExternalUrl(settings.socialLinks.instagram);
  const logoImg = safeExternalUrl(settings.logoImageUrl || '/assets/aistudio/image_02c8c294.png');

  const orderedSections: HomepageSection[] = useMemo(() => {
    const fallback: HomepageSection[] = [
      { id: 'about', label: 'About & Why Choose Us', visible: true, order: 1 },
      { id: 'services', label: 'Services Catalog', visible: true, order: 2 },
      { id: 'products', label: 'Products & Deals Store', visible: true, order: 3 },
      { id: 'portfolio', label: 'Portfolio & Case Studies', visible: true, order: 4 },
      { id: 'projects', label: 'Project Delivery Process', visible: true, order: 5 },
      { id: 'pricing', label: 'Pricing Plans & Offers', visible: true, order: 6 },
      { id: 'testimonials', label: 'Client Testimonials', visible: true, order: 7 },
      { id: 'faq', label: 'FAQ', visible: true, order: 8 },
      { id: 'contact', label: 'Contact & Inquiry Form', visible: true, order: 9 },
    ];
    const source = settings.homepageSections && settings.homepageSections.length > 0 ? settings.homepageSections : fallback;
    return [...source].sort((a, b) => a.order - b.order).filter((s) => s.visible);
  }, [settings.homepageSections]);

  const sectionMap: Record<HomepageSection['id'], ReactNode> = {
    about: (
      <section key="about" id="about" className="overflow-hidden bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-stretch gap-12 lg:grid-cols-12">
            <Reveal x={-22} y={0} className="flex flex-col justify-center lg:col-span-6">
              <div className="flex items-center gap-3">
                <img
                  src={logoImg}
                  alt="Trusted Deals Zone official logo"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-full object-cover ring-1 ring-amber-500/40"
                />
                <p className="text-sm font-semibold text-[#A67C1E]">About {settings.brandName}</p>
              </div>
              <h2 className="mt-4 text-balance font-display text-3xl font-bold tracking-tight text-[#0F0F12] sm:text-4xl">
                {settings.aboutHeading}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#4A4A55]">
                {settings.aboutBody}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#5C5C68]">
                {settings.aboutMission}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6">
                {pillars.map((p, idx) => (
                  <Reveal key={p.num} delay={idx * 0.07} y={14}>
                    <div className="border-t border-slate-200 pt-4">
                      <h3 className="font-display text-sm font-semibold text-[#0F0F12]">
                        <span className="mr-1.5 font-mono text-[#A67C1E]">{p.num}</span>
                        {p.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#4A4A55]">{p.body}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </Reveal>

            <Reveal x={22} y={0} scale={0.97} delay={0.08} className="flex flex-col gap-4 lg:col-span-6">
              <div className="group relative min-h-[290px] flex-1 overflow-hidden rounded-2xl border border-slate-200">
                <MediaFrame
                  src={IMG_AGENCY_SHOWCASE}
                  alt="Liaqat Digital Agency twilight architectural workspace overlooking mountains"
                  title="Liaqat Digital Agency Studio"
                  subtitle="Skardu · Digital Services & Marketplace"
                  className="h-full min-h-[290px] w-full"
                  imgClassName="object-center transition-transform duration-700 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#09090B]/85 via-[#09090B]/35 to-transparent p-6 text-white">
                  <p className="font-display text-base font-semibold">Built for modern commerce & agency scale</p>
                  <p className="mt-1 text-xs text-zinc-100">Skardu, Gilgit-Baltistan · Open daily 09:00 – 23:00 PKT</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-4"
                >
                  <ShieldCheck className="h-5 w-5 text-[#A67C1E]" aria-hidden="true" />
                  <p className="mt-2 font-display text-sm font-semibold text-[#0F0F12]">Role-Based Portals</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4A4A55]">Dedicated workspaces for Super Admin, Staff, and Customers.</p>
                </motion.div>
                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-4"
                >
                  <Layers className="h-5 w-5 text-[#A67C1E]" aria-hidden="true" />
                  <p className="mt-2 font-display text-sm font-semibold text-[#0F0F12]">Full CMS Control</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4A4A55]">Reorder sections, manage media, edit prices and offers live.</p>
                </motion.div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    ),
    services: (
      <section key="services" id="services" className="border-t border-slate-200 bg-[#FAF9F5] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#A67C1E]">Professional Services</p>
              <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-[#0F0F12] sm:text-4xl">
                Websites, CV design, e-commerce, and Google & Meta ads
              </h2>
              <p className="mt-3 text-base text-[#4A4A55]">
                Open any service to inspect full deliverables, turnaround milestones, and instant WhatsApp booking.
              </p>
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/75 p-1">
              {serviceCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setServiceFilter(cat)}
                  className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    serviceFilter === cat ? 'text-[#0F0F12]' : 'text-[#4A4A55] hover:text-[#0F0F12]'
                  }`}
                >
                  {serviceFilter === cat && (
                    <motion.span
                      layoutId="activeServiceTab"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              ))}
            </div>
          </Reveal>

          <motion.div layout className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredServices.map((service, index) => (
                <motion.article
                  key={service.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.42, delay: Math.min(index * 0.04, 0.24), ease: EASE_OUT }}
                  whileHover={{ y: -4 }}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-lg"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectService(service)}
                      className="block w-full text-left"
                    >
                      <MediaFrame
                        src={service.imageUrl || IMG_AGENCY_SHOWCASE}
                        alt={service.title}
                        title={service.title}
                        subtitle={service.category}
                        kind="service"
                        className="h-28 w-full sm:h-44"
                        imgClassName="transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>
                    <div className="p-3 sm:p-5">
                      <div className="flex flex-col gap-0.5 text-[10px] text-[#5C5C68] sm:flex-row sm:items-center sm:justify-between sm:text-xs">
                        <span className="truncate">
                          {String(index + 1).padStart(2, '0')}. {service.category}
                        </span>
                        <span className="hidden tabular-nums sm:inline">{service.turnaround}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectService(service)}
                        className="mt-1.5 line-clamp-2 block text-left font-display text-xs font-semibold leading-snug text-[#0F0F12] transition-colors group-hover:text-[#A67C1E] sm:mt-2 sm:text-lg"
                      >
                        {service.title}
                      </button>
                      <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#4A4A55] sm:mt-2 sm:line-clamp-none sm:text-sm">
                        {service.description}
                      </p>
                      {service.deliverables.length > 0 && (
                        <ul className="mt-4 hidden space-y-1.5 border-t border-slate-100 pt-3 text-xs text-[#4A4A55] sm:block">
                          {service.deliverables.slice(0, 3).map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A67C1E]" aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
                    <span className="truncate font-mono text-[11px] font-semibold tabular-nums text-[#0F0F12] sm:text-sm">
                      {service.priceLabel}
                    </span>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectService(service)}
                        aria-label={`View details for ${service.title}`}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-semibold text-[#4A4A55] transition-colors hover:border-[#D4AF37] hover:text-[#A67C1E] sm:h-auto sm:border-0 sm:px-0 sm:text-xs whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
                        <span className="hidden sm:inline">Details</span>
                      </button>
                      <a
                        href={buildWhatsAppUrl(
                          settings.whatsappNumber,
                          `Hello ${settings.brandName}, I am interested in your service: ${service.title} (${service.priceLabel}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Ask on WhatsApp about ${service.title}`}
                        className="hidden h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-[#4A4A55] transition-colors hover:border-emerald-500 hover:text-emerald-700 sm:inline-flex"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => requestService(service)}
                        className="inline-flex h-7 flex-1 items-center justify-center rounded-lg bg-[#09090B] px-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] sm:h-8 sm:flex-none sm:px-3 sm:text-xs whitespace-nowrap"
                      >
                        Request
                      </button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>
    ),
    products: (
      <section key="products" id="products" className="border-t border-slate-200 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#A67C1E]">Trusted Deals Zone Storefront</p>
              <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-[#0F0F12] sm:text-4xl">
                Verified retail products and turnkey websites
              </h2>
              <p className="mt-3 text-base text-[#4A4A55]">
                Click any item for full details, gallery preview, quantity selection, and instant checkout.
              </p>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products or category..."
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-[#0F0F12] placeholder:text-zinc-400 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
              />
            </div>
          </Reveal>

          <div className="mt-6 flex flex-wrap gap-1.5 border-b border-slate-200 pb-4">
            {productCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setProductFilter(cat)}
                className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  productFilter === cat ? 'text-white' : 'bg-slate-100 text-[#4A4A55] hover:bg-slate-200 hover:text-[#0F0F12]'
                }`}
              >
                {productFilter === cat && (
                  <motion.span
                    layoutId="activeProductTab"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[#09090B]"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-[#FAF9F5] px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">No products match your search criteria.</p>
              <button
                type="button"
                onClick={() => {
                  setProductFilter('All');
                  setProductSearch('');
                }}
                className="mt-3 text-xs font-semibold text-[#A67C1E] hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <motion.div layout className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {filteredProducts.map((product, index) => {
                  const off = discountPercent(product.pricePKR, product.compareAtPKR);
                  return (
                    <motion.article
                      key={product.id}
                      layout
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      viewport={{ once: true, amount: 0.06 }}
                      transition={{ duration: 0.38, delay: Math.min((index % 4) * 0.05, 0.2), ease: EASE_OUT }}
                      whileHover={{ y: -4 }}
                      className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-lg"
                    >
                      <div>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="block w-full text-left"
                          >
                            <MediaFrame
                              src={product.imageUrl}
                              alt={product.name}
                              title={product.name}
                              subtitle={product.category}
                              accentTone={product.accentTone}
                              kind="product"
                              className="h-32 w-full sm:h-48"
                              imgClassName="transition-transform duration-500 group-hover:scale-105"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            aria-label={`View details for ${product.name}`}
                            title="View Details"
                            className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#0F0F12] shadow-sm backdrop-blur-xs transition-all hover:scale-105 hover:bg-[#D4AF37] hover:text-[#09090B]"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="p-3 sm:p-4">
                          <div className="flex items-center justify-between gap-1 text-[10px] text-[#5C5C68] sm:text-xs">
                            <span className="truncate">{product.category}</span>
                            {off > 0 && <span className="shrink-0 font-mono font-semibold text-emerald-700">-{off}%</span>}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="mt-1 line-clamp-2 text-left font-display text-xs font-semibold leading-snug text-[#0F0F12] transition-colors group-hover:text-[#A67C1E] sm:mt-1.5 sm:text-sm"
                          >
                            {product.name}
                          </button>
                          <p className="mt-1.5 hidden line-clamp-2 text-xs leading-relaxed text-[#4A4A55] sm:block">
                            {product.description}
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 p-2.5 pt-2 sm:p-4 sm:pt-3">
                        <div className="flex items-baseline justify-between gap-1.5">
                          <div className="flex flex-wrap items-baseline gap-1 sm:gap-2">
                            <span className="font-mono text-xs font-bold tabular-nums text-[#0F0F12] sm:text-sm">
                              {formatPKR(product.pricePKR)}
                            </span>
                            {product.compareAtPKR > product.pricePKR && (
                              <span className="hidden font-mono text-xs tabular-nums text-zinc-400 line-through sm:inline">
                                {formatPKR(product.compareAtPKR)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            aria-label={`View details for ${product.name}`}
                            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-[#4A4A55] transition-colors hover:text-[#A67C1E] sm:text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">View Details</span>
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center gap-1.5 sm:mt-3 sm:gap-2">
                          <button
                            type="button"
                            onClick={() => onAddToCart(product, 1)}
                            className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-[#09090B] px-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] sm:h-9 sm:px-3 sm:text-xs whitespace-nowrap"
                          >
                            <span className="sm:hidden">Add</span>
                            <span className="hidden sm:inline">Add to Bag</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onBuyNow(product, 1)}
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-[#D4AF37] px-2.5 text-[11px] font-semibold text-[#A67C1E] transition-colors hover:bg-[#D4AF37]/10 sm:h-9 sm:px-3 sm:text-xs whitespace-nowrap"
                          >
                            Buy
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>
    ),
    portfolio: (
      <section key="portfolio" id="portfolio" className="border-t border-slate-200 bg-[#09090B] py-20 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#F0C75E]">Selected Portfolio</p>
              <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Recent launches and measurable outcomes
              </h2>
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg bg-white/10 p-1">
              {portfolioCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPortfolioFilter(cat)}
                  className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    portfolioFilter === cat ? 'font-semibold text-[#09090B]' : 'text-zinc-200 hover:text-white'
                  }`}
                >
                  {portfolioFilter === cat && (
                    <motion.span
                      layoutId="activePortfolioTab"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-[#D4AF37]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              ))}
            </div>
          </Reveal>

          <motion.div layout className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredPortfolio.map((item, idx) => (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.24), ease: EASE_OUT }}
                  whileHover={{ y: -4 }}
                  className={`group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] transition-colors hover:border-white/25 ${
                    idx === 0 && portfolioFilter === 'All' ? 'lg:col-span-2' : ''
                  }`}
                >
                  <MediaFrame
                    src={item.imageUrl || IMG_MARKETPLACE_DISPLAY}
                    alt={item.title}
                    title={item.title}
                    subtitle={`${item.client} · ${item.completedYear}`}
                    accentTone={item.accentTone}
                    kind="portfolio"
                    className={idx === 0 && portfolioFilter === 'All' ? 'h-32 w-full sm:h-64 lg:h-72' : 'h-32 w-full sm:h-48'}
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="flex flex-1 flex-col justify-between p-3 sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-1 text-[10px] text-zinc-400 sm:gap-2 sm:text-xs">
                        <span className="truncate">{item.category}</span>
                        <span className="hidden sm:inline" aria-hidden="true">·</span>
                        <span className="hidden sm:inline">{item.client}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.completedYear}</span>
                      </div>
                      <h3 className="mt-1.5 line-clamp-2 font-display text-xs font-semibold text-white sm:mt-2 sm:text-lg">{item.title}</h3>
                      <p className="mt-2 hidden text-sm leading-relaxed text-zinc-200 sm:block">{item.summary}</p>
                    </div>
                    <div className="mt-3 flex flex-col gap-1 border-t border-white/10 pt-2.5 text-[10px] sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:pt-4 sm:text-xs">
                      <span className="truncate font-mono font-semibold text-[#F0C75E]">{item.metric}</span>
                      <a
                        href={buildWhatsAppUrl(
                          settings.whatsappNumber,
                          `Hello ${settings.brandName}, I saw "${item.title}" in your portfolio and want a similar solution.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-zinc-200 transition-colors hover:text-white whitespace-nowrap"
                      >
                        Build similar
                      </a>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>
    ),
    projects: (
      <section key="projects" id="projects" className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#A67C1E]">Project Delivery</p>
              <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-[#0F0F12] sm:text-4xl">
                Track every milestone inside the client portal
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'customer')}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-xs font-semibold text-[#0F0F12] transition-colors hover:bg-[#FAF9F5] whitespace-nowrap shrink-0"
            >
              Preview Customer Portal
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Reveal>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {deliverySteps.map((s, idx) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.09, ease: EASE_OUT }}
                className="relative pt-5"
              >
                <motion.span
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: idx * 0.1, ease: EASE_OUT }}
                  className="absolute inset-x-0 top-0 h-0.5 origin-left bg-[#09090B]"
                />
                <div className="flex items-center justify-between text-xs text-[#5C5C68]">
                  <span className="font-mono font-semibold text-[#A67C1E]">Step {s.step}</span>
                  <span>{s.timing}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-[#0F0F12]">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4A4A55]">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    ),
    pricing: (
      <section key="pricing" id="pricing" className="border-t border-slate-200 bg-[#FAF9F5] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-[#A67C1E]">Pricing Plans & Offers</p>
            <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-[#0F0F12] sm:text-4xl">
              Clear pricing scaled to your business stage
            </h2>
          </Reveal>

          <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {pricingPlans.map((pkg, idx) => (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_OUT }}
                whileHover={{ y: -6 }}
                className={`flex flex-col justify-between rounded-2xl p-3.5 transition-shadow sm:p-7 ${
                  pkg.featured
                    ? 'border border-[#D4AF37] bg-[#09090B] text-white shadow-xl'
                    : 'border border-slate-200 bg-white text-[#0F0F12] hover:shadow-lg'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-medium ${pkg.featured ? 'text-[#F0C75E]' : 'text-[#A67C1E]'}`}>
                      {pkg.audience}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold sm:mt-2 sm:text-2xl">{pkg.name}</h3>
                  {pkg.offerBadge && (
                    <p className={`mt-1 text-[10px] font-semibold sm:text-xs ${pkg.featured ? 'text-amber-400' : 'text-emerald-700'}`}>
                      {pkg.offerBadge}
                    </p>
                  )}
                  <p className="mt-3 font-mono text-lg font-bold tabular-nums sm:mt-4 sm:text-3xl">{pkg.priceLabel}</p>
                  <p className={`mt-0.5 text-[10px] sm:mt-1 sm:text-xs ${pkg.featured ? 'text-zinc-400' : 'text-[#5C5C68]'}`}>
                    {pkg.cadence}
                  </p>

                  <ul
                    className={`mt-4 space-y-2 border-t pt-4 text-[11px] sm:mt-6 sm:space-y-3 sm:pt-6 sm:text-sm ${
                      pkg.featured ? 'border-white/10 text-zinc-100' : 'border-slate-100 text-[#4A4A55]'
                    }`}
                  >
                    {pkg.highlights.map((h, i) => (
                      <li key={i} className={`flex items-start gap-1.5 sm:gap-2.5 ${i >= 3 ? 'hidden sm:flex' : ''}`}>
                        <Check
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${pkg.featured ? 'text-[#F0C75E]' : 'text-[#A67C1E]'}`}
                          aria-hidden="true"
                        />
                        <span className="leading-snug">{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => selectPlan(pkg.name, pkg.priceLabel)}
                  className={`mt-5 inline-flex h-9 w-full items-center justify-center rounded-lg px-2 text-[11px] font-semibold transition-colors sm:mt-8 sm:h-11 sm:text-sm ${
                    pkg.featured
                      ? 'bg-[#D4AF37] text-[#09090B] hover:bg-[#F0C75E]'
                      : 'bg-[#09090B] text-white hover:bg-[#D4AF37] hover:text-[#09090B]'
                  }`}
                >
                  <span className="sm:hidden">Select Plan</span>
                  <span className="hidden sm:inline">Select {pkg.name}</span>
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    ),
    testimonials: (
      <section key="testimonials" className="overflow-hidden border-t border-slate-200 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-[#A67C1E]">Client Results</p>
            <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-[#0F0F12] sm:text-4xl">
              Trusted by retail stores and service brands
            </h2>
          </Reveal>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-6">
            {testimonials.map((t, idx) => (
              <Reveal key={t.id} x={idx % 2 === 0 ? -16 : 16} y={10} delay={idx * 0.06}>
                <figure className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-[#FAF9F5] p-3.5 transition-shadow hover:shadow-md sm:p-6">
                  <blockquote className="line-clamp-5 text-xs leading-relaxed text-slate-700 sm:line-clamp-none sm:text-base">
                    “{t.quote}”
                  </blockquote>
                  <figcaption className="mt-4 flex flex-col gap-1 border-t border-slate-200 pt-3 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 sm:pt-4">
                    <div>
                      <p className="font-display text-xs font-semibold text-[#0F0F12] sm:text-sm">{t.name}</p>
                      <p className="text-[10px] text-[#5C5C68] sm:text-xs">
                        {t.role} · {t.company}
                      </p>
                    </div>
                    {t.outcome && <span className="font-mono text-[10px] font-semibold text-[#8C6715] sm:text-xs">{t.outcome}</span>}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    ),
    faq: (
      <section key="faq" className="border-t border-slate-200 bg-[#FAF9F5] py-20 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <p className="text-sm font-semibold text-[#A67C1E]">Frequently Asked Questions</p>
            <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-[#0F0F12] sm:text-4xl">
              Answers before you launch
            </h2>
          </Reveal>

          <Reveal delay={0.08} className="mt-10 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#FAF9F5]/70"
                  >
                    <span className="font-display text-sm font-semibold text-[#0F0F12] sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#5C5C68] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: EASE_OUT }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 text-sm leading-relaxed text-[#4A4A55]">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </Reveal>
        </div>
      </section>
    ),
    contact: (
      <section key="contact" id="contact" className="overflow-hidden border-t border-slate-200 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <Reveal x={-20} y={0} className="lg:col-span-5">
              <p className="text-sm font-semibold text-[#A67C1E]">Start Your Project</p>
              <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-[#0F0F12] sm:text-4xl">
                Send an inquiry straight to our team
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#4A4A55]">
                Every form submission is saved in the backend database and immediately appears inside the Super Admin Inquiry Inbox.
              </p>

              <div className="mt-8 space-y-4 border-t border-slate-200 pt-6 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#A67C1E]" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#0F0F12]">Phone & WhatsApp</p>
                    <p className="tabular-nums text-[#4A4A55]">{settings.contactPhone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#A67C1E]" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#0F0F12]">Email</p>
                    <p className="text-[#4A4A55]">{settings.contactEmail}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A67C1E]" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#0F0F12]">Location</p>
                    <p className="text-[#4A4A55]">{settings.address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#A67C1E]" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#0F0F12]">Working Hours</p>
                    <p className="text-[#4A4A55]">{settings.businessHours}</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={waGeneral}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Chat on WhatsApp
                </a>
                {waGroupUrl && (
                  <a
                    href={waGroupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-[#FAF9F5]"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    WhatsApp Group
                  </a>
                )}
              </div>
            </Reveal>

            <Reveal x={20} y={0} delay={0.08} className="lg:col-span-7">
              <form
                onSubmit={handleInquirySubmit}
                className="rounded-2xl border border-slate-200 bg-[#FAF9F5] p-6 sm:p-8"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="inq-name" className="block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      value={inqName}
                      onChange={(e) => setInqName(e.target.value)}
                      placeholder="Ahmed Khan"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#0F0F12] focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-email" className="block text-xs font-semibold text-slate-700">
                      Email Address *
                    </label>
                    <input
                      id="inq-email"
                      type="email"
                      required
                      value={inqEmail}
                      onChange={(e) => setInqEmail(e.target.value)}
                      placeholder="ahmed@company.pk"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#0F0F12] focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-phone" className="block text-xs font-semibold text-slate-700">
                      Phone / WhatsApp
                    </label>
                    <input
                      id="inq-phone"
                      type="tel"
                      value={inqPhone}
                      onChange={(e) => setInqPhone(e.target.value)}
                      placeholder="+92 300 0000000"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#0F0F12] focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-company" className="block text-xs font-semibold text-slate-700">
                      Company / Brand
                    </label>
                    <input
                      id="inq-company"
                      type="text"
                      value={inqCompany}
                      onChange={(e) => setInqCompany(e.target.value)}
                      placeholder="Your Business Name"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#0F0F12] focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="inq-subject" className="block text-xs font-semibold text-slate-700">
                    Subject
                  </label>
                  <input
                    id="inq-subject"
                    type="text"
                    value={inqSubject}
                    onChange={(e) => setInqSubject(e.target.value)}
                    placeholder="CV design, website development, ads, or product deal"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#0F0F12] focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
                  />
                </div>

                <div className="mt-4">
                  <label htmlFor="inq-message" className="block text-xs font-semibold text-slate-700">
                    Project Details *
                  </label>
                  <textarea
                    id="inq-message"
                    required
                    rows={4}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    placeholder="Tell us about your goals, timeline, and budget range..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-[#0F0F12] focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
                  />
                </div>

                {inqError && (
                  <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {inqError}
                  </p>
                )}
                {inqSuccess && (
                  <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                    {inqSuccess}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={inqBusy}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B] transition-colors hover:bg-[#F0C75E] disabled:opacity-60"
                  >
                    {inqBusy ? 'Submitting...' : 'Submit Inquiry'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsappNumber,
                      `Hello ${settings.brandName}, ${inqSubject || 'Inquiry'}: ${inqMessage || 'I would like to discuss a project.'}`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                  >
                    Send via WhatsApp
                  </a>
                </div>
              </form>
            </Reveal>
          </div>
        </div>
      </section>
    ),
  };

  return (
    <div id="home" className="min-h-screen w-full overflow-x-clip bg-[#FAF9F5] text-[#0F0F12]">
      {/* Smooth Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress }}
        className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-gradient-to-r from-[#A67C1E] via-[#F0C75E] to-[#D4AF37]"
      />

      {/* Optional CMS Announcement Bar */}
      {settings.showAnnouncement && settings.announcementBanner && (
        <div className="bg-gradient-to-r from-[#A67C1E] via-[#D4AF37] to-[#A67C1E] px-3 py-2 text-center text-xs font-semibold text-[#09090B]">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 sm:gap-3">
            <span className="truncate">{settings.announcementBanner}</span>
            <a
              href="#products"
              className="hidden shrink-0 whitespace-nowrap underline underline-offset-2 hover:text-black sm:inline"
            >
              View deals
            </a>
          </div>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#D4AF37]/20 bg-[#09090B]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6 lg:px-8">
          <a
            href="#home"
            className="flex min-w-0 shrink items-center gap-2 whitespace-nowrap font-display text-base font-bold tracking-tight text-white sm:gap-2.5 sm:text-lg"
          >
            <img
              src={logoImg}
              alt="TDZ logo"
              referrerPolicy="no-referrer"
              className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-[#D4AF37]/75"
            />
            <span className="truncate">{settings.logoText || 'Liaqat Digital'}</span>
          </a>

          <nav className="hidden items-center gap-5 lg:flex" aria-label="Main navigation">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="shrink-0 whitespace-nowrap text-sm font-medium text-zinc-300 transition-colors hover:text-[#F0C75E]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping cart (${cartCount} items)`}
              className="relative inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D4AF37]/30 px-2.5 text-xs font-medium text-zinc-100 transition-colors hover:border-[#F0C75E] hover:text-[#F0C75E] sm:px-3"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <motion.span
                key={cartCount}
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.18 }}
                className="tabular-nums"
              >
                {cartCount}
              </motion.span>
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={onEnterDashboard}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3 text-xs font-bold text-[#09090B] transition-colors hover:bg-[#F0C75E] sm:px-4"
              >
                Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="hidden h-9 shrink-0 items-center whitespace-nowrap px-2.5 text-sm font-medium text-zinc-200 transition-colors hover:text-[#F0C75E] sm:inline-flex"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="hidden h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-[#D4AF37] px-4 text-xs font-bold text-[#09090B] transition-colors hover:bg-[#F0C75E] sm:inline-flex"
                >
                  Get Started
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 text-zinc-100 hover:border-[#F0C75E] hover:text-[#F0C75E] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="border-t border-white/10 bg-[#111114] px-4 py-4 lg:hidden"
            >
              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-100 hover:bg-white/5 hover:text-white"
                  >
                    {link.label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenCartPage();
                  }}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#F0C75E] hover:bg-white/5"
                >
                  Shopping Bag ({cartCount})
                </button>
                <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
                  {currentUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onEnterDashboard();
                      }}
                      className="rounded-lg bg-[#D4AF37] px-4 py-2.5 text-sm font-bold text-[#09090B]"
                    >
                      Open Dashboard
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onOpenAuth('login');
                        }}
                        className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-white"
                      >
                        Login
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onOpenAuth('register');
                        }}
                        className="rounded-lg bg-[#D4AF37] px-4 py-2.5 text-sm font-bold text-[#09090B]"
                      >
                        Get Started
                      </button>
                    </>
                  )}
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Hero Section with 3D Interactive Workspace & Ambient Drift */}
      <section className="relative overflow-hidden bg-[#09090B] text-white architectural-grid">
        {/* Subtle Cinematic Background Studio Layer */}
        <motion.div
          aria-hidden="true"
          initial={{ scale: 1.02 }}
          animate={{ scale: [1.02, 1.08, 1.02] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-0 opacity-[0.13]"
        >
          <img
            src={IMG_AGENCY_SHOWCASE}
            alt=""
            className="h-full w-full object-cover object-center"
          />
        </motion.div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#09090B]/85 via-[#09090B]/70 to-[#09090B]"
        />
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, 24, 0], y: [0, -16, 0], opacity: [0.16, 0.26, 0.16] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-40 right-0 h-[520px] w-[520px] rounded-full bg-[#D4AF37] blur-[140px]"
        />
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, -20, 0], y: [0, 18, 0], opacity: [0.1, 0.18, 0.1] }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-0 left-1/4 h-[340px] w-[340px] rounded-full bg-[#A67C1E] blur-[120px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-20 lg:pt-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy */}
            <div className="flex min-w-0 flex-col justify-center lg:col-span-6">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
                className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#F0C75E] sm:text-sm"
              >
                {settings.brandName} · Skardu · Open 09:00 – 23:00
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06, ease: EASE_OUT }}
                className="break-words text-balance font-display text-[2rem] font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]"
              >
                {settings.heroHeadline}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.14, ease: EASE_OUT }}
                className="mt-5 max-w-xl text-[15px] leading-relaxed text-zinc-200 sm:mt-6 sm:text-lg"
              >
                {settings.heroSubtitle}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22, ease: EASE_OUT }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => (currentUser ? onEnterDashboard() : onOpenAuth('register'))}
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B] transition-colors hover:bg-[#F0C75E] whitespace-nowrap"
                >
                  {settings.heroPrimaryCta || 'Get Started'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#products"
                  className="inline-flex h-12 items-center rounded-lg border border-[#D4AF37]/40 px-6 text-sm font-semibold text-white transition-colors hover:border-[#F0C75E] hover:bg-white/5 whitespace-nowrap"
                >
                  Shop Deals
                </a>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.32 }}
                className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-400"
              >
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'super_admin')}
                  className="underline decoration-white/25 underline-offset-4 transition-colors hover:text-white"
                >
                  Super Admin Demo
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'customer')}
                  className="underline decoration-white/25 underline-offset-4 transition-colors hover:text-white"
                >
                  Customer Portal Demo
                </button>
                <span aria-hidden="true">·</span>
                <a
                  href={waGeneral}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-zinc-200 transition-colors hover:text-white"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="tabular-nums">{settings.contactPhone}</span>
                </a>
              </motion.div>
            </div>

            {/* 3D Interactive Command Console with Brand New Generated Photography */}
            <div className="perspective-scene flex items-center justify-center lg:col-span-6">
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
                transition={{
                  opacity: { duration: 0.6, delay: 0.14, ease: EASE_OUT },
                  y: { duration: 0.6, delay: 0.14, ease: EASE_OUT },
                  scale: { duration: 0.6, delay: 0.14, ease: EASE_OUT },
                  rotateX: { type: 'spring', stiffness: 160, damping: 20 },
                  rotateY: { type: 'spring', stiffness: 160, damping: 20 },
                }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = (e.clientX - rect.left) / rect.width - 0.5;
                  const y = (e.clientY - rect.top) / rect.height - 0.5;
                  setTilt({ rotateX: -y * 8, rotateY: x * 11 });
                }}
                onMouseLeave={() => setTilt({ rotateX: 4, rotateY: -7 })}
                className="preserve-3d relative w-full max-w-xl rounded-2xl border border-[#D4AF37]/25 bg-gradient-to-br from-[#141418]/95 via-[#111114]/95 to-[#09090B]/95 p-5 shadow-2xl sm:p-6"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={logoImg}
                      alt="Trusted Deals Zone emblem"
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full object-cover ring-1 ring-[#D4AF37]/60"
                    />
                    <div>
                      <p className="font-display text-sm font-semibold text-white">Agency Command Console</p>
                      <p className="text-xs text-zinc-400">Live CMS, storefront, and client portal</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#F0C75E]">Live Demo</span>
                </div>

                {/* New Curated Photography Preview */}
                <div className="mt-4 grid grid-cols-12 gap-2.5">
                  <MediaFrame
                    src={IMG_AGENCY_SHOWCASE}
                    alt="Modern agency studio showcase"
                    title="Agency Studio"
                    className="col-span-7 h-28 rounded-lg border border-white/10"
                  />
                  <MediaFrame
                    src={IMG_ECOMMERCE_STAGE}
                    alt="Curated editorial e-commerce stage"
                    title="Editorial Stage"
                    className="col-span-5 h-28 rounded-lg border border-white/10"
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                    <p className="text-xs text-zinc-400">Published Services</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{summary.totalServices}</p>
                    <p className="mt-0.5 text-xs text-zinc-400">Web, CV, ads & stores</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                    <p className="text-xs text-zinc-400">Verified Products</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{summary.totalProducts}</p>
                    <p className="mt-0.5 text-xs text-zinc-400">All with photography</p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-center justify-between text-xs text-zinc-200">
                    <span>Demo Revenue Trajectory</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#F0C75E]">
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      +152% YoY
                    </span>
                  </div>
                  <div className="mt-3 flex h-14 items-end gap-2">
                    {[38, 52, 64, 74, 86, 100].map((h, i) => (
                      <motion.div
                        key={i}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.65, delay: 0.35 + i * 0.08, ease: EASE_OUT }}
                        className="flex-1 origin-bottom rounded-t bg-gradient-to-t from-[#A67C1E] to-[#F0C75E]"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Full-width 4-column Achievements Strip below Hero Split */}
          <div className="mt-14 grid grid-cols-2 gap-6 border-t border-white/10 pt-10 md:grid-cols-4">
            {settings.stats.map((stat, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE_OUT }}
              >
                <p className="font-mono text-3xl font-bold tabular-nums text-white sm:text-4xl">{stat.value}</p>
                <p className="mt-1 text-sm font-medium text-zinc-100">{stat.label}</p>
                <p className="mt-0.5 text-xs text-zinc-400">{stat.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Cinematic Studio Showreel */}
      <ShowcaseReel />

      {/* Dynamically Ordered & Toggled CMS Homepage Sections */}
      {orderedSections.map((sec) => sectionMap[sec.id])}

      {/* Quiet Footer with Direct Demo Portal Access */}
      <footer className="border-t border-white/10 bg-[#09090B] text-zinc-200">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2.5">
                <img
                  src={logoImg}
                  alt="TDZ official logo"
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover ring-1 ring-amber-400/50"
                />
                <p className="font-display text-lg font-bold text-white">{settings.brandName}</p>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                {settings.brandTagline}. Based in {settings.address}.
              </p>
              <p className="mt-4 flex items-center gap-2 text-xs text-zinc-400">
                <Globe className="h-3.5 w-3.5 text-[#F0C75E]" aria-hidden="true" />
                {settings.contactPhone}
              </p>
            </div>

            <div>
              <p className="font-display text-sm font-semibold text-white">Navigation</p>
              <ul className="mt-4 space-y-2 text-sm">
                {navLinks.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="text-zinc-400 transition-colors hover:text-white">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="font-display text-sm font-semibold text-white">Portal Access</p>
              <ul className="mt-4 space-y-2 text-sm">
                <li>
                  <button type="button" onClick={() => onOpenAuth('login', 'customer')} className="text-zinc-400 transition-colors hover:text-white">
                    Customer Login
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenAuth('login', 'admin')} className="text-zinc-400 transition-colors hover:text-white">
                    Admin / Staff Login
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenAuth('login', 'super_admin')} className="text-zinc-400 transition-colors hover:text-white">
                    Super Admin Dashboard
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenAuth('register')} className="text-[#F0C75E] transition-colors hover:text-[#F5D77F]">
                    Create Customer Account
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-display text-sm font-semibold text-white">Official Channels</p>
              <ul className="mt-4 space-y-2 text-sm text-zinc-400">
                <li>{settings.contactEmail}</li>
                <li className="tabular-nums">{settings.contactPhone}</li>
                <li>{settings.businessHours}</li>
                {igUrl && (
                  <li>
                    <a href={igUrl} target="_blank" rel="noopener noreferrer" className="text-[#F0C75E] hover:underline">
                      Instagram (@trusteddelszone)
                    </a>
                  </li>
                )}
                {waGroupUrl && (
                  <li>
                    <a href={waGroupUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">
                      Join WhatsApp Community
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-zinc-400 sm:flex-row">
            <p>© {new Date().getFullYear()} {settings.brandName}. All rights reserved. Demo uses sample business data.</p>
            <p>
              Developed by{' '}
              <a
                href="https://jronix-software-solutions.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#F0C75E] underline decoration-[#D4AF37]/50 underline-offset-4 transition-colors hover:text-[#F5D77F]"
              >
                Jronix Software Solutions
              </a>
            </p>
          </div>
        </div>
      </footer>

      {/* Quick Shopping Bag Slide-Over Drawer (Links straight to Full Cart & Checkout Pages) */}
      <AnimatePresence>
        {cartOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCartOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
              aria-label="Order bag drawer"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F0F12]">Your Order Bag</h2>
                  <p className="text-xs text-[#5C5C68] tabular-nums">{cartCount} item(s) selected</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  aria-label="Close bag"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5C5C68] hover:bg-slate-100 hover:text-[#0F0F12]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                {cart.length === 0 ? (
                  <div className="py-16 text-center">
                    <ShoppingBag className="mx-auto h-10 w-10 text-zinc-200" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium text-slate-700">Your order bag is empty</p>
                    <p className="mt-1 text-xs text-[#5C5C68]">Add products or turnkey websites from the storefront.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {cart.map(({ product, quantity }) => (
                      <li key={product.id} className="flex items-start justify-between gap-3 py-3.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCartOpen(false);
                            onSelectProduct(product);
                          }}
                          className="shrink-0"
                        >
                          <img
                            src={safeExternalUrl(product.imageUrl)}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => {
                              setCartOpen(false);
                              onSelectProduct(product);
                            }}
                            className="truncate text-left text-sm font-semibold text-[#0F0F12] hover:text-[#A67C1E]"
                          >
                            {product.name}
                          </button>
                          <p className="mt-0.5 font-mono text-xs tabular-nums text-[#5C5C68]">
                            {formatPKR(product.pricePKR)} each
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(product.id, -1)}
                              aria-label="Decrease quantity"
                              className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-[#4A4A55] hover:bg-slate-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(product.id, 1)}
                              aria-label="Increase quantity"
                              className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-[#4A4A55] hover:bg-slate-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span className="font-mono text-sm font-semibold tabular-nums text-[#0F0F12]">
                            {formatPKR(product.pricePKR * quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveCartItem(product.id)}
                            aria-label="Remove item"
                            className="text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {cart.length > 0 && (
                <div className="border-t border-slate-200 bg-[#FAF9F5] p-5">
                  <div className="flex items-baseline justify-between text-sm font-semibold text-[#0F0F12]">
                    <span>Subtotal</span>
                    <span className="font-mono text-lg font-bold tabular-nums">{formatPKR(cartTotal)}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#5C5C68]">Delivery & payment selected on the next step.</p>
                  <div className="mt-4 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false);
                        onOpenCheckoutPage();
                      }}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] text-sm font-bold text-[#09090B] transition-colors hover:bg-[#F0C75E]"
                    >
                      Proceed to Checkout
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false);
                        onOpenCartPage();
                      }}
                      className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                    >
                      View Full Cart Page
                    </button>
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Discreet Floating WhatsApp Support Button */}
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
