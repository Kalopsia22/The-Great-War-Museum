import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileText,
  Printer,
  Share2,
} from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import { useMuseumExperience } from '../context/MuseumExperienceContext';
import { ARTEFACTS } from '../data/museumAndArchive';
import { BATTLE_MAP } from '../data/battles';
import { ArchivalImage } from '../components/ArchivalImage';
import {
  buildCuratedFolioPayload,
  buildShareableFolioUrl,
  decodeFolioToken,
  formatFolioCitations,
  formatFolioMarkdown,
} from '../utils/folioExport';

export function FolioPage() {
  const { navigate, params } = useArchiveRouter();
  const {
    savedArtefactIds,
    savedNotes,
    visitorUser,
    toggleSaveArtefact,
    markArtefactDossierViewed,
    setCollectionDrawerOpen,
  } = useMuseumExperience();

  const sharedToken = params.get('items');
  const sharedTitleParam = params.get('title');
  const sharedIds = useMemo(() => decodeFolioToken(sharedToken), [sharedToken]);
  const isSharedView = sharedIds.length > 0;

  const activeIds = isSharedView ? sharedIds : savedArtefactIds;
  const activeArtefacts = useMemo(
    () =>
      activeIds
        .map((id) => ARTEFACTS.find((a) => a.id === id))
        .filter((a): a is (typeof ARTEFACTS)[number] => Boolean(a)),
    [activeIds]
  );

  const [folioTitle, setFolioTitle] = useState(
    sharedTitleParam?.trim() || 'Personal Curated Study Folio'
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCitations, setCopiedCitations] = useState(false);
  const [importedAll, setImportedAll] = useState(false);

  const payload = useMemo(
    () =>
      buildCuratedFolioPayload({
        artefacts: activeArtefacts,
        notes: isSharedView ? {} : savedNotes,
        battlesById: BATTLE_MAP,
        curator: isSharedView ? 'Shared Archive Curator' : visitorUser?.displayName || 'Archive Visitor',
        title: folioTitle,
      }),
    [activeArtefacts, isSharedView, savedNotes, visitorUser?.displayName, folioTitle]
  );

  const shareUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return buildShareableFolioUrl(origin, activeIds, folioTitle);
  }, [activeIds, folioTitle]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleCopyCitations = async () => {
    try {
      await navigator.clipboard.writeText(formatFolioCitations(payload));
      setCopiedCitations(true);
      setTimeout(() => setCopiedCitations(false), 2400);
    } catch {
      setCopiedCitations(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const md = formatFolioMarkdown(payload);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'great-war-museum-study-folio.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportShared = () => {
    activeArtefacts.forEach((art) => {
      markArtefactDossierViewed(art.id);
      if (!savedArtefactIds.includes(art.id)) {
        toggleSaveArtefact(art.id);
      }
    });
    setImportedAll(true);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans folio-print-root">
      {/* Screen-only toolbar */}
      <div className="print:hidden border-b border-[#0B0B0B] bg-[#FFFFFF] sticky top-0 z-20">
        <div className="max-w-[1040px] mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => navigate('/museum')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[11px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Museum</span>
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setCollectionDrawerOpen(true)}
              className="text-[11px] uppercase tracking-[0.12em] text-[#3D6EF2] hover:text-[#000000] underline underline-offset-4 cursor-pointer"
            >
              Manage Saved Items
            </button>
          </div>

          {activeArtefacts.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedLink ? 'Link Copied' : 'Copy Share Link'}</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={handleCopyCitations}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
              >
                {copiedCitations ? (
                  <Check className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedCitations ? 'Citations Copied' : 'Copy Citations'}</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>.MD</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-none border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Printable Gallery Sheet */}
      <article className="max-w-[1040px] mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10">
        {isSharedView && (
          <div className="print:hidden border border-[#3D6EF2] bg-[#F6F8FC] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                Shared Curated Folio
              </p>
              <p className="text-[13px] text-[#0B0B0B]">
                Viewing {activeArtefacts.length} shared archive record{activeArtefacts.length === 1 ? '' : 's'}. Save them to your personal collection to add study notes.
              </p>
            </div>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={handleImportShared}
              disabled={importedAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#3D6EF2] text-[#FFFFFF] hover:bg-[#2A55CC] disabled:opacity-60 text-[10.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
            >
              {importedAll ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
              <span>{importedAll ? 'Saved to My Collection' : 'Save All to My Collection'}</span>
            </button>
          </div>
        )}

        {/* Folio Masthead */}
        <header className="pb-8 border-b border-[#0B0B0B] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.16em]">
            <span className="text-[#3D6EF2] font-semibold">
              The Great War Museum · 1914–1945 · Curated Folio
            </span>
            <span className="text-[#555555] tabular-nums">
              {payload.exportedAtIso.slice(0, 10)} · {activeArtefacts.length} Record{activeArtefacts.length === 1 ? '' : 's'}
            </span>
          </div>

          <div>
            <label htmlFor="folio-title-input" className="sr-only">
              Folio title
            </label>
            <input
              id="folio-title-input"
              type="text"
              value={folioTitle}
              maxLength={80}
              onChange={(e) => setFolioTitle(e.target.value)}
              className="w-full font-journal-display text-4xl sm:text-5xl text-[#000000] leading-[1.08] tracking-[-0.005em] bg-transparent border-b border-transparent focus:border-[#3D6EF2] focus:outline-none py-1 print:border-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-[#4A4A4A]">
            <span>
              <strong className="text-[#0B0B0B] uppercase tracking-[0.1em] text-[10px] mr-1.5">
                Curator
              </strong>
              {payload.curator}
            </span>
            <span>
              <strong className="text-[#0B0B0B] uppercase tracking-[0.1em] text-[10px] mr-1.5">
                Archive
              </strong>
              Digital Exhibition Study Sheet
            </span>
          </div>
        </header>

        {/* Empty State */}
        {activeArtefacts.length === 0 ? (
          <div className="border border-[#0B0B0B] bg-[#F7F7F5] p-10 text-center space-y-4">
            <FileText className="w-7 h-7 text-[#3D6EF2] mx-auto" aria-hidden="true" />
            <h2 className="font-journal-display text-3xl text-[#000000]">
              Your Curated Folio Is Empty
            </h2>
            <p className="font-archival-serif text-[18px] text-[#333333] max-w-lg mx-auto leading-relaxed">
              Collect objects from any museum gallery or archive dossier to build a printable, shareable study sheet with provenance notes and citations.
            </p>
            <div className="pt-2">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/museum')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[11px] uppercase tracking-[0.14em] font-medium cursor-pointer transition-colors"
              >
                <span>Explore the Museum</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#0B0B0B]">
            {payload.objects.map((obj, idx) => {
              const sourceArtefact = activeArtefacts[idx];
              return (
                <section
                  key={obj.id}
                  className="py-9 first:pt-0 break-inside-avoid grid grid-cols-1 md:grid-cols-12 gap-7 items-start"
                >
                  <div className="md:col-span-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em]">
                      <span className="text-[#3D6EF2] font-semibold tabular-nums">
                        Plate {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[#555555] tabular-nums">{obj.yearLabel}</span>
                    </div>
                    {sourceArtefact?.imageKey && (
                      <div className="p-1 bg-[#FFFFFF] border border-[#0B0B0B]">
                        <ArchivalImage
                          assetKey={sourceArtefact.imageKey}
                          aspectClass="aspect-[4/3]"
                          showCaption={false}
                        />
                      </div>
                    )}
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#555555]">
                      Ref. {obj.archivalReference}
                    </p>
                  </div>

                  <div className="md:col-span-8 space-y-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-medium">
                        {obj.origin}
                      </p>
                      <h2 className="font-journal-display text-3xl text-[#000000] mt-1 leading-[1.1]">
                        {obj.name}
                      </h2>
                    </div>

                    <p className="font-archival-serif text-[18px] text-[#111111] leading-[1.68]">
                      {obj.description}
                    </p>

                    <blockquote className="py-3 border-y border-[#D4D4D4]">
                      <span className="block text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-1">
                        Historical Significance
                      </span>
                      <p className="font-archival-serif italic text-[16.5px] text-[#0B0B0B] leading-[1.58]">
                        {obj.significance}
                      </p>
                    </blockquote>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-[12px]">
                      <div>
                        <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                          Materials
                        </dt>
                        <dd className="text-[#111111] mt-0.5">{obj.materials}</dd>
                      </div>
                      <div>
                        <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                          Dimensions
                        </dt>
                        <dd className="text-[#111111] tabular-nums mt-0.5">{obj.dimensions}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                          Provenance
                        </dt>
                        <dd className="text-[#4A4A4A] mt-0.5">{obj.provenance}</dd>
                      </div>
                      {obj.relatedBattles.length > 0 && (
                        <div className="sm:col-span-2">
                          <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                            Linked Campaigns
                          </dt>
                          <dd className="text-[#0B0B0B] mt-0.5">{obj.relatedBattles.join(' · ')}</dd>
                        </div>
                      )}
                    </dl>

                    {obj.note && (
                      <div className="border-l-2 border-[#3D6EF2] bg-[#F6F8FC] px-4 py-3 text-[12.5px] text-[#0B0B0B]">
                        <span className="block text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold mb-1">
                          Curator Study Note
                        </span>
                        <p className="leading-relaxed">{obj.note}</p>
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Formal Printable Citations & Bibliography */}
        {activeArtefacts.length > 0 && (
          <section
            aria-label="Archival citations and bibliography"
            data-testid="folio-citations-section"
            className="pt-8 border-t border-[#0B0B0B] break-inside-avoid space-y-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                  Reference Index
                </p>
                <h2 className="font-journal-display text-3xl text-[#000000] mt-1">
                  Archival Citations &amp; Bibliography
                </h2>
              </div>
              <span className="text-[10.5px] uppercase tracking-[0.12em] text-[#555555] tabular-nums">
                {payload.objects.length} Source{payload.objects.length === 1 ? '' : 's'}
              </span>
            </div>
            <ol className="divide-y divide-[#D4D4D4] border-y border-[#0B0B0B] text-[12px] text-[#111111]">
              {payload.objects.map((obj, idx) => (
                <li key={`cite-${obj.id}`} className="py-3 flex gap-3 items-baseline leading-relaxed">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#3D6EF2] tabular-nums shrink-0 w-7">
                    [{String(idx + 1).padStart(2, '0')}]
                  </span>
                  <span>
                    <strong className="text-[#0B0B0B]">{obj.name}</strong> ({obj.yearLabel}).{' '}
                    <span className="text-[#4A4A4A]">{obj.origin}.</span> Ref.{' '}
                    <span className="tabular-nums font-medium">{obj.archivalReference}</span>.{' '}
                    <span className="italic">The Great War Museum Digital Archive (1914–1945)</span>, accessed{' '}
                    <span className="tabular-nums">{payload.exportedAtIso.slice(0, 10)}</span>.
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Print footer */}
        {activeArtefacts.length > 0 && (
          <footer className="pt-6 border-t border-[#0B0B0B] flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#555555]">
            <span>The Great War Museum (1914–1945) — Digital Archive Study Folio</span>
            <span className="tabular-nums">
              {activeArtefacts.length} accessioned item{activeArtefacts.length === 1 ? '' : 's'}
            </span>
          </footer>
        )}
      </article>
    </div>
  );
}
