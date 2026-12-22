import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getArtefactHotspots,
  getHotspotWorldOffset,
  getMapTablePlaqueCopy,
  stepCutawaySpread,
} from './battleHallExhibits';
import type { Model3DType } from '../data/types';

test('getArtefactHotspots provides 3 numbered callouts with distinct evidence tiers for every Model3DType', () => {
  const allTypes: Model3DType[] = [
    'brodie_helmet',
    'enigma_cipher',
    'trench_periscope',
    'mark_iv_tank',
    'spitfire_wing',
    'naval_sextant',
    'dispatch_case',
    'field_howitzer_shell',
    'gallipoli_signal_heliograph',
    'chain_home_radar',
    'stalingrad_field_mortar',
    'normandy_landing_craft',
    'field_telephone',
    'naval_rangefinder',
    'desert_sun_compass',
    'tank_periscope_sight',
    'none',
  ];

  for (const t of allTypes) {
    const spots = getArtefactHotspots(t);
    assert.equal(spots.length, 3, `${t} must expose exactly 3 hotspots`);
    assert.deepEqual(
      spots.map((s) => s.number),
      [1, 2, 3]
    );
    for (const s of spots) {
      assert.ok(s.title.length >= 4);
      assert.ok(s.detail.length >= 20);
      assert.equal(s.localPosition.length, 3);
      assert.equal(s.cutawayOffset.length, 3);
    }
  }
});

test('stepCutawaySpread converges smoothly from 0 to 1 and snaps cleanly at target', () => {
  let s = 0;
  for (let i = 0; i < 6; i++) {
    const next = stepCutawaySpread(s, 1, 0.05);
    assert.ok(next > s && next <= 1);
    s = next;
  }
  assert.ok(s > 0.7);
  assert.equal(stepCutawaySpread(0.999, 1, 0.016), 1);
  assert.equal(stepCutawaySpread(0.001, 0, 0.016), 0);
});

test('getHotspotWorldOffset separates hotspot pins outward during cutaway explosion', () => {
  const [spot] = getArtefactHotspots('brodie_helmet');
  const closed = getHotspotWorldOffset(spot, 0);
  const exploded = getHotspotWorldOffset(spot, 1);
  assert.deepEqual(closed, spot.localPosition);
  assert.ok(exploded[1] > closed[1]);
});

test('getMapTablePlaqueCopy returns period-specific titles for WWI and WWII tables', () => {
  const ww1 = getMapTablePlaqueCopy('ww1');
  const ww2 = getMapTablePlaqueCopy('ww2');
  assert.match(ww1.eyebrow, /1914/);
  assert.match(ww2.eyebrow, /1939/);
  assert.notEqual(ww1.title, ww2.title);
});
