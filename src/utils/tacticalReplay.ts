import type {
  ReplayWaypoint,
  TacticalFrontlineKeyframe,
  TacticalMilestone,
  TacticalZoneAnnotation,
} from '../data/tacticalReplays';

export interface InterpolatedPoint {
  x: number;
  y: number;
  action?: string;
}

export function clampUnitTime(t: number): number {
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.min(1, t));
}

function easeInOutQuad(u: number): number {
  return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
}

/**
 * Smoothly interpolates a unit token's (x, y) position across normalized waypoints.
 */
export function interpolateUnitPosition(
  waypoints: ReplayWaypoint[],
  rawT: number
): InterpolatedPoint {
  if (waypoints.length === 0) return { x: 50, y: 50 };
  const sorted = [...waypoints].sort((a, b) => a.t - b.t);
  const t = clampUnitTime(rawT);

  if (t <= sorted[0].t) {
    return { x: sorted[0].x, y: sorted[0].y, action: sorted[0].action };
  }
  const last = sorted[sorted.length - 1];
  if (t >= last.t) {
    return { x: last.x, y: last.y, action: last.action };
  }

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t;
      const ratio = span > 0 ? easeInOutQuad((t - a.t) / span) : 0;
      return {
        x: a.x + (b.x - a.x) * ratio,
        y: a.y + (b.y - a.y) * ratio,
        action: ratio > 0.55 ? b.action ?? a.action : a.action,
      };
    }
  }

  return { x: last.x, y: last.y, action: last.action };
}

/**
 * Computes unit heading in degrees (0 = East, 90 = South) using a small forward delta.
 */
export function computeUnitHeadingDeg(waypoints: ReplayWaypoint[], rawT: number): number {
  const t = clampUnitTime(rawT);
  const t0 = Math.max(0, t - 0.02);
  const t1 = Math.min(1, t + 0.02);
  if (t1 - t0 <= 0.0001) return 0;

  const p0 = interpolateUnitPosition(waypoints, t0);
  const p1 = interpolateUnitPosition(waypoints, t1);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  if (Math.hypot(dx, dy) < 0.05) return 0;

  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * Resamples a polyline to an exact point count so frontline keyframes can morph cleanly.
 */
export function resamplePolyline(
  points: Array<[number, number]>,
  targetCount: number
): Array<[number, number]> {
  if (points.length === 0) return [];
  if (points.length === 1 || targetCount <= 1) return [points[0]];

  const lengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    lengths.push(total);
  }
  if (total === 0) return Array.from({ length: targetCount }, () => points[0]);

  const out: Array<[number, number]> = [];
  for (let k = 0; k < targetCount; k += 1) {
    const dist = (k / (targetCount - 1)) * total;
    let seg = 0;
    while (seg < lengths.length - 2 && lengths[seg + 1] < dist) {
      seg += 1;
    }
    const segLen = lengths[seg + 1] - lengths[seg];
    const u = segLen > 0 ? (dist - lengths[seg]) / segLen : 0;
    const p0 = points[seg];
    const p1 = points[seg + 1];
    out.push([p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u]);
  }
  return out;
}

/**
 * Interpolates a frontline curve across keyframes at normalized progress t.
 */
export function interpolateFrontline(
  keyframes: TacticalFrontlineKeyframe[],
  rawT: number,
  sampleCount = 12
): Array<[number, number]> {
  if (keyframes.length === 0) return [];
  const sorted = [...keyframes].sort((a, b) => a.t - b.t);
  const t = clampUnitTime(rawT);

  if (t <= sorted[0].t) return resamplePolyline(sorted[0].points, sampleCount);
  const last = sorted[sorted.length - 1];
  if (t >= last.t) return resamplePolyline(last.points, sampleCount);

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t;
      const ratio = span > 0 ? easeInOutQuad((t - a.t) / span) : 0;
      const pa = resamplePolyline(a.points, sampleCount);
      const pb = resamplePolyline(b.points, sampleCount);
      return pa.map((pt, idx) => [
        pt[0] + (pb[idx][0] - pt[0]) * ratio,
        pt[1] + (pb[idx][1] - pt[1]) * ratio,
      ]);
    }
  }

  return resamplePolyline(last.points, sampleCount);
}

/**
 * Generates historical trail samples from t=0 up to current progress t.
 */
export function getUnitTrailPoints(
  waypoints: ReplayWaypoint[],
  rawT: number,
  maxSamples = 18
): Array<[number, number]> {
  const t = clampUnitTime(rawT);
  if (t <= 0.005 || waypoints.length === 0) return [];
  const count = Math.max(2, Math.ceil(maxSamples * t));
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= count; i += 1) {
    const pt = interpolateUnitPosition(waypoints, (i / count) * t);
    out.push([pt.x, pt.y]);
  }
  return out;
}

/**
 * Converts normalized [0..100] coordinates into a smooth quadratic SVG path string.
 */
export function buildSmoothSvgPath(points: Array<[number, number]>, scale = 1): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${(points[0][0] * scale).toFixed(2)} ${(points[0][1] * scale).toFixed(2)}`;
  if (points.length === 2) {
    return `M ${(points[0][0] * scale).toFixed(2)} ${(points[0][1] * scale).toFixed(2)} L ${(points[1][0] * scale).toFixed(2)} ${(points[1][1] * scale).toFixed(2)}`;
  }

  const pts = points.map(([x, y]) => [x * scale, y * scale] as [number, number]);
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0].toFixed(2)} ${last[1].toFixed(2)}`;
  return d;
}

export function getActiveZonesAtTime(
  zones: TacticalZoneAnnotation[],
  rawT: number
): TacticalZoneAnnotation[] {
  const t = clampUnitTime(rawT);
  return zones.filter((z) => t >= z.tStart - 0.001 && t <= z.tEnd + 0.001);
}

export function getActiveMilestoneIndex(milestones: TacticalMilestone[], rawT: number): number {
  if (milestones.length === 0) return 0;
  const t = clampUnitTime(rawT);
  let active = 0;
  for (let i = 0; i < milestones.length; i += 1) {
    if (t + 0.005 >= milestones[i].t) active = i;
  }
  return active;
}

export function formatReplayPercent(rawT: number): string {
  return `${Math.round(clampUnitTime(rawT) * 100)}%`;
}
