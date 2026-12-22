import type { MuseumLanguage } from './i18n';
import {
  MAX_NOTE_LENGTH,
  sanitizeCuratorNoteText,
  sanitizeProgressIds,
  sanitizeSavedArtefactIds,
} from './collectionSyncValidation';
import { QUIZ_STORAGE_KEY, type QuizProgressState } from './archivalQuiz';

export { QUIZ_STORAGE_KEY };

export const LOCAL_BACKUP_SCHEMA_VERSION = 1;

export interface LocalBackupData {
  language: MuseumLanguage;
  savedArtefactIds: string[];
  viewedDossierArtefactIds: string[];
  savedNotes: Record<string, string>;
  visitedGalleryIds: string[];
  visitedStopIds: string[];
  completedTrailIds: string[];
  earnedBadgeIds: string[];
  quizProgress: QuizProgressState | null;
}

export interface LocalBackupEnvelope {
  schema: 'great-war-museum-local-backup';
  version: number;
  exportedAt: string;
  data: LocalBackupData;
}

export interface LocalBackupSummary {
  savedCount: number;
  noteCount: number;
  galleryCount: number;
  badgeCount: number;
  quizAnsweredCount: number;
}

const VALID_LANGS: readonly MuseumLanguage[] = ['en', 'fr', 'es', 'ar'];

function sanitizeNotesMap(input: unknown): Record<string, string> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (typeof key !== 'string' || !key.trim() || key.length > 80) continue;
    if (typeof val !== 'string') continue;
    const text = sanitizeCuratorNoteText(val).slice(0, MAX_NOTE_LENGTH);
    if (text.trim().length > 0) {
      clean[key.trim()] = text;
    }
  }
  return clean;
}

function sanitizeQuizProgress(input: unknown): QuizProgressState | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const obj = input as Record<string, unknown>;
  const answeredIds = Array.isArray(obj.answeredIds)
    ? sanitizeProgressIds(obj.answeredIds.filter((x): x is string => typeof x === 'string'))
    : [];
  const correctIds = Array.isArray(obj.correctIds)
    ? sanitizeProgressIds(obj.correctIds.filter((x): x is string => typeof x === 'string'))
    : [];
  const currentStreak =
    typeof obj.currentStreak === 'number' && Number.isFinite(obj.currentStreak)
      ? Math.max(0, Math.floor(obj.currentStreak))
      : 0;
  const bestStreak =
    typeof obj.bestStreak === 'number' && Number.isFinite(obj.bestStreak)
      ? Math.max(0, Math.floor(obj.bestStreak))
      : 0;
  const unlockedBadgeIds = Array.isArray(obj.unlockedBadgeIds)
    ? sanitizeProgressIds(obj.unlockedBadgeIds.filter((x): x is string => typeof x === 'string'))
    : [];
  const lastPlayedIso = typeof obj.lastPlayedIso === 'string' ? obj.lastPlayedIso : null;

  return {
    answeredIds,
    correctIds,
    bestStreak,
    currentStreak,
    unlockedBadgeIds,
    lastPlayedIso,
  };
}

export function buildLocalBackupPayload(
  data: LocalBackupData,
  exportedAt: string = new Date().toISOString()
): LocalBackupEnvelope {
  return {
    schema: 'great-war-museum-local-backup',
    version: LOCAL_BACKUP_SCHEMA_VERSION,
    exportedAt,
    data: {
      language: VALID_LANGS.includes(data.language) ? data.language : 'en',
      savedArtefactIds: sanitizeSavedArtefactIds(data.savedArtefactIds),
      viewedDossierArtefactIds: sanitizeProgressIds(data.viewedDossierArtefactIds),
      savedNotes: sanitizeNotesMap(data.savedNotes),
      visitedGalleryIds: sanitizeProgressIds(data.visitedGalleryIds),
      visitedStopIds: sanitizeProgressIds(data.visitedStopIds),
      completedTrailIds: sanitizeProgressIds(data.completedTrailIds).slice(0, 20),
      earnedBadgeIds: sanitizeProgressIds(data.earnedBadgeIds).slice(0, 20),
      quizProgress: sanitizeQuizProgress(data.quizProgress),
    },
  };
}

export function summarizeLocalBackup(data: LocalBackupData): LocalBackupSummary {
  return {
    savedCount: data.savedArtefactIds.length,
    noteCount: Object.values(data.savedNotes).filter((n) => n.trim().length > 0).length,
    galleryCount: data.visitedGalleryIds.length,
    badgeCount: data.earnedBadgeIds.length + (data.quizProgress?.unlockedBadgeIds.length ?? 0),
    quizAnsweredCount: data.quizProgress?.answeredIds.length ?? 0,
  };
}

export type ParseBackupResult =
  | { ok: true; data: LocalBackupData; summary: LocalBackupSummary }
  | { ok: false; error: string };

export function parseAndValidateLocalBackup(rawJson: string): ParseBackupResult {
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: 'The selected backup file is empty.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Backup file is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }

  const root = parsed as Record<string, unknown>;

  // Support both our v1 full backup envelope AND legacy dossier exports (`objects: [...]`)
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    const rawData = root.data as Record<string, unknown>;
    const langRaw = rawData.language;
    const language: MuseumLanguage =
      typeof langRaw === 'string' && VALID_LANGS.includes(langRaw as MuseumLanguage)
        ? (langRaw as MuseumLanguage)
        : 'en';

    const data: LocalBackupData = {
      language,
      savedArtefactIds: Array.isArray(rawData.savedArtefactIds)
        ? sanitizeSavedArtefactIds(rawData.savedArtefactIds.filter((x): x is string => typeof x === 'string'))
        : [],
      viewedDossierArtefactIds: Array.isArray(rawData.viewedDossierArtefactIds)
        ? sanitizeProgressIds(rawData.viewedDossierArtefactIds.filter((x): x is string => typeof x === 'string'))
        : [],
      savedNotes: sanitizeNotesMap(rawData.savedNotes),
      visitedGalleryIds: Array.isArray(rawData.visitedGalleryIds)
        ? sanitizeProgressIds(rawData.visitedGalleryIds.filter((x): x is string => typeof x === 'string'))
        : [],
      visitedStopIds: Array.isArray(rawData.visitedStopIds)
        ? sanitizeProgressIds(rawData.visitedStopIds.filter((x): x is string => typeof x === 'string'))
        : [],
      completedTrailIds: Array.isArray(rawData.completedTrailIds)
        ? sanitizeProgressIds(rawData.completedTrailIds.filter((x): x is string => typeof x === 'string')).slice(0, 20)
        : [],
      earnedBadgeIds: Array.isArray(rawData.earnedBadgeIds)
        ? sanitizeProgressIds(rawData.earnedBadgeIds.filter((x): x is string => typeof x === 'string')).slice(0, 20)
        : [],
      quizProgress: sanitizeQuizProgress(rawData.quizProgress),
    };

    return { ok: true, data, summary: summarizeLocalBackup(data) };
  }

  if (Array.isArray(root.objects)) {
    const savedIds: string[] = [];
    const notes: Record<string, string> = {};
    for (const entry of root.objects) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      if (typeof item.id === 'string') {
        savedIds.push(item.id);
        if (typeof item.personalCuratorNote === 'string' && item.personalCuratorNote.trim()) {
          notes[item.id] = sanitizeCuratorNoteText(item.personalCuratorNote).slice(0, MAX_NOTE_LENGTH);
        }
      }
    }
    const data: LocalBackupData = {
      language: 'en',
      savedArtefactIds: sanitizeSavedArtefactIds(savedIds),
      viewedDossierArtefactIds: sanitizeProgressIds(savedIds),
      savedNotes: notes,
      visitedGalleryIds: [],
      visitedStopIds: [],
      completedTrailIds: [],
      earnedBadgeIds: [],
      quizProgress: null,
    };
    return { ok: true, data, summary: summarizeLocalBackup(data) };
  }

  return {
    ok: false,
    error: 'Unrecognized backup format. Please select a Great War Museum JSON backup file.',
  };
}
