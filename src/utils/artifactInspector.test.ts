import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PAN_BOUNDS,
  LOUPE_DIAMETER_PX,
  clampPanTarget,
  computeCanvasLoupeCrop,
  computeTextLoupeTransform,
  cycleLoupeZoom,
  formatNavHint,
} from './artifactInspector.ts';

test('clampPanTarget preserves in-range coordinates and clamps extremes', () => {
  assert.deepEqual(clampPanTarget(0.2, 0.55, -0.4), { x: 0.2, y: 0.55, z: -0.4 });
  assert.deepEqual(clampPanTarget(12, -4, -9), {
    x: DEFAULT_PAN_BOUNDS.maxX,
    y: DEFAULT_PAN_BOUNDS.minY,
    z: DEFAULT_PAN_BOUNDS.minZ,
  });
});

test('cycleLoupeZoom steps deterministically through all magnification presets', () => {
  assert.equal(cycleLoupeZoom(1.8), 2.4);
  assert.equal(cycleLoupeZoom(2.4), 3.2);
  assert.equal(cycleLoupeZoom(3.2), 1.8);
});

test('computeTextLoupeTransform centers zoomed scrolled content beneath cursor', () => {
  const r = LOUPE_DIAMETER_PX * 0.5;
  const res = computeTextLoupeTransform(120, 80, 460, 520, 140, 2.4, LOUPE_DIAMETER_PX);
  assert.equal(res.lensLeft, 120 - r);
  assert.equal(res.lensTop, 80 - r);
  // Verifying exact alignment: point (120, 80 + 140) scaled by 2.4 + translate === (r, r)
  assert.ok(Math.abs(120 * 2.4 + res.contentTranslateX - r) < 1e-6);
  assert.ok(Math.abs((80 + 140) * 2.4 + res.contentTranslateY - r) < 1e-6);
});

test('computeTextLoupeTransform clamps out-of-bounds pointer positions', () => {
  const res = computeTextLoupeTransform(-40, 999, 400, 300, 0, 2.0, 180);
  assert.equal(res.clampedX, 0);
  assert.equal(res.clampedY, 300);
});

test('computeCanvasLoupeCrop respects DPR scaling and keeps crop inside buffer bounds', () => {
  const crop = computeCanvasLoupeCrop(200, 150, 400, 300, 800, 600, 2.0, 180);
  // 2x DPR, 2x zoom => source width equals display lens diameter (180 px in 800x600 buffer)
  assert.equal(crop.sw, 180);
  assert.equal(crop.sh, 180);
  assert.equal(crop.sx, 400 - 90);
  assert.equal(crop.sy, 300 - 90);

  const edge = computeCanvasLoupeCrop(0, 0, 400, 300, 800, 600, 2.0, 180);
  assert.equal(edge.sx, 0);
  assert.equal(edge.sy, 0);
});

test('formatNavHint reflects active drag mode and lens state', () => {
  assert.match(formatNavHint('rotate', false), /Drag to rotate/);
  assert.match(formatNavHint('pan', false), /Drag to pan/);
  assert.match(formatNavHint('rotate', true), /Lens active/);
});
