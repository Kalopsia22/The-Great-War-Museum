import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronRight,
  Compass,
  Glasses,
  Heart,
  Landmark,
  LayoutGrid,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import { useMuseumExperience } from '../context/MuseumExperienceContext';
import { ARTEFACTS, MUSEUM_GALLERIES } from '../data/museumAndArchive';
import { searchArchiveCorpus } from '../utils/archiveEngine';
import {
  filterAndCountSearchResults,
  resolveCrossRefsForResult,
  type SearchEraFilter,
} from '../utils/searchCrossRefs';
import { formatMuseumProgressSummary } from '../utils/museumOpening';
import { SUPPORTED_LANGUAGES, translate, type MuseumLanguage } from '../utils/i18n';

const PRIMARY_SPACES = [
  { label: 'Main Rotunda Courtyard', path: '/?view=rotunda' },
  { label: 'First World War Gateway (1914–1918)', path: '/museum?view=vestibule_ww1' },
  { label: 'Second World War Gateway (1939–1945)', path: '/museum?view=vestibule_ww2' },
  { label: 'Artefacts & Relics Gallery', path: '/museum?view=amphitheatre' },
  { label: 'Documentary Auditorium', path: '/museum?view=wing_auditorium' },
  { label: 'Spiral Rotunda Galleries', path: '/museum?view=rotunda' },
  { label: 'Cartographic Atlas', path: '/atlas' },
];

const ARCHIVE_CHAPTERS = [
  { label: 'Holdings & Accession Dossier', path: '/museum?dossier=holdings' },
  { label: '3D Trench Cross-Section', path: '/museum?dossier=trench' },
  { label: 'Wartime Radio & Oral History', path: '/museum?dossier=radio' },
  { label: 'First World War (1914–1918)', path: '/ww1' },
  { label: 'Second World War (1939–1945)', path: '/ww2' },
  { label: 'Interactive Timeline', path: '/timeline' },
  { label: 'Battles & Campaigns', path: '/battles' },
  { label: 'Campaign Statistics & Data', path: '/statistics' },
  { label: 'Witnesses & People', path: '/people' },
  { label: 'Medals & Ribbon-Bar Catalog', path: '/medals' },
  { label: 'Weapons & Technology', path: '/technology' },
  { label: 'Primary Documents', path: '/documents' },
  { label: 'Aftermath & Diplomacy', path: '/aftermath' },
  { label: 'Research & Librarian', path: '/research' },
];

export function DirectorySearchModal() {
  const {
    isDirectoryOpen,
    setDirectoryOpen,
    navigate,
    pathname,
    initialSearchQuery,
    editorialDrafts,
    reducedMotion,
    setReducedMotion,
  } = useArchiveRouter();

  const {
    language,
    setLanguage,
    savedArtefactIds,
    visitedGalleryIds,
    setCollectionDrawerOpen,
    setExhibitionModalOpen,
    setVrMode,
  } = useMuseumExperience();

  const [query, setQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState<string>('All');
  const [eraFilter, setEraFilter] = useState<SearchEraFilter>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isDirectoryOpen) {
      if (initialSearchQuery) setQuery(initialSearchQuery);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isDirectoryOpen, initialSearchQuery]);

  const rawResults = useMemo(
    () => (query.trim().length >= 2 ? searchArchiveCorpus(query, editorialDrafts) : []),
    [query, editorialDrafts]
  );

  const { filtered: filteredResults, entityCounts } = useMemo(
    () => filterAndCountSearchResults(rawResults, entityFilter, eraFilter),
    [rawResults, entityFilter, eraFilter]
  );

  const visibleResults = useMemo(() => filteredResults.slice(0, 18), [filteredResults]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, entityFilter, eraFilter]);

  const visitSummary = useMemo(
    () =>
      formatMuseumProgressSummary({
        visitedGalleries: visitedGalleryIds.length,
        totalGalleries: MUSEUM_GALLERIES.length,
        savedArtefacts: savedArtefactIds.length,
        totalArtefacts: ARTEFACTS.length,
      }),
    [visitedGalleryIds.length, savedArtefactIds.length]
  );

  return (
    <AnimatePresence>
      {isDirectoryOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Museum Directory and Archive Search"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#0B0B0B] overflow-y-auto flex flex-col justify-between font-journal-sans print:hidden"
        >
          <div className="max-w-[1260px] w-full mx-auto px-5 sm:px-8 pt-6 pb-8 flex-1 flex flex-col justify-between gap-6">
            {/* Top Header */}
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#0B0B0B]">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/')}
                className="inline-flex items-center gap-2.5 text-[#000000] hover:text-[#3D6EF2] transition-colors cursor-pointer"
              >
                <Landmark className="w-4 h-4 text-[#3D6EF2]" aria-hidden="true" />
                <span className="font-journal-display text-xl sm:text-2xl tracking-[-0.005em] whitespace-nowrap">
                  {translate(language, 'brandTitle')}
                </span>
              </button>

              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setDirectoryOpen(false)}
                aria-label="Close Museum Navigation"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[11px] uppercase tracking-[0.12em] font-medium text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer"
              >
                <span>Close</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Global Archive Search Strip */}
            <div className="w-full">
              <label htmlFor="global-archive-search" className="sr-only">
                Search museum galleries, battles, people, artefacts, and documents
              </label>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#3D6EF2] absolute left-4 pointer-events-none" aria-hidden="true" />
                <input
                  ref={inputRef}
                  id="global-archive-search"
                  data-testid="global-search-input"
                  type="text"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (visibleResults.length === 0) return;
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setSelectedIndex((i) => (i + 1) % visibleResults.length);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setSelectedIndex((i) => (i - 1 + visibleResults.length) % visibleResults.length);
                    } else if (e.key === 'Enter' && visibleResults[selectedIndex]) {
                      e.preventDefault();
                      navigate(visibleResults[selectedIndex].route);
                    }
                  }}
                  placeholder="Search artefacts, Verdun, Enigma, Victoria Cross, Normandy, documents..."
                  className="w-full rounded-none bg-[#F7F7F5] border border-[#0B0B0B] focus:border-[#3D6EF2] pl-11 pr-24 py-3.5 text-sm text-[#0B0B0B] placeholder:text-[#666666] focus:outline-none"
                />
                {query.trim().length > 0 && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      setQuery('');
                      setEntityFilter('All');
                      setEraFilter('all');
                      inputRef.current?.focus();
                    }}
                    className="absolute right-3 px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-[#555555] hover:text-[#0B0B0B] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Quick discovery suggestions when empty */}
              {query.trim().length < 2 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="uppercase tracking-[0.12em] text-[#666666] text-[10px]">Try:</span>
                  {['Verdun', 'Enigma', 'Spitfire', 'Victoria Cross', 'Normandy', 'Somme'].map((term) => (
                    <button
                      key={term}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        setQuery(term);
                        setEntityFilter('All');
                      }}
                      className="px-2.5 py-0.5 border border-[#0B0B0B]/25 bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] transition-colors cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              )}

              {query.trim().length >= 2 && (
                <div
                  data-testid="global-search-results-panel"
                  className="mt-3 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] p-4 sm:p-5 space-y-3"
                >
                  {/* Filter bar: Entity type counts + Era filter */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#0B0B0B]/15">
                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter results by record type">
                      {Object.entries(entityCounts).map(([type, count]) => {
                        const active = entityFilter === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            data-uiverse-raw="true"
                            data-testid={`search-filter-type-${type.toLowerCase().replace(/\s+/g, '-')}`}
                            onClick={() => setEntityFilter(type)}
                            className={`px-2.5 py-1 border text-[10px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                                : 'bg-[#FFFFFF] border-[#0B0B0B]/25 text-[#333333] hover:border-[#3D6EF2] hover:text-[#3D6EF2]'
                            }`}
                          >
                            {type} <span className="tabular-nums opacity-75">({count})</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex border border-[#0B0B0B]" role="group" aria-label="Filter by era">
                        {(
                          [
                            ['all', 'All Eras'],
                            ['ww1', 'WWI'],
                            ['interwar', 'Interwar'],
                            ['ww2', 'WWII'],
                          ] as const
                        ).map(([id, label], idx) => (
                          <button
                            key={id}
                            type="button"
                            data-uiverse-raw="true"
                            data-testid={`search-filter-era-${id}`}
                            onClick={() => setEraFilter(id)}
                            className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.1em] font-semibold cursor-pointer transition-colors ${
                              idx > 0 ? 'border-l border-[#0B0B0B]' : ''
                            } ${
                              eraFilter === id
                                ? 'bg-[#3D6EF2] text-[#FFFFFF]'
                                : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/research?q=${encodeURIComponent(query.trim())}`)}
                        className="hidden sm:inline text-[10.5px] uppercase tracking-[0.12em] text-[#3D6EF2] hover:text-[#000000] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        Research Desk →
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#555555] tabular-nums">
                    Showing {visibleResults.length} of {filteredResults.length} cross-referenced{' '}
                    {filteredResults.length === 1 ? 'record' : 'records'} matching &ldquo;{query.trim()}&rdquo;
                  </p>

                  {visibleResults.length === 0 ? (
                    <p className="py-3 font-archival-serif text-[17px] text-[#555555]">
                      No digitized records matched those filters. Try switching to All Eras or All record types.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#D4D4D4] max-h-80 overflow-y-auto">
                      {visibleResults.map((item, idx) => {
                        const crossRefs = resolveCrossRefsForResult(item);
                        const isHighlighted = idx === selectedIndex;
                        return (
                          <li
                            key={`${item.entityType}-${item.id}`}
                            className={`py-3 px-2.5 transition-colors ${
                              isHighlighted ? 'bg-[#F6F8FC]' : 'hover:bg-[#F7F7F5]'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => navigate(item.route)}
                                className="flex-1 text-left min-w-0 cursor-pointer"
                              >
                                <span className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                                  {item.entityType} · {item.date}
                                </span>
                                <p className="font-journal-display text-[21px] text-[#000000] leading-tight mt-0.5 hover:text-[#3D6EF2] transition-colors">
                                  {item.title}
                                </p>
                                <p className="text-[12px] text-[#555555] mt-1 line-clamp-1">
                                  {item.summary}
                                </p>
                              </button>

                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => navigate(item.route)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.12em] font-semibold text-[#0B0B0B] shrink-0 cursor-pointer transition-colors self-start"
                              >
                                <span>Inspect</span>
                                <ArrowRight className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </div>

                            {crossRefs.length > 0 && (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <span className="text-[9.5px] uppercase tracking-[0.12em] text-[#777777] mr-0.5">
                                  Linked:
                                </span>
                                {crossRefs.map((ref) => (
                                  <button
                                    key={`${item.id}-${ref.route}`}
                                    type="button"
                                    data-uiverse-raw="true"
                                    onClick={() => navigate(ref.route)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#0B0B0B]/20 bg-[#FFFFFF] hover:border-[#3D6EF2] hover:text-[#3D6EF2] text-[10px] uppercase tracking-[0.1em] text-[#222222] transition-colors cursor-pointer"
                                  >
                                    {ref.kind === 'atlas' ? (
                                      <MapPin className="w-2.5 h-2.5 text-[#3D6EF2]" aria-hidden="true" />
                                    ) : ref.kind === 'museum' ? (
                                      <Compass className="w-2.5 h-2.5 text-[#3D6EF2]" aria-hidden="true" />
                                    ) : null}
                                    <span>{ref.label}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* 3-Column Sharp Hairline Editorial Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 border border-[#0B0B0B] divide-y md:divide-y-0 md:divide-x divide-[#0B0B0B] items-stretch">
              {/* Left Index Navigation */}
              <nav
                aria-label="Museum rooms and historical archives"
                className="md:col-span-5 bg-[#FFFFFF] p-6 sm:p-8 flex flex-col justify-between min-h-[380px]"
              >
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-3">
                    Spatial Galleries
                  </p>
                  {PRIMARY_SPACES.map((item) => {
                    const isActive = pathname === item.path.split('?')[0];
                    return (
                      <button
                        key={item.path}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(item.path)}
                        className={`block w-full text-left font-journal-display text-2xl sm:text-[26px] leading-[1.2] transition-colors cursor-pointer ${
                          isActive
                            ? 'text-[#3D6EF2]'
                            : 'text-[#000000] hover:text-[#3D6EF2]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-6 mt-6 border-t border-[#D4D4D4]">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-2.5">
                    Historical Dossiers &amp; Collections
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-[12px] text-[#333333]">
                    {ARCHIVE_CHAPTERS.map((chap) => (
                      <button
                        key={chap.path}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(chap.path)}
                        className="hover:text-[#3D6EF2] hover:underline underline-offset-4 cursor-pointer"
                      >
                        {chap.label}
                      </button>
                    ))}
                  </div>
                </div>
              </nav>

              {/* Center Stacked Actions */}
              <div className="md:col-span-3 flex flex-col divide-y divide-[#0B0B0B]">
                <div className="flex-1 bg-[#F7F7F5] p-6 flex flex-col justify-between min-h-[185px]">
                  <div className="space-y-1.5">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                      Study Folio
                    </p>
                    <p className="font-archival-serif text-[20px] leading-snug text-[#000000]">
                      Rediscover your saved war objects &amp; print a shareable study sheet.
                    </p>
                  </div>
                  <div className="pt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        setDirectoryOpen(false);
                        setCollectionDrawerOpen(true);
                      }}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-none border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10.5px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>My Collection ({savedArtefactIds.length})</span>
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate('/folio')}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.1em] font-medium transition-colors cursor-pointer"
                    >
                      <span>Print Folio</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 bg-[#FFFFFF] p-6 flex flex-col justify-between min-h-[185px]">
                  <div className="space-y-1.5">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                      Exhibitions
                    </p>
                    <p className="font-archival-serif text-[20px] leading-snug text-[#000000]">
                      Explore curated exhibitions &amp; 1914–1945 archival dossiers.
                    </p>
                  </div>
                  <div className="pt-4">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        setDirectoryOpen(false);
                        if (pathname !== '/' && pathname !== '/museum') {
                          navigate('/museum');
                        }
                        setExhibitionModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>All Exhibitions</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Visit Progress & Floorplan */}
              <div className="md:col-span-4 bg-[#F6F8FC] p-6 sm:p-8 flex flex-col justify-between min-h-[380px]">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Explore the map of your visit
                </p>

                <div className="space-y-5 my-6">
                  <div>
                    <div className="flex items-baseline gap-1 font-journal-display leading-none tabular-nums">
                      <span className="text-6xl sm:text-7xl text-[#000000]">
                        {visitSummary.galleriesExplored}
                      </span>
                      <span className="text-3xl sm:text-4xl text-[#3D6EF2]">
                        /{visitSummary.totalGalleries}
                      </span>
                    </div>
                    <p className="text-[13px] font-medium text-[#0B0B0B] mt-2">
                      Museum galleries explored ({visitSummary.galleriesPercent}%)
                    </p>
                    <p className="text-[12px] text-[#555555] mt-1">
                      {visitSummary.savedLabel}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate('/museum?floorplan=1')}
                    className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-none border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[11px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                  >
                    <span>View 2D / 3D Floorplan</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-[11px] text-[#555555] leading-relaxed">
                  Use <strong className="text-[#0B0B0B]">Ctrl/Cmd+K</strong> from any page to open this index instantly.
                </p>
              </div>
            </div>

            {/* Bottom Utility Strip */}
            <div className="pt-4 border-t border-[#0B0B0B] flex flex-wrap items-center justify-between gap-4 text-[11.5px] text-[#4A4A4A]">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  setDirectoryOpen(false);
                  if (pathname !== '/' && pathname !== '/museum') {
                    navigate('/museum?view=rotunda');
                  }
                  setVrMode('stereoscopic');
                }}
                className="inline-flex items-center gap-2.5 text-left hover:text-[#3D6EF2] transition-colors cursor-pointer"
              >
                <Glasses className="w-4 h-4 text-[#3D6EF2]" aria-hidden="true" />
                <span>This virtual museum is also available with a VR Headset.</span>
              </button>

              <div className="flex flex-wrap items-center gap-5 uppercase tracking-[0.1em] text-[10.5px]">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/archive')}
                  className="hover:text-[#3D6EF2] cursor-pointer"
                >
                  Archive Home
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/about')}
                  className="hover:text-[#3D6EF2] cursor-pointer"
                >
                  About Archive
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/cms')}
                  className="hover:text-[#3D6EF2] cursor-pointer"
                >
                  Editorial CMS
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setReducedMotion(!reducedMotion)}
                  className="hover:text-[#3D6EF2] cursor-pointer"
                >
                  Motion: {reducedMotion ? 'Reduced' : 'Standard'}
                </button>
              </div>

              <label className="inline-flex items-center gap-1.5 text-[11px]">
                <span className="sr-only">Museum Language</span>
                <select
                  aria-label="Select museum language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as MuseumLanguage)}
                  className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none px-3 py-1.5 text-[11px] uppercase tracking-[0.08em] text-[#0B0B0B] cursor-pointer focus:outline-none focus:border-[#3D6EF2]"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
