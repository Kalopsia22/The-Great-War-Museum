import { useEffect } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Layers,
  Quote,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ArchivalWingHotspot } from '../../utils/atlasAuditoriumExhibits';

interface ArchivalHotspotPopupProps {
  hotspot: ArchivalWingHotspot;
  totalCount: number;
  cutawayActive: boolean;
  isSpeaking: boolean;
  contextualLink?: { label: string; route: string } | null;
  onToggleCutaway: () => void;
  onStep: (delta: -1 | 1) => void;
  onNarrate: (text: string) => void;
  onStopNarration: () => void;
  onNavigate: (route: string) => void;
  onClose: () => void;
}

const TIER_LABEL: Record<ArchivalWingHotspot['tier'], string> = {
  original: 'Original Fixture',
  restored: 'Restored Study',
  cgi: 'Cutaway Section',
};

export function ArchivalHotspotPopup({
  hotspot,
  totalCount,
  cutawayActive,
  isSpeaking,
  contextualLink,
  onToggleCutaway,
  onStep,
  onNarrate,
  onStopNarration,
  onNavigate,
  onClose,
}: ArchivalHotspotPopupProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onStep(1);
      } else if (e.key === 'ArrowLeft') {
        onStep(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onStep]);

  const activeLink = contextualLink ?? {
    label: hotspot.linkLabel,
    route: hotspot.linkRoute,
  };

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-label={`${hotspot.title} archival dossier popup`}
      data-testid="archival-hotspot-popup"
      data-hotspot-id={hotspot.id}
      data-scroll-panel="true"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      className="absolute top-[4.4rem] sm:top-[4.65rem] right-3 sm:right-5 z-30 w-[min(392px,calc(100vw-1.5rem))] max-h-[calc(100%-13.5rem)] sm:max-h-[calc(100%-14rem)] overflow-y-auto overscroll-contain touch-pan-y select-text journal-scrollbar rounded-none bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] shadow-[0_18px_46px_rgba(11,11,11,0.18)] p-4 sm:p-5 space-y-3"
    >
      {/* Top cobalt architectural accent rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none sticky -top-5 -mx-4 sm:-mx-5 h-[2px] bg-[#3D6EF2]"
      />

      {/* Header with catalogue ref, badge, title, and close */}
      <div className="flex items-start justify-between gap-2.5 pb-3 border-b border-[#0B0B0B]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold tabular-nums">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-none bg-[#0B0B0B] text-[#FFFFFF] font-semibold text-[10px]">
              {hotspot.number}
            </span>
            <span>{hotspot.catalogueRef}</span>
            <span className="text-[#0B0B0B]/40">·</span>
            <span className="text-[#555555]">{hotspot.era}</span>
          </div>
          <h3 className="font-journal-display text-[20px] sm:text-[22px] text-[#0B0B0B] leading-[1.16] mt-1.5">
            {hotspot.title}
          </h3>
          <p className="font-journal-sans text-[11px] text-[#555555] mt-0.5">{hotspot.subtitle}</p>
        </div>

        <button
          type="button"
          data-uiverse-raw="true"
          data-testid="archival-popup-close-btn"
          onClick={onClose}
          aria-label="Close archival hotspot popup"
          className="p-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Classification strip + Cutaway toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-journal-sans text-[9.5px] uppercase tracking-[0.14em] px-2 py-0.5 rounded-none bg-[#FAF9F7] border border-[#0B0B0B]/30 text-[#0B0B0B] font-medium tabular-nums">
          {TIER_LABEL[hotspot.tier]} · {hotspot.number} of {totalCount}
        </span>
        <button
          type="button"
          data-uiverse-raw="true"
          data-testid="archival-popup-cutaway-btn"
          onClick={onToggleCutaway}
          aria-pressed={cutawayActive}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-none font-journal-sans text-[10px] font-semibold uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
            cutawayActive
              ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
              : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
          }`}
        >
          <Layers className="w-3 h-3" aria-hidden="true" />
          <span>{cutawayActive ? 'Assemble' : 'Open Cutaway'}</span>
        </button>
      </div>

      {/* Historical Overview */}
      <p className="font-archival-serif text-[15px] text-[#1A1A1A] leading-[1.62]">
        {hotspot.overview}
      </p>

      {/* Primary Archival Quotation Slip */}
      <blockquote className="archival-testimony-sheet border border-[#0B0B0B] bg-[#FAF9F7] px-3.5 py-3 space-y-1.5">
        <div className="flex items-start gap-2">
          <Quote className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-archival-serif italic text-[15px] sm:text-[16px] text-[#0B0B0B] leading-snug">
            &ldquo;{hotspot.quote}&rdquo;
          </p>
        </div>
        <footer className="font-journal-sans text-[9.5px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold pl-5">
          — {hotspot.quoteAttribution}
        </footer>
      </blockquote>

      {/* Engineering / Conservation Note */}
      <div className="rounded-none bg-[#F6F8FC] border-l-2 border-[#3D6EF2] border-y border-r border-y-[#0B0B0B]/15 border-r-[#0B0B0B]/15 px-3 py-2.5 text-[12px] text-[#222222] leading-relaxed">
        <span className="block font-journal-sans text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-0.5">
          Conservation &amp; Engineering Note
        </span>
        <span className="font-archival-serif text-[13.5px]">{hotspot.technicalNote}</span>
      </div>

      {/* Archival Specification Table */}
      <dl className="divide-y divide-[#0B0B0B]/15 border-y border-[#0B0B0B] text-[11px] font-journal-sans">
        {hotspot.specs.map((spec) => (
          <div key={spec.label} className="py-1.5 flex items-baseline justify-between gap-3">
            <dt className="uppercase text-[9.5px] tracking-[0.12em] text-[#3D6EF2] font-semibold shrink-0">
              {spec.label}
            </dt>
            <dd className="text-right font-medium text-[#0B0B0B] tabular-nums">{spec.value}</dd>
          </div>
        ))}
      </dl>

      {/* Action Row: Narrate + Contextual Portal Link */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <button
          type="button"
          data-uiverse-raw="true"
          onClick={() =>
            isSpeaking
              ? onStopNarration()
              : onNarrate(`${hotspot.title}. ${hotspot.overview} ${hotspot.technicalNote}`)
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
        >
          {isSpeaking ? (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{isSpeaking ? 'Stop Audio' : 'Narrate Plate'}</span>
        </button>

        <button
          type="button"
          data-uiverse-raw="true"
          onClick={() => onNavigate(activeLink.route)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer"
        >
          <span>{activeLink.label}</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>

      {/* Footer Prev / Next Stepper */}
      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#0B0B0B]">
        <button
          type="button"
          data-uiverse-raw="true"
          data-testid="archival-popup-prev-btn"
          onClick={() => onStep(-1)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>
        <span className="font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#555555] tabular-nums">
          Pin {hotspot.number} / {totalCount}
        </span>
        <button
          type="button"
          data-uiverse-raw="true"
          data-testid="archival-popup-next-btn"
          onClick={() => onStep(1)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
