/**
 * Pure deterministic terrain & kinetic motion formulas shared between
 * 3D geometry builders, instanced landscape props, and camera choreography.
 */

export const VALLEY_INNER_RADIUS = 22.2;
export const VALLEY_OUTER_RADIUS = 88.0;

/**
 * Deterministic contoured hillside height at world (x, z) outside the reflecting basin.
 * Shared by terrain mesh vertices and instanced foliage/boulders so every prop sits flush.
 */
export function computeValleyTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r <= VALLEY_INNER_RADIUS) return -0.26;

  const rt = Math.min(1, (r - VALLEY_INNER_RADIUS) / (VALLEY_OUTER_RADIUS - VALLEY_INNER_RADIUS));
  const a = Math.atan2(z, x);

  // Keep ceremonial south valley corridor (angle ~ +PI/2) gently open for causeway & arrival camera
  const southMask = 1 - Math.exp(-Math.pow(Math.sin((a - Math.PI / 2) * 0.5), 2) * 5.8);

  const primaryRidges =
    Math.sin(a * 3.0 + rt * 2.4) * 1.15 +
    Math.cos(a * 5.0 - rt * 3.3) * 0.72 +
    Math.sin(a * 8.0 + rt * 1.8) * 0.36;

  const terraced = Math.floor(rt * 14) / 14;
  const amphitheatreRise = Math.pow(rt, 1.38) * 16.5 * southMask + terraced * 1.55 * southMask;

  return Number((-0.26 + amphitheatreRise + primaryRidges * Math.pow(rt, 0.75) * 1.65 * southMask).toFixed(4));
}

export interface ExteriorBreathOffset {
  dx: number;
  dy: number;
  dz: number;
  targetDx: number;
}

/**
 * Computes a calm, continuous sinusoidal architectural camera drift for the exterior
 * sanctuary view so water reflections, dome silhouette, and horizon clouds feel alive.
 */
export function computeExteriorBreathingOffset(
  elapsedSec: number,
  reducedMotion = false
): ExteriorBreathOffset {
  if (reducedMotion) {
    return { dx: 0, dy: 0, dz: 0, targetDx: 0 };
  }
  return {
    dx: Number((Math.sin(elapsedSec * 0.28) * 1.45).toFixed(4)),
    dy: Number((Math.sin(elapsedSec * 0.42 + 0.5) * 0.34).toFixed(4)),
    dz: Number((Math.cos(elapsedSec * 0.24) * 0.68).toFixed(4)),
    targetDx: Number((Math.sin(elapsedSec * 0.28) * 0.35).toFixed(4)),
  };
}
