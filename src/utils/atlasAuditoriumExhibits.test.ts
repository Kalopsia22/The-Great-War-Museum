import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATLAS_TABLE_HOTSPOTS,
  AUDITORIUM_HALL_HOTSPOTS,
  computeAtlasTableCutawayOffsets,
  computeAuditoriumStageCutawayOffsets,
  getAdjacentWingHotspot,
  getAtlasHotspotById,
  getAuditoriumHotspotById,
  shouldAutoOpenCutawayForHotspot,
} from './atlasAuditoriumExhibits.ts';

test('Atlas and Auditorium expose 4 uniquely numbered archival brass hotspots each', () => {
  assert.equal(ATLAS_TABLE_HOTSPOTS.length, 4);
  assert.deepEqual(
    ATLAS_TABLE_HOTSPOTS.map((h) => h.number),
    [1, 2, 3, 4]
  );
  assert.equal(new Set(ATLAS_TABLE_HOTSPOTS.map((h) => h.id)).size, 4);
  assert.equal(new Set(ATLAS_TABLE_HOTSPOTS.map((h) => h.catalogueRef)).size, 4);

  assert.equal(AUDITORIUM_HALL_HOTSPOTS.length, 4);
  assert.deepEqual(
    AUDITORIUM_HALL_HOTSPOTS.map((h) => h.number),
    [1, 2, 3, 4]
  );
  assert.equal(new Set(AUDITORIUM_HALL_HOTSPOTS.map((h) => h.id)).size, 4);
  assert.equal(new Set(AUDITORIUM_HALL_HOTSPOTS.map((h) => h.catalogueRef)).size, 4);

  for (const spot of [...ATLAS_TABLE_HOTSPOTS, ...AUDITORIUM_HALL_HOTSPOTS]) {
    assert.ok(spot.overview.length > 20, `${spot.id} missing overview`);
    assert.ok(spot.technicalNote.length > 20, `${spot.id} missing technicalNote`);
    assert.ok(spot.quote.length > 10, `${spot.id} missing quote`);
    assert.ok(spot.specs.length >= 3, `${spot.id} needs >= 3 specs`);
    assert.ok(spot.linkRoute.startsWith('/'), `${spot.id} invalid route`);
  }
});

test('Atlas table cutaway offsets clamp safely and separate strata cleanly', () => {
  const closed = computeAtlasTableCutawayOffsets(-0.4);
  assert.equal(closed.armillaryY, 0);
  assert.equal(closed.reliefY, 0);
  assert.equal(closed.bezelY, 0);
  assert.equal(closed.gridOpacity, 0);

  const open = computeAtlasTableCutawayOffsets(1.6);
  assert.ok(open.reliefY > open.bezelY);
  assert.ok(open.bezelY > open.teakFrameY);
  assert.ok(open.gridOpacity > 0.8 && open.gridOpacity <= 1);
});

test('Auditorium stage cutaway offsets clamp safely and pull screen forward cleanly', () => {
  const closed = computeAuditoriumStageCutawayOffsets(0);
  assert.equal(closed.screenZ, 0);
  assert.equal(closed.bezelZ, 0);
  assert.equal(closed.surroundZ, 0);
  assert.equal(closed.baffleReveal, 0);

  const open = computeAuditoriumStageCutawayOffsets(1);
  assert.ok(open.screenZ > open.bezelZ);
  assert.ok(open.bezelZ > open.surroundZ);
  assert.equal(open.baffleReveal, 1);
});

test('Hotspot lookup, adjacent cycling, and cutaway auto-reveal helpers work cleanly', () => {
  const atlasRelief = getAtlasHotspotById('atlas-relief');
  assert.equal(atlasRelief?.number, 2);
  assert.equal(getAtlasHotspotById('missing'), null);
  assert.equal(shouldAutoOpenCutawayForHotspot(atlasRelief), true);
  assert.equal(shouldAutoOpenCutawayForHotspot(getAtlasHotspotById('atlas-plaque')), false);

  const audBaffles = getAuditoriumHotspotById('aud-baffles');
  assert.equal(audBaffles?.number, 2);
  assert.equal(getAuditoriumHotspotById(null), null);
  assert.equal(shouldAutoOpenCutawayForHotspot(audBaffles), true);

  assert.equal(getAdjacentWingHotspot('atlas', 'atlas-plaque', 1).number, 1);
  assert.equal(getAdjacentWingHotspot('atlas', 'atlas-armillary', -1).number, 4);
  assert.equal(getAdjacentWingHotspot('auditorium', 'aud-proscenium', 1).number, 1);
  assert.equal(getAdjacentWingHotspot('auditorium', 'aud-screen', -1).number, 4);
});
