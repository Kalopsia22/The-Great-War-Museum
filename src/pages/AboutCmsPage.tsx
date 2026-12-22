import { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Trash2,
  SlidersHorizontal,
  ShieldCheck,
  BookOpen,
  FileEdit,
} from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import type { EditorialDraft, PublicationStatus, Theatre, WarPeriod } from '../data/types';

interface AboutCmsPageProps {
  initialTab: 'about' | 'cms';
}

const WORKFLOW_STATUSES: PublicationStatus[] = [
  'Draft',
  'Under Research',
  'Under Review',
  'Verified',
  'Published',
];

const THEATRES: Theatre[] = [
  'Western Front',
  'Eastern Front',
  'Gallipoli & Middle East',
  'Italian Front',
  'North Africa & Mediterranean',
  'Atlantic & Naval',
  'Pacific & Asia',
  'Home Front & Diplomacy',
  'Global',
];

export function AboutCmsPage({ initialTab }: AboutCmsPageProps) {
  const {
    navigate,
    reducedMotion,
    setReducedMotion,
    editorialDrafts,
    addEditorialDraft,
    updateDraftStatus,
    deleteEditorialDraft,
  } = useArchiveRouter();

  const [activeTab, setActiveTab] = useState<'about' | 'cms'>(initialTab);

  // CMS Form state
  const [entityType, setEntityType] = useState<EditorialDraft['entityType']>('Timeline Event');
  const [title, setTitle] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [period, setPeriod] = useState<WarPeriod>('ww2');
  const [theatre, setTheatre] = useState<Theatre>('Western Front');
  const [summary, setSummary] = useState('');
  const [sourceReference, setSourceReference] = useState('');
  const [status, setStatus] = useState<PublicationStatus>('Draft');
  const [aiAssistedFlag, setAiAssistedFlag] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const switchTab = (tab: 'about' | 'cms') => {
    setActiveTab(tab);
    navigate(tab === 'cms' ? '/cms' : '/about');
  };

  const handleSubmitDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dateLabel.trim() || !summary.trim() || !sourceReference.trim()) {
      setFormError('Title, historical date, summary, and institutional source reference are required.');
      return;
    }

    addEditorialDraft({
      entityType,
      title: title.trim(),
      dateLabel: dateLabel.trim(),
      period,
      theatre,
      summary: summary.trim(),
      sourceReference: sourceReference.trim(),
      status,
      aiAssistedFlag,
    });

    setTitle('');
    setDateLabel('');
    setSummary('');
    setSourceReference('');
    setStatus('Draft');
    setAiAssistedFlag(false);
    setFormError(null);
    setFormNotice('Archival record added to the local Editorial Workflow ledger.');
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium mb-4">
            Institutional Governance &amp; Curatorial Workflow
          </p>
          <h1 className="font-journal-display text-5xl sm:text-6xl lg:text-[4.25rem] font-normal leading-[1.02] text-[#0B0B0B]">
            {activeTab === 'cms' ? 'Editorial Archive CMS' : 'About & Archival Methodology'}
          </h1>
          <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] max-w-3xl leading-relaxed">
            Standards for historical accuracy, documentary provenance, visual classification, accessibility, and multi-stage editorial review across The Great War Museum.
          </p>

          <div className="mt-10 pt-6 border-t border-[#0B0B0B]/15 flex flex-wrap items-center gap-6">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => switchTab('about')}
              className={`pb-2 text-[11px] uppercase tracking-[0.18em] border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'about'
                  ? 'text-[#0B0B0B] border-[#3D6EF2] font-medium'
                  : 'text-[#666666] border-transparent hover:text-[#0B0B0B]'
              }`}
            >
              Methodology &amp; Accessibility
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => switchTab('cms')}
              className={`pb-2 text-[11px] uppercase tracking-[0.18em] border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'cms'
                  ? 'text-[#0B0B0B] border-[#3D6EF2] font-medium'
                  : 'text-[#666666] border-transparent hover:text-[#0B0B0B]'
              }`}
            >
              Editorial Workflow CMS ({editorialDrafts.length})
            </button>
          </div>
        </div>
      </section>

      {activeTab === 'about' ? (
        <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-8">
            <article className="bg-[#FFFFFF] border border-[#0B0B0B] p-8 sm:p-12 space-y-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium">
                  Charter of Historical Integrity
                </p>
                <h2 className="mt-2 font-journal-display text-4xl font-normal text-[#0B0B0B]">
                  Evidence Before Rhetoric
                </h2>
                <p className="mt-4 font-archival-serif text-lg sm:text-[19px] text-[#2B2B2B] leading-relaxed">
                  The Great War Museum is conceived as a non-partisan digital history museum dedicated to documenting the First and Second World Wars (1914–1945) with institutional rigor. Every battle dossier, timeline entry, biographical profile, and documentary summary is linked to established public archives including the Imperial War Museums, The National Archives (UK), U.S. National Archives (NARA), Library of Congress, Das Bundesarchiv, USHMM, Yad Vashem, the Australian and Canadian War Memorials, and the ICRC Archives.
                </p>
              </div>

              <div className="pt-7 border-t border-[#0B0B0B]/15 space-y-3">
                <h3 className="font-journal-display text-3xl font-normal text-[#0B0B0B]">
                  Visual Provenance &amp; Non-Archival Disclosure
                </h3>
                <p className="font-archival-serif text-lg text-[#3F3F3F] leading-relaxed">
                  Authentic primary archival photographs are never imitated or fabricated. All architectural studies, atmospheric landscape reconstructions, and procedural 3D technical models inside the Virtual Museum and Documentary Screening Room carry explicit provenance classifications identifying them as curatorial or technical reconstructions rather than original wartime photographs.
                </p>
              </div>

              <div className="pt-7 border-t border-[#0B0B0B]/15 space-y-3">
                <h3 className="font-journal-display text-3xl font-normal text-[#0B0B0B]">
                  Treatment of Atrocity, Genocide &amp; Human Cost
                </h3>
                <p className="font-archival-serif text-lg text-[#3F3F3F] leading-relaxed">
                  Warfare, totalitarian ideology, and mass atrocities are never glorified or gamified. Casualty statistics explicitly specify whether figures combine military killed, wounded, missing, or civilian fatalities. The Holocaust and Nazi crimes against humanity are documented in a dedicated, solemnly framed memorial dossier anchored in the archival holdings of USHMM, Yad Vashem, and the International Military Tribunal at Nuremberg.
                </p>
              </div>
            </article>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="border border-[#0B0B0B] bg-[#F7F7F5] p-6 space-y-4">
              <div className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Accessibility &amp; Viewing</span>
              </div>
              <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
                Every 3D Virtual Museum hall offers a 1-click 2D Conventional Gallery fallback, full keyboard navigation, and reduced-motion viewing.
              </p>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setReducedMotion(!reducedMotion)}
                className="w-full flex items-center justify-between border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] px-4 py-3 text-[11px] uppercase tracking-[0.16em] text-[#0B0B0B] transition-colors group rounded-none cursor-pointer"
              >
                <span>Reduced Motion Mode</span>
                <span className="text-[#3D6EF2] group-hover:text-[#80A6FF] font-medium">
                  {reducedMotion ? 'ENABLED' : 'STANDARD'}
                </span>
              </button>
            </div>

            <div className="border border-[#0B0B0B] bg-[#FFFFFF] p-6 space-y-3">
              <div className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Scholarly Governance</span>
              </div>
              <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
                Research synthesis outputs are always marked as non-archival scholarly commentary, grounded in local archive retrieval, and prohibited from fabricating citations, call numbers, or quotations.
              </p>
            </div>

            <div className="border border-[#0B0B0B] bg-[#F6F8FC] p-6 space-y-3">
              <div className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Editorial Review Pipeline</span>
              </div>
              <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
                Draft archival submissions progress through five transparent stages: Draft → Under Research → Under Review → Verified → Published.
              </p>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => switchTab('cms')}
                className="text-[11px] uppercase tracking-[0.18em] text-[#0B0B0B] border-b border-[#0B0B0B] hover:text-[#3D6EF2] hover:border-[#3D6EF2] pb-0.5 font-medium cursor-pointer"
              >
                Open Editorial CMS →
              </button>
            </div>
          </aside>
        </section>
      ) : (
        <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 grid lg:grid-cols-12 gap-10 items-start">
          {/* Left 5 cols: Submission Form */}
          <div className="lg:col-span-5 border border-[#0B0B0B] bg-[#FFFFFF] p-7 space-y-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium flex items-center gap-2">
                <FileEdit className="w-3.5 h-3.5" />
                <span>New Curatorial Entry</span>
              </p>
              <h2 className="mt-1 font-journal-display text-3xl font-normal text-[#0B0B0B]">
                Submit Archival Record
              </h2>
              <p className="mt-1.5 font-archival-serif text-[16px] text-[#3F3F3F] leading-relaxed">
                Records marked Verified or Published are persisted locally in your browser and automatically indexed in Global Search.
              </p>
            </div>

            {formError && (
              <div className="border border-[#0B0B0B] bg-[#FEF2F2] px-4 py-3 text-xs text-[#7F1D1D]">
                {formError}
              </div>
            )}
            {formNotice && (
              <div className="border border-[#0B0B0B] bg-[#F6F8FC] px-4 py-3 text-xs text-[#0B0B0B] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#3D6EF2] shrink-0" />
                <span>{formNotice}</span>
              </div>
            )}

            <form onSubmit={handleSubmitDraft} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cms-type" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1">
                    Record Type
                  </label>
                  <select
                    id="cms-type"
                    value={entityType}
                    onChange={(e) => setEntityType(e.target.value as EditorialDraft['entityType'])}
                    className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 px-3 py-2 text-xs text-[#0B0B0B] rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  >
                    <option value="Timeline Event">Timeline Event</option>
                    <option value="Archival Document">Archival Document</option>
                    <option value="Artefact Note">Artefact Note</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cms-period" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1">
                    War Period
                  </label>
                  <select
                    id="cms-period"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value as WarPeriod)}
                    className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 px-3 py-2 text-xs text-[#0B0B0B] rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  >
                    <option value="ww1">First World War</option>
                    <option value="interwar">Interwar Period</option>
                    <option value="ww2">Second World War</option>
                    <option value="aftermath">Aftermath</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="cms-title" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1">
                  Archival Record Title
                </label>
                <input
                  id="cms-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Battle of El Alamein — Eighth Army Operational Order"
                  className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 px-3.5 py-2.5 text-sm text-[#0B0B0B] placeholder-[#888888] rounded-none focus:outline-none focus:border-[#3D6EF2]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cms-date" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1">
                    Historical Date
                  </label>
                  <input
                    id="cms-date"
                    type="text"
                    value={dateLabel}
                    onChange={(e) => setDateLabel(e.target.value)}
                    placeholder="23 October 1942"
                    className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 px-3 py-2 text-xs text-[#0B0B0B] placeholder-[#888888] rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  />
                </div>
                <div>
                  <label htmlFor="cms-theatre" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1">
                    Theatre
                  </label>
                  <select
                    id="cms-theatre"
                    value={theatre}
                    onChange={(e) => setTheatre(e.target.value as Theatre)}
                    className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 px-3 py-2 text-xs text-[#0B0B0B] rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  >
                    {THEATRES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="cms-summary" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1">
                  Verified Historical Summary
                </label>
                <textarea
                  id="cms-summary"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Concise, source-backed historical note..."
                  className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 px-3.5 py-2.5 text-sm text-[#0B0B0B] placeholder-[#888888] rounded-none focus:outline-none focus:border-[#3D6EF2]"
                />
              </div>

              <div>
                <label htmlFor="cms-source" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1">
                  Institutional Source Reference
                </label>
                <input
                  id="cms-source"
                  type="text"
                  value={sourceReference}
                  onChange={(e) => setSourceReference(e.target.value)}
                  placeholder="e.g., The National Archives (UK) WO 201"
                  className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 px-3.5 py-2.5 text-xs text-[#0B0B0B] placeholder-[#888888] rounded-none focus:outline-none focus:border-[#3D6EF2]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label htmlFor="cms-status" className="block text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-1">
                    Initial Workflow Status
                  </label>
                  <select
                    id="cms-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PublicationStatus)}
                    className="w-full bg-[#FFFFFF] border border-[#0B0B0B]/35 px-3 py-2 text-xs text-[#0B0B0B] rounded-none focus:outline-none focus:border-[#3D6EF2]"
                  >
                    {WORKFLOW_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#3F3F3F] py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiAssistedFlag}
                    onChange={(e) => setAiAssistedFlag(e.target.checked)}
                    className="accent-[#3D6EF2]"
                  />
                  <span>AI-Assisted Draft</span>
                </label>
              </div>

              <button
                type="submit"
                data-uiverse-raw="true"
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] px-5 py-3 text-[11px] uppercase tracking-[0.18em] transition-colors rounded-none cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Editorial Queue</span>
              </button>
            </form>
          </div>

          {/* Right 7 cols: Workflow Queue */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-baseline justify-between pb-3 border-b border-[#0B0B0B]">
              <h2 className="font-journal-display text-3xl font-normal text-[#0B0B0B]">
                Editorial Publication Queue
              </h2>
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-medium tabular-nums" data-testid="cms-draft-count">
                {editorialDrafts.length} Records in Queue
              </span>
            </div>

            {editorialDrafts.length === 0 ? (
              <div className="border border-[#0B0B0B] bg-[#F7F7F5] p-10 text-center font-archival-serif text-lg text-[#666666]">
                No local editorial submissions yet. Use the form to create a curated draft.
              </div>
            ) : (
              <div className="space-y-4">
                {editorialDrafts.map((draft) => (
                  <article
                    key={draft.id}
                    className="border border-[#0B0B0B] bg-[#FFFFFF] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                        {draft.entityType} &nbsp;·&nbsp; {draft.period.toUpperCase()} &nbsp;·&nbsp; {draft.dateLabel}
                        {draft.aiAssistedFlag && ' · AI-Assisted Flag'}
                      </div>
                      <span className="text-[11px] text-[#666666]">
                        Updated {draft.updatedAt}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B]">
                        {draft.title}
                      </h3>
                      <p className="mt-2 font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
                        {draft.summary}
                      </p>
                      <p className="mt-2 text-[11px] text-[#666666]">
                        Theatre: {draft.theatre} &nbsp;·&nbsp; Source: {draft.sourceReference}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#0B0B0B]/15 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {WORKFLOW_STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => updateDraftStatus(draft.id, st)}
                            className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] border transition-colors whitespace-nowrap rounded-none cursor-pointer ${
                              draft.status === st
                                ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                                : 'bg-[#FFFFFF] border-[#0B0B0B]/30 text-[#666666] hover:text-[#0B0B0B] hover:border-[#3D6EF2]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => deleteEditorialDraft(draft.id)}
                        aria-label={`Delete ${draft.title}`}
                        className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#666666] hover:text-[#991B1B] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
