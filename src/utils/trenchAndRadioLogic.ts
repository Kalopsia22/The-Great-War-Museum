import type { TrenchStratumId } from '../data/trenchCrossSection';
import type { TranscriptCue } from '../data/oralHistoryAndBroadcasts';

/**
 * Computes frame-independent Y translation offsets for each trench layer
 * based on explode progress [0..1] and individual layer collapse visibility.
 */
export function computeTrenchLayerOffsets(
  explodeFactor: number
): Record<TrenchStratumId, number> {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(explodeFactor) ? explodeFactor : 0));
  return {
    parapet: clamped * 2.15 || 0,
    revetment: clamped * 0.92 || 0,
    subsoil: clamped * -0.58 || 0,
  };
}

/**
 * Computes a gentle radial framing offset around a clicked trench gear anchor
 * so camera focus transitions always keep the specimen clear of the foreground parapet.
 */
export function computeGearFocusFraming(
  anchor: [number, number, number],
  explodeOffsets: Record<TrenchStratumId, number>,
  stratumId: TrenchStratumId
): {
  cameraPos: [number, number, number];
  lookTarget: [number, number, number];
} {
  const yShift = explodeOffsets[stratumId] ?? 0;
  const targetY = anchor[1] + yShift;
  const lookTarget: [number, number, number] = [anchor[0], targetY, anchor[2]];
  // Offset outward toward the cut-open camera side (+X, +Y, +Z) so foreground terrain never blocks view
  const cameraPos: [number, number, number] = [
    anchor[0] + 3.25,
    targetY + 2.15,
    anchor[2] + 3.85,
  ];
  return { cameraPos, lookTarget };
}

/**
 * Checks pairwise 3D Euclidean separation between trench gear anchors so
 * clickable annotations remain cleanly spaced across the diorama.
 */
export function computeMinimumGearSeparation(
  anchors: ReadonlyArray<readonly [number, number, number]>
): number {
  if (anchors.length < 2) return Infinity;
  let minDist = Infinity;
  for (let i = 0; i < anchors.length; i++) {
    for (let j = i + 1; j < anchors.length; j++) {
      const dx = anchors[i][0] - anchors[j][0];
      const dy = anchors[i][1] - anchors[j][1];
      const dz = anchors[i][2] - anchors[j][2];
      const d = Math.hypot(dx, dy, dz);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

/**
 * Formats seconds into fixed-width MM:SS tabular broadcast timecode.
 */
export function formatBroadcastTimecode(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Finds the active transcript cue for a playback timestamp (in seconds).
 * Falls back cleanly to the first or last cue when near boundaries.
 */
export function findActiveTranscriptCue(
  cues: ReadonlyArray<TranscriptCue>,
  currentSec: number
): TranscriptCue | null {
  if (cues.length === 0) return null;
  const t = Number.isFinite(currentSec) ? currentSec : 0;
  for (const cue of cues) {
    if (t >= cue.startSec && t < cue.endSec) {
      return cue;
    }
  }
  if (t < cues[0].startSec) return cues[0];
  return cues[cues.length - 1];
}

/**
 * Maps an archival broadcast / carrier frequency (5.0 - 11.0 MHz) to a dial needle percentage [4%..96%].
 */
export function frequencyToDialPercent(mhz: number): number {
  const minMhz = 5.0;
  const maxMhz = 11.0;
  const clamped = Math.max(minMhz, Math.min(maxMhz, Number.isFinite(mhz) ? mhz : 7.5));
  const norm = (clamped - minMhz) / (maxMhz - minMhz);
  return Math.round((4 + norm * 92) * 10) / 10;
}
