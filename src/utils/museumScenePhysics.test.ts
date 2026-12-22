import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeValleyTerrainHeight,
  computeExteriorBreathingOffset,
  VALLEY_INNER_RADIUS,
} from './museumScenePhysics';

test('computeValleyTerrainHeight keeps inner basin flat, opens south corridor, and rises into ridges', () => {
  assert.equal(computeValleyTerrainHeight(0, 10), -0.26);
  const southEdge = computeValleyTerrainHeight(0, VALLEY_INNER_RADIUS + 18);
  const northRidge = computeValleyTerrainHeight(0, -(VALLEY_INNER_RADIUS + 26));
  const farPeak = computeValleyTerrainHeight(52, -48);

  assert.ok(northRidge > southEdge, 'North hillside should rise higher than open south approach');
  assert.ok(farPeak > 5.0, `Expected far mountain ridge elevation > 5m, got ${farPeak}`);
});

test('computeExteriorBreathingOffset produces gentle motion when active and zero under reducedMotion', () => {
  const zero = computeExteriorBreathingOffset(4.2, true);
  assert.deepEqual(zero, { dx: 0, dy: 0, dz: 0, targetDx: 0 });

  const a = computeExteriorBreathingOffset(1.0, false);
  const b = computeExteriorBreathingOffset(3.5, false);
  assert.notEqual(a.dx, b.dx);
  assert.ok(Math.abs(a.dx) <= 1.5 && Math.abs(b.dy) <= 0.4);
});
