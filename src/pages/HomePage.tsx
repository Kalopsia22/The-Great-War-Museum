import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Compass, Landmark, Pause, Play, Route } from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import { ArchivalImage } from '../components/ArchivalImage';
import { PersonPortrait } from '../components/PersonPortrait';
import { BATTLES } from '../data/battles';
import { TIMELINE_EVENTS, PEOPLE_PROFILES } from '../data/timelineAndPeople';
import { ARTEFACTS, DOCUMENTS, DOCUMENTARY_FILMS } from '../data/museumAndArchive';
import { HISTORICAL_SOURCES } from '../data/sources';
import { useHomeScrollChoreography } from '../utils/useGsapAnimations';
import { HeroPavilion3D } from '../components/museum/HeroPavilion3D';
import { HomeRotundaPreview3D } from '../components/museum/HomeRotundaPreview3D';
import { TheatreGeoMap } from '../components/atlas/TheatreGeoMap';

const PREVIEW_YEARS = [1914, 1916, 1918, 1939, 1942, 1944, 1945];

const SPATIAL_WINGS = [
  {
    numeral: 'Wing 01',
    title: 'The Helical Rotunda',
    subtitle: '11 Galleries · 360° Plinth Inspection',
    imageKey: 'heroAtrium',
    summary:
      'Step beneath the skylight oculus to ascend eleven chronological chambers, inspect the spiral floorplan, and orbit archival artefacts in three dimensions.',
    cta: 'Enter Rotunda',
    route: '/museum',
  },
  {
    numeral: 'Wing 02',
    title: 'Cartographic Atlas',
    subtitle: 'Interactive MapLibre Global Atlas',
    imageKey: 'museumCartographyWing',
    summary:
      'Trace shifting frontlines, maritime convoys, and decisive operational arcs across Europe, North Africa, the Eastern Front, and the Pacific theatre from 1914 to 1945.',
    cta: 'Open Atlas',
    route: '/atlas',
  },
  {
    numeral: 'Wing 03',
    title: 'Hall of Remembrance',
    subtitle: 'Human Testimony & Home Fronts',
    imageKey: 'memorialLightwell',
    summary:
      'Read uncensored correspondence, civilian diaries, rationing ledgers, and personal biographies illuminating daily survival behind the lines and in the trenches.',
    cta: 'Enter Hall',
    route: '/life',
  },
  {
    numeral: 'Wing 04',
    title: 'Screening Auditorium',
    subtitle: 'Documentary Reels & Primary Treaties',
    imageKey: 'museumAuditorium',
    summary:
      'Screen curatorial documentary chapters, inspect armistice and surrender treaties, and compare campaigns side by side inside the research desk.',
    cta: 'Open Auditorium',
    route: '/films',
  },
] as const;

export function HomePage() {
  const { navigate, reducedMotion, setReducedMotion, params } = useArchiveRouter();
  const autostart = params.get('autostart') === '1';
  const [heroMotionPaused, setHeroMotionPaused] = useState(autostart || reducedMotion);
  const [activeYear, setActiveYear] = useState<number>(1916);
  const [geoPreviewYear, setGeoPreviewYear] = useState<number>(1944);
  const pageRef = useRef<HTMLDivElement | null>(null);

  useHomeScrollChoreography(pageRef, reducedMotion || heroMotionPaused);

  const previewEvents = TIMELINE_EVENTS.filter((e) => e.year === activeYear).slice(0, 3);
  const leadBattle = BATTLES.find((b) => b.id === 'battle-normandy') ?? BATTLES[0];
  const secondaryBattles = BATTLES.filter((b) => b.id !== leadBattle.id).slice(0, 5);
  const featuredDoc = DOCUMENTS.find((d) => d.id === 'doc-armistice-1918') ?? DOCUMENTS[0];

  return (
    <div ref={pageRef} className="bg-[#FFFFFF] text-[#0B0B0B] overflow-x-clip font-journal-sans">
      {/* 1. LIVE 3D ARCHITECTURAL PAVILION HERO */}
      <section className="gsap-hero-section relative min-h-[84vh] flex items-end overflow-hidden bg-[#0E1014] border-b border-[#0B0B0B]">
        <div className="gsap-hero-backdrop absolute inset-0">
          <HeroPavilion3D onNavigate={navigate} />
        </div>

        {/* Neutral Architectural Scrims */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/55 to-[#0B0B0B]/18"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B0B]/92 via-[#0B0B0B]/48 to-transparent"
          aria-hidden="true"
        />

        <div className="pointer-events-none relative z-10 w-full max-w-[1440px] mx-auto px-6 lg:px-10 pt-28 pb-12 sm:pb-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="max-w-3xl"
          >
            <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#80A6FF]">
              1914 — 1945 &nbsp;·&nbsp; Memorial Rotunda &amp; Global Historical Archive
            </p>
            <h1 className="font-journal-display text-5xl sm:text-7xl lg:text-[78px] font-normal leading-[0.98] tracking-[0.01em] text-[#FFFFFF] mt-4">
              The Great War Museum
            </h1>
            <p className="font-archival-serif text-xl sm:text-2xl text-[#FFFFFF]/88 leading-relaxed mt-5 max-w-2xl">
              Enter a circular helical sanctuary housing structured collections, interactive global frontlines, and primary documentary memory across both World Wars.
            </p>
            <p className="font-archival-serif italic text-base text-[#FFFFFF]/70 mt-3">
              &ldquo;History is not merely something to read. It is a world to enter, examine, understand, and remember.&rdquo;
            </p>

            {/* Primary Sharp Architectural CTAs */}
            <div className="pointer-events-auto mt-9 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/museum')}
                className="inline-flex items-center gap-3 px-6 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] bg-[#FFFFFF] text-[#0B0B0B] border border-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] transition-colors whitespace-nowrap rounded-none cursor-pointer"
              >
                <Landmark className="w-4 h-4" aria-hidden="true" />
                <span>Enter 3D Rotunda</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/museum?tour=1')}
                className="inline-flex items-center gap-2.5 px-5 py-3.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#FFFFFF] border border-[#FFFFFF]/45 bg-[#0B0B0B]/70 hover:border-[#80A6FF] hover:text-[#80A6FF] transition-colors whitespace-nowrap rounded-none cursor-pointer"
              >
                <Route className="w-4 h-4" aria-hidden="true" />
                <span>Start Guided Tour</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/atlas')}
                className="inline-flex items-center gap-2.5 px-5 py-3.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#FFFFFF] border border-[#FFFFFF]/30 bg-[#0B0B0B]/70 hover:border-[#80A6FF] hover:text-[#80A6FF] transition-colors whitespace-nowrap rounded-none cursor-pointer"
              >
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Open Atlas</span>
              </button>
            </div>
          </motion.div>

          {/* Bottom Interaction Bar */}
          <div className="pointer-events-auto mt-12 pt-5 border-t border-[#FFFFFF]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] tracking-[0.06em] text-[#FFFFFF]/70">
            <span>
              Live 3D Pavilion: Drag dome above to orbit 360° &nbsp;·&nbsp; Click any plinth or portal archway
            </span>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                const next = !heroMotionPaused;
                setHeroMotionPaused(next);
                setReducedMotion(next);
              }}
              className="inline-flex items-center gap-2 uppercase tracking-[0.16em] text-[#80A6FF] hover:text-[#FFFFFF] whitespace-nowrap cursor-pointer self-start sm:self-auto"
            >
              {heroMotionPaused ? (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resume Motion</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause Motion</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 1B. ARCHITECTURAL WINGS */}
      <section className="bg-[#FFFFFF] border-b border-[#0B0B0B]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#0B0B0B]/15">
            <div>
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#3D6EF2]">
                00 &nbsp;·&nbsp; Museum Architecture
              </p>
              <h2 className="font-journal-display text-4xl sm:text-5xl font-normal text-[#0B0B0B] mt-2 leading-tight">
                Four Connected Chambers
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <p className="font-archival-serif text-lg text-[#3F3F3F] max-w-md leading-relaxed">
                Move between the sculptural rotunda galleries, cartographic room, remembrance hall, and screening auditorium.
              </p>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/research')}
                className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#0B0B0B] border-b border-[#0B0B0B] pb-0.5 hover:text-[#3D6EF2] hover:border-[#3D6EF2] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Research Desk</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="gsap-wings-grid mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#0B0B0B]">
            {SPATIAL_WINGS.map((wing) => (
              <motion.article
                key={wing.numeral}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.18 }}
                className="gsap-wing-card bg-[#FFFFFF] border-r border-b border-[#0B0B0B] p-6 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#3D6EF2]">
                      {wing.numeral}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                      Exhibition Wing
                    </span>
                  </div>
                  <div className="mt-4">
                    <ArchivalImage
                      assetKey={wing.imageKey}
                      aspectClass="aspect-[4/3]"
                      frameClassName="border border-[#0B0B0B] rounded-none"
                      showCaption={false}
                    />
                  </div>
                  <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B] mt-5 leading-snug">
                    {wing.title}
                  </h3>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#666666] mt-1">
                    {wing.subtitle}
                  </p>
                  <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed mt-3">
                    {wing.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#0B0B0B]/15">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(wing.route)}
                    className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{wing.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 2. THE TWO WORLD WARS — DIPTYCH */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20 border-b border-[#0B0B0B]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#3D6EF2]">
              01 &nbsp;·&nbsp; Primary Collections
            </p>
            <h2 className="font-journal-display text-4xl sm:text-5xl font-normal text-[#0B0B0B] mt-2 leading-tight">
              Two Global Conflicts, One Era
            </h2>
          </div>
          <p className="font-archival-serif text-lg text-[#3F3F3F] max-w-md leading-relaxed">
            Organised across two primary collections tracing the diplomatic rupture of 1914, the fragile interwar settlement, and the global catastrophe of 1939–1945.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-l border-[#0B0B0B]">
          {/* Collection I */}
          <article className="flex flex-col justify-between bg-[#FFFFFF] border-r border-b border-[#0B0B0B] p-8 sm:p-10">
            <div>
              <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#0B0B0B]/15">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#0B0B0B] font-medium">
                  Collection I
                </span>
                <span className="text-[11px] tracking-[0.16em] text-[#3D6EF2] tabular-nums">
                  1914 — 1918
                </span>
              </div>
              <h3 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-5">
                The First World War
              </h3>
              <p className="font-archival-serif text-lg text-[#3F3F3F] leading-relaxed mt-3">
                From the assassination in Sarajevo and imperial mobilisation to industrialised trench warfare on the Western Front, Gallipoli, Tannenberg, the Russian Revolution, and the Armistice of Compiègne.
              </p>
              <div className="mt-6">
                <ArchivalImage
                  assetKey="ww1WesternFront"
                  aspectClass="aspect-[16/9]"
                  frameClassName="border border-[#0B0B0B] rounded-none"
                  captionOverride="Atmosphere study referencing Flanders & Picardy sectors, 1916–1917."
                />
              </div>
              <p className="mt-5 text-[11px] uppercase tracking-[0.12em] text-[#666666] leading-relaxed">
                Somme &nbsp;·&nbsp; Verdun &nbsp;·&nbsp; Gallipoli &nbsp;·&nbsp; Passchendaele &nbsp;·&nbsp; Tannenberg &nbsp;·&nbsp; Hundred Days &nbsp;·&nbsp; Armistice
              </p>
            </div>
            <div className="mt-8 pt-5 border-t border-[#0B0B0B]/15">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/ww1')}
                className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium transition-colors cursor-pointer"
              >
                <span>Explore Collection I</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* Collection II */}
          <article className="flex flex-col justify-between bg-[#F6F8FC] border-r border-b border-[#0B0B0B] p-8 sm:p-10">
            <div>
              <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#0B0B0B]/15">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium">
                  Collection II
                </span>
                <span className="text-[11px] tracking-[0.16em] text-[#0B0B0B] tabular-nums">
                  1939 — 1945
                </span>
              </div>
              <h3 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-5">
                The Second World War
              </h3>
              <p className="font-archival-serif text-lg text-[#3F3F3F] leading-relaxed mt-3">
                From the rise of totalitarian aggression and the invasion of Poland to the Battle of Britain, Barbarossa, Stalingrad, Midway, D-Day, the documentary evidence of the Holocaust, and the post-1945 world order.
              </p>
              <div className="mt-6">
                <ArchivalImage
                  assetKey="ww2NormandyCoast"
                  aspectClass="aspect-[16/9]"
                  frameClassName="border border-[#0B0B0B] rounded-none"
                  captionOverride="Atmosphere study referencing the Normandy Channel coastline, June 1944."
                />
              </div>
              <p className="mt-5 text-[11px] uppercase tracking-[0.12em] text-[#666666] leading-relaxed">
                Battle of the Atlantic &nbsp;·&nbsp; The Blitz &nbsp;·&nbsp; Stalingrad &nbsp;·&nbsp; Normandy &nbsp;·&nbsp; The Holocaust &nbsp;·&nbsp; Pacific War
              </p>
            </div>
            <div className="mt-8 pt-5 border-t border-[#0B0B0B]/15">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/ww2')}
                className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium transition-colors cursor-pointer"
              >
                <span>Explore Collection II</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* 3. INTERACTIVE TIMELINE PREVIEW */}
      <section className="bg-[#F7F7F5] border-b border-[#0B0B0B]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#3D6EF2]">
                02 &nbsp;·&nbsp; Chronological Index
              </p>
              <h2 className="font-journal-display text-4xl sm:text-5xl font-normal text-[#0B0B0B] mt-2 leading-tight">
                Interactive Timeline (1914–1945)
              </h2>
            </div>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => navigate('/timeline')}
              className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#0B0B0B] border-b border-[#0B0B0B] pb-0.5 hover:text-[#3D6EF2] hover:border-[#3D6EF2] cursor-pointer self-start md:self-auto"
            >
              <span>Open Full Timeline</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Preview historical year"
            className="flex items-center gap-1 overflow-x-auto pb-0 border-b border-[#0B0B0B]"
          >
            {PREVIEW_YEARS.map((yr) => {
              const selected = yr === activeYear;
              return (
                <button
                  key={yr}
                  role="tab"
                  type="button"
                  data-uiverse-raw="true"
                  aria-selected={selected}
                  onClick={() => setActiveYear(yr)}
                  className={`relative px-5 py-3 text-[12px] tracking-[0.14em] tabular-nums transition-colors whitespace-nowrap shrink-0 rounded-none cursor-pointer ${
                    selected
                      ? 'text-[#FFFFFF] font-medium'
                      : 'text-[#3F3F3F] hover:text-[#0B0B0B] hover:bg-[#FFFFFF]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="home-timeline-active-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 bg-[#0B0B0B] border-b-2 border-[#3D6EF2]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{yr}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeYear}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="mt-8 grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#0B0B0B]"
            >
              {previewEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-col justify-between bg-[#FFFFFF] border-r border-b border-[#0B0B0B] p-6"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] tabular-nums">
                      <span className="font-medium">{ev.dateLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#666666]">{ev.theatre}</span>
                    </div>
                    <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B] mt-2 leading-snug">
                      {ev.title}
                    </h3>
                    <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed mt-2.5">
                      {ev.summary}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#0B0B0B]/15 flex flex-wrap items-center gap-5 text-[11px] uppercase tracking-[0.14em]">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/timeline?event=${ev.id}`)}
                      className="text-[#0B0B0B] hover:text-[#3D6EF2] font-medium border-b border-[#0B0B0B] hover:border-[#3D6EF2] pb-0.5 cursor-pointer"
                    >
                      Examine Event
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/atlas?year=${ev.year}&focus=${ev.id}`)}
                      className="text-[#3D6EF2] hover:text-[#0B0B0B] cursor-pointer"
                    >
                      Locate on Atlas →
                    </button>
                  </div>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 4. FEATURED BATTLES & CAMPAIGNS */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20 border-b border-[#0B0B0B]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#3D6EF2]">
              03 &nbsp;·&nbsp; Operational History
            </p>
            <h2 className="font-journal-display text-4xl sm:text-5xl font-normal text-[#0B0B0B] mt-2 leading-tight">
              Featured Battles &amp; Campaigns
            </h2>
          </div>
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => navigate('/battles')}
            className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#0B0B0B] border-b border-[#0B0B0B] pb-0.5 hover:text-[#3D6EF2] hover:border-[#3D6EF2] cursor-pointer self-start md:self-auto"
          >
            <span>All Campaign Dossiers ({BATTLES.length})</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <ArchivalImage
              assetKey={leadBattle.heroImageKey}
              aspectClass="aspect-[16/10]"
              frameClassName="border border-[#0B0B0B] rounded-none"
              captionOverride={`${leadBattle.locationName} — ${leadBattle.dateRange}`}
            />
            <div className="mt-6">
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2]">
                <span className="font-medium">Featured Dossier</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{leadBattle.dateRange}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#666666]">{leadBattle.theatre}</span>
              </div>
              <h3 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-2">
                {leadBattle.title}
              </h3>
              <p className="font-archival-serif text-lg text-[#3F3F3F] leading-relaxed mt-3 max-w-2xl">
                {leadBattle.overview}
              </p>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate(`/battles/${leadBattle.id}`)}
                className="mt-5 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#0B0B0B] font-medium border-b border-[#0B0B0B] pb-1 hover:text-[#3D6EF2] hover:border-[#3D6EF2] transition-colors cursor-pointer"
              >
                <span>Read Campaign Analysis</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between bg-[#FFFFFF] border border-[#0B0B0B] p-6">
            <div className="divide-y divide-[#0B0B0B]/15">
              {secondaryBattles.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(`/battles/${b.id}`)}
                  className="w-full text-left py-4 hover:bg-[#F6F8FC] px-3 -mx-3 transition-colors group cursor-pointer"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-journal-display text-2xl font-normal text-[#0B0B0B] group-hover:text-[#3D6EF2] transition-colors">
                      {b.title}
                    </span>
                    <span className="text-[11px] tracking-[0.12em] text-[#3D6EF2] tabular-nums shrink-0 font-medium">
                      {b.startYear === b.endYear ? b.startYear : `${b.startYear}–${b.endYear}`}
                    </span>
                  </div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#666666] mt-1">
                    {b.theatre} &nbsp;·&nbsp; {b.locationName}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE 3D VITRINE & GEOGRAPHICAL ATLAS */}
      <section className="bg-[#F6F8FC] border-b border-[#0B0B0B]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20">
          <div className="gsap-section-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#3D6EF2]">
                04 &nbsp;·&nbsp; Cartography &amp; 3D Chambers
              </p>
              <h2 className="font-journal-display text-4xl sm:text-5xl font-normal text-[#0B0B0B] mt-2 leading-tight">
                3D Objects &amp; Global Frontlines
              </h2>
              <p className="font-archival-serif text-lg text-[#3F3F3F] leading-relaxed mt-3">
                Orbit artefact reconstructions inside the rotunda dome on the left, or examine shifting frontlines, maritime graticules, and battle coordinates on the MapLibre Atlas on the right.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/museum')}
                className="inline-flex items-center gap-2 px-5 py-3 text-[11px] uppercase tracking-[0.16em] bg-[#0B0B0B] text-[#FFFFFF] border border-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] transition-colors rounded-none cursor-pointer"
              >
                <span>11-Gallery 3D Rotunda</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate(`/atlas?year=${geoPreviewYear}`)}
                className="inline-flex items-center gap-2 px-5 py-3 text-[11px] uppercase tracking-[0.16em] text-[#0B0B0B] border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] transition-colors rounded-none cursor-pointer"
              >
                <span>Full Atlas</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 gsap-spatial-panel border border-[#0B0B0B] bg-[#FFFFFF]">
              <HomeRotundaPreview3D
                onOpenMuseum={(artefactId) =>
                  navigate(artefactId ? `/museum?artefact=${artefactId}` : '/museum')
                }
              />
            </div>
            <div className="lg:col-span-6 gsap-spatial-panel border border-[#0B0B0B] bg-[#FFFFFF]">
              <TheatreGeoMap
                year={geoPreviewYear}
                onChangeYear={setGeoPreviewYear}
                onOpenAtlas={(yr) => navigate(`/atlas?year=${yr}`)}
                onSelectBattle={(id) => navigate(`/battles/${id}`)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. PRIMARY DOCUMENTS & ARTEFACTS */}
      <section className="bg-[#FFFFFF] border-b border-[#0B0B0B]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#3D6EF2]">
                05 &nbsp;·&nbsp; Primary Sources
              </p>
              <h2 className="font-journal-display text-4xl sm:text-5xl font-normal text-[#0B0B0B] mt-2 leading-tight">
                Documents, Treaties &amp; Material Evidence
              </h2>
              <p className="font-archival-serif text-lg text-[#3F3F3F] leading-relaxed mt-4">
                Every archival record maintains repository attribution, archival reference codes, rights metadata, and clear distinction between original documentation and reconstructed visualisations.
              </p>

              <div className="mt-7 pt-6 border-t border-[#0B0B0B]">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2]">
                  Featured Record &nbsp;·&nbsp; {featuredDoc.dateLabel}
                </p>
                <h3 className="font-journal-display text-2xl sm:text-3xl font-normal text-[#0B0B0B] mt-1">
                  {featuredDoc.title}
                </h3>
                <p className="font-archival-serif italic text-lg text-[#0B0B0B]/85 leading-relaxed mt-3">
                  {featuredDoc.archivalSummaryExcerpt}
                </p>
                <p className="text-[11px] text-[#666666] mt-3">
                  Repository: {featuredDoc.repository} ({featuredDoc.archivalReference})
                </p>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/documents')}
                  className="mt-6 inline-flex items-center gap-2 px-5 py-3 text-[11px] uppercase tracking-[0.16em] bg-[#0B0B0B] text-[#FFFFFF] border border-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] transition-colors rounded-none cursor-pointer"
                >
                  <span>Inspect Document Archive ({DOCUMENTS.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="sm:col-span-2">
                <ArchivalImage
                  assetKey="parchmentDispatch"
                  aspectClass="aspect-[16/9]"
                  frameClassName="border border-[#0B0B0B] rounded-none"
                  showCaption={false}
                />
                <p className="mt-2 text-[11px] uppercase tracking-[0.1em] text-[#666666]">
                  Conservation Table Study &nbsp;·&nbsp; Archival Representation (Non-Archival)
                </p>
              </div>

              {ARTEFACTS.slice(0, 2).map((art) => (
                <button
                  key={art.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(`/museum?artefact=${art.id}`)}
                  className="text-left p-5 bg-[#FFFFFF] border border-[#0B0B0B] hover:border-[#3D6EF2] hover:bg-[#F6F8FC] transition-colors rounded-none cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] tabular-nums">
                    {art.yearLabel} &nbsp;·&nbsp; {art.model3DType !== 'none' ? '3D Model' : '2D Study'}
                  </p>
                  <p className="font-journal-display text-2xl font-normal text-[#0B0B0B] mt-1 leading-snug">
                    {art.name}
                  </p>
                  <p className="font-archival-serif text-[16px] text-[#3F3F3F] mt-2 line-clamp-2">
                    {art.significance}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. PEOPLE, LIFE DURING WAR, FILMS & RESEARCH */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#3D6EF2]">
              06 &nbsp;·&nbsp; Human Testimony
            </p>
            <h2 className="font-journal-display text-4xl sm:text-5xl font-normal text-[#0B0B0B] mt-2 leading-tight">
              People Who Shaped &amp; Endured the Wars
            </h2>
            <p className="font-archival-serif text-lg text-[#3F3F3F] mt-3 leading-relaxed">
              From statesmen and commanders to scientists, war correspondents, resistance members, soldiers, and civilian witnesses.
            </p>
            <ul className="mt-6 divide-y divide-[#0B0B0B]/15 border-t border-b border-[#0B0B0B]">
              {PEOPLE_PROFILES.slice(0, 6).map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(`/people/${person.id}`)}
                    className="group w-full text-left py-3.5 flex items-center justify-between gap-4 hover:text-[#1D4ED8] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <PersonPortrait
                        name={person.fullName}
                        lifespan={person.lifespan}
                        portraitImageKey={person.portraitImageKey}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <span className="font-journal-display text-2xl font-normal text-[#0B0B0B] group-hover:text-[#1D4ED8] transition-colors block leading-tight">
                          {person.fullName}
                        </span>
                        <span className="block text-[11px] uppercase tracking-[0.08em] text-[#666666] mt-0.5 truncate">
                          {person.role}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] tracking-[0.12em] text-[#1D4ED8] tabular-nums shrink-0">
                      {person.lifespan}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => navigate('/people')}
              className="mt-5 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium cursor-pointer"
            >
              <span>Browse All {PEOPLE_PROFILES.length} Profiles</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-10">
            <div className="bg-[#F7F7F5] border border-[#0B0B0B] p-6 sm:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                <div className="sm:col-span-5">
                  <ArchivalImage
                    assetKey="homefrontHall"
                    aspectClass="aspect-[4/3]"
                    frameClassName="border border-[#0B0B0B] rounded-none"
                    showCaption={false}
                  />
                </div>
                <div className="sm:col-span-7">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2]">
                    Life During Wartime
                  </p>
                  <h3 className="font-journal-display text-3xl font-normal text-[#0B0B0B] mt-1.5 leading-snug">
                    Ordinary Lives, Displacement &amp; Remembrance
                  </h3>
                  <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed mt-2.5">
                    Examines trench endurance, women’s wartime labour, civilian rationing, prisoners of war, resistance under occupation, and a dedicated archival memorial dossier on the Holocaust.
                  </p>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate('/life')}
                    className="mt-4 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium cursor-pointer"
                  >
                    <span>Enter Human History Exhibition</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-[#0B0B0B]">
              <div className="p-6 border-r border-b border-[#0B0B0B] bg-[#FFFFFF]">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] tabular-nums">
                  {DOCUMENTARY_FILMS.length} Chapters
                </p>
                <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B] mt-1.5">
                  Documentary Films
                </h3>
                <p className="font-archival-serif text-[16px] text-[#3F3F3F] mt-2 leading-relaxed">
                  Synchronised campaign maps, captions, and full transcripts without forced autoplay.
                </p>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/films')}
                  className="mt-4 text-[11px] uppercase tracking-[0.16em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium border-b border-[#0B0B0B] hover:border-[#3D6EF2] pb-0.5 cursor-pointer"
                >
                  Watch Studies →
                </button>
              </div>

              <div className="p-6 border-r border-b border-[#0B0B0B] bg-[#FFFFFF]">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] tabular-nums">
                  1919 · 1945–Present
                </p>
                <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B] mt-1.5">
                  Aftermath &amp; Legacy
                </h3>
                <p className="font-archival-serif text-[16px] text-[#3F3F3F] mt-2 leading-relaxed">
                  Nuremberg tribunals, the UN Charter, decolonisation, reconstruction, and Cold War origins.
                </p>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/aftermath')}
                  className="mt-4 text-[11px] uppercase tracking-[0.16em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium border-b border-[#0B0B0B] hover:border-[#3D6EF2] pb-0.5 cursor-pointer"
                >
                  Read Legacy →
                </button>
              </div>

              <div className="p-6 border-r border-b border-[#0B0B0B] bg-[#FFFFFF]">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] tabular-nums">
                  {HISTORICAL_SOURCES.length} Sources
                </p>
                <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B] mt-1.5">
                  Research &amp; Sources
                </h3>
                <p className="font-archival-serif text-[16px] text-[#3F3F3F] mt-2 leading-relaxed">
                  Query our source-grounded historical desk and inspect the interconnected knowledge graph.
                </p>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/research')}
                  className="mt-4 text-[11px] uppercase tracking-[0.16em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium border-b border-[#0B0B0B] hover:border-[#3D6EF2] pb-0.5 cursor-pointer"
                >
                  Open Research Desk →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
