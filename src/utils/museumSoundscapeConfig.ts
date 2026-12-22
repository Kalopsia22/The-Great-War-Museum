/**
 * Pure configuration, preset definitions, zone-adaptive acoustic balancing,
 * and clamping utilities for The Great War Museum procedural soundscape engine.
 * Zero DOM or Web Audio dependencies so every curve is unit-tested in Node.
 */

import type { SpatialViewMode } from './museumNavigation';

export type SoundscapeChannelId = 'forest' | 'hall' | 'archive';

export type SoundscapeEffectId = 'radioStatic' | 'telegraphClicks' | 'hallEcho';

export type SoundscapeEffectFlags = Record<SoundscapeEffectId, boolean>;

export type SoundscapePresetId = 'auto' | 'forest' | 'hall' | 'archive' | 'sanctuary';

export interface SoundscapeChannelMeta {
  id: SoundscapeChannelId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface SoundscapePresetMeta {
  id: SoundscapePresetId;
  label: string;
  shortLabel: string;
  subtitle: string;
  channels: Record<SoundscapeChannelId, number>;
}

export interface SoundscapeSnapshot {
  enabled: boolean;
  masterVolume: number;
  preset: SoundscapePresetId;
  autoMatchScene: boolean;
  activeZone: SpatialViewMode;
  activeZoneLabel: string;
  channels: Record<SoundscapeChannelId, number>;
  effects: SoundscapeEffectFlags;
}

export interface SoundscapeEffectMeta {
  id: SoundscapeEffectId;
  label: string;
  shortLabel: string;
  description: string;
}

export const DEFAULT_SOUNDSCAPE_EFFECTS: SoundscapeEffectFlags = {
  radioStatic: false,
  telegraphClicks: false,
  hallEcho: true,
};

export const SOUNDSCAPE_EFFECT_META: readonly SoundscapeEffectMeta[] = [
  {
    id: 'radioStatic',
    label: 'Wartime Radio Static',
    shortLabel: 'Radio Static',
    description: 'Band-limited shortwave hiss, tuning flutter, and occasional valve crackle',
  },
  {
    id: 'telegraphClicks',
    label: 'Acoustic Telegraph Clicks',
    shortLabel: 'Telegraph',
    description: 'Mechanical brass Morse key relays sending authentic dispatches (CQ · 1918 · ARM)',
  },
  {
    id: 'hallEcho',
    label: 'Atmospheric Hall Echo',
    shortLabel: 'Hall Echo',
    description: 'Vaulted limestone delay tail and stereo stone resonance across gallery rooms',
  },
];

export const MORSE_WORDS = ['CQ', '1918', 'ARM', 'SIG', '1945'] as const;

const MORSE_TABLE: Record<string, string> = {
  A: '.-',
  C: '-.-.',
  G: '--.',
  I: '..',
  M: '--',
  Q: '--.-',
  R: '.-.',
  S: '...',
  '1': '.----',
  '4': '....-',
  '5': '.....',
  '8': '---..',
  '9': '----.',
};

export interface MorsePulse {
  offsetMs: number;
  durationMs: number;
  symbol: '.' | '-';
}

/**
 * Resolves a short uppercase archival word into crisp Morse key press offsets.
 */
export function resolveMorsePattern(
  word: string,
  dotMs = 85
): MorsePulse[] {
  const safeDot = Math.max(40, Math.min(200, dotMs));
  const pulses: MorsePulse[] = [];
  let cursor = 0;
  const upper = word.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    const code = MORSE_TABLE[upper[i]];
    if (!code) {
      cursor += safeDot * 3;
      continue;
    }
    for (let j = 0; j < code.length; j++) {
      const sym = code[j] as '.' | '-';
      const dur = sym === '-' ? safeDot * 3 : safeDot;
      pulses.push({ offsetMs: cursor, durationMs: dur, symbol: sym });
      cursor += dur + safeDot; // intra-character gap
    }
    cursor += safeDot * 2; // total 3-dot gap between letters
  }
  return pulses;
}

export const SOUNDSCAPE_CHANNELS: readonly SoundscapeChannelMeta[] = [
  {
    id: 'forest',
    label: 'Forest & Canopy',
    shortLabel: 'Forest',
    description: 'Breeze through Mediterranean cypress, oak foliage, and distant woodland birdsong',
  },
  {
    id: 'hall',
    label: 'Exhibition Hall Acoustics',
    shortLabel: 'Hall',
    description: 'Vaulted limestone gallery air, soft architectural resonance, and subtle string warmth',
  },
  {
    id: 'archive',
    label: 'Historical Archive Room',
    shortLabel: 'Archive',
    description: 'Quiet curatorial reading-room tone with distant brass chronometer escapement',
  },
];

export const SOUNDSCAPE_PRESETS: readonly SoundscapePresetMeta[] = [
  {
    id: 'auto',
    label: 'Zone Auto-Sync',
    shortLabel: 'Auto-Sync',
    subtitle: 'Crossfades naturally between outdoor forest grounds and indoor marble halls',
    channels: { forest: 0.85, hall: 0.22, archive: 0.14 },
  },
  {
    id: 'forest',
    label: 'Forest Grounds',
    shortLabel: 'Forest',
    subtitle: 'Sunlit conifer breeze and woodland atmosphere around the outer museum colonnade',
    channels: { forest: 0.92, hall: 0.14, archive: 0.08 },
  },
  {
    id: 'hall',
    label: 'Exhibition Hall',
    shortLabel: 'Gallery Hall',
    subtitle: 'Reverberant limestone vaulted hall acoustics for quiet contemplative viewing',
    channels: { forest: 0.16, hall: 0.88, archive: 0.34 },
  },
  {
    id: 'archive',
    label: 'Wartime Archive',
    shortLabel: 'Archive',
    subtitle: 'Focused conservation chamber with clockwork cadence and low hall resonance',
    channels: { forest: 0.05, hall: 0.56, archive: 0.82 },
  },
  {
    id: 'sanctuary',
    label: 'Quiet Sanctuary',
    shortLabel: 'Soft Whisper',
    subtitle: 'Delicate balanced background ambience for extended reading and reflection',
    channels: { forest: 0.38, hall: 0.42, archive: 0.22 },
  },
];

export function clampGain(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(Math.max(0, Math.min(1, value)).toFixed(3));
}

export function formatGainPercent(value: number): string {
  const pct = Math.round(clampGain(value) * 100);
  return `${pct}%`;
}

export function describeActiveZoneLabel(viewMode: SpatialViewMode): string {
  switch (viewMode) {
    case 'exterior':
      return 'Forest Grounds & Courtyard';
    case 'rotunda':
      return 'Main Limestone Rotunda';
    case 'amphitheatre':
      return 'Skylit Exhibition Rotunda';
    case 'chamber':
      return '360° Conservation Study';
    case 'vestibule_ww1':
      return '1914–1918 Memorial Vestibule';
    case 'vestibule_ww2':
      return '1939–1945 Memorial Vestibule';
    case 'room_ww1_battles':
      return 'First World War Campaign Hall';
    case 'room_ww2_battles':
      return 'Second World War Campaign Hall';
    case 'wing_atlas':
      return 'Cartographic Atlas Gallery';
    case 'wing_aviation':
      return 'Aviation & Maritime Engineering Hall';
    case 'wing_remembrance':
      return 'Hall of Remembrance';
    case 'wing_auditorium':
      return 'Historical Archive Auditorium';
    default:
      return 'Museum Galleries';
  }
}

export function resolveZoneAutoMix(
  viewMode: SpatialViewMode
): Record<SoundscapeChannelId, number> {
  if (viewMode === 'exterior') {
    return { forest: 0.88, hall: 0.18, archive: 0.1 };
  }
  if (viewMode === 'chamber' || viewMode === 'wing_auditorium') {
    return { forest: 0.08, hall: 0.64, archive: 0.72 };
  }
  if (
    viewMode === 'room_ww1_battles' ||
    viewMode === 'room_ww2_battles' ||
    viewMode === 'wing_remembrance'
  ) {
    return { forest: 0.1, hall: 0.85, archive: 0.46 };
  }
  if (
    viewMode === 'vestibule_ww1' ||
    viewMode === 'vestibule_ww2' ||
    viewMode === 'wing_atlas' ||
    viewMode === 'wing_aviation'
  ) {
    return { forest: 0.16, hall: 0.82, archive: 0.34 };
  }
  // Rotunda & Amphitheatre open to sky skylight & distant trees
  return { forest: 0.28, hall: 0.78, archive: 0.24 };
}

export function resolveChannelsForPreset(
  preset: SoundscapePresetId,
  viewMode: SpatialViewMode
): Record<SoundscapeChannelId, number> {
  if (preset === 'auto') {
    return resolveZoneAutoMix(viewMode);
  }
  const found = SOUNDSCAPE_PRESETS.find((p) => p.id === preset);
  if (!found) {
    return resolveZoneAutoMix(viewMode);
  }
  return {
    forest: clampGain(found.channels.forest),
    hall: clampGain(found.channels.hall),
    archive: clampGain(found.channels.archive),
  };
}
