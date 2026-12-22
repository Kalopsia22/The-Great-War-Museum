export const CLOUD_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const MAX_SAVED_ARTEFACTS = 100;
export const MAX_NOTE_LENGTH = 2000;
export const MAX_DISPLAY_NAME_LENGTH = 120;

export function isValidCloudIdentifier(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && CLOUD_ID_PATTERN.test(id);
}

export function sanitizeSavedArtefactIds(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (!isValidCloudIdentifier(id)) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= MAX_SAVED_ARTEFACTS) break;
  }
  return out;
}

export function sanitizeCuratorNoteText(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw.slice(0, MAX_NOTE_LENGTH);
}

export function sanitizeVisitorDisplayName(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return 'Museum Visitor';
  const trimmed = raw.trim();
  return (trimmed || 'Museum Visitor').slice(0, MAX_DISPLAY_NAME_LENGTH);
}

export function mergeCloudAndLocalCollection(
  cloudIds: readonly string[] | null,
  localIds: readonly string[],
  defaultSeedIds: readonly string[]
): { mergedIds: string[]; needsUpload: boolean } {
  const cleanCloud = cloudIds ? sanitizeSavedArtefactIds(cloudIds) : null;
  const cleanLocal = sanitizeSavedArtefactIds(localIds);

  if (!cleanCloud) {
    const seeded = cleanLocal.length > 0 ? cleanLocal : sanitizeSavedArtefactIds(defaultSeedIds);
    return { mergedIds: seeded, needsUpload: true };
  }

  const merged = sanitizeSavedArtefactIds([...cleanCloud, ...cleanLocal]);
  const needsUpload =
    merged.length !== cleanCloud.length || merged.some((id, idx) => id !== cleanCloud[idx]);
  return { mergedIds: merged, needsUpload };
}

export const MAX_TRACKED_PROGRESS_IDS = 100;

export function sanitizeProgressIds(ids: readonly string[]): string[] {
  return sanitizeSavedArtefactIds(ids).slice(0, MAX_TRACKED_PROGRESS_IDS);
}

export function mergeProgressIdLists(
  cloudIds: readonly string[] | null | undefined,
  localIds: readonly string[]
): { mergedIds: string[]; needsUpload: boolean } {
  const cleanCloud = Array.isArray(cloudIds) ? sanitizeProgressIds(cloudIds) : null;
  const cleanLocal = sanitizeProgressIds(localIds);

  if (!cleanCloud) {
    return { mergedIds: cleanLocal, needsUpload: cleanLocal.length > 0 };
  }

  const merged = sanitizeProgressIds([...cleanCloud, ...cleanLocal]);
  const needsUpload =
    merged.length !== cleanCloud.length || merged.some((id, idx) => id !== cleanCloud[idx]);
  return { mergedIds: merged, needsUpload };
}

export function mergeCloudAndLocalNotes(
  cloudNotes: Record<string, string>,
  localNotes: Record<string, string>
): { mergedNotes: Record<string, string>; notesToUpload: Record<string, string> } {
  const mergedNotes: Record<string, string> = {};
  const notesToUpload: Record<string, string> = {};

  for (const [id, text] of Object.entries(cloudNotes)) {
    if (!isValidCloudIdentifier(id)) continue;
    const clean = sanitizeCuratorNoteText(text);
    if (clean.trim().length > 0) {
      mergedNotes[id] = clean;
    }
  }

  for (const [id, text] of Object.entries(localNotes)) {
    if (!isValidCloudIdentifier(id)) continue;
    const clean = sanitizeCuratorNoteText(text);
    if (clean.trim().length === 0) continue;
    if (!(id in mergedNotes)) {
      mergedNotes[id] = clean;
      notesToUpload[id] = clean;
    }
  }

  return { mergedNotes, notesToUpload };
}
