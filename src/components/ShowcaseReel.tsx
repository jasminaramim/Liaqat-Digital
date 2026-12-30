import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';

export interface ReelSlide {
  id: string;
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  metric: string;
  ctaLabel: string;
  ctaHref: string;
}

const SLIDE_DURATION_MS = 5500;
const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

const REEL_SLIDES: ReelSlide[] = [
  {
    id: 'studio',
    image: '/src/assets/images/agency_digital_showcase_1798620748695.jpg',
    alt: 'Liaqat Digital Agency twilight architectural glass studio overlooking mountains',
    eyebrow: '01 · Digital Studio',
    title: 'Crafted Websites & Brand Platforms',
    subtitle: 'Full-stack e-commerce, portfolio websites, and custom CMS dashboards designed for high conversion and speed.',
    metric: '14–16 Days Delivery',
    ctaLabel: 'Explore Services',
    ctaHref: '#services',
  },
  {
    id: 'editorial',
    image: '/src/assets/images/ecommerce_editorial_stage.jpg',
    alt: 'Luxury e-commerce editorial showcase stage with headphones, skincare serum, and amber perfume',
    eyebrow: '02 · Curated Storefront',
    title: 'Editorial Product Showcases That Sell',
    subtitle: 'High-impact photography, verified pricing, and frictionless WhatsApp-ready checkout built for modern retail.',
    metric: 'Trusted Deals Zone',
    ctaLabel: 'Shop Deals',
    ctaHref: '#products',
  },
  {
    id: 'marketplace',
    image: '/src/assets/images/marketplace_curated_display_1798620748405.jpg',
    alt: 'Curated dark obsidian pedestal display showcasing digital tech and luxury goods',
    eyebrow: '03 · Turnkey Commerce',
    title: 'Scale Your Retail & Digital Catalog',
    subtitle: 'Manage products, offers, client orders, and ad campaigns from one sleek Role-Based Command Console.',
    metric: '+152% YoY Growth',
    ctaLabel: 'View Portfolio',
    ctaHref: '#portfolio',
  },
  {
    id: 'fragrance',
    image: '/src/assets/images/perfume_luxury_duo_1798620114791.jpg',
    alt: 'Luxury amber and smoked glass perfume duo on dark slate stone',
    eyebrow: '04 · Premium Collections',
    title: 'Authentic Luxury & Lifestyle Deals',
    subtitle: 'Hand-picked fragrances, skincare essentials, and daily care bundles delivered directly from Skardu across Pakistan.',
    metric: '100% Verified',
    ctaLabel: 'Browse Catalog',
    ctaHref: '#products',
  },
];

export function ShowcaseReel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % REEL_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeIndex]);

  const active = REEL_SLIDES[activeIndex];

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + REEL_SLIDES.length) % REEL_SLIDES.length);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % REEL_SLIDES.length);
  }

  return (
    <section
      aria-label="Visual Studio Showreel"
      className="relative overflow-hidden border-t border-white/10 bg-[#09090B] py-16 text-white lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F0C75E]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Studio Showreel
            </p>
            <h2 className="mt-2 text-balance font-display text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
              Crafted visuals. Cinematic brand experiences.
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              aria-label={isPlaying ? 'Pause showreel' : 'Play showreel'}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-white transition-colors hover:border-white/30 hover:bg-white/10"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:border-white/30 hover:bg-white/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:border-white/30 hover:bg-white/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Cinematic Stage with Ken Burns Slow-Motion Pan/Zoom */}
        <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-[#111114] shadow-2xl">
          <div className="relative aspect-[16/9] max-h-[540px] w-full overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1.12 }}
                exit={{ opacity: 0 }}
                transition={{
                  opacity: { duration: 0.7, ease: EASE_OUT },
                  scale: { duration: SLIDE_DURATION_MS / 1000 + 1.2, ease: 'linear' },
                }}
                className="absolute inset-0"
              >
                <img
                  src={active.image}
                  alt={active.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </motion.div>
            </AnimatePresence>

            {/* Atmospheric dark gradient veil for effortless text readability */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/40 to-[#09090B]/20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090B]/85 via-transparent to-transparent"
            />

            {/* Top subtle badge */}
            <div className="absolute left-5 top-5 right-5 flex items-center justify-between gap-3 sm:left-8 sm:top-7 sm:right-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#09090B]/75 px-3 py-1 text-[11px] font-semibold text-[#F0C75E] backdrop-blur-md">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${isPlaying ? 'animate-pulse bg-[#F0C75E]' : 'bg-zinc-400'}`}
                />
                {active.eyebrow}
              </span>
              <span className="hidden rounded-full border border-white/15 bg-[#09090B]/75 px-3 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-md sm:inline-flex">
                {active.metric}
              </span>
            </div>

            {/* Bottom Caption Overlay */}
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`caption-${active.id}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.45, ease: EASE_OUT }}
                  className="max-w-2xl"
                >
                  <h3 className="text-balance font-display text-xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                    {active.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-200 sm:mt-3 sm:line-clamp-none sm:text-base">
                    {active.subtitle}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-5">
                    <a
                      href={active.ctaHref}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-bold text-[#09090B] transition-colors hover:bg-[#F0C75E] sm:h-11 sm:text-sm"
                    >
                      {active.ctaLabel}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <span className="font-mono text-xs text-slate-300 sm:hidden">{active.metric}</span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Animated Progress Bar Strip & Interactive Thumbnails */}
          <div className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 sm:grid-cols-4">
            {REEL_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`group relative overflow-hidden bg-[#111114] px-3 py-3.5 text-left transition-colors sm:px-4 ${
                    isActive ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  {/* Animated progress hairline */}
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-white/10">
                    {isActive && (
                      <motion.div
                        key={`progress-${slide.id}-${isPlaying}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: isPlaying ? 1 : 0.35 }}
                        transition={{
                          duration: isPlaying ? SLIDE_DURATION_MS / 1000 : 0.3,
                          ease: 'linear',
                        }}
                        className="h-full origin-left bg-gradient-to-r from-[#A67C1E] via-[#F0C75E] to-[#D4AF37]"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <img
                      src={slide.image}
                      alt=""
                      aria-hidden="true"
                      className={`h-9 w-11 shrink-0 rounded-md object-cover transition-all sm:w-12 ${
                        isActive ? 'ring-1 ring-[#F0C75E] opacity-100' : 'opacity-55 group-hover:opacity-85'
                      }`}
                    />
                    <div className="min-w-0">
                      <p
                        className={`truncate font-mono text-[10px] font-semibold ${
                          isActive ? 'text-[#F0C75E]' : 'text-zinc-400'
                        }`}
                      >
                        {slide.eyebrow}
                      </p>
                      <p
                        className={`truncate text-xs font-medium ${
                          isActive ? 'text-white' : 'text-slate-300 group-hover:text-white'
                        }`}
                      >
                        {slide.metric}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
