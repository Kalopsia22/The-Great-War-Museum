import type { ArtefactRecord } from '../data/types';

export interface ChamberTimelineTick {
  year: number;
  isMajor: boolean;
  isWithinSpan: boolean;
  isFocal: boolean;
}

export interface ChamberTimelineRuler {
  minYear: number;
  maxYear: number;
  startYear: number;
  endYear: number;
  displayYear: string;
  eraLabel: string;
  ticks: ChamberTimelineTick[];
}

export interface ChamberOriginProjection {
  regionLabel: string;
  normX: number; // 0..1 on stylized dot-matrix world map
  normY: number; // 0..1 on stylized dot-matrix world map
}

export interface ChamberStudioTheme {
  id: 'cream-sandstone' | 'terracotta-blush';
  baseHex: string;
  bandLightHex: string;
  bandDarkHex: string;
  floorHex: string;
  pedestalHex: string;
  isDarkBackdrop: boolean;
  inkHex: string;
  subInkHex: string;
}

export const CHAMBER_FACTS_INTERSTITIAL: readonly {
  title: string;
  detail: string;
  code: string;
}[] = [
  {
    code: 'IWM-CONSERVATION-01',
    title: 'Preserving manganese steel & chalk-trench leather',
    detail:
      'Hadfield manganese helmets and leather chinstraps undergo micro-climate humidity stabilization so field paint and salt crusts never flake during study.',
  },
  {
    code: 'SIG-ARCHIVE-02',
    title: 'Documenting cipher wiring without erasure',
    detail:
      'Every Enigma M3 brass rotor notch and baker-board stencil is photographed under raking spectral light before 3D photogrammetric reconstruction.',
  },
  {
    code: 'CARTOGRAPHY-03',
    title: 'Linen-backed trench & maritime charts',
    detail:
      'First and Second World War barrage maps and Admiralty escort logs preserve handwritten grid bearings in ink alongside contour relief lines.',
  },
  {
    code: 'MEMORIAL-SANCTUARY-04',
    title: 'Digital surrogates protect fragile originals',
    detail:
      'Full 360-degree technical models let visitors examine multi-layered construction internals while keeping physical museum specimens in temperature-controlled vaults.',
  },
] as const;

export function computeChamberTimelineRuler(yearLabel: string): ChamberTimelineRuler {
  const minYear = 1900;
  const maxYear = 1948;
  const matches = yearLabel.match(/\b(19\d{2})\b/g) ?? [];
  const parsed = matches.map((y) => Number.parseInt(y, 10)).filter((n) => Number.isFinite(n));
  const rawStart = parsed.length > 0 ? Math.min(...parsed) : 1916;
  const rawEnd = parsed.length > 1 ? Math.max(...parsed) : rawStart;

  const startYear = Math.max(minYear, Math.min(maxYear, rawStart));
  const endYear = Math.max(startYear, Math.min(maxYear, rawEnd));
  const focalYear = Math.round((startYear + endYear) / 2);

  let eraLabel = 'First World War Archive (1914–1918)';
  if (startYear >= 1939 || endYear >= 1939) {
    eraLabel = startYear <= 1918 ? 'Cross-Conflict Archive (1914–1945)' : 'Second World War Archive (1939–1945)';
  } else if (startYear >= 1919 && endYear <= 1938) {
    eraLabel = 'Interwar & Diplomacy Era (1919–1938)';
  } else if (endYear < 1914) {
    eraLabel = 'Pre-War Origins (1900–1914)';
  }

  const ticks: ChamberTimelineTick[] = [];
  for (let year = minYear; year <= maxYear; year += 2) {
    ticks.push({
      year,
      isMajor: year % 10 === 0 || year === 1914 || year === 1918 || year === 1939 || year === 1945,
      isWithinSpan: year >= startYear - 1 && year <= endYear + 1,
      isFocal: Math.abs(year - focalYear) <= 1,
    });
  }

  return {
    minYear,
    maxYear,
    startYear,
    endYear,
    displayYear: yearLabel,
    eraLabel,
    ticks,
  };
}

const REGION_PROJECTIONS: ReadonlyArray<{
  pattern: RegExp;
  regionLabel: string;
  normX: number;
  normY: number;
}> = [
  { pattern: /normandy|calvados|france|verdun|marne|somme|paris|lorraine|flanders|ypres|belgium|cambrai|amiens/i, regionLabel: 'Western Europe · France & Flanders', normX: 0.495, normY: 0.305 },
  { pattern: /united kingdom|britain|england|bletchley|scotland|glasgow|london|dover|kent|canada/i, regionLabel: 'North Atlantic · British Isles', normX: 0.468, normY: 0.275 },
  { pattern: /germany|berlin|prussia|kriegsmarine/i, regionLabel: 'Central Europe · Germany', normX: 0.525, normY: 0.29 },
  { pattern: /geneva|switzerland/i, regionLabel: 'Central Europe · Geneva, Switzerland', normX: 0.512, normY: 0.322 },
  { pattern: /italy|isonzo|alps|caporetto|piave/i, regionLabel: 'Southern Europe · Julian Alps & Italy', normX: 0.528, normY: 0.335 },
  { pattern: /gallipoli|dardanelles|anzac|aegean/i, regionLabel: 'Eastern Mediterranean · Gallipoli', normX: 0.574, normY: 0.362 },
  { pattern: /stalingrad|volga|kursk|soviet|eastern front|don bend/i, regionLabel: 'Eastern Europe · Volga & Steppe', normX: 0.625, normY: 0.285 },
  { pattern: /egypt|alamein|western desert|qattara|north africa/i, regionLabel: 'North Africa · El Alamein', normX: 0.582, normY: 0.425 },
  { pattern: /atlantic|north sea|jutland|skagerrak|convoy/i, regionLabel: 'North Atlantic Sea Lanes', normX: 0.395, normY: 0.295 },
  { pattern: /pacific|midway|united states/i, regionLabel: 'Pacific & Transatlantic Route', normX: 0.215, normY: 0.36 },
];

export function projectOriginCoordinates(
  origin: string,
  originalLocation?: string
): ChamberOriginProjection {
  const haystack = `${origin} ${originalLocation ?? ''}`;
  for (const entry of REGION_PROJECTIONS) {
    if (entry.pattern.test(haystack)) {
      return {
        regionLabel: entry.regionLabel,
        normX: entry.normX,
        normY: entry.normY,
      };
    }
  }
  return {
    regionLabel: origin || 'European Archival Collection',
    normX: 0.5,
    normY: 0.31,
  };
}

export function extractArtefactKeywords(artefact: ArtefactRecord): string[] {
  const raw: string[] = [];
  if (artefact.period === 'ww1') raw.push('1914–1918 First World War');
  else if (artefact.period === 'ww2') raw.push('1939–1945 Second World War');
  else if (artefact.period === 'interwar') raw.push('Interwar Era');
  else raw.push('Aftermath');

  raw.push(artefact.category);

  const originPrimary = artefact.origin.split(/[/(]/)[0]?.trim();
  if (originPrimary) raw.push(originPrimary);

  const materialChunks = artefact.materials
    .split(',')
    .map((m) => m.replace(/\(.*?\)/g, '').trim())
    .filter((m) => m.length >= 4 && m.length <= 36);
  for (const chunk of materialChunks.slice(0, 3)) {
    raw.push(chunk.charAt(0).toUpperCase() + chunk.slice(1));
  }

  if (artefact.model3DType !== 'none') {
    raw.push('360° Technical Model');
  } else {
    raw.push('Archival Plate Study');
  }

  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const tag of raw) {
    const key = tag.toLowerCase();
    if (!seen.has(key) && tag.length > 1) {
      seen.add(key);
      deduped.push(tag);
    }
    if (deduped.length >= 7) break;
  }
  return deduped;
}

export function pickSimilarArtefacts(
  artefact: ArtefactRecord,
  pool: readonly ArtefactRecord[],
  count = 3
): ArtefactRecord[] {
  const candidates = pool.filter((item) => item.id !== artefact.id);
  const scored = candidates.map((item, idx) => {
    let score = 0;
    if (item.period === artefact.period) score += 4;
    if (item.model3DType !== 'none') score += 3;
    if (item.galleryId === artefact.galleryId) score += 2;
    if (item.category === artefact.category) score += 2;
    const sharedBattles = item.relatedBattleIds.filter((b) =>
      artefact.relatedBattleIds.includes(b)
    ).length;
    score += sharedBattles * 2;
    return { item, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored.slice(0, Math.max(0, count)).map((entry) => entry.item);
}

const CREAM_SANDSTONE_THEME: ChamberStudioTheme = {
  id: 'cream-sandstone',
  baseHex: '#EBE6DC',
  bandLightHex: '#F3EFE6',
  bandDarkHex: '#DDD6C9',
  floorHex: '#EFECE3',
  pedestalHex: '#ECE6DB',
  isDarkBackdrop: false,
  inkHex: '#1B1D21',
  subInkHex: '#4E4A44',
};

const TERRACOTTA_BLUSH_THEME: ChamberStudioTheme = {
  id: 'terracotta-blush',
  baseHex: '#A66E57',
  bandLightHex: '#B87F67',
  bandDarkHex: '#8D5843',
  floorHex: '#EDE6DB',
  pedestalHex: '#9E6851',
  isDarkBackdrop: true,
  inkHex: '#FAF8F4',
  subInkHex: '#F0E4D8',
};

export function resolveChamberStudioTheme(
  artefact: ArtefactRecord | undefined,
  pool?: readonly ArtefactRecord[]
): ChamberStudioTheme {
  if (!artefact) return CREAM_SANDSTONE_THEME;
  const idx = pool ? pool.findIndex((item) => item.id === artefact.id) : -1;
  if (idx >= 0) {
    return idx % 2 === 0 ? CREAM_SANDSTONE_THEME : TERRACOTTA_BLUSH_THEME;
  }
  return artefact.period === 'ww2' ? TERRACOTTA_BLUSH_THEME : CREAM_SANDSTONE_THEME;
}
