import type { CampaignPhase, BattleRecord, Theatre } from '../data/types';

export interface PhasePlotPoint {
  phaseNumber: number;
  x: number;
  y: number;
  bearingLabel: string;
}

export interface PhaseTrajectoryResult {
  points: PhasePlotPoint[];
  polylinePoints: string;
  curvedPath: string;
}

const ROMAN_NUMERALS: [number, string][] = [
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

export function toRomanNumeral(num: number): string {
  const safe = Math.max(1, Math.min(399, Math.floor(num)));
  let remaining = safe;
  let out = '';
  for (const [val, sym] of ROMAN_NUMERALS) {
    while (remaining >= val) {
      out += sym;
      remaining -= val;
    }
  }
  return out;
}

export function formatCoordinatesDMS(lng: number, lat: number): string {
  const formatAxis = (val: number, posHem: string, negHem: string) => {
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const min = Math.floor((abs - deg) * 60);
    const hem = val >= 0 ? posHem : negHem;
    return `${String(deg).padStart(2, '0')}°${String(min).padStart(2, '0')}′${hem}`;
  };
  return `${formatAxis(lat, 'N', 'S')} · ${formatAxis(lng, 'E', 'W')}`;
}

export function formatDossierMonographCode(battle: Pick<BattleRecord, 'id' | 'period' | 'startYear'>): string {
  const shortSlug = battle.id.replace(/^battle-/, '').toUpperCase();
  const romanEra = battle.period === 'ww1' ? 'I' : 'II';
  return `FOL. ${romanEra}-${battle.startYear} · ${shortSlug}`;
}

export function estimateReadingMinutes(segments: string[]): number {
  const words = segments
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 185));
}

export function computeBearingLabel(from: [number, number], to: [number, number]): string {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) return 'HOLD';
  const deg = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(deg / 45) % 8;
  return `${Math.round(deg)}° ${dirs[idx]}`;
}

export function computePhaseTrajectoryMetrics(phases: CampaignPhase[]): PhaseTrajectoryResult {
  if (phases.length === 0) {
    return { points: [], polylinePoints: '', curvedPath: '' };
  }

  const lngs = phases.map((p) => p.mapFocus[0]);
  const lats = phases.map((p) => p.mapFocus[1]);
  const minLng = Math.min(...lngs) - 0.14;
  const maxLng = Math.max(...lngs) + 0.14;
  const minLat = Math.min(...lats) - 0.12;
  const maxLat = Math.max(...lats) + 0.12;
  const spanLng = Math.max(0.28, maxLng - minLng);
  const spanLat = Math.max(0.24, maxLat - minLat);

  const points: PhasePlotPoint[] = phases.map((phase, idx) => {
    const x = Number((58 + ((phase.mapFocus[0] - minLng) / spanLng) * 324).toFixed(1));
    const y = Number((172 - ((phase.mapFocus[1] - minLat) / spanLat) * 124).toFixed(1));
    const prevFocus = idx > 0 ? phases[idx - 1].mapFocus : phase.mapFocus;
    const bearingLabel = idx === 0 ? 'INIT' : computeBearingLabel(prevFocus, phase.mapFocus);
    return {
      phaseNumber: phase.phaseNumber,
      x,
      y,
      bearingLabel,
    };
  });

  const polylinePoints = points.map((pt) => `${pt.x},${pt.y}`).join(' ');

  let curvedPath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const mx = Number(((p0.x + p1.x) / 2).toFixed(1));
    const lift = i % 2 === 1 ? -14 : 14;
    const my = Number(((p0.y + p1.y) / 2 + lift).toFixed(1));
    curvedPath += ` Q ${mx} ${my} ${p1.x} ${p1.y}`;
  }

  return { points, polylinePoints, curvedPath };
}

export interface TheatreVisualStyle {
  motif: 'trench' | 'maritime' | 'steppe' | 'desert' | 'alpine' | 'pacific' | 'aerial';
  folioTint: string;
  accentInk: string;
  subtitleLabel: string;
}

export function getTheatreVisualStyle(theatre: Theatre): TheatreVisualStyle {
  switch (theatre) {
    case 'Atlantic & Naval':
      return {
        motif: 'maritime',
        folioTint: 'from-[#F7ECE9] via-[#FAF5F2] to-[#EEF1F6]',
        accentInk: '#0D1B2E',
        subtitleLabel: 'Maritime & Escort Cartography',
      };
    case 'Eastern Front':
      return {
        motif: 'steppe',
        folioTint: 'from-[#F6E8E5] via-[#FAF5F2] to-[#F3E6DF]',
        accentInk: '#6B1828',
        subtitleLabel: 'Continental Steppe Operations',
      };
    case 'North Africa & Mediterranean':
      return {
        motif: 'desert',
        folioTint: 'from-[#F7EFE6] via-[#FAF5F2] to-[#F3DFD6]',
        accentInk: '#8C671B',
        subtitleLabel: 'Desert & Mediterranean Corridor',
      };
    case 'Italian Front':
      return {
        motif: 'alpine',
        folioTint: 'from-[#F7ECE9] via-[#FCF9F5] to-[#EAE5EA]',
        accentInk: '#4D3B36',
        subtitleLabel: 'Alpine & Isonzo Sector',
      };
    case 'Pacific & Asia':
      return {
        motif: 'pacific',
        folioTint: 'from-[#F2EAEB] via-[#FAF5F2] to-[#E8ECEF]',
        accentInk: '#0D1B2E',
        subtitleLabel: 'Carrier & Archipelagic Theatre',
      };
    case 'Gallipoli & Middle East':
      return {
        motif: 'aerial',
        folioTint: 'from-[#F6ECE4] via-[#FAF5F2] to-[#F1DFDA]',
        accentInk: '#6B1828',
        subtitleLabel: 'Dardanelles & Levant Campaign',
      };
    case 'Western Front':
    default:
      return {
        motif: 'trench',
        folioTint: 'from-[#F7ECE9] via-[#FAF5F2] to-[#F1E7E2]',
        accentInk: '#6B1828',
        subtitleLabel: 'Western European Theatre',
      };
  }
}

export function getPersonInitials(fullName: string): string {
  const parts = fullName
    .replace(/[()“”"']/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'GW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}
