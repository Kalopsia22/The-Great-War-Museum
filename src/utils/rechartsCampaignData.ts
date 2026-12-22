import type { CampaignStatisticRecord } from '../data/campaignStats';
import {
  computeCasualtyRatePct,
  getTotalMilitaryCasualties,
  getTotalTroops,
} from './campaignStatistics';

export interface RechartsBarDatum {
  battleId: string;
  label: string;
  title: string;
  period: 'ww1' | 'ww2';
  theatre: string;
  year: number;
  troopsTotal: number;
  casualtiesTotal: number;
  casualtyRatePct: number;
  troopsSideA: number;
  troopsSideB: number;
  casualtiesSideA: number;
  casualtiesSideB: number;
  sideALabel: string;
  sideBLabel: string;
  militaryDead: number;
  militaryWoundedAndCaptured: number;
  civilianDead: number;
  certainty: CampaignStatisticRecord['certainty'];
}

export interface RechartsScatterDatum {
  battleId: string;
  label: string;
  title: string;
  period: 'ww1' | 'ww2';
  theatre: string;
  troopsTotal: number;
  casualtiesTotal: number;
  casualtyRatePct: number;
  bubbleSize: number;
}

export function buildRechartsBarData(
  records: readonly CampaignStatisticRecord[]
): RechartsBarDatum[] {
  return records.map((r) => ({
    battleId: r.battleId,
    label: r.shortLabel,
    title: r.title,
    period: r.period,
    theatre: r.theatre,
    year: r.startYear,
    troopsTotal: getTotalTroops(r),
    casualtiesTotal: getTotalMilitaryCasualties(r),
    casualtyRatePct: Number(computeCasualtyRatePct(r).toFixed(1)),
    troopsSideA: r.troopsSideA,
    troopsSideB: r.troopsSideB,
    casualtiesSideA: r.casualtiesSideA,
    casualtiesSideB: r.casualtiesSideB,
    sideALabel: r.sideALabel,
    sideBLabel: r.sideBLabel,
    militaryDead: r.militaryDead,
    militaryWoundedAndCaptured: r.militaryWoundedAndCaptured,
    civilianDead: r.civilianDead,
    certainty: r.certainty,
  }));
}

export function buildRechartsScatterData(
  records: readonly CampaignStatisticRecord[]
): RechartsScatterDatum[] {
  return records.map((r) => {
    const rate = Number(computeCasualtyRatePct(r).toFixed(1));
    return {
      battleId: r.battleId,
      label: r.shortLabel,
      title: r.title,
      period: r.period,
      theatre: r.theatre,
      troopsTotal: getTotalTroops(r),
      casualtiesTotal: getTotalMilitaryCasualties(r),
      casualtyRatePct: rate,
      bubbleSize: Math.max(80, Math.min(900, Math.round(rate * 8))),
    };
  });
}

export function computeChartSummaryMetrics(
  records: readonly CampaignStatisticRecord[]
): {
  highestCasualtyBattle: CampaignStatisticRecord | null;
  highestAttritionBattle: CampaignStatisticRecord | null;
  medianCasualtyRatePct: number;
} {
  if (records.length === 0) {
    return {
      highestCasualtyBattle: null,
      highestAttritionBattle: null,
      medianCasualtyRatePct: 0,
    };
  }

  let highestCasualtyBattle = records[0];
  let highestAttritionBattle = records[0];
  let highestRate = computeCasualtyRatePct(records[0]);
  const rates: number[] = [];

  for (const r of records) {
    if (getTotalMilitaryCasualties(r) > getTotalMilitaryCasualties(highestCasualtyBattle)) {
      highestCasualtyBattle = r;
    }
    const rate = computeCasualtyRatePct(r);
    rates.push(rate);
    if (rate > highestRate) {
      highestRate = rate;
      highestAttritionBattle = r;
    }
  }

  rates.sort((a, b) => a - b);
  const mid = Math.floor(rates.length / 2);
  const medianCasualtyRatePct =
    rates.length % 2 === 0 ? (rates[mid - 1] + rates[mid]) / 2 : rates[mid];

  return {
    highestCasualtyBattle,
    highestAttritionBattle,
    medianCasualtyRatePct: Number(medianCasualtyRatePct.toFixed(1)),
  };
}
