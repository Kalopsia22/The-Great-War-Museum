import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDAL_CATALOG } from '../data/medalsAndDecorations.ts';
import {
  buildRibbonGradientCss,
  filterAndSortMedals,
  summarizeMedalCatalog,
} from './medalCatalog.ts';

test('MEDAL_CATALOG contains authentic ribbons, citations, and recipients for every entry', () => {
  assert.ok(MEDAL_CATALOG.length >= 10);
  for (const m of MEDAL_CATALOG) {
    assert.ok(m.ribbonStripes.length > 0, `missing stripes for ${m.id}`);
    assert.ok(m.citation.standard.length > 10, `missing citation for ${m.id}`);
    assert.ok(m.recipients.length >= 1, `missing recipients for ${m.id}`);
  }
});

test('buildRibbonGradientCss normalizes stripe widths and supports diagonal RAF DFC ribbon', () => {
  const vertical = buildRibbonGradientCss(
    [
      { color: '#111111', widthPct: 25 },
      { color: '#eeeeee', widthPct: 75 },
    ],
    'vertical'
  );
  assert.match(vertical, /^linear-gradient\(90deg,/);
  assert.match(vertical, /#111111 0%, #111111 25%/);

  const diagonal = buildRibbonGradientCss(
    [
      { color: '#5A2D6E', widthPct: 1 },
      { color: '#FFFFFF', widthPct: 1 },
    ],
    'diagonal'
  );
  assert.match(diagonal, /^linear-gradient\(135deg,/);
  assert.match(diagonal, /#5A2D6E 0%, #5A2D6E 50%/);
});

test('filterAndSortMedals filters by era, nation, tier, and recipient query cleanly', () => {
  const ww1Only = filterAndSortMedals(MEDAL_CATALOG, {
    era: 'ww1',
    tier: 'all',
    nation: 'all',
    query: '',
    sortBy: 'precedence',
  });
  assert.ok(ww1Only.some((m) => m.id === 'cross-of-st-george'));

  const ww2Only = filterAndSortMedals(MEDAL_CATALOG, {
    era: 'ww2',
    tier: 'all',
    nation: 'all',
    query: '',
    sortBy: 'precedence',
  });
  assert.ok(!ww2Only.some((m) => m.id === 'cross-of-st-george'));

  const byRecipient = filterAndSortMedals(MEDAL_CATALOG, {
    era: 'all',
    tier: 'all',
    nation: 'all',
    query: 'wilfred owen',
    sortBy: 'name',
  });
  assert.equal(byRecipient.length, 1);
  assert.equal(byRecipient[0].id, 'military-cross');

  const byFounded = filterAndSortMedals(MEDAL_CATALOG, {
    era: 'all',
    tier: 'all',
    nation: 'all',
    query: '',
    sortBy: 'founded',
  });
  assert.equal(byFounded[0].foundedYear <= byFounded[1].foundedYear, true);
});

test('summarizeMedalCatalog counts decorations, recipients, and nations accurately', () => {
  const summary = summarizeMedalCatalog(MEDAL_CATALOG);
  assert.equal(summary.decorationCount, MEDAL_CATALOG.length);
  assert.ok(summary.recipientCount >= 18);
  assert.ok(summary.nationCount >= 4);
});
