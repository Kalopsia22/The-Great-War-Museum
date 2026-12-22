import test from 'node:test';
import assert from 'node:assert/strict';
import { BATTLES } from '../data/battles.ts';
import { HISTORICAL_GEO_FEATURES } from '../data/atlasGeo.ts';
import {
  HISTORICAL_PLACE_LABELS,
  buildPhaseTrajectoryGeoJson,
  computeCompassBearing,
  computePhaseBounds,
  formatArchivalCoord,
  getCampaignFocusZoom,
  isLabelVisibleAtZoom,
} from './cartography.ts';
import {
  REAL_BORDERS_GEOJSON,
  REAL_COUNTRIES_GEOJSON,
  REAL_LAND_GEOJSON,
} from './worldAtlasGeo.ts';

test('Natural Earth 1:50m world-atlas datasets convert to valid real GeoJSON', () => {
  assert.equal(REAL_LAND_GEOJSON.type, 'FeatureCollection');
  assert.ok(REAL_LAND_GEOJSON.features.length > 0, 'Land GeoJSON must contain features');

  assert.equal(REAL_COUNTRIES_GEOJSON.type, 'FeatureCollection');
  assert.ok(
    REAL_COUNTRIES_GEOJSON.features.length >= 200,
    `Expected >=200 real countries, got ${REAL_COUNTRIES_GEOJSON.features.length}`
  );

  assert.equal(REAL_BORDERS_GEOJSON.type, 'MultiLineString');
  assert.ok(REAL_BORDERS_GEOJSON.coordinates.length > 50, 'Borders mesh must contain segments');
});

test('all 17 battle records have valid geographic coordinates and phase mapFocus', () => {
  assert.ok(BATTLES.length >= 12);
  for (const battle of BATTLES) {
    const [lng, lat] = battle.coordinates;
    assert.ok(lng >= -180 && lng <= 180, `${battle.id} lng out of range: ${lng}`);
    assert.ok(lat >= -90 && lat <= 90, `${battle.id} lat out of range: ${lat}`);
    assert.ok(battle.phases.length >= 2, `${battle.id} should have at least 2 phases`);

    for (const phase of battle.phases) {
      const [pLng, pLat] = phase.mapFocus;
      assert.ok(pLng >= -180 && pLng <= 180, `${battle.id} phase ${phase.phaseNumber} lng invalid`);
      assert.ok(pLat >= -90 && pLat <= 90, `${battle.id} phase ${phase.phaseNumber} lat invalid`);
    }
  }
});

test('computePhaseBounds enforces readable minimum theatre span for tight battles', () => {
  const verdun = BATTLES.find((b) => b.id === 'battle-verdun');
  assert.ok(verdun);
  const [[minLng, minLat], [maxLng, maxLat]] = computePhaseBounds(verdun.phases, {
    minSpanLng: 2.2,
    minSpanLat: 1.35,
  });
  assert.ok(maxLng - minLng >= 2.19);
  assert.ok(maxLat - minLat >= 1.34);
  assert.ok(minLng < 5.38 && maxLng > 5.38);
  assert.ok(minLat < 49.21 && maxLat > 49.21);
});

test('buildPhaseTrajectoryGeoJson builds curved arcs, arrows, and phase pins', () => {
  const normandy = BATTLES.find((b) => b.id === 'battle-normandy');
  assert.ok(normandy);
  const traj = buildPhaseTrajectoryGeoJson(normandy.phases);
  assert.equal(traj.points.features.length, normandy.phases.length);
  assert.equal(traj.lines.features.length, normandy.phases.length - 1);
  assert.equal(traj.arrows.length, normandy.phases.length - 1);

  for (const arrow of traj.arrows) {
    assert.ok(arrow.bearing >= 0 && arrow.bearing < 360);
  }
});

test('compass bearings and formatted coordinates behave correctly', () => {
  const north = computeCompassBearing([0, 48], [0, 50]);
  assert.ok(north < 1 || north > 359, `Expected north bearing ~0, got ${north}`);

  const east = computeCompassBearing([2, 48], [5, 48]);
  assert.ok(Math.abs(east - 90) < 3, `Expected east bearing ~90, got ${east}`);

  assert.equal(formatArchivalCoord(-0.88, 49.37, 2), '49.37°N, 0.88°W');
  assert.equal(formatArchivalCoord(44.513, 48.708, 2), '48.71°N, 44.51°E');
});

test('getCampaignFocusZoom scales zoom for regional vs ocean-wide campaigns', () => {
  const verdun = BATTLES.find((b) => b.id === 'battle-verdun');
  const atlantic = BATTLES.find((b) => b.id === 'battle-atlantic');
  assert.ok(verdun && atlantic);
  assert.ok(getCampaignFocusZoom(verdun.phases).overviewZoom > getCampaignFocusZoom(atlantic.phases).overviewZoom);
});

test('historical place labels have unique IDs, valid coordinates, and respect zoom tiers', () => {
  const ids = new Set<string>();
  for (const lbl of HISTORICAL_PLACE_LABELS) {
    assert.ok(!ids.has(lbl.id), `Duplicate label id: ${lbl.id}`);
    ids.add(lbl.id);
    assert.ok(lbl.coords[0] >= -180 && lbl.coords[0] <= 180);
    assert.ok(lbl.coords[1] >= -90 && lbl.coords[1] <= 90);
  }

  const verdun = HISTORICAL_PLACE_LABELS.find((l) => l.id === 'lbl-verdun');
  const atlantic = HISTORICAL_PLACE_LABELS.find((l) => l.id === 'lbl-atlantic');
  assert.ok(verdun && atlantic);
  assert.equal(isLabelVisibleAtZoom(verdun, 2.5), false);
  assert.equal(isLabelVisibleAtZoom(verdun, 6.0), true);
  assert.equal(isLabelVisibleAtZoom(atlantic, 2.5), true);
  assert.equal(isLabelVisibleAtZoom(atlantic, 6.5), false);
});

test('expanded 1914-1945 geo features have valid polygons, coordinates, and supply-route citations', () => {
  assert.ok(HISTORICAL_GEO_FEATURES.length >= 28, `Expected >=28 geo features, got ${HISTORICAL_GEO_FEATURES.length}`);
  const ids = new Set<string>();
  let supplyCount = 0;
  let tacticalPolyCount = 0;

  for (const feat of HISTORICAL_GEO_FEATURES) {
    assert.ok(!ids.has(feat.id), `Duplicate geo feature id: ${feat.id}`);
    ids.add(feat.id);
    assert.ok(feat.startYear >= 1914 && feat.startYear <= 1945, `${feat.id} startYear invalid`);
    assert.ok(feat.endYear >= feat.startYear && feat.endYear <= 1945, `${feat.id} endYear invalid`);

    if (feat.labelCoords) {
      assert.ok(feat.labelCoords[0] >= -180 && feat.labelCoords[0] <= 180, `${feat.id} label lng invalid`);
      assert.ok(feat.labelCoords[1] >= -90 && feat.labelCoords[1] <= 90, `${feat.id} label lat invalid`);
    }

    if (feat.geometryType === 'Polygon') {
      const rings = feat.coordinates as [number, number][][];
      assert.ok(rings.length >= 1 && rings[0].length >= 4, `${feat.id} polygon ring too short`);
      const first = rings[0][0];
      const last = rings[0][rings[0].length - 1];
      assert.equal(first[0], last[0], `${feat.id} polygon ring not closed (lng)`);
      assert.equal(first[1], last[1], `${feat.id} polygon ring not closed (lat)`);
      if (feat.featureRole === 'salient' || feat.featureRole === 'encirclement' || feat.featureRole === 'corridor') {
        tacticalPolyCount += 1;
      }
    } else if (feat.geometryType === 'LineString') {
      const pts = feat.coordinates as [number, number][];
      assert.ok(pts.length >= 2, `${feat.id} line needs >=2 vertices`);
      for (const [lng, lat] of pts) {
        assert.ok(lng >= -180 && lng <= 180, `${feat.id} lng invalid: ${lng}`);
        assert.ok(lat >= -90 && lat <= 90, `${feat.id} lat invalid: ${lat}`);
      }
    }

    if (feat.featureRole === 'supplyRoute') {
      supplyCount += 1;
      assert.ok(feat.primarySourceRef && feat.primarySourceRef.length > 3, `${feat.id} missing primarySourceRef`);
      assert.ok(feat.logisticsNote && feat.logisticsNote.length > 15, `${feat.id} missing logisticsNote`);
      assert.ok(feat.annotationLabel && feat.labelCoords, `${feat.id} missing annotation label/coords`);
    }
  }

  assert.ok(supplyCount >= 6, `Expected >=6 supply routes, got ${supplyCount}`);
  assert.ok(tacticalPolyCount >= 6, `Expected >=6 tactical polygons, got ${tacticalPolyCount}`);
});

