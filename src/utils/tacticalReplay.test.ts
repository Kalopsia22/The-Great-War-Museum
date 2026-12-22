import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getBattleTacticalReplay, TACTICAL_REPLAYS } from '../data/tacticalReplays';
import {
  buildSmoothSvgPath,
  clampUnitTime,
  computeUnitHeadingDeg,
  formatReplayPercent,
  getActiveMilestoneIndex,
  getActiveZonesAtTime,
  getUnitTrailPoints,
  interpolateFrontline,
  interpolateUnitPosition,
  resamplePolyline,
} from './tacticalReplay';

describe('tacticalReplay utilities', () => {
  it('clamps normalized times and formats percentages', () => {
    assert.equal(clampUnitTime(-0.5), 0);
    assert.equal(clampUnitTime(1.8), 1);
    assert.equal(clampUnitTime(Number.NaN), 0);
    assert.equal(formatReplayPercent(0.456), '46%');
  });

  it('smoothly interpolates unit positions across unsorted waypoints', () => {
    const waypoints = [
      { t: 1, x: 80, y: 20, action: 'End' },
      { t: 0, x: 20, y: 60, action: 'Start' },
    ];
    assert.deepEqual(interpolateUnitPosition(waypoints, 0), { x: 20, y: 60, action: 'Start' });
    assert.deepEqual(interpolateUnitPosition(waypoints, 1), { x: 80, y: 20, action: 'End' });
    const mid = interpolateUnitPosition(waypoints, 0.5);
    assert.equal(Math.round(mid.x), 50);
    assert.equal(Math.round(mid.y), 40);
  });

  it('computes unit heading in degrees for eastward and southward movement', () => {
    const east = computeUnitHeadingDeg(
      [
        { t: 0, x: 10, y: 50 },
        { t: 1, x: 90, y: 50 },
      ],
      0.5
    );
    assert.ok(Math.abs(east) < 1);

    const south = computeUnitHeadingDeg(
      [
        { t: 0, x: 50, y: 10 },
        { t: 1, x: 50, y: 90 },
      ],
      0.5
    );
    assert.ok(Math.abs(south - 90) < 1);
  });

  it('resamples and morphs frontline keyframes cleanly', () => {
    const sampled = resamplePolyline(
      [
        [0, 0],
        [100, 0],
      ],
      5
    );
    assert.equal(sampled.length, 5);
    assert.deepEqual(sampled[2], [50, 0]);

    const front = interpolateFrontline(
      [
        { t: 0, points: [[10, 0], [10, 100]] },
        { t: 1, points: [[90, 0], [90, 100]] },
      ],
      0.5,
      6
    );
    assert.equal(front.length, 6);
    assert.ok(Math.abs(front[0][0] - 50) < 0.01);
  });

  it('builds valid SVG trails, zone visibility windows, and milestone indices', () => {
    const verdun = TACTICAL_REPLAYS['battle-verdun'];
    assert.ok(verdun, 'Verdun replay should exist');
    const trail = getUnitTrailPoints(verdun.units[0].waypoints, 0.5, 10);
    assert.ok(trail.length >= 2);
    const d = buildSmoothSvgPath(trail, 10);
    assert.ok(d.startsWith('M '));

    const earlyZones = getActiveZonesAtTime(verdun.zones, 0);
    const midZones = getActiveZonesAtTime(verdun.zones, 0.6);
    assert.ok(midZones.length >= earlyZones.length);

    assert.equal(getActiveMilestoneIndex(verdun.milestones, 0), 0);
    assert.equal(
      getActiveMilestoneIndex(verdun.milestones, 1),
      verdun.milestones.length - 1
    );
  });

  it('provides a deterministic fallback tactical replay for non-bespoke battles', () => {
    const generated = getBattleTacticalReplay({
      id: 'battle-test-naval',
      title: 'Test Naval Action',
      theatre: 'Atlantic & Naval',
      period: 'ww2',
      participatingNations: ['United Kingdom', 'Nazi Germany'],
      formations: ['Home Fleet', 'Escort Group', 'Kriegsmarine'],
      phases: [
        { phaseNumber: 1, dateRange: 'May 1941', title: 'Contact', description: 'First radar contact.' },
        { phaseNumber: 2, dateRange: 'May 1941', title: 'Engagement', description: 'Surface action.' },
      ],
    });
    assert.equal(generated.battleId, 'battle-test-naval');
    assert.equal(generated.units.length, 3);
    assert.equal(generated.milestones.length, 2);
    assert.equal(generated.units[0].role, 'naval');
  });
});
