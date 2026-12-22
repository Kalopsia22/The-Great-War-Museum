import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Box,
  Compass,
  Layers,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Radio,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ARTEFACTS, MUSEUM_GALLERIES } from '../../data/museumAndArchive';
import { BATTLE_MAP } from '../../data/battles';
import { SOURCE_MAP } from '../../data/sources';
import { COMPLETE_ANCHOR_EXHIBITION } from '../../data/featuredExhibition';
import { translate, type MuseumLanguage } from '../../utils/i18n';
import { AnimatedRelicPlate } from '../AnimatedRelicPlate';
import { DossierCompassSeal } from '../dossier/DossierArtElements';
import {
  ArchivalWaxSeal,
  BrassEngravedFrame,
  PrimarySourceArtifactDeck,
} from '../dossier/ArchivalPrimarySources';
import { getArtefactPrimarySources } from '../../data/primarySources';
import { getGalleryVisualKey, type SpatialViewMode } from '../../utils/museumNavigation';
import type { SpatialDossierTabId } from '../../utils/museumOpening';
import type { ArtefactRecord, MuseumGallery } from '../../data/types';
import { TrenchCrossSection3D } from './TrenchCrossSection3D';
import { WartimeBroadcastPlayer } from './WartimeBroadcastPlayer';
import type { MuseumWingId } from './R3FRotundaScene';

interface MuseumDossiersModalProps {
  activeTab: SpatialDossierTabId | null;
  onChangeTab: (tab: SpatialDossierTabId) => void;
  onClose: () => void;
  activeGallery: MuseumGallery;
  activeArtefact: ArtefactRecord;
  language: MuseumLanguage;
  savedArtefactIds: string[];
  isSpeaking: boolean;
  webglUnavailable: boolean;
  onSelectGallery: (galleryId: string, mode?: SpatialViewMode) => void;
  onSelectArtefact: (art: ArtefactRecord) => void;
  onInspectArtefactIn3D: (art: ArtefactRecord, withCgiLayer?: boolean) => void;
  onOpenFloorplan: () => void;
  onOpenWing: (wing: MuseumWingId) => void;
  onOpenExhibitionModal: () => void;
  onExpandRelic: (art: ArtefactRecord) => void;
  onToggleSaveArtefact: (id: string) => void;
  onSpeakNarration: (text: string) => void;
  onStopNarration: () => void;
  onNavigate: (route: string) => void;
}

const DOSSIER_TABS: readonly {
  id: SpatialDossierTabId;
  label: string;
  eyebrow: string;
  icon: typeof BookOpen;
}[] = [
  {
    id: 'holdings',
    label: 'Holdings & Accession Dossier',
    eyebrow: 'XV Galleries · 23 Objects',
    icon: BookOpen,
  },
  {
    id: 'trench',
    label: '3D Trench Cross-Section',
    eyebrow: 'Western Front Strata',
    icon: Layers,
  },
  {
    id: 'radio',
    label: 'Wartime Radio & Oral History',
    eyebrow: 'BBC & Field Dispatches',
    icon: Radio,
  },
] as const;

export function MuseumDossiersModal({
  activeTab,
  onChangeTab,
  onClose,
  activeGallery,
  activeArtefact,
  language,
  savedArtefactIds,
  isSpeaking,
  webglUnavailable,
  onSelectGallery,
  onSelectArtefact,
  onInspectArtefactIn3D,
  onOpenFloorplan,
  onOpenWing,
  onOpenExhibitionModal,
  onExpandRelic,
  onToggleSaveArtefact,
  onSpeakNarration,
  onStopNarration,
  onNavigate,
}: MuseumDossiersModalProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!activeTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, onClose]);

  if (!activeTab) return null;

  const galleryArtefacts = ARTEFACTS.filter((a) => activeGallery.artefactIds.includes(a.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Museum Curatorial Dossiers"
      data-testid="museum-dossiers-modal"
      data-dossier-tab={activeTab}
      onClick={onClose}
      className={`fixed inset-0 z-50 bg-[#0B0B0B]/55 backdrop-blur-sm flex items-center justify-center ${
        isExpanded ? 'p-0' : 'p-2.5 sm:p-5 lg:p-8'
      }`}
    >
      <div
        data-expanded={isExpanded ? 'true' : 'false'}
        onClick={(e) => e.stopPropagation()}
        className={`relative bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B] flex flex-col overflow-hidden transition-all duration-200 ${
          isExpanded
            ? 'w-full h-full max-w-none max-h-none border-0'
            : 'w-full max-w-[1380px] h-[min(92vh,880px)] border'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2] z-20"
        />
        {/* Minimal Vita Journal Dossier Modal Header */}
        <header className="shrink-0 bg-[#FFFFFF] text-[#0B0B0B] border-b border-[#0B0B0B] px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5 min-w-0">
            <span className="font-journal-display text-2xl leading-none tracking-[-0.02em] text-[#000000] shrink-0">
              DOSSIERS
            </span>
            <div
              role="tablist"
              aria-label="Dossier chapters"
              className="flex items-center gap-4 overflow-x-auto max-w-full font-journal-sans"
            >
              {DOSSIER_TABS.map((tab, idx) => {
                const selected = activeTab === tab.id;
                return (
                  <span key={tab.id} className="inline-flex items-center shrink-0">
                    <button
                      type="button"
                      role="tab"
                      data-uiverse-raw="true"
                      aria-selected={selected}
                      data-testid={`dossier-tab-${tab.id}`}
                      onClick={() => onChangeTab(tab.id)}
                      className={`pb-0.5 text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                        selected
                          ? 'text-[#000000] font-semibold underline underline-offset-4 decoration-1 decoration-[#000000]'
                          : 'text-[#555555] hover:text-[#000000]'
                      }`}
                    >
                      {tab.label}
                    </button>
                    {idx < DOSSIER_TABS.length - 1 && (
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
              data-testid="dossier-expand-toggle"
              aria-pressed={isExpanded}
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={isExpanded ? 'Restore dossiers size' : 'Expand dossiers to fullscreen'}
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
              data-testid="dossier-close-btn"
              onClick={onClose}
              aria-label="Close curatorial dossiers"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer shrink-0"
            >
              <span>Return to Rotunda</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Dossier Body Container (Locked inside the modal, never extending root window) */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'holdings' && (
            <div>
              {/* Architectural Directory, 15 Galleries Strip & Quick Vestibule Portals */}
              <section className="bg-[#FFFFFF] border-b border-[#0B0B0B]">
                <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-9">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 items-center">
                    <div className="lg:col-span-7">
                      <p className="font-journal-sans text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                        Gallery {activeGallery.number} — {activeGallery.periodLabel} —{' '}
                        {activeGallery.architecturalMood}
                      </p>
                      <h2 className="font-journal-display text-4xl sm:text-[3.1rem] leading-[1.05] text-[#000000] mt-2.5">
                        {activeGallery.title}
                      </h2>
                      <p className="font-journal-sans text-[15px] text-[#3A3A3A] mt-3.5 max-w-2xl leading-[1.6]">
                        {activeGallery.curatorialStatement}
                      </p>

                      <div className="mt-7 flex flex-wrap items-center gap-2.5 font-journal-sans">
                        {!webglUnavailable && (
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => {
                              onSelectGallery(activeGallery.id, 'rotunda');
                              onClose();
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B0B0B] text-[#FFFFFF] border border-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[11.5px] uppercase tracking-[0.12em] transition-colors cursor-pointer"
                          >
                            <Box className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Step Into Gallery in 3D</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => {
                            onClose();
                            onOpenFloorplan();
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[11.5px] uppercase tracking-[0.12em] transition-colors cursor-pointer"
                        >
                          <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>2D / 3D Floorplan</span>
                        </button>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => {
                            onClose();
                            onOpenWing('atlas');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[11.5px] uppercase tracking-[0.12em] transition-colors cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{translate(language, 'openAtlasWing')}</span>
                        </button>
                        {!webglUnavailable && (
                          <>
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => {
                                onSelectGallery('gal-12', 'vestibule_ww1');
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] text-[11.5px] uppercase tracking-[0.12em] whitespace-nowrap transition-colors cursor-pointer"
                            >
                              <span>WWI Vestibule</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => {
                                onSelectGallery('gal-13', 'vestibule_ww2');
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] text-[11.5px] uppercase tracking-[0.12em] whitespace-nowrap transition-colors cursor-pointer"
                            >
                              <span>WWII Vestibule</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-5 border border-[#0B0B0B]">
                      <AnimatedRelicPlate
                        assetKey={getGalleryVisualKey(activeGallery.id)}
                        title={activeGallery.title}
                        archivalReference={`Gallery ${activeGallery.number} · ${activeGallery.periodLabel}`}
                        aspectClass="aspect-[16/10]"
                        eager
                        onExpandStudy={() => onExpandRelic(galleryArtefacts[0] ?? activeArtefact)}
                      />
                    </div>
                  </div>

                  {/* Flagship Exhibition Banner Card */}
                  <article className="mt-8 bg-[#0B0B0B] text-[#FFFFFF] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-1.5 max-w-3xl">
                      <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.16em] text-[#5E8CFF] font-semibold">
                        {COMPLETE_ANCHOR_EXHIBITION.eyebrow}
                      </p>
                      <h3 className="font-journal-display text-3xl sm:text-4xl text-[#FFFFFF] leading-[1.08]">
                        {COMPLETE_ANCHOR_EXHIBITION.title}
                      </h3>
                      <p className="font-journal-sans text-xs sm:text-[13.5px] text-[#C8CDD8] leading-relaxed">
                        {COMPLETE_ANCHOR_EXHIBITION.subtitle}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          onClose();
                          onOpenExhibitionModal();
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:text-[#FFFFFF] font-journal-sans text-[11.5px] font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open Full Exhibition</span>
                      </button>
                    </div>
                  </article>

                  {/* 15 Galleries Minimal Inline Strip */}
                  <div
                    role="tablist"
                    aria-label="Fifteen museum exhibition galleries"
                    className="mt-7 pt-4 border-t border-[#D4D4D4] flex items-center gap-5 overflow-x-auto pb-2 font-journal-sans"
                  >
                    {MUSEUM_GALLERIES.map((gal) => {
                      const selected = gal.id === activeGallery.id;
                      return (
                        <button
                          key={gal.id}
                          role="tab"
                          type="button"
                          data-uiverse-raw="true"
                          aria-selected={selected}
                          onClick={() => onSelectGallery(gal.id)}
                          className={`pb-1 text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                            selected
                              ? 'border-[#000000] text-[#000000] font-semibold'
                              : 'border-transparent text-[#555555] hover:text-[#000000]'
                          }`}
                        >
                          <span
                            className={`text-[10.5px] mr-1.5 tabular-nums ${
                              selected ? 'text-[#3D6EF2]' : 'text-[#888888]'
                            }`}
                          >
                            {gal.number}
                          </span>
                          <span className="text-[12.5px]">{gal.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Exhibition Holdings (23 Objects) + Hairline Architectural Accession Record */}
              <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 space-y-12">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#0B0B0B]">
                    <h2 className="font-journal-display text-3xl text-[#000000]">
                      Exhibition Holdings
                    </h2>
                    <span className="font-journal-sans text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] tabular-nums font-medium">
                      {ARTEFACTS.length} Objects
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-l border-[#0B0B0B]">
                    {ARTEFACTS.map((art) => {
                      const selected = art.id === activeArtefact.id;
                      return (
                        <article
                          key={art.id}
                          className={`p-4 border-r border-b border-[#0B0B0B] transition-colors flex flex-col justify-between gap-4 ${
                            selected
                              ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                              : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F7F9FC]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-3 font-journal-sans text-[10px] uppercase tracking-[0.12em]">
                              <span className={selected ? 'text-[#C8CDD8]' : 'text-[#555555]'}>
                                {art.model3DType !== 'none' ? '3D Object' : 'Plate'}
                              </span>
                              <span className="text-[#3D6EF2] font-medium tabular-nums">
                                {art.yearLabel}
                              </span>
                            </div>
                            <AnimatedRelicPlate
                              assetKey={art.imageKey ?? 'heroAtrium'}
                              title={art.name}
                              archivalReference={art.archivalReference}
                              aspectClass="aspect-[4/3]"
                              showMetadataScrim={false}
                              onExpandStudy={() => onExpandRelic(art)}
                            />
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => onSelectArtefact(art)}
                              className={`text-left font-journal-sans text-[13.5px] leading-[1.4] mt-3.5 hover:underline underline-offset-4 cursor-pointer block ${
                                selected ? 'text-[#FFFFFF]' : 'text-[#0B0B0B]'
                              }`}
                            >
                              <strong className="font-semibold">{art.name}</strong>
                              <span className={selected ? 'text-[#C8CDD8]' : 'text-[#555555]'}>
                                {' '}
                                — {art.category}
                              </span>
                            </button>
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-current/15 font-journal-sans">
                            {art.model3DType !== 'none' && !webglUnavailable ? (
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => onInspectArtefactIn3D(art, false)}
                                className={`text-[10.5px] uppercase tracking-[0.12em] font-semibold shrink-0 cursor-pointer hover:underline underline-offset-4 ${
                                  selected ? 'text-[#5E8CFF]' : 'text-[#0B0B0B] hover:text-[#3D6EF2]'
                                }`}
                              >
                                360° Study →
                              </button>
                            ) : (
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => onSelectArtefact(art)}
                                className={`text-[10.5px] uppercase tracking-[0.12em] font-semibold shrink-0 cursor-pointer hover:underline underline-offset-4 ${
                                  selected ? 'text-[#5E8CFF]' : 'text-[#0B0B0B] hover:text-[#3D6EF2]'
                                }`}
                              >
                                Read Dossier →
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>

                {/* Complete Museum Accession & Provenance Record (Vita Journal Sheet) */}
                <BrassEngravedFrame variant="parchment" className="p-6 sm:p-10 space-y-10">
                  <div className="pb-4 border-b border-[#0B0B0B] flex items-center justify-between gap-4">
                    <div>
                      <span className="font-journal-sans text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold block">
                        Curatorial Accession Dossier
                      </span>
                      <span className="font-journal-sans text-[12px] text-[#555555] tabular-nums">
                        {activeArtefact.archivalReference}
                      </span>
                    </div>
                    <div className="hidden sm:flex items-center gap-3">
                      <ArchivalWaxSeal label="ACC" size={40} />
                      <DossierCompassSeal label="ACCESSION" size={44} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-5">
                      <p className="font-journal-sans text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold tabular-nums">
                        Specimen Record — {activeArtefact.yearLabel}
                      </p>
                      <h3 className="font-journal-display text-3xl sm:text-[2.6rem] text-[#000000] mt-2 leading-[1.06]">
                        {activeArtefact.name}
                      </h3>
                      <p className="font-journal-sans text-[11.5px] uppercase tracking-[0.1em] text-[#555555] mt-2.5">
                        {activeArtefact.reconstructionStatus}
                      </p>
                      {activeArtefact.imageKey && (
                        <div className="mt-5 border border-[#0B0B0B]">
                          <AnimatedRelicPlate
                            assetKey={activeArtefact.imageKey}
                            title={activeArtefact.name}
                            archivalReference={activeArtefact.archivalReference}
                            aspectClass="aspect-[4/3]"
                            eager
                            onExpandStudy={() => onExpandRelic(activeArtefact)}
                          />
                        </div>
                      )}
                      <p className="font-archival-serif text-[20px] text-[#0B0B0B] leading-[1.6] mt-6 editorial-dropcap">
                        {activeArtefact.description}
                      </p>
                      <p className="font-journal-sans text-[14px] text-[#333333] leading-[1.6] mt-5 pt-4 border-t border-[#D4D4D4]">
                        <strong className="font-semibold text-[#000000]">
                          Historical Significance —
                        </strong>{' '}
                        {activeArtefact.significance}
                      </p>
                    </div>

                    <div className="lg:col-span-7 font-journal-sans">
                      <dl className="divide-y divide-[#D4D4D4] border-t border-b border-[#0B0B0B] text-[13.5px]">
                        <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <dt className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                            Historical Period
                          </dt>
                          <dd className="sm:col-span-2 text-[#000000] tabular-nums font-medium">
                            {activeArtefact.yearLabel}
                          </dd>
                        </div>
                        <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <dt className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                            Country / Origin
                          </dt>
                          <dd className="sm:col-span-2 text-[#000000]">{activeArtefact.origin}</dd>
                        </div>
                        <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <dt className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                            Associated Organisation
                          </dt>
                          <dd className="sm:col-span-2 text-[#000000]">
                            {activeArtefact.associatedEntity}
                          </dd>
                        </div>
                        <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <dt className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                            Materials
                          </dt>
                          <dd className="sm:col-span-2 text-[#000000]">{activeArtefact.materials}</dd>
                        </div>
                        <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <dt className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                            Dimensions
                          </dt>
                          <dd className="sm:col-span-2 text-[#000000] tabular-nums">
                            {activeArtefact.dimensions}
                          </dd>
                        </div>
                        <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <dt className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                            Provenance
                          </dt>
                          <dd className="sm:col-span-2 text-[#000000]">{activeArtefact.provenance}</dd>
                        </div>
                        <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <dt className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                            Source Citations
                          </dt>
                          <dd className="sm:col-span-2 text-[12px] text-[#3D6EF2]">
                            {activeArtefact.sourceIds
                              .map((id) => SOURCE_MAP[id]?.institution)
                              .filter(Boolean)
                              .join(' · ')}
                          </dd>
                        </div>
                      </dl>

                      {activeArtefact.relatedBattleIds.length > 0 && (
                        <div className="mt-6 flex flex-wrap items-center gap-3">
                          <span className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                            Linked Campaigns:
                          </span>
                          {activeArtefact.relatedBattleIds.map((bid) => {
                            const b = BATTLE_MAP[bid];
                            if (!b) return null;
                            return (
                              <button
                                key={bid}
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => {
                                  onClose();
                                  onNavigate(`/battles/${bid}`);
                                }}
                                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#000000] hover:text-[#3D6EF2] underline underline-offset-4 cursor-pointer"
                              >
                                <span>{b.title}</span>
                                <ArrowRight className="w-3 h-3" aria-hidden="true" />
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="mt-6 pt-5 border-t border-[#D4D4D4] flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => onToggleSaveArtefact(activeArtefact.id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-[11.5px] uppercase tracking-[0.1em] border cursor-pointer transition-colors ${
                            savedArtefactIds.includes(activeArtefact.id)
                              ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] font-semibold'
                              : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {savedArtefactIds.includes(activeArtefact.id)
                              ? translate(language, 'savedInCollection')
                              : translate(language, 'saveToCollection')}
                          </span>
                        </button>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() =>
                            isSpeaking
                              ? onStopNarration()
                              : onSpeakNarration(`${activeArtefact.name}. ${activeArtefact.description}`)
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] text-[11.5px] uppercase tracking-[0.1em] cursor-pointer transition-colors"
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
                        {activeArtefact.model3DType !== 'none' && !webglUnavailable && (
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => onInspectArtefactIn3D(activeArtefact, true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[11.5px] uppercase tracking-[0.1em] cursor-pointer transition-colors"
                          >
                            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Inspect Forensic CGI Layer in 3D</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Embedded Architectural Primary Source Evidence Folio */}
                  <div className="pt-8 border-t border-[#0B0B0B]">
                    <PrimarySourceArtifactDeck
                      bundle={getArtefactPrimarySources(activeArtefact)}
                      mode="full"
                      layout="threeColumn"
                      theme="light"
                      heading="Eyewitness Testimonies, Field Telegrams & Official Dispatches"
                      isSpeaking={isSpeaking}
                      onSpeak={onSpeakNarration}
                      onStop={onStopNarration}
                    />
                  </div>
                </BrassEngravedFrame>
              </section>
            </div>
          )}

          {activeTab === 'trench' && (
            <TrenchCrossSection3D
              onInspectArtefactIn3D={(artId) => {
                const found = ARTEFACTS.find((a) => a.id === artId);
                if (found) {
                  onInspectArtefactIn3D(found, false);
                }
              }}
            />
          )}

          {activeTab === 'radio' && <WartimeBroadcastPlayer />}
        </div>
      </div>
    </div>
  );
}
