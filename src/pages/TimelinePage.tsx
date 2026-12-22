import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Box, Compass, LayoutList, Columns3, Search, RotateCcw } from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import { TIMELINE_EVENTS, PEOPLE_PROFILES } from '../data/timelineAndPeople';
import { BATTLE_MAP } from '../data/battles';
import { DOCUMENTS } from '../data/museumAndArchive';
import { SOURCE_MAP } from '../data/sources';
import {
  filterTimelineEvents,
  getDistinctTimelineCategories,
  getDistinctTimelineCountries,
} from '../utils/archiveEngine';
import type { Theatre, TimelineEvent, WarPeriod } from '../data/types';

const THEATRES: (Theatre | 'all')[] = [
  'all',
  'Western Front',
  'Eastern Front',
  'Gallipoli & Middle East',
  'North Africa & Mediterranean',
  'Atlantic & Naval',
  'Pacific & Asia',
  'Home Front & Diplomacy',
  'Global',
];

const ZOOM_PRESETS = [
  { id: 'all', label: 'Full Era (1914–1945)', min: 1914, max: 1946 },
  { id: 'ww1', label: 'First World War (1914–1918)', min: 1914, max: 1918 },
  { id: 'interwar', label: 'Interwar Crisis (1919–1938)', min: 1919, max: 1938 },
  { id: 'ww2-early', label: 'WWII Expansion (1939–1942)', min: 1939, max: 1942 },
  { id: 'ww2-late', label: 'Turning Points & Surrender (1943–1945)', min: 1943, max: 1946 },
];

function resolveEvent3DRoom(ev: TimelineEvent): { room: string; label: string } {
  if (/air|aviation|raf|luftwaffe|naval|midway|atlantic|jutland/i.test(`${ev.category} ${ev.theatre} ${ev.title}`)) {
    return { room: 'wing_aviation', label: 'Aviation & Maritime Hall' };
  }
  if (/diplomacy|treaty|armistice|summit|home front|broadcast/i.test(`${ev.category} ${ev.theatre}`)) {
    return { room: 'wing_auditorium', label: 'Imperial Auditorium' };
  }
  if (ev.period === 'ww1' && ev.relatedBattleId) {
    return { room: 'room_ww1_battles', label: 'WWI Battle Hall' };
  }
  if (ev.period === 'ww2' && ev.relatedBattleId) {
    return { room: 'room_ww2_battles', label: 'WWII Battle Hall' };
  }
  return { room: 'wing_atlas', label: 'Cartographic Atlas Wing' };
}

export function TimelinePage() {
  const { navigate, params } = useArchiveRouter();

  const initialPeriod = (params.get('period') as WarPeriod | 'all') || 'all';
  const initialEventId = params.get('event');

  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState<WarPeriod | 'all'>(initialPeriod);
  const [theatre, setTheatre] = useState<Theatre | 'all'>('all');
  const [category, setCategory] = useState<string>('all');
  const [country, setCountry] = useState<string>('all');
  const [zoomPreset, setZoomPreset] = useState<string>('all');
  const [layoutMode, setLayoutMode] = useState<'vertical' | 'horizontal'>('vertical');
  const [selectedEventId, setSelectedEventId] = useState<string>(
    initialEventId || TIMELINE_EVENTS[0].id
  );

  useEffect(() => {
    const evParam = params.get('event');
    if (evParam && TIMELINE_EVENTS.some((e) => e.id === evParam)) {
      setSelectedEventId(evParam);
    }
    const pParam = params.get('period') as WarPeriod | null;
    if (pParam && ['ww1', 'interwar', 'ww2', 'aftermath'].includes(pParam)) {
      setPeriod(pParam);
    }
  }, [params]);

  const categories = useMemo(() => getDistinctTimelineCategories(TIMELINE_EVENTS), []);
  const countries = useMemo(() => getDistinctTimelineCountries(TIMELINE_EVENTS), []);

  const activeZoom = ZOOM_PRESETS.find((z) => z.id === zoomPreset) ?? ZOOM_PRESETS[0];

  const filteredEvents = useMemo(
    () =>
      filterTimelineEvents(TIMELINE_EVENTS, {
        query,
        period,
        theatre,
        category,
        country,
        yearMin: activeZoom.min,
        yearMax: activeZoom.max,
      }),
    [query, period, theatre, category, country, activeZoom]
  );

  const selectedEvent: TimelineEvent | undefined =
    filteredEvents.find((e) => e.id === selectedEventId) ??
    filteredEvents[0] ??
    TIMELINE_EVENTS.find((e) => e.id === selectedEventId);

  const resetFilters = () => {
    setQuery('');
    setPeriod('all');
    setTheatre('all');
    setCategory('all');
    setCountry('all');
    setZoomPreset('all');
  };

  return (
    <main className="bg-[#FFFFFF] text-[#0B0B0B] min-h-screen font-journal-sans">
      {/* Header */}
      <section className="bg-[#FFFFFF] border-b border-[#0B0B0B]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-12 lg:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium">
                Multi-Level Chronology &nbsp;·&nbsp; 1914–1945
              </p>
              <h1 className="font-journal-display text-5xl sm:text-6xl font-normal text-[#0B0B0B] mt-2 leading-[1.02]">
                Interactive Historical Timeline
              </h1>
              <p className="font-archival-serif text-xl text-[#3F3F3F] mt-4 max-w-2xl leading-relaxed">
                Navigate from macro-era spans down to individual documented events, linking each milestone directly to its battlefield dossier, biographical records, and geographic coordinates on the Atlas.
              </p>
            </div>

            {/* Layout Mode Switcher */}
            <div className="flex items-center border border-[#0B0B0B] bg-[#FFFFFF] self-start lg:self-auto">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setLayoutMode('vertical')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap rounded-none cursor-pointer ${
                  layoutMode === 'vertical'
                    ? 'bg-[#0B0B0B] text-[#FFFFFF] font-medium'
                    : 'text-[#3F3F3F] hover:text-[#0B0B0B] hover:bg-[#F7F7F5]'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Vertical</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setLayoutMode('horizontal')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] border-l border-[#0B0B0B] transition-colors whitespace-nowrap rounded-none cursor-pointer ${
                  layoutMode === 'horizontal'
                    ? 'bg-[#0B0B0B] text-[#FFFFFF] font-medium'
                    : 'text-[#3F3F3F] hover:text-[#0B0B0B] hover:bg-[#F7F7F5]'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Horizontal Rail</span>
              </button>
            </div>
          </div>

          {/* Zoom Level Bar */}
          <div className="mt-8 flex flex-wrap items-center gap-2 pb-6 border-b border-[#0B0B0B]/15">
            {ZOOM_PRESETS.map((z) => (
              <button
                key={z.id}
                type="button"
                data-uiverse-raw="true"
                onClick={() => setZoomPreset(z.id)}
                className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] rounded-none transition-colors whitespace-nowrap cursor-pointer border ${
                  zoomPreset === z.id
                    ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] font-medium'
                    : 'bg-[#FFFFFF] text-[#3F3F3F] border-[#0B0B0B]/25 hover:border-[#3D6EF2] hover:text-[#0B0B0B]'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>

          {/* Multi-Facet Filter Bar */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <label htmlFor="timeline-search" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1.5">
                Search Events
              </label>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#3D6EF2] absolute left-3 pointer-events-none" aria-hidden="true" />
                <input
                  id="timeline-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by title, city, commander..."
                  className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 focus:border-[#3D6EF2] pl-9 pr-3 py-2 text-sm text-[#0B0B0B] placeholder:text-[#888888] focus:outline-none rounded-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="timeline-period" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1.5">
                Period
              </label>
              <select
                id="timeline-period"
                value={period}
                onChange={(e) => setPeriod(e.target.value as WarPeriod | 'all')}
                className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 focus:border-[#3D6EF2] px-3 py-2 text-sm text-[#0B0B0B] focus:outline-none rounded-none"
              >
                <option value="all">All Periods</option>
                <option value="ww1">First World War (1914–1918)</option>
                <option value="interwar">Interwar (1919–1938)</option>
                <option value="ww2">Second World War (1939–1945)</option>
                <option value="aftermath">Aftermath (1945+)</option>
              </select>
            </div>

            <div>
              <label htmlFor="timeline-theatre" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1.5">
                Theatre
              </label>
              <select
                id="timeline-theatre"
                value={theatre}
                onChange={(e) => setTheatre(e.target.value as Theatre | 'all')}
                className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 focus:border-[#3D6EF2] px-3 py-2 text-sm text-[#0B0B0B] focus:outline-none rounded-none"
              >
                {THEATRES.map((t) => (
                  <option key={t} value={t}>
                    {t === 'all' ? 'All Theatres' : t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="timeline-category" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1.5">
                Category
              </label>
              <select
                id="timeline-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 focus:border-[#3D6EF2] px-3 py-2 text-sm text-[#0B0B0B] focus:outline-none rounded-none"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="timeline-country" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1.5">
                Nation / Affiliation
              </label>
              <select
                id="timeline-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 focus:border-[#3D6EF2] px-3 py-2 text-sm text-[#0B0B0B] focus:outline-none rounded-none"
              >
                <option value="all">All Nations</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[11px] uppercase tracking-[0.14em] text-[#666666]">
            <span className="tabular-nums">
              Showing {filteredEvents.length} of {TIMELINE_EVENTS.length} documented milestones
            </span>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-[#3D6EF2] hover:text-[#0B0B0B] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-12">
        {filteredEvents.length === 0 ? (
          <div className="border border-[#0B0B0B] bg-[#F7F7F5] p-12 text-center">
            <p className="font-journal-display text-3xl text-[#0B0B0B]">
              No Matching Chronological Events
            </p>
            <p className="font-archival-serif text-lg text-[#3F3F3F] mt-2">
              Adjust the period, theatre, nation filter, or search phrase to view historical milestones.
            </p>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={resetFilters}
              className="mt-6 px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] transition-colors rounded-none cursor-pointer"
            >
              Restore Full 1914–1945 Chronology
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Timeline Stream */}
            <div className={layoutMode === 'horizontal' ? 'lg:col-span-12' : 'lg:col-span-6'}>
              {layoutMode === 'horizontal' ? (
                <div className="overflow-x-auto pb-4">
                  <div className="flex items-stretch border-t border-l border-[#0B0B0B] min-w-max">
                    {filteredEvents.map((ev) => {
                      const active = selectedEvent?.id === ev.id;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => setSelectedEventId(ev.id)}
                          className={`w-72 text-left p-5 border-r border-b border-[#0B0B0B] transition-colors flex flex-col justify-between rounded-none cursor-pointer ${
                            active
                              ? 'bg-[#F6F8FC] border-t-2 border-t-[#3D6EF2]'
                              : 'bg-[#FFFFFF] hover:bg-[#F7F7F5]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em] tabular-nums">
                              <span className="text-[#3D6EF2] font-medium">{ev.year}</span>
                              <span className="truncate text-[#666666]">{ev.theatre}</span>
                            </div>
                            <p className="text-[11px] mt-1 text-[#666666]">{ev.dateLabel}</p>
                            <h3 className="font-journal-display text-2xl font-normal mt-2 text-[#0B0B0B] leading-snug">
                              {ev.title}
                            </h3>
                            <p className="font-archival-serif text-[16px] mt-2 line-clamp-3 leading-relaxed text-[#3F3F3F]">
                              {ev.summary}
                            </p>
                          </div>
                          <span className="mt-4 text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2]">
                            {active ? 'Selected' : 'Inspect Dossier →'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#0B0B0B]/15 border border-[#0B0B0B] bg-[#FFFFFF]">
                  {filteredEvents.map((ev) => {
                    const active = selectedEvent?.id === ev.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => setSelectedEventId(ev.id)}
                        className={`w-full text-left py-5 px-6 transition-colors cursor-pointer border-l-[3px] rounded-none ${
                          active
                            ? 'bg-[#F6F8FC] border-l-[#3D6EF2]'
                            : 'border-l-transparent hover:bg-[#F7F7F5]'
                        }`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-[11px] uppercase tracking-[0.14em] tabular-nums font-medium text-[#3D6EF2]">
                            {ev.dateLabel}
                          </span>
                          <span className="text-[10px] uppercase tracking-[0.12em] text-[#666666]">
                            {ev.category} &nbsp;·&nbsp; {ev.theatre}
                          </span>
                        </div>
                        <h3 className="font-journal-display text-2xl font-normal mt-1.5 text-[#0B0B0B] leading-snug">
                          {ev.title}
                        </h3>
                        <p className="font-archival-serif text-[17px] mt-1.5 leading-relaxed text-[#3F3F3F]">
                          {ev.summary}
                        </p>
                        <p className="text-[11px] uppercase tracking-[0.1em] mt-2 text-[#666666]">
                          {ev.locationName}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Event Inspection Dossier */}
            {selectedEvent && (
              <aside
                aria-label="Selected historical event dossier"
                className={`${
                  layoutMode === 'horizontal' ? 'lg:col-span-12' : 'lg:col-span-6 lg:sticky lg:top-20'
                } bg-[#FFFFFF] p-7 sm:p-10 border border-[#0B0B0B]`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#0B0B0B]/15 text-[11px] uppercase tracking-[0.14em] text-[#666666]">
                  <span className="tabular-nums text-[#3D6EF2] font-medium">
                    {selectedEvent.dateLabel} &nbsp;·&nbsp; {selectedEvent.theatre}
                  </span>
                  <span className="tabular-nums">
                    {selectedEvent.coordinates[1].toFixed(2)}°N, {selectedEvent.coordinates[0].toFixed(2)}°E
                  </span>
                </div>

                <h2 className="font-journal-display text-4xl font-normal text-[#0B0B0B] mt-5 leading-tight">
                  {selectedEvent.title}
                </h2>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-medium mt-2">
                  {selectedEvent.locationName} &nbsp;·&nbsp; {selectedEvent.category}
                </p>

                <p className="mt-5 font-archival-serif text-[19px] text-[#0B0B0B] leading-relaxed">
                  {selectedEvent.historicalContext}
                </p>

                <dl className="mt-7 space-y-5 pt-6 border-t border-[#0B0B0B]/15 text-sm">
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                      Historical Significance
                    </dt>
                    <dd className="mt-1 font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
                      {selectedEvent.significance}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                      Key Participants &amp; Nations
                    </dt>
                    <dd className="mt-1 font-archival-serif text-[17px] text-[#0B0B0B]">
                      {selectedEvent.keyParticipants.join(' · ')} ({selectedEvent.countries.join(', ')})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                      Supporting Archival Evidence
                    </dt>
                    <dd className="mt-1 font-archival-serif text-[17px] text-[#3F3F3F]">
                      {selectedEvent.supportingEvidence}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                      Source Attribution
                    </dt>
                    <dd className="mt-1 text-xs text-[#666666]">
                      {selectedEvent.sourceIds
                        .map((id) => SOURCE_MAP[id]?.institution)
                        .filter(Boolean)
                        .join(' · ')}
                    </dd>
                  </div>
                </dl>

                {/* Cross-Links */}
                <div className="mt-8 pt-6 border-t border-[#0B0B0B]/15 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="timeline-enter-3d-btn"
                    onClick={() => {
                      const target = resolveEvent3DRoom(selectedEvent);
                      navigate(`/museum?room=${target.room}&autostart=1`);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.16em] bg-[#3D6EF2] text-[#FFFFFF] hover:bg-[#2A55CC] transition-colors cursor-pointer rounded-none"
                  >
                    <Box className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Enter {resolveEvent3DRoom(selectedEvent).label}</span>
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(`/atlas?year=${selectedEvent.year}&focus=${selectedEvent.id}`)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.16em] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] transition-colors cursor-pointer rounded-none"
                  >
                    <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View on Atlas</span>
                  </button>

                  {selectedEvent.relatedBattleId && BATTLE_MAP[selectedEvent.relatedBattleId] && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/battles/${selectedEvent.relatedBattleId}`)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] transition-colors cursor-pointer rounded-none"
                    >
                      <span>{BATTLE_MAP[selectedEvent.relatedBattleId].title}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}

                  {selectedEvent.relatedPersonIds?.map((pid) => {
                    const person = PEOPLE_PROFILES.find((p) => p.id === pid);
                    if (!person) return null;
                    return (
                      <button
                        key={pid}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/people/${pid}`)}
                        className="text-[11px] uppercase tracking-[0.12em] text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 cursor-pointer"
                      >
                        Biography: {person.fullName}
                      </button>
                    );
                  })}

                  {selectedEvent.relatedDocumentIds?.map((did) => {
                    const doc = DOCUMENTS.find((d) => d.id === did);
                    if (!doc) return null;
                    return (
                      <button
                        key={did}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/documents?doc=${did}`)}
                        className="text-[11px] uppercase tracking-[0.12em] text-[#3D6EF2] hover:text-[#0B0B0B] underline underline-offset-4 cursor-pointer"
                      >
                        Source: {doc.title}
                      </button>
                    );
                  })}
                </div>
              </aside>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
