import type { ArchiveSearchResult } from './archiveEngine';
import { BATTLE_MAP } from '../data/battles';
import { ARTEFACTS, TECHNOLOGIES } from '../data/museumAndArchive';
import { TIMELINE_EVENTS } from '../data/timelineAndPeople';
import { MEDAL_CATALOG } from '../data/medalsAndDecorations';

export type SearchEraFilter = 'all' | 'ww1' | 'interwar' | 'ww2';

export interface SearchCrossRef {
  label: string;
  route: string;
  kind: 'museum' | 'atlas' | 'battle' | 'timeline' | 'document' | 'archive';
}

export function extractYearFromDate(dateLabel: string): number | null {
  const match = dateLabel.match(/\b(18|19|20)\d{2}\b/);
  if (!match) return null;
  const year = Number(match[0]);
  return Number.isFinite(year) ? year : null;
}

export function classifyEra(dateLabel: string): SearchEraFilter {
  const y = extractYearFromDate(dateLabel);
  if (y === null) return 'all';
  if (y >= 1914 && y <= 1918) return 'ww1';
  if (y >= 1919 && y <= 1938) return 'interwar';
  if (y >= 1939 && y <= 1945) return 'ww2';
  if (y < 1914) return 'ww1';
  return 'ww2';
}

export function resolveCrossRefsForResult(item: ArchiveSearchResult): SearchCrossRef[] {
  const refs: SearchCrossRef[] = [];
  const pushUnique = (ref: SearchCrossRef) => {
    if (refs.length >= 3) return;
    if (!refs.some((r) => r.route === ref.route)) {
      refs.push(ref);
    }
  };

  if (item.entityType === 'Battle') {
    const battle = BATTLE_MAP[item.id];
    if (battle) {
      pushUnique({
        label: `Atlas ${battle.startYear}`,
        route: `/atlas?year=${battle.startYear}&lat=${battle.coordinates[1]}&lng=${battle.coordinates[0]}`,
        kind: 'atlas',
      });
      pushUnique({
        label: battle.period === 'ww1' ? 'WWI Battle Hall' : 'WWII Battle Hall',
        route: `/museum?room=${battle.period === 'ww1' ? 'room_ww1_battles' : 'room_ww2_battles'}&autostart=1`,
        kind: 'museum',
      });
      if (battle.relatedEventIds[0]) {
        pushUnique({
          label: 'Timeline',
          route: `/timeline?event=${encodeURIComponent(battle.relatedEventIds[0])}`,
          kind: 'timeline',
        });
      }
    }
    return refs;
  }

  if (item.entityType === 'Timeline Event') {
    const ev = TIMELINE_EVENTS.find((e) => e.id === item.id);
    if (ev) {
      pushUnique({
        label: `Atlas ${ev.year}`,
        route: `/atlas?focus=${encodeURIComponent(ev.id)}&year=${ev.year}`,
        kind: 'atlas',
      });
      if (ev.relatedBattleId) {
        pushUnique({
          label: 'Battle Dossier',
          route: `/battles/${encodeURIComponent(ev.relatedBattleId)}`,
          kind: 'battle',
        });
      } else {
        pushUnique({
          label: ev.period === 'ww1' ? 'WWI Room' : 'WWII Room',
          route: `/museum?room=${ev.period === 'ww1' ? 'room_ww1_battles' : 'room_ww2_battles'}&autostart=1`,
          kind: 'museum',
        });
      }
    }
    return refs;
  }

  if (item.entityType === 'Artefact') {
    const art = ARTEFACTS.find((a) => a.id === item.id);
    if (art) {
      pushUnique({
        label: '3D Study Chamber',
        route: `/museum?view=chamber&autostart=1&artefact=${encodeURIComponent(art.id)}`,
        kind: 'museum',
      });
      if (art.relatedBattleIds[0]) {
        pushUnique({
          label: 'Linked Battle',
          route: `/battles/${encodeURIComponent(art.relatedBattleIds[0])}`,
          kind: 'battle',
        });
      }
      const yr = extractYearFromDate(art.yearLabel);
      if (yr) {
        const clamped = Math.min(1945, Math.max(1914, yr));
        pushUnique({
          label: `Atlas ${clamped}`,
          route: `/atlas?year=${clamped}`,
          kind: 'atlas',
        });
      }
    }
    return refs;
  }

  if (item.entityType === 'Technology') {
    const tech = TECHNOLOGIES.find((t) => t.id === item.id);
    if (tech) {
      const clamped = Math.min(1945, Math.max(1914, tech.introducedYear));
      pushUnique({
        label: `Atlas ${clamped}`,
        route: `/atlas?year=${clamped}`,
        kind: 'atlas',
      });
      if (tech.relatedBattleIds[0]) {
        pushUnique({
          label: 'Deployment Battle',
          route: `/battles/${encodeURIComponent(tech.relatedBattleIds[0])}`,
          kind: 'battle',
        });
      }
      pushUnique({
        label: tech.category.toLowerCase().includes('air') || tech.name.toLowerCase().includes('spitfire')
          ? 'Aviation Wing'
          : '3D Museum',
        route: tech.category.toLowerCase().includes('air') || tech.name.toLowerCase().includes('spitfire')
          ? '/museum?room=wing_aviation&autostart=1'
          : '/museum?view=amphitheatre&autostart=1',
        kind: 'museum',
      });
    }
    return refs;
  }

  if (item.entityType === 'Medal') {
    const medal = MEDAL_CATALOG.find((m) => m.id === item.id);
    const linkedBattleId = medal?.recipients.find((r) => r.battleId)?.battleId;
    if (linkedBattleId) {
      pushUnique({
        label: 'Recipient Battle',
        route: `/battles/${encodeURIComponent(linkedBattleId)}`,
        kind: 'battle',
      });
    }
    pushUnique({
      label: 'People Directory',
      route: '/people',
      kind: 'archive',
    });
    return refs;
  }

  const yr = extractYearFromDate(item.date);
  if (yr && yr >= 1914 && yr <= 1945) {
    pushUnique({
      label: `Atlas ${yr}`,
      route: `/atlas?year=${yr}`,
      kind: 'atlas',
    });
  }
  pushUnique({
    label: 'Atlas Wing',
    route: '/museum?room=wing_atlas&autostart=1',
    kind: 'museum',
  });
  return refs;
}

export function filterAndCountSearchResults(
  results: ArchiveSearchResult[],
  entityFilter: string,
  eraFilter: SearchEraFilter
): {
  filtered: ArchiveSearchResult[];
  entityCounts: Record<string, number>;
} {
  const eraMatched =
    eraFilter === 'all'
      ? results
      : results.filter((item) => {
          const itemEra = classifyEra(item.date);
          return itemEra === 'all' || itemEra === eraFilter;
        });

  const entityCounts: Record<string, number> = { All: eraMatched.length };
  for (const item of eraMatched) {
    entityCounts[item.entityType] = (entityCounts[item.entityType] ?? 0) + 1;
  }

  const filtered =
    entityFilter === 'All'
      ? eraMatched
      : eraMatched.filter((item) => item.entityType === entityFilter);

  return { filtered, entityCounts };
}
