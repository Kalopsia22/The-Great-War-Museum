import { useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, FileText, MapPin, Swords } from 'lucide-react';
import type { ExhibitionMilestone } from '../../data/exhibitionTimelines';
import { PEOPLE_PROFILES } from '../../data/timelineAndPeople';
import { DOCUMENTS } from '../../data/museumAndArchive';
import { SOURCE_MAP } from '../../data/sources';
import {
  filterMilestonesByTrack,
  getMilestoneYearSpan,
  resolveActiveMilestone,
  stepMilestoneId,
} from '../../utils/exhibitionTimelineUtils';
import { useArchiveRouter } from '../../context/RouterContext';
import { PersonPortrait } from '../PersonPortrait';

interface InteractiveExhibitionTimelineProps<TTrack extends string> {
  eyebrow: string;
  heading: string;
  description: string;
  trackTabs: Array<{ id: TTrack; label: string }>;
  milestones: readonly ExhibitionMilestone<TTrack>[];
  defaultTrack: TTrack;
  variant?: 'white' | 'rag';
  testId?: string;
}

export function InteractiveExhibitionTimeline<TTrack extends string>({
  eyebrow,
  heading,
  description,
  trackTabs,
  milestones,
  defaultTrack,
  variant = 'rag',
  testId = 'interactive-exhibition-timeline',
}: InteractiveExhibitionTimelineProps<TTrack>) {
  const { navigate } = useArchiveRouter();
  const [activeTrack, setActiveTrack] = useState<TTrack>(defaultTrack);
  const [selectedId, setSelectedId] = useState<string>(milestones[0]?.id ?? '');

  const filtered = useMemo(
    () => filterMilestonesByTrack(milestones, activeTrack),
    [milestones, activeTrack]
  );

  const activeMilestone = useMemo(
    () => resolveActiveMilestone(filtered, selectedId),
    [filtered, selectedId]
  );

  const span = useMemo(() => getMilestoneYearSpan(filtered), [filtered]);
  const activeIndex = activeMilestone
    ? Math.max(0, filtered.findIndex((m) => m.id === activeMilestone.id))
    : 0;

  const linkedPeople = useMemo(() => {
    if (!activeMilestone?.relatedPersonIds?.length) return [];
    return activeMilestone.relatedPersonIds
      .map((pid) => PEOPLE_PROFILES.find((p) => p.id === pid))
      .filter((p): p is (typeof PEOPLE_PROFILES)[number] => Boolean(p));
  }, [activeMilestone]);

  const linkedDoc = activeMilestone?.relatedDocumentId
    ? DOCUMENTS.find((d) => d.id === activeMilestone.relatedDocumentId)
    : undefined;

  const handleStep = (delta: number) => {
    if (!activeMilestone) return;
    const nextId = stepMilestoneId(filtered, activeMilestone.id, delta);
    if (nextId) setSelectedId(nextId);
  };

  return (
    <section
      data-testid={testId}
      className={`border-t border-b border-[#0B0B0B] ${
        variant === 'rag' ? 'bg-[#F7F6F2] archival-paper-grain' : 'bg-[#FFFFFF]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-8">
        {/* Section Heading & Chronological Span */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#0B0B0B]">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
              {eyebrow}
            </p>
            <h2 className="mt-2 font-journal-display text-3xl sm:text-5xl font-normal text-[#0B0B0B] leading-[1.04]">
              {heading}
            </h2>
            <p className="mt-3 font-archival-serif text-[18px] text-[#3F3F3F] leading-relaxed">
              {description}
            </p>
          </div>
          <div className="text-left lg:text-right shrink-0">
            <div className="text-[11px] uppercase tracking-[0.16em] text-[#555555]">
              Selected Span
            </div>
            <div className="mt-1 font-journal-display text-3xl text-[#0B0B0B] tabular-nums">
              {span.count > 0 ? `${span.startYear}–${span.endYear}` : '—'}
            </div>
            <div className="text-[11px] text-[#3D6EF2] font-medium tabular-nums">
              {span.count} Documented {span.count === 1 ? 'Milestone' : 'Milestones'}
            </div>
          </div>
        </div>

        {/* Filter Controls + Step Navigation */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label={`${heading} filter tracks`}
            className="flex flex-wrap items-center gap-1.5"
          >
            {trackTabs.map((tab) => {
              const active = activeTrack === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-uiverse-raw="true"
                  onClick={() => {
                    setActiveTrack(tab.id);
                    const nextFiltered = filterMilestonesByTrack(milestones, tab.id);
                    if (nextFiltered[0]) setSelectedId(nextFiltered[0].id);
                  }}
                  className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] border rounded-none transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] font-semibold'
                      : 'bg-[#FFFFFF] border-[#0B0B0B]/35 text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-[#555555] tabular-nums mr-1">
              {filtered.length > 0 ? `${activeIndex + 1} / ${filtered.length}` : '0 / 0'}
            </span>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => handleStep(-1)}
              aria-label="Previous timeline milestone"
              className="w-9 h-9 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] flex items-center justify-center rounded-none transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => handleStep(1)}
              aria-label="Next timeline milestone"
              className="w-9 h-9 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] flex items-center justify-center rounded-none transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Interactive Horizontal Chronological Rail */}
        <div
          className="overflow-x-auto pb-2"
          aria-label="Chronological milestone selector"
        >
          <div className="flex items-stretch gap-0 min-w-max border-t border-l border-[#0B0B0B] bg-[#FFFFFF]">
            {filtered.map((m, idx) => {
              const active = activeMilestone?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-uiverse-raw="true"
                  data-active={active ? 'true' : 'false'}
                  onClick={() => setSelectedId(m.id)}
                  className={`relative w-56 sm:w-60 text-left p-4 border-r border-b border-[#0B0B0B] transition-colors rounded-none cursor-pointer ${
                    active
                      ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.12em] tabular-nums">
                    <span className={`whitespace-nowrap shrink-0 ${active ? 'text-[#8CB0FF] font-semibold' : 'text-[#3D6EF2] font-semibold'}`}>
                      {String(idx + 1).padStart(2, '0')} · {m.year}
                    </span>
                    <span className={`truncate text-right min-w-0 ${active ? 'text-[#FFFFFF]/70' : 'text-[#666666]'}`}>
                      {m.trackLabel.split(' ')[0]}
                    </span>
                  </div>
                  <p className={`mt-2 font-journal-display text-[19px] leading-snug line-clamp-2 ${active ? 'text-[#FFFFFF]' : 'text-[#0B0B0B]'}`}>
                    {m.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Milestone Inspector Plate */}
        {activeMilestone && (
          <article className="bg-[#FFFFFF] border border-[#0B0B0B] grid lg:grid-cols-12">
            <div className="lg:col-span-8 p-7 sm:p-10 space-y-5 lg:border-r border-b lg:border-b-0 border-[#0B0B0B]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em]">
                <span className="text-[#3D6EF2] font-semibold">
                  {activeMilestone.dateLabel} · {activeMilestone.trackLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#555555]">
                  <MapPin className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                  <span>{activeMilestone.location}</span>
                </span>
              </div>

              <h3 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B] leading-[1.06]">
                {activeMilestone.title}
              </h3>

              <p className="font-archival-serif italic text-[19px] text-[#3F3F3F] leading-relaxed max-w-prose">
                {activeMilestone.summary}
              </p>

              <p className="font-archival-serif text-[17.5px] text-[#1A1A1A] leading-[1.78] max-w-prose">
                {activeMilestone.historicalDetail}
              </p>

              <div className="pt-5 border-t border-[#0B0B0B]/15">
                <span className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Documented Historical Outcome
                </span>
                <p className="mt-1.5 text-[14px] text-[#0B0B0B] font-medium leading-relaxed">
                  {activeMilestone.documentedOutcome}
                </p>
              </div>

              <div className="pt-3 border-t border-[#0B0B0B]/15 text-[11px] text-[#666666]">
                Repositories:{' '}
                {activeMilestone.sourceIds
                  .map((sid) => SOURCE_MAP[sid]?.institution)
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>

            {/* Right Rail: Linked Figures, Documents & Campaigns */}
            <aside className="lg:col-span-4 bg-[#FAF9F6] p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-6">
                {linkedPeople.length > 0 && (
                  <div className="space-y-3">
                    <div className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                      Associated Historical Figures
                    </div>
                    <div className="space-y-2.5">
                      {linkedPeople.map((person) => (
                        <button
                          key={person.id}
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => navigate(`/people/${person.id}`)}
                          className="w-full text-left flex items-center gap-3 p-2.5 border border-[#0B0B0B]/20 bg-[#FFFFFF] hover:border-[#3D6EF2] transition-colors group rounded-none cursor-pointer"
                        >
                          <PersonPortrait
                            name={person.fullName}
                            lifespan={person.lifespan}
                            portraitImageKey={person.portraitImageKey}
                            size="xs"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-journal-display text-lg text-[#0B0B0B] group-hover:text-[#3D6EF2] truncate leading-tight">
                              {person.fullName}
                            </div>
                            <div className="text-[10.5px] text-[#666666] truncate">
                              {person.category} · {person.lifespan}
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {linkedDoc && (
                  <div className="space-y-2">
                    <div className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                      Primary Archival Record
                    </div>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/documents?doc=${linkedDoc.id}`)}
                      className="w-full text-left p-3.5 border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#F6F8FC] hover:border-[#3D6EF2] transition-colors rounded-none cursor-pointer group"
                    >
                      <div className="flex items-start gap-2.5">
                        <FileText className="w-4 h-4 text-[#3D6EF2] shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="font-journal-display text-lg text-[#0B0B0B] group-hover:text-[#3D6EF2] leading-snug">
                            {linkedDoc.title}
                          </div>
                          <div className="mt-1 text-[10.5px] text-[#666666]">
                            {linkedDoc.dateLabel} · {linkedDoc.mediaType}
                          </div>
                        </div>
                      </div>
                    </button>
                  </div>
                )}

                {activeMilestone.relatedBattleId && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(`/battles/${activeMilestone.relatedBattleId}`)}
                    className="w-full inline-flex items-center justify-between px-4 py-3 border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[11px] uppercase tracking-[0.16em] transition-colors rounded-none cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Campaign Dossier</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="pt-4 border-t border-[#0B0B0B]/15 text-[11px] text-[#666666] tabular-nums">
                Milestone {String(activeIndex + 1).padStart(2, '0')} of {String(filtered.length).padStart(2, '0')} in current track.
              </div>
            </aside>
          </article>
        )}
      </div>
    </section>
  );
}
