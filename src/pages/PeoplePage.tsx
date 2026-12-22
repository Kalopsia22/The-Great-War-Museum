import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  FileText,
  Network,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PEOPLE_PROFILES, TIMELINE_EVENTS } from '../data/timelineAndPeople';
import { BATTLES } from '../data/battles';
import { DOCUMENTS } from '../data/museumAndArchive';
import { SOURCE_MAP } from '../data/sources';
import { CURATORIAL_MEDIA } from '../data/media';
import { PersonPortrait } from '../components/PersonPortrait';
import { useArchiveRouter } from '../context/RouterContext';
import { useMuseumExperience } from '../context/MuseumExperienceContext';
import {
  DossierCompassSeal,
  DossierOrnamentalRule,
  DossierPullQuote,
} from '../components/dossier/DossierArtElements';
import { toRomanNumeral } from '../utils/dossierFormatter';
import type { PersonCategory, PersonProfile, WarPeriod } from '../data/types';

interface PeoplePageProps {
  personId?: string;
}

const CATEGORIES: (PersonCategory | 'All')[] = [
  'All',
  'Political Leader',
  'Military Commander',
  'Soldier & Witness',
  'Resistance Member',
  'Diplomat',
  'Scientist & Engineer',
  'Journalist & Photographer',
  'Civilian & Survivor',
];

export function PeoplePage({ personId }: PeoplePageProps) {
  const { navigate } = useArchiveRouter();
  const selected = useMemo(
    () => (personId ? PEOPLE_PROFILES.find((p) => p.id === personId) : undefined),
    [personId]
  );

  if (selected) {
    return <PersonDetailView person={selected} onBack={() => navigate('/people')} />;
  }

  return <PeopleIndexView />;
}

function PeopleIndexView() {
  const { navigate } = useArchiveRouter();
  const [category, setCategory] = useState<PersonCategory | 'All'>('All');
  const [period, setPeriod] = useState<WarPeriod | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PEOPLE_PROFILES.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (period !== 'all' && !p.periods.includes(period)) return false;
      if (q) {
        const hay = `${p.fullName} ${p.role} ${p.nationality} ${p.category} ${p.biography}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [category, period, query]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      {/* Pure White Architectural Hall Header */}
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold mb-4">
                Biographical Hall · Commanders, Scientists, Diplomats &amp; Witnesses
              </p>
              <h1 className="font-journal-display uppercase tracking-[-0.02em] text-5xl sm:text-6xl lg:text-[4.8rem] leading-[0.96] text-[#0B0B0B]">
                People
              </h1>
              <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] max-w-2xl leading-relaxed">
                Biographical folios spanning heads of state, field commanders, cryptanalysts, war correspondents, resistance members, soldiers, and civilian eyewitnesses.
              </p>
            </div>
            <div className="hidden sm:block shrink-0 bg-[#FFFFFF] border border-[#0B0B0B] p-2">
              <DossierCompassSeal label="BIOGRAPHIES" size={84} />
            </div>
          </div>

          {/* Controls */}
          <div className="mt-10 pt-6 border-t border-[#0B0B0B]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-1 gap-y-2 text-[13px]">
              {CATEGORIES.map((cat, idx) => (
                <span key={cat} className="inline-flex items-center">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setCategory(cat)}
                    className={`transition-colors whitespace-nowrap cursor-pointer ${
                      category === cat
                        ? 'text-[#0B0B0B] font-semibold underline underline-offset-4 decoration-[#3D6EF2]'
                        : 'text-[#666666] hover:text-[#0B0B0B]'
                    }`}
                  >
                    {cat}
                  </button>
                  {idx < CATEGORIES.length - 1 && (
                    <span className="text-[#999999] mr-2.5" aria-hidden="true">,</span>
                  )}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
              <select
                aria-label="Filter by war period"
                value={period}
                onChange={(e) => setPeriod(e.target.value as WarPeriod | 'all')}
                className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] text-[12px] px-3 py-2 focus:outline-none focus:border-[#3D6EF2]"
              >
                <option value="all">All Periods (1914–1945)</option>
                <option value="ww1">First World War</option>
                <option value="interwar">Interwar Period</option>
                <option value="ww2">Second World War</option>
                <option value="aftermath">Post-War Aftermath</option>
              </select>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, role, nationality..."
                className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] placeholder-[#777777] text-[12px] px-3.5 py-2 w-56 focus:outline-none focus:border-[#3D6EF2]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Pure White Hairline Biographical Plates */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14">
        <div className="mb-8 pb-3 border-b border-[#0B0B0B] flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#1D4ED8] font-semibold tabular-nums">
              {filtered.length} Biographical Folios
            </span>
            <span className="text-[10.5px] uppercase tracking-[0.14em] text-[#555555] tabular-nums">
              · {filtered.filter((p) => Boolean(p.portraitImageKey && CURATORIAL_MEDIA[p.portraitImageKey])).length} Verified Archival Portraits
            </span>
          </div>
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => navigate('/medals')}
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 cursor-pointer transition-colors"
          >
            <span>Explore Medals &amp; Citations</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="border border-[#0B0B0B] bg-[#FAF9F7] p-12 text-center">
            <p className="font-journal-display text-2xl text-[#0B0B0B]">No biographical profiles match your query.</p>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                setCategory('All');
                setPeriod('all');
                setQuery('');
              }}
              className="mt-4 text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] hover:text-[#0B0B0B] underline underline-offset-4 cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#0B0B0B]">
            {filtered.map((person, idx) => (
              <article
                key={person.id}
                onClick={() => navigate(`/people/${person.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/people/${person.id}`);
                  }
                }}
                className="group h-full bg-[#FFFFFF] hover:bg-[#F7F9FC] text-[#0B0B0B] border-r border-b border-[#0B0B0B] p-6 sm:p-8 flex flex-col justify-between cursor-pointer transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <PersonPortrait
                      name={person.fullName}
                      lifespan={person.lifespan}
                      portraitImageKey={person.portraitImageKey}
                      size="lg"
                    />
                    <div className="text-right text-[10.5px] tabular-nums">
                      <div className="text-[#3D6EF2] font-semibold uppercase tracking-[0.14em]">
                        BIO. {toRomanNumeral(idx + 1)}
                      </div>
                      <div className="text-[#666666] mt-0.5">{person.lifespan}</div>
                    </div>
                  </div>

                  <p className="mt-5 text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                    {person.category} · {person.nationality}
                  </p>
                  <h2 className="mt-1.5 font-journal-display text-[1.65rem] text-[#000000] group-hover:text-[#3D6EF2] transition-colors leading-[1.08]">
                    {person.fullName}
                  </h2>
                  <p className="mt-3 text-[13px] text-[#333333] leading-relaxed line-clamp-4">
                    <strong className="text-[#000000] font-semibold">{person.role}</strong> — {person.biography}
                  </p>
                </div>

                <div className="mt-6 pt-3.5 border-t border-[#E0E0E0] flex items-center justify-between text-[11px] text-[#666666]">
                  <span className="uppercase tracking-[0.08em]">
                    {person.periods.map((p) => p.toUpperCase()).join(' / ')}
                  </span>
                  <span className="text-[#000000] group-hover:text-[#3D6EF2] font-semibold inline-flex items-center gap-1.5 transition-colors">
                    <span>Open Folio</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function PersonDetailView({
  person,
  onBack,
}: {
  person: PersonProfile;
  onBack: () => void;
}) {
  const { navigate } = useArchiveRouter();
  const { isSpeaking, speakNarration, stopNarration } = useMuseumExperience();

  const relatedBattles = useMemo(
    () => BATTLES.filter((b) => person.relatedBattleIds.includes(b.id)),
    [person]
  );
  const relatedEvents = useMemo(
    () => TIMELINE_EVENTS.filter((ev) => person.relatedEventIds.includes(ev.id)),
    [person]
  );
  const relatedDocs = useMemo(
    () => DOCUMENTS.filter((d) => person.relatedDocumentIds.includes(d.id)),
    [person]
  );
  const relatedPeople = useMemo(
    () => PEOPLE_PROFILES.filter((p) => person.relatedPeopleIds.includes(p.id)),
    [person]
  );

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      <section className="border-b border-[#0B0B0B] bg-[#FAF9F7]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10 lg:py-16">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] hover:text-[#0B0B0B] cursor-pointer transition-colors font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Biographical Dossiers</span>
            </button>

            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => navigate(`/research?node=${encodeURIComponent(person.id)}#connection-map`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#1D4ED8] text-[10.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors rounded-none"
            >
              <Network className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Connection Map</span>
            </button>
          </div>

          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            <div className="flex flex-col sm:flex-row items-start gap-6 max-w-4xl">
              {person.portraitImageKey ? (
                <PersonPortrait
                  name={person.fullName}
                  lifespan={person.lifespan}
                  portraitImageKey={person.portraitImageKey}
                  size="plate"
                  className="w-44 sm:w-48 lg:w-52"
                  priority
                  showArchiveCaption
                />
              ) : (
                <PersonPortrait
                  name={person.fullName}
                  lifespan={person.lifespan}
                  size="lg"
                />
              )}

              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#1D4ED8] font-semibold tabular-nums">
                  {person.category} · {person.nationality} · {person.lifespan}
                </p>
                <h1 className="mt-2 font-journal-display text-4xl sm:text-5xl lg:text-[3.6rem] leading-[1.02] text-[#0B0B0B]">
                  {person.fullName}
                </h1>
                <p className="mt-2 font-archival-serif italic text-xl text-[#444444]">
                  {person.role}
                </p>

                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() =>
                    isSpeaking
                      ? stopNarration()
                      : speakNarration(
                          `${person.fullName}, ${person.role}. ${person.biography} ${person.historicalSignificance}`
                        )
                  }
                  className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[11px] uppercase tracking-[0.14em] font-medium text-[#0B0B0B] cursor-pointer transition-colors"
                >
                  {isSpeaking ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isSpeaking ? 'Stop Audio' : 'Listen to Profile'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 grid lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8">
          <article className="folio-surface border border-[#0B0B0B] p-8 sm:p-12 space-y-9 text-[#0B0B0B]">
            <div className="pb-5 border-b border-[#0B0B0B] flex flex-wrap items-baseline justify-between gap-2 text-[11px]">
              <span className="text-[#3D6EF2] font-semibold uppercase tracking-[0.16em]">
                Biographical Record · {person.id.toUpperCase()}
              </span>
              <span className="archival-rubber-stamp text-[9px]">
                PERIODS: {person.periods.map((p) => p.toUpperCase()).join(' · ')}
              </span>
            </div>

            <div className="max-w-prose">
              <h2 className="font-journal-display text-3xl text-[#000000]">Historical Biography</h2>
              <p className="mt-4 font-archival-serif text-[19px] text-[#1A1A1A] leading-[1.8] editorial-dropcap">
                {person.biography}
              </p>
            </div>

            <DossierOrnamentalRule folioLabel="Documented Actions" />

            <div className="max-w-prose">
              <h2 className="font-journal-display text-3xl text-[#000000]">
                Key Decisions &amp; Documented Actions
              </h2>
              <ul className="mt-5 divide-y divide-[#E0E0E0]">
                {person.majorDecisions.map((decision, idx) => (
                  <li key={idx} className="py-3.5 flex gap-4 font-archival-serif text-[18px] text-[#1A1A1A] leading-relaxed">
                    <span className="font-journal-sans text-[11px] text-[#3D6EF2] font-semibold pt-1.5 shrink-0 tabular-nums">
                      {toRomanNumeral(idx + 1)}
                    </span>
                    <span>{decision}</span>
                  </li>
                ))}
              </ul>
            </div>

            <DossierPullQuote
              eyebrow="Historical Significance"
              quote={person.historicalSignificance}
              attribution={person.fullName}
            />

            <div className="pt-5 border-t border-[#0B0B0B] max-w-prose">
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                Historiographical Note
              </p>
              <p className="mt-2 font-archival-serif italic text-[19px] text-[#262626] leading-relaxed">
                {person.historiographicalNote}
              </p>
            </div>
          </article>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          <div className="bg-[#FAF9F7] border border-[#0B0B0B] p-6 sm:p-7 space-y-6">
            {relatedBattles.length > 0 && (
              <div>
                <h3 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Linked Campaigns</span>
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {relatedBattles.map((b) => (
                    <li key={b.id}>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/battles/${b.id}`)}
                        className="text-left w-full group cursor-pointer"
                      >
                        <div className="text-[13.5px] font-semibold text-[#0B0B0B] group-hover:text-[#3D6EF2] transition-colors">
                          {b.title}
                        </div>
                        <div className="text-[11px] text-[#555555] tabular-nums">{b.dateRange}</div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedEvents.length > 0 && (
              <div className="pt-5 border-t border-[#0B0B0B]/15">
                <h3 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Timeline Events</span>
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {relatedEvents.map((ev) => (
                    <li key={ev.id}>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/timeline?event=${ev.id}`)}
                        className="text-left w-full group cursor-pointer"
                      >
                        <div className="text-[11px] text-[#3D6EF2] font-medium tabular-nums">{ev.dateLabel}</div>
                        <div className="text-[13px] text-[#0B0B0B] group-hover:text-[#3D6EF2] transition-colors">
                          {ev.title}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedDocs.length > 0 && (
              <div className="pt-5 border-t border-[#0B0B0B]/15">
                <h3 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Primary Documents</span>
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {relatedDocs.map((doc) => (
                    <li key={doc.id}>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/documents?doc=${doc.id}`)}
                        className="text-left w-full group cursor-pointer"
                      >
                        <div className="text-[13px] text-[#0B0B0B] group-hover:text-[#3D6EF2] transition-colors">
                          {doc.title}
                        </div>
                        <div className="text-[11px] text-[#555555] tabular-nums">{doc.dateLabel}</div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedPeople.length > 0 && (
              <div className="pt-5 border-t border-[#0B0B0B]/15">
                <h3 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Contemporary Figures
                </h3>
                <div className="mt-3 space-y-2.5">
                  {relatedPeople.map((rp) => (
                    <button
                      key={rp.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/people/${rp.id}`)}
                      className="group w-full text-left flex items-center justify-between gap-3 text-[13px] text-[#0B0B0B] hover:text-[#1D4ED8] cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <PersonPortrait
                          name={rp.fullName}
                          lifespan={rp.lifespan}
                          portraitImageKey={rp.portraitImageKey}
                          size="xs"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium truncate">{rp.fullName}</span>
                          <span className="block text-[10.5px] text-[#666666] truncate">
                            {rp.category} · {rp.lifespan}
                          </span>
                        </span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border border-[#0B0B0B] bg-[#FFFFFF] p-6">
            <h3 className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Archival Sources</span>
            </h3>
            <ul className="mt-4 space-y-3 text-[12px]">
              {person.sourceIds.map((sid) => {
                const src = SOURCE_MAP[sid];
                if (!src) return null;
                return (
                  <li key={sid} className="pb-3 border-b border-[#0B0B0B]/15 last:border-0 last:pb-0">
                    <div className="text-[#0B0B0B] font-semibold">{src.institution}</div>
                    <div className="text-[#444444] mt-0.5">{src.title}</div>
                    <div className="text-[11px] text-[#3D6EF2] font-medium mt-1 tabular-nums">{src.referenceCode}</div>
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
