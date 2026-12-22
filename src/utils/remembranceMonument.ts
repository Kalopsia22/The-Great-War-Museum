export interface ProfilePoint2D {
  x: number;
  y: number;
}

export interface MonumentElevations {
  lowerDaisBottom: number;
  lowerDaisTop: number;
  upperDaisBottom: number;
  upperDaisTop: number;
  steleBaseBottom: number;
  steleBaseTop: number;
  shaftBottom: number;
  shaftTop: number;
  corniceBottom: number;
  corniceTop: number;
  apronTop: number;
  brazierFootY: number;
  brazierRimY: number;
  coalBedY: number;
  nozzleY: number;
  flameBaseY: number;
  flameLightY: number;
}

/**
 * Exact architectural vertical stack (in metres) from floor Y=0 up to the eternal flame.
 * Every adjacent element rests flush on the surface below it with zero floating gaps.
 */
export const MONUMENT_ELEVATIONS: MonumentElevations = {
  lowerDaisBottom: 0.0,
  lowerDaisTop: 0.2,
  upperDaisBottom: 0.2,
  upperDaisTop: 0.36,
  steleBaseBottom: 0.36,
  steleBaseTop: 0.64,
  shaftBottom: 0.64,
  shaftTop: 2.08,
  corniceBottom: 2.08,
  corniceTop: 2.28,
  apronTop: 2.31,
  brazierFootY: 2.31,
  brazierRimY: 2.71,
  coalBedY: 2.6,
  nozzleY: 2.64,
  flameBaseY: 2.62,
  flameLightY: 2.95,
};

/**
 * Generates the classical lathe profile for the lower or upper stepped Belgian bluestone dais.
 * Starts and ends near axis (x >= 0.002) for clean normals without degenerate poles.
 */
export function buildDaisLatheProfile(
  outerRadius: number,
  height: number,
  chamfer = 0.032
): ProfilePoint2D[] {
  const c = Math.min(chamfer, height * 0.28, outerRadius * 0.06);
  const footLip = c * 0.55;
  return [
    { x: 0.02, y: 0 },
    { x: outerRadius + footLip, y: 0 },
    { x: outerRadius + footLip, y: height * 0.16 },
    { x: outerRadius, y: height * 0.22 },
    { x: outerRadius - 0.015, y: height - c },
    { x: outerRadius - 0.015 - c, y: height },
    { x: 0.02, y: height },
  ];
}

/**
 * Generates a realistic classical cast-bronze eternal flame brazier bowl profile
 * centered at local Y = 0 (resting flush on the stone apron).
 * Includes stepped circular base, turned neck knop, sweeping gadrooned belly,
 * thick rolled outer rim, and hollow concave interior down to the ash bed.
 */
export function buildBrazierLatheProfile(): ProfilePoint2D[] {
  return [
    // Solid underside anchor
    { x: 0.02, y: 0.0 },
    { x: 0.305, y: 0.0 },
    { x: 0.312, y: 0.018 },
    { x: 0.286, y: 0.04 },
    // Concave foot molding transitioning to waist
    { x: 0.242, y: 0.056 },
    { x: 0.224, y: 0.08 },
    // Turned torus knop collar
    { x: 0.248, y: 0.098 },
    { x: 0.252, y: 0.114 },
    { x: 0.214, y: 0.13 },
    // Tight throat under bowl belly
    { x: 0.184, y: 0.152 },
    { x: 0.212, y: 0.172 },
    // Sweeping wide chalice belly (outer wall)
    { x: 0.292, y: 0.205 },
    { x: 0.366, y: 0.252 },
    { x: 0.416, y: 0.308 },
    { x: 0.442, y: 0.354 },
    // Flared thick rolled lip / rim bead
    { x: 0.468, y: 0.376 },
    { x: 0.474, y: 0.392 },
    { x: 0.456, y: 0.404 },
    { x: 0.422, y: 0.401 },
    { x: 0.392, y: 0.388 },
    // Concave interior basin sloping down to ember pan
    { x: 0.368, y: 0.358 },
    { x: 0.322, y: 0.32 },
    { x: 0.248, y: 0.292 },
    { x: 0.02, y: 0.282 },
  ];
}

/**
 * Generates an organic teardrop/candle-flame lathe profile (local Y from 0 to height)
 * used as the carrier shell for the volumetric GLSL flame shader.
 */
export function buildFlameShellProfile(
  maxRadius: number,
  height: number,
  segments = 16
): ProfilePoint2D[] {
  const pts: ProfilePoint2D[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // Rounded base swelling around t=0.18, tapering smoothly to a fine licking tip at t=1
    const baseBulge = Math.pow(Math.sin(Math.min(1, t) * Math.PI), 0.72);
    const upperTaper = Math.pow(1 - t, 0.78);
    const r = t === 0 || t === 1 ? 0.002 : Math.max(0.003, maxRadius * baseBulge * upperTaper * 1.65);
    pts.push({ x: r, y: t * height });
  }
  return pts;
}

export interface FlameFlickerSample {
  lightIntensity: number;
  wallLightIntensity: number;
  lightOffsetX: number;
  lightOffsetZ: number;
  colorMix: number;
  coalIntensity: number;
  burnerIntensity: number;
  haloScale: number;
  haloOpacity: number;
  scaleX: number;
  scaleY: number;
  tiltX: number;
  tiltZ: number;
}

/**
 * Computes deterministic organic flicker intensity, color temperature mix,
 * light sway, coal glow, halo breathing, and lateral tongue sway for the
 * eternal flame. When `candlelightFlicker` is false, returns a serene steady burn.
 */
export function sampleFlameFlicker(
  elapsedSeconds: number,
  candlelightFlicker = true
): FlameFlickerSample {
  const amp = candlelightFlicker ? 1.0 : 0.14;
  const w1 = Math.sin(elapsedSeconds * 5.7) * 0.5 * amp;
  const w2 = Math.sin(elapsedSeconds * 11.3 + 1.4) * 0.32 * amp;
  const w3 = Math.cos(elapsedSeconds * 17.9 + 0.6) * 0.18 * amp;
  const combined = w1 + w2 + w3; // roughly [-amp, amp]
  const slowWave = Math.sin(elapsedSeconds * 2.1 + 0.3) * 0.5 + 0.5;
  const candlePulse = candlelightFlicker
    ? Math.sin(elapsedSeconds * 3.9 + 0.7) * 0.35 + Math.cos(elapsedSeconds * 9.4) * 0.15
    : 0;
  return {
    lightIntensity: 6.2 + combined * 0.9 + candlePulse * 0.38,
    wallLightIntensity: 10.5 + combined * 2.1 + candlePulse * 0.9,
    lightOffsetX: Math.sin(elapsedSeconds * 3.8 + 0.2) * 0.038 * amp,
    lightOffsetZ: Math.cos(elapsedSeconds * 4.5 + 1.0) * 0.032 * amp,
    colorMix: Math.max(0, Math.min(1, 0.5 + combined * 0.42 + candlePulse * 0.14)),
    coalIntensity: 2.15 + combined * 0.38 + (slowWave - 0.5) * 0.16 * amp,
    burnerIntensity: 0.72 + combined * 0.28,
    haloScale: 1.0 + combined * 0.075 + (slowWave - 0.5) * 0.045 * amp,
    haloOpacity: 1.0 + combined * 0.16 + candlePulse * 0.06,
    scaleX: 1.0 + Math.sin(elapsedSeconds * 4.6 + 0.8) * 0.068 * amp,
    scaleY: 1.0 + (Math.cos(elapsedSeconds * 7.1 + 0.2) * 0.11 + w2 * 0.06) * (candlelightFlicker ? 1 : 0.22),
    tiltX: Math.sin(elapsedSeconds * 3.1 + 0.4) * 0.068 * amp,
    tiltZ: Math.cos(elapsedSeconds * 3.7 + 1.1) * 0.082 * amp,
  };
}

/**
 * Computes independent candle-flame flicker for the flanking hurricane lanterns.
 */
export function sampleLanternFlicker(
  elapsedSeconds: number,
  phaseOffset = 0,
  candlelightFlicker = true
): {
  scaleX: number;
  scaleY: number;
  tiltZ: number;
  glowOpacity: number;
  glowScale: number;
} {
  const amp = candlelightFlicker ? 1.0 : 0.12;
  const t = elapsedSeconds + phaseOffset;
  const wave =
    (Math.sin(t * 7.3) * 0.55 + Math.cos(t * 13.7 + 0.9) * 0.3 + Math.sin(t * 19.1) * 0.15) * amp;
  return {
    scaleX: 1.0 + wave * 0.08,
    scaleY: 1.0 + Math.cos(t * 8.9 + 0.4) * 0.14 * amp,
    tiltZ: Math.sin(t * 4.8 + 0.6) * 0.12 * amp,
    glowOpacity: Math.max(0.28, Math.min(0.75, 0.52 + wave * 0.12)),
    glowScale: 1.0 + wave * 0.11,
  };
}

/**
 * Subtle ambient candlelight multiplier for chamber point lights when flicker is enabled.
 */
export function sampleChamberCandlelight(
  elapsedSeconds: number,
  enabled: boolean,
  phaseOffset = 0
): number {
  if (!enabled) return 1.0;
  const t = elapsedSeconds + phaseOffset;
  const w =
    Math.sin(t * 4.2) * 0.045 +
    Math.sin(t * 8.7 + 1.1) * 0.025 +
    Math.cos(t * 14.3 + 0.5) * 0.012;
  return Math.max(0.88, Math.min(1.12, 1.0 + w));
}

export interface SmokeParticleSeed {
  phase: number;
  speed: number;
  radius: number;
  angle: number;
  driftFreq: number;
  driftAmp: number;
  maxHeight: number;
}

/**
 * Deterministic smoke plume seeds rising from the eternal flame brazier.
 */
export function buildSmokeSeeds(count = 20): SmokeParticleSeed[] {
  let s = 191811 >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => ({
    phase: (i / count + rng() * 0.18) % 1,
    speed: 0.075 + rng() * 0.065,
    radius: 0.06 + rng() * 0.18,
    angle: rng() * Math.PI * 2,
    driftFreq: 0.8 + rng() * 0.9,
    driftAmp: 0.12 + rng() * 0.18,
    maxHeight: 2.35 + rng() * 1.15,
  }));
}

/**
 * Computes position and normalized life fade for one drifting smoke wisp particle.
 */
export function sampleSmokeParticle(
  seed: SmokeParticleSeed,
  elapsedSeconds: number
): { x: number; y: number; z: number; life: number; opacity: number } {
  const life = ((seed.phase + elapsedSeconds * seed.speed) % 1 + 1) % 1;
  const spread = seed.radius + life * 0.62;
  const swirl = seed.angle + life * 2.1 + elapsedSeconds * 0.22;
  const x = Math.cos(swirl) * spread + Math.sin(elapsedSeconds * seed.driftFreq + seed.angle) * seed.driftAmp * life;
  const z = Math.sin(swirl) * spread * 0.85 + Math.cos(elapsedSeconds * seed.driftFreq * 0.78 + seed.angle) * seed.driftAmp * 0.65 * life;
  const y = life * seed.maxHeight;
  // Smooth bell curve: gentle rise from flame tips, full mid plume, wispy dissipation overhead
  const fadeIn = Math.min(1, life / 0.18);
  const fadeOut = Math.pow(Math.max(0, 1 - life), 1.45);
  return { x, y, z, life, opacity: fadeIn * fadeOut };
}


