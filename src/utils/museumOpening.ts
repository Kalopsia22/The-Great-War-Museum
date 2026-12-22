import type { AtmospherePresetId } from './museumAtmosphere';
import { shouldShowEntranceOnBoot, type EntranceBootParams } from './museumNavigation';

export type OpeningStage = 'loading' | 'arrival' | 'prologue' | 'dissolve' | 'complete';

export type LoaderGlyphId = 'helmet' | 'compass' | 'dispatch' | 'laurel';

export type PrologueEngravingId = 'olive-tree' | 'archival-frame' | 'theatre-atlas';

export type SpatialDossierTabId = 'holdings' | 'trench' | 'radio';

export interface ArrivalPillarSpec {
  metric: string;
  label: string;
  detail: string;
}

export interface PrologueBeatSpec {
  id: 'testimony' | 'stewardship' | 'convergence';
  index: number;
  chapterNumeral: string;
  eyebrow: string;
  headline: string;
  headlineLead: string;
  headlineEmphasis: string;
  subline: string;
  archivalExcerpt: string;
  archivalAttribution: string;
  engraving: PrologueEngravingId;
  durationMs: number;
}

export interface OpeningCloudPalette {
  zenithColor: string;
  midSkyColor: string;
  horizonColor: string;
  cloudCoreRgba: string;
  cloudEdgeRgba: string;
  mistBandRgba: string;
  scrimTopRgba: string;
  scrimMidRgba: string;
  scrimBottomRgba: string;
  bloomBgColor: string;
  textColor: string;
  subtextColor: string;
  eyebrowColor: string;
  isDarkSky: boolean;
}

export const LOADER_GLYPH_SEQUENCE: readonly LoaderGlyphId[] = [
  'helmet',
  'compass',
  'dispatch',
  'laurel',
] as const;

export const ARRIVAL_THRESHOLD_PILLARS: readonly ArrivalPillarSpec[] = [
  {
    metric: 'XV Galleries',
    label: 'Helical Rotunda',
    detail: '1914 Sarajevo through 1945 surrender folios.',
  },
  {
    metric: '23 Relics',
    label: '360° Conservation',
    detail: 'Original steel, ink, and forensic CGI strata.',
  },
  {
    metric: '12 Campaigns',
    label: 'Interactive Vestibules',
    detail: 'WWI & WWII halls, 3D trench, and broadcast archives.',
  },
] as const;

export const PROLOGUE_BEATS: readonly PrologueBeatSpec[] = [
  {
    id: 'testimony',
    index: 0,
    chapterNumeral: 'I',
    eyebrow: 'Prologue I · Human Memory',
    headline: 'Warfare reshaped entire communities — yet left fragile material testimony behind.',
    headlineLead: 'Warfare reshaped entire communities — yet left fragile ',
    headlineEmphasis: 'material testimony behind.',
    subline:
      'From the chalk ridges of the Western Front to oceanic convoys, ordinary objects preserve lived history.',
    archivalExcerpt:
      '“Keep the small pocket compass dry beneath your tunic; by dawn we cross the sunken road east of Albert.”',
    archivalAttribution: 'Field dispatch fragment · Somme Sector, July 1916',
    engraving: 'olive-tree',
    durationMs: 4400,
  },
  {
    id: 'stewardship',
    index: 1,
    chapterNumeral: 'II',
    eyebrow: 'Prologue II · Archival Stewardship',
    headline: 'When a helmet, letter, or map survives, we preserve memory against forgetting.',
    headlineLead: 'When a helmet, letter, or map survives, we preserve ',
    headlineEmphasis: 'memory against forgetting.',
    subline:
      'Forensic conservation keeps stamped steel, handwritten ink, and reconnaissance charts legible across generations.',
    archivalExcerpt:
      '“Every brass rotor notch and pencil grid line was catalogued without erasure, separating surviving alloy from modern study.”',
    archivalAttribution: 'Conservation Ledger · Accession Inventory, 1943',
    engraving: 'archival-frame',
    durationMs: 4400,
  },
  {
    id: 'convergence',
    index: 2,
    chapterNumeral: 'III',
    eyebrow: 'Prologue III · The Rotunda Sanctuary',
    headline: 'Stepping inside connects battlefields, dates, and witnesses across time.',
    headlineLead: 'Stepping inside connects battlefields, dates, and ',
    headlineEmphasis: 'witnesses across time.',
    subline:
      'Enter the sunlit courtyard to cross between the three limestone archways of 1914–1945.',
    archivalExcerpt:
      '“Three portals await beneath the colonnade: First World War, Artefacts & Relics, and Second World War.”',
    archivalAttribution: 'Memorial Rotunda Charter · Courtyard Threshold',
    engraving: 'theatre-atlas',
    durationMs: 4400,
  },
] as const;

export const OPENING_TIMINGS_MS = {
  loaderTotalMs: 1350,
  loaderGlyphStepMs: 320,
  dissolveMs: 1350,
} as const;

export function shouldPlayOpeningSequence(params: EntranceBootParams): boolean {
  return shouldShowEntranceOnBoot(params);
}

export function getInitialOpeningStage(
  shouldPlay: boolean,
  reducedMotion: boolean
): OpeningStage {
  if (!shouldPlay) return 'complete';
  return reducedMotion ? 'arrival' : 'loading';
}

export function shouldLockSpatialFrontPage(
  navMode: '3d' | '2d',
  webglUnavailable: boolean
): boolean {
  return navMode === '3d' && !webglUnavailable;
}

/**
 * Defer heavy 3D WebGL scene compilation and texture uploads until the opening film
 * finishes its cloud-break dissolve or is skipped so all 4 intro stages stay at 60fps
 * without main-thread WebGL freezes.
 */
export function shouldMountPrimaryMuseumCanvas(stage: OpeningStage): boolean {
  return stage === 'complete';
}

export function shouldMountSecondaryScene(stage: OpeningStage): boolean {
  return stage === 'complete';
}

export function stepPrologueBeatIndex(current: number, delta: number): number {
  const count = PROLOGUE_BEATS.length;
  if (count === 0) return 0;
  return Math.max(0, Math.min(count - 1, current + delta));
}

export function resolveOpeningCloudPalette(preset: AtmospherePresetId): OpeningCloudPalette {
  switch (preset) {
    case 'dawn':
      return {
        zenithColor: '#564E5C',
        midSkyColor: '#B58970',
        horizonColor: '#EBD1B3',
        cloudCoreRgba: 'rgba(255, 240, 214, 0.72)',
        cloudEdgeRgba: 'rgba(224, 172, 128, 0.18)',
        mistBandRgba: 'rgba(248, 232, 206, 0.56)',
        scrimTopRgba: 'rgba(232, 216, 198, 0.28)',
        scrimMidRgba: 'rgba(244, 230, 210, 0.34)',
        scrimBottomRgba: 'rgba(244, 234, 218, 0.76)',
        bloomBgColor: '#F3E9D9',
        textColor: '#1E1A17',
        subtextColor: '#3B322B',
        eyebrowColor: '#75481E',
        isDarkSky: false,
      };
    case 'twilight':
      return {
        zenithColor: '#0E1526',
        midSkyColor: '#1E2942',
        horizonColor: '#3E4B6C',
        cloudCoreRgba: 'rgba(196, 209, 235, 0.38)',
        cloudEdgeRgba: 'rgba(84, 102, 145, 0.14)',
        mistBandRgba: 'rgba(42, 54, 84, 0.55)',
        scrimTopRgba: 'rgba(13, 19, 34, 0.62)',
        scrimMidRgba: 'rgba(18, 26, 46, 0.54)',
        scrimBottomRgba: 'rgba(16, 22, 38, 0.86)',
        bloomBgColor: '#1A243C',
        textColor: '#FAF8F4',
        subtextColor: '#DCE2EE',
        eyebrowColor: '#DFC48D',
        isDarkSky: true,
      };
    case 'spotlight':
      return {
        zenithColor: '#161419',
        midSkyColor: '#29221E',
        horizonColor: '#4A3B31',
        cloudCoreRgba: 'rgba(232, 206, 164, 0.36)',
        cloudEdgeRgba: 'rgba(128, 96, 62, 0.14)',
        mistBandRgba: 'rgba(44, 34, 28, 0.58)',
        scrimTopRgba: 'rgba(18, 16, 20, 0.66)',
        scrimMidRgba: 'rgba(24, 20, 18, 0.58)',
        scrimBottomRgba: 'rgba(20, 17, 15, 0.88)',
        bloomBgColor: '#241E1A',
        textColor: '#FAF8F4',
        subtextColor: '#EAE1D2',
        eyebrowColor: '#DFC48D',
        isDarkSky: true,
      };
    case 'daylight':
    default:
      return {
        zenithColor: '#C5CDD5',
        midSkyColor: '#DFE0DC',
        horizonColor: '#EFEBE2',
        cloudCoreRgba: 'rgba(255, 253, 248, 0.84)',
        cloudEdgeRgba: 'rgba(222, 218, 210, 0.2)',
        mistBandRgba: 'rgba(244, 240, 232, 0.62)',
        scrimTopRgba: 'rgba(228, 231, 235, 0.18)',
        scrimMidRgba: 'rgba(242, 239, 232, 0.28)',
        scrimBottomRgba: 'rgba(243, 239, 231, 0.78)',
        bloomBgColor: '#F4F0E8',
        textColor: '#1B1A18',
        subtextColor: '#3E3A34',
        eyebrowColor: '#755628',
        isDarkSky: false,
      };
  }
}

export function formatMuseumProgressSummary(input: {
  visitedGalleries: number;
  totalGalleries: number;
  savedArtefacts: number;
  totalArtefacts: number;
}): {
  galleriesExplored: number;
  totalGalleries: number;
  galleriesPercent: number;
  savedLabel: string;
} {
  const totalGalleries = Math.max(1, input.totalGalleries);
  const galleriesExplored = Math.max(0, Math.min(totalGalleries, input.visitedGalleries));
  const galleriesPercent = Math.round((galleriesExplored / totalGalleries) * 100);
  const saved = Math.max(0, input.savedArtefacts);
  const totalArtefacts = Math.max(1, input.totalArtefacts);
  return {
    galleriesExplored,
    totalGalleries,
    galleriesPercent,
    savedLabel: `${saved} of ${totalArtefacts} objects saved to folio`,
  };
}

export type OpeningRelicImageKey =
  | 'brodie'
  | 'westernFront'
  | 'periscope'
  | 'enigma'
  | 'spitfire'
  | 'dispatch'
  | 'sextant'
  | 'rotunda'
  | 'lightwell';

export interface OpeningTransitionalVignette {
  id: string;
  phaseKey: 'arrival' | 'testimony' | 'stewardship' | 'convergence' | 'dissolve';
  side: 'left' | 'right';
  accessionCode: string;
  label: string;
  curatorNote: string;
  yearRange: string;
  coordinates: string;
  imageKey: OpeningRelicImageKey;
  verticalOffsetClass: string;
}

export const OPENING_TRANSITIONAL_VIGNETTES: readonly OpeningTransitionalVignette[] = [
  {
    id: 'arrival-western-front',
    phaseKey: 'arrival',
    side: 'left',
    accessionCode: 'IWM-SEC-1916',
    label: 'Flanders Chalk Ridge',
    curatorNote: 'Surveyed trench strata & duckboard earthworks',
    yearRange: '1914–1918',
    coordinates: '50°51′N 02°53′E',
    imageKey: 'westernFront',
    verticalOffsetClass: 'top-[22%]',
  },
  {
    id: 'arrival-brodie',
    phaseKey: 'arrival',
    side: 'right',
    accessionCode: 'IWM-EQU-1916',
    label: 'Mk I Brodie Steel Helmet',
    curatorNote: 'Pressed manganese steel with original chinstrap',
    yearRange: '1915–1918',
    coordinates: 'SOMME SECTOR',
    imageKey: 'brodie',
    verticalOffsetClass: 'top-[14%] lg:top-[15%]',
  },
  {
    id: 'testimony-periscope',
    phaseKey: 'testimony',
    side: 'left',
    accessionCode: 'OPT-NO9-1916',
    label: 'No. 9 Brass Trench Periscope',
    curatorNote: 'Dual-mirror oak casing for parapet observation',
    yearRange: '1916',
    coordinates: '50°00′N 02°39′E',
    imageKey: 'periscope',
    verticalOffsetClass: 'top-[24%]',
  },
  {
    id: 'testimony-dispatch',
    phaseKey: 'testimony',
    side: 'right',
    accessionCode: 'ARC-DIS-1918',
    label: 'Field Topographical Folio',
    curatorNote: 'Hand-annotated barrage coordinates in linen case',
    yearRange: '1914–1918',
    coordinates: '49°09′N 05°23′E',
    imageKey: 'dispatch',
    verticalOffsetClass: 'top-[14%] lg:top-[15%]',
  },
  {
    id: 'stewardship-enigma',
    phaseKey: 'stewardship',
    side: 'left',
    accessionCode: 'SIG-ENIGMA-M3',
    label: 'Enigma M3 Cipher Rotor',
    curatorNote: '26-contact Bakelite wheel & wiring provenance',
    yearRange: '1939–1945',
    coordinates: '51°59′N 00°44′W',
    imageKey: 'enigma',
    verticalOffsetClass: 'top-[23%]',
  },
  {
    id: 'stewardship-spitfire',
    phaseKey: 'stewardship',
    side: 'right',
    accessionCode: 'RAF-AERO-1940',
    label: 'Spitfire Mk I Airframe Study',
    curatorNote: 'Elliptical stressed-skin alloy wing section',
    yearRange: '1938–1941',
    coordinates: '51°07′N 01°20′E',
    imageKey: 'spitfire',
    verticalOffsetClass: 'top-[14%] lg:top-[15%]',
  },
  {
    id: 'convergence-sextant',
    phaseKey: 'convergence',
    side: 'left',
    accessionCode: 'RN-NAV-1944',
    label: 'Admiralty Marine Sextant',
    curatorNote: 'Calibrated brass arc for Atlantic & Channel convoys',
    yearRange: '1939–1945',
    coordinates: '49°22′N 00°52′W',
    imageKey: 'sextant',
    verticalOffsetClass: 'top-[24%]',
  },
  {
    id: 'convergence-rotunda',
    phaseKey: 'convergence',
    side: 'right',
    accessionCode: 'SANCTUARY-01',
    label: 'Helical Memorial Rotunda',
    curatorNote: 'Continuous travertine ramp across 15 galleries',
    yearRange: '1914–1945',
    coordinates: 'XV GALLERIES',
    imageKey: 'rotunda',
    verticalOffsetClass: 'top-[14%] lg:top-[15%]',
  },
  {
    id: 'dissolve-lightwell',
    phaseKey: 'dissolve',
    side: 'left',
    accessionCode: 'MEMORIAL-CORE',
    label: 'Hall of Remembrance Lightwell',
    curatorNote: 'Skylit central oculus illuminating quiet stone',
    yearRange: '1914–1945',
    coordinates: 'MONUMENT ENTRY',
    imageKey: 'lightwell',
    verticalOffsetClass: 'top-[26%]',
  },
  {
    id: 'dissolve-rotunda',
    phaseKey: 'dissolve',
    side: 'right',
    accessionCode: 'COURTYARD-03',
    label: 'Three Archways Sanctuary',
    curatorNote: 'Limestone portals to WWI, Relics, and WWII wings',
    yearRange: '1914–1945',
    coordinates: 'WWI · RELICS · WWII',
    imageKey: 'rotunda',
    verticalOffsetClass: 'top-[15%]',
  },
] as const;

export interface OpeningChronologyStop {
  id: 'arrival' | 'testimony' | 'stewardship' | 'convergence' | 'dissolve';
  yearLabel: string;
  title: string;
}

export const OPENING_CHRONOLOGY_STOPS: readonly OpeningChronologyStop[] = [
  { id: 'arrival', yearLabel: '00', title: 'Threshold' },
  { id: 'testimony', yearLabel: '1914', title: 'Testimony' },
  { id: 'stewardship', yearLabel: '1918', title: 'Conservation' },
  { id: 'convergence', yearLabel: '1940', title: 'Theatres' },
  { id: 'dissolve', yearLabel: '1945', title: 'Sanctuary' },
] as const;

export function resolveOpeningPhaseKey(
  stage: OpeningStage,
  beatIdx: number
): OpeningChronologyStop['id'] {
  if (stage === 'loading' || stage === 'arrival') return 'arrival';
  if (stage === 'dissolve' || stage === 'complete') return 'dissolve';
  const clamped = stepPrologueBeatIndex(beatIdx, 0);
  return PROLOGUE_BEATS[clamped]?.id ?? 'testimony';
}

export function getTransitionalVignettesForPhase(
  phaseKey: OpeningChronologyStop['id']
): readonly OpeningTransitionalVignette[] {
  return OPENING_TRANSITIONAL_VIGNETTES.filter((v) => v.phaseKey === phaseKey);
}

export function resolveOpeningAscentProgress(
  stage: OpeningStage,
  beatIdx: number,
  scrollLift = 0
): number {
  const clampedLift = Math.max(0, Math.min(1, Number.isFinite(scrollLift) ? scrollLift : 0));
  switch (stage) {
    case 'loading':
      return 0;
    case 'arrival':
      return Math.min(0.24, 0.06 + clampedLift * 0.16);
    case 'prologue': {
      const idx = stepPrologueBeatIndex(beatIdx, 0);
      const base = idx === 0 ? 0.34 : idx === 1 ? 0.58 : 0.8;
      return Math.min(0.92, base + clampedLift * 0.08);
    }
    case 'dissolve':
      return 0.95;
    case 'complete':
      return 1;
  }
}

export type OpeningScrollCommand =
  | { type: 'none'; nextAccum: number; scrollLift: number }
  | { type: 'enter-prologue'; nextAccum: number; scrollLift: number }
  | { type: 'next-beat'; nextAccum: number; scrollLift: number }
  | { type: 'prev-beat'; nextAccum: number; scrollLift: number }
  | { type: 'back-to-arrival'; nextAccum: number; scrollLift: number }
  | { type: 'begin-dissolve'; nextAccum: number; scrollLift: number };

export function resolveOpeningScrollAction(input: {
  stage: OpeningStage;
  beatIdx: number;
  deltaY: number;
  currentAccum: number;
  thresholdPx?: number;
  invertWheelPolarity?: boolean;
}): OpeningScrollCommand {
  const threshold = input.thresholdPx ?? 100;
  const deltaY = Number.isFinite(input.deltaY) ? input.deltaY : 0;
  if (input.stage === 'loading' || input.stage === 'dissolve' || input.stage === 'complete' || deltaY === 0) {
    return { type: 'none', nextAccum: 0, scrollLift: 0 };
  }

  // On arrival, both upward wheel/trackpad ascent (deltaY < 0) and downward scroll (deltaY > 0)
  // lift the war-museum vignettes into view and smoothly ascend into Prologue Beat 1.
  if (input.stage === 'arrival') {
    const nextAccum = input.currentAccum + Math.abs(deltaY);
    const scrollLift = Math.min(1, nextAccum / threshold);
    if (nextAccum >= threshold) {
      return { type: 'enter-prologue', nextAccum: 0, scrollLift: 0 };
    }
    return { type: 'none', nextAccum, scrollLift };
  }

  // Inside prologue: normalize direction when the visitor entered via negative wheel polarity
  // so continuous scrolling in that same direction climbs cleanly through all chapters.
  const effectiveDelta = input.invertWheelPolarity ? -deltaY : deltaY;
  const sameDirection =
    input.currentAccum === 0 || Math.sign(input.currentAccum) === Math.sign(effectiveDelta);
  const nextAccum = sameDirection ? input.currentAccum + effectiveDelta : effectiveDelta;
  const scrollLift = Math.min(1, Math.abs(nextAccum) / threshold);

  if (nextAccum >= threshold) {
    if (input.beatIdx < PROLOGUE_BEATS.length - 1) {
      return { type: 'next-beat', nextAccum: 0, scrollLift: 0 };
    }
    return { type: 'begin-dissolve', nextAccum: 0, scrollLift: 0 };
  }

  if (nextAccum <= -threshold) {
    if (input.beatIdx > 0) {
      return { type: 'prev-beat', nextAccum: 0, scrollLift: 0 };
    }
    return { type: 'back-to-arrival', nextAccum: 0, scrollLift: 0 };
  }

  return { type: 'none', nextAccum, scrollLift };
}
