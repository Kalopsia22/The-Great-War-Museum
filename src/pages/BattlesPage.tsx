import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Compass,
  FileText,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { BATTLES } from '../data/battles';
import { TIMELINE_EVENTS, PEOPLE_PROFILES } from '../data/timelineAndPeople';
import { ARTEFACTS, DOCUMENTS, TECHNOLOGIES } from '../data/museumAndArchive';
import { SOURCE_MAP } from '../data/sources';
import { resolveArtefactIdsForBattle } from '../utils/collectibles';
import { useArchiveRouter } from '../context/RouterContext';
import { useMuseumExperience } from '../context/MuseumExperienceContext';
import { ArchivalImage } from '../components/ArchivalImage';
import { PersonPortrait } from '../components/PersonPortrait';
import {
  DossierChapterRail,
  DossierCompassSeal,
  DossierOrnamentalRule,
  DossierPullQuote,
  DossierTacticalPlate,
  DossierTheatreEmblem,
  type DossierChapterItem,
} from '../components/dossier/DossierArtElements';
import {
  estimateReadingMinutes,
  formatCoordinatesDMS,
  formatDossierMonographCode,
  toRomanNumeral,
} from '../utils/dossierFormatter';
import {
  ArchivalWaxSeal,
  BrassEngravedFrame,
  PrimarySourceArtifactDeck,
} from '../components/dossier/ArchivalPrimarySources';
import { getBattlePrimarySources } from '../data/primarySources';
import { getDossierMarginNotes, type DossierMarginNote } from '../utils/archivalAnnotations';
import { RechartsCasualtyComparisonChart } from '../components/statistics/RechartsCasualtyComparisonChart';
import type { BattleRecord, Theatre } from '../data/types';

interface BattlesPageProps {
  battleId?: string;
}

const PERIOD_FILTERS: { id: 'all' | 'ww1' | 'ww2'; label: string }[] = [
  { id: 'all', label: 'All Campaigns (1914–1945)' },
  { id: 'ww1', label: 'First World War (1914–1918)' },
  { id: 'ww2', label: 'Second World War (1939–1945)' },
];

export function BattlesPage({ battleId }: BattlesPageProps) {
  const { navigate } = useArchiveRouter();

  const selectedBattle = useMemo(
    () => (battleId ? BATTLES.find((b) => b.id === battleId) : undefined),
    [battleId]
  );

  if (selectedBattle) {
    return <BattleDossierView battle={selectedBattle} onBack={() => navigate('/battles')} />;
  }

  return <BattlesIndexView />;
}

function BattlesIndexView() {
  const { navigate, params } = useArchiveRouter();
  const initialPeriod = (params.get('period') as 'all' | 'ww1' | 'ww2') || 'all';
  const [periodFilter, setPeriodFilter] = useState<'all' | 'ww1' | 'ww2'>(
    initialPeriod === 'ww1' || initialPeriod === 'ww2' ? initialPeriod : 'all'
  );
  const [theatreFilter, setTheatreFilter] = useState<Theatre | 'all'>('all');
  const [viewMode, setViewMode] = useState<'folios' | 'ledger'>('folios');
  const [query, setQuery] = useState('');

  const theatres = useMemo(() => {
    const set = new Set<Theatre>(BATTLES.map((b) => b.theatre));
    return Array.from(set).sort();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BATTLES.filter((b) => {
      if (periodFilter !== 'all' && b.period !== periodFilter) return false;
      if (theatreFilter !== 'all' && b.theatre !== theatreFilter) return false;
      if (q) {
        const hay = `${b.title} ${b.subtitle} ${b.locationName} ${b.overview} ${b.participatingNations.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    }).sort((a, b) => a.startYear - b.startYear);
  }, [periodFilter, theatreFilter, query]);

  const leadBattle = filtered[0];
  const secondaryBattles = filtered.slice(1);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B]">
      {/* Monumental Vita Architecture Journal Masthead */}
      <section className="bg-[#FFFFFF] border-b border-[#0B0B0B]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 pt-10 pb-8 lg:pt-14 lg:pb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="font-journal-sans text-[11px] tracking-[0.18em] uppercase text-[#3D6EF2] font-semibold mb-3">
                Curatorial Archive — Operational Studies 1914–1945
              </p>
              <p className="font-journal-sans text-[14.5px] text-[#333333] leading-[1.55]">
                Verified archival monographs examining the decisive land, maritime, and aerial campaigns of both World Wars — combining field telegrams, eyewitness testimonies, official dispatches, and cartographic phase plates.
              </p>
            </div>

            <h1 className="font-journal-display uppercase text-[3.8rem] sm:text-[5.5rem] lg:text-[7.2rem] leading-[0.86] tracking-[-0.025em] text-[#000000] lg:text-right select-none">
              Dossiers
            </h1>
          </div>

          {/* Inline Comma/Underline Filter Strip (Vita Journal style) */}
          <div className="mt-10 pt-5 border-t border-[#D4D4D4] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-journal-sans text-[14px]">
              {PERIOD_FILTERS.map((pf, idx) => (
                <span key={pf.id} className="inline-flex items-center">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setPeriodFilter(pf.id)}
                    className={`pb-0.5 transition-colors whitespace-nowrap cursor-pointer ${
                      periodFilter === pf.id
                        ? 'text-[#000000] font-semibold underline underline-offset-4 decoration-1 decoration-[#000000]'
                        : 'text-[#555555] hover:text-[#000000]'
                    }`}
                  >
                    {pf.label}
                  </button>
                  {idx < PERIOD_FILTERS.length - 1 && (
                    <span aria-hidden="true" className="ml-0.5 text-[#8A8A8A]">
                      ,
                    </span>
                  )}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-journal-sans">
              <div className="inline-flex border border-[#0B0B0B] bg-[#FFFFFF]">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setViewMode('folios')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                    viewMode === 'folios'
                      ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                      : 'text-[#4A4A4A] hover:text-[#000000]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Plates</span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setViewMode('ledger')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] cursor-pointer transition-colors border-l border-[#0B0B0B] ${
                    viewMode === 'ledger'
                      ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                      : 'text-[#4A4A4A] hover:text-[#000000]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Ledger</span>
                </button>
              </div>

              <select
                aria-label="Filter by theatre"
                value={theatreFilter}
                onChange={(e) => setTheatreFilter(e.target.value as Theatre | 'all')}
                className="bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] text-xs font-journal-sans px-3 py-2 focus:outline-none focus:border-[#3D6EF2]"
              >
                <option value="all">All Theatres</option>
                {theatres.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search campaign, nation, sector..."
                className="bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] placeholder-[#777777] text-xs font-journal-sans px-3.5 py-2 w-60 focus:outline-none focus:border-[#3D6EF2]"
              />

              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  document
                    .getElementById('comparative-casualties')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#3D6EF2] hover:text-[#0B0B0B] font-semibold underline underline-offset-4 cursor-pointer pl-1"
              >
                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Casualty Chart</span>
              </button>

              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/atlas')}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#0B0B0B] hover:text-[#3D6EF2] font-semibold underline underline-offset-4 cursor-pointer pl-1"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Atlas</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Hairline Grid */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10 lg:py-12">
        {filtered.length === 0 ? (
          <div className="border border-[#0B0B0B] bg-[#FFFFFF] p-12 text-center">
            <p className="font-journal-display text-3xl text-[#000000]">
              No campaign dossiers match the active filters.
            </p>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                setPeriodFilter('all');
                setTheatreFilter('all');
                setQuery('');
              }}
              className="mt-4 font-journal-sans text-xs uppercase tracking-[0.14em] text-[#3D6EF2] hover:text-[#000000] underline underline-offset-4 cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            {/* Tier 1: Lead Monograph Feature */}
            {leadBattle && (
              <BrassEngravedFrame variant="parchment" className="p-6 sm:p-10 lg:p-12">
                <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                  <div className="lg:col-span-6">
                    <div className="flex items-center justify-between mb-3 font-journal-sans text-[10.5px] uppercase tracking-[0.14em]">
                      <span className="font-semibold text-[#0B0B0B]">{leadBattle.theatre}</span>
                      <span className="text-[#3D6EF2] font-medium tabular-nums">
                        {leadBattle.dateRange}
                      </span>
                    </div>
                    <div className="border border-[#0B0B0B]">
                      <ArchivalImage
                        assetKey={leadBattle.heroImageKey}
                        aspectClass="aspect-[4/3]"
                        frameClassName="border-0"
                        priority
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <DossierTheatreEmblem theatre={leadBattle.theatre} />
                        <span className="font-journal-sans text-[11px] text-[#3D6EF2] font-semibold tracking-[0.16em] uppercase tabular-nums">
                          Lead Folio I — {leadBattle.period === 'ww1' ? 'First World War' : 'Second World War'}
                        </span>
                      </div>

                      <h2 className="mt-4 font-journal-display text-4xl sm:text-5xl lg:text-[3.6rem] text-[#000000] leading-[1.03]">
                        {leadBattle.title}
                      </h2>
                      <p className="mt-2.5 font-archival-serif italic text-xl text-[#4A4A4A]">
                        {leadBattle.subtitle}
                      </p>

                      <DossierOrnamentalRule
                        folioLabel={formatDossierMonographCode(leadBattle)}
                        className="my-6"
                      />

                      <p className="font-journal-sans text-[15px] text-[#1A1A1A] leading-[1.6]">
                        {leadBattle.overview}
                      </p>

                      <dl className="mt-6 pt-5 border-t border-[#D4D4D4] grid sm:grid-cols-2 gap-4 text-xs font-journal-sans">
                        <div>
                          <dt className="uppercase tracking-[0.12em] text-[#666666] text-[10px]">
                            Sector &amp; Coordinates
                          </dt>
                          <dd className="mt-1 text-[#000000] font-semibold">{leadBattle.locationName}</dd>
                          <dd className="text-[11px] text-[#3D6EF2] tabular-nums mt-0.5">
                            {formatCoordinatesDMS(leadBattle.coordinates[0], leadBattle.coordinates[1])}
                          </dd>
                        </div>
                        <div>
                          <dt className="uppercase tracking-[0.12em] text-[#666666] text-[10px]">
                            Belligerents &amp; Stages
                          </dt>
                          <dd className="mt-1 text-[#000000]">{leadBattle.participatingNations.join(' · ')}</dd>
                          <dd className="text-[11px] text-[#555555] tabular-nums mt-0.5">
                            {leadBattle.phases.length} Documented Operational Phases
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2 font-journal-sans">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/battles/${leadBattle.id}`)}
                        className="inline-flex items-center gap-2.5 bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] px-6 py-3 text-[11.5px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>Open Monograph Dossier</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() =>
                          navigate(
                            `/atlas?year=${leadBattle.startYear}&lat=${leadBattle.coordinates[1]}&lng=${leadBattle.coordinates[0]}`
                          )
                        }
                        className="inline-flex items-center gap-2 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] px-4 py-3 text-[11.5px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Inspect on Atlas</span>
                      </button>
                    </div>
                  </div>
                </div>
              </BrassEngravedFrame>
            )}

            {/* Tier 2: Hairline-Divided Swiss Grid OR Chronological Ledger */}
            {secondaryBattles.length > 0 && (
              <div className="mt-12">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#0B0B0B]">
                  <div className="flex items-baseline gap-3">
                    <h3 className="font-journal-display text-3xl sm:text-4xl text-[#000000]">
                      Exhibition Folio Registry
                    </h3>
                    <span className="font-journal-sans text-xs text-[#3D6EF2] font-medium tabular-nums">
                      ({filtered.length} Dossiers)
                    </span>
                  </div>
                  <span className="font-journal-sans text-[11px] uppercase tracking-[0.14em] text-[#555555]">
                    Ordered Chronologically — 1914–1945
                  </span>
                </div>

                {viewMode === 'folios' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 border-l border-[#0B0B0B]">
                    {secondaryBattles.map((battle, index) => {
                      const folioNum = index + 2;
                      return (
                        <article
                          key={battle.id}
                          onClick={() => navigate(`/battles/${battle.id}`)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              navigate(`/battles/${battle.id}`);
                            }
                          }}
                          className="group bg-[#FFFFFF] hover:bg-[#F7F9FC] border-r border-b border-[#0B0B0B] p-6 flex flex-col justify-between transition-colors cursor-pointer"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 pb-3 mb-4 font-journal-sans text-[10.5px] uppercase tracking-[0.12em]">
                              <span className="font-semibold text-[#0B0B0B]">
                                {battle.theatre}
                              </span>
                              <span className="text-[#3D6EF2] font-medium tabular-nums">
                                {battle.dateRange}
                              </span>
                            </div>

                            <div className="overflow-hidden border border-[#E2E2E2]">
                              <ArchivalImage
                                assetKey={battle.heroImageKey}
                                aspectClass="aspect-[16/10]"
                                frameClassName="border-0 group-hover:scale-[1.02] transition-transform duration-500"
                                showCaption={false}
                              />
                            </div>

                            {/* Vita Journal signature inline bold title + em-dash excerpt */}
                            <p className="mt-5 font-journal-sans text-[14px] leading-[1.52] text-[#1A1A1A]">
                              <strong className="font-semibold text-[#000000] group-hover:text-[#3D6EF2] transition-colors">
                                {battle.title}
                              </strong>
                              {' — '}
                              <span className="line-clamp-3">{battle.overview}</span>
                            </p>
                          </div>

                          <div className="mt-5 pt-3 border-t border-[#E5E5E5] flex items-center justify-between gap-3 font-journal-sans text-[11px]">
                            <span className="text-[#666666] uppercase tracking-[0.1em] tabular-nums">
                              Folio {toRomanNumeral(folioNum)} — {battle.period.toUpperCase()}
                            </span>
                            <span className="inline-flex items-center gap-1 uppercase tracking-[0.1em] text-[#000000] group-hover:text-[#3D6EF2] font-semibold shrink-0">
                              <span>Read</span>
                              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="divide-y divide-[#0B0B0B] border-b border-[#0B0B0B] bg-[#FFFFFF]">
                    {secondaryBattles.map((battle, index) => (
                      <div
                        key={battle.id}
                        onClick={() => navigate(`/battles/${battle.id}`)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/battles/${battle.id}`);
                          }
                        }}
                        className="group py-6 grid lg:grid-cols-12 gap-4 lg:gap-8 items-center cursor-pointer hover:bg-[#F7F9FC] px-3 transition-colors font-journal-sans"
                      >
                        <div className="lg:col-span-2 flex items-center gap-3 text-xs">
                          <DossierTheatreEmblem theatre={battle.theatre} />
                          <div>
                            <div className="tabular-nums font-semibold text-[#000000]">
                              {toRomanNumeral(index + 2)} · {battle.period.toUpperCase()}
                            </div>
                            <div className="text-[#3D6EF2] mt-0.5 text-[11px] tabular-nums">
                              {battle.dateRange}
                            </div>
                          </div>
                        </div>
                        <div className="lg:col-span-4">
                          <h4 className="font-journal-display text-2xl text-[#000000] group-hover:text-[#3D6EF2] transition-colors leading-tight">
                            {battle.title}
                          </h4>
                          <p className="mt-1 font-archival-serif italic text-[16px] text-[#555555]">
                            {battle.subtitle}
                          </p>
                        </div>
                        <div className="lg:col-span-4 text-[13.5px] text-[#333333] leading-relaxed line-clamp-2">
                          {battle.overview}
                        </div>
                        <div className="lg:col-span-2 flex lg:justify-end items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[#000000] group-hover:text-[#3D6EF2] font-semibold whitespace-nowrap">
                          <span>Open Folio</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Interactive Recharts Comparative Casualty & Troop Strength Visualization */}
        <div id="comparative-casualties" className="mt-16 scroll-mt-24">
          <RechartsCasualtyComparisonChart
            onOpenBattle={(id) => navigate(`/battles/${id}`)}
            onOpenFullStats={() => navigate('/statistics')}
          />
        </div>
      </section>
    </div>
  );
}

function BattleDossierView({
  battle,
  onBack,
}: {
  battle: BattleRecord;
  onBack: () => void;
}) {
  const { navigate } = useArchiveRouter();
  const { isSpeaking, speakNarration, stopNarration, markArtefactsDossierViewedBatch } =
    useMuseumExperience();
  const [activePhaseIndex, setActivePhaseIndex] = useState(0);

  const linkedArtefactIds = useMemo(
    () => resolveArtefactIdsForBattle(battle.id, ARTEFACTS),
    [battle.id]
  );

  useEffect(() => {
    if (linkedArtefactIds.length > 0) {
      markArtefactsDossierViewedBatch(linkedArtefactIds);
    }
  }, [linkedArtefactIds, markArtefactsDossierViewedBatch]);

  const orderedBattles = useMemo(
    () => [...BATTLES].sort((a, b) => a.startYear - b.startYear),
    []
  );
  const currentIdx = orderedBattles.findIndex((b) => b.id === battle.id);
  const prevBattle = currentIdx > 0 ? orderedBattles[currentIdx - 1] : undefined;
  const nextBattle =
    currentIdx >= 0 && currentIdx < orderedBattles.length - 1
      ? orderedBattles[currentIdx + 1]
      : undefined;

  const relatedTech = useMemo(
    () => TECHNOLOGIES.filter((t) => battle.weaponsAndTechIds.includes(t.id)),
    [battle]
  );
  const relatedDocs = useMemo(
    () => DOCUMENTS.filter((d) => battle.relatedDocumentIds.includes(d.id)),
    [battle]
  );
  const relatedEvents = useMemo(
    () => TIMELINE_EVENTS.filter((ev) => battle.relatedEventIds.includes(ev.id)),
    [battle]
  );
  const relatedBattles = useMemo(
    () => BATTLES.filter((b) => battle.relatedBattleIds.includes(b.id)),
    [battle]
  );
  const casualtySource = SOURCE_MAP[battle.casualties.sourceId];

  const folioCode = formatDossierMonographCode(battle);
  const readingMinutes = useMemo(
    () =>
      estimateReadingMinutes([
        battle.overview,
        battle.strategicContext,
        battle.militaryStrategy,
        battle.humanImpact,
        battle.outcomes,
        battle.historiographicalNote,
      ]),
    [battle]
  );

  const chapters: DossierChapterItem[] = useMemo(
    () => [
      { id: 'dossier-phases', numeral: '01', label: 'Phases' },
      { id: 'dossier-prelude', numeral: '02', label: 'Prelude' },
      { id: 'dossier-doctrine', numeral: '03', label: 'Doctrine' },
      { id: 'dossier-human', numeral: '04', label: 'Witness' },
      { id: 'dossier-outcomes', numeral: '05', label: 'Outcomes' },
      { id: 'dossier-historiography', numeral: '06', label: 'Sources' },
    ],
    []
  );

  const primarySources = useMemo(() => getBattlePrimarySources(battle), [battle]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B]">
      {/* Vita Architecture Journal Article Post Masthead (Centered Light Serif + Cobalt Date) */}
      <section className="bg-[#FFFFFF] border-b border-[#0B0B0B]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 pt-8 pb-12 lg:pt-10 lg:pb-16">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-4 border-b border-[#E5E5E5]">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={onBack}
              className="inline-flex items-center gap-2 font-journal-sans text-[11.5px] uppercase tracking-[0.14em] text-[#0B0B0B] hover:text-[#3D6EF2] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Dossiers</span>
            </button>

            <div className="flex flex-wrap items-center gap-4 font-journal-sans text-[11.5px] text-[#555555] tabular-nums">
              <span className="text-[#0B0B0B] font-semibold uppercase tracking-[0.1em]">
                {folioCode}
              </span>
              <span aria-hidden="true">—</span>
              <span>{readingMinutes} min read</span>
              <ArchivalWaxSeal label={battle.period.toUpperCase()} size={36} />
            </div>
          </div>

          <div className="max-w-4xl mx-auto text-center">
            <h1 className="font-journal-display text-4xl sm:text-5xl lg:text-[4.25rem] leading-[1.06] tracking-[-0.02em] text-[#000000]">
              {battle.title}
            </h1>
            <p className="mt-4 font-journal-sans text-[12px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold tabular-nums">
              {battle.dateRange} · {battle.theatre}
            </p>
            <p className="mt-5 font-archival-serif italic text-xl sm:text-2xl text-[#3A3A3A] max-w-2xl mx-auto leading-snug">
              {battle.subtitle}
            </p>
          </div>

          <div className="mt-10 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 border border-[#0B0B0B]">
              <ArchivalImage
                assetKey={battle.heroImageKey}
                aspectClass="aspect-[16/10]"
                frameClassName="border-0"
                priority
              />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <p className="font-journal-sans text-[15px] text-[#1A1A1A] leading-[1.62]">
                {battle.overview}
              </p>

              <dl className="pt-5 border-t border-[#0B0B0B] grid grid-cols-1 gap-4 text-xs font-journal-sans">
                <div>
                  <dt className="uppercase tracking-[0.12em] text-[#666666] text-[10px]">
                    Sector &amp; Geographic Bearing
                  </dt>
                  <dd className="mt-1 text-[#000000] text-sm font-semibold">
                    {battle.locationName}
                  </dd>
                  <dd className="mt-0.5 text-[#3D6EF2] tabular-nums">
                    {formatCoordinatesDMS(battle.coordinates[0], battle.coordinates[1])}
                  </dd>
                </div>
                <div className="pt-3 border-t border-[#E5E5E5]">
                  <dt className="uppercase tracking-[0.12em] text-[#666666] text-[10px]">
                    Participating Belligerents
                  </dt>
                  <dd className="mt-1 text-[#000000] text-sm leading-relaxed">
                    {battle.participatingNations.join(' · ')}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-2.5 font-journal-sans">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() =>
                    navigate(
                      `/atlas?year=${battle.startYear}&lat=${battle.coordinates[1]}&lng=${battle.coordinates[0]}`
                    )
                  }
                  className="inline-flex items-center gap-2 bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] px-4 py-2.5 text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Inspect on Atlas</span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() =>
                    isSpeaking
                      ? stopNarration()
                      : speakNarration(
                          `${battle.title}. ${battle.subtitle}. ${battle.overview} ${battle.strategicContext}`
                        )
                  }
                  className="inline-flex items-center gap-2 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] px-4 py-2.5 text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isSpeaking ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isSpeaking ? 'Stop Audio' : 'Listen'}</span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(`/research?q=${encodeURIComponent(battle.title)}`)}
                  className="inline-flex items-center gap-2 border border-[#D4D4D4] bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#0B0B0B] px-4 py-2.5 text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Research</span>
                </button>
              </div>

              {linkedArtefactIds.length > 0 && (
                <div
                  data-testid="battle-dossier-unlock-note"
                  className="inline-flex flex-wrap items-center gap-2.5 border border-[#3D6EF2] bg-[#F4F7FE] px-3.5 py-2 text-xs text-[#0B0B0B] font-journal-sans"
                >
                  <Check className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0" aria-hidden="true" />
                  <span className="text-[11.5px]">
                    {linkedArtefactIds.length} linked{' '}
                    {linkedArtefactIds.length === 1 ? 'relic' : 'relics'} unlocked for collection
                  </span>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(battle.period === 'ww1' ? '/ww1' : '/ww2')}
                    className="text-[11px] uppercase tracking-[0.1em] text-[#3D6EF2] hover:text-[#000000] font-semibold underline underline-offset-2 cursor-pointer"
                  >
                    Open Collection
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Exhibition Chapter Navigation & Reading Progress Hairline */}
      <DossierChapterRail chapters={chapters} folioCode={folioCode} />

      {/* Main Asymmetric Reading Salon (8/4 Curatorial Broadsheet) */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 grid lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-8 space-y-12">
          {/* Interactive Cartographic Phase Plate & Tactical Replay Overlay */}
          <DossierTacticalPlate
            battle={battle}
            battleTitle={battle.title}
            battleYear={battle.startYear}
            phases={battle.phases}
            activePhaseIndex={activePhaseIndex}
            onSelectPhase={setActivePhaseIndex}
            onOpenAtlas={(lng, lat, yr) =>
              navigate(`/atlas?year=${yr ?? battle.startYear}&lat=${lat}&lng=${lng}`)
            }
          />

          {/* Crisp White Hairline Monograph Body */}
          <BrassEngravedFrame variant="parchment" className="relative p-7 sm:p-10 lg:p-12 space-y-12">
            <div className="relative pb-5 border-b border-[#0B0B0B] flex flex-wrap items-center justify-between gap-3">
              <span className="font-journal-sans text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                Archival Monograph — {folioCode}
              </span>
              <span className="archival-rubber-stamp font-journal-sans text-[9.5px] font-semibold uppercase px-2.5 py-0.5 select-none">
                Annotated Copy
              </span>
            </div>

            {(() => {
              const marginNotes = getDossierMarginNotes(battle.id, battle.theatre, battle.startYear);
              const renderMarginNote = (entry: DossierMarginNote) => (
                <aside className="archival-margin-note mt-5 xl:mt-8" aria-label={`Margin note: ${entry.label}`}>
                  <div className="flex items-baseline gap-1.5 font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                    <span>{entry.marker}</span>
                    <span>—</span>
                    <span>{entry.label}</span>
                  </div>
                  <p className="mt-1.5 font-archival-serif italic text-[16px] leading-snug text-[#1A1A1A]">
                    {entry.note}
                  </p>
                  {entry.citation && (
                    <p className="mt-1 font-journal-sans text-[10px] text-[#666666]">
                      {entry.citation}
                    </p>
                  )}
                </aside>
              );

              return (
                <>
                  {/* Section I: Strategic Context */}
                  <div id="dossier-prelude" className="relative scroll-mt-32 grid xl:grid-cols-12 gap-x-8 items-start">
                    <div className="xl:col-span-8 max-w-prose">
                      <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-2">
                        Chapter I — Strategic Prelude
                      </p>
                      <h2 className="font-journal-display text-3xl sm:text-[2.4rem] leading-[1.08] text-[#000000]">
                        Strategic Context &amp; Prelude
                      </h2>
                      <p className="mt-5 font-archival-serif text-[20px] sm:text-[21px] text-[#0B0B0B] leading-[1.72] editorial-dropcap">
                        {battle.strategicContext}
                      </p>
                    </div>
                    <div className="xl:col-span-4">{renderMarginNote(marginNotes.prelude)}</div>
                  </div>

                  <DossierOrnamentalRule folioLabel="Operational Doctrine" />

                  {/* Section II: Military Strategy */}
                  <div id="dossier-doctrine" className="relative scroll-mt-32 grid xl:grid-cols-12 gap-x-8 items-start">
                    <div className="xl:col-span-8 max-w-prose">
                      <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-2">
                        Chapter II — Doctrine &amp; Logistics
                      </p>
                      <h2 className="font-journal-display text-3xl sm:text-[2.4rem] leading-[1.08] text-[#000000]">
                        Military Strategy &amp; Operational Execution
                      </h2>
                      <p className="mt-5 font-archival-serif text-[20px] sm:text-[21px] text-[#0B0B0B] leading-[1.72]">
                        {battle.militaryStrategy}
                      </p>
                    </div>
                    <div className="xl:col-span-4">{renderMarginNote(marginNotes.doctrine)}</div>
                  </div>

                  {/* Centered Vita Journal Pull-Quote Callout */}
                  <DossierPullQuote
                    eyebrow="Key Campaign Synthesis"
                    quote={battle.outcomes}
                    attribution={`${battle.title} — ${battle.dateRange}`}
                  />

                  {/* Section III: Human Impact */}
                  <div id="dossier-human" className="relative scroll-mt-32 grid xl:grid-cols-12 gap-x-8 items-start">
                    <div className="xl:col-span-8 max-w-prose">
                      <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-2">
                        Chapter III — Soldier &amp; Civilian Endurance
                      </p>
                      <h2 className="font-journal-display text-3xl sm:text-[2.4rem] leading-[1.08] text-[#000000]">
                        Human Impact &amp; Lived Reality
                      </h2>
                      <p className="mt-5 font-archival-serif text-[20px] sm:text-[21px] text-[#0B0B0B] leading-[1.72]">
                        {battle.humanImpact}
                      </p>
                    </div>
                    <div className="xl:col-span-4">{renderMarginNote(marginNotes.human)}</div>
                  </div>

                  {/* Primary Source Evidence Folio — Hairline Architectural Grid */}
                  <div id="dossier-primary-sources" className="relative scroll-mt-32 pt-4">
                    <PrimarySourceArtifactDeck
                      bundle={primarySources}
                      mode="full"
                      theme="light"
                      heading="Eyewitness Testimonies, Field Telegrams & Official Dispatches"
                      isSpeaking={isSpeaking}
                      onSpeak={speakNarration}
                      onStop={stopNarration}
                    />
                  </div>

                  <DossierOrnamentalRule folioLabel="Statistical Ledger" />

                  {/* Section IV: Outcomes & Casualty Methodology */}
                  <div id="dossier-outcomes" className="relative scroll-mt-32 space-y-6">
                    <div className="max-w-prose">
                      <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-2">
                        Chapter IV — Consequence &amp; Reckoning
                      </p>
                      <h2 className="font-journal-display text-3xl sm:text-[2.4rem] leading-[1.08] text-[#000000]">
                        Strategic Outcomes &amp; Casualty Assessment
                      </h2>
                      <p className="mt-5 font-archival-serif text-[20px] sm:text-[21px] text-[#0B0B0B] leading-[1.72]">
                        {battle.outcomes}
                      </p>
                    </div>

                    <div className="archival-dispatch-folio p-6 sm:p-8 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#0B0B0B] font-journal-sans">
                        <p className="text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                          Casualty Documentation &amp; Definition Scope
                        </p>
                        {casualtySource && (
                          <span className="text-[11px] text-[#555555] tabular-nums">
                            {casualtySource.referenceCode}
                          </span>
                        )}
                      </div>
                      <p className="font-journal-display text-2xl sm:text-3xl text-[#000000] leading-snug">
                        {battle.casualties.summary}
                      </p>
                      <p className="font-journal-sans text-[14px] text-[#333333] leading-relaxed">
                        {battle.casualties.definitionNote}
                      </p>
                      {casualtySource && (
                        <p className="pt-2 font-journal-sans text-[11px] text-[#3D6EF2]">
                          Repository Citation — {casualtySource.institution}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Section V: Historiography */}
                  <div
                    id="dossier-historiography"
                    className="relative scroll-mt-32 pt-6 border-t border-[#0B0B0B] grid xl:grid-cols-12 gap-x-8 items-start"
                  >
                    <div className="xl:col-span-8 max-w-prose">
                      <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                        Chapter V — Historiographical Debate &amp; Evidentiary Notes
                      </p>
                      <p className="mt-3 font-archival-serif italic text-[21px] text-[#0B0B0B] leading-relaxed">
                        {battle.historiographicalNote}
                      </p>
                    </div>
                    <div className="xl:col-span-4">{renderMarginNote(marginNotes.historiography)}</div>
                  </div>
                </>
              );
            })()}
          </BrassEngravedFrame>

          {/* Folio Page Turn Navigation (Prev / Next Campaign) */}
          <div className="grid sm:grid-cols-2 border border-[#0B0B0B] divide-y sm:divide-y-0 sm:divide-x divide-[#0B0B0B] font-journal-sans">
            {prevBattle ? (
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate(`/battles/${prevBattle.id}`)}
                className="text-left p-6 bg-[#FFFFFF] hover:bg-[#F7F9FC] transition-colors cursor-pointer group"
              >
                <span className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                  <span>Previous Folio</span>
                </span>
                <p className="mt-2 font-journal-display text-2xl text-[#000000] group-hover:text-[#3D6EF2] leading-tight">
                  {prevBattle.title}
                </p>
                <p className="text-[11px] text-[#666666] mt-1 tabular-nums">
                  {prevBattle.dateRange}
                </p>
              </button>
            ) : (
              <div className="bg-[#FAF9F7]" />
            )}

            {nextBattle && (
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate(`/battles/${nextBattle.id}`)}
                className="text-left sm:text-right p-6 bg-[#FFFFFF] hover:bg-[#F7F9FC] transition-colors cursor-pointer group"
              >
                <span className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  <span>Next Folio</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
                <p className="mt-2 font-journal-display text-2xl text-[#000000] group-hover:text-[#3D6EF2] leading-tight">
                  {nextBattle.title}
                </p>
                <p className="text-[11px] text-[#666666] mt-1 tabular-nums">
                  {nextBattle.dateRange}
                </p>
              </button>
            )}
          </div>
        </div>

        {/* Right Margin Curatorial Index Column */}
        <aside className="lg:col-span-4 lg:sticky lg:top-32 space-y-6 font-journal-sans">
          <div className="archival-testimony-sheet p-6 sm:p-7 space-y-7">
            <div className="flex items-center justify-between pb-4 border-b border-[#0B0B0B]">
              <div>
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Curatorial Index
                </p>
                <h3 className="font-journal-display text-2xl text-[#000000] mt-0.5">
                  Orders &amp; Cross-Links
                </h3>
              </div>
              <DossierCompassSeal label="INDEX" size={48} />
            </div>

            {/* Principal Formations */}
            <div>
              <h4 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
                <Layers className="w-3.5 h-3.5" />
                <span>Principal Formations</span>
              </h4>
              <ul className="mt-3 divide-y divide-[#E5E5E5] text-[13px] text-[#222222]">
                {battle.formations.map((f) => (
                  <li key={f} className="py-2">
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate(`/technology?oob=${battle.id}#order-of-battle`)}
                className="mt-3 w-full inline-flex items-center justify-between px-3 py-2 border border-[#0B0B0B] bg-[#F6F8FC] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer"
              >
                <span>Inspect Order of Battle Tree</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Commanders */}
            <div className="pt-5 border-t border-[#0B0B0B]">
              <h4 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
                <Users className="w-3.5 h-3.5" />
                <span>Commanders &amp; Leadership</span>
              </h4>
              <ul className="mt-3 divide-y divide-[#E5E5E5]">
                {battle.commanders.map((cmd) => {
                  const linkedPerson = cmd.personId
                    ? PEOPLE_PROFILES.find((p) => p.id === cmd.personId)
                    : undefined;
                  return (
                    <li key={cmd.name} className="py-2.5">
                      {linkedPerson ? (
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => navigate(`/people/${linkedPerson.id}`)}
                          className="text-left group w-full cursor-pointer flex items-center gap-3"
                        >
                          <PersonPortrait
                            name={linkedPerson.fullName}
                            lifespan={linkedPerson.lifespan}
                            portraitImageKey={linkedPerson.portraitImageKey}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-journal-sans font-semibold text-[13.5px] text-[#000000] group-hover:text-[#1D4ED8] transition-colors flex items-center justify-between gap-2">
                              <span className="truncate">{cmd.name}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                            </div>
                            <div className="text-[11px] text-[#666666] mt-0.5 truncate">
                              {cmd.affiliation} · Biography Dossier
                            </div>
                          </div>
                        </button>
                      ) : (
                        <div>
                          <div className="font-journal-sans font-semibold text-[13.5px] text-[#000000]">{cmd.name}</div>
                          <div className="text-[11px] text-[#666666] mt-0.5">
                            {cmd.affiliation}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Weapons & Systems */}
            {relatedTech.length > 0 && (
              <div className="pt-5 border-t border-[#0B0B0B]">
                <h4 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Weapons &amp; Systems</span>
                </h4>
                <ul className="mt-3 space-y-2.5">
                  {relatedTech.map((tech) => (
                    <li key={tech.id}>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/technology?tech=${tech.id}`)}
                        className="text-left w-full group cursor-pointer"
                      >
                        <div className="font-journal-sans font-semibold text-[13.5px] text-[#000000] group-hover:text-[#3D6EF2] transition-colors">
                          {tech.name}
                        </div>
                        <div className="text-[11px] text-[#666666] tabular-nums">
                          {tech.category} · {tech.introducedYear}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Linked Archival Documents */}
            {relatedDocs.length > 0 && (
              <div className="pt-5 border-t border-[#0B0B0B]">
                <h4 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Linked Primary Documents</span>
                </h4>
                <ul className="mt-3 space-y-2.5">
                  {relatedDocs.map((doc) => (
                    <li key={doc.id}>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/documents?doc=${doc.id}`)}
                        className="text-left w-full group cursor-pointer"
                      >
                        <div className="font-journal-sans font-semibold text-[13px] text-[#000000] group-hover:text-[#3D6EF2] transition-colors">
                          {doc.title}
                        </div>
                        <div className="text-[11px] text-[#666666] mt-0.5 tabular-nums">
                          {doc.dateLabel} · {doc.repository}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Timeline Chronology */}
            {relatedEvents.length > 0 && (
              <div className="pt-5 border-t border-[#0B0B0B]">
                <h4 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Timeline Milestones</span>
                </h4>
                <ul className="mt-3 space-y-2.5">
                  {relatedEvents.map((ev) => (
                    <li key={ev.id}>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/timeline?event=${ev.id}`)}
                        className="text-left w-full group cursor-pointer"
                      >
                        <div className="text-[11px] font-medium text-[#3D6EF2] tabular-nums">{ev.dateLabel}</div>
                        <div className="font-journal-sans font-medium text-[13px] text-[#000000] group-hover:text-[#3D6EF2] transition-colors">
                          {ev.title}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Related Campaigns */}
            {relatedBattles.length > 0 && (
              <div className="pt-5 border-t border-[#0B0B0B]">
                <h4 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Related Campaign Dossiers
                </h4>
                <div className="mt-3 space-y-2">
                  {relatedBattles.map((rb) => (
                    <button
                      key={rb.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/battles/${rb.id}`)}
                      className="w-full text-left flex items-center justify-between text-[13px] text-[#000000] hover:text-[#3D6EF2] py-1 cursor-pointer transition-colors"
                    >
                      <span className="font-journal-sans font-medium">{rb.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#3D6EF2]" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Provenance & Repositories Card */}
          <div className="archival-telegram-slip p-6 font-journal-sans">
            <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold pb-3 border-b border-[#0B0B0B]">
              Archival Repositories Cited
            </h3>
            <ul className="mt-4 space-y-3 text-xs">
              {battle.sourceIds.map((sid) => {
                const src = SOURCE_MAP[sid];
                if (!src) return null;
                return (
                  <li key={sid} className="pb-3 border-b border-[#D4D4D4] last:border-0 last:pb-0">
                    <div className="text-[#000000] font-semibold">{src.institution}</div>
                    <div className="text-[#333333] mt-0.5">{src.title}</div>
                    <div className="text-[11px] text-[#3D6EF2] mt-1 tabular-nums">
                      {src.referenceCode} · {src.verificationStatus}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </section>
    </div>
  );
}
