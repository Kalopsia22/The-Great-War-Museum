import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Box,
  Check,
  Maximize2,
  Minimize2,
  PenLine,
  Save,
  Scale,
  X,
} from 'lucide-react';
import { ARTEFACTS, MUSEUM_GALLERIES } from '../../data/museumAndArchive';
import { BATTLES } from '../../data/battles';
import { CURATORIAL_MEDIA } from '../../data/media';
import { getArtefactMetallurgy, sumElementPercentages } from '../../data/metallurgyData';
import { ARTEFACT_FORENSICS } from '../../data/featuredExhibition';
import { useMuseumExperience } from '../../context/MuseumExperienceContext';
import { MAX_NOTE_LENGTH } from '../../utils/collectionSyncValidation';
import type { ArtefactRecord, BattleRecord } from '../../data/types';
import {
  buildBattleScaleComparison,
  computeYearSpanLabel,
  pickDefaultComparatorArtefacts,
  pickDefaultComparatorBattles,
  type ComparatorTab,
} from '../../utils/museumComparator';

interface MuseumComparatorModalProps {
  open: boolean;
  initialTab?: ComparatorTab;
  initialArtefactId?: string | null;
  initialBattleId?: string | null;
  onClose: () => void;
  onInspectArtefact3D?: (artefact: ArtefactRecord) => void;
  onNavigateRoute: (route: string) => void;
}

const GALLERY_TITLE_BY_ID = new Map(MUSEUM_GALLERIES.map((g) => [g.id, `${g.number} · ${g.title}`]));

function formatPeriodBadge(period: string): string {
  if (period === 'ww1') return 'WWI · 1914–1918';
  if (period === 'ww2') return 'WWII · 1939–1945';
  if (period === 'interwar') return 'Interwar · 1919–1938';
  return 'Aftermath · 1945+';
}

export function MuseumComparatorModal({
  open,
  initialTab = 'artefacts',
  initialArtefactId = null,
  initialBattleId = null,
  onClose,
  onInspectArtefact3D,
  onNavigateRoute,
}: MuseumComparatorModalProps) {
  const { savedNotes, setArtefactNote, flushArtefactNoteSync } = useMuseumExperience();
  const [tab, setTab] = useState<ComparatorTab>(initialTab);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showDetailedAnalysis, setShowDetailedAnalysis] = useState(false);
  const [savedToastId, setSavedToastId] = useState<string | null>(null);
  const [leftArtId, setLeftArtId] = useState<string>(() => pickDefaultComparatorArtefacts(ARTEFACTS, initialArtefactId)[0]);
  const [rightArtId, setRightArtId] = useState<string>(() => pickDefaultComparatorArtefacts(ARTEFACTS, initialArtefactId)[1]);
  const [leftBatId, setLeftBatId] = useState<string>(() => pickDefaultComparatorBattles(BATTLES, initialBattleId)[0]);
  const [rightBatId, setRightBatId] = useState<string>(() => pickDefaultComparatorBattles(BATTLES, initialBattleId)[1]);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    if (initialArtefactId) {
      const [a, b] = pickDefaultComparatorArtefacts(ARTEFACTS, initialArtefactId);
      setLeftArtId(a);
      setRightArtId(b);
    }
    if (initialBattleId) {
      const [a, b] = pickDefaultComparatorBattles(BATTLES, initialBattleId);
      setLeftBatId(a);
      setRightBatId(b);
    }
  }, [open, initialTab, initialArtefactId, initialBattleId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setIsExpanded((prev) => {
          const next = !prev;
          if (next) setShowDetailedAnalysis(true);
          return next;
        });
      } else if (e.key.toLowerCase() === 'e' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setShowDetailedAnalysis((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSaveNote = async (artefactId: string) => {
    try {
      await flushArtefactNoteSync(artefactId);
    } catch {
      /* localStorage persistence already completed */
    }
    setSavedToastId(artefactId);
    window.setTimeout(() => {
      setSavedToastId((curr) => (curr === artefactId ? null : curr));
    }, 1600);
  };

  const leftArt = useMemo(
    () => ARTEFACTS.find((a) => a.id === leftArtId) ?? ARTEFACTS[0],
    [leftArtId]
  );
  const rightArt = useMemo(
    () => ARTEFACTS.find((a) => a.id === rightArtId) ?? ARTEFACTS[1] ?? ARTEFACTS[0],
    [rightArtId]
  );

  const leftBat = useMemo(
    () => BATTLES.find((b) => b.id === leftBatId) ?? BATTLES[0],
    [leftBatId]
  );
  const rightBat = useMemo(
    () => BATTLES.find((b) => b.id === rightBatId) ?? BATTLES[1] ?? BATTLES[0],
    [rightBatId]
  );

  if (!open) return null;

  const yearSpanLabel =
    tab === 'artefacts'
      ? computeYearSpanLabel(leftArt.yearLabel, rightArt.yearLabel)
      : computeYearSpanLabel(leftBat.dateRange, rightBat.dateRange);

  const handleSwap = () => {
    if (tab === 'artefacts') {
      setLeftArtId(rightArt.id);
      setRightArtId(leftArt.id);
    } else {
      setLeftBatId(rightBat.id);
      setRightBatId(leftBat.id);
    }
  };

  const renderArtefactImg = (art: ArtefactRecord) => {
    const src = art.imageKey ? CURATORIAL_MEDIA[art.imageKey]?.src : undefined;
    if (!src) {
      return (
        <div className="aspect-[16/10] w-full bg-[#F6F8FC] border-b border-[#0B0B0B] flex items-center justify-center text-[10px] uppercase tracking-[0.16em] text-[#4A4A4A]">
          3D Study · No Archival Plate
        </div>
      );
    }
    return (
      <div className="aspect-[16/10] w-full bg-[#111317] border-b border-[#0B0B0B] overflow-hidden">
        <img src={src} alt={art.name} className="w-full h-full object-cover" />
      </div>
    );
  };

  const renderBattleImg = (bat: BattleRecord) => {
    const src = CURATORIAL_MEDIA[bat.heroImageKey]?.src;
    if (!src) return null;
    return (
      <div className="aspect-[16/10] w-full bg-[#111317] border-b border-[#0B0B0B] overflow-hidden">
        <img src={src} alt={bat.title} className="w-full h-full object-cover" />
      </div>
    );
  };

  const casualtyBar = buildBattleScaleComparison(
    'Reported Casualties',
    leftBat.casualties.summary,
    rightBat.casualties.summary
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Side-by-side artifact and battle comparator"
      data-testid="museum-comparator-modal"
      data-scroll-panel="true"
      className={`fixed inset-0 z-50 bg-[#0B0B0B]/55 backdrop-blur-sm flex items-center justify-center overflow-y-auto ${
        isExpanded ? 'p-0' : 'p-2 sm:p-5 lg:p-8'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-expanded={isExpanded ? 'true' : 'false'}
        data-details-expanded={showDetailedAnalysis ? 'true' : 'false'}
        className={`relative bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] font-journal-sans flex flex-col rounded-none shadow-[0_28px_80px_rgba(11,11,11,0.28)] overflow-hidden transition-all duration-200 ${
          isExpanded
            ? 'w-full h-full max-w-none max-h-none border-0'
            : 'w-full max-w-[1040px] max-h-[92vh] border'
        }`}
      >
        <div aria-hidden="true" className="h-[2px] w-full bg-[#3D6EF2] shrink-0" />

        {/* Header */}
        <header className="px-4 sm:px-6 py-4 border-b border-[#0B0B0B] flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[#FFFFFF]">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Comparative Study Desk · {yearSpanLabel}</span>
            </p>
            <h2 className="font-journal-display text-2xl sm:text-[1.7rem] text-[#000000] leading-tight mt-0.5">
              Side-by-Side {tab === 'artefacts' ? 'Artefact Assay' : 'Campaign Comparator'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div role="tablist" aria-label="Comparator mode" className="inline-flex border border-[#0B0B0B]">
              <button
                type="button"
                role="tab"
                data-uiverse-raw="true"
                data-testid="comparator-tab-artefacts"
                aria-selected={tab === 'artefacts'}
                onClick={() => setTab('artefacts')}
                className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] font-semibold cursor-pointer transition-colors ${
                  tab === 'artefacts'
                    ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                }`}
              >
                Artefacts
              </button>
              <button
                type="button"
                role="tab"
                data-uiverse-raw="true"
                data-testid="comparator-tab-battles"
                aria-selected={tab === 'battles'}
                onClick={() => setTab('battles')}
                className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] font-semibold cursor-pointer border-l border-[#0B0B0B] transition-colors ${
                  tab === 'battles'
                    ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                }`}
              >
                Battles
              </button>
            </div>

            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="comparator-details-toggle"
              aria-pressed={showDetailedAnalysis}
              onClick={() => setShowDetailedAnalysis((prev) => !prev)}
              title={
                showDetailedAnalysis
                  ? 'Hide detailed analysis & notes (Shortcut: E)'
                  : 'Show detailed analysis & research notes (Shortcut: E)'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 h-8 border text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors ${
                showDetailedAnalysis
                  ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
              }`}
            >
              <PenLine className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">
                {showDetailedAnalysis ? 'Hide Details' : 'Analysis & Notes'}
              </span>
            </button>

            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="comparator-swap-btn"
              onClick={handleSwap}
              title="Swap left and right entries"
              aria-label="Swap left and right entries"
              className="w-8 h-8 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC] flex items-center justify-center cursor-pointer transition-colors"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="comparator-expand-toggle"
              aria-pressed={isExpanded}
              onClick={() =>
                setIsExpanded((prev) => {
                  const next = !prev;
                  if (next) setShowDetailedAnalysis(true);
                  return next;
                })
              }
              title={
                isExpanded
                  ? 'Restore comparator size (Shortcut: F)'
                  : 'Expand comparator to fullscreen (Shortcut: F)'
              }
              aria-label={isExpanded ? 'Restore comparator size' : 'Expand comparator to fullscreen'}
              className={`inline-flex items-center gap-1.5 px-2.5 h-8 border text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors ${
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
              data-testid="comparator-close-btn"
              onClick={onClose}
              aria-label="Close comparator"
              className="w-8 h-8 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable body */}
        <div
          data-scroll-panel="true"
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5"
        >
          {/* Slot selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {tab === 'artefacts' ? (
              <>
                <label className="block space-y-1">
                  <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    Left Specimen
                  </span>
                  <select
                    data-testid="comparator-select-left"
                    value={leftArt.id}
                    onChange={(e) => setLeftArtId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] text-[12px] font-medium rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  >
                    {ARTEFACTS.map((art) => (
                      <option key={art.id} value={art.id}>
                        [{art.period.toUpperCase()}] {art.name} ({art.yearLabel})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    Right Specimen
                  </span>
                  <select
                    data-testid="comparator-select-right"
                    value={rightArt.id}
                    onChange={(e) => setRightArtId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] text-[12px] font-medium rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  >
                    {ARTEFACTS.map((art) => (
                      <option key={art.id} value={art.id}>
                        [{art.period.toUpperCase()}] {art.name} ({art.yearLabel})
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label className="block space-y-1">
                  <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    Left Campaign
                  </span>
                  <select
                    data-testid="comparator-select-left"
                    value={leftBat.id}
                    onChange={(e) => setLeftBatId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] text-[12px] font-medium rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  >
                    {BATTLES.map((bat) => (
                      <option key={bat.id} value={bat.id}>
                        [{bat.period.toUpperCase()}] {bat.title} ({bat.dateRange})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    Right Campaign
                  </span>
                  <select
                    data-testid="comparator-select-right"
                    value={rightBat.id}
                    onChange={(e) => setRightBatId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] text-[12px] font-medium rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  >
                    {BATTLES.map((bat) => (
                      <option key={bat.id} value={bat.id}>
                        [{bat.period.toUpperCase()}] {bat.title} ({bat.dateRange})
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>

          {tab === 'artefacts' ? (
            <div className="space-y-4">
              {/* Two-column editorial specimen plates */}
              <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${isExpanded ? 'max-w-[1440px] mx-auto w-full' : ''}`}>
                {[leftArt, rightArt].map((art, idx) => {
                  const metallurgy = getArtefactMetallurgy(art.model3DType);
                  const forensics =
                    art.model3DType !== 'none' ? ARTEFACT_FORENSICS[art.model3DType] : null;
                  const noteText = savedNotes[art.id] ?? '';
                  const noteSaved = savedToastId === art.id;
                  return (
                  <article
                    key={`${art.id}-${idx}`}
                    className="border border-[#0B0B0B] bg-[#FFFFFF] flex flex-col"
                  >
                    {renderArtefactImg(art)}
                    <div className="p-4 flex flex-col flex-1 gap-3">
                      <div>
                        <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                          {formatPeriodBadge(art.period)} · #{art.archivalReference}
                        </p>
                        <h3 className="font-journal-display text-xl text-[#000000] leading-snug mt-0.5">
                          {art.name}
                        </h3>
                        <p className="text-[11px] text-[#4A4A4A] mt-0.5">{art.yearLabel}</p>
                      </div>

                      <p
                        className={`font-archival-serif text-[14px] text-[#1A1A1A] leading-relaxed ${
                          showDetailedAnalysis ? '' : 'line-clamp-3'
                        }`}
                      >
                        {art.description}
                      </p>

                      <dl className="mt-auto pt-3 border-t border-[#0B0B0B]/15 space-y-2 text-[11.5px]">
                        <div className="flex justify-between gap-2">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#666666] shrink-0">Category</dt>
                          <dd className="text-right font-medium text-[#0B0B0B]">{art.category}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#666666] shrink-0">Origin</dt>
                          <dd className="text-right font-medium text-[#0B0B0B]">{art.origin}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#666666] shrink-0">Gallery</dt>
                          <dd className="text-right text-[#222222] truncate max-w-[65%]">
                            {GALLERY_TITLE_BY_ID.get(art.galleryId) ?? art.galleryId}
                          </dd>
                        </div>
                        <div className="pt-2 border-t border-[#0B0B0B]/10">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#3D6EF2] font-semibold">
                            Materials &amp; Alloy
                          </dt>
                          <dd className="mt-0.5 text-[#1A1A1A] leading-snug">{art.materials}</dd>
                        </div>
                        <div className="pt-2 border-t border-[#0B0B0B]/10">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#3D6EF2] font-semibold">
                            Dimensions
                          </dt>
                          <dd className="mt-0.5 text-[#1A1A1A] tabular-nums">{art.dimensions}</dd>
                        </div>
                        <div className="pt-2 border-t border-[#0B0B0B]/10">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#3D6EF2] font-semibold">
                            Historical Significance
                          </dt>
                          <dd className="mt-0.5 font-archival-serif italic text-[13px] text-[#111111] leading-snug">
                            {art.significance}
                          </dd>
                        </div>
                      </dl>

                      {showDetailedAnalysis && (
                        <div
                          data-testid={`comparator-detailed-panel-${idx}`}
                          className="pt-3 mt-1 border-t border-[#0B0B0B] space-y-3"
                        >
                          <div className="text-[11px] space-y-1">
                            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                              Provenance &amp; Reconstruction
                            </p>
                            <p className="text-[#222222] leading-relaxed">{art.provenance}</p>
                            <p className="text-[10.5px] text-[#555555]">{art.reconstructionStatus}</p>
                          </div>

                          {metallurgy && (
                            <div className="p-3 bg-[#F6F8FC] border border-[#0B0B0B]/20 space-y-2">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                                  Metallurgical Assay · {metallurgy.alloyDesignation}
                                </span>
                                <span className="text-[9.5px] tabular-nums text-[#0B0B0B] font-semibold shrink-0">
                                  {sumElementPercentages(metallurgy).toFixed(1)}%
                                </span>
                              </div>
                              <div className="h-2.5 w-full flex border border-[#0B0B0B] bg-[#FFFFFF]">
                                {metallurgy.elements.map((el) => (
                                  <div
                                    key={`${art.id}-${idx}-${el.symbol}`}
                                    title={`${el.name} (${el.symbol}): ${el.percent}%`}
                                    style={{ width: `${el.percent}%`, backgroundColor: el.color }}
                                    className="h-full border-r border-[#FFFFFF]/70 last:border-r-0"
                                  />
                                ))}
                              </div>
                              <p className="text-[11px] font-archival-serif italic text-[#222222] leading-snug">
                                {metallurgy.xrfNote}
                              </p>
                            </div>
                          )}

                          {forensics && (
                            <div className="p-3 bg-[#FAF9F7] border border-[#0B0B0B]/20 text-[11px] space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                                  Forensic Verification
                                </span>
                                <span className="tabular-nums font-semibold text-[#0B0B0B]">
                                  {forensics.confidencePercent}%
                                </span>
                              </div>
                              <p className="text-[#222222] leading-snug">{forensics.originalSummary}</p>
                            </div>
                          )}

                          <div className="p-3 bg-[#FAF9F7] border border-[#0B0B0B] space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <label
                                htmlFor={`comp-note-${idx}-${art.id}`}
                                className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold flex items-center gap-1"
                              >
                                <PenLine className="w-3 h-3" aria-hidden="true" />
                                <span>Research Note</span>
                              </label>
                              <span className="text-[9.5px] tabular-nums text-[#555555]">
                                {noteText.length}/{MAX_NOTE_LENGTH}
                              </span>
                            </div>
                            <textarea
                              id={`comp-note-${idx}-${art.id}`}
                              data-testid={`comparator-note-textarea-${idx}`}
                              rows={3}
                              maxLength={MAX_NOTE_LENGTH}
                              value={noteText}
                              onChange={(e) => setArtefactNote(art.id, e.target.value)}
                              placeholder="Add comparative observation or research citation..."
                              className="w-full p-2 border border-[#0B0B0B]/40 bg-[#FFFFFF] font-archival-serif text-[13.5px] text-[#0B0B0B] rounded-none focus:outline-none focus:border-[#3D6EF2] resize-y"
                            />
                            <div className="flex justify-end">
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => handleSaveNote(art.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 border text-[9.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors ${
                                  noteSaved
                                    ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                    : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
                                }`}
                              >
                                {noteSaved ? (
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <Save className="w-3 h-3" aria-hidden="true" />
                                )}
                                <span>{noteSaved ? 'Saved' : 'Save Note'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {art.model3DType !== 'none' && onInspectArtefact3D && (
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => {
                            onClose();
                            onInspectArtefact3D(art);
                          }}
                          className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10px] uppercase tracking-[0.14em] font-semibold cursor-pointer transition-colors"
                        >
                          <Box className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Inspect 3D Assay</span>
                        </button>
                      )}
                    </div>
                  </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Proportional Casualty Scale Comparison */}
              <div className="border border-[#0B0B0B] bg-[#F6F8FC] p-3.5 sm:p-4 space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Relative Scale · {casualtyBar.label}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium mb-1">
                      <span className="truncate">{leftBat.title}</span>
                      <span className="tabular-nums font-semibold shrink-0">
                        {casualtyBar.leftNumeric ? casualtyBar.leftNumeric.toLocaleString() : 'Est.'}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#FFFFFF] border border-[#0B0B0B]/25">
                      <div
                        className="h-full bg-[#0B0B0B] transition-all duration-300"
                        style={{ width: `${casualtyBar.leftPercent}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium mb-1">
                      <span className="truncate">{rightBat.title}</span>
                      <span className="tabular-nums font-semibold shrink-0">
                        {casualtyBar.rightNumeric ? casualtyBar.rightNumeric.toLocaleString() : 'Est.'}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#FFFFFF] border border-[#0B0B0B]/25">
                      <div
                        className="h-full bg-[#3D6EF2] transition-all duration-300"
                        style={{ width: `${casualtyBar.rightPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Two-column campaign dossiers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[leftBat, rightBat].map((bat, idx) => (
                  <article
                    key={`${bat.id}-${idx}`}
                    className="border border-[#0B0B0B] bg-[#FFFFFF] flex flex-col"
                  >
                    {renderBattleImg(bat)}
                    <div className="p-4 flex flex-col flex-1 gap-3">
                      <div>
                        <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                          {formatPeriodBadge(bat.period)} · {bat.theatre}
                        </p>
                        <h3 className="font-journal-display text-xl text-[#000000] leading-snug mt-0.5">
                          {bat.title}
                        </h3>
                        <p className="text-[11px] text-[#4A4A4A] mt-0.5">{bat.dateRange}</p>
                      </div>

                      <p
                        className={`font-archival-serif text-[14px] text-[#1A1A1A] leading-relaxed ${
                          showDetailedAnalysis ? '' : 'line-clamp-3'
                        }`}
                      >
                        {bat.overview}
                      </p>

                      <dl className="mt-auto pt-3 border-t border-[#0B0B0B]/15 space-y-2 text-[11.5px]">
                        <div className="flex justify-between gap-2">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#666666] shrink-0">Location</dt>
                          <dd className="text-right font-medium text-[#0B0B0B]">{bat.locationName}</dd>
                        </div>
                        <div className="pt-2 border-t border-[#0B0B0B]/10">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#3D6EF2] font-semibold">
                            Belligerents
                          </dt>
                          <dd className="mt-0.5 text-[#1A1A1A]">{bat.participatingNations.join(' · ')}</dd>
                        </div>
                        <div className="pt-2 border-t border-[#0B0B0B]/10">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#3D6EF2] font-semibold">
                            Casualties Summary
                          </dt>
                          <dd className="mt-0.5 text-[#1A1A1A] leading-snug">{bat.casualties.summary}</dd>
                        </div>
                        <div className="pt-2 border-t border-[#0B0B0B]/10">
                          <dt className="uppercase tracking-[0.1em] text-[9.5px] text-[#3D6EF2] font-semibold">
                            Strategic Outcome
                          </dt>
                          <dd className="mt-0.5 font-archival-serif italic text-[13px] text-[#111111] leading-snug">
                            {bat.outcomes}
                          </dd>
                        </div>
                      </dl>

                      {showDetailedAnalysis && (
                        <div className="pt-3 mt-1 border-t border-[#0B0B0B] space-y-2.5 text-[11.5px]">
                          <div>
                            <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                              Strategic Context
                            </p>
                            <p className="mt-0.5 text-[#222222] leading-relaxed">{bat.strategicContext}</p>
                          </div>
                          <div>
                            <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                              Military Strategy &amp; Doctrine
                            </p>
                            <p className="mt-0.5 text-[#222222] leading-relaxed">{bat.militaryStrategy}</p>
                          </div>
                          <div>
                            <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                              Key Commanders
                            </p>
                            <p className="mt-0.5 text-[#0B0B0B]">
                              {bat.commanders.map((c) => `${c.name} (${c.affiliation})`).join(' · ')}
                            </p>
                          </div>
                          <div className="p-2.5 bg-[#F6F8FC] border-l-2 border-[#3D6EF2]">
                            <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                              Historiographical Note
                            </p>
                            <p className="mt-0.5 font-archival-serif italic text-[12.5px] text-[#222222] leading-relaxed">
                              {bat.historiographicalNote}
                            </p>
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          onClose();
                          onNavigateRoute(`/battles/${bat.id}`);
                        }}
                        className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10px] uppercase tracking-[0.14em] font-semibold cursor-pointer transition-colors"
                      >
                        <span>Open Campaign Dossier</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
