import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Map as MapIcon, Play } from 'lucide-react';
import type { BattleRecord, CampaignPhase, Theatre } from '../../data/types';
import { getBattleTacticalReplay } from '../../data/tacticalReplays';
import {
  computePhaseTrajectoryMetrics,
  getTheatreVisualStyle,
  toRomanNumeral,
} from '../../utils/dossierFormatter';
import { CampaignBattleMap } from './CampaignBattleMap';
import { BattleTacticalReplayOverlay } from './BattleTacticalReplayOverlay';

/**
 * Minimal architectural geometric wireframe monogram (Vita Journal aesthetic).
 */
export function DossierCompassSeal({
  label = 'ARCHIVE',
  size = 84,
  className = '',
}: {
  label?: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="10" y="10" width="100" height="100" stroke="#0B0B0B" strokeWidth="1" />
      <line x1="10" y1="42" x2="110" y2="42" stroke="#0B0B0B" strokeWidth="0.9" />
      <line x1="10" y1="42" x2="60" y2="110" stroke="#0B0B0B" strokeWidth="0.9" />
      <line x1="110" y1="42" x2="60" y2="110" stroke="#0B0B0B" strokeWidth="0.9" />
      <circle cx="60" cy="76" r="22" stroke="#0B0B0B" strokeWidth="0.75" />
      <circle cx="60" cy="76" r="3" fill="#3D6EF2" />
      <text
        x="60"
        y="30"
        textAnchor="middle"
        fill="#0B0B0B"
        fontSize={label.length > 10 ? '7.6' : '9'}
        fontWeight="600"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        letterSpacing="1"
      >
        {label.slice(0, 14).toUpperCase()}
      </text>
    </svg>
  );
}

/**
 * Stark horizontal 1px hairline rule with uppercase architectural sans section marker.
 */
export function DossierOrnamentalRule({
  folioLabel,
  className = '',
}: {
  folioLabel?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-4 ${className}`} aria-hidden={!folioLabel}>
      <div className="h-px flex-1 bg-[#0B0B0B]" />
      {folioLabel && (
        <span className="font-journal-sans text-[10.5px] uppercase tracking-[0.18em] text-[#0B0B0B] font-medium shrink-0">
          {folioLabel}
        </span>
      )}
      <div className="h-px flex-1 bg-[#0B0B0B]" />
    </div>
  );
}

/**
 * Minimal geometric hairline emblem per war theatre.
 */
export function DossierTheatreEmblem({
  theatre,
  className = '',
}: {
  theatre: Theatre;
  className?: string;
}) {
  const style = getTheatreVisualStyle(theatre);

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="2" width="20" height="20" stroke="#0B0B0B" strokeWidth="1" />
      {style.motif === 'maritime' && (
        <path
          d="M6 14 C8 12, 10 16, 12 14 C14 12, 16 16, 18 14 M12 6 V12 M9 9 H15"
          stroke="#0B0B0B"
          strokeWidth="1.1"
          strokeLinecap="square"
        />
      )}
      {style.motif === 'alpine' && (
        <path
          d="M5 16 L10 8 L13.5 13 L15.5 10 L19 16 Z"
          stroke="#0B0B0B"
          strokeWidth="1.1"
          strokeLinejoin="miter"
        />
      )}
      {style.motif === 'desert' && (
        <path
          d="M5 15 Q9 10 13 14 T19 13 M12 6 V9"
          stroke="#0B0B0B"
          strokeWidth="1.1"
        />
      )}
      {style.motif === 'pacific' && (
        <path
          d="M6 12 H18 M12 6 V18 M8 8 L16 16 M16 8 L8 16"
          stroke="#0B0B0B"
          strokeWidth="1"
        />
      )}
      {(style.motif === 'trench' || style.motif === 'steppe' || style.motif === 'aerial') && (
        <path
          d="M6 14 H9 V10 H15 V14 H18 M12 6 V10"
          stroke="#0B0B0B"
          strokeWidth="1.1"
        />
      )}
    </svg>
  );
}

/**
 * Centered editorial pull-quote block modeled directly on Vita Architecture Journal's
 * stark hairline quote tile with oversized ultra-light serif typography.
 */
export function DossierPullQuote({
  eyebrow,
  quote,
  attribution,
  className = '',
}: {
  eyebrow: string;
  quote: string;
  attribution?: string;
  className?: string;
}) {
  return (
    <blockquote
      className={`relative py-10 px-6 sm:px-12 bg-[#FFFFFF] border border-[#0B0B0B] text-center ${className}`}
    >
      <span className="block font-journal-sans text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold mb-4">
        {eyebrow}
      </span>
      <p className="font-journal-display text-2xl sm:text-[2.15rem] text-[#000000] leading-[1.2] max-w-3xl mx-auto">
        &ldquo;{quote}&rdquo;
      </p>
      {attribution && (
        <footer className="mt-5 font-journal-sans text-[11px] uppercase tracking-[0.14em] text-[#555555]">
          — {attribution}
        </footer>
      )}
    </blockquote>
  );
}

export interface DossierChapterItem {
  id: string;
  numeral: string;
  label: string;
}

/**
 * Sticky pure-white architectural chapter bar with razor-thin cobalt reading progress rule.
 */
export function DossierChapterRail({
  chapters,
  folioCode,
}: {
  chapters: DossierChapterItem[];
  folioCode: string;
}) {
  const [scrollRatio, setScrollRatio] = useState(0);
  const [activeId, setActiveId] = useState<string>(chapters[0]?.id ?? '');

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.max(0, Math.min(1, window.scrollY / docHeight)) : 0;
      setScrollRatio(ratio);

      for (let i = chapters.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(chapters[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 180) {
            setActiveId(chapters[i].id);
            break;
          }
        }
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [chapters]);

  return (
    <nav
      aria-label="Dossier exhibition chapters"
      className="sticky top-16 z-30 bg-[#FFFFFF]/96 backdrop-blur-xs border-b border-[#0B0B0B]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-12 flex items-center justify-between gap-4 overflow-x-auto">
        <span className="font-journal-sans text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] font-semibold shrink-0 hidden md:inline">
          {folioCode}
        </span>

        <div className="flex items-center gap-6 shrink-0 font-journal-sans">
          {chapters.map((ch) => {
            const active = ch.id === activeId;
            return (
              <a
                key={ch.id}
                href={`#${ch.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  const target = document.getElementById(ch.id);
                  if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    setActiveId(ch.id);
                  }
                }}
                className={`inline-flex items-baseline gap-1.5 py-3 text-[12px] whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'text-[#000000] border-[#000000] font-semibold'
                    : 'text-[#555555] border-transparent hover:text-[#000000]'
                }`}
              >
                <span className="text-[#3D6EF2] text-[10.5px] tabular-nums">{ch.numeral}</span>
                <span>{ch.label}</span>
              </a>
            );
          })}
        </div>

        <span className="font-journal-sans text-[11px] text-[#3D6EF2] font-medium tabular-nums shrink-0 hidden sm:inline">
          {Math.round(scrollRatio * 100)}%
        </span>
      </div>
      {/* Reading depth progress hairline */}
      <div className="h-[2px] w-full bg-[#ECECEC]">
        <div
          className="h-full bg-[#3D6EF2] transition-[width] duration-150"
          style={{ width: `${Math.round(scrollRatio * 100)}%` }}
        />
      </div>
    </nav>
  );
}

/**
 * Architectural Operational Phase Plate housing the interactive CampaignBattleMap
 * and toggleable animated BattleTacticalReplayOverlay.
 */
export function DossierTacticalPlate({
  battle,
  battleTitle,
  battleYear,
  phases,
  activePhaseIndex,
  onSelectPhase,
  onOpenAtlas,
}: {
  battle?: BattleRecord;
  battleTitle: string;
  battleYear?: number;
  phases: CampaignPhase[];
  activePhaseIndex: number;
  onSelectPhase: (index: number) => void;
  onOpenAtlas?: (lng: number, lat: number, year?: number) => void;
}) {
  const [plateMode, setPlateMode] = useState<'map' | 'replay'>('map');
  const [replayExpanded, setReplayExpanded] = useState(false);

  const trajectory = computePhaseTrajectoryMetrics(phases);
  const activePhase = phases[activePhaseIndex] ?? phases[0];

  const replay = useMemo(
    () =>
      getBattleTacticalReplay(
        battle ?? {
          id: battleTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title: battleTitle,
          theatre: 'Operational Theatre',
          period: battleYear && battleYear >= 1939 ? 'ww2' : 'ww1',
          participatingNations: ['Allied Forces', 'Opposing Forces'],
          formations: ['Main Force', 'Flank Corps', 'Opposing Army'],
          phases,
        }
      ),
    [battle, battleTitle, battleYear, phases]
  );

  // Return to map cleanly when switching battles if user wasn't explicitly inspecting replay
  useEffect(() => {
    setReplayExpanded(false);
  }, [battle?.id, battleTitle]);

  return (
    <section
      id="dossier-phases"
      className="scroll-mt-32 relative bg-[#FFFFFF] border border-[#0B0B0B] p-6 sm:p-9"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#0B0B0B]">
        <div>
          <p className="font-journal-sans text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
            Plate II — Cartographic Phase Reconstruction
          </p>
          <h2 className="mt-1.5 font-journal-display text-3xl sm:text-[2.4rem] leading-[1.08] text-[#000000]">
            Operational Movements ({phases.length} Stages)
          </h2>
        </div>

        {/* Clean Rectilinear View Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex border border-[#0B0B0B]" role="tablist" aria-label="Tactical plate display mode">
            <button
              type="button"
              role="tab"
              aria-selected={plateMode === 'map'}
              data-uiverse-raw="true"
              onClick={() => setPlateMode('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10.5px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer ${
                plateMode === 'map'
                  ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F5F7FC]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Map Plate</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={plateMode === 'replay'}
              data-uiverse-raw="true"
              onClick={() => setPlateMode('replay')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10.5px] uppercase tracking-[0.12em] font-semibold border-l border-[#0B0B0B] transition-colors cursor-pointer ${
                plateMode === 'replay'
                  ? 'bg-[#3D6EF2] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F5F7FC]'
              }`}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tactical Replay</span>
            </button>
          </div>
          <div className="hidden xl:block font-journal-sans text-[11px] uppercase tracking-[0.1em] text-[#555555] tabular-nums">
            Verification:{' '}
            <span className="text-[#0B0B0B] font-semibold">
              {activePhase?.certainty ?? 'documented'}
            </span>
          </div>
        </div>
      </div>

      {/* Hairline-divided stage selector strip */}
      <div className="mt-6 border border-[#0B0B0B] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#0B0B0B]">
        {phases.map((phase, idx) => {
          const active = idx === activePhaseIndex;
          return (
            <button
              key={phase.phaseNumber}
              type="button"
              data-uiverse-raw="true"
              onClick={() => onSelectPhase(idx)}
              className={`text-left px-4 py-4 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F5F7FC]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2 font-journal-sans text-[10.5px] uppercase tracking-[0.12em] tabular-nums">
                <span className={active ? 'text-[#5E8CFF] font-semibold' : 'text-[#3D6EF2] font-semibold'}>
                  Stage {toRomanNumeral(phase.phaseNumber)}
                </span>
                <span className={active ? 'text-[#A0A6B2]' : 'text-[#666666]'}>
                  {trajectory.points[idx]?.bearingLabel}
                </span>
              </div>
              <p
                className={`mt-1.5 font-journal-display text-[20px] leading-tight line-clamp-1 ${
                  active ? 'text-[#FFFFFF]' : 'text-[#000000]'
                }`}
              >
                {phase.title}
              </p>
              <p
                className={`mt-1 font-journal-sans text-[11px] tabular-nums ${
                  active ? 'text-[#C8CDD8]' : 'text-[#555555]'
                }`}
              >
                {phase.dateRange}
              </p>
            </button>
          );
        })}
      </div>

      {/* Real Interactive Geographic Campaign Map OR Animated Tactical Replay Overlay */}
      {activePhase && (
        <div className="mt-6 space-y-6">
          {plateMode === 'map' ? (
            <div className="relative">
              <CampaignBattleMap
                battleTitle={battleTitle}
                battleYear={battleYear}
                phases={phases}
                activePhaseIndex={activePhaseIndex}
                onSelectPhase={onSelectPhase}
                onOpenAtlas={onOpenAtlas}
              />
              {/* Floating quick-launch overlay trigger */}
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setReplayExpanded(true)}
                className="absolute top-3 right-12 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3D6EF2] text-[#FFFFFF] hover:bg-[#0B0B0B] border border-[#0B0B0B] font-journal-sans text-[10.5px] uppercase tracking-[0.1em] font-semibold cursor-pointer transition-colors"
              >
                <Play className="w-3 h-3" aria-hidden="true" />
                <span>Replay Overlay</span>
              </button>
            </div>
          ) : (
            <BattleTacticalReplayOverlay
              replay={replay}
              activePhaseIndex={activePhaseIndex}
              onSelectPhase={onSelectPhase}
              onToggleExpand={() => setReplayExpanded(true)}
            />
          )}

          <div className="pt-5 border-t border-[#D4D4D4]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePhase.phaseNumber}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <div className="flex flex-wrap items-center gap-3 font-journal-sans text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold tabular-nums">
                  <span>Phase {toRomanNumeral(activePhase.phaseNumber)}</span>
                  <span aria-hidden="true">—</span>
                  <span>{activePhase.dateRange}</span>
                </div>
                <h3 className="mt-2 font-journal-display text-3xl text-[#000000] leading-[1.12]">
                  {activePhase.title}
                </h3>
                <p className="mt-3 font-journal-sans text-[15px] text-[#1A1A1A] leading-[1.65] max-w-prose">
                  {activePhase.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Fullscreen Tactical Replay Modal Overlay */}
      {replayExpanded && (
        <BattleTacticalReplayOverlay
          replay={replay}
          activePhaseIndex={activePhaseIndex}
          onSelectPhase={onSelectPhase}
          isExpanded
          onToggleExpand={() => setReplayExpanded(false)}
        />
      )}
    </section>
  );
}
