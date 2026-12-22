import type { ExhibitionMilestone } from '../data/exhibitionTimelines';

export function filterMilestonesByTrack<TTrack extends string>(
  milestones: readonly ExhibitionMilestone<TTrack>[],
  track: TTrack
): ExhibitionMilestone<TTrack>[] {
  if (track === 'all') {
    return [...milestones];
  }
  return milestones.filter((m) => m.track === track);
}

export function resolveActiveMilestone<TTrack extends string>(
  filtered: readonly ExhibitionMilestone<TTrack>[],
  selectedId: string
): ExhibitionMilestone<TTrack> | undefined {
  return filtered.find((m) => m.id === selectedId) ?? filtered[0];
}

export function stepMilestoneId<TTrack extends string>(
  filtered: readonly ExhibitionMilestone<TTrack>[],
  currentId: string,
  delta: number
): string | undefined {
  if (filtered.length === 0) return undefined;
  const currentIndex = Math.max(
    0,
    filtered.findIndex((m) => m.id === currentId)
  );
  const nextIndex = (currentIndex + delta + filtered.length) % filtered.length;
  return filtered[nextIndex]?.id;
}

export function getMilestoneYearSpan<TTrack extends string>(
  milestones: readonly ExhibitionMilestone<TTrack>[]
): { startYear: number; endYear: number; count: number } {
  if (milestones.length === 0) {
    return { startYear: 0, endYear: 0, count: 0 };
  }
  let startYear = milestones[0].year;
  let endYear = milestones[0].year;
  for (const m of milestones) {
    if (m.year < startYear) startYear = m.year;
    if (m.year > endYear) endYear = m.year;
  }
  return { startYear, endYear, count: milestones.length };
}
