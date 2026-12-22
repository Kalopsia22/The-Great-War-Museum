import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYBACK_MIN_YEAR,
  PLAYBACK_MAX_YEAR,
  PLAYBACK_MILESTONES,
  advancePlaybackYear,
  computeFeatureYearDelta,
  getPlaybackProgressPercent,
  getSpeedIntervalMs,
  getYearNarrative,
  stepYear,
} from './atlasPlayback';

test('stepYear clamps within 1914-1945 bounds', () => {
  assert.equal(stepYear(1914, -1), 1914);
  assert.equal(stepYear(1945, 1), 1945);
  assert.equal(stepYear(1916, 1), 1917);
  assert.equal(stepYear(1944, -2), 1942);
});

test('advancePlaybackYear respects loop toggle at 1945', () => {
  assert.deepEqual(advancePlaybackYear(1943, false), { nextYear: 1944, finished: false });
  assert.deepEqual(advancePlaybackYear(1945, false), { nextYear: 1945, finished: true });
  assert.deepEqual(advancePlaybackYear(1945, true), { nextYear: 1914, finished: false });
});

test('getPlaybackProgressPercent maps 1914 to 0 and 1945 to 100', () => {
  assert.equal(getPlaybackProgressPercent(PLAYBACK_MIN_YEAR), 0);
  assert.equal(getPlaybackProgressPercent(PLAYBACK_MAX_YEAR), 100);
  assert.equal(getPlaybackProgressPercent(1910), 0);
  assert.equal(getPlaybackProgressPercent(1950), 100);
  const mid = getPlaybackProgressPercent(1930);
  assert.ok(mid > 45 && mid < 55);
});

test('getYearNarrative provides milestone headlines and interwar fallback', () => {
  const n1916 = getYearNarrative(1916);
  assert.equal(n1916.year, 1916);
  assert.match(n1916.headline, /Verdun/i);
  assert.ok(n1916.focusCenter);

  const n1927 = getYearNarrative(1927);
  assert.equal(n1927.year, 1927);
  assert.match(n1927.phaseLabel, /Interwar/i);

  const n1944 = getYearNarrative(1944);
  assert.match(n1944.headline, /Normandy/i);
});

test('computeFeatureYearDelta detects newly activated and retired layers', () => {
  const delta = computeFeatureYearDelta(['wf-1914', 'ef-1914'], ['ef-1914', 'verdun-salient', 'voie-sacree']);
  assert.deepEqual(delta.newlyActivatedIds, ['verdun-salient', 'voie-sacree']);
  assert.deepEqual(delta.retiredIds, ['wf-1914']);
});

test('speed options and milestones are strictly ordered', () => {
  assert.ok(getSpeedIntervalMs('0.5x') > getSpeedIntervalMs('1x'));
  assert.ok(getSpeedIntervalMs('1x') > getSpeedIntervalMs('2x'));
  for (let i = 1; i < PLAYBACK_MILESTONES.length; i += 1) {
    assert.ok(PLAYBACK_MILESTONES[i] > PLAYBACK_MILESTONES[i - 1]);
  }
});
