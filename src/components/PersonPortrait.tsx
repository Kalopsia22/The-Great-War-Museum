import { useState } from 'react';
import { CURATORIAL_MEDIA } from '../data/media';
import { getPersonInitials } from '../utils/dossierFormatter';

export type PersonPortraitSize = 'xs' | 'sm' | 'md' | 'lg' | 'plate';

interface PersonPortraitProps {
  name: string;
  lifespan: string;
  portraitImageKey?: string;
  size?: PersonPortraitSize;
  className?: string;
  priority?: boolean;
  showArchiveCaption?: boolean;
}

const SIZE_CLASSES: Record<Exclude<PersonPortraitSize, 'plate'>, { portrait: string; monogram: string; text: string; year: string }> = {
  xs: {
    portrait: 'w-9 aspect-[3/4]',
    monogram: 'w-9 aspect-[3/4]',
    text: 'text-[11px]',
    year: 'hidden',
  },
  sm: {
    portrait: 'w-11 aspect-[3/4]',
    monogram: 'w-11 aspect-[3/4]',
    text: 'text-sm',
    year: 'hidden',
  },
  md: {
    portrait: 'w-16 aspect-[3/4]',
    monogram: 'w-14 h-14',
    text: 'text-xl',
    year: 'text-[8px]',
  },
  lg: {
    portrait: 'w-20 aspect-[3/4]',
    monogram: 'w-16 aspect-[3/4]',
    text: 'text-xl',
    year: 'text-[8px]',
  },
};

export function PersonPortrait({
  name,
  lifespan,
  portraitImageKey,
  size = 'lg',
  className = '',
  priority = false,
  showArchiveCaption = false,
}: PersonPortraitProps) {
  const portrait = portraitImageKey ? CURATORIAL_MEDIA[portraitImageKey] : undefined;
  const [failed, setFailed] = useState(false);

  if (size === 'plate') {
    if (portrait && !failed) {
      return (
        <figure className={`bg-[#FFFFFF] border border-[#0B0B0B] p-2 shrink-0 ${className}`}>
          <div className="relative w-full aspect-[3/4] overflow-hidden bg-[#F2F2F2] border border-[#0B0B0B]/20">
            <img
              src={portrait.src}
              alt={portrait.alt}
              loading={priority ? 'eager' : 'lazy'}
              onError={() => setFailed(true)}
              className={`w-full h-full object-cover ${portrait.cropClass ?? 'object-top grayscale contrast-[1.06]'}`}
            />
          </div>
          {showArchiveCaption && (
            <figcaption className="mt-2 pt-2 border-t border-[#0B0B0B]/15 text-[10px] leading-snug text-[#444444]">
              <p className="font-semibold text-[#0B0B0B] uppercase tracking-[0.12em]">
                Verified Archival Portrait
              </p>
              <p className="mt-0.5 font-archival-serif italic text-[11px] text-[#3F3F3F]">
                {portrait.caption}
              </p>
              <p className="mt-1 text-[9.5px] text-[#666666]">{portrait.classification}</p>
            </figcaption>
          )}
        </figure>
      );
    }

    const initials = getPersonInitials(name);
    return (
      <div
        className={`bg-[#FFFFFF] border border-[#0B0B0B] aspect-[3/4] flex flex-col items-center justify-center leading-none relative shrink-0 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 80 106" className="absolute inset-0 w-full h-full pointer-events-none opacity-15">
          <line x1="0" y1="0" x2="80" y2="106" stroke="#0B0B0B" strokeWidth="0.8" />
          <line x1="80" y1="0" x2="0" y2="106" stroke="#0B0B0B" strokeWidth="0.8" />
        </svg>
        <span className="relative font-journal-display text-4xl text-[#000000] tracking-tight">
          {initials}
        </span>
        <span className="relative font-journal-sans text-[10px] text-[#1D4ED8] font-semibold mt-1 tabular-nums">
          {lifespan}
        </span>
      </div>
    );
  }

  const tokens = SIZE_CLASSES[size];

  if (portrait && !failed) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden bg-[#F2F2F2] border border-[#0B0B0B] ${tokens.portrait} ${className}`}
      >
        <img
          src={portrait.src}
          alt={portrait.alt}
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${
            portrait.cropClass ?? 'object-top grayscale contrast-[1.06]'
          }`}
        />
      </div>
    );
  }

  const initials = getPersonInitials(name);
  return (
    <div
      className={`relative shrink-0 bg-[#FFFFFF] border border-[#0B0B0B] flex flex-col items-center justify-center leading-none ${tokens.monogram} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 56 56" className="absolute inset-0 w-full h-full pointer-events-none opacity-18">
        <line x1="0" y1="0" x2="56" y2="56" stroke="#0B0B0B" strokeWidth="0.7" />
        <line x1="56" y1="0" x2="0" y2="56" stroke="#0B0B0B" strokeWidth="0.7" />
      </svg>
      <span className={`relative font-journal-display text-[#000000] tracking-tight ${tokens.text}`}>
        {initials}
      </span>
      <span className={`relative font-journal-sans text-[#1D4ED8] font-semibold mt-0.5 tabular-nums ${tokens.year}`}>
        {lifespan.slice(0, 4)}
      </span>
    </div>
  );
}
