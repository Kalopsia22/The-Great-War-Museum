import { useEffect, useState } from 'react';
import { CURATORIAL_MEDIA } from '../data/media';

interface ArchivalImageProps {
  assetKey: string;
  className?: string;
  frameClassName?: string;
  aspectClass?: string;
  showCaption?: boolean;
  captionOverride?: string;
  priority?: boolean;
  animated?: boolean;
  dark?: boolean;
}

export function ArchivalImage({
  assetKey,
  className = '',
  frameClassName = '',
  aspectClass = 'aspect-[16/9]',
  showCaption = true,
  captionOverride,
  priority = false,
  animated = false,
  dark = false,
}: ArchivalImageProps) {
  const asset = CURATORIAL_MEDIA[assetKey] ?? CURATORIAL_MEDIA.heroAtrium;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [asset.src]);

  return (
    <figure className={`w-full ${className}`}>
      <div
        className={`relative w-full overflow-hidden bg-[#E9DEC7] border border-[#B5892E]/35 ${aspectClass} ${frameClassName}`}
      >
        {!failed ? (
          <>
            <img
              src={asset.src}
              alt={asset.alt}
              referrerPolicy="no-referrer"
              loading={priority ? 'eager' : 'lazy'}
              onError={() => setFailed(true)}
              className={`w-full h-full object-cover transition-transform duration-700 ${
                animated ? 'animate-relic-drift' : ''
              } ${asset.cropClass ?? ''}`}
            />
            {animated && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-y-1/2 -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-[#FFF6DC]/35 to-transparent animate-relic-spotlight"
              />
            )}
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F1EADC] via-[#FAF6EC] to-[#E9DEC7]">
            <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
              className="mb-3 text-[#8C671B]"
            >
              <rect x="4" y="6" width="28" height="24" stroke="currentColor" strokeWidth="1.2" />
              <line x1="4" y1="24" x2="14" y2="15" stroke="currentColor" strokeWidth="1.2" />
              <line x1="14" y1="15" x2="21" y2="21" stroke="currentColor" strokeWidth="1.2" />
              <line x1="21" y1="21" x2="32" y2="12" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <p className="font-serif text-sm text-[#0F1B2E] max-w-xs">{asset.alt}</p>
          </div>
        )}
      </div>
      {showCaption && (
        <figcaption className="mt-2.5 flex flex-col gap-1 text-xs leading-relaxed">
          <span className={`font-serif italic ${dark ? 'text-[#CFC6B6]' : 'text-[#3C4657]'}`}>
            {captionOverride ?? asset.caption}
          </span>
          <span className={`font-mono text-[10.5px] break-words ${dark ? 'text-[#9E9584]' : 'text-[#656B76]'}`}>
            {asset.classification}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
