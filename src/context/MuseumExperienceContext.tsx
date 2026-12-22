import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import type { ForensicLayerFilter } from '../data/featuredExhibition';
import { getTextDirection, type MuseumLanguage } from '../utils/i18n';
import { auth, googleProvider } from '../firebase';
import {
  loadVisitorCloudFolio,
  saveVisitorArtefactNote,
  saveVisitorCollection,
} from '../services/cloudCollectionService';
import {
  mergeCloudAndLocalCollection,
  mergeCloudAndLocalNotes,
  mergeProgressIdLists,
  sanitizeCuratorNoteText,
  sanitizeProgressIds,
  sanitizeSavedArtefactIds,
} from '../utils/collectionSyncValidation';
import { resolveUnlockedBadges } from '../utils/museumNavigation';
import { mergeViewedDossierIds } from '../utils/collectibles';
import { QUIZ_STORAGE_KEY, type LocalBackupData } from '../utils/localBackup';

export type VRExperienceMode = 'standard' | 'stereoscopic';
export type AccessibilityTextScale = 'standard' | 'large';
export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

interface MuseumExperienceContextValue {
  language: MuseumLanguage;
  setLanguage: (lang: MuseumLanguage) => void;
  textDir: 'ltr' | 'rtl';
  savedArtefactIds: string[];
  viewedDossierArtefactIds: string[];
  markArtefactDossierViewed: (id: string) => void;
  markArtefactsDossierViewedBatch: (ids: string[]) => void;
  toggleSaveArtefact: (id: string) => void;
  savedNotes: Record<string, string>;
  setArtefactNote: (id: string, note: string) => void;
  flushArtefactNoteSync: (id: string) => void;
  authReady: boolean;
  visitorUser: User | null;
  cloudSyncStatus: CloudSyncStatus;
  cloudSyncError: string | null;
  signInVisitor: () => Promise<void>;
  signOutVisitor: () => Promise<void>;
  evidenceLayerMode: ForensicLayerFilter;
  setEvidenceLayerMode: (mode: ForensicLayerFilter) => void;
  vrMode: VRExperienceMode;
  setVrMode: (mode: VRExperienceMode) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  textScale: AccessibilityTextScale;
  setTextScale: (scale: AccessibilityTextScale) => void;
  isSpeaking: boolean;
  spokenCaption: string | null;
  speakNarration: (text: string, langOverride?: MuseumLanguage) => void;
  stopNarration: () => void;
  visitedGalleryIds: string[];
  markGalleryVisited: (id: string) => void;
  visitedStopIds: string[];
  completedTrailIds: string[];
  earnedBadgeIds: string[];
  recordTrailStopVisited: (stopId: string) => void;
  collectionDrawerOpen: boolean;
  setCollectionDrawerOpen: (open: boolean) => void;
  exhibitionModalOpen: boolean;
  setExhibitionModalOpen: (open: boolean) => void;
  importLocalBackupSnapshot: (data: LocalBackupData, mode?: 'merge' | 'replace') => void;
}

const MuseumExperienceContext = createContext<MuseumExperienceContextValue | null>(null);

const STORAGE_LANG = 'gwa_language_v1';
const STORAGE_COLLECTION = 'gwa_saved_artefacts_v1';
const STORAGE_NOTES = 'gwa_saved_notes_v1';
const STORAGE_VISITED = 'gwa_visited_galleries_v1';
const STORAGE_TRAIL_STOPS = 'gwa_visited_trail_stops_v1';
const STORAGE_COMPLETED_TRAILS = 'gwa_completed_trails_v1';
const STORAGE_BADGES = 'gwa_earned_badges_v1';
const STORAGE_VIEWED_DOSSIERS = 'gwa_viewed_dossiers_v1';

const DEFAULT_SAVED = ['art-brodie-helmet', 'art-enigma-m3'];

export function MuseumExperienceProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<MuseumLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG) as MuseumLanguage | null;
      if (saved === 'en' || saved === 'fr' || saved === 'es' || saved === 'ar') return saved;
    } catch {
      // ignore storage failure
    }
    return 'en';
  });

  const [savedArtefactIds, setSavedArtefactIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COLLECTION);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return sanitizeSavedArtefactIds(parsed.filter((x) => typeof x === 'string'));
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_SAVED;
  });

  const [viewedDossierArtefactIds, setViewedDossierArtefactIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_VIEWED_DOSSIERS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return mergeViewedDossierIds(
            DEFAULT_SAVED,
            parsed.filter((x): x is string => typeof x === 'string')
          );
        }
      }
    } catch {
      // ignore
    }
    return [...DEFAULT_SAVED];
  });

  const [savedNotes, setSavedNotes] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_NOTES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed as Record<string, string>;
      }
    } catch {
      // ignore
    }
    return {};
  });

  const [visitedGalleryIds, setVisitedGalleryIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_VISITED);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      // ignore
    }
    return ['gal-01'];
  });

  const [visitedStopIds, setVisitedStopIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_TRAIL_STOPS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return sanitizeProgressIds(parsed.filter((x) => typeof x === 'string'));
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [completedTrailIds, setCompletedTrailIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COMPLETED_TRAILS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return sanitizeProgressIds(parsed.filter((x) => typeof x === 'string')).slice(0, 20);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [earnedBadgeIds, setEarnedBadgeIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BADGES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return sanitizeProgressIds(parsed.filter((x) => typeof x === 'string')).slice(0, 20);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [authReady, setAuthReady] = useState(false);
  const [visitorUser, setVisitorUser] = useState<User | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('local');
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  const [evidenceLayerMode, setEvidenceLayerMode] = useState<ForensicLayerFilter>('all');
  const [vrMode, setVrMode] = useState<VRExperienceMode>('standard');
  const [highContrast, setHighContrast] = useState(false);
  const [textScale, setTextScale] = useState<AccessibilityTextScale>('standard');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenCaption, setSpokenCaption] = useState<string | null>(null);
  const [collectionDrawerOpen, setCollectionDrawerOpen] = useState(false);
  const [exhibitionModalOpen, setExhibitionModalOpen] = useState(false);

  const textDir = getTextDirection(language);

  const savedIdsRef = useRef(savedArtefactIds);
  savedIdsRef.current = savedArtefactIds;
  const viewedDossiersRef = useRef(viewedDossierArtefactIds);
  viewedDossiersRef.current = viewedDossierArtefactIds;
  const savedNotesRef = useRef(savedNotes);
  savedNotesRef.current = savedNotes;
  const visitedGalleryIdsRef = useRef(visitedGalleryIds);
  visitedGalleryIdsRef.current = visitedGalleryIds;
  const visitedStopIdsRef = useRef(visitedStopIds);
  visitedStopIdsRef.current = visitedStopIds;
  const completedTrailIdsRef = useRef(completedTrailIds);
  completedTrailIdsRef.current = completedTrailIds;
  const earnedBadgeIdsRef = useRef(earnedBadgeIds);
  earnedBadgeIdsRef.current = earnedBadgeIds;
  const visitorUserRef = useRef<User | null>(null);
  visitorUserRef.current = visitorUser;
  const hasCloudUserDocRef = useRef(false);
  const existingCloudNoteIdsRef = useRef<Set<string>>(new Set());
  const noteSaveTimersRef = useRef<Record<string, number>>({});
  const lastSavedNoteTextsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = textDir;
    try {
      localStorage.setItem(STORAGE_LANG, language);
    } catch {
      // ignore
    }
  }, [language, textDir]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COLLECTION, JSON.stringify(savedArtefactIds));
    } catch {
      // ignore
    }
  }, [savedArtefactIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VIEWED_DOSSIERS, JSON.stringify(viewedDossierArtefactIds));
    } catch {
      // ignore
    }
  }, [viewedDossierArtefactIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTES, JSON.stringify(savedNotes));
    } catch {
      // ignore
    }
  }, [savedNotes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VISITED, JSON.stringify(visitedGalleryIds));
    } catch {
      // ignore
    }
  }, [visitedGalleryIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TRAIL_STOPS, JSON.stringify(visitedStopIds));
    } catch {
      // ignore
    }
  }, [visitedStopIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPLETED_TRAILS, JSON.stringify(completedTrailIds));
    } catch {
      // ignore
    }
  }, [completedTrailIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BADGES, JSON.stringify(earnedBadgeIds));
    } catch {
      // ignore
    }
  }, [earnedBadgeIds]);

  useEffect(() => {
    document.documentElement.classList.toggle('a11y-high-contrast', highContrast);
    document.documentElement.classList.toggle('a11y-large-text', textScale === 'large');
  }, [highContrast, textScale]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setVisitorUser(nextUser);
      visitorUserRef.current = nextUser;
      setAuthReady(true);

      if (!nextUser) {
        hasCloudUserDocRef.current = false;
        existingCloudNoteIdsRef.current = new Set();
        lastSavedNoteTextsRef.current = {};
        setCloudSyncStatus('local');
        setCloudSyncError(null);
        return;
      }

      if (!nextUser.emailVerified) {
        setCloudSyncStatus('error');
        setCloudSyncError('Please verify your Google account email to sync your cloud folio.');
        return;
      }

      setCloudSyncStatus('syncing');
      setCloudSyncError(null);
      try {
        const snapshot = await loadVisitorCloudFolio(nextUser.uid);
        if (!active) return;

        hasCloudUserDocRef.current = snapshot.hasUserDoc;
        existingCloudNoteIdsRef.current = snapshot.existingNoteIds;

        const { mergedIds, needsUpload } = mergeCloudAndLocalCollection(
          snapshot.savedArtefactIds,
          savedIdsRef.current,
          DEFAULT_SAVED
        );
        const { mergedIds: mergedStops, needsUpload: stopsNeedUpload } = mergeProgressIdLists(
          snapshot.visitedStopIds,
          visitedStopIdsRef.current
        );
        const { mergedIds: mergedTrails, needsUpload: trailsNeedUpload } = mergeProgressIdLists(
          snapshot.completedTrailIds,
          completedTrailIdsRef.current
        );
        const unlocked = resolveUnlockedBadges({
          visitedStopIds: mergedStops,
          visitedGalleryIds: visitedGalleryIdsRef.current,
          completedTrailIds: mergedTrails,
          savedArtefactIds: mergedIds,
        });
        const { mergedIds: mergedBadges, needsUpload: badgesNeedUpload } = mergeProgressIdLists(
          snapshot.earnedBadgeIds,
          Array.from(new Set([...earnedBadgeIdsRef.current, ...unlocked.earnedBadgeIds]))
        );
        const { mergedNotes, notesToUpload } = mergeCloudAndLocalNotes(
          snapshot.notes,
          savedNotesRef.current
        );

        lastSavedNoteTextsRef.current = { ...snapshot.notes };
        setSavedArtefactIds(mergedIds);
        setVisitedStopIds(mergedStops);
        setCompletedTrailIds(unlocked.completedTrailIds);
        setEarnedBadgeIds(mergedBadges);
        setSavedNotes(mergedNotes);

        if (
          !snapshot.hasUserDoc ||
          needsUpload ||
          stopsNeedUpload ||
          trailsNeedUpload ||
          badgesNeedUpload
        ) {
          hasCloudUserDocRef.current = await saveVisitorCollection(
            nextUser.uid,
            nextUser.displayName,
            mergedIds,
            snapshot.hasUserDoc,
            {
              visitedStopIds: mergedStops,
              completedTrailIds: unlocked.completedTrailIds,
              earnedBadgeIds: mergedBadges,
            }
          );
        }

        const pendingEntries = Object.entries(notesToUpload);
        for (const [artefactId, noteBody] of pendingEntries) {
          const outcome = await saveVisitorArtefactNote(
            nextUser.uid,
            artefactId,
            noteBody,
            existingCloudNoteIdsRef.current.has(artefactId)
          );
          if (outcome === 'saved') {
            existingCloudNoteIdsRef.current.add(artefactId);
            lastSavedNoteTextsRef.current[artefactId] = noteBody;
          }
        }

        if (active) {
          setCloudSyncStatus('synced');
        }
      } catch (err) {
        if (!active) return;
        setCloudSyncStatus('error');
        setCloudSyncError(
          err instanceof Error ? 'Unable to sync cloud collection right now.' : 'Cloud sync unavailable.'
        );
      }
    });

    return () => {
      active = false;
      unsubscribe();
      for (const timer of Object.values(noteSaveTimersRef.current)) {
        window.clearTimeout(timer);
      }
      noteSaveTimersRef.current = {};
    };
  }, []);

  const signInVisitor = useCallback(async () => {
    setCloudSyncError(null);
    setCloudSyncStatus('syncing');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setCloudSyncStatus(visitorUserRef.current ? 'error' : 'local');
      setCloudSyncError(
        err instanceof Error && err.message.includes('popup')
          ? 'Sign-in window was closed or blocked. Please allow popups to sync your folio.'
          : 'Google sign-in could not be completed.'
      );
    }
  }, []);

  const signOutVisitor = useCallback(async () => {
    setCloudSyncError(null);
    try {
      await signOut(auth);
      setCloudSyncStatus('local');
    } catch {
      setCloudSyncError('Unable to sign out cleanly.');
    }
  }, []);

  const persistNoteToCloud = useCallback(async (artefactId: string, textToSave: string) => {
    const activeUser = visitorUserRef.current;
    if (!activeUser || !activeUser.emailVerified) return;

    const cleanText = sanitizeCuratorNoteText(textToSave);
    const prevSaved = lastSavedNoteTextsRef.current[artefactId] ?? '';
    if (cleanText === prevSaved) return;

    setCloudSyncStatus('syncing');
    setCloudSyncError(null);
    try {
      if (!hasCloudUserDocRef.current) {
        hasCloudUserDocRef.current = await saveVisitorCollection(
          activeUser.uid,
          activeUser.displayName,
          savedIdsRef.current,
          false
        );
      }
      const noteExists = existingCloudNoteIdsRef.current.has(artefactId);
      const result = await saveVisitorArtefactNote(activeUser.uid, artefactId, cleanText, noteExists);
      if (result === 'saved') {
        existingCloudNoteIdsRef.current.add(artefactId);
        lastSavedNoteTextsRef.current[artefactId] = cleanText;
      } else {
        existingCloudNoteIdsRef.current.delete(artefactId);
        delete lastSavedNoteTextsRef.current[artefactId];
      }
      setCloudSyncStatus('synced');
    } catch {
      setCloudSyncStatus('error');
      setCloudSyncError('Failed to save curatorial note to cloud.');
    }
  }, []);

  const setLanguage = useCallback((lang: MuseumLanguage) => {
    setLanguageState(lang);
  }, []);

  const syncCollectionAndProgress = useCallback(
    (
      nextIds: string[],
      nextStops: string[],
      nextTrails: string[],
      nextBadges: string[]
    ) => {
      const activeUser = visitorUserRef.current;
      if (!activeUser || !activeUser.emailVerified) return;
      setCloudSyncStatus('syncing');
      void saveVisitorCollection(
        activeUser.uid,
        activeUser.displayName,
        nextIds,
        hasCloudUserDocRef.current,
        {
          visitedStopIds: nextStops,
          completedTrailIds: nextTrails,
          earnedBadgeIds: nextBadges,
        }
      )
        .then((hasDoc) => {
          hasCloudUserDocRef.current = hasDoc;
          setCloudSyncStatus('synced');
        })
        .catch(() => {
          setCloudSyncStatus('error');
          setCloudSyncError('Failed to update cloud saved collection.');
        });
    },
    []
  );

  const markArtefactsDossierViewedBatch = useCallback((ids: string[]) => {
    if (!ids.length) return;
    const next = mergeViewedDossierIds(viewedDossiersRef.current, ids);
    if (next.length !== viewedDossiersRef.current.length) {
      viewedDossiersRef.current = next;
      setViewedDossierArtefactIds(next);
    }
  }, []);

  const markArtefactDossierViewed = useCallback(
    (id: string) => {
      if (!id) return;
      markArtefactsDossierViewedBatch([id]);
    },
    [markArtefactsDossierViewedBatch]
  );

  const toggleSaveArtefact = useCallback(
    (id: string) => {
      const isSaved = savedIdsRef.current.includes(id);
      if (!isSaved && !viewedDossiersRef.current.includes(id)) {
        return;
      }
      const nextIds = isSaved
        ? savedIdsRef.current.filter((item) => item !== id)
        : sanitizeSavedArtefactIds([...savedIdsRef.current, id]);

      const unlocked = resolveUnlockedBadges({
        visitedStopIds: visitedStopIdsRef.current,
        visitedGalleryIds: visitedGalleryIdsRef.current,
        completedTrailIds: completedTrailIdsRef.current,
        savedArtefactIds: nextIds,
      });

      setSavedArtefactIds(nextIds);
      setCompletedTrailIds(unlocked.completedTrailIds);
      setEarnedBadgeIds(unlocked.earnedBadgeIds);
      syncCollectionAndProgress(
        nextIds,
        visitedStopIdsRef.current,
        unlocked.completedTrailIds,
        unlocked.earnedBadgeIds
      );
    },
    [syncCollectionAndProgress]
  );

  const setArtefactNote = useCallback(
    (id: string, note: string) => {
      const clean = sanitizeCuratorNoteText(note);
      setSavedNotes((prev) => ({ ...prev, [id]: clean }));

      if (noteSaveTimersRef.current[id]) {
        window.clearTimeout(noteSaveTimersRef.current[id]);
      }
      const activeUser = visitorUserRef.current;
      if (activeUser && activeUser.emailVerified) {
        noteSaveTimersRef.current[id] = window.setTimeout(() => {
          delete noteSaveTimersRef.current[id];
          void persistNoteToCloud(id, clean);
        }, 1200);
      }
    },
    [persistNoteToCloud]
  );

  const flushArtefactNoteSync = useCallback(
    (id: string) => {
      if (noteSaveTimersRef.current[id]) {
        window.clearTimeout(noteSaveTimersRef.current[id]);
        delete noteSaveTimersRef.current[id];
      }
      const currentText = savedNotesRef.current[id] ?? '';
      void persistNoteToCloud(id, currentText);
    },
    [persistNoteToCloud]
  );

  const markGalleryVisited = useCallback(
    (id: string) => {
      if (visitedGalleryIdsRef.current.includes(id)) return;
      const nextVisited = [...visitedGalleryIdsRef.current, id];
      const unlocked = resolveUnlockedBadges({
        visitedStopIds: visitedStopIdsRef.current,
        visitedGalleryIds: nextVisited,
        completedTrailIds: completedTrailIdsRef.current,
        savedArtefactIds: savedIdsRef.current,
      });
      setVisitedGalleryIds(nextVisited);
      if (unlocked.earnedBadgeIds.length !== earnedBadgeIdsRef.current.length) {
        setEarnedBadgeIds(unlocked.earnedBadgeIds);
        syncCollectionAndProgress(
          savedIdsRef.current,
          visitedStopIdsRef.current,
          unlocked.completedTrailIds,
          unlocked.earnedBadgeIds
        );
      }
    },
    [syncCollectionAndProgress]
  );

  const recordTrailStopVisited = useCallback(
    (stopId: string) => {
      if (!stopId) return;
      const nextStops = visitedStopIdsRef.current.includes(stopId)
        ? visitedStopIdsRef.current
        : sanitizeProgressIds([...visitedStopIdsRef.current, stopId]);
      const unlocked = resolveUnlockedBadges({
        visitedStopIds: nextStops,
        visitedGalleryIds: visitedGalleryIdsRef.current,
        completedTrailIds: completedTrailIdsRef.current,
        savedArtefactIds: savedIdsRef.current,
      });
      const changed =
        nextStops.length !== visitedStopIdsRef.current.length ||
        unlocked.completedTrailIds.length !== completedTrailIdsRef.current.length ||
        unlocked.earnedBadgeIds.length !== earnedBadgeIdsRef.current.length;

      if (!changed) return;
      setVisitedStopIds(nextStops);
      setCompletedTrailIds(unlocked.completedTrailIds);
      setEarnedBadgeIds(unlocked.earnedBadgeIds);
      syncCollectionAndProgress(
        savedIdsRef.current,
        nextStops,
        unlocked.completedTrailIds,
        unlocked.earnedBadgeIds
      );
    },
    [syncCollectionAndProgress]
  );

  const importLocalBackupSnapshot = useCallback(
    (data: LocalBackupData, mode: 'merge' | 'replace' = 'merge') => {
      const nextLanguage = data.language;
      const nextSavedIds =
        mode === 'replace'
          ? sanitizeSavedArtefactIds(data.savedArtefactIds)
          : sanitizeSavedArtefactIds([...savedIdsRef.current, ...data.savedArtefactIds]);
      const nextViewedIds =
        mode === 'replace'
          ? mergeViewedDossierIds(nextSavedIds, data.viewedDossierArtefactIds)
          : mergeViewedDossierIds(viewedDossiersRef.current, [
              ...data.viewedDossierArtefactIds,
              ...data.savedArtefactIds,
            ]);
      const nextNotes =
        mode === 'replace'
          ? { ...data.savedNotes }
          : { ...savedNotesRef.current, ...data.savedNotes };
      const nextVisitedGalleries =
        mode === 'replace'
          ? sanitizeProgressIds(data.visitedGalleryIds)
          : Array.from(new Set([...visitedGalleryIdsRef.current, ...data.visitedGalleryIds]));
      const nextVisitedStops =
        mode === 'replace'
          ? sanitizeProgressIds(data.visitedStopIds)
          : Array.from(new Set([...visitedStopIdsRef.current, ...data.visitedStopIds]));
      const nextCompletedTrails =
        mode === 'replace'
          ? sanitizeProgressIds(data.completedTrailIds).slice(0, 20)
          : Array.from(new Set([...completedTrailIdsRef.current, ...data.completedTrailIds])).slice(0, 20);

      const unlocked = resolveUnlockedBadges({
        visitedStopIds: nextVisitedStops,
        visitedGalleryIds: nextVisitedGalleries,
        completedTrailIds: nextCompletedTrails,
        savedArtefactIds: nextSavedIds,
      });

      const nextBadges =
        mode === 'replace'
          ? Array.from(new Set([...sanitizeProgressIds(data.earnedBadgeIds), ...unlocked.earnedBadgeIds])).slice(0, 20)
          : Array.from(new Set([...earnedBadgeIdsRef.current, ...data.earnedBadgeIds, ...unlocked.earnedBadgeIds])).slice(0, 20);

      setLanguageState(nextLanguage);
      setSavedArtefactIds(nextSavedIds);
      setViewedDossierArtefactIds(nextViewedIds);
      setSavedNotes(nextNotes);
      setVisitedGalleryIds(nextVisitedGalleries.length ? nextVisitedGalleries : ['gal-01']);
      setVisitedStopIds(nextVisitedStops);
      setCompletedTrailIds(unlocked.completedTrailIds);
      setEarnedBadgeIds(nextBadges);

      if (data.quizProgress) {
        try {
          if (mode === 'replace') {
            localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(data.quizProgress));
          } else {
            const rawExisting = localStorage.getItem(QUIZ_STORAGE_KEY);
            let existing: Record<string, unknown> | null = null;
            if (rawExisting) {
              try {
                existing = JSON.parse(rawExisting) as Record<string, unknown>;
              } catch {
                existing = null;
              }
            }
            const existingAnswered = Array.isArray(existing?.answeredIds)
              ? (existing.answeredIds as string[]).filter((x) => typeof x === 'string')
              : [];
            const existingCorrect = Array.isArray(existing?.correctIds)
              ? (existing.correctIds as string[]).filter((x) => typeof x === 'string')
              : [];
            const existingBadges = Array.isArray(existing?.unlockedBadgeIds)
              ? (existing.unlockedBadgeIds as string[]).filter((x) => typeof x === 'string')
              : [];
            const mergedQuiz = {
              answeredIds: Array.from(
                new Set([...existingAnswered, ...data.quizProgress.answeredIds])
              ),
              correctIds: Array.from(
                new Set([...existingCorrect, ...data.quizProgress.correctIds])
              ),
              currentStreak: Math.max(
                typeof existing?.currentStreak === 'number' ? existing.currentStreak : 0,
                data.quizProgress.currentStreak
              ),
              bestStreak: Math.max(
                typeof existing?.bestStreak === 'number' ? existing.bestStreak : 0,
                data.quizProgress.bestStreak
              ),
              unlockedBadgeIds: Array.from(
                new Set([...existingBadges, ...data.quizProgress.unlockedBadgeIds])
              ),
              lastPlayedIso:
                data.quizProgress.lastPlayedIso ??
                (typeof existing?.lastPlayedIso === 'string' ? existing.lastPlayedIso : null),
            };
            localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(mergedQuiz));
          }
        } catch {
          // ignore storage failure
        }
      }

      syncCollectionAndProgress(
        nextSavedIds,
        nextVisitedStops,
        unlocked.completedTrailIds,
        nextBadges
      );
    },
    [syncCollectionAndProgress]
  );

  const stopNarration = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpokenCaption(null);
  }, []);

  const speakNarration = useCallback(
    (text: string, langOverride?: MuseumLanguage) => {
      const targetLang = langOverride ?? language;
      setSpokenCaption(text);
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsSpeaking(true);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang =
        targetLang === 'fr'
          ? 'fr-FR'
          : targetLang === 'es'
          ? 'es-ES'
          : targetLang === 'ar'
          ? 'ar-SA'
          : 'en-GB';
      utter.rate = 0.96;
      utter.onend = () => {
        setIsSpeaking(false);
      };
      utter.onerror = () => {
        setIsSpeaking(false);
      };
      setIsSpeaking(true);
      window.speechSynthesis.speak(utter);
    },
    [language]
  );

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return (
    <MuseumExperienceContext.Provider
      value={{
        language,
        setLanguage,
        textDir,
        savedArtefactIds,
        viewedDossierArtefactIds,
        markArtefactDossierViewed,
        markArtefactsDossierViewedBatch,
        toggleSaveArtefact,
        savedNotes,
        setArtefactNote,
        flushArtefactNoteSync,
        authReady,
        visitorUser,
        cloudSyncStatus,
        cloudSyncError,
        signInVisitor,
        signOutVisitor,
        evidenceLayerMode,
        setEvidenceLayerMode,
        vrMode,
        setVrMode,
        highContrast,
        setHighContrast,
        textScale,
        setTextScale,
        isSpeaking,
        spokenCaption,
        speakNarration,
        stopNarration,
        visitedGalleryIds,
        markGalleryVisited,
        visitedStopIds,
        completedTrailIds,
        earnedBadgeIds,
        recordTrailStopVisited,
        collectionDrawerOpen,
        setCollectionDrawerOpen,
        exhibitionModalOpen,
        setExhibitionModalOpen,
        importLocalBackupSnapshot,
      }}
    >
      {children}
    </MuseumExperienceContext.Provider>
  );
}

export function useMuseumExperience() {
  const ctx = useContext(MuseumExperienceContext);
  if (!ctx) {
    throw new Error('useMuseumExperience must be used inside MuseumExperienceProvider');
  }
  return ctx;
}
