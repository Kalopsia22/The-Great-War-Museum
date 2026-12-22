import type { ArtefactRecord, BattleRecord } from '../data/types';

export type ComparatorTab = 'artefacts' | 'battles';

/**
 * Extracts a representative integer year from strings like "1915–1918", "c. 1916", or "June 6 – August 1944".
 */
export function parseRepresentativeYear(dateText: string): number | null {
  const matches = dateText.match(/\b(18\d{2}|19\d{2}|20\d{2})\b/g);
  if (!matches || matches.length === 0) return null;
  return parseInt(matches[0], 10);
}

/**
 * Computes human-readable chronological delta between two archival date strings.
 */
export function computeYearSpanLabel(dateA: string, dateB: string): string {
  const yearA = parseRepresentativeYear(dateA);
  const yearB = parseRepresentativeYear(dateB);
  if (yearA === null || yearB === null) return 'Chronological pairing';
  const diff = Math.abs(yearB - yearA);
  if (diff === 0) return `Contemporaneous (${yearA})`;
  const earlier = yearA < yearB ? 'Left' : 'Right';
  return `${diff} yr${diff === 1 ? '' : 's'} apart · ${earlier} earlier`;
}

/**
 * Parses rough numeric totals from historical casualty / force strings
 * (e.g. "1,010,000+", "c. 700,000–750,000", "2.1 million").
 */
export function parseApproximateCount(text: string): number | null {
  if (!text) return null;
  const cleaned = text.replace(/,/g, '');
  const millionMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:million|m\b)/i);
  if (millionMatch) {
    return Math.round(parseFloat(millionMatch[1]) * 1_000_000);
  }
  const thousandMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:k\b|thousand)/i);
  if (thousandMatch) {
    return Math.round(parseFloat(thousandMatch[1]) * 1_000);
  }
  const numMatch = cleaned.match(/(\d{3,})/);
  if (numMatch) {
    return parseInt(numMatch[1], 10);
  }
  return null;
}

export interface BattleScaleComparison {
  label: string;
  leftText: string;
  rightText: string;
  leftNumeric: number | null;
  rightNumeric: number | null;
  leftPercent: number;
  rightPercent: number;
}

export function buildBattleScaleComparison(
  label: string,
  leftText: string,
  rightText: string
): BattleScaleComparison {
  const leftNumeric = parseApproximateCount(leftText);
  const rightNumeric = parseApproximateCount(rightText);
  const maxVal = Math.max(leftNumeric ?? 0, rightNumeric ?? 0, 0);

  return {
    label,
    leftText,
    rightText,
    leftNumeric,
    rightNumeric,
    leftPercent:
      maxVal > 0 && leftNumeric !== null ? Math.max(8, Math.round((leftNumeric / maxVal) * 100)) : 0,
    rightPercent:
      maxVal > 0 && rightNumeric !== null ? Math.max(8, Math.round((rightNumeric / maxVal) * 100)) : 0,
  };
}

export function pickDefaultComparatorArtefacts(
  artefacts: readonly ArtefactRecord[],
  preferredFirstId?: string | null
): [string, string] {
  if (artefacts.length === 0) return ['', ''];
  if (artefacts.length === 1) return [artefacts[0].id, artefacts[0].id];

  const first =
    (preferredFirstId && artefacts.find((a) => a.id === preferredFirstId)) ||
    artefacts.find((a) => a.id === 'art-brodie-helmet') ||
    artefacts[0];

  const oppositePeriod = first.period === 'ww1' ? 'ww2' : 'ww1';
  const second =
    artefacts.find((a) => a.id !== first.id && a.period === oppositePeriod && a.model3DType !== 'none') ||
    artefacts.find((a) => a.id !== first.id && a.period === oppositePeriod) ||
    artefacts.find((a) => a.id !== first.id) ||
    first;

  return [first.id, second.id];
}

export function pickDefaultComparatorBattles(
  battles: readonly BattleRecord[],
  preferredFirstId?: string | null
): [string, string] {
  if (battles.length === 0) return ['', ''];
  if (battles.length === 1) return [battles[0].id, battles[0].id];

  const first =
    (preferredFirstId && battles.find((b) => b.id === preferredFirstId)) ||
    battles.find((b) => b.id === 'battle-somme') ||
    battles[0];

  const oppositePeriod = first.period === 'ww1' ? 'ww2' : 'ww1';
  const second =
    battles.find((b) => b.id !== first.id && b.id === 'battle-normandy' && oppositePeriod === 'ww2') ||
    battles.find((b) => b.id !== first.id && b.period === oppositePeriod) ||
    battles.find((b) => b.id !== first.id) ||
    first;

  return [first.id, second.id];
}

export function formatEraBadge(period: 'ww1' | 'ww2'): string {
  return period === 'ww1' ? 'WWI · 1914–1918' : 'WWII · 1939–1945';
}
