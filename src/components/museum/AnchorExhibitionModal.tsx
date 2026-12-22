import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Box,
  Calendar,
  Compass,
  FileText,
  FlaskConical,
  GraduationCap,
  Layers,
  Maximize2,
  MessageSquareQuote,
  Minimize2,
  Radio,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ARTEFACT_FORENSICS,
  COMPLETE_ANCHOR_EXHIBITION,
  type ForensicLayerFilter,
} from '../../data/featuredExhibition';
import { getArtefactMetallurgy, sumElementPercentages } from '../../data/metallurgyData';
import { ARTEFACTS } from '../../data/museumAndArchive';
import { SOURCE_MAP } from '../../data/sources';
import { BATTLE_MAP } from '../../data/battles';
import { ArchivalImage } from '../ArchivalImage';
import { DossierCompassSeal, DossierOrnamentalRule } from '../dossier/DossierArtElements';
import { useMuseumExperience } from '../../context/MuseumExperienceContext';
import { translate } from '../../utils/i18n';
import type { SpatialDossierTabId } from '../../utils/museumOpening';
import type { InspectorTabId } from './ArtifactInspectorModal';

type ExhibitionTabId = 'chapters' | 'assays' | 'testimonies';

interface AnchorExhibitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInspectArtefactIn3D: (artefactId: string, layer?: ForensicLayerFilter) => void;
  onJumpToGallery: (galleryId: string) => void;
  onNavigate: (route: string) => void;
  onOpenDossierTab?: (tab: SpatialDossierTabId, artefactId?: string) => void;
  onOpenInspector?: (artefactId: string, initialTab: InspectorTabId) => void;
  savedArtefactIds?: string[];
  onToggleSaveArtefact?: (artefactId: string) => void;
}

const EXHIBITION_TABS: readonly { id: ExhibitionTabId; label: string }[] = [
  { id: 'chapters', label: 'Curated Chapters' },
  { id: 'assays', label: 'Assays & Forensics' },
  { id: 'testimonies', label: 'Testimonies & Sources' },
] as const;

export function AnchorExhibitionModal({
  isOpen,
  onClose,
  onInspectArtefactIn3D,
  onJumpToGallery,
  onNavigate,
  onOpenDossierTab,
  onOpenInspector,
  savedArtefactIds = [],
  onToggleSaveArtefact,
}: AnchorExhibitionModalProps) {
  const { language, isSpeaking, speakNarration, stopNarration } = useMuseumExperience();
  const [activeTab, setActiveTab] = useState<ExhibitionTabId>('chapters');
  const [isExpanded, setIsExpanded] = useState(false);
  const [revealedPromptIdx, setRevealedPromptIdx] = useState<number | null>(0);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const exhibition = COMPLETE_ANCHOR_EXHIBITION;

  const exhibitionArtefacts = useMemo(() => {
    const seen = new Set<string>();
    return exhibition.chapters
      .map((ch) => {
        if (seen.has(ch.linkedArtefactId)) return null;
        seen.add(ch.linkedArtefactId);
        const artefact = ARTEFACTS.find((a) => a.id === ch.linkedArtefactId);
        if (!artefact) return null;
        const forensics =
          artefact.model3DType !== 'none' ? ARTEFACT_FORENSICS[artefact.model3DType] : null;
        const metallurgy = getArtefactMetallurgy(artefact.model3DType);
        return { chapter: ch, artefact, forensics, metallurgy };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [exhibition]);

  const handleOpenAssay = (artefactId: string, tab: InspectorTabId = 'metallurgy') => {
    if (onOpenInspector) {
      onClose();
      onOpenInspector(artefactId, tab);
      return;
    }
    onClose();
    onInspectArtefactIn3D(artefactId, 'cgi');
  };

  const handleOpenDossier = (tab: SpatialDossierTabId, artefactId?: string) => {
    if (onOpenDossierTab) {
      onClose();
      onOpenDossierTab(tab, artefactId);
      return;
    }
    onClose();
    if (artefactId) {
      onInspectArtefactIn3D(artefactId, 'all');
    } else {
      onNavigate(`/museum?dossier=${tab}`);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={exhibition.title}
          data-testid="anchor-exhibition-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className={`fixed inset-0 z-50 bg-[#0B0B0B]/55 backdrop-blur-sm flex items-center justify-center ${
            isExpanded ? 'p-0' : 'p-2.5 sm:p-5 lg:p-8'
          }`}
        >
          <motion.div
            data-expanded={isExpanded ? 'true' : 'false'}
            initial={{ opacity: 0, scale: 0.985, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: 8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className={`relative bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B] flex flex-col overflow-hidden transition-all duration-200 ${
              isExpanded
                ? 'w-full h-full max-w-none max-h-none border-0'
                : 'w-full max-w-[1380px] h-[min(92vh,900px)] border'
            }`}
          >
            {/* Unified top cobalt accent hairline (matches MuseumDossiersModal & ArtifactInspectorModal) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2] z-20"
            />

            {/* Minimal Architectural Header Bar */}
            <header className="shrink-0 bg-[#FFFFFF] text-[#0B0B0B] border-b border-[#0B0B0B] px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-5 min-w-0">
                <span className="font-journal-display text-2xl leading-none tracking-[-0.02em] text-[#000000] shrink-0">
                  EXHIBITION
                </span>
                <div
                  role="tablist"
                  aria-label="Exhibition dossier sections"
                  className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1.5 max-w-full font-journal-sans"
                >
                  {EXHIBITION_TABS.map((tab, idx) => {
                    const selected = activeTab === tab.id;
                    return (
                      <span key={tab.id} className="inline-flex items-center shrink-0">
                        <button
                          type="button"
                          role="tab"
                          data-uiverse-raw="true"
                          aria-selected={selected}
                          data-testid={`exhibition-tab-${tab.id}`}
                          onClick={() => setActiveTab(tab.id)}
                          className={`pb-0.5 text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                            selected
                              ? 'text-[#000000] font-semibold underline underline-offset-4 decoration-1 decoration-[#3D6EF2]'
                              : 'text-[#555555] hover:text-[#000000]'
                          }`}
                        >
                          {tab.label}
                        </button>
                        {idx < EXHIBITION_TABS.length - 1 && (
                          <span aria-hidden="true" className="ml-0.5 text-[#9A9A9A]">
                            ,
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="exhibition-expand-toggle"
                  aria-pressed={isExpanded}
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-label={isExpanded ? 'Restore exhibition size' : 'Expand exhibition to fullscreen'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-journal-sans text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer shrink-0 ${
                    isExpanded
                      ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                  }`}
                >
                  {isExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{isExpanded ? 'Restore' : 'Expand'}</span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="exhibition-close-btn"
                  onClick={onClose}
                  aria-label="Close Featured Exhibition"
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer shrink-0"
                >
                  <span>Close</span>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Scrollable Body Locked Inside Modal */}
            <div className="flex-1 overflow-y-auto bg-[#FFFFFF]">
              {/* Exhibition Masthead & Direct Dossier / Assay Bridge */}
              <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
                <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-8 lg:py-10">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-9 space-y-3">
                      <p className="font-journal-sans text-[11px] uppercase tracking-[0.18em] text-[#1D4ED8] font-semibold">
                        {exhibition.eyebrow} · {exhibition.periodLabel}
                      </p>
                      <h2 className="font-journal-display text-3xl sm:text-5xl lg:text-[3.35rem] leading-[1.03] text-[#0B0B0B]">
                        {exhibition.title}
                      </h2>
                      <p className="font-archival-serif text-[17.5px] sm:text-[19px] text-[#333333] max-w-3xl leading-[1.65]">
                        {exhibition.curatorialPremise}
                      </p>

                      {/* Primary Flat Rectilinear Action Strip */}
                      <div className="pt-3 flex flex-wrap items-center gap-2.5 font-journal-sans">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => {
                            if (isSpeaking) {
                              stopNarration();
                            } else {
                              speakNarration(
                                `${exhibition.title}. ${exhibition.curatorialPremise}`
                              );
                            }
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] text-[11px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                        >
                          {isSpeaking ? (
                            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {isSpeaking
                              ? translate(language, 'stopNarration')
                              : translate(language, 'audioNarration')}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => handleOpenAssay('art-brodie-helmet', 'metallurgy')}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[11px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                        >
                          <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Brodie XRF Assay</span>
                        </button>

                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => {
                            onClose();
                            onInspectArtefactIn3D('art-brodie-helmet', 'cgi');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[11px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                        >
                          <Box className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Inspect Hero Object in Forensic CGI</span>
                        </button>
                      </div>
                    </div>

                    <div className="hidden lg:flex lg:col-span-3 justify-end">
                      <div className="border border-[#0B0B0B] bg-[#FFFFFF] p-2">
                        <DossierCompassSeal label="EXHIBITION" size={88} />
                      </div>
                    </div>
                  </div>

                  {/* Direct Cross-Links Into Museum Dossiers Modal */}
                  <div className="mt-7 pt-5 border-t border-[#0B0B0B]/15 flex flex-wrap items-center justify-between gap-3 font-journal-sans">
                    <span className="text-[10.5px] uppercase tracking-[0.16em] text-[#555555] font-semibold">
                      Integrated Museum Dossiers &amp; Assays
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => handleOpenDossier('holdings', 'art-brodie-helmet')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Holdings Dossier</span>
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => handleOpenDossier('trench')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                      >
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Trench Cross-Section</span>
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => handleOpenDossier('radio')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                      >
                        <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Wartime Radio Dossier</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* TAB 1: Curated Exhibition Chapters + Inline Assay & Dossier Links */}
              {activeTab === 'chapters' && (
                <section
                  aria-label="Curated exhibition chapters"
                  className="max-w-[1320px] mx-auto px-5 sm:px-8 py-9 space-y-8"
                >
                  {exhibition.chapters.map((chapter) => {
                    const battle = BATTLE_MAP[chapter.linkedBattleId];
                    const artefact = ARTEFACTS.find((a) => a.id === chapter.linkedArtefactId);
                    const forensics =
                      artefact && artefact.model3DType !== 'none'
                        ? ARTEFACT_FORENSICS[artefact.model3DType]
                        : null;
                    const metallurgy = artefact ? getArtefactMetallurgy(artefact.model3DType) : null;
                    const isSaved = artefact ? savedArtefactIds.includes(artefact.id) : false;

                    return (
                      <article
                        key={chapter.id}
                        className="bg-[#FFFFFF] border border-[#0B0B0B] p-5 sm:p-7 space-y-6"
                      >
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                          <div className="lg:col-span-5">
                            <ArchivalImage
                              assetKey={chapter.imageKey}
                              aspectClass="aspect-[16/10]"
                              frameClassName="border border-[#0B0B0B] bg-[#F4F4F4]"
                              captionOverride={chapter.imageCaption}
                            />
                          </div>

                          <div className="lg:col-span-7 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 font-journal-sans text-[10.5px] uppercase tracking-[0.16em]">
                              <span className="text-[#1D4ED8] font-semibold">{chapter.actLabel}</span>
                              <span className="text-[#555555] tabular-nums">{chapter.yearSpan}</span>
                            </div>

                            <h3 className="font-journal-display text-2xl sm:text-[2.1rem] leading-[1.08] text-[#0B0B0B]">
                              {chapter.title}
                            </h3>

                            <p className="font-archival-serif text-[17.5px] text-[#222222] leading-[1.68]">
                              {chapter.narrative}
                            </p>

                            <div className="bg-[#F7F9FC] border-l-2 border-[#3D6EF2] px-4 py-3 text-[13px] text-[#1A1A1A] leading-relaxed">
                              <strong className="font-journal-sans text-[10.5px] uppercase tracking-[0.14em] text-[#1D4ED8] mr-2">
                                Forensic Inspection Cue
                              </strong>
                              {chapter.curatorialFocus}
                            </div>

                            {/* Integrated Assay / Dossier / Research Actions */}
                            <div className="pt-1 flex flex-wrap items-center gap-2 font-journal-sans text-[11px]">
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => handleOpenAssay(chapter.linkedArtefactId, 'metallurgy')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] uppercase tracking-[0.1em] font-semibold cursor-pointer transition-colors"
                              >
                                <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Open Assay</span>
                              </button>

                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => handleOpenDossier('holdings', chapter.linkedArtefactId)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] uppercase tracking-[0.1em] font-semibold cursor-pointer transition-colors"
                              >
                                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Archival Dossier</span>
                              </button>

                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => {
                                  onClose();
                                  onInspectArtefactIn3D(chapter.linkedArtefactId, 'cgi');
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#1D4ED8] hover:text-[#1D4ED8] uppercase tracking-[0.1em] font-semibold cursor-pointer transition-colors"
                              >
                                <Box className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>3D CGI Layer</span>
                              </button>

                              {artefact && onToggleSaveArtefact && (
                                <button
                                  type="button"
                                  data-uiverse-raw="true"
                                  onClick={() => onToggleSaveArtefact(artefact.id)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 border uppercase tracking-[0.1em] font-semibold cursor-pointer transition-colors ${
                                    isSaved
                                      ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                      : 'bg-[#FFFFFF] border-[#0B0B0B]/35 text-[#0B0B0B] hover:border-[#0B0B0B]'
                                  }`}
                                >
                                  <Bookmark className="w-3 h-3" aria-hidden="true" />
                                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Inline Linked Specimen Assay Bar + Archive Cross-Links */}
                        <div className="pt-4 border-t border-[#0B0B0B]/15 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                          {artefact && metallurgy && forensics && (
                            <div className="lg:col-span-7 flex flex-col gap-2">
                              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11px] font-journal-sans">
                                <span className="font-semibold text-[#0B0B0B] uppercase tracking-[0.1em]">
                                  {artefact.name} — {metallurgy.alloyDesignation}
                                </span>
                                <span className="text-[#1D4ED8] font-semibold tabular-nums">
                                  Confidence {forensics.confidencePercent}%
                                </span>
                              </div>
                              <div className="h-2 w-full flex border border-[#0B0B0B]/20 overflow-hidden bg-[#F4F4F4]">
                                {metallurgy.elements.map((el) => (
                                  <div
                                    key={el.symbol}
                                    title={`${el.name} (${el.symbol}): ${el.percent}%`}
                                    style={{ width: `${el.percent}%`, backgroundColor: el.color }}
                                    className="h-full"
                                  />
                                ))}
                              </div>
                              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-journal-sans text-[#555555] tabular-nums">
                                {metallurgy.elements.map((el) => (
                                  <span key={el.symbol}>
                                    <strong className="text-[#0B0B0B]">{el.symbol}</strong> {el.percent}%
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="lg:col-span-5 flex flex-wrap lg:justify-end items-center gap-x-4 gap-y-2 text-[11px] font-journal-sans">
                            {battle && (
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => {
                                  onClose();
                                  onNavigate(`/battles/${chapter.linkedBattleId}`);
                                }}
                                className="inline-flex items-center gap-1 text-[#0B0B0B] hover:text-[#1D4ED8] underline underline-offset-4 cursor-pointer"
                              >
                                <span>{battle.title}</span>
                                <ArrowRight className="w-3 h-3" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => {
                                onClose();
                                onNavigate(`/timeline?event=${chapter.linkedEventId}`);
                              }}
                              className="inline-flex items-center gap-1 text-[#555555] hover:text-[#0B0B0B] cursor-pointer"
                            >
                              <Calendar className="w-3 h-3" aria-hidden="true" />
                              <span>Timeline</span>
                            </button>
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => {
                                onClose();
                                onNavigate(`/atlas?year=${chapter.atlasFocusYear}`);
                              }}
                              className="inline-flex items-center gap-1 text-[#555555] hover:text-[#0B0B0B] cursor-pointer"
                            >
                              <Compass className="w-3 h-3" aria-hidden="true" />
                              <span>Atlas {chapter.atlasFocusYear}</span>
                            </button>
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => {
                                onClose();
                                onNavigate(`/documents?doc=${chapter.linkedDocumentId}`);
                              }}
                              className="inline-flex items-center gap-1 text-[#555555] hover:text-[#0B0B0B] cursor-pointer"
                            >
                              <FileText className="w-3 h-3" aria-hidden="true" />
                              <span>Primary Doc</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setActiveTab('assays')}
                      className="inline-flex items-center gap-2 px-4 py-2 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[11px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                    >
                      <span>Compare Full Assays &amp; Forensics</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </section>
              )}

              {/* TAB 2: Integrated Assays & Forensic Evidence Tiers */}
              {activeTab === 'assays' && (
                <section
                  aria-label="Exhibition metallurgical assays and forensic reconstruction tiers"
                  className="max-w-[1320px] mx-auto px-5 sm:px-8 py-9 space-y-8"
                >
                  <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#0B0B0B]">
                    <div>
                      <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.18em] text-[#1D4ED8] font-semibold">
                        Non-Destructive Material Science &amp; Reconstruction Integrity
                      </p>
                      <h3 className="font-journal-display text-3xl text-[#0B0B0B] mt-1">
                        Specimen Assays &amp; Forensic Evidence Matrix
                      </h3>
                    </div>
                    <p className="font-journal-sans text-[12px] text-[#555555] max-w-md leading-relaxed">
                      Every hero relic featured in <em>Mud, Steel &amp; Testimony</em>{' '}
                      links directly to its XRF metallurgical profile, conservation dossier, and forensic CGI layer.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-7">
                    {exhibitionArtefacts.map(({ chapter, artefact, forensics, metallurgy }) => {
                      const totalPct = metallurgy ? sumElementPercentages(metallurgy) : 0;
                      const isSaved = savedArtefactIds.includes(artefact.id);

                      return (
                        <article
                          key={artefact.id}
                          className="border border-[#0B0B0B] bg-[#FFFFFF] p-5 sm:p-7 space-y-6"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#0B0B0B]/15">
                            <div>
                              <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                                {chapter.actLabel} · {artefact.archivalReference}
                              </p>
                              <h4 className="font-journal-display text-2xl sm:text-3xl text-[#0B0B0B] mt-1">
                                {artefact.name}
                              </h4>
                              {metallurgy && (
                                <p className="font-journal-sans text-[12.5px] text-[#444444] mt-1">
                                  {metallurgy.alloyDesignation} · {metallurgy.materialClass}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 font-journal-sans">
                              {forensics && (
                                <span className="px-2.5 py-1 border border-[#0B0B0B] bg-[#F7F9FC] text-[10.5px] uppercase tracking-[0.1em] font-semibold text-[#1D4ED8] tabular-nums">
                                  Evidence Confidence: {forensics.confidencePercent}%
                                </span>
                              )}
                              {onToggleSaveArtefact && (
                                <button
                                  type="button"
                                  data-uiverse-raw="true"
                                  onClick={() => onToggleSaveArtefact(artefact.id)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1 border text-[10.5px] uppercase tracking-[0.1em] font-semibold cursor-pointer transition-colors ${
                                    isSaved
                                      ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                      : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                                  }`}
                                >
                                  <Bookmark className="w-3 h-3" aria-hidden="true" />
                                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Elemental Composition Assay Breakdown */}
                          {metallurgy && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                              <div className="lg:col-span-6 space-y-3">
                                <div className="flex items-baseline justify-between font-journal-sans text-[10.5px] uppercase tracking-[0.14em]">
                                  <span className="font-semibold text-[#0B0B0B]">
                                    XRF Elemental Composition (wt%)
                                  </span>
                                  <span className="text-[#555555] tabular-nums">
                                    Total {totalPct.toFixed(1)}%
                                  </span>
                                </div>
                                <div className="h-3 w-full flex border border-[#0B0B0B] overflow-hidden">
                                  {metallurgy.elements.map((el) => (
                                    <div
                                      key={el.symbol}
                                      title={`${el.name}: ${el.percent}%`}
                                      style={{ width: `${el.percent}%`, backgroundColor: el.color }}
                                      className="h-full"
                                    />
                                  ))}
                                </div>
                                <ul className="divide-y divide-[#0B0B0B]/10 border-t border-b border-[#0B0B0B]/10 text-[12px] font-journal-sans">
                                  {metallurgy.elements.map((el) => (
                                    <li
                                      key={el.symbol}
                                      className="py-1.5 flex items-center justify-between gap-3"
                                    >
                                      <span className="flex items-center gap-2 text-[#0B0B0B]">
                                        <span
                                          className="w-2.5 h-2.5 shrink-0 border border-[#0B0B0B]/30"
                                          style={{ backgroundColor: el.color }}
                                        />
                                        <strong className="w-10">{el.symbol}</strong>
                                        <span className="text-[#444444]">{el.name}</span>
                                      </span>
                                      <span className="text-right text-[#555555]">
                                        <span className="hidden sm:inline mr-2">{el.role}</span>
                                        <strong className="text-[#0B0B0B] tabular-nums">
                                          {el.percent.toFixed(1)}%
                                        </strong>
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <dl className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px] font-journal-sans">
                                <div className="border border-[#0B0B0B]/20 p-3 bg-[#FAFBFD]">
                                  <dt className="text-[10px] uppercase tracking-[0.12em] text-[#1D4ED8] font-semibold">
                                    Manufacturing
                                  </dt>
                                  <dd className="mt-1 text-[#222222] leading-snug">
                                    {metallurgy.manufacturingMethod}
                                  </dd>
                                </div>
                                <div className="border border-[#0B0B0B]/20 p-3 bg-[#FAFBFD]">
                                  <dt className="text-[10px] uppercase tracking-[0.12em] text-[#1D4ED8] font-semibold">
                                    Hardness &amp; Density
                                  </dt>
                                  <dd className="mt-1 text-[#222222] leading-snug">
                                    {metallurgy.hardnessOrStrength}
                                    <br />
                                    <span className="text-[#555555]">{metallurgy.densityLabel}</span>
                                  </dd>
                                </div>
                                <div className="border border-[#0B0B0B]/20 p-3 bg-[#FAFBFD] sm:col-span-2">
                                  <dt className="text-[10px] uppercase tracking-[0.12em] text-[#1D4ED8] font-semibold">
                                    Conservation &amp; XRF Verification Note
                                  </dt>
                                  <dd className="mt-1 text-[#222222] leading-relaxed">
                                    {metallurgy.xrfNote}
                                  </dd>
                                </div>
                              </dl>
                            </div>
                          )}

                          {/* Forensic Evidence Tier Separation */}
                          {forensics && (
                            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#0B0B0B] text-[12px] font-journal-sans">
                              <div className="border-r border-b border-[#0B0B0B] p-4 bg-[#FFFFFF]">
                                <p className="text-[10px] uppercase tracking-[0.14em] text-[#0B0B0B] font-semibold">
                                  I · Original Verified
                                </p>
                                <p className="mt-1.5 text-[#333333] leading-relaxed">
                                  {forensics.originalSummary}
                                </p>
                              </div>
                              <div className="border-r border-b border-[#0B0B0B] p-4 bg-[#F7F9FC]">
                                <p className="text-[10px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                                  II · Conserved / Restored
                                </p>
                                <p className="mt-1.5 text-[#333333] leading-relaxed">
                                  {forensics.restoredSummary}
                                </p>
                              </div>
                              <div className="border-r border-b border-[#0B0B0B] p-4 bg-[#FFFFFF]">
                                <p className="text-[10px] uppercase tracking-[0.14em] text-[#555555] font-semibold">
                                  III · Illustrative CGI
                                </p>
                                <p className="mt-1.5 text-[#333333] leading-relaxed">
                                  {forensics.unknownCgiSummary}
                                </p>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-journal-sans">
                            <span className="text-[11px] text-[#555555]">
                              {forensics?.repositoryReference ?? artefact.provenance}
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => handleOpenAssay(artefact.id, 'metallurgy')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] text-[10.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                              >
                                <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Launch Full 3D Assay</span>
                              </button>
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => handleOpenAssay(artefact.id, 'dossier')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                              >
                                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Open Full Dossier</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* TAB 3: Witness Testimonies, Inquiry Prompts & Archival Repositories */}
              {activeTab === 'testimonies' && (
                <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-9 space-y-10">
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-[#0B0B0B]">
                      <div>
                        <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.18em] text-[#1D4ED8] font-semibold">
                          Community &amp; Archival Testimonies
                        </p>
                        <h3 className="font-journal-display text-3xl text-[#0B0B0B] mt-1">
                          Witness Records &amp; Contemporary Reflection
                        </h3>
                      </div>
                      <MessageSquareQuote className="w-6 h-6 text-[#0B0B0B]" aria-hidden="true" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#0B0B0B]">
                      {exhibition.testimonies.map((item) => (
                        <article
                          key={item.id}
                          className="bg-[#FFFFFF] border-r border-b border-[#0B0B0B] p-5 sm:p-6 flex flex-col justify-between gap-5"
                        >
                          <div className="space-y-3">
                            <span
                              className={`inline-block font-journal-sans text-[10px] uppercase tracking-[0.12em] font-semibold px-2 py-0.5 border ${
                                item.voiceType === 'Contemporary Community Reflection'
                                  ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                                  : 'bg-[#F7F9FC] text-[#1D4ED8] border-[#1D4ED8]/40'
                              }`}
                            >
                              {item.voiceType}
                            </span>
                            <h4 className="font-journal-display text-xl text-[#0B0B0B] leading-snug">
                              {item.speakerName}
                            </h4>
                            <p className="font-journal-sans text-[11px] text-[#555555]">
                              {item.locationLabel} · {item.dateLabel}
                            </p>
                            <p className="font-archival-serif text-[16.5px] text-[#222222] leading-relaxed">
                              {item.quoteOrSummary}
                            </p>
                          </div>
                          <div className="pt-4 border-t border-[#0B0B0B]/15 space-y-3">
                            <p className="font-journal-sans text-[10.5px] text-[#666666] leading-relaxed">
                              {item.archivalNote}
                            </p>
                            <div className="flex flex-wrap items-center gap-4 font-journal-sans text-[11px]">
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => speakNarration(`${item.speakerName}. ${item.quoteOrSummary}`)}
                                className="inline-flex items-center gap-1.5 text-[#0B0B0B] hover:text-[#1D4ED8] font-semibold cursor-pointer"
                              >
                                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Listen</span>
                              </button>
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => {
                                  onClose();
                                  onJumpToGallery(item.linkedGalleryId);
                                }}
                                className="text-[#1D4ED8] hover:text-[#0B0B0B] underline underline-offset-4 font-semibold cursor-pointer"
                              >
                                Visit Gallery Bay →
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>

                  <DossierOrnamentalRule folioLabel="Inquiry & Sources" />

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                    <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#0B0B0B] p-5 sm:p-6 space-y-4">
                      <div className="flex items-center gap-2 font-journal-sans text-[11px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                        <GraduationCap className="w-4 h-4" aria-hidden="true" />
                        <span>Scholarly &amp; Classroom Inquiry</span>
                      </div>
                      <div className="space-y-3">
                        {exhibition.educationalPrompts.map((prompt, idx) => {
                          const expanded = revealedPromptIdx === idx;
                          return (
                            <div
                              key={prompt.question}
                              className="border border-[#0B0B0B]/25 bg-[#FAFBFD]"
                            >
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => setRevealedPromptIdx(expanded ? null : idx)}
                                className="w-full p-4 text-left font-journal-display text-lg text-[#0B0B0B] flex items-start justify-between gap-4 cursor-pointer"
                              >
                                <span>{prompt.question}</span>
                                <span className="font-journal-sans text-[10.5px] uppercase tracking-[0.12em] text-[#1D4ED8] font-semibold shrink-0 pt-1">
                                  {expanded ? 'Hide Cue' : 'Curator Note'}
                                </span>
                              </button>
                              {expanded && (
                                <div className="px-4 pb-4 pt-3 border-t border-[#0B0B0B]/15 space-y-3 text-[13.5px] text-[#333333] font-journal-sans">
                                  <p className="leading-relaxed">{prompt.guidingEvidence}</p>
                                  <div className="flex flex-wrap items-center gap-3">
                                    <button
                                      type="button"
                                      data-uiverse-raw="true"
                                      onClick={() => handleOpenAssay(prompt.recommendedArtefactId, 'metallurgy')}
                                      className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-[#0B0B0B] hover:text-[#1D4ED8] font-semibold underline underline-offset-4 cursor-pointer"
                                    >
                                      <span>Open Object Assay</span>
                                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      data-uiverse-raw="true"
                                      onClick={() => {
                                        onClose();
                                        onInspectArtefactIn3D(prompt.recommendedArtefactId, 'cgi');
                                      }}
                                      className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-[#1D4ED8] hover:text-[#0B0B0B] font-semibold underline underline-offset-4 cursor-pointer"
                                    >
                                      <span>Inspect Forensic CGI Layer</span>
                                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#0B0B0B] p-5 sm:p-6 space-y-4">
                      <div className="flex items-center gap-2 font-journal-sans text-[11px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                        <BookOpen className="w-4 h-4" aria-hidden="true" />
                        <span>Primary Archival Repositories</span>
                      </div>
                      <ul className="divide-y divide-[#0B0B0B]/15 text-[12.5px] font-journal-sans">
                        {exhibition.sourceIds.map((sid) => {
                          const src = SOURCE_MAP[sid];
                          if (!src) return null;
                          return (
                            <li key={sid} className="py-3 first:pt-0 last:pb-0">
                              <p className="font-semibold text-[#0B0B0B]">{src.institution}</p>
                              <p className="text-[#444444] mt-0.5 leading-snug">{src.title}</p>
                              <p className="text-[10.5px] text-[#1D4ED8] font-semibold mt-1 tabular-nums">
                                {src.referenceCode}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </section>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
