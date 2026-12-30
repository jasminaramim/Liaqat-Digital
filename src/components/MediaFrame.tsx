import { useState } from 'react';
import { Globe, Package, Sparkles, Briefcase } from 'lucide-react';
import { safeExternalUrl } from '../lib/format.ts';

interface MediaFrameProps {
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  accentTone?: string;
  kind?: 'product' | 'service' | 'portfolio';
  className?: string;
  imgClassName?: string;
}

export function MediaFrame({
  src,
  alt,
  title,
  subtitle,
  accentTone = '#0F172A',
  kind = 'product',
  className = '',
  imgClassName = '',
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src ? safeExternalUrl(src) : '';

  if (validSrc && !failed) {
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={validSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-transform duration-500 ${imgClassName}`}
        />
      </div>
    );
  }

  const Icon = kind === 'service' ? Globe : kind === 'portfolio' ? Briefcase : kind === 'product' ? Package : Sparkles;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden p-5 text-white ${className}`}
      style={{
        background: `linear-gradient(145deg, ${accentTone} 0%, #091224 100%)`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-24 w-24 translate-x-6 translate-y-6 rounded-full border border-white/10"
      />
      <div className="relative z-10 flex items-center justify-between text-xs text-white/75">
        <span className="truncate font-medium">{subtitle || 'Liaqat Digital'}</span>
        <Icon className="h-4 w-4 shrink-0 text-white/80" aria-hidden="true" />
      </div>
      <div className="relative z-10 pt-6">
        <p className="line-clamp-2 font-display text-base font-semibold leading-snug tracking-tight text-white">
          {title}
        </p>
      </div>
    </div>
  );
}
