import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronRight, ChevronsUp, Landmark } from 'lucide-react';
import type { AtmospherePresetId } from '../../utils/museumAtmosphere';
import { MuseumBrandBar } from '../MuseumBrandBar';
import {
  LOADER_GLYPH_SEQUENCE,
  OPENING_CHRONOLOGY_STOPS,
  OPENING_TIMINGS_MS,
  PROLOGUE_BEATS,
  getTransitionalVignettesForPhase,
  resolveOpeningAscentProgress,
  resolveOpeningCloudPalette,
  resolveOpeningPhaseKey,
  resolveOpeningScrollAction,
  stepPrologueBeatIndex,
  type LoaderGlyphId,
  type OpeningChronologyStop,
  type OpeningRelicImageKey,
  type OpeningStage,
  type PrologueEngravingId,
} from '../../utils/museumOpening';
import introCloudHorizonSrc from '../../assets/images/intro_cloud_horizon_1797431551463.jpg';
import introOliveTreeFogSrc from '../../assets/images/intro_olive_tree_fog_1797431553759.jpg';
import introCrestSummitSrc from '../../assets/images/intro_crest_cloud_summit_1797431553015.jpg';
import relicBrodieSrc from '../../assets/images/relic_brodie_helmet_1797231101281.jpg';
import westernFrontSrc from '../../assets/images/collection_ww1_western_front_1796991021064.jpg';
import relicPeriscopeSrc from '../../assets/images/relic_trench_periscope_1797231106661.jpg';
import dispatchFolioSrc from '../../assets/images/archive_parchment_dispatch_1796991025414.jpg';
import relicEnigmaSrc from '../../assets/images/relic_enigma_m3_1797231103808.jpg';
import relicSpitfireSrc from '../../assets/images/relic_spitfire_airframe_1797231102745.jpg';
import relicSextantSrc from '../../assets/images/relic_naval_sextant_1797231103275.jpg';
import rotundaHeroSrc from '../../assets/images/museum_rotunda_hero_1796995312178.jpg';
import memorialLightwellSrc from '../../assets/images/gallery_memorial_lightwell_1796991022142.jpg';

const RELIC_IMAGE_MAP: Record<OpeningRelicImageKey, string> = {
  brodie: relicBrodieSrc,
  westernFront: westernFrontSrc,
  periscope: relicPeriscopeSrc,
  enigma: relicEnigmaSrc,
  spitfire: relicSpitfireSrc,
  dispatch: dispatchFolioSrc,
  sextant: relicSextantSrc,
  rotunda: rotundaHeroSrc,
  lightwell: memorialLightwellSrc,
};

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

interface MuseumOpeningSequenceProps {
  stage: OpeningStage;
  atmospherePreset: AtmospherePresetId;
  reducedMotion: boolean;
  onAdvanceToArrival: () => void;
  onReturnToArrival?: () => void;
  onStartPrologue: () => void;
  onBeginDissolve: () => void;
  onComplete: () => void;
}

function LoaderRelicGlyph({ glyph }: { glyph: LoaderGlyphId }) {
  switch (glyph) {
    case 'helmet':
      return (
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <path
            d="M6.5 22.5 C6.5 13 11.5 8.5 18 8.5 C24.5 8.5 29.5 13 29.5 22.5 L32 24 L4 24 Z"
            fill="currentColor"
          />
          <path
            d="M11 24 L12.8 29 M25 24 L23.2 29"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <circle cx="18" cy="18" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <polygon points="18,8.5 21,18 18,27.5 15,18" fill="currentColor" opacity="0.92" />
          <circle cx="18" cy="18" r="2" fill="#231F1D" />
        </svg>
      );
    case 'dispatch':
      return (
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <rect
            x="8"
            y="7"
            width="20"
            height="22"
            rx="1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <line x1="12" y1="13" x2="24" y2="13" stroke="currentColor" strokeWidth="1.6" />
          <line x1="12" y1="17.5" x2="22" y2="17.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="21" cy="23.5" r="2.6" fill="currentColor" />
        </svg>
      );
    case 'laurel':
    default:
      return (
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <path
            d="M18 28 C12 24 9.5 17 11.5 10 M18 28 C24 24 26.5 17 24.5 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="11.5" cy="14.5" r="2" fill="currentColor" />
          <circle cx="13" cy="20" r="2" fill="currentColor" />
          <circle cx="24.5" cy="14.5" r="2" fill="currentColor" />
          <circle cx="23" cy="20" r="2" fill="currentColor" />
          <circle cx="18" cy="9" r="2.1" fill="currentColor" />
        </svg>
      );
  }
}

function PrologueCenterpiece({
  engraving,
  strokeColor,
  accentColor,
  isDarkSky,
}: {
  engraving: PrologueEngravingId;
  strokeColor: string;
  accentColor: string;
  isDarkSky: boolean;
}) {
  if (engraving === 'olive-tree') {
    return (
      <div className="relative w-72 sm:w-[400px] h-40 sm:h-48 mx-auto flex items-center justify-center">
        <div
          className="relative w-full h-full overflow-hidden"
          style={{
            WebkitMaskImage:
              'radial-gradient(closest-side at 50% 52%, rgba(0,0,0,1) 24%, rgba(0,0,0,0.68) 58%, rgba(0,0,0,0) 96%)',
            maskImage:
              'radial-gradient(closest-side at 50% 52%, rgba(0,0,0,1) 24%, rgba(0,0,0,0.68) 58%, rgba(0,0,0,0) 96%)',
          }}
        >
          <img
            src={introOliveTreeFogSrc}
            alt=""
            aria-hidden="true"
            className={`w-full h-full object-cover object-center scale-[1.08] contrast-[1.05] saturate-[0.72] ${
              isDarkSky ? 'opacity-85 brightness-[0.9]' : 'mix-blend-multiply opacity-95'
            }`}
          />
        </div>
      </div>
    );
  }

  if (engraving === 'archival-frame') {
    return (
      <div className="relative w-72 sm:w-[400px] h-40 sm:h-48 mx-auto flex items-center justify-center">
        <div
          className="absolute inset-0 overflow-hidden opacity-65"
          style={{
            WebkitMaskImage:
              'radial-gradient(closest-side at 50% 52%, rgba(0,0,0,1) 18%, rgba(0,0,0,0.5) 52%, rgba(0,0,0,0) 92%)',
            maskImage:
              'radial-gradient(closest-side at 50% 52%, rgba(0,0,0,1) 18%, rgba(0,0,0,0.5) 52%, rgba(0,0,0,0) 92%)',
          }}
        >
          <img
            src={introOliveTreeFogSrc}
            alt=""
            aria-hidden="true"
            className={`w-full h-full object-cover object-center scale-[1.12] saturate-[0.55] ${
              isDarkSky ? 'opacity-65' : 'mix-blend-multiply opacity-85'
            }`}
          />
        </div>
        <svg
          viewBox="0 0 240 160"
          className="relative z-10 w-56 sm:w-64 h-36 sm:h-44"
          aria-hidden="true"
        >
          <circle
            cx="120"
            cy="80"
            r="64"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.25"
            opacity="0.88"
          />
          <circle
            cx="120"
            cy="80"
            r="52"
            fill="none"
            stroke={accentColor}
            strokeWidth="0.95"
            strokeDasharray="3 4"
            opacity="0.85"
          />
          <line x1="20" y1="112" x2="220" y2="112" stroke={strokeColor} strokeWidth="0.85" opacity="0.55" />
          <line x1="120" y1="8" x2="120" y2="152" stroke={accentColor} strokeWidth="0.8" opacity="0.45" />
          <path
            d="M84 112 L84 68 C84 48 100 34 120 34 C140 34 156 48 156 68 L156 112"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.25"
            opacity="0.72"
          />
          <circle cx="120" cy="80" r="3.5" fill={accentColor} />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative w-68 sm:w-80 h-40 sm:h-48 mx-auto flex items-center justify-center">
      <div
        aria-hidden="true"
        className="w-48 h-48 sm:w-52 sm:h-52 relative flex items-center justify-center"
        style={{
          background: isDarkSky
            ? 'radial-gradient(circle at 50% 50%, rgba(235, 224, 204, 0.2) 0%, rgba(36, 46, 68, 0.42) 42%, rgba(20, 26, 40, 0) 70%)'
            : 'radial-gradient(circle at 50% 50%, rgba(255, 253, 248, 0.82) 0%, rgba(233, 227, 216, 0.45) 42%, rgba(233, 227, 216, 0) 70%)',
        }}
      >
        <svg viewBox="0 0 240 240" className="w-40 h-40 sm:w-44 sm:h-44" aria-hidden="true">
          <circle
            cx="120"
            cy="120"
            r="102"
            fill="none"
            stroke={accentColor}
            strokeWidth="0.8"
            strokeDasharray="2 5"
            opacity="0.6"
          />
          <circle
            cx="120"
            cy="120"
            r="88"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.2"
            opacity="0.72"
          />
          <ellipse
            cx="120"
            cy="120"
            rx="44"
            ry="88"
            fill="none"
            stroke={accentColor}
            strokeWidth="0.75"
            opacity="0.45"
          />
          <ellipse
            cx="120"
            cy="120"
            rx="72"
            ry="88"
            fill="none"
            stroke={accentColor}
            strokeWidth="0.65"
            opacity="0.32"
          />
          <path
            d="M40 94 Q120 104 200 94 M33 120 L207 120 M40 146 Q120 136 200 146"
            fill="none"
            stroke={accentColor}
            strokeWidth="0.7"
            opacity="0.42"
          />
          <line x1="120" y1="32" x2="120" y2="208" stroke={accentColor} strokeWidth="0.7" opacity="0.42" />
          <line x1="120" y1="20" x2="120" y2="29" stroke={strokeColor} strokeWidth="1.2" opacity="0.65" />
          <line x1="120" y1="211" x2="120" y2="220" stroke={strokeColor} strokeWidth="1.2" opacity="0.65" />
          <line x1="20" y1="120" x2="29" y2="120" stroke={strokeColor} strokeWidth="1.2" opacity="0.65" />
          <line x1="211" y1="120" x2="220" y2="120" stroke={strokeColor} strokeWidth="1.2" opacity="0.65" />

          <path
            d="M48 92 C54 78, 70 72, 82 78 C88 81, 86 92, 80 99 C74 106, 86 116, 83 128 C78 139, 66 135, 62 121 C57 109, 44 102, 48 92 Z"
            fill={isDarkSky ? 'rgba(250, 248, 244, 0.14)' : 'rgba(139, 107, 56, 0.14)'}
            stroke={strokeColor}
            strokeWidth="1.05"
            opacity="0.82"
          />
          <path
            d="M102 72 C114 60, 144 58, 166 68 C178 74, 188 86, 182 99 C174 111, 162 108, 152 102 C142 96, 134 102, 122 100 C110 98, 96 86, 102 72 Z"
            fill={isDarkSky ? 'rgba(250, 248, 244, 0.16)' : 'rgba(139, 107, 56, 0.16)'}
            stroke={strokeColor}
            strokeWidth="1.05"
            opacity="0.86"
          />
          <path
            d="M111 111 C122 106, 138 110, 146 122 C152 134, 142 156, 131 164 C121 168, 114 148, 112 134 C110 123, 105 114, 111 111 Z"
            fill={isDarkSky ? 'rgba(250, 248, 244, 0.14)' : 'rgba(139, 107, 56, 0.14)'}
            stroke={strokeColor}
            strokeWidth="1.05"
            opacity="0.82"
          />
          <path
            d="M164 112 C176 110, 188 122, 186 134 C183 144, 170 144, 164 134 C159 125, 158 114, 164 112 Z"
            fill={isDarkSky ? 'rgba(250, 248, 244, 0.13)' : 'rgba(139, 107, 56, 0.13)'}
            stroke={strokeColor}
            strokeWidth="1"
            opacity="0.78"
          />

          <path
            d="M72 92 Q100 66 126 84 T174 96"
            fill="none"
            stroke="#9A4829"
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.88"
          />
          <path
            d="M126 84 Q138 106 132 128"
            fill="none"
            stroke="#9A4829"
            strokeWidth="1"
            strokeDasharray="2.5 3"
            opacity="0.75"
          />
          <circle cx="72" cy="92" r="3.6" fill="#9A4829" />
          <circle cx="126" cy="84" r="4.5" fill="#9A4829" />
          <circle cx="126" cy="84" r="8" fill="none" stroke="#9A4829" strokeWidth="0.8" opacity="0.55" />
          <circle cx="132" cy="128" r="3.6" fill="#9A4829" />
          <circle cx="174" cy="96" r="3.6" fill="#9A4829" />
        </svg>
      </div>
    </div>
  );
}

export function MuseumOpeningSequence({
  stage,
  atmospherePreset,
  reducedMotion,
  onAdvanceToArrival,
  onReturnToArrival,
  onStartPrologue,
  onBeginDissolve,
  onComplete,
}: MuseumOpeningSequenceProps) {
  const [glyphIdx, setGlyphIdx] = useState(0);
  const [beatIdx, setBeatIdx] = useState(0);
  const [dissolveBloom, setDissolveBloom] = useState(false);
  const [scrollLift, setScrollLift] = useState(0);

  const scrollAccumRef = useRef(0);
  const scrollCooldownRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const invertWheelPolarityRef = useRef(false);

  const palette = useMemo(
    () => resolveOpeningCloudPalette(atmospherePreset),
    [atmospherePreset]
  );

  const callbacksRef = useRef({
    onAdvanceToArrival,
    onReturnToArrival,
    onStartPrologue,
    onBeginDissolve,
    onComplete,
  });
  callbacksRef.current = {
    onAdvanceToArrival,
    onReturnToArrival,
    onStartPrologue,
    onBeginDissolve,
    onComplete,
  };

  // Stage 1: Clean limestone loader ('load [relic] ing')
  useEffect(() => {
    if (stage !== 'loading') return;
    if (reducedMotion) {
      callbacksRef.current.onAdvanceToArrival();
      return;
    }
    const glyphTimer = window.setInterval(() => {
      setGlyphIdx((i) => (i + 1) % LOADER_GLYPH_SEQUENCE.length);
    }, OPENING_TIMINGS_MS.loaderGlyphStepMs);
    const doneTimer = window.setTimeout(() => {
      callbacksRef.current.onAdvanceToArrival();
    }, OPENING_TIMINGS_MS.loaderTotalMs);
    return () => {
      window.clearInterval(glyphTimer);
      window.clearTimeout(doneTimer);
    };
  }, [stage, reducedMotion]);

  // Reset transient scroll accumulators on stage change
  useEffect(() => {
    scrollAccumRef.current = 0;
    setScrollLift(0);
    if (stage === 'arrival' || stage === 'loading') {
      invertWheelPolarityRef.current = false;
    }
  }, [stage, beatIdx]);

  // Stage 3: Prologue beats auto-advance reliably with comfortable reading cadence
  useEffect(() => {
    if (stage === 'loading' || stage === 'arrival' || stage === 'complete') {
      setBeatIdx(0);
      return;
    }
    if (stage !== 'prologue' || reducedMotion) return;
    const activeBeat = PROLOGUE_BEATS[beatIdx] ?? PROLOGUE_BEATS[0];
    const timer = window.setTimeout(() => {
      if (beatIdx < PROLOGUE_BEATS.length - 1) {
        setBeatIdx((idx) => stepPrologueBeatIndex(idx, 1));
      } else {
        callbacksRef.current.onBeginDissolve();
      }
    }, activeBeat.durationMs);
    return () => window.clearTimeout(timer);
  }, [stage, beatIdx, reducedMotion]);

  // Stage 4: Cloud-crest reveal -> warm alabaster cloud bloom -> reveal 3D sanctuary
  useEffect(() => {
    if (stage !== 'dissolve') {
      setDissolveBloom(false);
      return;
    }
    if (reducedMotion) {
      callbacksRef.current.onComplete();
      return;
    }
    const bloomTimer = window.setTimeout(() => setDissolveBloom(true), 760);
    const completeTimer = window.setTimeout(
      () => callbacksRef.current.onComplete(),
      OPENING_TIMINGS_MS.dissolveMs
    );
    return () => {
      window.clearTimeout(bloomTimer);
      window.clearTimeout(completeTimer);
    };
  }, [stage, reducedMotion]);

  const applyScrollDelta = (deltaY: number) => {
    const now = Date.now();
    if (now < scrollCooldownRef.current) return;

    const action = resolveOpeningScrollAction({
      stage,
      beatIdx,
      deltaY,
      currentAccum: scrollAccumRef.current,
      thresholdPx: 95,
      invertWheelPolarity: invertWheelPolarityRef.current,
    });
    scrollAccumRef.current = action.nextAccum;
    setScrollLift(action.scrollLift);

    if (action.type === 'none') return;

    scrollCooldownRef.current = now + 480;
    switch (action.type) {
      case 'enter-prologue':
        invertWheelPolarityRef.current = deltaY < 0;
        setBeatIdx(0);
        callbacksRef.current.onStartPrologue();
        break;
      case 'next-beat':
        setBeatIdx((idx) => stepPrologueBeatIndex(idx, 1));
        break;
      case 'prev-beat':
        setBeatIdx((idx) => stepPrologueBeatIndex(idx, -1));
        break;
      case 'back-to-arrival':
        (callbacksRef.current.onReturnToArrival ?? callbacksRef.current.onAdvanceToArrival)();
        break;
      case 'begin-dissolve':
        callbacksRef.current.onBeginDissolve();
        break;
    }
  };

  // Keyboard navigation inside intro (supports ArrowUp / ArrowDown / ArrowRight / ArrowLeft)
  useEffect(() => {
    if (stage === 'complete') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        callbacksRef.current.onComplete();
      } else if (stage === 'arrival' && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        callbacksRef.current.onStartPrologue();
      } else if (stage === 'prologue' && (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setBeatIdx((idx) => {
          if (idx < PROLOGUE_BEATS.length - 1) return idx + 1;
          callbacksRef.current.onBeginDissolve();
          return idx;
        });
      } else if (stage === 'prologue' && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
        e.preventDefault();
        if (beatIdx > 0) {
          setBeatIdx((idx) => stepPrologueBeatIndex(idx, -1));
        } else {
          (callbacksRef.current.onReturnToArrival ?? callbacksRef.current.onAdvanceToArrival)();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, beatIdx]);

  if (stage === 'complete') return null;

  const currentGlyph = LOADER_GLYPH_SEQUENCE[glyphIdx];
  const currentBeat = PROLOGUE_BEATS[beatIdx] ?? PROLOGUE_BEATS[0];
  const activePhaseKey = resolveOpeningPhaseKey(stage, beatIdx);
  const activeVignettes = getTransitionalVignettesForPhase(activePhaseKey);
  const ascentProgress = resolveOpeningAscentProgress(stage, beatIdx, scrollLift);

  const handleAdvanceBeat = () => {
    if (beatIdx < PROLOGUE_BEATS.length - 1) {
      setBeatIdx((idx) => stepPrologueBeatIndex(idx, 1));
    } else {
      callbacksRef.current.onBeginDissolve();
    }
  };

  const handleSelectChronologyStop = (stopId: OpeningChronologyStop['id']) => {
    if (stopId === 'arrival') {
      (callbacksRef.current.onReturnToArrival ?? callbacksRef.current.onAdvanceToArrival)();
      return;
    }
    if (stopId === 'dissolve') {
      callbacksRef.current.onBeginDissolve();
      return;
    }
    const targetIdx = PROLOGUE_BEATS.findIndex((b) => b.id === stopId);
    if (targetIdx >= 0) {
      setBeatIdx(targetIdx);
      callbacksRef.current.onStartPrologue();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="The Great War Museum opening sequence"
      data-testid="museum-opening-sequence"
      data-opening-stage={stage}
      data-opening-phase={activePhaseKey}
      data-ascent-progress={ascentProgress.toFixed(2)}
      onWheel={(e) => applyScrollDelta(e.deltaY)}
      onTouchStart={(e) => {
        touchStartYRef.current = e.touches[0]?.clientY ?? null;
      }}
      onTouchMove={(e) => {
        if (touchStartYRef.current === null) return;
        const currentY = e.touches[0]?.clientY;
        if (typeof currentY !== 'number') return;
        const delta = touchStartYRef.current - currentY;
        if (Math.abs(delta) > 12) {
          applyScrollDelta(delta);
          touchStartYRef.current = currentY;
        }
      }}
      onTouchEnd={() => {
        touchStartYRef.current = null;
      }}
      className="fixed inset-0 z-50 overflow-hidden select-none"
      style={{
        backgroundColor: stage === 'loading' ? '#EAE6DC' : palette.horizonColor,
      }}
    >
      <AnimatePresence mode="wait">
        {/* STAGE 1: Clean Limestone Loader ('load [relic] ing') */}
        {stage === 'loading' ? (
          <motion.div
            key="opening-loader-stage"
            initial={reducedMotion ? false : { opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.45, ease: SILKY_EASE }}
            className="absolute inset-0 flex flex-col items-center justify-between py-8 sm:py-10 px-6"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, #F6F3EC 0%, #EAE5DA 68%, #DFD9CC 100%)',
            }}
          >
            <div className="relative z-10 w-full max-w-[1380px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
              <div className="hidden sm:block sm:w-28" />
              <MuseumBrandBar title="The Great War Museum" className="shrink-0" />
              <div className="sm:w-28 flex justify-end shrink-0">
                <button
                  type="button"
                  data-testid="opening-skip-btn"
                  onClick={() => callbacksRef.current.onComplete()}
                  className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[#5B554D] hover:text-[#1B1A18] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Skip intro →
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3.5 sm:gap-5">
              <span className="font-sans text-4xl sm:text-5xl font-light tracking-[-0.03em] text-[#1E1A17]">
                load
              </span>
              <div
                className="w-12 h-12 sm:w-13 sm:h-13 bg-[#241F1C] text-[#EFE9DD] flex items-center justify-center shadow-md"
                style={{
                  clipPath:
                    'polygon(16% 0%, 84% 0%, 100% 16%, 100% 84%, 84% 100%, 16% 100%, 0% 84%, 0% 16%)',
                }}
              >
                <LoaderRelicGlyph glyph={currentGlyph} />
              </div>
              <span className="font-sans text-4xl sm:text-5xl font-light tracking-[-0.03em] text-[#1E1A17]">
                ing
              </span>
            </div>

            <div className="flex flex-col items-center gap-2 opacity-75">
              <div className="w-20 h-0.5 bg-[#241F1C]/65" />
              <div className="w-12 h-0.5 bg-[#3D6EF2]" />
            </div>
          </motion.div>
        ) : (
          /* STAGES 2, 3, 4: High-Craft Atmospheric Cloud Horizon & War-Museum Transitional Strata */
          <motion.div
            key="opening-sky-stage"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: SILKY_EASE }}
            className="absolute inset-0 overflow-hidden"
          >
            {/* GPU-Composited Photographic Cloud Horizon Layer + Counter-Drifting Volumetric Mist Strata */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{
                background: `linear-gradient(180deg, ${palette.zenithColor} 0%, ${palette.midSkyColor} 52%, ${palette.horizonColor} 100%)`,
              }}
            >
              <img
                src={stage === 'dissolve' ? introCrestSummitSrc : introCloudHorizonSrc}
                alt=""
                className={`w-full h-full object-cover object-center transition-all duration-1000 ease-out ${
                  palette.isDarkSky
                    ? 'opacity-55 brightness-[0.65] saturate-[0.75]'
                    : atmospherePreset === 'dawn'
                    ? 'opacity-90 sepia-[0.22] saturate-[1.12]'
                    : 'opacity-92 saturate-[0.78] contrast-[0.94]'
                }`}
                style={{
                  transform: `scale(${(1 + ascentProgress * 0.14).toFixed(3)}) translate3d(0, ${Math.round(
                    -ascentProgress * 22 - scrollLift * 14
                  )}px, 0)`,
                }}
              />

              {/* Volumetric Counter-Drifting Cloud Mist Banks */}
              <div
                className="animate-mist-drift-slow pointer-events-none absolute -inset-x-[12%] top-[8%] h-[65%]"
                style={{
                  background: `radial-gradient(ellipse 68% 48% at 28% 48%, ${palette.cloudCoreRgba} 0%, ${palette.cloudEdgeRgba} 55%, rgba(255,255,255,0) 76%)`,
                }}
              />
              <div
                className="animate-mist-drift-reverse pointer-events-none absolute -inset-x-[10%] top-[24%] h-[62%]"
                style={{
                  background: `radial-gradient(ellipse 62% 46% at 74% 52%, ${palette.cloudCoreRgba} 0%, ${palette.cloudEdgeRgba} 52%, rgba(255,255,255,0) 76%)`,
                }}
              />

              {/* Measured Atmospheric Scrim ensuring crisp text legibility across presets */}
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, ${palette.scrimTopRgba} 0%, ${palette.scrimMidRgba} 44%, ${palette.scrimBottomRgba} 86%, ${palette.horizonColor} 100%)`,
                }}
              />

              {/* Architectural Rotunda Vault & Brass Compass Elevation Wireframe drifting upward */}
              <svg
                viewBox="0 0 1200 720"
                preserveAspectRatio="xMidYMid slice"
                className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-700 ease-out"
                style={{
                  opacity: stage === 'arrival' ? 0.16 + scrollLift * 0.16 : 0.24,
                  transform: `translate3d(0, ${Math.round(32 - ascentProgress * 64 - scrollLift * 24)}px, 0) scale(${(
                    0.97 + ascentProgress * 0.08
                  ).toFixed(3)})`,
                }}
              >
                <g fill="none" stroke={palette.isDarkSky ? '#FFFFFF' : '#0B0B0B'}>
                  <path
                    d="M240 690 L240 340 C240 165 400 75 600 75 C800 75 960 165 960 340 L960 690"
                    strokeWidth="0.9"
                    opacity="0.65"
                  />
                  <path
                    d="M350 690 L350 370 C350 230 462 150 600 150 C738 150 850 230 850 370 L850 690"
                    strokeWidth="0.7"
                    strokeDasharray="4 6"
                    opacity="0.5"
                  />
                  <circle cx="600" cy="340" r="245" strokeWidth="0.65" opacity="0.35" />
                  <circle cx="600" cy="340" r="305" strokeWidth="0.65" strokeDasharray="2 8" opacity="0.35" />
                  <line x1="120" y1="340" x2="1080" y2="340" strokeWidth="0.55" opacity="0.28" />
                </g>
              </svg>

              {/* Drifting Foreground Cloud Mist Veil */}
              <div
                className="absolute inset-x-0 bottom-0 h-[44%] pointer-events-none"
                style={{
                  background: `linear-gradient(180deg, rgba(255,255,255,0) 0%, ${palette.mistBandRgba} 68%, ${palette.horizonColor} 100%)`,
                }}
              />
            </div>

            {/* Flanking Mist-Feathered War Museum Transitional Vignettes (Left & Right Depth Strata) */}
            <div
              aria-hidden="true"
              data-testid="opening-transitional-vignettes"
              className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePhaseKey}
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.42, ease: SILKY_EASE }}
                  className="fixed inset-0 pointer-events-none"
                >
                  {activeVignettes.map((vignette) => {
                    const isLeft = vignette.side === 'left';
                    const parallaxY = Math.round(
                      (isLeft ? -18 : -26) * scrollLift + (stage === 'dissolve' ? -20 : 0)
                    );
                    const imgSrc = RELIC_IMAGE_MAP[vignette.imageKey];
                    return (
                      <motion.div
                        key={vignette.id}
                        initial={
                          reducedMotion
                            ? false
                            : { opacity: 0, y: 26, x: isLeft ? -14 : 14, scale: 0.95 }
                        }
                        animate={{
                          opacity: stage === 'arrival' ? 0.44 + scrollLift * 0.36 : 0.88,
                          y: parallaxY,
                          x: 0,
                          scale: stage === 'dissolve' ? 1.03 : 0.96 + scrollLift * 0.05,
                        }}
                        exit={
                          reducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: -24, x: isLeft ? -10 : 10, scale: 1.02 }
                        }
                        transition={{ duration: 0.45, ease: SILKY_EASE }}
                        className={`hidden md:flex flex-col items-center fixed ${vignette.verticalOffsetClass} ${
                          isLeft ? 'left-5 lg:left-10' : 'right-6 lg:right-11'
                        } w-40 lg:w-52`}
                      >
                        <div
                          className="relative w-32 h-32 lg:w-42 lg:h-42 overflow-hidden"
                          style={{
                            WebkitMaskImage:
                              'radial-gradient(closest-side at 50% 50%, rgba(0,0,0,1) 34%, rgba(0,0,0,0.68) 68%, rgba(0,0,0,0) 98%)',
                            maskImage:
                              'radial-gradient(closest-side at 50% 50%, rgba(0,0,0,1) 34%, rgba(0,0,0,0.68) 68%, rgba(0,0,0,0) 98%)',
                          }}
                        >
                          <img
                            src={imgSrc}
                            alt=""
                            className={`w-full h-full object-cover object-center saturate-[0.78] contrast-[0.96] ${
                              palette.isDarkSky ? 'brightness-[0.82]' : 'brightness-[0.98]'
                            }`}
                          />
                        </div>
                        <div
                          className="mt-1.5 px-3 py-1 text-center max-w-[205px]"
                          style={{
                            color: palette.textColor,
                            background: palette.isDarkSky
                              ? 'radial-gradient(closest-side, rgba(16, 20, 30, 0.56) 0%, rgba(16, 20, 30, 0) 100%)'
                              : 'radial-gradient(closest-side, rgba(246, 243, 236, 0.72) 0%, rgba(246, 243, 236, 0) 100%)',
                          }}
                        >
                          <p
                            className="font-mono text-[9px] uppercase tracking-[0.18em] font-semibold"
                            style={{ color: palette.eyebrowColor }}
                          >
                            {vignette.accessionCode} · {vignette.yearRange}
                          </p>
                          <p className="font-serif text-[13px] lg:text-[14px] font-semibold leading-snug opacity-95 mt-0.5">
                            {vignette.label}
                          </p>
                          <p className="text-[10px] leading-snug opacity-80 mt-0.5 line-clamp-2">
                            {vignette.curatorNote}
                          </p>
                          <p className="font-mono text-[8px] uppercase tracking-[0.16em] opacity-65 mt-0.5">
                            {vignette.coordinates}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Lower-Right Interactive War Museum Chronology Elevation Rail */}
            <nav
              aria-label="Opening historical ascent stops"
              data-testid="opening-chronology-rail"
              className="hidden sm:flex flex-col items-end gap-2 fixed right-5 lg:right-8 bottom-12 z-20"
            >
              {OPENING_CHRONOLOGY_STOPS.map((stop) => {
                const active = activePhaseKey === stop.id;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => handleSelectChronologyStop(stop.id)}
                    className="group inline-flex items-center gap-2 text-right cursor-pointer"
                  >
                    <span
                      className={`font-mono text-[9px] uppercase tracking-[0.16em] transition-opacity ${
                        active ? 'opacity-100 font-semibold' : 'opacity-55 group-hover:opacity-90'
                      }`}
                      style={{ color: active ? palette.eyebrowColor : palette.textColor }}
                    >
                      {stop.yearLabel} · {stop.title}
                    </span>
                    <span
                      className={`h-2 rounded-full transition-all duration-300 ${
                        active
                          ? 'w-5 bg-[#3D6EF2]'
                          : palette.isDarkSky
                          ? 'w-1.5 bg-[#FAF8F4]/35 group-hover:bg-[#FAF8F4]/70'
                          : 'w-1.5 bg-[#1B1A18]/28 group-hover:bg-[#1B1A18]/65'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            {/* Subtle Lower Campaign Coordinates Telemetry Ribbon drifting with Scroll Progress */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 bottom-2.5 z-10 overflow-hidden hidden sm:flex justify-center"
            >
              <div
                className="flex items-center gap-6 font-mono text-[9px] uppercase tracking-[0.22em] transition-transform duration-700 ease-out"
                style={{
                  color: palette.eyebrowColor,
                  opacity: stage === 'dissolve' ? 0.25 : 0.62,
                  transform: `translate3d(${Math.round((0.5 - ascentProgress) * 90)}px, 0, 0)`,
                }}
              >
                <span>50°51′N FLANDERS</span>
                <span className="opacity-45">·</span>
                <span>50°00′N SOMME</span>
                <span className="opacity-45">·</span>
                <span>49°09′N VERDUN</span>
                <span className="opacity-45">·</span>
                <span>51°07′N DOVER STRAIT</span>
                <span className="opacity-45">·</span>
                <span>49°22′N ARROMANCHES</span>
              </div>
            </div>

            {/* Top Institutional Crest Header inside Opening Sky */}
            <header className="relative z-20 max-w-[1380px] mx-auto px-3.5 sm:px-10 pt-5 sm:pt-8 flex items-center justify-between gap-2 sm:gap-4">
              <div className="hidden sm:block sm:w-28" />

              <MuseumBrandBar title="The Great War Museum" className="shrink-0" />

              <div className="sm:w-28 flex justify-end shrink-0">
                <button
                  type="button"
                  data-testid="opening-skip-btn"
                  onClick={() => callbacksRef.current.onComplete()}
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-sm border font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.1em] sm:tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap ${
                    palette.isDarkSky
                      ? 'border-[#FAF8F4]/35 bg-[#1B1D21]/80 text-[#FAF8F4] hover:bg-[#FAF8F4] hover:text-[#1B1D21]'
                      : 'border-[#1B1A18]/25 bg-[#FAF8F4]/88 text-[#1B1A18] hover:bg-[#1B1A18] hover:text-[#FAF8F4]'
                  }`}
                >
                  Skip intro →
                </button>
              </div>
            </header>

            {/* Smooth Single-Channel Stage Transitions (No Ghosting Across Arrival / Prologue Beats / Dissolve) */}
            <AnimatePresence mode="wait">
              {/* STAGE 2: Atmospheric Cloud Arrival Landing ('Visit now') */}
              {stage === 'arrival' && (
                <motion.div
                  key="stage-arrival"
                  initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: Math.round(-scrollLift * 14) }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -18 }}
                  transition={{ duration: 0.48, ease: SILKY_EASE }}
                  className="relative z-10 h-[calc(100%-5.5rem)] flex flex-col items-center justify-end text-center px-6 pb-12 sm:pb-16"
                >
                  {/* Luminous Translucent Atmospheric Halo Ring */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none mb-auto mt-auto w-56 h-56 sm:w-72 sm:h-72 rounded-full flex items-center justify-center"
                    style={{
                      background: palette.isDarkSky
                        ? 'radial-gradient(circle, rgba(250,248,244,0.12) 0%, rgba(223,196,141,0.06) 48%, rgba(0,0,0,0) 74%)'
                        : 'radial-gradient(circle, rgba(255,255,255,0.72) 0%, rgba(255,251,244,0.34) 52%, rgba(255,255,255,0) 76%)',
                      border: palette.isDarkSky
                        ? '1px solid rgba(250,248,244,0.16)'
                        : '1px solid rgba(255,255,255,0.55)',
                    }}
                  >
                    <span
                      className="font-mono text-[10px] uppercase tracking-[0.28em] opacity-75"
                      style={{ color: palette.eyebrowColor }}
                    >
                      1914 — 1945
                    </span>
                  </div>

                  <p
                    className="font-mono text-[11px] uppercase tracking-[0.24em] font-semibold"
                    style={{ color: palette.eyebrowColor }}
                  >
                    Digital Sanctuary · Archive &amp; Rotunda
                  </p>

                  <h1
                    className="font-sans text-4xl sm:text-6xl lg:text-[66px] font-light tracking-[-0.03em] leading-[1.02] mt-2.5 max-w-3xl"
                    style={{ color: palette.textColor }}
                  >
                    The Great War{' '}
                    <em className="font-serif italic font-normal" style={{ color: palette.eyebrowColor }}>
                      Museum
                    </em>
                  </h1>

                  <p
                    className="text-sm sm:text-[15px] max-w-md mx-auto mt-3 leading-relaxed"
                    style={{ color: palette.subtextColor }}
                  >
                    Walk the limestone sanctuary rotunda, inspect surviving battlefield relics, and explore living history across 1914–1945.
                  </p>

                  <div className="mt-7 flex flex-col items-center gap-3">
                    <button
                      type="button"
                      data-testid="opening-visit-now-btn"
                      onClick={() => callbacksRef.current.onStartPrologue()}
                      className="group relative inline-flex items-center gap-5 pl-7 pr-2.5 py-2.5 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] border border-[#0B0B0B] hover:border-[#3D6EF2] font-journal-sans text-xs sm:text-[13px] uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Visit now</span>
                      <span className="w-8 h-8 rounded-none bg-[#FFFFFF] text-[#0B0B0B] flex items-center justify-center transition-colors group-hover:bg-[#0B0B0B] group-hover:text-[#FFFFFF]">
                        <ChevronRight
                          className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => callbacksRef.current.onComplete()}
                      className="font-sans text-xs tracking-wide underline underline-offset-4 cursor-pointer opacity-75 hover:opacity-100 transition-opacity"
                      style={{ color: palette.textColor }}
                    >
                      Enter courtyard directly
                    </button>

                    <div
                      className="mt-1 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] opacity-75"
                      style={{ color: palette.eyebrowColor }}
                    >
                      <ChevronsUp className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Scroll up to begin</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STAGE 3: Three-Beat Narrative Prologue */}
              {stage === 'prologue' && (
                <motion.div
                  key={`stage-prologue-${currentBeat.id}`}
                  initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: Math.round(-scrollLift * 10) }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -18 }}
                  transition={{ duration: 0.45, ease: SILKY_EASE }}
                  onClick={handleAdvanceBeat}
                  className="relative z-10 h-[calc(100%-5.5rem)] flex flex-col items-center justify-center text-center px-6 pb-8 cursor-pointer"
                >
                  <div className="w-full max-w-2xl flex flex-col items-center justify-center space-y-3.5">
                    <PrologueCenterpiece
                      engraving={currentBeat.engraving}
                      strokeColor={palette.textColor}
                      accentColor={palette.eyebrowColor}
                      isDarkSky={palette.isDarkSky}
                    />

                    {/* Mobile-only compact transitional specimen ribbon */}
                    <div className="flex md:hidden items-center justify-center gap-3">
                      {activeVignettes.map((v) => (
                        <span
                          key={v.id}
                          className="font-mono text-[9px] uppercase tracking-[0.14em] opacity-80"
                          style={{ color: palette.eyebrowColor }}
                        >
                          {v.accessionCode} · {v.label}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-center gap-3">
                      <span
                        className="font-serif italic text-base opacity-70"
                        style={{ color: palette.eyebrowColor }}
                      >
                        {currentBeat.chapterNumeral}.
                      </span>
                      <p
                        className="font-mono text-[11px] uppercase tracking-[0.22em] font-semibold"
                        style={{ color: palette.eyebrowColor }}
                      >
                        {currentBeat.eyebrow}
                      </p>
                    </div>

                    <h2
                      className="font-sans text-2xl sm:text-4xl lg:text-[42px] font-light tracking-[-0.02em] leading-[1.15] max-w-2xl"
                      style={{ color: palette.textColor }}
                    >
                      {currentBeat.headlineLead}
                      <em className="font-serif italic font-normal" style={{ color: palette.eyebrowColor }}>
                        {currentBeat.headlineEmphasis}
                      </em>
                    </h2>

                    <p
                      className="text-sm sm:text-[15px] max-w-xl mx-auto leading-relaxed"
                      style={{ color: palette.subtextColor }}
                    >
                      {currentBeat.subline}
                    </p>

                    <blockquote className="max-w-lg mx-auto mt-1 pt-2.5 border-t border-current/15 text-center">
                      <p
                        className="font-serif italic text-xs sm:text-[13.5px] leading-relaxed opacity-85"
                        style={{ color: palette.textColor }}
                      >
                        {currentBeat.archivalExcerpt}
                      </p>
                      <footer
                        className="font-mono text-[9.5px] uppercase tracking-[0.14em] mt-1 opacity-75"
                        style={{ color: palette.eyebrowColor }}
                      >
                        — {currentBeat.archivalAttribution}
                      </footer>
                    </blockquote>
                  </div>

                  <div
                    className="mt-6 flex items-center gap-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2" role="tablist" aria-label="Prologue chapters">
                      {PROLOGUE_BEATS.map((beat, idx) => {
                        const active = idx === beatIdx;
                        return (
                          <button
                            key={beat.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={`Prologue beat ${idx + 1}`}
                            onClick={() => setBeatIdx(idx)}
                            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                              active
                                ? 'w-8 bg-[#3D6EF2]'
                                : palette.isDarkSky
                                ? 'w-2 bg-[#FAF8F4]/40 hover:bg-[#FAF8F4]/70'
                                : 'w-2 bg-[#1B1A18]/30 hover:bg-[#1B1A18]/60'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      data-testid="opening-continue-btn"
                      onClick={handleAdvanceBeat}
                      className="inline-flex items-center gap-2 px-5 py-2 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] border border-[#0B0B0B] hover:border-[#3D6EF2] font-journal-sans text-[11px] uppercase tracking-[0.14em] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <span>
                        {beatIdx < PROLOGUE_BEATS.length - 1 ? 'Continue' : 'Enter Sanctuary'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#FFFFFF]" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* STAGE 4: Crest Summit Plunge & Cloud-Bloom Reveal */}
              {stage === 'dissolve' && (
                <motion.div
                  key="stage-dissolve"
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: SILKY_EASE }}
                  className="relative z-10 h-[calc(100%-5.5rem)] flex flex-col items-center justify-center px-6"
                >
                  <div
                    className={`px-7 py-4 rounded-none border transition-all duration-700 ${
                      palette.isDarkSky
                        ? 'bg-[#0B0B0B]/92 border-[#3D6EF2]/60 text-[#FFFFFF]'
                        : 'bg-[#FFFFFF]/95 border-[#0B0B0B] text-[#0B0B0B]'
                    } shadow-[0_18px_48px_rgba(11,11,11,0.18)] inline-flex items-center gap-4 ${
                      dissolveBloom ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
                    }`}
                  >
                    <span className="w-9 h-9 rounded-none bg-[#0B0B0B] text-[#3D6EF2] flex items-center justify-center">
                      <Landmark className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="text-left">
                      <p className="font-serif text-xl sm:text-2xl font-semibold tracking-tight leading-none">
                        The Great War{' '}
                        <em className="italic font-normal" style={{ color: palette.eyebrowColor }}>
                          Museum
                        </em>
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-75 mt-1">
                        Entering Sanctuary Courtyard
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Soft Luminous Alabaster Cloud-Burst Veil during Stage 4 finish */}
            <div
              aria-hidden="true"
              className={`pointer-events-none fixed inset-0 z-30 transition-opacity duration-700 ${
                stage === 'dissolve' && dissolveBloom ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ backgroundColor: palette.bloomBgColor }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
