import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, Shield, Users } from 'lucide-react';
import { DOCUMENTS } from '../data/museumAndArchive';
import { BATTLES } from '../data/battles';
import { PEOPLE_PROFILES, TIMELINE_EVENTS } from '../data/timelineAndPeople';
import { useArchiveRouter } from '../context/RouterContext';
import { useMuseumExperience } from '../context/MuseumExperienceContext';
import { DossierCompassSeal } from '../components/dossier/DossierArtElements';
import { AnnotatedSourceReader } from '../components/documents/AnnotatedSourceReader';
import { PersonPortrait } from '../components/PersonPortrait';
import { toRomanNumeral } from '../utils/dossierFormatter';
import type { ArchivalDocument, WarPeriod } from '../data/types';

export function DocumentsPage() {
  const { navigate, params } = useArchiveRouter();
  const { isSpeaking, speakNarration, stopNarration } = useMuseumExperience();
  const initialDocId = params.get('doc');

  const [mediaFilter, setMediaFilter] = useState<string>('All');
  const [periodFilter, setPeriodFilter] = useState<WarPeriod | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    initialDocId && DOCUMENTS.some((d) => d.id === initialDocId) ? initialDocId : DOCUMENTS[0].id
  );

  useEffect(() => {
    if (initialDocId && DOCUMENTS.some((d) => d.id === initialDocId)) {
      setSelectedId(initialDocId);
    }
  }, [initialDocId]);

  const mediaTypes = useMemo(
    () => ['All', ...Array.from(new Set(DOCUMENTS.map((d) => d.mediaType)))],
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOCUMENTS.filter((doc) => {
      if (mediaFilter !== 'All' && doc.mediaType !== mediaFilter) return false;
      if (periodFilter !== 'all' && doc.period !== periodFilter) return false;
      if (q) {
        const hay = `${doc.title} ${doc.creator} ${doc.repository} ${doc.archivalReference} ${doc.description} ${doc.archivalSummaryExcerpt}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    }).sort((a, b) => a.year - b.year);
  }, [mediaFilter, periodFilter, query]);

  const activeDoc: ArchivalDocument =
    filtered.find((d) => d.id === selectedId) ?? filtered[0] ?? DOCUMENTS[0];

  const relatedBattles = BATTLES.filter((b) => activeDoc.relatedBattleIds.includes(b.id));
  const relatedPeople = PEOPLE_PROFILES.filter((p) => activeDoc.relatedPersonIds.includes(p.id));
  const relatedEvents = TIMELINE_EVENTS.filter((e) => activeDoc.relatedEventIds.includes(e.id));

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      {/* Pure White Reading Room Header */}
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold mb-4">
                Primary Source Reading Room · Treaties, Dispatches &amp; Witness Dossiers
              </p>
              <h1 className="font-journal-display uppercase tracking-[-0.02em] text-5xl sm:text-6xl lg:text-[4.8rem] leading-[0.96] text-[#0B0B0B]">
                Documents
              </h1>
              <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] max-w-2xl leading-relaxed">
                Diplomatic armistice instruments, decrypted dispatches, humanitarian tracing reports, and photographic conservation plates — catalogued as crisp archival folios.
              </p>
            </div>
            <div className="hidden sm:flex items-center shrink-0 bg-[#FFFFFF] border border-[#0B0B0B] p-2">
              <DossierCompassSeal label="DIPLOMATICS" size={84} />
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#0B0B0B]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-1 gap-y-2 text-[13px]">
              {mediaTypes.map((mt, idx) => (
                <span key={mt} className="inline-flex items-center">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setMediaFilter(mt)}
                    className={`transition-colors whitespace-nowrap cursor-pointer ${
                      mediaFilter === mt
                        ? 'text-[#0B0B0B] font-semibold underline underline-offset-4 decoration-[#3D6EF2]'
                        : 'text-[#666666] hover:text-[#0B0B0B]'
                    }`}
                  >
                    {mt}
                  </button>
                  {idx < mediaTypes.length - 1 && (
                    <span className="text-[#999999] mr-2.5" aria-hidden="true">,</span>
                  )}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filter documents by period"
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value as WarPeriod | 'all')}
                className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] text-[12px] px-3 py-2 focus:outline-none focus:border-[#3D6EF2]"
              >
                <option value="all">All Periods</option>
                <option value="ww1">First World War</option>
                <option value="interwar">Interwar</option>
                <option value="ww2">Second World War</option>
                <option value="aftermath">Aftermath</option>
              </select>

              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, repository, call number..."
                className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] placeholder-[#777777] text-[12px] px-3.5 py-2 w-64 focus:outline-none focus:border-[#3D6EF2]"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 grid lg:grid-cols-12 gap-10 items-start">
        {/* Document Catalogue Index — Sharp Hairline List */}
        <div className="lg:col-span-5">
          <div className="flex items-baseline justify-between mb-4 pb-3 border-b border-[#0B0B0B]">
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
              Catalogued Holdings
            </span>
            <span className="text-[11px] text-[#555555] tabular-nums">
              {filtered.length} Folios
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="border border-[#0B0B0B] bg-[#FAF9F7] p-8 text-center">
              <p className="font-journal-display text-2xl text-[#0B0B0B]">No archival records match your filter.</p>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  setMediaFilter('All');
                  setPeriodFilter('all');
                  setQuery('');
                }}
                className="mt-3 text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] hover:text-[#0B0B0B] underline underline-offset-4 cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="border border-[#0B0B0B] divide-y divide-[#0B0B0B]/20">
              {filtered.map((doc, idx) => {
                const active = doc.id === activeDoc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setSelectedId(doc.id)}
                    className={`w-full text-left p-5 rounded-none transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#FAF9F7]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.14em] tabular-nums">
                      <span className={active ? 'text-[#8CB0FF] font-semibold' : 'text-[#3D6EF2] font-semibold'}>
                        DOC. {toRomanNumeral(idx + 1)} · {doc.mediaType}
                      </span>
                      <span className={active ? 'text-[#FFFFFF]/75' : 'text-[#555555]'}>{doc.dateLabel}</span>
                    </div>
                    <h2 className={`mt-1.5 font-journal-display text-[1.45rem] leading-tight ${active ? 'text-[#FFFFFF]' : 'text-[#0B0B0B]'}`}>
                      {doc.title}
                    </h2>
                    <p className={`mt-1.5 text-[11px] truncate ${active ? 'text-[#FFFFFF]/75' : 'text-[#555555]'}`}>
                      {doc.repository} · {doc.archivalReference}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive Annotated Primary Source Document Reader */}
        <div className="lg:col-span-7 space-y-8 min-w-0">
          <AnnotatedSourceReader
            doc={activeDoc}
            isSpeaking={isSpeaking}
            onToggleSpeak={() =>
              isSpeaking
                ? stopNarration()
                : speakNarration(
                    `${activeDoc.title}. ${activeDoc.archivalSummaryExcerpt} ${activeDoc.historicalContext}`
                  )
            }
            onOpenConnectionMap={(docId) =>
              navigate(`/research?node=${encodeURIComponent(docId)}#connection-map`)
            }
          />

          {/* Consolidated Cross-Referenced Curatorial Shelf */}
          {(relatedBattles.length > 0 || relatedPeople.length > 0 || relatedEvents.length > 0) && (
            <div className="bg-[#FAF9F7] border border-[#0B0B0B] p-6 sm:p-7 grid sm:grid-cols-3 gap-6">
              {relatedBattles.length > 0 && (
                <div>
                  <div className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Campaigns</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {relatedBattles.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/battles/${b.id}`)}
                        className="w-full text-left text-[13px] text-[#0B0B0B] hover:text-[#3D6EF2] flex items-center justify-between gap-1 cursor-pointer transition-colors"
                      >
                        <span className="font-medium">{b.title}</span>
                        <ArrowRight className="w-3 h-3 text-[#3D6EF2] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {relatedPeople.length > 0 && (
                <div>
                  <div className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Witnesses &amp; Signatories</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {relatedPeople.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/people/${p.id}`)}
                        className="group w-full text-left text-[13px] text-[#0B0B0B] hover:text-[#1D4ED8] flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <PersonPortrait
                            name={p.fullName}
                            lifespan={p.lifespan}
                            portraitImageKey={p.portraitImageKey}
                            size="xs"
                          />
                          <span className="font-medium truncate">{p.fullName}</span>
                        </span>
                        <ArrowRight className="w-3 h-3 text-[#1D4ED8] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {relatedEvents.length > 0 && (
                <div>
                  <div className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Chronology</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {relatedEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/timeline?event=${ev.id}`)}
                        className="w-full text-left text-[13px] text-[#0B0B0B] hover:text-[#3D6EF2] flex items-center justify-between gap-1 cursor-pointer transition-colors"
                      >
                        <span className="font-medium truncate">{ev.title}</span>
                        <ArrowRight className="w-3 h-3 text-[#3D6EF2] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
