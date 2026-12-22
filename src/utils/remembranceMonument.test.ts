import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MONUMENT_ELEVATIONS,
  buildBrazierLatheProfile,
  buildDaisLatheProfile,
  buildFlameShellProfile,
  buildSmokeSeeds,
  sampleChamberCandlelight,
  sampleFlameFlicker,
  sampleLanternFlicker,
  sampleSmokeParticle,
} from './remembranceMonument';

test('MONUMENT_ELEVATIONS stacks flush with zero gaps or overlaps', () => {
  assert.equal(MONUMENT_ELEVATIONS.lowerDaisBottom, 0);
  assert.equal(MONUMENT_ELEVATIONS.upperDaisBottom, MONUMENT_ELEVATIONS.lowerDaisTop);
  assert.equal(MONUMENT_ELEVATIONS.steleBaseBottom, MONUMENT_ELEVATIONS.upperDaisTop);
  assert.equal(MONUMENT_ELEVATIONS.shaftBottom, MONUMENT_ELEVATIONS.steleBaseTop);
  assert.equal(MONUMENT_ELEVATIONS.corniceBottom, MONUMENT_ELEVATIONS.shaftTop);
  assert.equal(MONUMENT_ELEVATIONS.brazierFootY, MONUMENT_ELEVATIONS.apronTop);
  assert.ok(MONUMENT_ELEVATIONS.coalBedY > MONUMENT_ELEVATIONS.brazierFootY);
  assert.ok(MONUMENT_ELEVATIONS.coalBedY < MONUMENT_ELEVATIONS.brazierRimY);
  assert.ok(MONUMENT_ELEVATIONS.flameLightY > MONUMENT_ELEVATIONS.brazierRimY);
});

test('buildDaisLatheProfile starts grounded at y=0 and caps at requested height', () => {
  const pts = buildDaisLatheProfile(2.2, 0.2, 0.03);
  assert.equal(pts[0].y, 0);
  assert.equal(pts[pts.length - 1].y, 0.2);
  assert.ok(pts.every((p) => Number.isFinite(p.x) && p.x > 0 && p.y >= 0 && p.y <= 0.2001));
});

test('buildBrazierLatheProfile forms a hollow rolled-rim chalice resting at y=0', () => {
  const pts = buildBrazierLatheProfile();
  assert.equal(pts[0].y, 0);
  const maxY = Math.max(...pts.map((p) => p.y));
  const rimMaxR = Math.max(...pts.map((p) => p.x));
  const basinBottom = pts[pts.length - 1];
  assert.ok(maxY >= 0.39 && maxY <= 0.42, `expected classical bowl height ~0.40m, got ${maxY}`);
  assert.ok(rimMaxR >= 0.45, `expected flared rim >=0.45m, got ${rimMaxR}`);
  assert.ok(basinBottom.y > 0.24 && basinBottom.y < maxY - 0.09, 'interior cavity must dip cleanly below the rim');
});

test('buildFlameShellProfile tapers smoothly to near-zero radii at base and tip', () => {
  const pts = buildFlameShellProfile(0.14, 0.56, 16);
  assert.equal(pts.length, 17);
  assert.equal(pts[0].y, 0);
  assert.ok(pts[0].x <= 0.005);
  assert.equal(pts[pts.length - 1].y, 0.56);
  assert.ok(pts[pts.length - 1].x <= 0.005);
  const peakR = Math.max(...pts.map((p) => p.x));
  assert.ok(peakR > 0.08 && peakR < 0.26, `expected balanced flame width, got ${peakR}`);
});

test('sampleFlameFlicker produces bounded, organic modulation values and calmer steady mode', () => {
  const s0 = sampleFlameFlicker(0, true);
  const s1 = sampleFlameFlicker(1.73, true);
  const s2 = sampleFlameFlicker(4.2, true);
  for (const s of [s0, s1, s2]) {
    assert.ok(s.lightIntensity >= 4.8 && s.lightIntensity <= 7.8);
    assert.ok(s.wallLightIntensity >= 7.5 && s.wallLightIntensity <= 14.0);
    assert.ok(Math.abs(s.lightOffsetX) <= 0.06);
    assert.ok(Math.abs(s.lightOffsetZ) <= 0.06);
    assert.ok(s.colorMix >= 0 && s.colorMix <= 1);
    assert.ok(s.coalIntensity >= 1.5 && s.coalIntensity <= 2.9);
    assert.ok(s.burnerIntensity >= 0.25 && s.burnerIntensity <= 1.2);
    assert.ok(s.haloScale >= 0.85 && s.haloScale <= 1.2);
    assert.ok(s.haloOpacity >= 0.7 && s.haloOpacity <= 1.35);
    assert.ok(s.scaleX >= 0.85 && s.scaleX <= 1.15);
    assert.ok(s.scaleY >= 0.75 && s.scaleY <= 1.25);
    assert.ok(Math.abs(s.tiltX) <= 0.12);
    assert.ok(Math.abs(s.tiltZ) <= 0.12);
  }
  assert.notEqual(s0.scaleY, s1.scaleY);
  assert.notEqual(s0.lightIntensity, s2.lightIntensity);

  // Disabled flicker holds near steady baseline
  const steadyA = sampleFlameFlicker(0.5, false);
  const steadyB = sampleFlameFlicker(2.3, false);
  assert.ok(Math.abs(steadyA.lightIntensity - steadyB.lightIntensity) < 0.3);
  assert.ok(Math.abs(steadyA.tiltZ) < 0.015);
});

test('sampleLanternFlicker and sampleChamberCandlelight behave deterministically', () => {
  const lA = sampleLanternFlicker(1.2, 0, true);
  const lB = sampleLanternFlicker(1.2, 2.17, true);
  for (const l of [lA, lB]) {
    assert.ok(l.scaleX >= 0.85 && l.scaleX <= 1.15);
    assert.ok(l.scaleY >= 0.8 && l.scaleY <= 1.2);
    assert.ok(Math.abs(l.tiltZ) <= 0.16);
    assert.ok(l.glowOpacity >= 0.28 && l.glowOpacity <= 0.75);
    assert.ok(l.glowScale >= 0.8 && l.glowScale <= 1.2);
  }
  assert.notEqual(lA.scaleY, lB.scaleY);
  assert.equal(sampleChamberCandlelight(1.7, false), 1.0);
  const cVal = sampleChamberCandlelight(1.7, true, 0.5);
  assert.ok(cVal >= 0.88 && cVal <= 1.12);
});

test('buildSmokeSeeds and sampleSmokeParticle create bounded rising plume kinematics', () => {
  const seeds = buildSmokeSeeds(18);
  assert.equal(seeds.length, 18);
  const p0 = sampleSmokeParticle(seeds[0], 0);
  const p1 = sampleSmokeParticle(seeds[0], 3.5);
  for (const p of [p0, p1]) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
    assert.ok(p.life >= 0 && p.life <= 1);
    assert.ok(p.opacity >= 0 && p.opacity <= 1);
    assert.ok(p.y >= 0 && p.y <= seeds[0].maxHeight + 0.001);
  }
  assert.notEqual(p0.y, p1.y);
});

