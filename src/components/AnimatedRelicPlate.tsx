import { useEffect, useState, type MouseEvent } from 'react';
import { Expand, Pause, Play, Sparkles } from 'lucide-react';
import { CURATORIAL_MEDIA } from '../data/media';
import { useArchiveRouter } from '../context/RouterContext';
import { computeRelicParallaxTilt } from '../utils/museumNavigation';

interface AnimatedRelicPlateProps {
  assetKey: string;
  title?: string;
  archivalReference?: string;
  aspectClass?: string;
  className?: string;
  interactiveTilt?: boolean;
  showMetadataScrim?: boolean;
  eager?: boolean;
  onExpandStudy?: () => void;
}

/**
 * Transforms an actual historical relic photograph into a 2.5D animated museum display
 * with gentle archival dolly drift, pointer-responsive perspective tilt, and sweeping
 * golden conservation spotlight sheen.
 */
export function AnimatedRelicPlate({
  assetKey,
  title,
  archivalReference,
  aspectClass = 'aspect-[4/3]',
  className = '',
  interactiveTilt = true,
  showMetadataScrim = true,
  eager = false,
  onExpandStudy,
}: AnimatedRelicPlateProps) {
  const { reducedMotion } = useArchiveRouter();
  const asset = CURATORIAL_MEDIA[assetKey] ?? CURATORIAL_MEDIA.heroAtrium;

  const [failed, setFailed] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, shiftX: 0, shiftY: 0 });
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [asset.src]);

  const activeMotion = !reducedMotion && !motionPaused;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!interactiveTilt || !activeMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt(computeRelicParallaxTilt(nx, ny, 7.5, reducedMotion));
  };

  const resetTilt = () => {
    setHovering(false);
    setTilt({ rotateX: 0, rotateY: 0, shiftX: 0, shiftY: 0 });
  };

  return (
    <div
      className={`group relative overflow-hidden bg-[#111317] border border-[#0B0B0B] rounded-none ${aspectClass} ${className}`}
      onMouseEnter={() => setHovering(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      style={{
        perspective: '900px',
      }}
    >
      <div
        className="w-full h-full transition-transform duration-300 ease-out"
        style={{
          transform: activeMotion
            ? `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale(${hovering ? 1.03 : 1})`
            : 'none',
          transformStyle: activeMotion ? 'preserve-3d' : 'flat',
        }}
      >
        {!failed ? (
          <div
            className="w-full h-full transition-transform duration-300 ease-out"
            style={{
              transform: activeMotion
                ? `translate3d(${tilt.shiftX}px, ${tilt.shiftY}px, 0)`
                : 'none',
            }}
          >
            <img
              src={asset.src}
              alt={asset.alt}
              referrerPolicy="no-referrer"
              loading={eager ? 'eager' : 'lazy'}
              decoding={eager ? 'sync' : 'async'}
              onError={() => setFailed(true)}
              className={`w-full h-full object-cover ${
                activeMotion ? 'animate-relic-drift' : ''
              } ${asset.cropClass ?? ''}`}
            />
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#F7F7F5]">
            <p className="font-archival-serif text-base text-[#0B0B0B] max-w-xs">{asset.alt}</p>
          </div>
        )}

        {/* Sweeping Conservation Spotlight Beam */}
        {activeMotion && !failed && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-y-1/2 -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-white/24 to-transparent animate-relic-spotlight"
          />
        )}

        {/* Neutral Architectural Scrim & Hairline Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/88 via-[#0B0B0B]/28 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 border border-white/25 group-hover:border-white/55 transition-colors"
        />
      </div>

      {/* Motion & Expand Controls (top-right, sharp architectural buttons) */}
      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
        {!reducedMotion && (
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={(e) => {
              e.stopPropagation();
              setMotionPaused((p) => !p);
            }}
            aria-label={motionPaused ? 'Resume relic spotlight motion' : 'Pause relic spotlight motion'}
            title={motionPaused ? 'Resume motion' : 'Pause motion'}
            className="p-1.5 rounded-none bg-[#FFFFFF]/95 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] border border-[#0B0B0B] cursor-pointer transition-colors"
          >
            {motionPaused ? (
              <Play className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Pause className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        )}
        {onExpandStudy && (
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={(e) => {
              e.stopPropagation();
              onExpandStudy();
            }}
            aria-label={`Open full animated conservation study for ${title ?? asset.caption}`}
            title="Expand Animated Relic Study"
            className="p-1.5 rounded-none bg-[#FFFFFF]/95 text-[#0B0B0B] hover:bg-[#3D6EF2] hover:text-[#FFFFFF] hover:border-[#3D6EF2] border border-[#0B0B0B] cursor-pointer transition-colors"
          >
            <Expand className="w-3 h-3" aria-hidden="true" />
          </button>
        )}
      </div>

      {showMetadataScrim && (title || archivalReference) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-3.5 py-2.5 flex items-end justify-between gap-2 text-[#FFFFFF]">
          <div className="min-w-0">
            {archivalReference && (
              <p className="font-journal-sans text-[9.5px] uppercase tracking-[0.14em] text-[#80A6FF] font-medium truncate">
                {archivalReference}
              </p>
            )}
            {title && (
              <p className="font-journal-display text-[15px] leading-tight text-[#FFFFFF] truncate mt-0.5">
                {title}
              </p>
            )}
          </div>
          <span className="inline-flex items-center gap-1 font-journal-sans text-[9px] uppercase tracking-[0.12em] text-[#FFFFFF] bg-[#0B0B0B]/70 border border-white/30 px-1.5 py-0.5 shrink-0">
            <Sparkles className="w-2.5 h-2.5 text-[#80A6FF]" aria-hidden="true" />
            <span>{activeMotion ? '2.5D Relic' : 'Static'}</span>
          </span>
        </div>
      )}
    </div>
  );
}
