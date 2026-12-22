/**
 * Pure deterministic procedural geometry, heightfield, Sobel tangent-space normal,
 * stratified canyon rock, and sanctuary architectural spline helpers.
 * Zero DOM or WebGL context dependencies so every formula is unit-tested in Node.
 */

import { computeValleyTerrainHeight } from './museumScenePhysics';

export function hash2D(ix: number, iy: number, seed = 1914): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function smoothNoise2D(x: number, y: number, seed = 1914): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x: number, y: number, octaves = 4, seed = 1914): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    value += amplitude * smoothNoise2D(x * frequency, y * frequency, seed + i * 97);
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.02;
  }
  return norm > 0 ? value / norm : 0.5;
}

/**
 * Tileable (seamless wrap-around) FBM heightfield in [0, 1] for architectural stucco,
 * honed marble, and striated sedimentary rock textures.
 */
export function tileableFbm2D(
  u: number,
  v: number,
  period: number,
  octaves = 4,
  seed = 1914
): number {
  let total = 0;
  let amp = 0.5;
  let norm = 0;

  for (let o = 0; o < octaves; o++) {
    const p = Math.max(2, Math.round(period * Math.pow(2, o)));
    const x = ((u % 1) + 1) % 1 * p;
    const y = ((v % 1) + 1) % 1 * p;
    const x0 = Math.floor(x) % p;
    const y0 = Math.floor(y) % p;
    const x1 = (x0 + 1) % p;
    const y1 = (y0 + 1) % p;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);

    const s = seed + o * 131;
    const h00 = hash2D(x0, y0, s);
    const h10 = hash2D(x1, y0, s);
    const h01 = hash2D(x0, y1, s);
    const h11 = hash2D(x1, y1, s);
    const n = h00 + (h10 - h00) * ux + (h01 - h00) * uy + (h00 - h10 - h01 + h11) * ux * uy;

    total += n * amp;
    norm += amp;
    amp *= 0.5;
  }

  return norm > 0 ? total / norm : 0.5;
}

/**
 * Converts a scalar heightfield array [0..1] (width * height) into a tangent-space RGB
 * normal buffer [R, G, B, 255] via Sobel finite-difference gradients.
 */
export function buildTangentNormalMapFromHeightfield(
  heights: Float32Array,
  width: number,
  height: number,
  strength = 2.4
): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  const sample = (x: number, y: number): number => {
    const wx = ((x % width) + width) % width;
    const wy = ((y % height) + height) % height;
    return heights[wy * width + wx];
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * width + x) * 4;
      rgba[idx + 0] = Math.round((nx * 0.5 + 0.5) * 255);
      rgba[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      rgba[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

/**
 * Computes organic dappled botanical-shadow modulation factor in [0.58, 1.06]
 * mirroring sunlit Venetian plaster walls & monolith slabs in the reference plates.
 */
export function computeDappledShadowAttenuation(u: number, v: number, seed = 1918): number {
  // Architectural overhead pergola louver bars blended smoothly into warm plaster bounce
  const diag = u * 0.78 - v * 0.62;
  const warp = (fbm2D(u * 2.2, v * 2.2, 2, seed) - 0.5) * 0.18;
  const bar = 0.5 + 0.5 * Math.sin((diag + warp) * Math.PI * 5.0);
  const louver = Math.pow(bar, 1.5);
  const subtleGrain = fbm2D(u * 6.0 + 1.9, v * 6.0 - 0.8, 2, seed + 41);
  return Number((0.76 + louver * 0.22 + subtleGrain * 0.06).toFixed(4));
}

export interface HelicalVortexRibbonSpec {
  turnIndex: number;
  startY: number;
  endY: number;
  startRadius: number;
  endRadius: number;
  ribbonHeight: number;
  ribbonThickness: number;
  opacity: number;
}

/**
 * Computes pure parametric tier geometry for the sweeping hollow alabaster helical ribbon vortex
 * rising dramatically from the sunlit amphitheatre courtyard basin toward the sky.
 */
export function computeHelicalVortexTiers(): HelicalVortexRibbonSpec[] {
  return [
    { turnIndex: 0, startY: 0.9, endY: 3.4, startRadius: 1.45, endRadius: 2.15, ribbonHeight: 0.58, ribbonThickness: 0.16, opacity: 0.94 },
    { turnIndex: 1, startY: 3.1, endY: 5.9, startRadius: 2.05, endRadius: 3.05, ribbonHeight: 0.72, ribbonThickness: 0.18, opacity: 0.9 },
    { turnIndex: 2, startY: 5.5, endY: 8.7, startRadius: 2.9, endRadius: 4.2, ribbonHeight: 0.88, ribbonThickness: 0.18, opacity: 0.86 },
    { turnIndex: 3, startY: 8.2, endY: 11.8, startRadius: 4.05, endRadius: 5.65, ribbonHeight: 1.02, ribbonThickness: 0.16, opacity: 0.82 },
    { turnIndex: 4, startY: 11.2, endY: 14.9, startRadius: 5.45, endRadius: 7.45, ribbonHeight: 1.15, ribbonThickness: 0.14, opacity: 0.76 },
  ];
}

export interface SanctuaryCanopyArmSpec {
  armIndex: number;
  points: Array<[number, number, number]>;
  radiusStart: number;
  radiusEnd: number;
}

/**
 * Generates gracefully curving architectural stone-ribbon canopy arms sweeping outward
 * from the helical spiral core toward the amphitheatre canyon overhangs.
 */
export function computeSanctuaryCanopyArmSpecs(armCount = 6): SanctuaryCanopyArmSpec[] {
  const specs: SanctuaryCanopyArmSpec[] = [];
  for (let i = 0; i < armCount; i++) {
    const baseAngle = (i / armCount) * Math.PI * 2 + 0.28;
    const sweepSign = i % 2 === 0 ? 1 : -1;
    const targetReach = i === 1 || i === 4 ? 12.8 : 11.4;
    const targetY = 13.4 + (i % 3) * 0.65;

    const points: Array<[number, number, number]> = [];
    const segs = 6;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const r = 2.4 + Math.pow(t, 0.88) * (targetReach - 2.4);
      const theta = baseAngle + t * 0.42 * sweepSign;
      const y = 10.6 + Math.sin(t * Math.PI * 0.65) * 1.9 + t * (targetY - 10.6);
      points.push([
        Number((Math.cos(theta) * r).toFixed(3)),
        Number(y.toFixed(3)),
        Number((Math.sin(theta) * r).toFixed(3)),
      ]);
    }
    specs.push({
      armIndex: i,
      points,
      radiusStart: 0.22,
      radiusEnd: 0.12,
    });
  }
  return specs;
}

export interface TreeRimClusterSpec {
  position: [number, number, number];
  trunkScale: [number, number, number];
  crownOffsets: Array<{
    offset: [number, number, number];
    scale: [number, number, number];
    colorHex: string;
  }>;
  rotationY: number;
}

/**
 * Generates dense composite Mediterranean cypress / olive trees seated directly into the
 * valley berm behind the amphitheatre steps so the horizon displays a natural layered treeline.
 */
export function computeSanctuaryTreeRimClusters(treeCount = 34): TreeRimClusterSpec[] {
  const clusters: TreeRimClusterSpec[] = [];
  const palette = ['#4C5733', '#5A653C', '#3F4829', '#677046', '#46502E'];
  let s = 1939;

  for (let i = 0; i < treeCount; i++) {
    // Wrap northern & lateral rim arc (-PI * 1.18 to +PI * 0.18), keeping south gateway vista open
    const t = treeCount <= 1 ? 0.5 : i / (treeCount - 1);
    const angle = -Math.PI * 1.16 + t * Math.PI * 1.32;
    s = (s * 48271) % 2147483647;
    const band = i % 2 === 0 ? 17.8 : 21.6;
    const radius = band + ((s % 1000) / 1000) * 3.2;
    const x = Number((Math.cos(angle) * radius).toFixed(3));
    const z = Number((Math.sin(angle) * radius).toFixed(3));
    const terrainY = computeValleyTerrainHeight(x, z);

    s = (s * 48271) % 2147483647;
    const sc = 0.86 + ((s % 1000) / 1000) * 0.52;
    const baseY = Number(Math.max(2.05, terrainY - 0.62).toFixed(3));

    clusters.push({
      position: [x, baseY, z],
      trunkScale: [sc * 0.95, sc * 1.08, sc * 0.95],
      rotationY: Number(((i * 1.37) % (Math.PI * 2)).toFixed(3)),
      crownOffsets: [
        {
          offset: [0, 3.1 * sc, 0],
          scale: [1.32 * sc, 0.95 * sc, 1.24 * sc],
          colorHex: palette[i % palette.length],
        },
        {
          offset: [0.68 * sc, 2.75 * sc, 0.36 * sc],
          scale: [0.96 * sc, 0.78 * sc, 0.92 * sc],
          colorHex: palette[(i + 1) % palette.length],
        },
        {
          offset: [-0.62 * sc, 2.82 * sc, -0.34 * sc],
          scale: [0.92 * sc, 0.74 * sc, 0.95 * sc],
          colorHex: palette[(i + 2) % palette.length],
        },
      ],
    });
  }

  return clusters;
}

export interface CanyonCantileverConfig {
  id: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  seed: number;
  strataCount: number;
}

/**
 * Defines overhanging stratified sedimentary canyon cliff formations + smaller satellite shards
 * framing the left and right sky around the helical sanctuary core.
 */
export const CANYON_CANTILEVER_CONFIGS: readonly CanyonCantileverConfig[] = [
  {
    id: 'west-main-overhang',
    position: [-23.8, 5.4, -18.2],
    rotation: [0.04, 0.52, -0.14],
    scale: [8.4, 3.6, 5.2],
    seed: 101,
    strataCount: 4,
  },
  {
    id: 'east-main-overhang',
    position: [24.2, 5.6, -17.8],
    rotation: [-0.04, -0.52, 0.14],
    scale: [8.2, 3.7, 5.0],
    seed: 203,
    strataCount: 4,
  },
  {
    id: 'west-upper-ledge',
    position: [-27.6, 7.2, -9.2],
    rotation: [0.03, 0.88, -0.12],
    scale: [7.4, 3.4, 4.6],
    seed: 307,
    strataCount: 3,
  },
  {
    id: 'east-upper-ledge',
    position: [28.0, 7.1, -8.8],
    rotation: [-0.03, -0.9, 0.12],
    scale: [7.4, 3.5, 4.6],
    seed: 409,
    strataCount: 3,
  },
  {
    id: 'west-sky-shard-a',
    position: [-19.4, 6.2, -24.8],
    rotation: [0.06, 0.34, -0.1],
    scale: [6.2, 3.1, 4.0],
    seed: 503,
    strataCount: 2,
  },
  {
    id: 'east-sky-shard-a',
    position: [19.8, 6.1, -24.4],
    rotation: [-0.05, -0.36, 0.1],
    scale: [6.0, 3.1, 3.9],
    seed: 607,
    strataCount: 2,
  },
];

/**
 * Generates stratified sedimentary rock vertex displacement + rich terracotta-ochre mineral color gradient
 * for angular fractured sandstone cliff overhangs.
 */
export function displaceStratifiedRockVertices(
  positions: Float32Array,
  seed: number
): Float32Array {
  const colors = new Float32Array(positions.length);

  for (let i = 0; i < positions.length; i += 3) {
    let x = positions[i + 0];
    let y = positions[i + 1];
    let z = positions[i + 2];

    const nLarge = fbm2D(x * 1.4 + seed * 0.17, z * 1.4 - seed * 0.11, 3, seed);
    const strataWave = Math.sin(y * 7.5 + nLarge * 2.2) * 0.16;
    const ridgeFracture = (fbm2D(x * 2.8 + y * 1.9, z * 2.8, 2, seed + 55) - 0.5) * 0.36;

    const undersideTaper = y < 0 ? 1 + y * 0.36 : 1.0;
    const flatTopClip = y > 0.42 ? 0.42 + (y - 0.42) * 0.32 : y;

    x = (x * undersideTaper + ridgeFracture * Math.sign(x || 1)) * (0.94 + strataWave);
    y = flatTopClip + (nLarge - 0.5) * 0.14;
    z = (z * undersideTaper + ridgeFracture * 0.65) * (0.94 + strataWave * 0.7);

    positions[i + 0] = x;
    positions[i + 1] = y;
    positions[i + 2] = z;

    // Warm ochre-sandstone sedimentary strata matching sunlit limestone courtyard cliffs
    const strataBand = 0.5 + 0.5 * Math.sin(y * 10.5 + nLarge * 3.0);
    const elevT = Math.max(0, Math.min(1, (y + 0.55) / 1.05));
    const r = Math.min(1, 0.72 + elevT * 0.14 + strataBand * 0.06);
    const g = Math.min(1, 0.56 + elevT * 0.13 + strataBand * 0.05);
    const b = Math.min(1, 0.44 + elevT * 0.11 + strataBand * 0.04);

    colors[i + 0] = Number(r.toFixed(4));
    colors[i + 1] = Number(g.toFixed(4));
    colors[i + 2] = Number(b.toFixed(4));
  }

  return colors;
}

export interface CeramicTileSample {
  height: number;
  isMortar: boolean;
  bevelMask: number;
  kilnShade: number;
  speckle: number;
}

/**
 * Pure deterministic sample for kiln-fired glazed architectural ceramic tiles
 * (running-bond subway tiles, square gallery floor tiles, or vertically fluted ceramic dado panels).
 * Zero DOM dependencies so tile bevels, mortar seams, and kiln shade remain unit-tested.
 */
export function computeCeramicTileRelief(
  u: number,
  v: number,
  options: {
    cols?: number;
    rows?: number;
    bondOffset?: number;
    mortarWidth?: number;
    bevelWidth?: number;
    fluteCount?: number;
    seed?: number;
  } = {}
): CeramicTileSample {
  const {
    cols = 4,
    rows = 8,
    bondOffset = 0.5,
    mortarWidth = 0.045,
    bevelWidth = 0.1,
    fluteCount = 0,
    seed = 1924,
  } = options;

  const wu = ((u % 1) + 1) % 1;
  const wv = ((v % 1) + 1) % 1;

  const rowFloat = wv * rows;
  const rowIdx = Math.floor(rowFloat);
  const ty = rowFloat - rowIdx;

  const shiftedU = wu * cols + (rowIdx % 2 === 1 ? bondOffset : 0);
  const colIdx = Math.floor(shiftedU) % cols;
  const tx = shiftedU - Math.floor(shiftedU);

  // Physical aspect-adjusted distance to tile perimeter so horizontal & vertical mortar joints match
  const edgeX = Math.min(tx, 1 - tx);
  const edgeY = Math.min(ty, 1 - ty);
  const aspectRatio = rows / Math.max(1, cols);
  const mortarX = mortarWidth * (cols / rows);
  const mortarY = mortarWidth * (aspectRatio >= 1 ? 1 : rows / Math.max(1, cols));

  const normEdge = Math.min(
    edgeX / Math.max(0.001, mortarX),
    edgeY / Math.max(0.001, mortarY)
  );
  const isMortar = normEdge < 1.0;

  // Deterministic per-tile slight kiln firing hue/value shift + glaze surface speckles
  const tileHash = hash2D(colIdx, rowIdx, seed);
  const kilnShade = 0.94 + tileHash * 0.12;
  const speckle = fbm2D(wu * 28, wv * 28, 2, seed + 307);

  if (isMortar) {
    const groutNoise = fbm2D(wu * 36, wv * 36, 2, seed + 911);
    return {
      height: Number((0.14 + groutNoise * 0.08).toFixed(4)),
      isMortar: true,
      bevelMask: 0,
      kilnShade: Number(kilnShade.toFixed(4)),
      speckle: Number(speckle.toFixed(4)),
    };
  }

  // Soft pillowed bevel shoulder rising from mortar groove to glossy glazed tile belly
  const bevelDist = Math.min(edgeX - mortarX, (edgeY - mortarY) * 0.85);
  const bevelNorm = Math.max(0, Math.min(1, bevelDist / Math.max(0.005, bevelWidth)));
  const pillow = Math.sin(bevelNorm * (Math.PI / 2));

  // Optional vertical architectural ceramic fluting (concave/convex ribbed dado panels)
  let fluteRelief = 0;
  if (fluteCount > 0) {
    const flutePhase = ((tx - mortarX) / Math.max(0.01, 1 - mortarX * 2)) * fluteCount;
    fluteRelief = Math.sin(flutePhase * Math.PI * 2) * 0.14 * bevelNorm;
  }

  // Gentle organic hand-pressed glaze ripple across tile center
  const glazeWave = (tileableFbm2D(wu, wv, 4, 2, seed + 523) - 0.5) * 0.07;
  const height = Math.max(0.18, Math.min(1, 0.56 + pillow * 0.28 + fluteRelief + glazeWave));

  return {
    height: Number(height.toFixed(4)),
    isMortar: false,
    bevelMask: Number(pillow.toFixed(4)),
    kilnShade: Number(kilnShade.toFixed(4)),
    speckle: Number(speckle.toFixed(4)),
  };
}

export interface RadialMosaicSample {
  height: number;
  isMortar: boolean;
  ringBandIndex: number;
}

/**
 * Pure deterministic sample for concentric radial rotunda mosaic floor tiles
 * (matching honed rose-cream travertine slabs inlaid with glazed ceramic tessera borders).
 */
export function computeRadialMosaicRelief(nx: number, ny: number): RadialMosaicSample {
  const r = Math.hypot(nx, ny);
  const angle = Math.atan2(ny, nx);
  const rings = 12;
  const radialPos = r * rings;
  const ringIdx = Math.floor(radialPos);
  const fracR = radialPos - ringIdx;

  // Radial ring grout + staggered circumferential stone/ceramic block joints
  const radialGrout = fracR < 0.05 || fracR > 0.95;
  const sectorCount = Math.max(12, Math.round(10 + ringIdx * 5));
  const sectorAngle = (Math.PI * 2) / sectorCount;
  const normTheta = (((angle + Math.PI) / sectorAngle) + (ringIdx % 2) * 0.5) % 1;
  const spokeGrout = normTheta < 0.045 || normTheta > 0.955;

  const isMortar = radialGrout || spokeGrout;
  const pillow = isMortar
    ? 0
    : Math.min(1, Math.min(fracR, 1 - fracR) * 5.2, Math.min(normTheta, 1 - normTheta) * 5.2);

  return {
    height: Number((isMortar ? 0.16 : 0.62 + pillow * 0.28).toFixed(4)),
    isMortar,
    ringBandIndex: ringIdx,
  };
}

export interface TeakWoodPlankSample {
  height: number;
  isSeam: boolean;
  grainWave: number;
  heartwoodMix: number;
  plankShade: number;
}

/**
 * Pure deterministic Burmese teak hardwood plank/slat generator for museum joinery,
 * slotted benches, ceiling coffers, and parquetry runners.
 */
export function computeTeakWoodPlankSample(
  u: number,
  v: number,
  options: {
    planksAcrossV?: number;
    buttJointsAcrossU?: number;
    seamWidth?: number;
    seed?: number;
  } = {}
): TeakWoodPlankSample {
  const {
    planksAcrossV = 6,
    buttJointsAcrossU = 2,
    seamWidth = 0.036,
    seed = 1927,
  } = options;

  const wu = ((u % 1) + 1) % 1;
  const wv = ((v % 1) + 1) % 1;

  const plankRowFloat = wv * planksAcrossV;
  const rowIdx = Math.floor(plankRowFloat);
  const tv = plankRowFloat - rowIdx;

  const stagger = (rowIdx % 3) * 0.37;
  const plankColFloat = (wu + stagger) * buttJointsAcrossU;
  const colIdx = Math.floor(plankColFloat);
  const tu = plankColFloat - colIdx;

  const distEdgeV = Math.min(tv, 1 - tv);
  const distEdgeU = Math.min(tu, 1 - tu) * (planksAcrossV / Math.max(1, buttJointsAcrossU));
  const isSeam = distEdgeV < seamWidth || distEdgeU < seamWidth * 0.72;

  const plankHash = hash2D(colIdx, rowIdx, seed);
  const plankShade = Number((0.88 + plankHash * 0.22).toFixed(4));

  // Anisotropic longitudinal wood fiber + sweeping cathedral growth arcs
  const ringWarp = tileableFbm2D(wu, wv, 3, 3, seed + 17) * 0.42;
  const cathedral = Math.sin((wv * planksAcrossV * 1.45 + ringWarp + plankHash * 2.1) * Math.PI * 2);
  const fineFiber = tileableFbm2D(wu * 0.5, wv * 14, 4, 2, seed + 89);
  const silicaPore = tileableFbm2D(wu * 2.5, wv * 22, 6, 2, seed + 211);

  const grainWave = Number(
    Math.max(0, Math.min(1, 0.5 + cathedral * 0.24 + (fineFiber - 0.5) * 0.42)).toFixed(4)
  );
  const heartwoodMix = Number(
    Math.max(0, Math.min(1, 0.45 + cathedral * 0.28 + (silicaPore - 0.5) * 0.32)).toFixed(4)
  );

  if (isSeam) {
    return {
      height: 0.14,
      isSeam: true,
      grainWave,
      heartwoodMix,
      plankShade,
    };
  }

  const edgeBevel = Math.min(1, Math.min(distEdgeV - seamWidth, distEdgeU - seamWidth * 0.72) / 0.08);
  const height = Math.max(
    0.25,
    Math.min(1, 0.58 + edgeBevel * 0.22 + (fineFiber - 0.5) * 0.12 - (silicaPore > 0.78 ? 0.08 : 0))
  );

  return {
    height: Number(height.toFixed(4)),
    isSeam: false,
    grainWave,
    heartwoodMix,
    plankShade,
  };
}

export interface MarbleSlabFloorSample {
  height: number;
  isMortar: boolean;
  veinIntensity: number;
  slabShade: number;
  specularMask: number;
}

/**
 * Pure deterministic large-format honed & book-matched marble floor slab generator
 * with crisp hairline grout joints, flowing mineral veins, and specular polish modulation.
 */
export function computeInteriorMarbleSlabSample(
  u: number,
  v: number,
  options: {
    cols?: number;
    rows?: number;
    bondOffset?: number;
    mortarWidth?: number;
    seed?: number;
  } = {}
): MarbleSlabFloorSample {
  const {
    cols = 3,
    rows = 3,
    bondOffset = 0,
    mortarWidth = 0.022,
    seed = 1933,
  } = options;

  const wu = ((u % 1) + 1) % 1;
  const wv = ((v % 1) + 1) % 1;

  const rFloat = wv * rows;
  const rIdx = Math.floor(rFloat);
  const tv = rFloat - rIdx;

  const cFloat = wu * cols + (rIdx % 2 === 1 ? bondOffset : 0);
  const cIdx = Math.floor(cFloat);
  const tu = cFloat - cIdx;

  // Book-match mirroring on alternating slabs for genuine luxury architectural stone
  const bookU = cIdx % 2 === 1 ? 1 - tu : tu;
  const bookV = rIdx % 2 === 1 ? 1 - tv : tv;

  const edgeX = Math.min(tu, 1 - tu);
  const edgeY = Math.min(tv, 1 - tv);
  const isMortar = edgeX < mortarWidth || edgeY < mortarWidth;

  const slabHash = hash2D(cIdx, rIdx, seed);
  const slabShade = Number((0.94 + slabHash * 0.11).toFixed(4));

  // Domain-warped diagonal mineral calcite veining
  const warpA = fbm2D(bookU * 3.1 + slabHash * 4.0, bookV * 3.1, 3, seed + 31);
  const warpB = fbm2D(bookU * 6.4, bookV * 6.4 - slabHash * 3.0, 2, seed + 77);
  const diag = bookU * 0.85 + bookV * 0.65 + warpA * 0.55;
  const ridgeA = 1 - Math.min(1, Math.abs(Math.sin(diag * Math.PI * 2.6)) * 3.8);
  const ridgeB = 1 - Math.min(1, Math.abs(Math.sin((diag * 1.9 + warpB * 0.45) * Math.PI * 3.2)) * 4.4);
  const veinIntensity = Number(Math.max(0, Math.min(1, ridgeA * 0.68 + ridgeB * 0.42)).toFixed(4));

  if (isMortar) {
    return {
      height: 0.16,
      isMortar: true,
      veinIntensity: 0,
      slabShade,
      specularMask: 0.08,
    };
  }

  const microHone = tileableFbm2D(wu, wv, 8, 2, seed + 149);
  const bevel = Math.min(1, Math.min(edgeX - mortarWidth, edgeY - mortarWidth) / 0.045);
  const height = Number((0.64 + bevel * 0.24 + (microHone - 0.5) * 0.05 - veinIntensity * 0.04).toFixed(4));
  const specularMask = Number(Math.max(0.45, Math.min(1, 0.88 * bevel - veinIntensity * 0.14)).toFixed(4));

  return {
    height,
    isMortar: false,
    veinIntensity,
    slabShade,
    specularMask,
  };
}

export interface CinemaForestTreeSpec {
  species: 'broadleaf' | 'cypress';
  position: [number, number, number];
  trunkScale: [number, number, number];
  rotationY: number;
  tier: 'near' | 'mid' | 'ridge';
  canopyClusters: Array<{
    offset: [number, number, number];
    scale: [number, number, number];
    colorHex: string;
  }>;
}

export interface CinemaForestShrubSpec {
  position: [number, number, number];
  scale: [number, number, number];
  rotationY: number;
  colorHex: string;
}

/**
 * Generates a cinema-grade multi-species, multi-depth woodland surrounding the entire museum
 * premises (`near` perimeter grove r=17.4..23.5, `mid` dense woodland r=24..36, `ridge` timberline
 * r=37..51) while keeping the south foreground approach corridor clear for unobstructed camera vistas.
 */
export function computeCinemaForestLayout(treeCount = 156): {
  trees: CinemaForestTreeSpec[];
  shrubs: CinemaForestShrubSpec[];
} {
  const broadleafPalette = [
    '#3B4A27',
    '#4A5B32',
    '#56683A',
    '#2F3D1F',
    '#637444',
    '#45532E',
  ];
  const cypressPalette = ['#2B3B21', '#354629', '#3F5230', '#25331C'];
  const shrubPalette = ['#4E5E35', '#5C6C40', '#3C4B28', '#6B794B'];

  const trees: CinemaForestTreeSpec[] = [];
  const shrubs: CinemaForestShrubSpec[] = [];
  let s = 194508;

  const nextRand = () => {
    s = (s * 48271) % 2147483647;
    return (s % 10000) / 10000;
  };

  for (let i = 0; i < treeCount; i++) {
    // 3 layered depth belts around the circular rotunda basin
    const tierRoll = i % 10;
    const tier: CinemaForestTreeSpec['tier'] =
      tierRoll < 3 ? 'near' : tierRoll < 7 ? 'mid' : 'ridge';

    const minR = tier === 'near' ? 22.0 : tier === 'mid' ? 27.4 : 38.2;
    const maxR = tier === 'near' ? 26.4 : tier === 'mid' ? 36.8 : 51.0;

    // Distribute full 360° while parting cleanly around south camera approach (+X/+Z vista sector)
    let angle = (i / treeCount) * Math.PI * 2 + (nextRand() - 0.5) * 0.18;
    const radius = minR + nextRand() * (maxR - minR);
    let x = Math.cos(angle) * radius;
    let z = Math.sin(angle) * radius;

    // Keep foreground camera arrival corridor around [x: -5.5..12, z: 8.5..26.5] open on near/mid tiers
    if (tier !== 'ridge') {
      let guard = 0;
      const steerDir = x >= 3.25 ? -0.68 : 0.78;
      while (guard < 4 && x > -5.5 && x < 12.0 && z > 8.5 && z < 26.5) {
        angle += steerDir;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
        guard++;
      }
    }

    const terrainY = computeValleyTerrainHeight(x, z);
    const species: CinemaForestTreeSpec['species'] = i % 3 === 1 ? 'cypress' : 'broadleaf';
    const scaleBase =
      tier === 'near'
        ? 0.92 + nextRand() * 0.48
        : tier === 'mid'
        ? 1.15 + nextRand() * 0.58
        : 1.45 + nextRand() * 0.72;

    const rotY = Number((nextRand() * Math.PI * 2).toFixed(3));
    const baseY = Number((terrainY - 0.35).toFixed(3));

    if (species === 'cypress') {
      const tufts: CinemaForestTreeSpec['canopyClusters'] = [];
      const tierCount = 8;
      for (let t = 0; t < tierCount; t++) {
        const frac = t / (tierCount - 1); // 0 bottom .. 1 crown tip
        const widthFactor = Math.sin((1 - frac * 0.84) * Math.PI * 0.68) * 1.2 + 0.22;
        const jx = (nextRand() - 0.5) * 0.22 * scaleBase * widthFactor;
        const jz = (nextRand() - 0.5) * 0.22 * scaleBase * widthFactor;
        tufts.push({
          offset: [
            Number(jx.toFixed(3)),
            Number(((0.82 + frac * 4.25) * scaleBase).toFixed(3)),
            Number(jz.toFixed(3)),
          ],
          scale: [
            Number((1.28 * widthFactor * scaleBase).toFixed(3)),
            Number(((1.3 - frac * 0.25) * scaleBase).toFixed(3)),
            Number((1.28 * widthFactor * scaleBase).toFixed(3)),
          ],
          colorHex: cypressPalette[(i + t) % cypressPalette.length],
        });
      }
      trees.push({
        species: 'cypress',
        position: [Number(x.toFixed(3)), baseY, Number(z.toFixed(3))],
        trunkScale: [scaleBase * 0.56, scaleBase * 1.42, scaleBase * 0.56],
        rotationY: rotY,
        tier,
        canopyClusters: tufts,
      });
    } else {
      const trunkW = scaleBase * (0.92 + nextRand() * 0.24);
      const trunkH = scaleBase * (1.02 + nextRand() * 0.28);
      const clusters: CinemaForestTreeSpec['canopyClusters'] = [];
      const clusterCount = 14;
      for (let c = 0; c < clusterCount; c++) {
        const isInnerHeart = c < 2;
        const isLowerSkirt = c >= 2 && c < 5;
        const phi = (c / clusterCount) * Math.PI * 2 + nextRand() * 0.52;
        const ringRad = isInnerHeart
          ? 0.22 * scaleBase
          : isLowerSkirt
          ? (0.68 + nextRand() * 0.72) * scaleBase
          : (0.82 + nextRand() * 0.98) * scaleBase;
        const ox = Math.cos(phi) * ringRad;
        const oz = Math.sin(phi) * ringRad;
        const oy =
          (isInnerHeart
            ? 2.95 + c * 0.28
            : isLowerSkirt
            ? 1.48 + nextRand() * 0.62
            : 2.12 + nextRand() * 1.48) * trunkH;
        const puffScale = (isInnerHeart ? 1.52 : isLowerSkirt ? 1.24 + nextRand() * 0.36 : 1.06 + nextRand() * 0.54) * scaleBase;
        clusters.push({
          offset: [Number(ox.toFixed(3)), Number(oy.toFixed(3)), Number(oz.toFixed(3))],
          scale: [
            Number((puffScale * (1.08 + nextRand() * 0.22)).toFixed(3)),
            Number((puffScale * (0.84 + nextRand() * 0.22)).toFixed(3)),
            Number((puffScale * (1.04 + nextRand() * 0.24)).toFixed(3)),
          ],
          colorHex: isInnerHeart
            ? c === 0
              ? '#26341B'
              : '#2E3C21'
            : broadleafPalette[(i + c) % broadleafPalette.length],
        });
      }
      trees.push({
        species: 'broadleaf',
        position: [Number(x.toFixed(3)), baseY, Number(z.toFixed(3))],
        trunkScale: [trunkW, trunkH, trunkW],
        rotationY: rotY,
        tier,
        canopyClusters: clusters,
      });
    }

    // Seed dense woodland undergrowth fern & maquis shrub clusters along near/mid terrain
    if (tier !== 'ridge') {
      for (let sIdx = 0; sIdx < (tier === 'near' ? 2 : 1); sIdx++) {
        const sx = x + (nextRand() - 0.5) * 2.8;
        const sz = z + (nextRand() - 0.5) * 2.8;
        const sy = computeValleyTerrainHeight(sx, sz) - 0.08;
        const sc = 1.05 + nextRand() * 0.95;
        shrubs.push({
          position: [Number(sx.toFixed(3)), Number(sy.toFixed(3)), Number(sz.toFixed(3))],
          scale: [sc * 1.38, sc * 0.95, sc * 1.32],
          rotationY: Number((nextRand() * Math.PI * 2).toFixed(3)),
          colorHex: shrubPalette[shrubs.length % shrubPalette.length],
        });
      }
    }
  }

  return { trees, shrubs };
}

export interface AshlarLimestoneSample {
  height: number;
  isRevealJoint: boolean;
  bevelMask: number;
  blockShade: number;
  porosity: number;
}

/**
 * Pure deterministic honed ashlar limestone / architectural precast travertine panel sampler.
 * Produces crisp recessed dark shadow-reveal courses (`2.5cm`), fine chamfered block margins,
 * sedimentary grain, and per-stone mineral tone variation for monument facades and steps.
 */
export function computeAshlarLimestoneSample(
  u: number,
  v: number,
  options: {
    cols?: number;
    rows?: number;
    bondOffset?: number;
    jointWidth?: number;
    bevelWidth?: number;
    seed?: number;
  } = {}
): AshlarLimestoneSample {
  const {
    cols = 4,
    rows = 6,
    bondOffset = 0.5,
    jointWidth = 0.016,
    bevelWidth = 0.04,
    seed = 1918,
  } = options;

  const wu = ((u % 1) + 1) % 1;
  const wv = ((v % 1) + 1) % 1;

  const rowFloat = wv * rows;
  const rowIdx = Math.floor(rowFloat);
  const tv = rowFloat - rowIdx;

  const colFloat = wu * cols + (rowIdx % 2 === 1 ? bondOffset : 0);
  const colIdx = Math.floor(colFloat);
  const tu = colFloat - colIdx;

  const edgeX = Math.min(tu, 1 - tu);
  const edgeY = Math.min(tv, 1 - tv);
  const jointX = jointWidth * (cols / Math.max(1, rows));
  const jointY = jointWidth;

  const normEdge = Math.min(
    edgeX / Math.max(0.001, jointX),
    edgeY / Math.max(0.001, jointY)
  );
  const isRevealJoint = normEdge < 1.0;

  const stoneHash = hash2D(colIdx, rowIdx, seed);
  const blockShade = Number((0.91 + stoneHash * 0.16).toFixed(4));

  // Sedimentary horizontal travertine veins + fine mineral pitting
  const warp = tileableFbm2D(wu, wv, 3, 2, seed + 43) * 0.24;
  const strata = 0.5 + 0.5 * Math.sin((wv * 5.0 + warp + stoneHash * 1.4) * Math.PI * 2);
  const finePore = tileableFbm2D(wu * 2.5, wv * 5.0, 6, 3, seed + 173);
  const porosity = Number(Math.max(0, Math.min(1, strata * 0.42 + finePore * 0.58)).toFixed(4));

  if (isRevealJoint) {
    return {
      height: Number((0.11 + finePore * 0.04).toFixed(4)),
      isRevealJoint: true,
      bevelMask: 0,
      blockShade,
      porosity,
    };
  }

  const bevelDist = Math.min(edgeX - jointX, (edgeY - jointY) * 0.9);
  const bevelMask = Number(Math.max(0, Math.min(1, bevelDist / Math.max(0.004, bevelWidth))).toFixed(4));
  const height = Number(
    Math.max(0.22, Math.min(1, 0.58 + bevelMask * 0.26 + (porosity - 0.5) * 0.14)).toFixed(4)
  );

  return {
    height,
    isRevealJoint: false,
    bevelMask,
    blockShade,
    porosity,
  };
}

export interface CurtainWallBaySpec {
  bayIndex: number;
  angleRad: number;
  bayMidAngleRad: number;
  mullionPosition: [number, number, number];
  rotationY: number;
  isEndMullion: boolean;
  interiorPierPosition: [number, number, number];
  ceilingLightPositionLower: [number, number, number];
  ceilingLightPositionMid: [number, number, number];
  ceilingLightPositionUpper: [number, number, number];
  soffitDownlightPosition: [number, number, number];
}

export interface MonumentColonnadeLayout {
  columns: Array<{
    index: number;
    angleRad: number;
    position: [number, number, number];
    uplightPosition: [number, number, number];
  }>;
  curtainWallBays: CurtainWallBaySpec[];
  landscapeUplightTrees: Array<{
    position: [number, number, number];
    height: number;
    radius: number;
    species: 'palm' | 'cypress';
  }>;
  arcStart: number;
  arcEnd: number;
  colonnadeRadius: number;
  glassFacadeRadius: number;
  interiorWallRadius: number;
}

/**
 * Normalizes raw ExtrudeGeometry world-meter UVs on cylindrical/curved architectural rings
 * (stylobate, cornice, amphitheatre steps) to physical stone course proportions so ashlar
 * shadow-reveal seams render razor-sharp instead of stretched or over-tiled.
 */
export function normalizeCylindricalArcGeometryUVs(
  positions: ArrayLike<number>,
  uvs: Float32Array,
  options: {
    metersPerTileU?: number;
    metersPerTileV?: number;
  } = {}
): void {
  const { metersPerTileU = 2.8, metersPerTileV = 1.6 } = options;
  const vertexCount = Math.min(Math.floor(positions.length / 3), Math.floor(uvs.length / 2));

  for (let i = 0; i < vertexCount; i++) {
    const x = positions[i * 3 + 0];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    const r = Math.hypot(x, z);
    let theta = Math.atan2(z, x);
    // Keep western flank (-PI) continuous with northern arc (-PI/2) so ashlar seams never jump at z=0
    if (theta > Math.PI * 0.35) {
      theta -= Math.PI * 2;
    }
    const arcMeters = theta * Math.max(1, r);

    uvs[i * 2 + 0] = arcMeters / metersPerTileU;
    uvs[i * 2 + 1] = (y + r * 0.35) / metersPerTileV;
  }
}

/**
 * Pure deterministic layout for the Great War Museum curved monumental colonnade,
 * 2-story bronze-mullioned architectural glass gallery wing behind the columns,
 * recessed cornice soffit downlights, and warm-uplit forecourt architectural specimen trees.
 */
export function computeMonumentColonnadeLayout(options: {
  columnCount?: number;
  curtainBayCount?: number;
  arcStart?: number;
  arcEnd?: number;
} = {}): MonumentColonnadeLayout {
  const {
    columnCount = 16,
    curtainBayCount = 32,
    arcStart = -Math.PI * 1.04,
    arcEnd = Math.PI * 0.04,
  } = options;

  const colonnadeRadius = 16.65;
  const glassFacadeRadius = 18.05;
  const interiorWallRadius = 20.45;
  const soffitRadius = 16.95;

  const columns: MonumentColonnadeLayout['columns'] = [];
  for (let i = 0; i < columnCount; i++) {
    const t = columnCount <= 1 ? 0.5 : i / (columnCount - 1);
    const a = arcStart + t * (arcEnd - arcStart);
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    columns.push({
      index: i,
      angleRad: Number(a.toFixed(5)),
      position: [Number((cosA * colonnadeRadius).toFixed(3)), 3.22, Number((sinA * colonnadeRadius).toFixed(3))],
      uplightPosition: [
        Number((cosA * (colonnadeRadius - 0.52)).toFixed(3)),
        3.25,
        Number((sinA * (colonnadeRadius - 0.52)).toFixed(3)),
      ],
    });
  }

  const curtainWallBays: CurtainWallBaySpec[] = [];
  const stepA = (arcEnd - arcStart) / curtainBayCount;
  for (let b = 0; b <= curtainBayCount; b++) {
    const t = b / curtainBayCount;
    const a = arcStart + t * (arcEnd - arcStart);
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const bayMidA = a + stepA * 0.5;
    const midCos = Math.cos(bayMidA);
    const midSin = Math.sin(bayMidA);
    const lightRadius = (glassFacadeRadius + interiorWallRadius) * 0.5;

    curtainWallBays.push({
      bayIndex: b,
      angleRad: Number(a.toFixed(5)),
      bayMidAngleRad: Number(bayMidA.toFixed(5)),
      mullionPosition: [
        Number((cosA * glassFacadeRadius).toFixed(3)),
        5.55,
        Number((sinA * glassFacadeRadius).toFixed(3)),
      ],
      rotationY: Number((-a).toFixed(5)),
      isEndMullion: b === curtainBayCount,
      interiorPierPosition: [
        Number((cosA * (lightRadius + 0.42)).toFixed(3)),
        5.55,
        Number((sinA * (lightRadius + 0.42)).toFixed(3)),
      ],
      ceilingLightPositionLower: [
        Number((midCos * lightRadius).toFixed(3)),
        4.26,
        Number((midSin * lightRadius).toFixed(3)),
      ],
      ceilingLightPositionMid: [
        Number((midCos * lightRadius).toFixed(3)),
        5.32,
        Number((midSin * lightRadius).toFixed(3)),
      ],
      ceilingLightPositionUpper: [
        Number((midCos * lightRadius).toFixed(3)),
        7.58,
        Number((midSin * lightRadius).toFixed(3)),
      ],
      soffitDownlightPosition: [
        Number((midCos * soffitRadius).toFixed(3)),
        7.82,
        Number((midSin * soffitRadius).toFixed(3)),
      ],
    });
  }

  // Sculpted forecourt palms & architectural cypresses grounded in clear outer plaza zones
  // outside both the helical ramp deck and main doorway sightlines.
  const landscapeUplightTrees: MonumentColonnadeLayout['landscapeUplightTrees'] = [
    { position: [-12.6, 0.02, 5.8], height: 5.0, radius: 0.17, species: 'palm' },
    { position: [-14.4, 0.02, 2.2], height: 5.5, radius: 0.18, species: 'cypress' },
    { position: [-9.2, 0.02, 10.6], height: 5.2, radius: 0.17, species: 'palm' },
    { position: [9.2, 0.02, 10.6], height: 5.2, radius: 0.17, species: 'palm' },
    { position: [14.4, 0.02, 2.2], height: 5.5, radius: 0.18, species: 'cypress' },
    { position: [12.6, 0.02, 5.8], height: 5.0, radius: 0.17, species: 'palm' },
  ];

  return {
    columns,
    curtainWallBays,
    landscapeUplightTrees,
    arcStart,
    arcEnd,
    colonnadeRadius,
    glassFacadeRadius,
    interiorWallRadius,
  };
}

export interface PavilionBaySpec {
  bayIndex: number;
  mullionX: number;
  bayCenterX: number;
  hasInteriorColumn: boolean;
}

export interface PavilionCeilingStripSpec {
  floorIndex: number; // 0..3 (Ground .. 4th tier)
  position: [number, number, number];
  width: number;
  depth: number;
}

export interface PavilionThresholdLayout {
  width: number;
  height: number;
  floorHeights: Array<{ floorIndex: number; bottomY: number; topY: number; ceilingLightY: number }>;
  bays: PavilionBaySpec[];
  ceilingStrips: PavilionCeilingStripSpec[];
  interiorColumns: Array<{ position: [number, number, number] }>;
  canopySoffitLights: Array<{ position: [number, number, number] }>;
  medianPalms: Array<{ position: [number, number, number]; height: number; frondCount: number }>;
  medianHedges: Array<{ position: [number, number, number]; width: number; height: number; depth: number }>;
  medianCypresses: Array<{ position: [number, number, number]; height: number }>;
  apronTrees: Array<{ position: [number, number, number]; height: number }>;
  skylineTowers: Array<{
    id: string;
    kind: 'terracotta' | 'curved_glass' | 'neo_deco_spire' | 'annex_grid';
    position: [number, number, number];
    width: number;
    depth: number;
    height: number;
    rotationY: number;
  }>;
}

/**
 * Pure deterministic spatial layout mirroring the architectural dusk glass-and-limestone
 * 4-tier threshold complex: 14-bay curtain wall, projecting cream limestone corner stair hall,
 * 4 interior lit gallery floors, stone-curbed median palms/hedges, and dusk skyline towers.
 */
export function computePavilionThresholdLayout(): PavilionThresholdLayout {
  const width = 34.0;
  const height = 12.6;
  const startX = -12.6;
  const endX = 17.0;
  const bayCount = 13;
  const bayWidth = (endX - startX) / bayCount;

  const floorHeights = [
    { floorIndex: 0, bottomY: 0.0, topY: 3.55, ceilingLightY: 3.22 },
    { floorIndex: 1, bottomY: 3.88, topY: 6.58, ceilingLightY: 6.28 },
    { floorIndex: 2, bottomY: 6.72, topY: 9.42, ceilingLightY: 9.12 },
    { floorIndex: 3, bottomY: 9.56, topY: 12.24, ceilingLightY: 11.96 },
  ];

  const bays: PavilionBaySpec[] = [];
  for (let i = 0; i <= bayCount; i++) {
    const mullionX = Number((startX + i * bayWidth).toFixed(3));
    const bayCenterX = Number((mullionX + bayWidth * 0.5).toFixed(3));
    bays.push({
      bayIndex: i,
      mullionX,
      bayCenterX,
      hasInteriorColumn: i > 0 && i < bayCount && i % 2 === 0,
    });
  }

  const ceilingStrips: PavilionCeilingStripSpec[] = [];
  for (const fl of floorHeights) {
    for (let i = 0; i < bayCount; i++) {
      const cx = bays[i].bayCenterX;
      // Front & mid-depth warm linear luminaire rows per bay visible through curtain-wall glass
      ceilingStrips.push({
        floorIndex: fl.floorIndex,
        position: [cx, fl.ceilingLightY, -2.0],
        width: Number((bayWidth * 0.72).toFixed(3)),
        depth: 0.24,
      });
      ceilingStrips.push({
        floorIndex: fl.floorIndex,
        position: [cx, fl.ceilingLightY, -4.5],
        width: Number((bayWidth * 0.72).toFixed(3)),
        depth: 0.24,
      });
    }
  }

  const interiorColumns: PavilionThresholdLayout['interiorColumns'] = [];
  for (const bay of bays) {
    if (!bay.hasInteriorColumn) continue;
    interiorColumns.push({ position: [bay.mullionX, 6.12, -2.8] });
    interiorColumns.push({ position: [bay.mullionX, 6.12, -6.2] });
  }

  const canopySoffitLights: PavilionThresholdLayout['canopySoffitLights'] = [];
  for (let i = 0; i < bayCount; i++) {
    canopySoffitLights.push({
      position: [bays[i].bayCenterX, 3.52, 0.85],
    });
  }

  // Prominent foreground median palms & sculpted hedges aligned to colonnade piers so doors remain 100% clear
  const medianPalms: PavilionThresholdLayout['medianPalms'] = [
    { position: [-11.6, 0, 13.2], height: 5.55, frondCount: 11 },
    { position: [3.72, 0, 13.2], height: 5.4, frondCount: 11 },
    { position: [9.7, 0, 13.2], height: 5.75, frondCount: 12 },
  ];

  const medianHedges: PavilionThresholdLayout['medianHedges'] = [
    { position: [-8.6, 0.48, 13.2], width: 5.6, height: 0.92, depth: 1.25 },
    { position: [-1.4, 0.48, 13.2], width: 6.2, height: 0.92, depth: 1.25 },
    { position: [9.4, 0.48, 13.2], width: 4.9, height: 0.92, depth: 1.25 },
    { position: [17.4, 0.48, 13.2], width: 3.4, height: 0.92, depth: 1.25 },
  ];

  const medianCypresses: PavilionThresholdLayout['medianCypresses'] = [
    { position: [-7.5, 0, 13.2], height: 1.52 },
    { position: [-3.72, 0, 13.2], height: 1.58 },
    { position: [0.0, 0, 13.2], height: 1.55 },
    { position: [7.55, 0, 13.2], height: 1.58 },
  ];

  // Seated strictly beside colonnade piers so ground-floor doorway lintels remain 100% clear
  const apronTrees: PavilionThresholdLayout['apronTrees'] = [
    { position: [-12.6, 0, 2.3], height: 3.05 },
    { position: [-5.6, 0, 2.3], height: 2.9 },
    { position: [0.0, 0, 2.3], height: 3.0 },
    { position: [5.6, 0, 2.3], height: 2.95 },
    { position: [11.4, 0, 2.3], height: 2.9 },
    { position: [16.8, 0, 2.3], height: 3.1 },
  ];

  const skylineTowers: PavilionThresholdLayout['skylineTowers'] = [
    {
      id: 'sky-terracotta-flank',
      kind: 'terracotta',
      position: [-23.8, 0, -16.5],
      width: 6.8,
      depth: 6.5,
      height: 22.0,
      rotationY: 0.14,
    },
    {
      id: 'sky-terracotta-crown',
      kind: 'terracotta',
      position: [-14.2, 0, -23.5],
      width: 8.2,
      depth: 7.2,
      height: 23.2,
      rotationY: -0.08,
    },
    {
      id: 'sky-silver-curve',
      kind: 'curved_glass',
      position: [-3.2, 0, -26.5],
      width: 7.8,
      depth: 7.4,
      height: 24.8,
      rotationY: 0.06,
    },
    {
      id: 'sky-neodeco-left',
      kind: 'neo_deco_spire',
      position: [11.2, 0, -21.0],
      width: 5.8,
      depth: 5.8,
      height: 26.2,
      rotationY: 0,
    },
    {
      id: 'sky-neodeco-right',
      kind: 'neo_deco_spire',
      position: [19.4, 0, -22.5],
      width: 5.8,
      depth: 5.8,
      height: 25.8,
      rotationY: -0.05,
    },
    {
      id: 'sky-annex-right',
      kind: 'annex_grid',
      position: [20.4, 0, -9.2],
      width: 8.2,
      depth: 6.4,
      height: 10.6,
      rotationY: 0,
    },
  ];

  return {
    width,
    height,
    floorHeights,
    bays,
    ceilingStrips,
    interiorColumns,
    canopySoffitLights,
    medianPalms,
    medianHedges,
    medianCypresses,
    apronTrees,
    skylineTowers,
  };
}

/**
 * Generates deterministic sculpted limestone 3D relief heightfield values in [0, 0.24]
 * for the WWI (1914-1918 Western/Eastern/Alpine/Gallipoli fronts) and WWII
 * (1939-1945 Atlantic/Normandy/Steppe/North Africa/Pacific fronts) diorama tables.
 */
export function computeBattleTerrainMapHeight(
  nx: number,
  nz: number,
  period: 'ww1' | 'ww2'
): number {
  const x = Math.max(-1, Math.min(1, nx));
  const z = Math.max(-1, Math.min(1, nz));
  const ridgeSeed = period === 'ww1' ? 1916 : 1944;

  const ridgeNoise = fbm2D((x + 1.4) * 2.1, (z + 1.2) * 2.1, 3, ridgeSeed);
  const fineGrain = fbm2D((x + 3.0) * 5.2, (z + 3.0) * 5.2, 2, ridgeSeed + 53);

  if (period === 'ww1') {
    // Western Front ridges (west-center), Meuse heights (Verdun), Dolomite/Caporetto massif (south-east),
    // Jutland North Sea bathymetric basin (north-west)
    const verdunMassif = Math.exp(-((x + 0.22) ** 2 / 0.14 + (z + 0.18) ** 2 / 0.16)) * 0.125;
    const alpinePeaks = Math.exp(-((x - 0.56) ** 2 / 0.12 + (z - 0.45) ** 2 / 0.1)) * 0.165;
    const gallipoliRidge = Math.exp(-((x - 0.68) ** 2 / 0.08 + (z + 0.48) ** 2 / 0.12)) * 0.105;
    const jutlandBasin = Math.exp(-((x + 0.68) ** 2 / 0.16 + (z + 0.58) ** 2 / 0.14)) * -0.055;
    const riverCut = Math.exp(-Math.pow(z - Math.sin(x * 2.6) * 0.28, 2) / 0.008) * -0.032;
    const h = 0.05 + ridgeNoise * 0.075 + fineGrain * 0.02 + verdunMassif + alpinePeaks + gallipoliRidge + jutlandBasin + riverCut;
    return Number(Math.max(0.012, Math.min(0.25, h)).toFixed(4));
  }

  // WWII: Normandy bocage plateau & Atlantic basin (west), Eastern Steppe / Don-Volga bend (east),
  // Desert El Alamein escarpment (south), Pacific Midway reef shelf (far corner)
  const normandyCliffs = Math.exp(-((x + 0.52) ** 2 / 0.14 + (z + 0.05) ** 2 / 0.14)) * 0.105;
  const steppeHeights = Math.exp(-((x - 0.46) ** 2 / 0.22 + (z + 0.24) ** 2 / 0.18)) * 0.135;
  const desertPlateau = Math.exp(-((x - 0.08) ** 2 / 0.18 + (z - 0.58) ** 2 / 0.11)) * 0.115;
  const atlanticBasin = Math.exp(-((x + 0.78) ** 2 / 0.1 + (z - 0.22) ** 2 / 0.24)) * -0.048;
  const volgaTrench = Math.exp(-Math.pow(x - 0.45 - Math.sin(z * 2.4) * 0.14, 2) / 0.01) * -0.035;
  const h = 0.048 + ridgeNoise * 0.07 + fineGrain * 0.022 + normandyCliffs + steppeHeights + desertPlateau + atlanticBasin + volgaTrench;
  return Number(Math.max(0.012, Math.min(0.25, h)).toFixed(4));
}

export interface BattleTerrainPinSpec {
  battleId: string;
  nx: number; // normalized [-1, 1] along map width
  nz: number; // normalized [-1, 1] along map depth
  sectorLabel: string;
  elevation: number;
}

const BATTLE_MAP_SECTOR_COORDS: Record<string, { nx: number; nz: number; sectorLabel: string }> = {
  // WWI campaigns mapped cleanly across European, Naval, Alpine & Eastern/Aegean relief sectors
  'battle-jutland': { nx: -0.68, nz: -0.58, sectorLabel: 'North Sea' },
  'battle-passchendaele': { nx: -0.56, nz: -0.18, sectorLabel: 'Flanders' },
  'battle-somme': { nx: -0.44, nz: 0.14, sectorLabel: 'Picardy' },
  'battle-marne': { nx: -0.26, nz: 0.42, sectorLabel: 'Marne River' },
  'battle-verdun': { nx: -0.18, nz: -0.18, sectorLabel: 'Meuse Heights' },
  'battle-hundred-days': { nx: 0.04, nz: 0.18, sectorLabel: 'Hindenburg Sector' },
  'battle-tannenberg': { nx: 0.48, nz: -0.48, sectorLabel: 'East Prussia' },
  'battle-caporetto': { nx: 0.56, nz: 0.44, sectorLabel: 'Isonzo Alps' },
  'battle-gallipoli': { nx: 0.68, nz: -0.48, sectorLabel: 'Dardanelles' },
  // WWII campaigns mapped cleanly across Atlantic, European, Mediterranean, Steppe & Pacific relief sectors
  'battle-atlantic': { nx: -0.76, nz: 0.18, sectorLabel: 'North Atlantic' },
  'battle-britain': { nx: -0.58, nz: -0.46, sectorLabel: 'English Channel' },
  'battle-normandy': { nx: -0.48, nz: -0.04, sectorLabel: 'Normandy Coast' },
  'battle-bulge': { nx: -0.14, nz: -0.16, sectorLabel: 'Ardennes Forest' },
  'battle-el-alamein': { nx: 0.08, nz: 0.56, sectorLabel: 'Western Desert' },
  'battle-kursk': { nx: 0.4, nz: -0.34, sectorLabel: 'Kursk Salient' },
  'battle-stalingrad': { nx: 0.58, nz: 0.12, sectorLabel: 'Volga Bend' },
  'battle-midway': { nx: 0.78, nz: -0.52, sectorLabel: 'Central Pacific' },
};

/**
 * Computes normalized map-surface pin coordinates and relief height for every battle of the period.
 */
export function computeBattleTerrainPins(
  period: 'ww1' | 'ww2',
  battleIds: string[]
): BattleTerrainPinSpec[] {
  return battleIds.map((battleId, idx) => {
    const preset = BATTLE_MAP_SECTOR_COORDS[battleId];
    const nx = preset ? preset.nx : Number((-0.7 + ((idx % 5) / 4) * 1.4).toFixed(3));
    const nz = preset ? preset.nz : Number((-0.45 + Math.floor(idx / 5) * 0.9).toFixed(3));
    return {
      battleId,
      nx,
      nz,
      sectorLabel: preset?.sectorLabel ?? `Sector 0${idx + 1}`,
      elevation: computeBattleTerrainMapHeight(nx, nz, period),
    };
  });
}

/**
 * Computes deterministic exploded-assembly local offset [dx, dy, dz] for 3D artefact sub-meshes
 * separated by forensic evidence tier (original core, restored conservation, CGI hypothesis).
 */
export function computeForensicExplodeOffset(input: {
  partIndex: number;
  totalParts: number;
  tier: 'original' | 'restored' | 'cgi';
  spread: number;
  basePosition: [number, number, number];
}): [number, number, number] {
  const s = Math.max(0, Math.min(1, Number.isFinite(input.spread) ? input.spread : 0));
  if (s <= 0.001) return [0, 0, 0];

  const [bx, by, bz] = input.basePosition;
  const centerY = 0.24;
  const vx = bx;
  const vy = by - centerY;
  const vz = bz;
  const radialHoriz = Math.hypot(vx, vz);

  // Golden-angle fallback direction ensures vertically stacked concentric parts fan cleanly apart
  const goldenAngle = input.partIndex * 2.3999632;
  const dirX = radialHoriz > 0.03 ? vx / radialHoriz : Math.cos(goldenAngle);
  const dirZ = radialHoriz > 0.03 ? vz / radialHoriz : Math.sin(goldenAngle);

  const layerScale =
    input.tier === 'cgi' ? 0.36 : input.tier === 'restored' ? 0.24 : 0.15;
  const tierVerticalBias =
    input.tier === 'cgi' ? 0.18 : input.tier === 'restored' ? 0.09 : -0.02;
  const stepRatio =
    input.totalParts > 1 ? input.partIndex / (input.totalParts - 1) - 0.5 : 0;

  const dx = dirX * layerScale * s;
  const dy = (vy * 0.42 + tierVerticalBias + stepRatio * 0.1) * s;
  const dz = dirZ * layerScale * s;

  return [Number(dx.toFixed(4)), Number(dy.toFixed(4)), Number(dz.toFixed(4))];
}


