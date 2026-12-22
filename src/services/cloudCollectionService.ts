import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  isValidCloudIdentifier,
  sanitizeCuratorNoteText,
  sanitizeProgressIds,
  sanitizeSavedArtefactIds,
  sanitizeVisitorDisplayName,
} from '../utils/collectionSyncValidation';

export interface CloudFolioSnapshot {
  hasUserDoc: boolean;
  savedArtefactIds: string[] | null;
  visitedStopIds: string[] | null;
  completedTrailIds: string[] | null;
  earnedBadgeIds: string[] | null;
  notes: Record<string, string>;
  existingNoteIds: Set<string>;
}

export async function loadVisitorCloudFolio(uid: string): Promise<CloudFolioSnapshot> {
  if (!isValidCloudIdentifier(uid)) {
    throw new Error('Invalid visitor identifier');
  }
  const userPath = `users/${uid}`;
  const notesPath = `users/${uid}/notes`;

  let hasUserDoc = false;
  let savedArtefactIds: string[] | null = null;
  let visitedStopIds: string[] | null = null;
  let completedTrailIds: string[] | null = null;
  let earnedBadgeIds: string[] | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      hasUserDoc = true;
      const data = snap.data();
      if (Array.isArray(data?.savedArtefactIds)) {
        savedArtefactIds = sanitizeSavedArtefactIds(
          data.savedArtefactIds.filter((item: unknown): item is string => typeof item === 'string')
        );
      }
      if (Array.isArray(data?.visitedStopIds)) {
        visitedStopIds = sanitizeProgressIds(
          data.visitedStopIds.filter((item: unknown): item is string => typeof item === 'string')
        );
      }
      if (Array.isArray(data?.completedTrailIds)) {
        completedTrailIds = sanitizeProgressIds(
          data.completedTrailIds.filter((item: unknown): item is string => typeof item === 'string')
        ).slice(0, 20);
      }
      if (Array.isArray(data?.earnedBadgeIds)) {
        earnedBadgeIds = sanitizeProgressIds(
          data.earnedBadgeIds.filter((item: unknown): item is string => typeof item === 'string')
        ).slice(0, 20);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const notes: Record<string, string> = {};
  const existingNoteIds = new Set<string>();
  try {
    const q = query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid), limit(50));
    const notesSnap = await getDocs(q);
    notesSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data?.artefactId === 'string' && typeof data?.text === 'string') {
        notes[data.artefactId] = sanitizeCuratorNoteText(data.text);
        existingNoteIds.add(docSnap.id);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, notesPath);
  }

  return {
    hasUserDoc,
    savedArtefactIds,
    visitedStopIds,
    completedTrailIds,
    earnedBadgeIds,
    notes,
    existingNoteIds,
  };
}

export async function saveVisitorCollection(
  uid: string,
  displayName: string | null | undefined,
  savedArtefactIds: readonly string[],
  hasExistingUserDoc: boolean,
  progress?: {
    visitedStopIds?: readonly string[];
    completedTrailIds?: readonly string[];
    earnedBadgeIds?: readonly string[];
  }
): Promise<boolean> {
  if (!isValidCloudIdentifier(uid)) return hasExistingUserDoc;
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  const cleanIds = sanitizeSavedArtefactIds(savedArtefactIds);
  const cleanName = sanitizeVisitorDisplayName(displayName);
  const cleanStops = progress?.visitedStopIds ? sanitizeProgressIds(progress.visitedStopIds) : undefined;
  const cleanTrails = progress?.completedTrailIds
    ? sanitizeProgressIds(progress.completedTrailIds).slice(0, 20)
    : undefined;
  const cleanBadges = progress?.earnedBadgeIds
    ? sanitizeProgressIds(progress.earnedBadgeIds).slice(0, 20)
    : undefined;

  const progressPayload = {
    ...(cleanStops !== undefined ? { visitedStopIds: cleanStops } : {}),
    ...(cleanTrails !== undefined ? { completedTrailIds: cleanTrails } : {}),
    ...(cleanBadges !== undefined ? { earnedBadgeIds: cleanBadges } : {}),
  };

  try {
    if (hasExistingUserDoc) {
      await updateDoc(userRef, {
        displayName: cleanName,
        savedArtefactIds: cleanIds,
        ...progressPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        ownerId: uid,
        displayName: cleanName,
        savedArtefactIds: cleanIds,
        ...progressPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, hasExistingUserDoc ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveVisitorArtefactNote(
  uid: string,
  artefactId: string,
  rawText: string,
  noteExists: boolean
): Promise<'saved' | 'deleted'> {
  if (!isValidCloudIdentifier(uid) || !isValidCloudIdentifier(artefactId)) {
    throw new Error('Invalid identifier for curatorial note');
  }
  const cleanText = sanitizeCuratorNoteText(rawText);
  const noteRef = doc(db, 'users', uid, 'notes', artefactId);
  const path = `users/${uid}/notes/${artefactId}`;

  if (cleanText.trim().length === 0) {
    if (!noteExists) return 'deleted';
    try {
      await deleteDoc(noteRef);
      return 'deleted';
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  try {
    if (noteExists) {
      await updateDoc(noteRef, {
        text: cleanText,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(noteRef, {
        ownerId: uid,
        artefactId,
        text: cleanText,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return 'saved';
  } catch (error) {
    handleFirestoreError(error, noteExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
