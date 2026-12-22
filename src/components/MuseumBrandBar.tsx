// From Uiverse.io by vikiWayne - https://uiverse.io/vikiWayne/slimy-horse-19
// MIT License, Copyright (c) vikiWayne (Vaisakh)

import React from 'react';

export interface MuseumBrandBarProps {
  title: string;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * Bespoke architectural crest replacing the generic temple icon:
 * A neoclassical domed memorial rotunda set inside a precision compass medallion.
 */
export function MuseumRotundaCrest({ className = 'w-6 h-6 sm:w-7 sm:h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`gwm-brand-crest shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Outer compass ring & subtle brass/teal radial frame */}
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.45" />
      <circle cx="20" cy="20" r="14.5" stroke="currentColor" strokeWidth="1.4" />

      {/* Cardinal & intercardinal azimuth ticks */}
      <path
        d="M20 1.8V4.6M20 35.4V38.2M1.8 20H4.6M35.4 20H38.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M7.4 7.4L9.3 9.3M30.7 30.7L32.6 32.6M32.6 7.4L30.7 9.3M9.3 30.7L7.4 32.6"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />

      {/* Oculus pinnacle / memorial spire */}
      <circle cx="20" cy="9.2" r="1.25" fill="currentColor" />
      <path d="M18.4 12.1H21.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />

      {/* Classical ribbed rotunda dome */}
      <path
        d="M11.6 19.2C11.6 14.8 15.3 11.8 20 11.8C24.7 11.8 28.4 14.8 28.4 19.2"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
      />
      <path
        d="M15.4 19.1C15.8 15.4 17.6 12.6 20 11.9C22.4 12.6 24.2 15.4 24.6 19.1"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.7"
      />

      {/* Entablature frieze */}
      <path d="M10.4 19.8H29.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />

      {/* Five colonnade pillars */}
      <path
        d="M12.8 20.8V26.2M16.4 20.8V26.2M20 20.8V26.2M23.6 20.8V26.2M27.2 20.8V26.2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />

      {/* Stepped limestone plinth */}
      <path d="M10.2 26.8H29.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12.5 29.2H27.5" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeOpacity="0.7" />
    </svg>
  );
}

function toTitleCase(text: string): string {
  return text
    .toLowerCase()
    .replace(/\b\p{L}/gu, (ch) => ch.toUpperCase());
}

export function MuseumBrandBar({
  title,
  href,
  onClick,
  ariaLabel,
  className = '',
}: MuseumBrandBarProps) {
  const displayTitle = toTitleCase(title);

  const inner = (
    <>
      <span className="gwm-brand-crest-wrap" aria-hidden="true">
        <MuseumRotundaCrest />
      </span>
      <span className="gwm-brand-divider" aria-hidden="true" />
      <span className="gwm-brand-title">{displayTitle}</span>
      <span className="gwm-brand-years" aria-hidden="true">
        1914–1945
      </span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        onClick={onClick}
        aria-label={ariaLabel || displayTitle}
        className={`gwm-brand-bar ${className}`}
      >
        {inner}
      </a>
    );
  }

  return (
    <div
      aria-label={ariaLabel || displayTitle}
      className={`gwm-brand-bar ${className}`}
    >
      {inner}
    </div>
  );
}
