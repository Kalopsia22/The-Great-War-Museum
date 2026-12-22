import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Eye, EyeOff, Network, Volume2, VolumeX } from 'lucide-react';
import { ArchivalImage } from '../ArchivalImage';
import {
  DossierOrnamentalRule,
  DossierPullQuote,
} from '../dossier/DossierArtElements';
import { SOURCE_MAP } from '../../data/sources';
import type { ArchivalDocument } from '../../data/types';
import {
  ANNOTATION_CATEGORY_LABELS,
  filterAnnotationsByCategory,
  getDocumentAnnotations,
  type AnnotationCategory,
} from '../../utils/documentAnnotations';

interface AnnotatedSourceReaderProps {
  doc: ArchivalDocument;
  isSpeaking: boolean;
  onToggleSpeak: () => void;
  onOpenConnectionMap: (docId: string) => void;
}

export function AnnotatedSourceReader({
  doc,
  isSpeaking,
  onToggleSpeak,
  onOpenConnectionMap,
}: AnnotatedSourceReaderProps) {
  const annotations = useMemo(() => getDocumentAnnotations(doc), [doc]);
  const [annotationsVisible, setAnnotationsVisible] = useState(true);
  const [activeCategory, setActiveCategory] = useState<AnnotationCategory | 'all'>('all');
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(
    annotations[0]?.id ?? null
  );

  useEffect(() => {
    setSelectedAnnotationId(annotations[0]?.id ?? null);
    setActiveCategory('all');
  }, [doc.id, annotations]);

  const visibleAnnotations = useMemo(
    () => filterAnnotationsByCategory(annotations, activeCategory),
    [annotations, activeCategory]
  );

  const activeAnnotation =
    visibleAnnotations.find((a) => a.id === selectedAnnotationId) ?? visibleAnnotations[0] ?? null;

  const availableCategories = useMemo(() => {
    const set = new Set<AnnotationCategory>(annotations.map((a) => a.category));
    return Array.from(set);
  }, [annotations]);

  return (
    <article
      data-testid="annotated-source-reader"
      className="folio-surface border border-[#0B0B0B] text-[#0B0B0B]"
    >
      {/* Top Reader Toolbar */}
      <div className="px-6 sm:px-10 py-4 border-b border-[#0B0B0B] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[#1D4ED8] font-semibold uppercase tracking-[0.16em] tabular-nums">
            {doc.mediaType} · {doc.dateLabel}
          </span>
          <span className="archival-rubber-stamp text-[9px] tabular-nums">
            CALL NO: {doc.archivalReference}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-uiverse-raw="true"
            data-testid="toggle-source-annotations"
            onClick={() => setAnnotationsVisible((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-[10.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors rounded-none ${
              annotationsVisible
                ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:border-[#3D6EF2]'
            }`}
          >
            {annotationsVisible ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{annotationsVisible ? 'Annotations On' : 'Clean Reading'}</span>
          </button>

          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => onOpenConnectionMap(doc.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#1D4ED8] text-[10.5px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors rounded-none"
          >
            <Network className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Connection Map</span>
          </button>

          <button
            type="button"
            data-uiverse-raw="true"
            onClick={onToggleSpeak}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#0B0B0B] cursor-pointer transition-colors rounded-none"
          >
            {isSpeaking ? (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isSpeaking ? 'Stop Audio' : 'Read Excerpt'}</span>
          </button>
        </div>
      </div>

      {/* Main Document Body */}
      <div className="p-6 sm:p-10 space-y-8">
        <div>
          <h2 className="font-journal-display text-3xl sm:text-[2.75rem] text-[#000000] leading-[1.04]">
            {doc.title}
          </h2>
          <p className="mt-3 text-[12.5px] text-[#555555] leading-relaxed">
            <strong className="text-[#000000] font-semibold">Originator:</strong> {doc.creator} — Held at{' '}
            {doc.repository}
          </p>
        </div>

        {doc.imageKey && (
          <div className="border border-[#0B0B0B] p-1 bg-[#FFFFFF]">
            <ArchivalImage
              assetKey={doc.imageKey}
              aspectClass="aspect-[16/9]"
              frameClassName="w-full"
              captionOverride={`${doc.title} — ${doc.visualClassification}`}
            />
          </div>
        )}

        <DossierPullQuote
          eyebrow="Documented Archival Summary & Provisions"
          quote={doc.archivalSummaryExcerpt}
          attribution={`${doc.repository} · ${doc.archivalReference}`}
        />

        {/* Interactive Annotated Excerpts + Marginalia */}
        {annotationsVisible && (
          <section
            aria-label="Annotated clauses and historical marginalia"
            className="border border-[#0B0B0B] bg-[#FAFBFD]"
          >
            <div className="px-5 py-3.5 border-b border-[#0B0B0B] flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF]">
              <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-[#1D4ED8] font-semibold">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Interactive Clause &amp; Passage Annotations ({annotations.length})</span>
              </div>

              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setActiveCategory('all')}
                  className={`px-2 py-1 text-[9.5px] uppercase tracking-[0.12em] font-semibold border cursor-pointer rounded-none ${
                    activeCategory === 'all'
                      ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                      : 'bg-[#FFFFFF] text-[#4A4A4A] border-[#0B0B0B]/20 hover:border-[#3D6EF2]'
                  }`}
                >
                  All
                </button>
                {availableCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-2 py-1 text-[9.5px] uppercase tracking-[0.12em] font-semibold border cursor-pointer rounded-none ${
                      activeCategory === cat
                        ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2]'
                        : 'bg-[#FFFFFF] text-[#4A4A4A] border-[#0B0B0B]/20 hover:border-[#3D6EF2]'
                    }`}
                  >
                    {ANNOTATION_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#0B0B0B]/20">
              {/* Clickable Highlighted Clauses */}
              <div className="md:col-span-6 p-5 space-y-3">
                {visibleAnnotations.map((note) => {
                  const isActive = activeAnnotation?.id === note.id;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      data-uiverse-raw="true"
                      data-testid={`annotation-pin-${note.marker}`}
                      onClick={() => setSelectedAnnotationId(note.id)}
                      className={`w-full text-left p-3.5 border transition-colors cursor-pointer rounded-none ${
                        isActive
                          ? 'bg-[#FFFFFF] border-[#3D6EF2] shadow-[inset_3px_0_0_#3D6EF2]'
                          : 'bg-[#FFFFFF]/70 border-[#0B0B0B]/15 hover:border-[#0B0B0B]/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 text-[9.5px] uppercase tracking-[0.12em]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0">
                          <span className="inline-flex items-center justify-center w-4 h-4 bg-[#0B0B0B] text-[#FFFFFF] text-[9px] tabular-nums shrink-0">
                            {note.marker}
                          </span>
                          <span>{ANNOTATION_CATEGORY_LABELS[note.category]}</span>
                        </span>
                        <span className="text-[#666666] text-right leading-tight">{note.clauseRef}</span>
                      </div>
                      <p className="mt-2 font-archival-serif italic text-[16.5px] leading-snug text-[#0B0B0B]">
                        “{note.excerpt}”
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Historian Marginalia Card */}
              <div className="md:col-span-6 p-5 sm:p-6 bg-[#FFFFFF]">
                {activeAnnotation ? (
                  <div className="space-y-3" data-testid="active-annotation-note">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#0B0B0B]/15">
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[#1D4ED8] font-semibold">
                        Note [{activeAnnotation.marker}] · {activeAnnotation.clauseRef}
                      </span>
                      <span className="text-[9.5px] uppercase tracking-[0.12em] px-2 py-0.5 border border-[#0B0B0B]/20 text-[#3F3F3F]">
                        {ANNOTATION_CATEGORY_LABELS[activeAnnotation.category]}
                      </span>
                    </div>

                    <h3 className="font-journal-display text-2xl text-[#0B0B0B] leading-tight">
                      {activeAnnotation.heading}
                    </h3>

                    <p className="font-archival-serif text-[17.5px] text-[#1A1A1A] leading-relaxed">
                      {activeAnnotation.commentary}
                    </p>

                    <div className="archival-margin-note mt-3">
                      <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                        Historical Significance
                      </p>
                      <p className="mt-1 text-[12.5px] text-[#333333] leading-relaxed">
                        {activeAnnotation.significance}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[13px] text-[#666666]">
                    Select a numbered passage highlight on the left to inspect its archival commentary.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        <div className="max-w-prose">
          <h3 className="font-journal-display text-2xl sm:text-3xl text-[#000000]">
            Archival Description
          </h3>
          <p className="mt-3 font-archival-serif text-[18.5px] text-[#1A1A1A] leading-[1.8] editorial-dropcap">
            {doc.description}
          </p>
        </div>

        <DossierOrnamentalRule folioLabel="Historical Context" />

        <div className="max-w-prose">
          <h3 className="font-journal-display text-2xl sm:text-3xl text-[#000000]">
            Diplomatic &amp; Historical Setting
          </h3>
          <p className="mt-3 font-archival-serif text-[18.5px] text-[#1A1A1A] leading-[1.8]">
            {doc.historicalContext}
          </p>
        </div>

        <dl className="pt-6 border-t border-[#0B0B0B] grid sm:grid-cols-2 gap-5 text-[12.5px]">
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
              Visual / Record Classification
            </dt>
            <dd className="mt-1 text-[#000000] font-medium">{doc.visualClassification}</dd>
          </div>
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
              Rights &amp; Citation Terms
            </dt>
            <dd className="mt-1 text-[#000000] font-medium">{doc.rights}</dd>
          </div>
        </dl>

        <div className="pt-4 border-t border-[#D4D4D4] text-[12px] text-[#333333]">
          <span className="text-[10.5px] uppercase tracking-[0.14em] text-[#000000] font-semibold mr-2">
            Institutional Verification:
          </span>
          {doc.sourceIds
            .map((sid) => {
              const s = SOURCE_MAP[sid];
              return s ? `${s.institution} (${s.referenceCode})` : null;
            })
            .filter(Boolean)
            .join(' · ')}
        </div>
      </div>
    </article>
  );
}
