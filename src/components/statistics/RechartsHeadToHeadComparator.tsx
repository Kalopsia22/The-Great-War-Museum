import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeftRight, ArrowRight } from 'lucide-react';
import { CAMPAIGN_STATISTICS } from '../../data/campaignStats';
import {
  computeHeadToHeadComparison,
  formatCompactNumber,
  formatExactNumber,
  HEAD_TO_HEAD_PRESETS,
  type HeadToHeadMetricRow,
} from '../../utils/campaignStatistics';

interface RechartsHeadToHeadComparatorProps {
  onOpenBattle: (battleId: string) => void;
}

function formatMetricValue(value: number, unit: HeadToHeadMetricRow['unit']): string {
  if (unit === 'percent') return `${value.toFixed(1)}%`;
  if (unit === 'days') return `${Math.round(value).toLocaleString('en-US')} days`;
  if (value === 0) return '—';
  return formatExactNumber(value);
}

interface TooltipItem {
  payload?: {
    label: string;
    valueA: number;
    valueB: number;
    labelA: string;
    labelB: string;
  };
}

function ComparatorTooltip({ active, payload }: { active?: boolean; payload?: TooltipItem[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div className="bg-[#FFFFFF] border border-[#0B0B0B] shadow-[0_12px_28px_rgba(11,11,11,0.14)] p-3 font-journal-sans text-[11.5px] rounded-none max-w-[260px]">
      <p className="text-[10px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold pb-1.5 mb-1.5 border-b border-[#0B0B0B]/15">
        {datum.label}
      </p>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#0B0B0B]">
            <span className="w-2.5 h-2.5 bg-[#0B0B0B] inline-block" aria-hidden="true" />
            {datum.labelA}
          </span>
          <span className="font-semibold">{formatExactNumber(datum.valueA)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#0B0B0B]">
            <span className="w-2.5 h-2.5 bg-[#3D6EF2] inline-block" aria-hidden="true" />
            {datum.labelB}
          </span>
          <span className="font-semibold text-[#1D4ED8]">{formatExactNumber(datum.valueB)}</span>
        </div>
      </div>
    </div>
  );
}

export function RechartsHeadToHeadComparator({
  onOpenBattle,
}: RechartsHeadToHeadComparatorProps) {
  const [battleIdA, setBattleIdA] = useState<string>('battle-somme');
  const [battleIdB, setBattleIdB] = useState<string>('battle-stalingrad');

  const sortedOptions = useMemo(
    () =>
      [...CAMPAIGN_STATISTICS].sort((a, b) =>
        a.startYear !== b.startYear ? a.startYear - b.startYear : a.title.localeCompare(b.title)
      ),
    []
  );

  const campaignA = useMemo(
    () => CAMPAIGN_STATISTICS.find((c) => c.battleId === battleIdA) ?? CAMPAIGN_STATISTICS[0],
    [battleIdA]
  );

  const campaignB = useMemo(
    () =>
      CAMPAIGN_STATISTICS.find((c) => c.battleId === battleIdB) ??
      CAMPAIGN_STATISTICS[Math.min(1, CAMPAIGN_STATISTICS.length - 1)],
    [battleIdB]
  );

  const comparison = useMemo(
    () => computeHeadToHeadComparison(campaignA, campaignB),
    [campaignA, campaignB]
  );

  const chartData = useMemo(() => {
    return comparison.metrics
      .filter((m) => m.unit === 'count')
      .map((m) => ({
        label: m.label.replace('Total ', '').replace(' / Missing', ''),
        valueA: m.valueA,
        valueB: m.valueB,
        labelA: campaignA.shortLabel,
        labelB: campaignB.shortLabel,
      }));
  }, [comparison.metrics, campaignA.shortLabel, campaignB.shortLabel]);

  const handleSwap = () => {
    setBattleIdA(campaignB.battleId);
    setBattleIdB(campaignA.battleId);
  };

  return (
    <section
      data-testid="recharts-head-to-head-comparator"
      className="border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans rounded-none"
    >
      {/* Header */}
      <div className="p-6 sm:p-8 border-b border-[#0B0B0B] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
            Side-by-Side Campaign Matchup · Recharts Comparative Analysis
          </p>
          <h2 className="mt-2 font-journal-display text-3xl sm:text-4xl text-[#0B0B0B] leading-[0.96]">
            Head-to-Head Battle Comparator
          </h2>
          <p className="mt-2 text-[13.5px] text-[#3F3F3F] leading-relaxed">
            Contrast force commitments, military casualties, fatalities, civilian tolls, and attrition rates between any two major engagements across 1914–1945.
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {HEAD_TO_HEAD_PRESETS.map((preset) => {
            const active = battleIdA === preset.battleIdA && battleIdB === preset.battleIdB;
            return (
              <button
                key={preset.id}
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  setBattleIdA(preset.battleIdA);
                  setBattleIdB(preset.battleIdB);
                }}
                className={`px-3 py-1.5 text-[10.5px] uppercase tracking-[0.1em] font-semibold border cursor-pointer transition-colors rounded-none whitespace-nowrap ${
                  active
                    ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                    : 'bg-[#FFFFFF] text-[#3F3F3F] border-[#0B0B0B]/25 hover:border-[#3D6EF2] hover:text-[#0B0B0B]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selector Strip */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] divide-y md:divide-y-0 md:divide-x divide-[#0B0B0B] border-b border-[#0B0B0B] bg-[#FAFBFD]">
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B0B0B]">
              <span className="w-2.5 h-2.5 bg-[#0B0B0B] inline-block" aria-hidden="true" />
              Campaign A · {campaignA.period.toUpperCase()}
            </span>
            <span className="text-[#555555] tabular-nums">{campaignA.dateRange}</span>
          </div>
          <select
            aria-label="Select Campaign A for comparison"
            value={campaignA.battleId}
            onChange={(e) => setBattleIdA(e.target.value)}
            className="w-full bg-[#FFFFFF] border border-[#0B0B0B] px-3 py-2 font-journal-display text-xl text-[#0B0B0B] rounded-none focus:outline-none focus:border-[#3D6EF2]"
          >
            {sortedOptions.map((c) => (
              <option key={c.battleId} value={c.battleId}>
                {c.startYear} · {c.title} ({c.period.toUpperCase()})
              </option>
            ))}
          </select>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#555555]">
            <span className="truncate">{campaignA.theatre}</span>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => onOpenBattle(campaignA.battleId)}
              className="inline-flex items-center gap-1 text-[#3D6EF2] hover:text-[#0B0B0B] font-semibold uppercase tracking-[0.1em] shrink-0 cursor-pointer"
            >
              <span>Dossier</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center p-3 bg-[#FFFFFF]">
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={handleSwap}
            aria-label="Swap Campaign A and Campaign B"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors rounded-none"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="md:hidden">Swap Campaigns</span>
          </button>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
              <span className="w-2.5 h-2.5 bg-[#3D6EF2] inline-block" aria-hidden="true" />
              Campaign B · {campaignB.period.toUpperCase()}
            </span>
            <span className="text-[#555555] tabular-nums">{campaignB.dateRange}</span>
          </div>
          <select
            aria-label="Select Campaign B for comparison"
            value={campaignB.battleId}
            onChange={(e) => setBattleIdB(e.target.value)}
            className="w-full bg-[#FFFFFF] border border-[#0B0B0B] px-3 py-2 font-journal-display text-xl text-[#0B0B0B] rounded-none focus:outline-none focus:border-[#3D6EF2]"
          >
            {sortedOptions.map((c) => (
              <option key={c.battleId} value={c.battleId}>
                {c.startYear} · {c.title} ({c.period.toUpperCase()})
              </option>
            ))}
          </select>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#555555]">
            <span className="truncate">{campaignB.theatre}</span>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => onOpenBattle(campaignB.battleId)}
              className="inline-flex items-center gap-1 text-[#3D6EF2] hover:text-[#0B0B0B] font-semibold uppercase tracking-[0.1em] shrink-0 cursor-pointer"
            >
              <span>Dossier</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Headline Delta Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#0B0B0B]/15 border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.15em] text-[#555555] font-semibold">
            Engaged Force Ratio
          </p>
          <p className="mt-1 font-bodoni font-semibold text-2xl text-[#0B0B0B] tabular-nums">
            {comparison.troopsRatioLabel}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.15em] text-[#555555] font-semibold">
            Military Casualty Ratio
          </p>
          <p className="mt-1 font-bodoni font-semibold text-2xl text-[#9B2C2C] tabular-nums">
            {comparison.casualtiesRatioLabel}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.15em] text-[#555555] font-semibold">
            Attrition Rate Delta
          </p>
          <p className="mt-1 font-bodoni font-semibold text-2xl text-[#3D6EF2] tabular-nums">
            {comparison.casualtyRateDeltaPts > 0 ? '+' : ''}
            {comparison.casualtyRateDeltaPts.toFixed(1)} pts
          </p>
        </div>
      </div>

      {/* Grouped Bar Recharts Comparison */}
      <div className="p-5 sm:p-8 border-b border-[#0B0B0B]">
        <div className="flex flex-wrap items-center justify-center gap-6 pb-4 mb-2 border-b border-[#0B0B0B]/10 text-[11px] uppercase tracking-[0.1em] font-semibold">
          <span className="inline-flex items-center gap-2 text-[#0B0B0B]">
            <span className="w-3 h-2.5 bg-[#0B0B0B] inline-block" aria-hidden="true" />
            {campaignA.shortLabel} ({campaignA.startYear})
          </span>
          <span className="inline-flex items-center gap-2 text-[#1D4ED8]">
            <span className="w-3 h-2.5 bg-[#3D6EF2] inline-block" aria-hidden="true" />
            {campaignB.shortLabel} ({campaignB.startYear})
          </span>
        </div>

        <div className="w-full h-[320px] sm:h-[360px] min-w-0 overflow-hidden">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 14, right: 16, left: 0, bottom: 28 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EC" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#1F2430', fontSize: 11 }}
                axisLine={{ stroke: '#0B0B0B' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCompactNumber(Number(v))}
                tick={{ fill: '#3F3F3F', fontSize: 11 }}
                axisLine={{ stroke: '#0B0B0B' }}
                tickLine={false}
                width={56}
              />
              <Tooltip
                content={<ComparatorTooltip />}
                cursor={{ fill: 'rgba(61, 110, 242, 0.08)' }}
              />
              <Bar dataKey="valueA" name={campaignA.shortLabel} fill="#0B0B0B" maxBarSize={44} animationDuration={400} />
              <Bar dataKey="valueB" name={campaignB.shortLabel} fill="#3D6EF2" maxBarSize={44} animationDuration={400} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Exact Metric Comparison Ledger */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[12.5px] tabular-nums">
          <thead>
            <tr className="border-b border-[#0B0B0B] bg-[#FAFBFD] text-[10px] uppercase tracking-[0.14em] text-[#555555]">
              <th className="py-3 px-5 font-semibold">Metric</th>
              <th className="py-3 px-4 font-semibold text-[#0B0B0B] text-right">{campaignA.shortLabel}</th>
              <th className="py-3 px-4 font-semibold text-[#1D4ED8] text-right">{campaignB.shortLabel}</th>
              <th className="py-3 px-5 font-semibold text-right">Differential</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0B0B0B]/12">
            {comparison.metrics.map((row) => (
              <tr key={row.key} className="hover:bg-[#F7F9FC] transition-colors">
                <td className="py-3 px-5 font-medium text-[#0B0B0B]">{row.label}</td>
                <td
                  className={`py-3 px-4 text-right ${
                    row.higherSide === 'A' ? 'font-semibold text-[#0B0B0B]' : 'text-[#555555]'
                  }`}
                >
                  {formatMetricValue(row.valueA, row.unit)}
                </td>
                <td
                  className={`py-3 px-4 text-right ${
                    row.higherSide === 'B' ? 'font-semibold text-[#1D4ED8]' : 'text-[#555555]'
                  }`}
                >
                  {formatMetricValue(row.valueB, row.unit)}
                </td>
                <td className="py-3 px-5 text-right text-[11.5px] text-[#3F3F3F]">
                  {row.deltaLabel}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
