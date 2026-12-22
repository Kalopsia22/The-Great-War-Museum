import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Bookmark,
  Box,
  Check,
  CheckCircle2,
  Cloud,
  Compass,
  Download,
  Lock,
  LogIn,
  LogOut,
  Printer,
  Share2,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { ARTEFACTS } from '../../data/museumAndArchive';
import { BATTLE_MAP } from '../../data/battles';
import { ARTEFACT_FORENSICS } from '../../data/featuredExhibition';
import { useArchiveRouter } from '../../context/RouterContext';
import { useMuseumExperience } from '../../context/MuseumExperienceContext';
import { ArchivalImage } from '../ArchivalImage';
import { translate } from '../../utils/i18n';
import { MAX_NOTE_LENGTH } from '../../utils/collectionSyncValidation';
import { computeCollectibleSummary } from '../../utils/collectibles';
import {
  buildCuratedFolioPayload,
  buildShareableFolioUrl,
  formatFolioMarkdown,
} from '../../utils/folioExport';
import {
  COMPLETION_BADGES,
  EXHIBITION_TRAILS,
  computeTrailProgress,
} from '../../utils/museumNavigation';
import {
  QUIZ_STORAGE_KEY,
  buildLocalBackupPayload,
  parseAndValidateLocalBackup,
} from '../../utils/localBackup';
import type { QuizProgressState } from '../../utils/archivalQuiz';

interface PersonalCollectionDrawerProps {
  onInspectArtefactIn3D: (artefactId: string) => void;
}

export function PersonalCollectionDrawer({ onInspectArtefactIn3D }: PersonalCollectionDrawerProps) {
  const { navigate } = useArchiveRouter();
  const {
    language,
    collectionDrawerOpen,
    setCollectionDrawerOpen,
    savedArtefactIds,
    viewedDossierArtefactIds,
    toggleSaveArtefact,
    savedNotes,
    setArtefactNote,
    flushArtefactNoteSync,
    visitedGalleryIds,
    visitedStopIds,
    completedTrailIds,
    earnedBadgeIds,
    authReady,
    visitorUser,
    cloudSyncStatus,
    cloudSyncError,
    signInVisitor,
    signOutVisitor,
    speakNarration,
    importLocalBackupSnapshot,
  } = useMuseumExperience();

  const [shareCopied, setShareCopied] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!collectionDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCollectionDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [collectionDrawerOpen, setCollectionDrawerOpen]);

  const savedObjects = ARTEFACTS.filter((a) => savedArtefactIds.includes(a.id));
  const collectibleSummary = computeCollectibleSummary(
    ARTEFACTS,
    viewedDossierArtefactIds,
    savedArtefactIds
  );

  const handleExportDossier = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      museum: 'The Great War Museum — Digital Sanctuary Study Dossier',
      language,
      visitor: visitorUser?.displayName ?? 'Local Guest',
      objects: savedObjects.map((obj) => ({
        id: obj.id,
        name: obj.name,
        archivalReference: obj.archivalReference,
        yearLabel: obj.yearLabel,
        provenance: obj.provenance,
        forensicBreakdown:
          obj.model3DType !== 'none' ? ARTEFACT_FORENSICS[obj.model3DType] : null,
        personalCuratorNote: savedNotes[obj.id] ?? '',
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'great-war-museum-collection-dossier.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    const payload = buildCuratedFolioPayload({
      artefacts: savedObjects,
      notes: savedNotes,
      battlesById: BATTLE_MAP,
      curator: visitorUser?.displayName ?? 'Archive Visitor',
    });
    const blob = new Blob([formatFolioMarkdown(payload)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'great-war-museum-study-folio.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyShareLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = buildShareableFolioUrl(origin, savedArtefactIds);
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2400);
    } catch {
      setShareCopied(false);
    }
  };

  const handleExportFullBackup = () => {
    let quizProgress: QuizProgressState | null = null;
    try {
      const rawQuiz = localStorage.getItem(QUIZ_STORAGE_KEY);
      if (rawQuiz) {
        quizProgress = JSON.parse(rawQuiz) as QuizProgressState;
      }
    } catch {
      quizProgress = null;
    }

    const envelope = buildLocalBackupPayload({
      language,
      savedArtefactIds,
      viewedDossierArtefactIds,
      savedNotes,
      visitedGalleryIds,
      visitedStopIds,
      completedTrailIds,
      earnedBadgeIds,
      quizProgress,
    });

    const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `great-war-museum-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setBackupFeedback({
      kind: 'success',
      message: `Exported backup: ${envelope.data.savedArtefactIds.length} relics, ${Object.keys(envelope.data.savedNotes).length} notes, ${envelope.data.earnedBadgeIds.length} badges.`,
    });
  };

  const handleImportBackupFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateLocalBackup(raw);
      if (!result.ok) {
        setBackupFeedback({ kind: 'error', message: result.error });
        return;
      }
      importLocalBackupSnapshot(result.data, 'merge');
      setBackupFeedback({
        kind: 'success',
        message: `Merged backup: ${result.summary.savedCount} relics, ${result.summary.noteCount} notes, ${result.summary.galleryCount} galleries, ${result.summary.quizAnsweredCount} quiz answers.`,
      });
    };
    reader.onerror = () => {
      setBackupFeedback({ kind: 'error', message: 'Unable to read the selected backup file.' });
    };
    reader.readAsText(file);
  };

  return (
    <AnimatePresence>
      {collectionDrawerOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={translate(language, 'personalFolio')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setCollectionDrawerOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#0B0B0B]/55 flex justify-end print:hidden"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full sm:w-[468px] h-full bg-[#FFFFFF] text-[#0B0B0B] border-l border-[#0B0B0B] overflow-y-auto p-6 sm:p-7 space-y-6 font-journal-sans"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#0B0B0B]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                  <span>{translate(language, 'personalFolio')}</span>
                </p>
                <h2 className="font-journal-display text-3xl text-[#000000] mt-1.5 leading-[1.08]">
                  Personal Exhibition Study Folio
                </h2>
                <p className="text-[12px] text-[#555555] mt-1.5 leading-relaxed">
                  {visitorUser
                    ? 'Synced to your private cloud folio across devices.'
                    : 'Sign in with Google to sync curated objects and personal study notes across sessions.'}
                </p>
              </div>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setCollectionDrawerOpen(false)}
                aria-label="Close personal collection"
                className="w-8 h-8 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Dossier-Gated Collectible Progress Summary */}
            <div
              data-testid="drawer-collectibles-summary"
              className="bg-[#F7F7F5] border border-[#0B0B0B] p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Archive Relics
                </span>
                <span className="text-[#0B0B0B] tabular-nums font-medium">
                  {collectibleSummary.unlockedCount}/{collectibleSummary.totalArtefacts} Unlocked ·{' '}
                  {collectibleSummary.collectedCount} Collected
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#E5E5E5] overflow-hidden">
                <div
                  className="h-full bg-[#3D6EF2] transition-all duration-300"
                  style={{ width: `${collectibleSummary.collectedPercent}%` }}
                />
              </div>
            </div>

            {/* Cloud Folio Account & Sync Bar */}
            <div
              data-testid="cloud-folio-sync-bar"
              className="bg-[#FFFFFF] border border-[#0B0B0B] p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex items-center gap-2.5">
                  <Cloud
                    className={`w-4 h-4 shrink-0 ${
                      cloudSyncStatus === 'synced'
                        ? 'text-[#3D6EF2]'
                        : cloudSyncStatus === 'error'
                        ? 'text-[#B42318]'
                        : 'text-[#0B0B0B]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold text-[#000000] truncate">
                      {visitorUser
                        ? visitorUser.displayName || 'Authenticated Visitor'
                        : 'Local Browser Folio'}
                    </p>
                    <p className="text-[10.5px] text-[#555555]">
                      {cloudSyncStatus === 'syncing'
                        ? 'Synchronizing cloud notes...'
                        : cloudSyncStatus === 'synced'
                        ? 'Cloud collection & notes saved'
                        : cloudSyncStatus === 'error'
                        ? 'Sync attention needed'
                        : 'Sign in for cross-device persistence'}
                    </p>
                  </div>
                </div>

                {authReady && (
                  visitorUser ? (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="cloud-folio-signout-btn"
                      onClick={() => void signOutVisitor()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.1em] font-medium shrink-0 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="cloud-folio-signin-btn"
                      onClick={() => void signInVisitor()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[10.5px] uppercase tracking-[0.1em] font-medium shrink-0 cursor-pointer transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign In</span>
                    </button>
                  )
                )}
              </div>

              {cloudSyncError && (
                <p className="text-[11px] text-[#B42318] leading-snug pt-1.5 border-t border-[#D4D4D4]">
                  {cloudSyncError}
                </p>
              )}
            </div>

            {/* Exhibition Trails & Curatorial Completion Badges */}
            <section
              data-testid="trails-badges-section"
              aria-label="Exhibition trails and completion badges"
              className="space-y-4 pb-5 border-b border-[#0B0B0B]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                  <span>Exhibition Trails ({completedTrailIds.length}/{EXHIBITION_TRAILS.length})</span>
                </p>
                <span className="text-[10.5px] text-[#555555] tabular-nums">
                  {visitedStopIds.length} stops logged
                </span>
              </div>

              <div className="space-y-2.5">
                {EXHIBITION_TRAILS.map((trail) => {
                  const progress = computeTrailProgress(trail, visitedStopIds);
                  const isCompleted = completedTrailIds.includes(trail.id) || progress.isComplete;
                  return (
                    <article
                      key={trail.id}
                      data-testid={`drawer-trail-card-${trail.id}`}
                      className="bg-[#FFFFFF] border border-[#0B0B0B] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-journal-display text-[19px] text-[#000000] leading-snug">
                            {trail.title}
                          </h3>
                          <p className="text-[11.5px] text-[#555555] leading-snug mt-0.5">
                            {trail.subtitle}
                          </p>
                        </div>
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#3D6EF2] text-[#FFFFFF] text-[9.5px] uppercase tracking-[0.1em] font-medium shrink-0">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            <span>Done</span>
                          </span>
                        ) : (
                          <span className="text-[10.5px] text-[#3D6EF2] font-medium tabular-nums shrink-0">
                            {progress.completedCount}/{progress.totalStops}
                          </span>
                        )}
                      </div>

                      <svg
                        viewBox="0 0 100 3"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="w-full h-1 bg-[#E5E5E5]"
                      >
                        <rect
                          x="0"
                          y="0"
                          width={progress.percent}
                          height="3"
                          fill={isCompleted ? '#3D6EF2' : '#0B0B0B'}
                        />
                      </svg>

                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="text-[#555555] tabular-nums">
                          {trail.estimatedMinutes} min route · {progress.percent}% complete
                        </span>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          data-testid={`launch-trail-${trail.id}`}
                          onClick={() => {
                            setCollectionDrawerOpen(false);
                            navigate(`/museum?tour=1&trail=${trail.id}`);
                          }}
                          className="inline-flex items-center gap-1 text-[#0B0B0B] font-semibold hover:text-[#3D6EF2] cursor-pointer transition-colors"
                        >
                          <span>{progress.completedCount > 0 && !isCompleted ? 'Resume Trail' : 'Launch Trail'}</span>
                          <ArrowRight className="w-3 h-3 text-[#3D6EF2]" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="pt-1 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                  <span>Completion Badges ({earnedBadgeIds.length}/{COMPLETION_BADGES.length})</span>
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {COMPLETION_BADGES.map((badge) => {
                    const earned = earnedBadgeIds.includes(badge.id);
                    return (
                      <div
                        key={badge.id}
                        data-testid={`drawer-badge-${badge.id}`}
                        data-earned={earned ? 'true' : 'false'}
                        className={`p-3 border text-left space-y-1 transition-colors ${
                          earned
                            ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                            : 'bg-[#F7F7F5] border-[#D4D4D4] text-[#4A4A4A]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="font-journal-display text-[16px] leading-tight">
                            {badge.title}
                          </span>
                          {earned ? (
                            <Award className="w-3.5 h-3.5 text-[#80A6FF] shrink-0" aria-hidden="true" />
                          ) : (
                            <Lock className="w-3 h-3 text-[#666666] shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p
                          className={`text-[10px] leading-snug ${
                            earned ? 'text-[#80A6FF]' : 'text-[#666666]'
                          }`}
                        >
                          {earned ? 'Badge Unlocked ✓' : badge.criteriaLabel}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Local Storage JSON Backup & Restore (Always Visible) */}
            <section
              data-testid="drawer-local-backup-section"
              aria-label="Local backup and restore"
              className="bg-[#F7F7F5] border border-[#0B0B0B] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Local Backup &amp; Restore
                </span>
                <span className="text-[10px] text-[#555555]">JSON · Browser Storage</span>
              </div>
              <p className="text-[11px] text-[#444444] leading-snug">
                Save or restore your collected relics, curator notes, visited galleries, trails, badges, and quiz progress as a single JSON file.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="drawer-export-backup-btn"
                  onClick={handleExportFullBackup}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[10px] uppercase tracking-[0.1em] font-medium cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Full Backup</span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="drawer-import-backup-trigger"
                  onClick={() => backupFileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.1em] font-medium cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Import Backup</span>
                </button>
                <input
                  ref={backupFileInputRef}
                  type="file"
                  accept="application/json,.json"
                  data-testid="drawer-import-backup-input"
                  onChange={handleImportBackupFile}
                  className="hidden"
                />
              </div>
              {backupFeedback && (
                <p
                  role="status"
                  data-testid="drawer-backup-feedback"
                  className={`text-[10.5px] leading-snug pt-2 border-t border-[#D4D4D4] ${
                    backupFeedback.kind === 'error' ? 'text-[#B42318]' : 'text-[#0B0B0B]'
                  }`}
                >
                  {backupFeedback.message}
                </p>
              )}
            </section>

            {/* Printable & Shareable Curated Folio Export Bar */}
            {savedObjects.length > 0 && (
              <div className="space-y-2.5 pb-4 border-b border-[#D4D4D4]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    Curated Folio Export ({savedObjects.length})
                  </span>
                  <span className="text-[10.5px] text-[#555555] tabular-nums">
                    {savedObjects.length} saved object{savedObjects.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="drawer-open-printable-folio-btn"
                    onClick={() => {
                      setCollectionDrawerOpen(false);
                      navigate('/folio');
                    }}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[10.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Printable / PDF Folio</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="drawer-copy-share-link-btn"
                    onClick={handleCopyShareLink}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.1em] font-medium cursor-pointer transition-colors"
                  >
                    {shareCopied ? <Check className="w-3.5 h-3.5 text-[#3D6EF2]" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>{shareCopied ? 'Link Copied' : 'Share Link'}</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={handleExportMarkdown}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.1em] font-medium cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export .MD</span>
                  </button>
                </div>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={handleExportDossier}
                  className="text-[10.5px] uppercase tracking-[0.12em] text-[#555555] hover:text-[#3D6EF2] underline underline-offset-4 cursor-pointer"
                >
                  Download collection dossier JSON
                </button>
              </div>
            )}

            {savedObjects.length === 0 ? (
              <div className="bg-[#F7F7F5] border border-[#0B0B0B] p-5 font-archival-serif text-[17px] text-[#222222] leading-relaxed">
                No archival objects are currently collected. Read any relic’s Archival Dossier or
                linked Battle Dossier to unlock it, then choose <strong>Collect Relic</strong> to
                build a printable, shareable study folio.
              </div>
            ) : (
              <div className="space-y-4">
                {savedObjects.map((obj) => {
                  const noteVal = savedNotes[obj.id] ?? '';
                  return (
                    <article
                      key={obj.id}
                      className="bg-[#FFFFFF] border border-[#0B0B0B] p-4 space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        {obj.imageKey && (
                          <div className="w-20 shrink-0 p-0.5 border border-[#0B0B0B]">
                            <ArchivalImage
                              assetKey={obj.imageKey}
                              aspectClass="aspect-square"
                              showCaption={false}
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-[9.5px] text-[#3D6EF2] uppercase tracking-[0.14em] font-semibold truncate">
                            {obj.archivalReference} · {obj.yearLabel}
                          </p>
                          <h3 className="font-journal-display text-[20px] text-[#000000] leading-snug mt-0.5">
                            {obj.name}
                          </h3>
                          <p className="font-archival-serif text-[14.5px] text-[#333333] line-clamp-2 mt-1">
                            {obj.significance}
                          </p>
                        </div>
                      </div>

                      <label className="block space-y-1">
                        <span className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#555555]">
                          <span>Curator / Study Note</span>
                          <span className="tabular-nums">
                            {noteVal.length}/{MAX_NOTE_LENGTH}
                          </span>
                        </span>
                        <textarea
                          rows={2}
                          maxLength={MAX_NOTE_LENGTH}
                          value={noteVal}
                          onChange={(e) => setArtefactNote(obj.id, e.target.value)}
                          onBlur={() => flushArtefactNoteSync(obj.id)}
                          placeholder="Record provenance notes or teaching questions for this object..."
                          className="w-full px-3 py-2 text-[12px] bg-[#F7F7F5] border border-[#0B0B0B] text-[#0B0B0B] placeholder:text-[#777777] focus:outline-none focus:border-[#3D6EF2] rounded-none"
                        />
                      </label>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#D4D4D4]">
                      <div className="flex items-center gap-2">
                        {obj.model3DType !== 'none' && (
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => {
                              setCollectionDrawerOpen(false);
                              onInspectArtefactIn3D(obj.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[10px] uppercase tracking-[0.1em] font-medium cursor-pointer transition-colors"
                          >
                            <Box className="w-3 h-3" aria-hidden="true" />
                            <span>Inspect 3D</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => speakNarration(`${obj.name}. ${obj.description}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.1em] font-medium cursor-pointer transition-colors"
                        >
                          <Volume2 className="w-3 h-3" aria-hidden="true" />
                          <span>Listen</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => toggleSaveArtefact(obj.id)}
                        aria-label={`Remove ${obj.name} from collection`}
                        className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.1em] text-[#555555] hover:text-[#B42318] cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </article>
                  );
                })}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
