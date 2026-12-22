import { ArrowRight, Scale, Globe2, Calendar, FileText } from 'lucide-react';
import { AFTERMATH_THEMES, DOCUMENTS } from '../data/museumAndArchive';
import {
  AFTERMATH_MILESTONES,
  AFTERMATH_TRACK_TABS,
  SETTLEMENT_COMPARISON_ROWS,
} from '../data/exhibitionTimelines';
import { SOURCE_MAP } from '../data/sources';
import { useArchiveRouter } from '../context/RouterContext';
import { ArchivalImage } from '../components/ArchivalImage';
import { InteractiveExhibitionTimeline } from '../components/dossier/InteractiveExhibitionTimeline';

export function AftermathPage() {
  const { navigate } = useArchiveRouter();

  const treatyDocs = DOCUMENTS.filter(
    (d) => d.period === 'aftermath' || d.mediaType === 'Treaty & Diplomatic'
  );

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      <section className="bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium mb-4">
                Settlement, Law &amp; Global Transformation &nbsp;·&nbsp; 1919–1949
              </p>
              <h1 className="font-journal-display text-5xl sm:text-6xl lg:text-[4.25rem] font-normal leading-[1.02] text-[#0B0B0B]">
                Aftermath &amp; Historical Legacy
              </h1>
              <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] max-w-2xl leading-relaxed">
                Examining the peace settlements, territorial realignments, international war crimes tribunals, humanitarian charters, economic reconstruction programmes, decolonisation movements, and ideological divisions that shaped the modern international order.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/timeline?period=aftermath')}
                  className="inline-flex items-center gap-2 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] border border-[#0B0B0B] hover:border-[#3D6EF2] px-5 py-3 text-[11px] uppercase tracking-[0.18em] transition-colors whitespace-nowrap rounded-none cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Post-War Chronology</span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate('/documents')}
                  className="inline-flex items-center gap-2 border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] px-5 py-3 text-[11px] uppercase tracking-[0.18em] transition-colors whitespace-nowrap rounded-none cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Inspect Treaties &amp; Charters</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex items-center">
              <ArchivalImage
                assetKey="parchmentDispatch"
                aspectClass="aspect-[4/3]"
                frameClassName="border border-[#0B0B0B] rounded-none w-full"
                priority
              />
            </div>
          </div>

          {/* 4-Column Quick Ledger */}
          <dl className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#0B0B0B]">
            <div className="p-5 border-r border-b border-[#0B0B0B] bg-[#FAF9F6]">
              <dt className="text-[10.5px] uppercase tracking-[0.16em] text-[#555555]">Chronological Span</dt>
              <dd className="mt-1.5 font-journal-display text-3xl text-[#0B0B0B] tabular-nums">1919–1949</dd>
            </div>
            <div className="p-5 border-r border-b border-[#0B0B0B] bg-[#FFFFFF]">
              <dt className="text-[10.5px] uppercase tracking-[0.16em] text-[#555555]">Key Milestones</dt>
              <dd className="mt-1.5 font-journal-display text-3xl text-[#0B0B0B] tabular-nums">
                {AFTERMATH_MILESTONES.length}
              </dd>
            </div>
            <div className="p-5 border-r border-b border-[#0B0B0B] bg-[#FAF9F6]">
              <dt className="text-[10.5px] uppercase tracking-[0.16em] text-[#555555]">Treaties &amp; Charters</dt>
              <dd className="mt-1.5 font-journal-display text-3xl text-[#0B0B0B] tabular-nums">
                {treatyDocs.length}
              </dd>
            </div>
            <div className="p-5 border-r border-b border-[#0B0B0B] bg-[#FFFFFF]">
              <dt className="text-[10.5px] uppercase tracking-[0.16em] text-[#555555]">Thematic Chapters</dt>
              <dd className="mt-1.5 font-journal-display text-3xl text-[#0B0B0B] tabular-nums">
                {AFTERMATH_THEMES.length}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Interactive Settlement & Law Timeline */}
      <InteractiveExhibitionTimeline
        eyebrow="Interactive Post-War Chronology · 1919–1949"
        heading="From Versailles to the Bipolar Order"
        description="Filter diplomatic settlements, war crimes tribunals, recovery plans, and decolonisation turning points to inspect primary outcomes and linked archival figures."
        trackTabs={AFTERMATH_TRACK_TABS}
        milestones={AFTERMATH_MILESTONES}
        defaultTrack="all"
        variant="rag"
        testId="aftermath-timeline"
      />

      {/* Side-by-Side 1919 vs. 1945 Settlement Comparison */}
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <div className="pb-6 border-b border-[#0B0B0B] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
                Comparative Institutional Analysis
              </p>
              <h2 className="mt-2 font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B]">
                Two Peace Settlements: 1919 vs. 1945
              </h2>
            </div>
            <span className="text-[11px] uppercase tracking-[0.16em] text-[#555555] tabular-nums">
              {SETTLEMENT_COMPARISON_ROWS.length} Structural Dimensions
            </span>
          </div>

          <div className="mt-8 border-t border-l border-[#0B0B0B] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-[#FAF9F6] text-[11px] uppercase tracking-[0.16em]">
                  <th className="p-4 border-r border-b border-[#0B0B0B] text-[#555555] font-semibold w-1/5">
                    Dimension
                  </th>
                  <th className="p-4 border-r border-b border-[#0B0B0B] text-[#0B0B0B] font-semibold w-2/5">
                    Post-WWI Settlement (1919–1923)
                  </th>
                  <th className="p-4 border-r border-b border-[#0B0B0B] text-[#3D6EF2] font-semibold w-2/5">
                    Post-WWII Settlement (1944–1949)
                  </th>
                </tr>
              </thead>
              <tbody>
                {SETTLEMENT_COMPARISON_ROWS.map((row) => (
                  <tr key={row.dimension} className="align-top bg-[#FFFFFF]">
                    <td className="p-5 border-r border-b border-[#0B0B0B] font-journal-display text-xl text-[#0B0B0B] bg-[#FAF9F6]">
                      {row.dimension}
                    </td>
                    <td className="p-5 border-r border-b border-[#0B0B0B]">
                      <div className="text-[12px] uppercase tracking-[0.12em] font-semibold text-[#0B0B0B]">
                        {row.postWwiLabel}
                      </div>
                      <p className="mt-1.5 font-archival-serif text-[16.5px] text-[#3F3F3F] leading-relaxed">
                        {row.postWwiDetail}
                      </p>
                    </td>
                    <td className="p-5 border-r border-b border-[#0B0B0B]">
                      <div className="text-[12px] uppercase tracking-[0.12em] font-semibold text-[#3D6EF2]">
                        {row.postWwiiLabel}
                      </div>
                      <p className="mt-1.5 font-archival-serif text-[16.5px] text-[#1A1A1A] leading-relaxed">
                        {row.postWwiiDetail}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Thematic Chapters */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 space-y-12">
        <div className="pb-5 border-b border-[#0B0B0B]">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
            Curatorial Monograph Chapters
          </p>
          <h2 className="mt-1.5 font-journal-display text-3xl sm:text-5xl font-normal text-[#0B0B0B]">
            Structural Legacies of Total War
          </h2>
        </div>

        {AFTERMATH_THEMES.map((theme, idx) => (
          <article
            key={theme.id}
            className="grid lg:grid-cols-12 gap-8 lg:gap-12 pb-12 border-b border-[#0B0B0B]/20 last:border-0"
          >
            <div className="lg:col-span-4 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium">
                Chapter 0{idx + 1} &nbsp;·&nbsp; {theme.eraLabel}
              </p>
              <h3 className="font-journal-display text-4xl font-normal text-[#0B0B0B] leading-tight">
                {theme.title}
              </h3>
              <p className="font-archival-serif italic text-lg text-[#3F3F3F] leading-relaxed">
                {theme.summary}
              </p>
            </div>

            <div className="lg:col-span-8 space-y-6">
              <div className="bg-[#FFFFFF] border border-[#0B0B0B] p-7 sm:p-10 space-y-6">
                <p className="font-archival-serif text-lg sm:text-[19px] text-[#0B0B0B] leading-relaxed max-w-prose">
                  {theme.analysis}
                </p>

                <div className="pt-6 border-t border-[#0B0B0B]/15">
                  <h4 className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium flex items-center gap-2 mb-3">
                    {idx % 2 === 0 ? <Scale className="w-3.5 h-3.5" /> : <Globe2 className="w-3.5 h-3.5" />}
                    <span>Documented Institutional Outcomes</span>
                  </h4>
                  <ul className="grid sm:grid-cols-2 border-t border-l border-[#0B0B0B] text-sm text-[#0B0B0B]">
                    {theme.institutionalOutcomes.map((outcome) => (
                      <li
                        key={outcome}
                        className="bg-[#F7F6F2] px-4 py-3 border-r border-b border-[#0B0B0B] font-archival-serif text-[16px]"
                      >
                        {outcome}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-[#0B0B0B]/15 text-[11px] text-[#666666]">
                  Sources:{' '}
                  {theme.sourceIds
                    .map((sid) => SOURCE_MAP[sid]?.institution)
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
            </div>
          </article>
        ))}

        {/* Linked Treaties & Charters */}
        {treatyDocs.length > 0 && (
          <div className="pt-8 border-t border-[#0B0B0B]">
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B]">
                Key Diplomatic &amp; Legal Instruments
              </h2>
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#666666] tabular-nums">
                {treatyDocs.length} Primary Records
              </span>
            </div>
            <div className="grid md:grid-cols-3 border-t border-l border-[#0B0B0B]">
              {treatyDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(`/documents?doc=${doc.id}`)}
                  className="text-left border-r border-b border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#F6F8FC] p-6 transition-colors group rounded-none cursor-pointer"
                >
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-medium">
                    {doc.dateLabel}
                  </div>
                  <h3 className="mt-2 font-journal-display text-2xl font-normal text-[#0B0B0B] group-hover:text-[#3D6EF2] transition-colors leading-snug">
                    {doc.title}
                  </h3>
                  <p className="mt-2 font-archival-serif text-[16px] text-[#3F3F3F] line-clamp-3 leading-relaxed">
                    {doc.description}
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#0B0B0B] group-hover:text-[#3D6EF2]">
                    <span>Read Archival Record</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

