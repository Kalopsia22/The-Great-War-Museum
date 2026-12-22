import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBattleTacticalCrossSection,
  getRegisteredCrossSectionIds,
  seededSketchOffset,
} from './battleTacticalCrossSections';

test('getBattleTacticalCrossSection returns valid bounded strata and 3 numbered callouts for all registered battles', () => {
  const ids = getRegisteredCrossSectionIds();
  assert.ok(ids.length >= 10, `expected >= 10 tactical cross-sections, got ${ids.length}`);

  for (const id of ids) {
    const def = getBattleTacticalCrossSection(id, 'ww1');
    assert.equal(def.id, id);
    assert.ok(def.title.length > 5);
    assert.ok(def.profile.length >= 2);
    for (const [x, y] of def.profile) {
      assert.ok(x >= 0 && x <= 1, `${id} profile x out of bounds: ${x}`);
      assert.ok(y >= 0 && y <= 1, `${id} profile y out of bounds: ${y}`);
    }
    assert.ok(def.strata.length >= 1);
    for (const s of def.strata) {
      assert.ok(s.depthRatioTop >= 0 && s.depthRatioTop < s.depthRatioBottom && s.depthRatioBottom <= 1);
    }
    assert.deepEqual(
      def.callouts.map((c) => c.number),
      [1, 2, 3],
      `${id} should expose numbered callouts 1, 2, 3`
    );
  }
});

test('getBattleTacticalCrossSection falls back cleanly by period for unregistered battles', () => {
  const ww1Fallback = getBattleTacticalCrossSection('battle-custom-ww1', 'ww1');
  const ww2Fallback = getBattleTacticalCrossSection('battle-custom-ww2', 'ww2');
  assert.equal(ww1Fallback.period, 'ww1');
  assert.equal(ww2Fallback.period, 'ww2');
  assert.notEqual(ww1Fallback.title, ww2Fallback.title);
});

test('seededSketchOffset is deterministic and strictly bounded by amplitude', () => {
  const a = seededSketchOffset(1916, 7, 1.8);
  const b = seededSketchOffset(1916, 7, 1.8);
  assert.equal(a, b);
  for (let i = 0; i < 40; i++) {
    const v = seededSketchOffset(1944, i, 2.2);
    assert.ok(Math.abs(v) <= 2.2);
  }
});
