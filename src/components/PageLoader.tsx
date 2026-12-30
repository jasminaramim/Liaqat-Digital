import { motion } from 'framer-motion';
import { safeExternalUrl } from '../lib/format.ts';

interface PageLoaderProps {
  logoUrl?: string;
  brandName?: string;
  label?: string;
  durationMs?: number;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function PageLoader({
  logoUrl = '/assets/aistudio/image_02c8c294.png',
  brandName = 'Liaqat Digital Agency',
  label = 'Loading experience...',
  durationMs = 2200,
}: PageLoaderProps) {
  const safeLogo = safeExternalUrl(logoUrl || '/assets/aistudio/image_02c8c294.png');

  return (
    <motion.div
      key="page-loader"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35, ease: EASE_OUT } }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#09090B] px-6 text-white architectural-grid"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      {/* Subtle Ambient Radial Glow */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.15, 1], opacity: [0.22, 0.36, 0.22] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#D4AF37] blur-[100px]"
      />

      {/* Logo Orbital Rings */}
      <div className="relative flex h-32 w-32 items-center justify-center">
        {/* Outer rotating gold-to-blue arc */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border-2 border-white/10 border-t-[#F0C75E] border-r-[#D4AF37]"
        />
        {/* Inner counter-rotating subtle ring */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: -360 }}
          transition={{ duration: 3.1, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-2.5 rounded-full border border-white/10 border-b-[#A67C1E]"
        />
        {/* Circular TDZ Logo */}
        <motion.img
          src={safeLogo}
          alt={brandName}
          referrerPolicy="no-referrer"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: [0.96, 1.03, 0.96], opacity: 1 }}
          transition={{
            opacity: { duration: 0.35, ease: EASE_OUT },
            scale: { duration: 2.0, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="relative h-20 w-20 rounded-full object-cover shadow-2xl ring-2 ring-amber-400/70"
        />
      </div>

      {/* Brand Wordmark & Smooth Progress Line */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT }}
        className="relative mt-7 text-center"
      >
        <p className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
          {brandName}
        </p>
        <p className="mt-1.5 text-xs font-medium text-slate-400">{label}</p>

        <div className="mx-auto mt-5 h-1 w-48 overflow-hidden rounded-full bg-white/10 sm:w-56">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: durationMs / 1000, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full origin-left bg-gradient-to-r from-[#A67C1E] via-[#F0C75E] to-[#D4AF37]"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
