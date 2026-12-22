import test from 'node:test';
import assert from 'node:assert/strict';
import { BATTLES } from '../data/battles';
import { SOURCE_MAP } from '../data/sources';
import { CAMPAIGN_STATISTICS, GLOBAL_WAR_SUMMARIES } from '../data/campaignStats';
import {
  aggregateCampaignTotals,
  buildCampaignStatsCsv,
  computeAxisTicks,
  computeCasualtyRatePct,
  computeHeadToHeadComparison,
  computeTheatreBreakdown,
  filterCampaignStats,
  formatCompactNumber,
  getAvailableTheatres,
  getTotalMilitaryCasualties,
  getTotalTroops,
  HEAD_TO_HEAD_PRESETS,
  sortCampaignStats,
} from './campaignStatistics';

test('CAMPAIGN_STATISTICS covers every battle in BATTLES with unique IDs and valid sources', () => {
  const battleIds = new Set(BATTLES.map((b) => b.id));
  const statIds = new Set(CAMPAIGN_STATISTICS.map((s) => s.battleId));

  assert.equal(statIds.size, CAMPAIGN_STATISTICS.length, 'battleId entries must be unique');
  assert.equal(CAMPAIGN_STATISTICS.length, BATTLES.length, 'every battle record must have stats');

  for (const id of battleIds) {
    assert.ok(statIds.has(id), `missing campaign statistics for ${id}`);
  }

  for (const rec of CAMPAIGN_STATISTICS) {
    assert.ok(SOURCE_MAP[rec.sourceId], `invalid sourceId ${rec.sourceId} on ${rec.battleId}`);
    assert.ok(rec.troopsSideA > 0 && rec.troopsSideB > 0, `${rec.battleId} needs positive troops`);
    assert.ok(rec.casualtiesSideA >= 0 && rec.casualtiesSideB >= 0, `${rec.battleId} casualties >= 0`);
    assert.equal(
      rec.militaryDead + rec.militaryWoundedAndCaptured,
      getTotalMilitaryCasualties(rec),
      `${rec.battleId} military dead + wounded/captured must sum to total military casualties`
    );
    assert.ok(rec.civilianDead >= 0);
    assert.ok(rec.durationDays >= 1);
    assert.ok(rec.methodologyNote.trim().length > 10);
  }
});

test('GLOBAL_WAR_SUMMARIES covers both WWI and WWII with consistent totals', () => {
  assert.equal(GLOBAL_WAR_SUMMARIES.length, 2);
  const periods = GLOBAL_WAR_SUMMARIES.map((w) => w.period).sort();
  assert.deepEqual(periods, ['ww1', 'ww2']);

  for (const w of GLOBAL_WAR_SUMMARIES) {
    assert.ok(SOURCE_MAP[w.sourceId], `invalid sourceId ${w.sourceId}`);
    assert.equal(w.totalFatalities, w.militaryDead + w.civilianDead);
    assert.ok(w.totalMobilized > w.totalFatalities);
  }
});

test('filterCampaignStats and sortCampaignStats slice and rank campaigns accurately', () => {
  const ww1Only = filterCampaignStats(CAMPAIGN_STATISTICS, { war: 'ww1', theatre: 'all' });
  const ww2Only = filterCampaignStats(CAMPAIGN_STATISTICS, { war: 'ww2', theatre: 'all' });

  assert.equal(ww1Only.length, 9);
  assert.equal(ww2Only.length, 8);

  const easternWw2 = filterCampaignStats(CAMPAIGN_STATISTICS, {
    war: 'ww2',
    theatre: 'Eastern Front',
  });
  assert.deepEqual(
    easternWw2.map((r) => r.battleId).sort(),
    ['battle-kursk', 'battle-stalingrad']
  );

  const byCasualties = sortCampaignStats(CAMPAIGN_STATISTICS, 'casualties');
  assert.ok(
    getTotalMilitaryCasualties(byCasualties[0]) >= getTotalMilitaryCasualties(byCasualties[1])
  );
  assert.equal(byCasualties[0].battleId, 'battle-hundred-days');

  const byTroops = sortCampaignStats(CAMPAIGN_STATISTICS, 'troops');
  assert.ok(getTotalTroops(byTroops[0]) >= getTotalTroops(byTroops[1]));

  const searched = filterCampaignStats(CAMPAIGN_STATISTICS, {
    war: 'all',
    theatre: 'all',
    search: 'midway',
  });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].battleId, 'battle-midway');
});

test('aggregateCampaignTotals and computeTheatreBreakdown conserve sums', () => {
  const totals = aggregateCampaignTotals(CAMPAIGN_STATISTICS);
  assert.equal(totals.campaignCount, 17);
  assert.equal(totals.ww1Count + totals.ww2Count, 17);
  assert.equal(totals.totalTroops, totals.troopsSideA + totals.troopsSideB);
  assert.equal(totals.totalMilitaryCasualties, totals.casualtiesSideA + totals.casualtiesSideB);
  assert.equal(totals.combinedFatalities, totals.totalMilitaryDead + totals.totalCivilianDead);

  const breakdown = computeTheatreBreakdown(CAMPAIGN_STATISTICS);
  assert.equal(breakdown.length, getAvailableTheatres().length);
  const sumCas = breakdown.reduce((acc, t) => acc + t.totalCasualties, 0);
  assert.equal(sumCas, totals.totalMilitaryCasualties);
});

test('computeCasualtyRatePct, formatCompactNumber, computeAxisTicks, and CSV export behave cleanly', () => {
  const stalingrad = CAMPAIGN_STATISTICS.find((r) => r.battleId === 'battle-stalingrad');
  assert.ok(stalingrad);
  const rate = computeCasualtyRatePct(stalingrad);
  assert.ok(rate > 80 && rate <= 100);

  assert.equal(formatCompactNumber(1_250_000), '1.25M');
  assert.equal(formatCompactNumber(24_000_000), '24.0M');
  assert.equal(formatCompactNumber(420_000), '420K');
  assert.equal(formatCompactNumber(98), '98');

  const scale = computeAxisTicks(2_340_000, 4);
  assert.ok(scale.ceiling >= 2_340_000);
  assert.equal(scale.ticks[0], 0);
  assert.ok(scale.ticks[scale.ticks.length - 1] === scale.ceiling);

  const csv = buildCampaignStatsCsv(CAMPAIGN_STATISTICS.slice(0, 2));
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].includes('Total Troops Engaged'));
  assert.ok(lines[0].includes('Total Military Casualties'));
});

test('HEAD_TO_HEAD_PRESETS reference valid campaigns and computeHeadToHeadComparison calculates deltas', () => {
  const byId = new Map(CAMPAIGN_STATISTICS.map((c) => [c.battleId, c]));
  assert.ok(HEAD_TO_HEAD_PRESETS.length >= 4);

  for (const preset of HEAD_TO_HEAD_PRESETS) {
    assert.ok(byId.has(preset.battleIdA), `missing preset A ${preset.battleIdA}`);
    assert.ok(byId.has(preset.battleIdB), `missing preset B ${preset.battleIdB}`);
    assert.notEqual(preset.battleIdA, preset.battleIdB);
  }

  const somme = byId.get('battle-somme')!;
  const stalingrad = byId.get('battle-stalingrad')!;
  const result = computeHeadToHeadComparison(somme, stalingrad);

  assert.equal(result.metrics.length, 7);
  const casRow = result.metrics.find((m) => m.key === 'casualties')!;
  assert.equal(casRow.higherSide, 'B');
  assert.equal(casRow.shareBPct, 100);
  assert.ok(casRow.shareAPct > 0 && casRow.shareAPct < 100);

  const tieResult = computeHeadToHeadComparison(somme, somme);
  assert.equal(tieResult.casualtyRateDeltaPts, 0);
  assert.equal(tieResult.metrics[0].higherSide, 'tie');
  assert.equal(tieResult.metrics[0].deltaLabel, 'Equal');
});
