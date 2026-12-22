import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  BookOpen,
  ArrowRight,
  AlertTriangle,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { HISTORICAL_SOURCES } from '../data/sources';
import {
  searchArchiveCorpus,
  type ArchiveSearchResult,
} from '../utils/archiveEngine';
import { useArchiveRouter } from '../context/RouterContext';
import { HistoricalConnectionMap } from '../components/research/HistoricalConnectionMap';

interface AiResearchResponse {
  answer: string;
  establishedFacts: string[];
  historiographicalNotes: string;
  citedRecordIds: string[];
  recommendedFollowUps: string[];
}

const SAMPLE_QUESTIONS = [
  'How did the Battle of Verdun and the Battle of the Somme shape Allied attrition strategy in 1916?',
  'What role did Bletchley Park cryptanalysis and radar play in the Battle of the Atlantic and Battle of Britain?',
  'How do institutional archives document the Holocaust and the Nuremberg war crimes trials?',
  'Compare the strategic turning points of Stalingrad and Midway in 1942–1943.',
];

export function ResearchPage() {
  const { navigate, params, editorialDrafts } = useArchiveRouter();
  const initialQuery = params.get('q') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiResearchResponse | null>(null);
  const [aiModel, setAiModel] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const initialNodeId = params.get('node');

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setAiConfigured(Boolean(d?.aiConfigured)))
      .catch(() => setAiConfigured(null));
  }, []);

  const retrievedRecords: ArchiveSearchResult[] = useMemo(() => {
    const activeQ = submittedQuery.trim() || query.trim();
    if (!activeQ) return [];
    return searchArchiveCorpus(activeQ, editorialDrafts).slice(0, 10);
  }, [submittedQuery, query, editorialDrafts]);

  const runResearchQuery = async (question: string) => {
    const cleaned = question.trim();
    if (!cleaned) return;
    setQuery(cleaned);
    setSubmittedQuery(cleaned);
    setErrorMessage(null);
    setAiResult(null);
    setIsLoading(true);

    const localEvidence = searchArchiveCorpus(cleaned, editorialDrafts).slice(0, 10);

    try {
      const response = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: cleaned,
          records: localEvidence.map((r) => ({
            id: r.id,
            entityType: r.entityType,
            title: r.title,
            date: r.date,
            summary: r.summary,
            sourceCitation: r.sourceCitation,
            repository: r.repository,
          })),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(
          payload?.error ||
            'The archival research service returned an error. You may still inspect the retrieved local records below.'
        );
        return;
      }

      setAiResult(payload.result);
      setAiModel(payload.model ?? 'gemini-4-hydrogen');
    } catch {
      setErrorMessage(
        'Unable to reach the archival research server. Please inspect the retrieved records below or retry shortly.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setSubmittedQuery(initialQuery);
    }
  }, [initialQuery]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      {/* Header */}
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium mb-4">
            Scholarship, Retrieval &amp; Provenance &nbsp;·&nbsp; 1914–1945
          </p>
          <h1 className="font-journal-display text-5xl sm:text-6xl lg:text-[4.25rem] font-normal leading-[1.02] text-[#0B0B0B]">
            Research &amp; Sources
          </h1>
          <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] max-w-3xl leading-relaxed">
            Interrogate the archive with a source-grounded Historical Research Librarian, traverse cross-referenced historical entities in the Knowledge Graph Explorer, and verify every citation against our institutional source registry.
          </p>
        </div>
      </section>

      {/* 1. Historical Research Librarian */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 border-b border-[#0B0B0B]">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium">
              Source-Grounded Inquiry
            </p>
            <h2 className="mt-1 font-journal-display text-4xl font-normal text-[#0B0B0B]">
              Historical Research Librarian
            </h2>
          </div>
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">
            {aiConfigured === false
              ? 'Local Retrieval Active'
              : 'Local Retrieval + Historiographical Synthesis'}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runResearchQuery(query);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#3D6EF2] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a historical question about 1914–1945 campaigns, diplomacy, technology, or primary sources..."
              className="w-full bg-[#FFFFFF] border border-[#0B0B0B] focus:border-[#3D6EF2] pl-11 pr-4 py-3.5 text-sm text-[#0B0B0B] placeholder-[#888888] rounded-none focus:outline-none"
            />
          </div>
          <button
            type="submit"
            data-uiverse-raw="true"
            disabled={isLoading || !query.trim()}
            className="inline-flex items-center justify-center gap-2 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] disabled:opacity-50 px-6 py-3.5 text-[11px] uppercase tracking-[0.18em] transition-colors whitespace-nowrap rounded-none cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Consulting Archive...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Consult Librarian</span>
              </>
            )}
          </button>
        </form>

        {/* Suggested Inquiries */}
        <div className="mt-4 flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((sq) => (
            <button
              key={sq}
              type="button"
              data-uiverse-raw="true"
              onClick={() => runResearchQuery(sq)}
              className="text-left text-xs text-[#3F3F3F] hover:text-[#0B0B0B] bg-[#F7F7F5] border border-[#0B0B0B]/20 hover:border-[#3D6EF2] hover:bg-[#F6F8FC] px-3.5 py-2 transition-colors rounded-none cursor-pointer"
            >
              {sq}
            </button>
          ))}
        </div>

        {/* Results Grid */}
        <div className="mt-8 grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            {errorMessage && (
              <div
                role="alert"
                className="border border-[#0B0B0B] bg-[#FEF2F2] p-6 flex items-start gap-3"
              >
                <AlertTriangle className="w-5 h-5 text-[#9B2C2C] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9B2C2C] font-medium">
                    Research Synthesis Unavailable
                  </p>
                  <p className="text-sm text-[#0B0B0B] leading-relaxed">{errorMessage}</p>
                </div>
              </div>
            )}

            {aiResult ? (
              <article className="bg-[#FFFFFF] border border-[#0B0B0B] p-7 sm:p-10 space-y-6">
                <div className="pb-4 border-b border-[#0B0B0B]/15 flex flex-wrap items-baseline justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                  <span className="text-[#3D6EF2] font-medium">Librarian Synthesis (Non-Archival Commentary)</span>
                  <span>MODEL: {aiModel}</span>
                </div>

                <div className="space-y-4 font-archival-serif text-[19px] text-[#0B0B0B] leading-relaxed whitespace-pre-line">
                  {aiResult.answer}
                </div>

                {aiResult.establishedFacts?.length > 0 && (
                  <div className="pt-5 border-t border-[#0B0B0B]/15">
                    <h3 className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium mb-3">
                      Established Historical Consensus
                    </h3>
                    <ul className="space-y-2.5 text-sm text-[#3F3F3F]">
                      {aiResult.establishedFacts.map((fact, idx) => (
                        <li key={idx} className="flex gap-3">
                          <span className="text-xs text-[#3D6EF2] font-medium tabular-nums shrink-0">
                            0{idx + 1}
                          </span>
                          <span className="font-archival-serif text-[17px] text-[#0B0B0B]">{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiResult.historiographicalNotes && (
                  <div className="border-l-2 border-[#3D6EF2] bg-[#F6F8FC] p-5">
                    <div className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                      Historiographical Qualification &amp; Evidentiary Limits
                    </div>
                    <p className="mt-1.5 font-archival-serif italic text-[17px] text-[#3F3F3F] leading-relaxed">
                      {aiResult.historiographicalNotes}
                    </p>
                  </div>
                )}

                {aiResult.citedRecordIds?.length > 0 && (
                  <div className="pt-4 border-t border-[#0B0B0B]/15">
                    <div className="text-[10px] uppercase tracking-[0.18em] text-[#666666] mb-2">
                      Cited Archive Records
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {aiResult.citedRecordIds.map((rid) => {
                        const rec = retrievedRecords.find((r) => r.id === rid);
                        return rec ? (
                          <button
                            key={rid}
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => navigate(rec.route)}
                            className="text-[11px] uppercase tracking-[0.12em] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] px-3 py-1.5 transition-colors rounded-none cursor-pointer"
                          >
                            {rec.title} →
                          </button>
                        ) : (
                          <span key={rid} className="text-xs text-[#666666]">
                            [{rid}]
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {aiResult.recommendedFollowUps?.length > 0 && (
                  <div className="pt-4 border-t border-[#0B0B0B]/15">
                    <div className="text-[10px] uppercase tracking-[0.18em] text-[#666666] mb-2">
                      Suggested Follow-Up Inquiries
                    </div>
                    <div className="space-y-2">
                      {aiResult.recommendedFollowUps.map((fq) => (
                        <button
                          key={fq}
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => runResearchQuery(fq)}
                          className="block text-left font-archival-serif text-[17px] text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 cursor-pointer"
                        >
                          {fq}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ) : (
              !errorMessage && (
                <div className="border border-[#0B0B0B] bg-[#F7F7F5] p-8 space-y-3">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium">
                    Methodology &amp; Verification Protocol
                  </p>
                  <p className="font-journal-display text-2xl text-[#0B0B0B] leading-snug">
                    Enter a historical question above to retrieve matching dossiers and generate a source-cited briefing.
                  </p>
                  <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
                    Every query first retrieves verified entries from the archive corpus (battles, timeline events, biographies, primary documents, technologies, and 3D artefacts). The Librarian is strictly instructed never to fabricate archival call numbers or quotations and to distinguish consensus facts from historiographical debate.
                  </p>
                </div>
              )
            )}
          </div>

          {/* Right 5 cols: Local Retrieved Evidence */}
          <div className="lg:col-span-5 border border-[#0B0B0B] bg-[#FFFFFF] p-6">
            <div className="flex items-baseline justify-between pb-4 border-b border-[#0B0B0B]">
              <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                Retrieved Archive Evidence
              </h3>
              <span className="text-[11px] text-[#666666] tabular-nums">
                {retrievedRecords.length} Matching
              </span>
            </div>

            {retrievedRecords.length === 0 ? (
              <p className="mt-4 font-archival-serif text-[17px] text-[#666666]">
                Type keywords or submit a question to retrieve matching records across the entire archive.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#0B0B0B]/15">
                {retrievedRecords.map((rec) => (
                  <li key={`${rec.entityType}-${rec.id}`} className="py-3.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(rec.route)}
                      className="w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                        <span>{rec.entityType}</span>
                        <span className="text-[#666666]">{rec.date}</span>
                      </div>
                      <div className="mt-1 font-journal-display text-xl text-[#0B0B0B] group-hover:text-[#3D6EF2] flex items-center justify-between gap-2">
                        <span>{rec.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </div>
                      <p className="mt-1 font-archival-serif text-[15px] text-[#3F3F3F] line-clamp-2">
                        {rec.summary}
                      </p>
                      <div className="mt-1.5 text-[10px] text-[#666666]">
                        Source: {rec.sourceCitation}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* 2. Interactive Historical Connection Map */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 border-b border-[#0B0B0B]">
        <HistoricalConnectionMap initialNodeId={initialNodeId} onNavigate={navigate} />
      </section>

      {/* 3. Institutional Source Registry */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Archival Provenance Directory</span>
            </p>
            <h2 className="mt-1 font-journal-display text-4xl font-normal text-[#0B0B0B]">
              Institutional Source Registry
            </h2>
          </div>
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#666666] tabular-nums">
            {HISTORICAL_SOURCES.length} Verified Repositories
          </span>
        </div>

        <div className="divide-y divide-[#0B0B0B]/15 border-t border-b border-[#0B0B0B]">
          {HISTORICAL_SOURCES.map((src) => (
            <div key={src.id} className="py-6 grid lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-3">
                <div className="font-journal-display text-2xl font-normal text-[#0B0B0B] leading-snug">
                  {src.institution}
                </div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[#3D6EF2] font-medium">
                  {src.referenceCode}
                </div>
              </div>
              <div className="lg:col-span-4">
                <div className="text-sm text-[#0B0B0B] font-medium">{src.title}</div>
                <div className="mt-1 text-[11px] text-[#666666]">
                  {src.year} &nbsp;·&nbsp; {src.verificationStatus}
                </div>
              </div>
              <div className="lg:col-span-4 font-archival-serif text-[16px] text-[#3F3F3F] leading-relaxed">
                {src.scope}
                <div className="mt-1 text-[11px] font-journal-sans text-[#666666]">{src.rights}</div>
              </div>
              <div className="lg:col-span-1 flex lg:justify-end">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] hover:text-[#3D6EF2] font-medium whitespace-nowrap"
                >
                  <span>Catalog</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
