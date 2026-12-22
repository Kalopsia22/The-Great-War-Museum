import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterTimelineEvents,
  projectAtlasState,
  searchArchiveCorpus,
  buildKnowledgeGraph,
  getConnectedNodes,
} from './archiveEngine';
import { TIMELINE_EVENTS } from '../data/timelineAndPeople';
import { buildCartographicGraticuleGeoJSON } from '../data/atlasGeo';
import type { AtlasLayerVisibility } from '../data/types';

const ALL_LAYERS: AtlasLayerVisibility = {
  politicalBoundaries: true,
  historicalTerritories: true,
  frontlines: true,
  battleLocations: true,
  campaignRoutes: true,
  navalEngagements: true,
  aerialCampaigns: true,
  occupationZones: true,
  resistanceMovements: true,
  historicalInfrastructure: true,
};

test('filterTimelineEvents filters by war period and query text accurately', () => {
  const results = filterTimelineEvents(TIMELINE_EVENTS, {
    query: 'Stalingrad',
    period: 'ww2',
    theatre: 'all',
    category: 'all',
    country: 'all',
  });
  assert.ok(results.length >= 1, 'Expected at least one Stalingrad event');
  assert.equal(results[0].id, 'ev-stalingrad-1942');
  assert.equal(results[0].period, 'ww2');
});

test('filterTimelineEvents returns chronologically sorted WWI Western Front events', () => {
  const results = filterTimelineEvents(TIMELINE_EVENTS, {
    query: '',
    period: 'ww1',
    theatre: 'Western Front',
    category: 'all',
    country: 'all',
  });
  assert.ok(results.length >= 5);
  for (let i = 1; i < results.length; i++) {
    assert.ok(
      results[i - 1].isoDate <= results[i].isoDate,
      `Expected chronological order at index ${i}`
    );
  }
});

test('projectAtlasState updates active battles and frontlines when date changes from 1916 to 1944', () => {
  const state1916 = projectAtlasState({
    year: 1916,
    theatre: 'all',
    period: 'all',
    layers: ALL_LAYERS,
  });
  const state1944 = projectAtlasState({
    year: 1944,
    theatre: 'all',
    period: 'all',
    layers: ALL_LAYERS,
  });

  assert.ok(
    state1916.activeBattles.some((b) => b.id === 'battle-verdun'),
    'Expected Verdun to be active in 1916'
  );
  assert.ok(
    !state1916.activeBattles.some((b) => b.id === 'battle-normandy'),
    'Expected Normandy not to be active in 1916'
  );
  assert.ok(
    state1944.activeBattles.some((b) => b.id === 'battle-normandy'),
    'Expected Normandy to be active in 1944'
  );
  assert.ok(
    state1944.activeGeoFeatures.some((f) => f.id === 'geo-route-overlord'),
    'Expected Operation Overlord route in 1944'
  );
});

test('projectAtlasState respects layer toggles', () => {
  const hiddenFrontlines = projectAtlasState({
    year: 1916,
    theatre: 'all',
    period: 'all',
    layers: { ...ALL_LAYERS, frontlines: false, battleLocations: false },
  });
  assert.equal(hiddenFrontlines.activeBattles.length, 0);
  assert.ok(
    !hiddenFrontlines.activeGeoFeatures.some((f) => f.layerType === 'frontlines')
  );
});

test('searchArchiveCorpus ranks relevant records across entities', () => {
  const results = searchArchiveCorpus('Enigma Atlantic');
  assert.ok(results.length >= 2);
  assert.ok(
    results.some((r) => r.id === 'art-enigma-m3' || r.id === 'battle-atlantic'),
    'Expected Enigma artefact or Battle of the Atlantic in top results'
  );
});

test('knowledge graph links battles, people, artefacts, documents, and sources', () => {
  const { nodes, edges } = buildKnowledgeGraph();
  assert.ok(nodes.length > 40);
  assert.ok(edges.length > 50);

  const normandyGraph = getConnectedNodes('battle-normandy');
  assert.ok(normandyGraph.center, 'Expected Normandy node');
  assert.ok(
    normandyGraph.connections.some((c) => c.node.id === 'person-eisenhower'),
    'Expected Eisenhower connected to Normandy'
  );
  assert.ok(
    normandyGraph.connections.some((c) => c.node.id === 'doc-shaef-dday'),
    'Expected SHAEF Order connected to Normandy'
  );
});

test('buildCartographicGraticuleGeoJSON produces valid 15° lat and 30° lng graticules', () => {
  const graticule = buildCartographicGraticuleGeoJSON();
  const lats = graticule.features.filter((f) => f.properties?.axis === 'lat');
  const lngs = graticule.features.filter((f) => f.properties?.axis === 'lng');

  assert.equal(lats.length, 10);
  assert.equal(lngs.length, 12);
  assert.ok(lats.some((f) => f.properties?.isEquator === true));
  assert.ok(lngs.some((f) => f.properties?.isPrimeMeridian === true));
});

