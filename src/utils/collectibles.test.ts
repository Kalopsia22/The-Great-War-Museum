import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTEFACTS } from '../data/museumAndArchive';
import {
  canCollectRelic,
  computeCollectibleSummary,
  getRelicCollectStatus,
  mergeViewedDossierIds,
  resolveArtefactIdsForBattle,
  resolveArtefactIdsForEvent,
} from './collectibles';

test('getRelicCollectStatus transitions cleanly from locked -> collectable -> collected', () => {
  assert.equal(getRelicCollectStatus('art-trench-periscope', [], []), 'locked');
  assert.equal(canCollectRelic('art-trench-periscope', [], []), false);

  assert.equal(
    getRelicCollectStatus('art-trench-periscope', ['art-trench-periscope'], []),
    'collectable'
  );
  assert.equal(
    canCollectRelic('art-trench-periscope', ['art-trench-periscope'], []),
    true
  );

  assert.equal(
    getRelicCollectStatus('art-trench-periscope', ['art-trench-periscope'], ['art-trench-periscope']),
    'collected'
  );
  assert.equal(
    getRelicCollectStatus('art-brodie-helmet', [], ['art-brodie-helmet']),
    'collected'
  );
});

test('mergeViewedDossierIds deduplicates and preserves order', () => {
  const merged = mergeViewedDossierIds(['a', 'b'], ['b', 'c', '', 'a']);
  assert.deepEqual(merged, ['a', 'b', 'c']);
});

test('resolveArtefactIdsForBattle and computeCollectibleSummary match archive records', () => {
  const sommeArtefacts = resolveArtefactIdsForBattle('battle-somme', ARTEFACTS);
  assert.ok(sommeArtefacts.includes('art-brodie-helmet'));

  const firstEvent = ARTEFACTS.find((a) => a.relatedEventIds.length > 0)?.relatedEventIds[0];
  assert.ok(firstEvent);
  assert.ok(resolveArtefactIdsForEvent(firstEvent, ARTEFACTS).length >= 1);

  const summary = computeCollectibleSummary(
    ARTEFACTS,
    ['art-brodie-helmet', 'art-enigma-m3', 'art-trench-periscope'],
    ['art-brodie-helmet']
  );
  assert.equal(summary.totalArtefacts, ARTEFACTS.length);
  assert.equal(summary.collectedCount, 1);
  assert.equal(summary.unlockedCount, 3);
  assert.equal(summary.lockedCount, ARTEFACTS.length - 3);
});
