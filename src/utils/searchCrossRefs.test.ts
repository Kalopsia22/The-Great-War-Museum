import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyEra,
  extractYearFromDate,
  filterAndCountSearchResults,
  resolveCrossRefsForResult,
} from './searchCrossRefs';
import { searchArchiveCorpus } from './archiveEngine';

test('extractYearFromDate parses historical years safely', () => {
  assert.equal(extractYearFromDate('21 Feb – 18 Dec 1916'), 1916);
  assert.equal(extractYearFromDate('Founded 1856'), 1856);
  assert.equal(extractYearFromDate('Undated dossier'), null);
});

test('classifyEra maps dates to ww1, interwar, ww2, or all', () => {
  assert.equal(classifyEra('1916'), 'ww1');
  assert.equal(classifyEra('1929'), 'interwar');
  assert.equal(classifyEra('1944'), 'ww2');
  assert.equal(classifyEra('No year'), 'all');
});

test('searchArchiveCorpus indexes medals and resolves cross-references', () => {
  const medalHits = searchArchiveCorpus('Victoria Cross');
  assert.ok(medalHits.some((r) => r.entityType === 'Medal'), 'Expected Medal result for Victoria Cross');

  const verdunHits = searchArchiveCorpus('Verdun');
  const verdunBattle = verdunHits.find((r) => r.entityType === 'Battle');
  assert.ok(verdunBattle, 'Expected Battle result for Verdun');
  const refs = resolveCrossRefsForResult(verdunBattle);
  assert.ok(refs.some((r) => r.kind === 'atlas'), 'Expected Atlas cross-ref');
  assert.ok(refs.some((r) => r.kind === 'museum'), 'Expected 3D museum cross-ref');
});

test('filterAndCountSearchResults computes counts and filters by entity and era', () => {
  const sample = searchArchiveCorpus('Normandy');
  const { filtered: allFiltered, entityCounts } = filterAndCountSearchResults(sample, 'All', 'all');
  assert.equal(entityCounts.All, allFiltered.length);
  assert.ok(allFiltered.length > 0);

  const { filtered: ww1Only } = filterAndCountSearchResults(sample, 'All', 'ww1');
  assert.ok(ww1Only.length <= allFiltered.length);
});
