import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCuratedFolioPayload,
  buildShareableFolioUrl,
  decodeFolioToken,
  encodeFolioToken,
  formatFolioCitations,
  formatFolioMarkdown,
} from './folioExport';
import type { ArtefactRecord, BattleRecord } from '../data/types';

const SAMPLE_ARTEFACT: ArtefactRecord = {
  id: 'art-spitfire',
  name: 'Supermarine Spitfire Mk I',
  archivalReference: 'IWM-AERO-SPITFIRE-MKI',
  period: 'ww2',
  yearLabel: '1938–1941',
  category: 'Aviation',
  origin: 'United Kingdom',
  associatedEntity: 'RAF Fighter Command',
  materials: 'Alclad aluminium alloy',
  dimensions: '11.23 m wingspan',
  originalLocation: 'Southampton, United Kingdom',
  provenance: 'Imperial War Museums technical archive.',
  description: 'Thin elliptical wing fighter airframe study.',
  significance: 'Achieved decisive altitude interception performance in 1940.',
  reconstructionStatus: 'Procedural 3D Technical Reconstruction',
  model3DType: 'spitfire_wing',
  galleryId: 'aviation',
  relatedBattleIds: ['battle-britain'],
  relatedEventIds: [],
  sourceIds: [],
};

const SAMPLE_BATTLE = {
  id: 'battle-britain',
  title: 'The Battle of Britain',
} as BattleRecord;

test('encodeFolioToken deduplicates and filters invalid ids', () => {
  const token = encodeFolioToken([
    'art-spitfire',
    'art-spitfire',
    'bad id with spaces',
    'art_enigma-2',
    '../evil',
  ]);
  assert.equal(token, 'art-spitfire,art_enigma-2');
});

test('decodeFolioToken safely parses comma-separated ids', () => {
  assert.deepEqual(decodeFolioToken('art-spitfire, art-spitfire, bad!id, art-tank'), [
    'art-spitfire',
    'art-tank',
  ]);
  assert.deepEqual(decodeFolioToken(null), []);
  assert.deepEqual(decodeFolioToken(''), []);
});

test('buildShareableFolioUrl builds clean /folio URL with encoded items and title', () => {
  const url = buildShareableFolioUrl(
    'https://example.org/',
    ['art-spitfire', 'art-enigma'],
    'Battle of Britain Seminar'
  );
  assert.equal(
    url,
    'https://example.org/folio?items=art-spitfire%2Cart-enigma&title=Battle+of+Britain+Seminar'
  );
});

test('formatFolioMarkdown and formatFolioCitations include references, campaigns, and notes', () => {
  const payload = buildCuratedFolioPayload({
    artefacts: [SAMPLE_ARTEFACT],
    notes: { 'art-spitfire': 'Highlight elliptical wing drag reduction.' },
    battlesById: { 'battle-britain': SAMPLE_BATTLE },
    curator: 'Dr. E. Shaw',
    title: 'Air Defence Study Folio',
    nowIso: '2026-12-21T00:00:00.000Z',
  });

  const md = formatFolioMarkdown(payload);
  assert.match(md, /# Air Defence Study Folio/);
  assert.match(md, /## 01\. Supermarine Spitfire Mk I/);
  assert.match(md, /IWM-AERO-SPITFIRE-MKI/);
  assert.match(md, /The Battle of Britain/);
  assert.match(md, /Highlight elliptical wing drag reduction\./);

  const citations = formatFolioCitations(payload);
  assert.match(citations, /\[1\] Supermarine Spitfire Mk I \(1938–1941\)\./);
  assert.match(citations, /Ref\. IWM-AERO-SPITFIRE-MKI\./);
});
