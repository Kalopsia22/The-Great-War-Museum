import type { MedalDecoration, RibbonStripe } from '../data/medalsAndDecorations';

export type MedalEraFilter = 'all' | 'ww1' | 'ww2';
export type MedalTierFilter = 'all' | 'gallantry' | 'distinguished' | 'service';
export type MedalSortOption = 'precedence' | 'founded' | 'name';

export interface MedalFilterState {
  era: MedalEraFilter;
  tier: MedalTierFilter;
  nation: string;
  query: string;
  sortBy: MedalSortOption;
}

/**
 * Generates a crisp multi-stripe linear-gradient CSS background matching the
 * exact stripe widths and orientation (vertical or diagonal) of a medal ribbon.
 */
export function buildRibbonGradientCss(
  stripes: readonly RibbonStripe[],
  orientation: 'vertical' | 'diagonal' = 'vertical'
): string {
  if (!stripes.length) {
    return 'linear-gradient(90deg, #5A1E28 0%, #5A1E28 100%)';
  }
  const total = stripes.reduce((sum, s) => sum + Math.max(0, s.widthPct), 0) || 100;
  let cursor = 0;
  const stops: string[] = [];
  for (const s of stripes) {
    const start = Number(((cursor / total) * 100).toFixed(2));
    cursor += Math.max(0, s.widthPct);
    const end = Number(((cursor / total) * 100).toFixed(2));
    stops.push(`${s.color} ${start}%`, `${s.color} ${end}%`);
  }
  const angle = orientation === 'diagonal' ? '135deg' : '90deg';
  return `linear-gradient(${angle}, ${stops.join(', ')})`;
}

/**
 * Filters and sorts medals cleanly across era, tier, nation, and search query
 * matching medal title, nation, motto, or recipient histories.
 */
export function filterAndSortMedals(
  medals: readonly MedalDecoration[],
  filter: MedalFilterState
): MedalDecoration[] {
  const q = filter.query.trim().toLowerCase();
  const filtered = medals.filter((m) => {
    if (filter.era !== 'all') {
      const matchesEra = m.era === 'both' || m.era === filter.era;
      if (!matchesEra) return false;
    }
    if (filter.tier !== 'all' && m.tier !== filter.tier) return false;
    if (filter.nation !== 'all' && m.nation !== filter.nation) return false;
    if (q) {
      const haystack = [
        m.name,
        m.shortCode,
        m.nation,
        m.alloy,
        m.summary,
        m.citation.motto,
        m.citation.standard,
        ...m.recipients.map((r) => `${r.name} ${r.unit} ${r.theater} ${r.citationExcerpt}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (filter.sortBy === 'founded') return a.foundedYear - b.foundedYear;
    if (filter.sortBy === 'name') return a.name.localeCompare(b.name);
    return a.precedenceRank - b.precedenceRank;
  });
  return sorted;
}

/**
 * Summarizes the catalog for quick museum tray readouts.
 */
export function summarizeMedalCatalog(medals: readonly MedalDecoration[]): {
  decorationCount: number;
  recipientCount: number;
  nationCount: number;
} {
  const nations = new Set<string>();
  let recipientCount = 0;
  for (const m of medals) {
    nations.add(m.nation);
    recipientCount += m.recipients.length;
  }
  return {
    decorationCount: medals.length,
    recipientCount,
    nationCount: nations.size,
  };
}
