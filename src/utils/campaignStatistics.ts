import {
  CAMPAIGN_STATISTICS,
  GLOBAL_WAR_SUMMARIES,
  type CampaignStatisticRecord,
  type GlobalWarSummary,
} from '../data/campaignStats';

export type WarFilterMode = 'all' | 'ww1' | 'ww2';
export type CampaignSortKey = 'chronological' | 'casualties' | 'troops' | 'dead' | 'rate';

export interface CampaignFilterOptions {
  war: WarFilterMode;
  theatre: string;
  search?: string;
}

export interface CampaignAggregateTotals {
  campaignCount: number;
  ww1Count: number;
  ww2Count: number;
  totalTroops: number;
  troopsSideA: number;
  troopsSideB: number;
  totalMilitaryCasualties: number;
  casualtiesSideA: number;
  casualtiesSideB: number;
  totalMilitaryDead: number;
  totalWoundedAndCaptured: number;
  totalCivilianDead: number;
  combinedFatalities: number;
  averageCasualtyRatePct: number;
}

export interface TheatreBreakdownItem {
  theatre: string;
  campaignCount: number;
  totalTroops: number;
  totalCasualties: number;
  militaryDead: number;
  civilianDead: number;
  ww1Count: number;
  ww2Count: number;
}

export function getTotalTroops(record: CampaignStatisticRecord): number {
  return record.troopsSideA + record.troopsSideB;
}

export function getTotalMilitaryCasualties(record: CampaignStatisticRecord): number {
  return record.casualtiesSideA + record.casualtiesSideB;
}

export function computeCasualtyRatePct(record: CampaignStatisticRecord): number {
  const troops = getTotalTroops(record);
  if (troops <= 0) return 0;
  const raw = (getTotalMilitaryCasualties(record) / troops) * 100;
  // Cap display rate at 100% only if reporting windows overlap in long attrition battles
  return Math.min(100, Math.round(raw * 10) / 10);
}

export function filterCampaignStats(
  records: readonly CampaignStatisticRecord[],
  options: CampaignFilterOptions
): CampaignStatisticRecord[] {
  const q = (options.search ?? '').trim().toLowerCase();
  return records.filter((rec) => {
    if (options.war !== 'all' && rec.period !== options.war) return false;
    if (options.theatre !== 'all' && rec.theatre !== options.theatre) return false;
    if (q) {
      const hay = `${rec.title} ${rec.shortLabel} ${rec.theatre} ${rec.sideALabel} ${rec.sideBLabel} ${rec.dateRange}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function sortCampaignStats(
  records: readonly CampaignStatisticRecord[],
  sortBy: CampaignSortKey
): CampaignStatisticRecord[] {
  const copy = [...records];
  switch (sortBy) {
    case 'casualties':
      return copy.sort((a, b) => getTotalMilitaryCasualties(b) - getTotalMilitaryCasualties(a));
    case 'troops':
      return copy.sort((a, b) => getTotalTroops(b) - getTotalTroops(a));
    case 'dead':
      return copy.sort(
        (a, b) => b.militaryDead + b.civilianDead - (a.militaryDead + a.civilianDead)
      );
    case 'rate':
      return copy.sort((a, b) => computeCasualtyRatePct(b) - computeCasualtyRatePct(a));
    case 'chronological':
    default:
      return copy.sort((a, b) =>
        a.startYear !== b.startYear
          ? a.startYear - b.startYear
          : b.durationDays - a.durationDays
      );
  }
}

export function aggregateCampaignTotals(
  records: readonly CampaignStatisticRecord[]
): CampaignAggregateTotals {
  let ww1Count = 0;
  let ww2Count = 0;
  let troopsSideA = 0;
  let troopsSideB = 0;
  let casualtiesSideA = 0;
  let casualtiesSideB = 0;
  let totalMilitaryDead = 0;
  let totalWoundedAndCaptured = 0;
  let totalCivilianDead = 0;

  for (const r of records) {
    if (r.period === 'ww1') ww1Count += 1;
    else ww2Count += 1;
    troopsSideA += r.troopsSideA;
    troopsSideB += r.troopsSideB;
    casualtiesSideA += r.casualtiesSideA;
    casualtiesSideB += r.casualtiesSideB;
    totalMilitaryDead += r.militaryDead;
    totalWoundedAndCaptured += r.militaryWoundedAndCaptured;
    totalCivilianDead += r.civilianDead;
  }

  const totalTroops = troopsSideA + troopsSideB;
  const totalMilitaryCasualties = casualtiesSideA + casualtiesSideB;
  const combinedFatalities = totalMilitaryDead + totalCivilianDead;
  const averageCasualtyRatePct =
    totalTroops > 0
      ? Math.round(((totalMilitaryCasualties / totalTroops) * 100) * 10) / 10
      : 0;

  return {
    campaignCount: records.length,
    ww1Count,
    ww2Count,
    totalTroops,
    troopsSideA,
    troopsSideB,
    totalMilitaryCasualties,
    casualtiesSideA,
    casualtiesSideB,
    totalMilitaryDead,
    totalWoundedAndCaptured,
    totalCivilianDead,
    combinedFatalities,
    averageCasualtyRatePct,
  };
}

export function computeTheatreBreakdown(
  records: readonly CampaignStatisticRecord[]
): TheatreBreakdownItem[] {
  const map = new Map<string, TheatreBreakdownItem>();

  for (const r of records) {
    const existing = map.get(r.theatre) ?? {
      theatre: r.theatre,
      campaignCount: 0,
      totalTroops: 0,
      totalCasualties: 0,
      militaryDead: 0,
      civilianDead: 0,
      ww1Count: 0,
      ww2Count: 0,
    };
    existing.campaignCount += 1;
    existing.totalTroops += getTotalTroops(r);
    existing.totalCasualties += getTotalMilitaryCasualties(r);
    existing.militaryDead += r.militaryDead;
    existing.civilianDead += r.civilianDead;
    if (r.period === 'ww1') existing.ww1Count += 1;
    else existing.ww2Count += 1;
    map.set(r.theatre, existing);
  }

  return Array.from(map.values()).sort((a, b) => b.totalCasualties - a.totalCasualties);
}

export function getAvailableTheatres(records: readonly CampaignStatisticRecord[] = CAMPAIGN_STATISTICS): string[] {
  return Array.from(new Set(records.map((r) => r.theatre))).sort();
}

export function getWarSummary(period: 'ww1' | 'ww2'): GlobalWarSummary {
  const found = GLOBAL_WAR_SUMMARIES.find((w) => w.period === period);
  return found ?? GLOBAL_WAR_SUMMARIES[0];
}

export function formatCompactNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    const num = value / 1_000_000;
    return `${num >= 10 ? num.toFixed(1) : num.toFixed(2).replace(/\.?0+$/, '')}M`;
  }
  if (abs >= 1_000) {
    const num = value / 1_000;
    return `${num >= 100 ? Math.round(num) : Math.round(num * 10) / 10}K`;
  }
  return value.toLocaleString('en-US');
}

export function formatExactNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

/**
 * Computes clean human-readable axis ceiling and ticks (e.g. 0, 1M, 2M, 3M)
 * for SVG chart axes without external libraries.
 */
export function computeAxisTicks(maxValue: number, tickCount = 4): { ceiling: number; ticks: number[] } {
  const safeMax = Math.max(1, maxValue);
  const rawStep = safeMax / Math.max(1, tickCount);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;

  let niceNormalized = 10;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 2.5) niceNormalized = 2.5;
  else if (normalized <= 5) niceNormalized = 5;

  const step = niceNormalized * magnitude;
  const ceiling = Math.ceil(safeMax / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= ceiling + step * 0.001; v += step) {
    ticks.push(Math.round(v));
  }
  return { ceiling, ticks };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCampaignStatsCsv(records: readonly CampaignStatisticRecord[]): string {
  const headers = [
    'Campaign',
    'War',
    'Theatre',
    'Date Range',
    'Duration (Days)',
    'Allied / Entente Forces',
    'Opposing Forces',
    'Total Troops Engaged',
    'Allied / Entente Casualties',
    'Opposing Casualties',
    'Total Military Casualties',
    'Military Dead / Missing',
    'Wounded & Captured',
    'Civilian Dead (Recorded)',
    'Casualty Rate (%)',
    'Certainty',
    'Source ID',
  ];

  const rows = records.map((r) => [
    r.title,
    r.period === 'ww1' ? 'First World War (1914-1918)' : 'Second World War (1939-1945)',
    r.theatre,
    r.dateRange,
    r.durationDays,
    r.troopsSideA,
    r.troopsSideB,
    getTotalTroops(r),
    r.casualtiesSideA,
    r.casualtiesSideB,
    getTotalMilitaryCasualties(r),
    r.militaryDead,
    r.militaryWoundedAndCaptured,
    r.civilianDead,
    computeCasualtyRatePct(r),
    r.certainty,
    r.sourceId,
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export interface HeadToHeadPreset {
  id: string;
  label: string;
  battleIdA: string;
  battleIdB: string;
  subtitle: string;
}

export const HEAD_TO_HEAD_PRESETS: readonly HeadToHeadPreset[] = [
  {
    id: 'verdun-somme',
    label: 'Verdun vs. Somme',
    battleIdA: 'battle-verdun',
    battleIdB: 'battle-somme',
    subtitle: '1916 Western Front Attrition',
  },
  {
    id: 'stalingrad-kursk',
    label: 'Stalingrad vs. Kursk',
    battleIdA: 'battle-stalingrad',
    battleIdB: 'battle-kursk',
    subtitle: 'Eastern Front Turning Points',
  },
  {
    id: 'somme-stalingrad',
    label: 'Somme vs. Stalingrad',
    battleIdA: 'battle-somme',
    battleIdB: 'battle-stalingrad',
    subtitle: 'WWI vs. WWII Scale',
  },
  {
    id: 'normandy-bulge',
    label: 'Normandy vs. Ardennes',
    battleIdA: 'battle-normandy',
    battleIdB: 'battle-bulge',
    subtitle: '1944 Western Europe',
  },
];

export interface HeadToHeadMetricRow {
  key: 'troops' | 'casualties' | 'dead' | 'wounded' | 'civilian' | 'rate' | 'duration';
  label: string;
  valueA: number;
  valueB: number;
  unit: 'count' | 'percent' | 'days';
  higherSide: 'A' | 'B' | 'tie';
  deltaLabel: string;
  shareAPct: number;
  shareBPct: number;
  accentColor: string;
}

export interface HeadToHeadComparisonResult {
  campaignA: CampaignStatisticRecord;
  campaignB: CampaignStatisticRecord;
  metrics: HeadToHeadMetricRow[];
  troopsRatioLabel: string;
  casualtiesRatioLabel: string;
  casualtyRateDeltaPts: number;
}

function formatRatioDelta(
  valueA: number,
  valueB: number,
  unit: 'count' | 'percent' | 'days'
): string {
  if (valueA === valueB) return 'Equal';
  const high = Math.max(valueA, valueB);
  const low = Math.min(valueA, valueB);
  if (unit === 'percent') {
    const diff = Math.round((high - low) * 10) / 10;
    return `+${diff.toFixed(1)} pts`;
  }
  if (unit === 'days') {
    return `+${Math.round(high - low)} days`;
  }
  if (low === 0) {
    return `${formatCompactNumber(high)} vs. 0`;
  }
  const ratio = high / low;
  if (ratio >= 1.15) {
    return `${ratio.toFixed(ratio >= 10 ? 0 : 2)}× higher`;
  }
  return `+${formatCompactNumber(high - low)}`;
}

function buildMetricRow(
  key: HeadToHeadMetricRow['key'],
  label: string,
  valueA: number,
  valueB: number,
  unit: HeadToHeadMetricRow['unit'],
  accentColor: string
): HeadToHeadMetricRow {
  const maxVal = Math.max(1, valueA, valueB);
  const higherSide: 'A' | 'B' | 'tie' = valueA > valueB ? 'A' : valueB > valueA ? 'B' : 'tie';
  return {
    key,
    label,
    valueA,
    valueB,
    unit,
    higherSide,
    deltaLabel: formatRatioDelta(valueA, valueB, unit),
    shareAPct: Math.round((valueA / maxVal) * 1000) / 10,
    shareBPct: Math.round((valueB / maxVal) * 1000) / 10,
    accentColor,
  };
}

export function computeHeadToHeadComparison(
  campaignA: CampaignStatisticRecord,
  campaignB: CampaignStatisticRecord
): HeadToHeadComparisonResult {
  const troopsA = getTotalTroops(campaignA);
  const troopsB = getTotalTroops(campaignB);
  const casA = getTotalMilitaryCasualties(campaignA);
  const casB = getTotalMilitaryCasualties(campaignB);
  const rateA = computeCasualtyRatePct(campaignA);
  const rateB = computeCasualtyRatePct(campaignB);

  const metrics: HeadToHeadMetricRow[] = [
    buildMetricRow('troops', 'Total Troops Engaged', troopsA, troopsB, 'count', '#C9A769'),
    buildMetricRow('casualties', 'Military Casualties', casA, casB, 'count', '#B64E4A'),
    buildMetricRow('dead', 'Military Dead / Missing', campaignA.militaryDead, campaignB.militaryDead, 'count', '#DF948F'),
    buildMetricRow(
      'wounded',
      'Wounded & Captured',
      campaignA.militaryWoundedAndCaptured,
      campaignB.militaryWoundedAndCaptured,
      'count',
      '#9E8B70'
    ),
    buildMetricRow(
      'civilian',
      'Civilian Fatalities',
      campaignA.civilianDead,
      campaignB.civilianDead,
      'count',
      '#CF7A63'
    ),
    buildMetricRow('rate', 'Casualty Rate (%)', rateA, rateB, 'percent', '#DFC48D'),
    buildMetricRow('duration', 'Campaign Duration', campaignA.durationDays, campaignB.durationDays, 'days', '#6F879D'),
  ];

  const troopsRatioLabel = formatRatioDelta(troopsA, troopsB, 'count');
  const casualtiesRatioLabel = formatRatioDelta(casA, casB, 'count');
  const casualtyRateDeltaPts = Math.round((rateA - rateB) * 10) / 10;

  return {
    campaignA,
    campaignB,
    metrics,
    troopsRatioLabel,
    casualtiesRatioLabel,
    casualtyRateDeltaPts,
  };
}

