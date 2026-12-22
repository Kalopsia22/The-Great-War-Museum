export const PLAYBACK_MIN_YEAR = 1914;
export const PLAYBACK_MAX_YEAR = 1945;

export type PlaybackSpeedId = '0.5x' | '1x' | '2x';

export interface PlaybackSpeedOption {
  id: PlaybackSpeedId;
  label: string;
  intervalMs: number;
}

export const PLAYBACK_SPEEDS: PlaybackSpeedOption[] = [
  { id: '0.5x', label: '0.5x', intervalMs: 2200 },
  { id: '1x', label: '1x', intervalMs: 1200 },
  { id: '2x', label: '2x', intervalMs: 650 },
];

export interface AtlasYearNarrative {
  year: number;
  phaseLabel: string;
  headline: string;
  summary: string;
  focusCenter?: [number, number];
  focusZoom?: number;
}

export const PLAYBACK_MILESTONES = [1914, 1916, 1918, 1939, 1941, 1942, 1944, 1945] as const;

const YEAR_CHAPTER_MAP: Record<number, Omit<AtlasYearNarrative, 'year'>> = {
  1914: {
    phaseLabel: 'First World War · Outbreak',
    headline: 'Trench Deadlock Forms Across Europe',
    summary:
      'German forces sweep through Belgium toward the Marne before both armies dig continuous trench lines from the North Sea to Switzerland; war opens on the Eastern Front.',
    focusCenter: [10, 50.0],
    focusZoom: 3.5,
  },
  1915: {
    phaseLabel: 'First World War · Global Expansion',
    headline: 'Gallipoli, Alpine Front & Siege Attrition',
    summary:
      'Allied landings stall at Gallipoli while Italy enters along the Isonzo and Alpine ridges. Poison gas and steel helmets transform positional warfare.',
    focusCenter: [18, 44.5],
    focusZoom: 3.6,
  },
  1916: {
    phaseLabel: 'First World War · Industrial Peak',
    headline: 'Verdun, the Somme & Brusilov Offensive',
    summary:
      'La Voie Sacrée sustains Verdun under relentless shellfire as British-French forces strike the Somme and Russian armies breach Austro-Hungarian lines in Galicia.',
    focusCenter: [6.0, 49.6],
    focusZoom: 4.5,
  },
  1917: {
    phaseLabel: 'First World War · Turning Point',
    headline: 'Hindenburg Line, US Entry & Eastern Collapse',
    summary:
      'Germany withdraws to the fortified Siegfriedstellung. The United States declares war while revolution transforms the Eastern Front.',
    focusCenter: [14, 49.5],
    focusZoom: 3.5,
  },
  1918: {
    phaseLabel: 'First World War · Decision',
    headline: 'Kaiserschlacht, Hundred Days & Armistice',
    summary:
      'Germany’s final spring drives exhaust its reserves. Allied combined-arms counter-offensives shatter the Western Front leading to the 11 November Armistice.',
    focusCenter: [3.5, 49.8],
    focusZoom: 4.8,
  },
  1919: {
    phaseLabel: 'Interwar Period · Treaties',
    headline: 'Paris Peace Conference & Redrawn Borders',
    summary:
      'The Treaty of Versailles and sister settlements dismantle four empires, establishing new European states and the League of Nations.',
    focusCenter: [14, 49.0],
    focusZoom: 3.4,
  },
  1933: {
    phaseLabel: 'Interwar Period · Escalation',
    headline: 'Collapse of Collective Security',
    summary:
      'Economic depression and authoritarian expansion accelerate rearmament across Europe and East Asia, eroding post-1918 treaty restraints.',
    focusCenter: [14, 49.0],
    focusZoom: 3.2,
  },
  1938: {
    phaseLabel: 'Interwar Period · Crisis',
    headline: 'Annexations & Pre-War Mobilisation',
    summary:
      'Border crises in Central Europe and intensified conflict in China bring the major powers to the brink of global war.',
    focusCenter: [14, 49.0],
    focusZoom: 3.6,
  },
  1939: {
    phaseLabel: 'Second World War · Outbreak',
    headline: 'Invasion of Poland & Battle of the Atlantic',
    summary:
      'Mechanised German forces overrun Poland while Britain and France declare war. U-boats open the protracted lifeline struggle across the North Atlantic.',
    focusCenter: [4, 51.5],
    focusZoom: 3.0,
  },
  1940: {
    phaseLabel: 'Second World War · Western Campaign',
    headline: 'Fall of France & Aerial Battle of Britain',
    summary:
      'Axis columns bypass the Maginot Line via the Ardennes. Britain resists nocturnal bombing and launches convoy defences across the Atlantic.',
    focusCenter: [1, 50.5],
    focusZoom: 4.0,
  },
  1941: {
    phaseLabel: 'Second World War · Global War',
    headline: 'Operation Barbarossa, Leningrad & Pearl Harbor',
    summary:
      'Axis armies invade the Soviet Union, tightening the Siege of Leningrad as Arctic convoys open. Japan strikes Pearl Harbor, widening the war across the Pacific.',
    focusCenter: [28, 55.0],
    focusZoom: 3.2,
  },
  1942: {
    phaseLabel: 'Second World War · Peak Axis Reach',
    headline: 'Stalingrad Pocket, El Alamein & Midway',
    summary:
      'Global fronts reach their widest span from the Volga and North Africa to the Central Pacific. Allied counter-encirclement begins at Kalach-on-Don.',
    focusCenter: [28, 44.0],
    focusZoom: 3.0,
  },
  1943: {
    phaseLabel: 'Second World War · Reversal',
    headline: 'Kursk Salient & Italian Gothic/Gustav Fronts',
    summary:
      'Soviet armour blunts Citadel at Kursk while Allied landings secure Sicily and stall before the Gustav Line across mountainous central Italy.',
    focusCenter: [24, 47.0],
    focusZoom: 3.4,
  },
  1944: {
    phaseLabel: 'Second World War · Liberation',
    headline: 'Normandy Beachhead, Red Ball & Ardennes Bulge',
    summary:
      'Allied forces break out of Normandy, encircle the Falaise Pocket, and drive to the Westwall while the Red Army advances toward the Vistula and Danube.',
    focusCenter: [8, 49.5],
    focusZoom: 3.6,
  },
  1945: {
    phaseLabel: 'Second World War · Endgame',
    headline: 'Rhine Crossing, Berlin & Pacific Surrender',
    summary:
      'Allied armies converge across the Rhine and Elbe in spring; final island campaigns and August capitulations conclude the Second World War.',
    focusCenter: [12, 50.5],
    focusZoom: 3.5,
  },
};

export function getYearNarrative(year: number): AtlasYearNarrative {
  const clamped = Math.min(PLAYBACK_MAX_YEAR, Math.max(PLAYBACK_MIN_YEAR, Math.round(year)));
  const exact = YEAR_CHAPTER_MAP[clamped];
  if (exact) {
    return { year: clamped, ...exact };
  }
  if (clamped >= 1920 && clamped <= 1937) {
    return {
      year: clamped,
      phaseLabel: 'Interwar Period · Unstable Peace',
      headline: `Interwar Years (${clamped})`,
      summary:
        'Post-war reconstruction, diplomatic summits, and contested borders persist beneath mounting economic strain and rearmament.',
    };
  }
  return {
    year: clamped,
    phaseLabel: clamped <= 1918 ? 'First World War' : 'Second World War',
    headline: `Campaign Year ${clamped}`,
    summary: 'Inspect active frontlines, tactical pockets, and primary-source logistics corridors on the map.',
  };
}

export function stepYear(current: number, delta: number): number {
  return Math.min(PLAYBACK_MAX_YEAR, Math.max(PLAYBACK_MIN_YEAR, Math.round(current) + delta));
}

export function advancePlaybackYear(
  current: number,
  loop: boolean
): { nextYear: number; finished: boolean } {
  if (current >= PLAYBACK_MAX_YEAR) {
    return loop
      ? { nextYear: PLAYBACK_MIN_YEAR, finished: false }
      : { nextYear: PLAYBACK_MAX_YEAR, finished: true };
  }
  return { nextYear: stepYear(current, 1), finished: false };
}

export function getPlaybackProgressPercent(year: number): number {
  const clamped = Math.min(PLAYBACK_MAX_YEAR, Math.max(PLAYBACK_MIN_YEAR, year));
  return Math.round(((clamped - PLAYBACK_MIN_YEAR) / (PLAYBACK_MAX_YEAR - PLAYBACK_MIN_YEAR)) * 100);
}

export function computeFeatureYearDelta(
  prevIds: string[],
  nextIds: string[]
): { newlyActivatedIds: string[]; retiredIds: string[] } {
  const prevSet = new Set(prevIds);
  const nextSet = new Set(nextIds);
  return {
    newlyActivatedIds: nextIds.filter((id) => !prevSet.has(id)),
    retiredIds: prevIds.filter((id) => !nextSet.has(id)),
  };
}

export function getSpeedIntervalMs(speedId: PlaybackSpeedId): number {
  return PLAYBACK_SPEEDS.find((s) => s.id === speedId)?.intervalMs ?? 1200;
}
