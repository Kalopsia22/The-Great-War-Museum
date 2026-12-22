import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBattleScaleComparison,
  computeYearSpanLabel,
  parseApproximateCount,
  parseRepresentativeYear,
  pickDefaultComparatorArtefacts,
  pickDefaultComparatorBattles,
} from './museumComparator';
import { ARTEFACTS } from '../data/museumAndArchive';
import { BATTLES } from '../data/battles';

test('parseRepresentativeYear extracts earliest 4-digit archival year', () => {
  assert.equal(parseRepresentativeYear('1916–1918'), 1916);
  assert.equal(parseRepresentativeYear('June 6 – August 1944'), 1944);
  assert.equal(parseRepresentativeYear('Unknown date'), null);
});

test('computeYearSpanLabel describes chronological spacing clearly', () => {
  assert.equal(computeYearSpanLabel('1916', '1944'), '28 yrs apart · Left earlier');
  assert.equal(computeYearSpanLabel('1940', '1940'), 'Contemporaneous (1940)');
  assert.equal(computeYearSpanLabel('1942', '1917'), '25 yrs apart · Right earlier');
});

test('parseApproximateCount handles commas, thousands, and millions', () => {
  assert.equal(parseApproximateCount('1,010,000+'), 1_010_000);
  assert.equal(parseApproximateCount('2.4 million'), 2_400_000);
  assert.equal(parseApproximateCount('450k troops'), 450_000);
  assert.equal(parseApproximateCount('Uncertain'), null);
});

test('buildBattleScaleComparison computes proportional bar percentages', () => {
  const row = buildBattleScaleComparison('Estimated Casualties', '1,000,000', '500,000');
  assert.equal(row.leftPercent, 100);
  assert.equal(row.rightPercent, 50);
});

test('default comparator pickers pair WWI and WWII entries across eras', () => {
  const [artA, artB] = pickDefaultComparatorArtefacts(ARTEFACTS, 'art-brodie-helmet');
  assert.equal(artA, 'art-brodie-helmet');
  assert.notEqual(artA, artB);
  const bRec = ARTEFACTS.find((a) => a.id === artB);
  assert.equal(bRec?.period, 'ww2');

  const [batA, batB] = pickDefaultComparatorBattles(BATTLES, 'battle-somme');
  assert.equal(batA, 'battle-somme');
  assert.notEqual(batA, batB);
  const batBRec = BATTLES.find((b) => b.id === batB);
  assert.equal(batBRec?.period, 'ww2');
});
