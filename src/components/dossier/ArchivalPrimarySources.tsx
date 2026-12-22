import { useState, type ReactNode } from 'react';
import { Volume2, VolumeX, Eye, EyeOff } from 'lucide-react';
import type {
  DossierPrimarySourceBundle,
  PrimarySourceEntry,
  PrimarySourceKind,
} from '../../data/primarySources';
import { getPrimarySourceAnnotation } from '../../utils/archivalAnnotations';

function extractArchiveMonogram(repository: string): string {
  const upper = repository.toUpperCase();
  if (upper.includes('IWM') || upper.includes('IMPERIAL WAR')) return 'IWM';
  if (upper.includes('SHD') || upper.includes('VINCENNES') || upper.includes('GRANDE GUERRE')) return 'SHD';
  if (upper.includes('TNA') || upper.includes('NATIONAL ARCHIVES, KEW') || upper.includes('KEW')) return 'TNA';
  if (upper.includes('NARA') || upper.includes('NATIONAL ARCHIVES')) return 'NARA';
  if (upper.includes('AWM') || upper.includes('AUSTRALIAN')) return 'AWM';
  if (upper.includes('ICRC') || upper.includes('RED CROSS')) return 'ICRC';
  if (upper.includes('BA-MA') || upper.includes('BUNDESARCHIV')) return 'BAMA';
  if (upper.includes('NHHC') || upper.includes('NAVAL')) return 'NHHC';
  if (upper.includes('RAF')) return 'RAF';
  if (upper.includes('UN') || upper.includes('VERSAILLES')) return '1919';
  return 'ARC';
}

function getVerificationTone(label: PrimarySourceEntry['verification']): string {
  if (label === 'Verbatim Extract') {
    return 'text-[#3D6EF2] border-[#3D6EF2] bg-transparent';
  }
  if (label === 'Translated Extract') {
    return 'text-[#0B0B0B] border-[#0B0B0B] bg-[#F4F6FA]';
  }
  return 'text-[#4A4A4A] border-[#BDBDBD] bg-transparent';
}

/**
 * Architectural wireframe geometric monogram stamp (Vita Journal inspired).
 */
export function ArchivalWaxSeal({
  label = 'ARC',
  size = 44,
  className = '',
}: {
  label?: string;
  size?: number;
  className?: string;
}) {
  const shortLabel = label.slice(0, 4).toUpperCase();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="4" y="4" width="56" height="56" stroke="#0B0B0B" strokeWidth="1" />
      <line x1="4" y1="24" x2="60" y2="24" stroke="#0B0B0B" strokeWidth="0.75" />
      <line x1="4" y1="24" x2="32" y2="60" stroke="#0B0B0B" strokeWidth="0.75" />
      <line x1="60" y1="24" x2="32" y2="60" stroke="#0B0B0B" strokeWidth="0.75" />
      <text
        x="32"
        y="18"
        textAnchor="middle"
        fill="#0B0B0B"
        fontSize={shortLabel.length > 3 ? '9.5' : '11'}
        fontWeight="400"
        fontFamily="Italiana, Cormorant Garamond, Georgia, serif"
        letterSpacing="1.8"
      >
        {shortLabel}
      </text>
      <circle cx="32" cy="40" r="2.2" fill="#3D6EF2" />
    </svg>
  );
}

/**
 * Crisp razor-sharp architectural hairline container (0px radius, zero bevels or shadows).
 */
export function BrassEngravedFrame({
  variant = 'parchment',
  className = '',
  children,
}: {
  variant?: 'parchment' | 'leather';
  className?: string;
  children: ReactNode;
}) {
  const isLeather = variant === 'leather';
  return (
    <div
      className={`relative rounded-none ${
        isLeather
          ? 'archival-leather-surface archival-brass-frame'
          : 'folio-surface archival-brass-frame-light'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Minimal architectural provenance footer bar for all primary-source leaves.
 */
function SourceProvenanceFooter({
  entry,
  onSpeak,
  onStop,
  isSpeaking,
}: {
  entry: PrimarySourceEntry;
  onSpeak?: (text: string) => void;
  onStop?: () => void;
  isSpeaking?: boolean;
}) {
  const speakableText = `${entry.heading}. ${entry.authorOrOrigin}, ${entry.dateLabel}. ${entry.excerpt}`;

  return (
    <div className="mt-5 pt-3.5 border-t border-[#D4D4D4] space-y-2 font-journal-sans">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-block text-[9.5px] uppercase tracking-[0.14em] px-2 py-0.5 border font-medium ${getVerificationTone(
            entry.verification
          )}`}
        >
          {entry.verification}
        </span>
        {onSpeak && (
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => {
              if (isSpeaking && onStop) {
                onStop();
              } else {
                onSpeak(speakableText);
              }
            }}
            className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-[#0B0B0B] hover:text-[#3D6EF2] transition-colors cursor-pointer underline underline-offset-4"
            aria-label={isSpeaking ? 'Stop reading excerpt' : `Read ${entry.heading} aloud`}
          >
            {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
          </button>
        )}
      </div>
      <div className="text-[11px] leading-snug text-[#555555]">
        <span className="font-semibold text-[#0B0B0B] tabular-nums">{entry.referenceCode}</span>
        <span aria-hidden="true"> — </span>
        <span>{entry.repository}</span>
      </div>
    </div>
  );
}

function RedactionStrip({
  entry,
  kind,
  forceRevealed,
}: {
  entry: PrimarySourceEntry;
  kind: PrimarySourceKind;
  forceRevealed?: boolean;
}) {
  const [localRevealed, setLocalRevealed] = useState(false);
  const annotation = getPrimarySourceAnnotation(entry, kind);
  const redaction = annotation.redaction;
  if (!redaction) return null;

  const isRevealed = forceRevealed || localRevealed;

  return (
    <div className="mt-4">
      <button
        type="button"
        data-uiverse-raw="true"
        onClick={() => setLocalRevealed((v) => !v)}
        aria-expanded={isRevealed}
        className={
          isRevealed
            ? 'archival-censor-revealed cursor-pointer'
            : 'archival-censor-bar cursor-pointer'
        }
      >
        {!isRevealed ? (
          <>
            <span className="font-journal-sans text-[10.5px] font-medium tracking-[0.12em] uppercase">
              {redaction.placeholderLabel}
            </span>
            <span className="inline-flex items-center gap-1 font-journal-sans text-[9.5px] uppercase tracking-[0.14em] bg-[#3D6EF2] text-[#FFFFFF] px-2 py-0.5 font-semibold shrink-0">
              <Eye className="w-2.5 h-2.5" aria-hidden="true" />
              <span>{redaction.stampText}</span>
            </span>
          </>
        ) : (
          <div className="space-y-1.5 font-journal-sans">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                Declassified Note — {redaction.stampText}
              </span>
              <span className="inline-flex items-center gap-1 text-[9.5px] uppercase tracking-[0.12em] text-[#4A4A4A]">
                <EyeOff className="w-2.5 h-2.5" aria-hidden="true" />
                <span>Re-Mask</span>
              </span>
            </div>
            <p className="font-archival-serif text-[15.5px] leading-snug text-[#0B0B0B]">
              {redaction.declassifiedNote}
            </p>
            <p className="text-[10.5px] text-[#555555]">
              {redaction.classificationContext}
            </p>
          </div>
        )}
      </button>
    </div>
  );
}

function LeafMarginAnnotation({
  entry,
  kind,
}: {
  entry: PrimarySourceEntry;
  kind: PrimarySourceKind;
}) {
  const annotation = getPrimarySourceAnnotation(entry, kind);
  return (
    <p className="mt-4 archival-margin-note font-journal-sans text-[12px] leading-relaxed text-[#3A3A3A]">
      <span className="text-[9.5px] uppercase tracking-[0.16em] mr-1.5 text-[#3D6EF2] font-semibold">
        Note
      </span>
      {annotation.marginNote}
    </p>
  );
}

/**
 * Pure gallery-white architectural testimony leaf.
 */
function EyewitnessLeaf({
  entry,
  compact = false,
  borderless = false,
  onSpeak,
  onStop,
  isSpeaking,
}: {
  entry: PrimarySourceEntry;
  compact?: boolean;
  borderless?: boolean;
  onSpeak?: (text: string) => void;
  onStop?: () => void;
  isSpeaking?: boolean;
}) {
  return (
    <article
      className={`${
        borderless ? 'bg-[#FFFFFF] text-[#0B0B0B]' : 'archival-testimony-sheet'
      } relative flex flex-col justify-between h-full ${
        compact ? 'p-4' : 'p-6 sm:p-7'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#0B0B0B] font-journal-sans text-[10.5px] uppercase tracking-[0.12em]">
          <span className="font-semibold text-[#0B0B0B]">Testimony</span>
          <span className="text-[#3D6EF2] font-medium tabular-nums">
            {entry.dateLabel}
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4
              className={`font-journal-display text-[#000000] leading-[1.15] ${
                compact ? 'text-[20px]' : 'text-[26px]'
              }`}
            >
              {entry.heading}
            </h4>
            <p className="font-journal-sans text-[11px] text-[#555555] mt-1.5 uppercase tracking-[0.06em]">
              {entry.location}
            </p>
          </div>
          <ArchivalWaxSeal
            label={extractArchiveMonogram(entry.repository)}
            size={compact ? 36 : 42}
          />
        </div>

        <blockquote
          className={`mt-5 font-archival-serif italic text-[#0B0B0B] leading-[1.52] ${
            compact ? 'text-[18px]' : 'text-[21px]'
          }`}
        >
          &ldquo;{entry.excerpt}&rdquo;
        </blockquote>

        <div className="mt-4 font-journal-sans text-[13px] leading-snug text-[#0B0B0B]">
          <strong className="font-semibold">{entry.authorOrOrigin}</strong>
          <span className="text-[#555555]"> — {entry.roleOrRecipient}</span>
        </div>

        <LeafMarginAnnotation entry={entry} kind="eyewitness" />
      </div>

      <SourceProvenanceFooter
        entry={entry}
        onSpeak={onSpeak}
        onStop={onStop}
        isSpeaking={isSpeaking}
      />
    </article>
  );
}

/**
 * Cool architectural blueprint-tinted field telegram leaf.
 */
function TelegramLeaf({
  entry,
  compact = false,
  borderless = false,
  forceRevealed = false,
  onSpeak,
  onStop,
  isSpeaking,
}: {
  entry: PrimarySourceEntry;
  compact?: boolean;
  borderless?: boolean;
  forceRevealed?: boolean;
  onSpeak?: (text: string) => void;
  onStop?: () => void;
  isSpeaking?: boolean;
}) {
  return (
    <article
      className={`${
        borderless ? 'bg-[#F6F8FC] text-[#0B0B0B]' : 'archival-telegram-slip'
      } relative flex flex-col justify-between h-full ${
        compact ? 'p-4' : 'p-6 sm:p-7'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#0B0B0B] font-journal-sans text-[10.5px] uppercase tracking-[0.12em]">
          <span className="font-semibold text-[#0B0B0B]">Telegram</span>
          <span className="text-[#3D6EF2] font-medium tabular-nums">
            {entry.dateLabel}
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-3">
          <h4
            className={`font-journal-display text-[#000000] leading-[1.15] ${
              compact ? 'text-[20px]' : 'text-[26px]'
            }`}
          >
            {entry.heading}
          </h4>
          {entry.stampLabel && (
            <span className="archival-rubber-stamp shrink-0 font-journal-sans text-[9px] font-semibold uppercase px-2 py-0.5 leading-tight select-none">
              {entry.stampLabel}
            </span>
          )}
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-y-1.5 py-3 border-y border-[#D4D4D4] font-journal-sans text-[12px] text-[#0B0B0B]">
          <div className="flex gap-3">
            <dt className="text-[#555555] uppercase tracking-[0.1em] text-[10px] w-14 shrink-0 pt-0.5">
              From
            </dt>
            <dd className="break-words font-medium">{entry.authorOrOrigin}</dd>
          </div>
          <div className="flex gap-3">
            <dt className="text-[#555555] uppercase tracking-[0.1em] text-[10px] w-14 shrink-0 pt-0.5">
              To
            </dt>
            <dd className="break-words">{entry.roleOrRecipient}</dd>
          </div>
          <div className="flex gap-3">
            <dt className="text-[#555555] uppercase tracking-[0.1em] text-[10px] w-14 shrink-0 pt-0.5">
              Sector
            </dt>
            <dd className="tabular-nums text-[#3D6EF2]">{entry.location}</dd>
          </div>
        </dl>

        <p
          className={`mt-4 font-mono text-[#0B0B0B] leading-[1.7] whitespace-pre-line ${
            compact ? 'text-[11.5px]' : 'text-[12.5px]'
          }`}
        >
          {entry.excerpt}
        </p>

        <RedactionStrip entry={entry} kind="telegram" forceRevealed={forceRevealed} />
        <LeafMarginAnnotation entry={entry} kind="telegram" />
      </div>

      <SourceProvenanceFooter
        entry={entry}
        onSpeak={onSpeak}
        onStop={onStop}
        isSpeaking={isSpeaking}
      />
    </article>
  );
}

/**
 * Pure alabaster official dispatch leaf with stark hairline structure.
 */
function DispatchLeaf({
  entry,
  compact = false,
  borderless = false,
  forceRevealed = false,
  onSpeak,
  onStop,
  isSpeaking,
}: {
  entry: PrimarySourceEntry;
  compact?: boolean;
  borderless?: boolean;
  forceRevealed?: boolean;
  onSpeak?: (text: string) => void;
  onStop?: () => void;
  isSpeaking?: boolean;
}) {
  return (
    <article
      className={`${
        borderless ? 'bg-[#FAF9F7] text-[#0B0B0B]' : 'archival-dispatch-folio'
      } relative flex flex-col justify-between h-full ${
        compact ? 'p-4' : 'p-6 sm:p-7'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#0B0B0B] font-journal-sans text-[10.5px] uppercase tracking-[0.12em]">
          <span className="font-semibold text-[#0B0B0B]">
            {entry.stampLabel && entry.stampLabel.toUpperCase() !== 'OFFICIAL DISPATCH'
              ? `Dispatch · ${entry.stampLabel}`
              : 'Official Dispatch'}
          </span>
          <span className="text-[#3D6EF2] font-medium tabular-nums">
            {entry.dateLabel}
          </span>
        </div>

        <h4
          className={`mt-4 font-journal-display text-[#000000] leading-[1.15] ${
            compact ? 'text-[20px]' : 'text-[26px]'
          }`}
        >
          {entry.heading}
        </h4>
        <p className="font-journal-sans text-[11px] uppercase tracking-[0.06em] text-[#555555] mt-1.5">
          {entry.location}
        </p>

        <p
          className={`mt-5 font-journal-sans text-[#0B0B0B] leading-[1.6] ${
            compact ? 'text-[13px]' : 'text-[14.5px]'
          }`}
        >
          {entry.excerpt}
        </p>

        <div className="mt-4 pt-3 border-t border-[#D4D4D4] font-journal-sans text-[12.5px] text-[#0B0B0B]">
          <strong className="font-semibold">{entry.authorOrOrigin}</strong>
          <span className="text-[#555555]"> — {entry.roleOrRecipient}</span>
        </div>

        <RedactionStrip entry={entry} kind="dispatch" forceRevealed={forceRevealed} />
        <LeafMarginAnnotation entry={entry} kind="dispatch" />
      </div>

      <SourceProvenanceFooter
        entry={entry}
        onSpeak={onSpeak}
        onStop={onStop}
        isSpeaking={isSpeaking}
      />
    </article>
  );
}

const TAB_ITEMS: Array<{ key: PrimarySourceKind; label: string }> = [
  { key: 'eyewitness', label: 'Testimony' },
  { key: 'telegram', label: 'Telegram' },
  { key: 'dispatch', label: 'Dispatch' },
];

/**
 * Vita Architecture Journal style Primary Source Evidence Folio.
 */
export function PrimarySourceArtifactDeck({
  bundle,
  mode = 'full',
  layout = 'spread',
  theme = 'light',
  heading = 'Primary Source Evidence Folio',
  isSpeaking = false,
  onSpeak,
  onStop,
  className = '',
}: {
  bundle: DossierPrimarySourceBundle;
  mode?: 'full' | 'compact';
  layout?: 'spread' | 'threeColumn';
  theme?: 'light' | 'dark';
  heading?: string;
  isSpeaking?: boolean;
  onSpeak?: (text: string) => void;
  onStop?: () => void;
  className?: string;
}) {
  const [activeTab, setActiveTab] = useState<PrimarySourceKind>('eyewitness');
  const [declassifyAll, setDeclassifyAll] = useState(false);
  const isDark = theme === 'dark';

  if (mode === 'compact') {
    const entry = bundle[activeTab];
    return (
      <section className={`space-y-4 ${className}`} aria-label={heading}>
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b ${
            isDark ? 'border-[#3A3F4A]' : 'border-[#0B0B0B]'
          }`}
        >
          <p
            className={`font-journal-display text-[19px] leading-none ${
              isDark ? 'text-[#FFFFFF]' : 'text-[#000000]'
            }`}
          >
            {heading}
          </p>
          <span
            className={`font-journal-sans text-[10px] uppercase tracking-[0.14em] tabular-nums ${
              isDark ? 'text-[#5E8CFF]' : 'text-[#3D6EF2]'
            }`}
          >
            03 Records
          </span>
        </div>

        {/* Inline Vita Journal comma/underline filter strip */}
        <div
          role="tablist"
          aria-label="Select primary source document"
          className="flex items-center gap-4 font-journal-sans text-[13px]"
        >
          {TAB_ITEMS.map((tab, idx) => {
            const active = activeTab === tab.key;
            return (
              <span key={tab.key} className="inline-flex items-center">
                <button
                  type="button"
                  role="tab"
                  data-uiverse-raw="true"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`pb-0.5 transition-colors cursor-pointer ${
                    active
                      ? isDark
                        ? 'text-[#FFFFFF] font-semibold underline underline-offset-4 decoration-1 decoration-[#5E8CFF]'
                        : 'text-[#000000] font-semibold underline underline-offset-4 decoration-1 decoration-[#000000]'
                      : isDark
                        ? 'text-[#9CA3AF] hover:text-[#FFFFFF]'
                        : 'text-[#555555] hover:text-[#000000]'
                  }`}
                >
                  {tab.label}
                </button>
                {idx < TAB_ITEMS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`ml-0.5 ${isDark ? 'text-[#6B7280]' : 'text-[#8A8A8A]'}`}
                  >
                    ,
                  </span>
                )}
              </span>
            );
          })}
        </div>

        {activeTab === 'eyewitness' && (
          <EyewitnessLeaf
            entry={entry}
            compact
            isSpeaking={isSpeaking}
            onSpeak={onSpeak}
            onStop={onStop}
          />
        )}
        {activeTab === 'telegram' && (
          <TelegramLeaf
            entry={entry}
            compact
            isSpeaking={isSpeaking}
            onSpeak={onSpeak}
            onStop={onStop}
          />
        )}
        {activeTab === 'dispatch' && (
          <DispatchLeaf
            entry={entry}
            compact
            isSpeaking={isSpeaking}
            onSpeak={onSpeak}
            onStop={onStop}
          />
        )}
      </section>
    );
  }

  return (
    <section className={`space-y-6 ${className}`} aria-label={heading}>
      <div
        className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b ${
          isDark ? 'border-[#3A3F4A]' : 'border-[#0B0B0B]'
        }`}
      >
        <div>
          <p
            className={`font-journal-sans text-[11px] uppercase tracking-[0.16em] font-medium ${
              isDark ? 'text-[#5E8CFF]' : 'text-[#3D6EF2]'
            }`}
          >
            Primary Evidence — Three-Record Dossier
          </p>
          <h3
            className={`mt-1.5 font-journal-display text-3xl sm:text-[2.4rem] leading-[1.08] ${
              isDark ? 'text-[#FFFFFF]' : 'text-[#000000]'
            }`}
          >
            {heading}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <p
            className={`font-journal-sans text-[12px] ${
              isDark ? 'text-[#A8B0BE]' : 'text-[#555555]'
            }`}
          >
            Select any classification bar to inspect censored details
          </p>
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => setDeclassifyAll((v) => !v)}
            className={`inline-flex items-center gap-1.5 font-journal-sans text-[11px] uppercase tracking-[0.12em] px-3 py-1.5 border cursor-pointer transition-colors ${
              declassifyAll
                ? 'border-[#3D6EF2] bg-[#3D6EF2] text-[#FFFFFF]'
                : isDark
                  ? 'border-[#5E8CFF]/60 text-[#FFFFFF] hover:border-[#5E8CFF] hover:text-[#5E8CFF]'
                  : 'border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
            }`}
          >
            {declassifyAll ? (
              <EyeOff className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Eye className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{declassifyAll ? 'Mask Redactions' : 'Declassify All'}</span>
          </button>
        </div>
      </div>

      {/* Crisp hairline-divided Swiss architectural grid (no gaps, 1px rules) */}
      {layout === 'threeColumn' ? (
        <div className="border border-[#0B0B0B] grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#0B0B0B] items-stretch">
          <EyewitnessLeaf
            entry={bundle.eyewitness}
            borderless
            isSpeaking={isSpeaking}
            onSpeak={onSpeak}
            onStop={onStop}
          />
          <TelegramLeaf
            entry={bundle.telegram}
            borderless
            forceRevealed={declassifyAll}
            isSpeaking={isSpeaking}
            onSpeak={onSpeak}
            onStop={onStop}
          />
          <DispatchLeaf
            entry={bundle.dispatch}
            borderless
            forceRevealed={declassifyAll}
            isSpeaking={isSpeaking}
            onSpeak={onSpeak}
            onStop={onStop}
          />
        </div>
      ) : (
        <div className="border border-[#0B0B0B] grid grid-cols-1 md:grid-cols-2 items-stretch">
          <div className="border-b md:border-r border-[#0B0B0B]">
            <EyewitnessLeaf
              entry={bundle.eyewitness}
              borderless
              isSpeaking={isSpeaking}
              onSpeak={onSpeak}
              onStop={onStop}
            />
          </div>
          <div className="border-b border-[#0B0B0B]">
            <DispatchLeaf
              entry={bundle.dispatch}
              borderless
              forceRevealed={declassifyAll}
              isSpeaking={isSpeaking}
              onSpeak={onSpeak}
              onStop={onStop}
            />
          </div>
          <div className="md:col-span-2">
            <TelegramLeaf
              entry={bundle.telegram}
              borderless
              forceRevealed={declassifyAll}
              isSpeaking={isSpeaking}
              onSpeak={onSpeak}
              onStop={onStop}
            />
          </div>
        </div>
      )}
    </section>
  );
}
