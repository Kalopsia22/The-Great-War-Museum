import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTEFACTS } from '../data/museumAndArchive';
import {
  CHAMBER_FACTS_INTERSTITIAL,
  computeChamberTimelineRuler,
  extractArtefactKeywords,
  pickSimilarArtefacts,
  projectOriginCoordinates,
  resolveChamberStudioTheme,
} from './museumChamberStory';

test('computeChamberTimelineRuler parses ranges and produces bounded chronological ticks', () => {
  const ww1 = computeChamberTimelineRuler('1915–1918');
  assert.equal(ww1.startYear, 1915);
  assert.equal(ww1.endYear, 1918);
  assert.match(ww1.eraLabel, /First World War/i);
  assert.ok(ww1.ticks.length >= 20);
  assert.ok(ww1.ticks.some((t) => t.year === 1916 && t.isWithinSpan));

  const ww2 = computeChamberTimelineRuler('1944');
  assert.equal(ww2.startYear, 1944);
  assert.equal(ww2.endYear, 1944);
  assert.match(ww2.eraLabel, /Second World War/i);
});

test('projectOriginCoordinates maps European and African theatres cleanly within [0, 1]', () => {
  const france = projectOriginCoordinates('France (Meuse Sector, Verdun)', 'Verdun');
  const egypt = projectOriginCoordinates('Western Desert, Egypt', 'El Alamein');
  const fallback = projectOriginCoordinates('Unknown Archival Vault');

  assert.ok(france.normX > 0.4 && france.normX < 0.6);
  assert.ok(france.normY > 0.2 && france.normY < 0.45);
  assert.ok(egypt.normY > france.normY);
  assert.ok(fallback.normX >= 0 && fallback.normX <= 1);
  assert.ok(fallback.normY >= 0 && fallback.normY <= 1);
});

test('extractArtefactKeywords returns deduplicated concise editorial labels', () => {
  const helmet = ARTEFACTS[0];
  const tags = extractArtefactKeywords(helmet);
  assert.ok(tags.length >= 4 && tags.length <= 7);
  assert.equal(new Set(tags.map((t) => t.toLowerCase())).size, tags.length);
  assert.ok(tags.some((t) => /1914–1918/.test(t)));
});

test('pickSimilarArtefacts returns unique related records excluding self', () => {
  const helmet = ARTEFACTS.find((a) => a.id === 'art-brodie-helmet') ?? ARTEFACTS[0];
  const similar = pickSimilarArtefacts(helmet, ARTEFACTS, 3);
  assert.equal(similar.length, 3);
  assert.ok(similar.every((s) => s.id !== helmet.id));
  assert.equal(new Set(similar.map((s) => s.id)).size, 3);
});

test('resolveChamberStudioTheme alternates cream sandstone and terracotta blush cyclorama palettes', () => {
  const first = resolveChamberStudioTheme(ARTEFACTS[0], ARTEFACTS);
  const second = resolveChamberStudioTheme(ARTEFACTS[1], ARTEFACTS);
  assert.equal(first.id, 'cream-sandstone');
  assert.equal(second.id, 'terracotta-blush');
  assert.equal(first.isDarkBackdrop, false);
  assert.equal(second.isDarkBackdrop, true);
});

test('CHAMBER_FACTS_INTERSTITIAL provides 4 Great War Museum conservation facts without unrelated branding', () => {
  assert.equal(CHAMBER_FACTS_INTERSTITIAL.length, 4);
  for (const fact of CHAMBER_FACTS_INTERSTITIAL) {
    assert.ok(fact.title.length > 10);
    assert.ok(fact.detail.length > 30);
    assert.equal(/unesco|interpol/i.test(`${fact.title} ${fact.detail}`), false);
  }
});
