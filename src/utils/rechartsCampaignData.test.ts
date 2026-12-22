import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN_STATISTICS } from '../data/campaignStats';
import {
  buildRechartsBarData,
  buildRechartsScatterData,
  computeChartSummaryMetrics,
} from './rechartsCampaignData';

describe('rechartsCampaignData helpers', () => {
  it('transforms campaign statistics into bar chart datums accurately', () => {
    const result = buildRechartsBarData(CAMPAIGN_STATISTICS);
    assert.equal(result.length, CAMPAIGN_STATISTICS.length);

    const stalingrad = result.find((d) => d.battleId === 'battle-stalingrad');
    assert.ok(stalingrad);
    assert.equal(stalingrad.troopsTotal, stalingrad.troopsSideA + stalingrad.troopsSideB);
    assert.equal(
      stalingrad.casualtiesTotal,
      stalingrad.casualtiesSideA + stalingrad.casualtiesSideB
    );
    assert.ok(stalingrad.casualtyRatePct > 0 && stalingrad.casualtyRatePct <= 100);
  });

  it('transforms campaign statistics into bounded scatter datums', () => {
    const scatter = buildRechartsScatterData(CAMPAIGN_STATISTICS);
    assert.equal(scatter.length, CAMPAIGN_STATISTICS.length);

    for (const datum of scatter) {
      assert.ok(datum.troopsTotal > 0);
      assert.ok(datum.casualtiesTotal > 0);
      assert.ok(datum.bubbleSize >= 80 && datum.bubbleSize <= 900);
      assert.ok(datum.period === 'ww1' || datum.period === 'ww2');
    }
  });

  it('computes summary metrics and handles empty arrays cleanly', () => {
    const empty = computeChartSummaryMetrics([]);
    assert.equal(empty.highestCasualtyBattle, null);
    assert.equal(empty.highestAttritionBattle, null);
    assert.equal(empty.medianCasualtyRatePct, 0);

    const summary = computeChartSummaryMetrics(CAMPAIGN_STATISTICS);
    assert.ok(summary.highestCasualtyBattle !== null);
    assert.ok(summary.highestAttritionBattle !== null);
    assert.ok(summary.medianCasualtyRatePct > 0 && summary.medianCasualtyRatePct <= 100);

    // Ensure Stalingrad is among the highest-casualty campaigns
    const stalingrad = CAMPAIGN_STATISTICS.find((c) => c.battleId === 'battle-stalingrad');
    assert.ok(stalingrad);
    const highestCas =
      summary.highestCasualtyBattle.casualtiesSideA +
      summary.highestCasualtyBattle.casualtiesSideB;
    const stalingradCas = stalingrad.casualtiesSideA + stalingrad.casualtiesSideB;
    assert.ok(highestCas >= stalingradCas);
  });
});
