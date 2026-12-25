import { useEffect, useState } from 'react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  aspect?: '16/9' | '4/3';
  priority?: boolean;
  fallbackType?: 'manuscript' | 'circuit' | 'waveform';
  fallbackLabel?: string;
  className?: string;
}

function EditorialFallbackArtwork({
  type,
  label,
}: {
  type: 'manuscript' | 'circuit' | 'waveform';
  label: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#edeae2] via-[#e5e1d7] to-[#dad4c7] p-6 text-[#3f3c36] dark:from-[#1a1d24] dark:via-[#20242d] dark:to-[#272c38] dark:text-[#d4d4d8]"
    >
      {type === 'waveform' && (
        <svg
          viewBox="0 0 360 180"
          className="h-32 w-full max-w-[300px] text-[var(--color-accent-text)]"
          fill="none"
          aria-hidden="true"
        >
          <line x1="12" y1="90" x2="348" y2="90" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
          <line x1="12" y1="45" x2="348" y2="45" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" strokeDasharray="3 4" />
          <line x1="12" y1="135" x2="348" y2="135" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" strokeDasharray="3 4" />
          <path
            d="M16 90 L38 90 L46 72 L54 112 L62 56 L70 128 L78 44 L86 136 L94 74 L102 104 L110 86 L124 90 L138 82 L146 102 L156 32 L164 148 L172 48 L180 132 L188 64 L196 116 L204 80 L214 96 L226 90 L242 78 L250 108 L260 58 L268 122 L276 70 L284 110 L294 86 L312 90 L344 90"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="156" cy="32" r="3.5" fill="currentColor" />
          <circle cx="78" cy="44" r="3" fill="currentColor" fillOpacity="0.6" />
        </svg>
      )}

      {type === 'manuscript' && (
        <svg
          viewBox="0 0 280 160"
          className="h-28 w-full max-w-[240px] text-[var(--color-accent-text)]"
          fill="none"
          aria-hidden="true"
        >
          <rect x="28" y="18" width="110" height="124" rx="2" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.5" />
          <rect x="142" y="18" width="110" height="124" rx="2" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.5" />
          <line x1="44" y1="42" x2="122" y2="42" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.65" />
          <line x1="44" y1="60" x2="116" y2="60" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.4" />
          <line x1="44" y1="76" x2="122" y2="76" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.4" />
          <line x1="44" y1="92" x2="108" y2="92" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.4" />
          <line x1="158" y1="42" x2="236" y2="42" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.65" />
          <line x1="158" y1="60" x2="228" y2="60" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.4" />
          <line x1="158" y1="76" x2="236" y2="76" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.4" />
          <line x1="158" y1="92" x2="218" y2="92" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.4" />
        </svg>
      )}

      {type === 'circuit' && (
        <svg
          viewBox="0 0 280 160"
          className="h-28 w-full max-w-[240px] text-[var(--color-accent-text)]"
          fill="none"
          aria-hidden="true"
        >
          <rect x="96" y="44" width="88" height="72" rx="4" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.65" />
          <path d="M24 60 H96 M24 80 H96 M24 100 H96 M184 60 H256 M184 80 H256 M184 100 H256" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.45" />
          <circle cx="24" cy="60" r="3" fill="currentColor" fillOpacity="0.6" />
          <circle cx="24" cy="100" r="3" fill="currentColor" fillOpacity="0.6" />
          <circle cx="256" cy="80" r="3" fill="currentColor" fillOpacity="0.6" />
        </svg>
      )}

      <p className="mt-3 font-mono text-xs tracking-wide text-[var(--color-ink-muted)]">{label}</p>
    </div>
  );
}

export function EditorialImage({
  src,
  alt,
  aspect = '4/3',
  priority = false,
  fallbackType = 'manuscript',
  fallbackLabel = 'Archival Study Plate',
  className = '',
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const aspectClass = aspect === '16/9' ? 'aspect-[16/9]' : 'aspect-[4/3]';
  const intrinsicWidth = aspect === '16/9' ? 1280 : 960;
  const intrinsicHeight = 720;
  const showFallback = !src || hasError;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-[var(--color-stone-wash)] ${aspectClass} ${className}`}
    >
      {showFallback ? (
        <EditorialFallbackArtwork type={fallbackType} label={fallbackLabel} />
      ) : (
        <img
          src={src}
          alt={alt}
          width={intrinsicWidth}
          height={intrinsicHeight}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out"
        />
      )}
    </div>
  );
}
