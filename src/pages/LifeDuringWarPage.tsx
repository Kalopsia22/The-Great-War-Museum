import { ArrowRight, FileText, BookOpen } from 'lucide-react';
import { LIFE_TOPICS, DOCUMENTS } from '../data/museumAndArchive';
import { PEOPLE_PROFILES } from '../data/timelineAndPeople';
import { LIFE_MILESTONES, LIFE_TRACK_TABS } from '../data/exhibitionTimelines';
import { SOURCE_MAP } from '../data/sources';
import { useArchiveRouter } from '../context/RouterContext';
import { ArchivalImage } from '../components/ArchivalImage';
import { PersonPortrait } from '../components/PersonPortrait';
import { InteractiveExhibitionTimeline } from '../components/dossier/InteractiveExhibitionTimeline';
import {
  DossierCompassSeal,
  DossierOrnamentalRule,
  DossierPullQuote,
} from '../components/dossier/DossierArtElements';
import { toRomanNumeral } from '../utils/dossierFormatter';

const FEATURED_WITNESS_IDS = [
  'person-curie',
  'person-owen',
  'person-turing',
  'person-moulin',
  'person-scholl',
  'person-miller',
  'person-anne-frank',
];

export function LifeDuringWarPage() {
  const { navigate } = useArchiveRouter();

  const generalTopics = LIFE_TOPICS.filter((t) => !t.isSensitiveMemorial);
  const memorialTopics = LIFE_TOPICS.filter((t) => t.isSensitiveMemorial);
  const featuredWitnesses = FEATURED_WITNESS_IDS.map((id) =>
    PEOPLE_PROFILES.find((p) => p.id === id)
  ).filter((p): p is (typeof PEOPLE_PROFILES)[number] => Boolean(p));

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      {/* Pure White Opening Header */}
      <section className="bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold mb-4">
                Human Experience &amp; Memorial Dossiers · 1914–1945
              </p>
              <h1 className="font-journal-display uppercase tracking-[-0.02em] text-5xl sm:text-6xl lg:text-[4.6rem] leading-[0.96] text-[#0B0B0B]">
                Life During War
              </h1>
              <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] leading-relaxed max-w-2xl">
                Beyond operational maps and diplomatic treaties, total war reshaped daily existence for hundreds of millions of people — in front-line trenches, munitions factories, evacuated cities, prisoner camps, occupied territories, and sites of mass atrocity.
              </p>
              <div className="mt-8 flex flex-wrap gap-6 text-[12px] uppercase tracking-[0.14em] font-semibold">
                <a
                  href="#human-timeline"
                  className="text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 decoration-[#3D6EF2] transition-colors"
                >
                  Interactive Timeline
                </a>
                <a
                  href="#human-experience"
                  className="text-[#555555] hover:text-[#0B0B0B] underline underline-offset-4 decoration-[#0B0B0B]/40 transition-colors"
                >
                  Soldiers &amp; Home Front
                </a>
                <a
                  href="#holocaust"
                  className="text-[#555555] hover:text-[#0B0B0B] underline underline-offset-4 decoration-[#0B0B0B]/40 transition-colors"
                >
                  The Holocaust: History &amp; Evidence
                </a>
              </div>
            </div>
            <div className="lg:col-span-5 flex items-center">
              <div className="border border-[#0B0B0B] p-1 bg-[#FFFFFF] w-full">
                <ArchivalImage
                  assetKey="homefrontHall"
                  aspectClass="aspect-[4/3]"
                  frameClassName="w-full"
                  priority
                />
              </div>
            </div>
          </div>

          {/* Featured Witnesses Portrait Strip — All 7 Verified Archival Portraits */}
          <div className="mt-12 pt-8 border-t border-[#0B0B0B]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Scientists, Witnesses, Journalists &amp; Resistance Figures
              </p>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/people')}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] hover:text-[#3D6EF2] cursor-pointer transition-colors"
              >
                <span>Open Full People Directory</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 border-t border-l border-[#0B0B0B]">
              {featuredWitnesses.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(`/people/${person.id}`)}
                  className="text-left p-3.5 border-r border-b border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#F6F8FC] transition-colors group rounded-none cursor-pointer flex flex-col gap-2.5"
                >
                  <PersonPortrait
                    name={person.fullName}
                    lifespan={person.lifespan}
                    portraitImageKey={person.portraitImageKey}
                    size="plate"
                    className="w-full p-1"
                  />
                  <div className="min-w-0">
                    <div className="font-journal-display text-[17px] leading-tight text-[#0B0B0B] group-hover:text-[#3D6EF2] truncate">
                      {person.fullName}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#666666] tabular-nums truncate">
                      {person.lifespan}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Human Experience Timeline */}
      <div id="human-timeline">
        <InteractiveExhibitionTimeline
          eyebrow="Interactive Human Experience Chronology · 1914–1945"
          heading="Frontlines, Factories, Displacement & Dissent"
          description="Trace how total war unfolded through individual endurance — from mobile field X-ray units and shell-shock testimony to Bletchley Park shift work, underground archives, and camp liberation."
          trackTabs={LIFE_TRACK_TABS}
          milestones={LIFE_MILESTONES}
          defaultTrack="all"
          variant="rag"
          testId="life-during-war-timeline"
        />
      </div>

      {/* General Human Experience Dossiers — Pure White Architectural Plates */}
      <section id="human-experience" className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 space-y-12">
        <div className="border-b border-[#0B0B0B] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
              Social &amp; Humanitarian Studies
            </p>
            <h2 className="font-journal-display text-3xl sm:text-5xl text-[#0B0B0B] mt-1.5 leading-tight">
              Daily Existence, Labour, Captivity &amp; Resistance
            </h2>
          </div>
          <div className="hidden sm:block bg-[#FFFFFF] border border-[#0B0B0B] p-1.5 shrink-0">
            <DossierCompassSeal label="HUMAN ARCHIVE" size={64} />
          </div>
        </div>

        <div className="grid lg:grid-cols-2 border-t border-l border-[#0B0B0B]">
          {generalTopics.map((topic, index) => {
            const linkedDocs = DOCUMENTS.filter((d) => topic.relatedDocumentIds.includes(d.id));
            return (
              <article
                key={topic.id}
                className="min-w-0 h-full folio-surface text-[#0B0B0B] border-r border-b border-[#0B0B0B] p-6 sm:p-10 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.14em] tabular-nums">
                    <span className="text-[#3D6EF2] font-semibold">
                      FOLIO {toRomanNumeral(index + 1)} · {topic.category}
                    </span>
                    <span className="text-[#666666]">{topic.periodLabel}</span>
                  </div>

                  <h3 className="font-journal-display text-3xl sm:text-[2.2rem] text-[#000000] leading-[1.06]">
                    {topic.title}
                  </h3>

                  <p className="font-archival-serif italic text-[19px] text-[#333333] leading-snug">
                    {topic.summary}
                  </p>

                  <DossierOrnamentalRule />

                  <p className="font-archival-serif text-[18px] text-[#1A1A1A] leading-[1.78]">
                    {topic.historicalNarrative}
                  </p>

                  <div className="pt-4 border-t border-[#E0E0E0] space-y-2 text-[12.5px]">
                    <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                      Documentary Evidence &amp; Testimony
                    </div>
                    <p className="text-[#222222] leading-relaxed">{topic.documentedTestimonyNote}</p>
                    <p className="text-[11.5px] text-[#666666] pt-1">
                      <strong className="text-[#000000]">Context Figures:</strong> {topic.keyFigures}
                    </p>
                  </div>
                </div>

                <div className="pt-5 border-t border-[#0B0B0B] space-y-3 min-w-0">
                  {linkedDocs.length > 0 && (
                    <div className="space-y-1.5 min-w-0">
                      {linkedDocs.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => navigate(`/documents?doc=${doc.id}`)}
                          className="w-full min-w-0 text-left flex items-center justify-between gap-2 text-[12px] font-medium text-[#000000] hover:text-[#3D6EF2] py-1 cursor-pointer transition-colors"
                        >
                          <span className="inline-flex items-center gap-2 min-w-0 flex-1">
                            <FileText className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0" />
                            <span className="truncate">{doc.title}</span>
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="text-[11px] text-[#666666]">
                    <strong className="text-[#000000]">Sources:</strong>{' '}
                    {topic.sourceIds
                      .map((sid) => SOURCE_MAP[sid]?.institution)
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Solemn Memorial Section: The Holocaust — History and Evidence */}
      {memorialTopics.map((memorial) => {
        const linkedDocs = DOCUMENTS.filter((d) => memorial.relatedDocumentIds.includes(d.id));
        return (
          <section
            key={memorial.id}
            id="holocaust"
            className="border-t border-[#0B0B0B] bg-[#F4F3EF] archival-paper-grain text-[#0B0B0B]"
          >
            <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-24">
              <div className="grid lg:grid-cols-12 gap-12 items-start">
                <div className="lg:col-span-5 space-y-6">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
                    Memorial &amp; Evidentiary Dossier · {memorial.periodLabel}
                  </p>
                  <h2 className="font-journal-display text-4xl sm:text-5xl text-[#0B0B0B] leading-[1.04]">
                    {memorial.title}
                  </h2>
                  <p className="font-archival-serif italic text-xl text-[#333333] leading-relaxed">
                    {memorial.summary}
                  </p>
                  <div className="pt-4">
                    <div className="p-1 bg-[#FFFFFF] border border-[#0B0B0B]">
                      <ArchivalImage
                        assetKey="memorialLightwell"
                        aspectClass="aspect-[4/3]"
                        frameClassName="w-full"
                        captionOverride="Subterranean Memorial Lightwell study — quiet space of reflection and archival witness."
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="folio-surface border border-[#0B0B0B] p-8 sm:p-12 space-y-8 text-[#0B0B0B]">
                    <div className="pb-5 border-b border-[#0B0B0B] flex flex-wrap items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.14em]">
                      <span className="font-semibold text-[#000000]">Documentary Record of State-Sponsored Genocide</span>
                      <span className="text-[#666666]">USHMM · Yad Vashem · IMT Nuremberg</span>
                    </div>

                    <p className="font-archival-serif text-[19px] text-[#111111] leading-[1.82] editorial-dropcap">
                      {memorial.historicalNarrative}
                    </p>

                    <div className="pt-6 border-t border-[#D4D4D4]">
                      <h3 className="font-journal-display text-3xl text-[#000000]">
                        Archival Proof &amp; Survivor Testimony
                      </h3>
                      <p className="mt-3 font-archival-serif text-[18px] text-[#222222] leading-relaxed">
                        {memorial.documentedTestimonyNote}
                      </p>
                    </div>

                    <DossierPullQuote
                      eyebrow="Documented Human Loss"
                      quote={memorial.keyFigures}
                    />

                    {linkedDocs.length > 0 && (
                      <div className="pt-5 border-t border-[#0B0B0B] space-y-2">
                        <div className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                          Primary Documentary Records in This Archive
                        </div>
                        {linkedDocs.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => navigate(`/documents?doc=${doc.id}`)}
                            className="w-full text-left flex items-center justify-between py-2 text-[13.5px] font-medium text-[#000000] hover:text-[#3D6EF2] transition-colors cursor-pointer"
                          >
                            <span className="underline underline-offset-4">{doc.title}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="pt-5 border-t border-[#D4D4D4] space-y-2 text-[12px] text-[#333333]">
                      <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#000000] font-semibold flex items-center gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-[#3D6EF2]" />
                        <span>Verified Institutional Repositories</span>
                      </div>
                      {memorial.sourceIds.map((sid) => {
                        const src = SOURCE_MAP[sid];
                        return src ? (
                          <div key={sid}>
                            <span className="font-semibold text-[#000000]">{src.institution}</span> — {src.title} ({src.referenceCode})
                          </div>
                        ) : null;
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
