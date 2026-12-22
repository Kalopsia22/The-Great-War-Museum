import type { ArtefactRecord } from '../data/types';

export type RelicCollectStatus = 'locked' | 'collectable' | 'collected';

export interface CollectibleSummary {
  totalArtefacts: number;
  unlockedCount: number;
  collectedCount: number;
  lockedCount: number;
  unlockedPercent: number;
  collectedPercent: number;
}

export function getRelicCollectStatus(
  artefactId: string,
  viewedDossierArtefactIds: readonly string[],
  savedArtefactIds: readonly string[]
): RelicCollectStatus {
  if (savedArtefactIds.includes(artefactId)) return 'collected';
  if (viewedDossierArtefactIds.includes(artefactId)) return 'collectable';
  return 'locked';
}

export function canCollectRelic(
  artefactId: string,
  viewedDossierArtefactIds: readonly string[],
  savedArtefactIds: readonly string[]
): boolean {
  return (
    savedArtefactIds.includes(artefactId) ||
    viewedDossierArtefactIds.includes(artefactId)
  );
}

export function mergeViewedDossierIds(
  existingIds: readonly string[],
  newIds: readonly string[]
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of [...existingIds, ...newIds]) {
    if (typeof id === 'string' && id.trim().length > 0 && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function resolveArtefactIdsForBattle(
  battleId: string,
  artefacts: readonly ArtefactRecord[]
): string[] {
  return artefacts
    .filter((a) => a.relatedBattleIds.includes(battleId))
    .map((a) => a.id);
}

export function resolveArtefactIdsForEvent(
  eventId: string,
  artefacts: readonly ArtefactRecord[]
): string[] {
  return artefacts
    .filter((a) => a.relatedEventIds.includes(eventId))
    .map((a) => a.id);
}

export function computeCollectibleSummary(
  artefacts: readonly ArtefactRecord[],
  viewedDossierArtefactIds: readonly string[],
  savedArtefactIds: readonly string[]
): CollectibleSummary {
  const totalArtefacts = artefacts.length;
  let unlockedCount = 0;
  let collectedCount = 0;

  for (const art of artefacts) {
    const status = getRelicCollectStatus(art.id, viewedDossierArtefactIds, savedArtefactIds);
    if (status === 'collected') {
      collectedCount += 1;
      unlockedCount += 1;
    } else if (status === 'collectable') {
      unlockedCount += 1;
    }
  }

  const lockedCount = Math.max(0, totalArtefacts - unlockedCount);
  const unlockedPercent = totalArtefacts > 0 ? Math.round((unlockedCount / totalArtefacts) * 100) : 0;
  const collectedPercent = totalArtefacts > 0 ? Math.round((collectedCount / totalArtefacts) * 100) : 0;

  return {
    totalArtefacts,
    unlockedCount,
    collectedCount,
    lockedCount,
    unlockedPercent,
    collectedPercent,
  };
}
