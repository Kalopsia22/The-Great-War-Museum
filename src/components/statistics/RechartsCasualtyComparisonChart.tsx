import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  ArrowRight,
  BarChart3,
  Layers,
  Scale,
  ScatterChart as ScatterChartIcon,
} from 'lucide-react';
import { CAMPAIGN_STATISTICS } from '../../data/campaignStats';
import { SOURCE_MAP } from '../../data/sources';
import {
  aggregateCampaignTotals,
  computeCasualtyRatePct,
  filterCampaignStats,
  formatCompactNumber,
  formatExactNumber,
  getAvailableTheatres,
  getTotalMilitaryCasualties,
  getTotalTroops,
  sortCampaignStats,
  type CampaignSortKey,
  type WarFilterMode,
} from '../../utils/campaignStatistics';
import {
  buildRechartsBarData,
  buildRechartsScatterData,
  computeChartSummaryMetrics,
  type RechartsBarDatum,
  type RechartsScatterDatum,
} from '../../utils/rechartsCampaignData';

type ChartMode = 'strength_vs_casualties' | 'coalition_split' | 'casualty_breakdown' | 'scatter';

interface RechartsCasualtyComparisonChartProps {
  onOpenBattle: (battleId: string) => void;
  onOpenFullStats?: () => void;
}

const CHART_MODES: { id: ChartMode; label: string; icon: typeof BarChart3 }[] = [
  { id: 'strength_vs_casualties', label: 'Strength vs. Casualties', icon: BarChart3 },
  { id: 'coalition_split', label: 'By Coalition', icon: Scale },
  { id: 'casualty_breakdown', label: 'Casualty Breakdown', icon: Layers },
  { id: 'scatter', label: 'Scale vs. Attrition', icon: ScatterChartIcon },
];

const CERTAINTY_LABELS: Record<'documented' | 'approximate' | 'contested', string> = {
  documented: 'Documented Roll',
  approximate: 'Archival Midpoint',
  contested: 'Debated Range',
};

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
  payload?: RechartsBarDatum | RechartsScatterDatum;
}

function ArchivalBarTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  mode: ChartMode;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload as RechartsBarDatum | undefined;
  if (!datum) return null;

  return (
    <div className="bg-[#FFFFFF] border border-[#0B0B0B] shadow-[0_12px_30px_rgba(11,11,11,0.16)] p-3.5 max-w-[290px] font-journal-sans text-[#0B0B0B] rounded-none">
      <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-[#0B0B0B]/15">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
            {datum.period.toUpperCase()} · {datum.theatre} · {datum.year}
          </p>
          <p className="font-journal-display text-[17px] leading-tight text-[#0B0B0B] mt-0.5">
            {datum.title}
          </p>
        </div>
      </div>

      <div className="space-y-1.5 text-[11.5px] tabular-nums">
        {mode === 'strength_vs_casualties' && (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#3F3F3F]">
                <span className="w-2.5 h-2.5 bg-[#0B0B0B] inline-block" />
                Troops Engaged
              </span>
              <span className="font-semibold text-[#0B0B0B]">{formatExactNumber(datum.troopsTotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#3F3F3F]">
                <span className="w-2.5 h-2.5 bg-[#9B2C2C] inline-block" />
                Military Casualties
              </span>
              <span className="font-semibold text-[#9B2C2C]">{formatExactNumber(datum.casualtiesTotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#E5E5E5]">
              <span className="inline-flex items-center gap-1.5 text-[#3F3F3F]">
                <span className="w-2.5 h-0.5 bg-[#1668FF] inline-block" />
                Casualty Rate
              </span>
              <span className="font-semibold text-[#3D6EF2]">{datum.casualtyRatePct.toFixed(1)}%</span>
            </div>
          </>
        )}

        {mode === 'coalition_split' && (
          <>
            <div className="text-[10px] uppercase tracking-[0.12em] text-[#555555] font-semibold">
              {datum.sideALabel}
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#4A4A4A]">Strength / Losses</span>
              <span className="font-semibold">
                {formatCompactNumber(datum.troopsSideA)} /{' '}
                <span className="text-[#9B2C2C]">{formatCompactNumber(datum.casualtiesSideA)}</span>
              </span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.12em] text-[#555555] font-semibold pt-1.5 border-t border-[#E5E5E5]">
              {datum.sideBLabel}
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#4A4A4A]">Strength / Losses</span>
              <span className="font-semibold">
                {formatCompactNumber(datum.troopsSideB)} /{' '}
                <span className="text-[#641E1E]">{formatCompactNumber(datum.casualtiesSideB)}</span>
              </span>
            </div>
          </>
        )}

        {mode === 'casualty_breakdown' && (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#3F3F3F]">
                <span className="w-2.5 h-2.5 bg-[#7A1F2B] inline-block" />
                Military Dead / Missing
              </span>
              <span className="font-semibold">{formatExactNumber(datum.militaryDead)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#3F3F3F]">
                <span className="w-2.5 h-2.5 bg-[#5A6170] inline-block" />
                Wounded &amp; Captured
              </span>
              <span className="font-semibold">{formatExactNumber(datum.militaryWoundedAndCaptured)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#3F3F3F]">
                <span className="w-2.5 h-2.5 bg-[#C26B56] inline-block" />
                Civilian Dead (Recorded)
              </span>
              <span className="font-semibold">{formatExactNumber(datum.civilianDead)}</span>
            </div>
          </>
        )}
      </div>

      <p className="mt-2 pt-1.5 border-t border-[#0B0B0B]/10 text-[10px] uppercase tracking-[0.12em] text-[#666666]">
        Click bar to inspect dossier &amp; sources
      </p>
    </div>
  );
}

function ArchivalScatterTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload as RechartsScatterDatum | undefined;
  if (!datum) return null;

  return (
    <div className="bg-[#FFFFFF] border border-[#0B0B0B] shadow-[0_12px_30px_rgba(11,11,11,0.16)] p-3.5 max-w-[270px] font-journal-sans text-[#0B0B0B] rounded-none">
      <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
        {datum.period.toUpperCase()} · {datum.theatre}
      </p>
      <p className="font-journal-display text-[17px] leading-tight mt-0.5">{datum.title}</p>
      <div className="mt-2 space-y-1 text-[11.5px] tabular-nums border-t border-[#0B0B0B]/15 pt-2">
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Troops Engaged</span>
          <span className="font-semibold">{formatExactNumber(datum.troopsTotal)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Military Casualties</span>
          <span className="font-semibold text-[#9B2C2C]">{formatExactNumber(datum.casualtiesTotal)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Attrition Rate</span>
          <span className="font-semibold text-[#3D6EF2]">{datum.casualtyRatePct.toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
}

export function RechartsCasualtyComparisonChart({
  onOpenBattle,
  onOpenFullStats,
}: RechartsCasualtyComparisonChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('strength_vs_casualties');
  const [warFilter, setWarFilter] = useState<WarFilterMode>('all');
  const [theatreFilter, setTheatreFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<CampaignSortKey>('casualties');
  const [displayLimit, setDisplayLimit] = useState<'top10' | 'all'>('top10');
  const [selectedBattleId, setSelectedBattleId] = useState<string>('battle-stalingrad');

  const theatres = useMemo(() => getAvailableTheatres(CAMPAIGN_STATISTICS), []);

  const filteredRecords = useMemo(() => {
    const filtered = filterCampaignStats(CAMPAIGN_STATISTICS, {
      war: warFilter,
      theatre: theatreFilter,
    });
    return sortCampaignStats(filtered, sortKey);
  }, [warFilter, theatreFilter, sortKey]);

  const visibleRecords = useMemo(
    () => (displayLimit === 'top10' && chartMode !== 'scatter' ? filteredRecords.slice(0, 10) : filteredRecords),
    [filteredRecords, displayLimit, chartMode]
  );

  const barData = useMemo(() => buildRechartsBarData(visibleRecords), [visibleRecords]);
  const scatterData = useMemo(() => buildRechartsScatterData(filteredRecords), [filteredRecords]);
  const scatterWw1 = useMemo(() => scatterData.filter((d) => d.period === 'ww1'), [scatterData]);
  const scatterWw2 = useMemo(() => scatterData.filter((d) => d.period === 'ww2'), [scatterData]);

  const totals = useMemo(() => aggregateCampaignTotals(filteredRecords), [filteredRecords]);
  const summaryMetrics = useMemo(() => computeChartSummaryMetrics(filteredRecords), [filteredRecords]);

  const selectedRecord = useMemo(() => {
    return (
      filteredRecords.find((r) => r.battleId === selectedBattleId) ??
      visibleRecords[0] ??
      CAMPAIGN_STATISTICS[0]
    );
  }, [filteredRecords, visibleRecords, selectedBattleId]);

  const selectedSource = SOURCE_MAP[selectedRecord.sourceId];

  const handleBarSelect = (data: unknown) => {
    const maybeRecord = data as { battleId?: string; payload?: { battleId?: string } } | null;
    const id = maybeRecord?.battleId ?? maybeRecord?.payload?.battleId;
    if (id) setSelectedBattleId(id);
  };

  const handleChartClick = (state: { activeTooltipIndex?: number | string | null; activeLabel?: string | number }) => {
    const rawIdx = state?.activeTooltipIndex;
    const numericIdx = typeof rawIdx === 'number' ? rawIdx : typeof rawIdx === 'string' ? Number(rawIdx) : Number.NaN;
    if (Number.isInteger(numericIdx) && numericIdx >= 0 && numericIdx < barData.length) {
      setSelectedBattleId(barData[numericIdx].battleId);
      return;
    }
    if (state?.activeLabel !== undefined) {
      const label = String(state.activeLabel);
      const found = barData.find((d) => d.label === label);
      if (found) setSelectedBattleId(found.battleId);
    }
  };

  return (
    <section
      aria-label="Comparative Campaign Casualty Statistics"
      data-testid="recharts-casualty-comparison"
      className="border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans rounded-none"
    >
      {/* Header Band */}
      <div className="border-b border-[#0B0B0B]">
        <div className="p-6 sm:p-8 max-w-3xl">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
            Quantitative Archive · Interactive Comparative Chart
          </p>
          <h2 className="mt-2 font-journal-display text-3xl sm:text-4xl lg:text-[2.65rem] leading-[0.95] text-[#0B0B0B]">
            Troop Strength vs. Casualties
          </h2>
          <p className="mt-2.5 text-[13.5px] sm:text-[14px] text-[#3F3F3F] leading-relaxed">
            Compare committed forces, coalition losses, fatality composition, and attrition intensity across{' '}
            <span className="tabular-nums font-medium text-[#0B0B0B]">{filteredRecords.length}</span>{' '}
            archived campaigns from 1914 to 1945. Select any bar or engagement point to inspect its historical methodology and source citation.
          </p>
        </div>

        {/* Chart Mode Tabs — Balanced Full-Width Architectural Strip */}
        <div
          role="tablist"
          aria-label="Comparative chart views"
          className="grid grid-cols-2 lg:grid-cols-4 border-t border-[#0B0B0B] bg-[#FFFFFF]"
        >
          {CHART_MODES.map((mode, idx) => {
            const Icon = mode.icon;
            const active = chartMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                data-uiverse-raw="true"
                data-testid={`recharts-mode-${mode.id}`}
                aria-selected={active}
                onClick={() => setChartMode(mode.id)}
                className={`inline-flex items-center justify-center gap-2 px-3 py-3 text-[10.5px] sm:text-[11px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer whitespace-nowrap rounded-none ${
                  idx % 2 === 1 ? 'border-l border-[#0B0B0B]' : ''
                } ${
                  idx >= 2 ? 'border-t lg:border-t-0 lg:border-l border-[#0B0B0B]' : ''
                } ${
                  active
                    ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#3F3F3F] hover:bg-[#F7F9FC] hover:text-[#0B0B0B]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#0B0B0B]/15 border-b border-[#0B0B0B] bg-[#FAFBFD]">
        <div className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.15em] text-[#555555] font-semibold">
            Highest-Casualty Battle
          </p>
          <p className="mt-1 font-journal-display text-xl sm:text-2xl text-[#0B0B0B] leading-tight truncate">
            {summaryMetrics.highestCasualtyBattle?.shortLabel ?? '—'}
          </p>
          <p className="mt-0.5 text-[11.5px] tabular-nums text-[#9B2C2C] font-semibold">
            {summaryMetrics.highestCasualtyBattle
              ? `${formatCompactNumber(getTotalMilitaryCasualties(summaryMetrics.highestCasualtyBattle))} losses`
              : 'No data'}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.15em] text-[#555555] font-semibold">
            Highest Attrition Rate
          </p>
          <p className="mt-1 font-journal-display text-xl sm:text-2xl text-[#0B0B0B] leading-tight truncate">
            {summaryMetrics.highestAttritionBattle?.shortLabel ?? '—'}
          </p>
          <p className="mt-0.5 text-[11.5px] tabular-nums text-[#3D6EF2] font-semibold">
            {summaryMetrics.highestAttritionBattle
              ? `${computeCasualtyRatePct(summaryMetrics.highestAttritionBattle).toFixed(1)}% of engaged force`
              : 'No data'}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.15em] text-[#555555] font-semibold">
            Median Casualty Rate
          </p>
          <p className="mt-1 font-journal-display text-xl sm:text-2xl text-[#0B0B0B] tabular-nums leading-tight">
            {summaryMetrics.medianCasualtyRatePct.toFixed(1)}%
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#555555] tabular-nums">
            Across {filteredRecords.length} selected campaign{filteredRecords.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.15em] text-[#555555] font-semibold">
            Total Military Losses
          </p>
          <p className="mt-1 font-journal-display text-xl sm:text-2xl text-[#9B2C2C] tabular-nums leading-tight">
            {formatCompactNumber(totals.totalMilitaryCasualties)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#555555] tabular-nums">
            of {formatCompactNumber(totals.totalTroops)} troops engaged
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="px-5 sm:px-8 py-4 border-b border-[#0B0B0B]/20 flex flex-wrap items-center justify-between gap-3 bg-[#FFFFFF]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#0B0B0B]">
            {(
              [
                { id: 'all', label: 'All Wars' },
                { id: 'ww1', label: 'WWI' },
                { id: 'ww2', label: 'WWII' },
              ] as const
            ).map((opt, idx) => (
              <button
                key={opt.id}
                type="button"
                data-uiverse-raw="true"
                data-testid={`recharts-war-${opt.id}`}
                onClick={() => setWarFilter(opt.id)}
                className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors rounded-none ${
                  idx > 0 ? 'border-l border-[#0B0B0B]' : ''
                } ${
                  warFilter === opt.id
                    ? 'bg-[#3D6EF2] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#3F3F3F] hover:text-[#0B0B0B]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter chart by theatre"
            value={theatreFilter}
            onChange={(e) => setTheatreFilter(e.target.value)}
            className="bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] text-[11.5px] px-3 py-1.5 rounded-none focus:outline-none focus:border-[#3D6EF2]"
          >
            <option value="all">All Theatres</option>
            {theatres.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort campaigns"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as CampaignSortKey)}
            className="bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] text-[11.5px] px-3 py-1.5 rounded-none focus:outline-none focus:border-[#3D6EF2]"
          >
            <option value="casualties">Sort: Total Casualties</option>
            <option value="troops">Sort: Troops Engaged</option>
            <option value="rate">Sort: Casualty Rate %</option>
            <option value="chronological">Sort: Chronological</option>
          </select>
        </div>

        {chartMode !== 'scatter' && (
          <div className="inline-flex border border-[#0B0B0B]">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setDisplayLimit('top10')}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.11em] font-medium cursor-pointer rounded-none ${
                displayLimit === 'top10'
                  ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#3F3F3F] hover:text-[#0B0B0B]'
              }`}
            >
              Top 10
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setDisplayLimit('all')}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.11em] font-medium border-l border-[#0B0B0B] cursor-pointer rounded-none ${
                displayLimit === 'all'
                  ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#3F3F3F] hover:text-[#0B0B0B]'
              }`}
            >
              All {filteredRecords.length}
            </button>
          </div>
        )}
      </div>

      {/* Recharts Canvas */}
      <div className="p-4 sm:p-6 lg:p-8 min-w-0">
        {filteredRecords.length === 0 ? (
          <div className="h-[340px] flex flex-col items-center justify-center text-center border border-dashed border-[#0B0B0B]/25 p-6">
            <p className="font-journal-display text-2xl text-[#0B0B0B]">
              No campaigns match this filter combination.
            </p>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                setWarFilter('all');
                setTheatreFilter('all');
              }}
              className="mt-3 text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] underline underline-offset-4 cursor-pointer"
            >
              Reset Chart Filters
            </button>
          </div>
        ) : (
          <>
            {/* Dedicated HTML Legend Strip (zero collision on mobile/desktop) */}
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pb-4 mb-2 border-b border-[#0B0B0B]/10 text-[10.5px] uppercase tracking-[0.09em] font-medium text-[#3F3F3F]">
              {chartMode === 'strength_vs_casualties' && (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2.5 bg-[#0B0B0B] inline-block" aria-hidden="true" />
                    Troops Engaged
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2.5 bg-[#9B2C2C] inline-block" aria-hidden="true" />
                    Military Casualties
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#3D6EF2]">
                    <span className="w-4 h-0.5 bg-[#1668FF] inline-block" aria-hidden="true" />
                    Casualty Rate (%)
                  </span>
                </>
              )}
              {chartMode === 'coalition_split' && (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2.5 bg-[#0B0B0B] inline-block" aria-hidden="true" />
                    Allied / Entente Strength
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#3D6EF2]">
                    <span className="w-3 h-2.5 bg-[#3D6EF2] inline-block" aria-hidden="true" />
                    Axis / Central Strength
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2.5 bg-[#9B2C2C] inline-block" aria-hidden="true" />
                    Allied / Entente Losses
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2.5 bg-[#641E1E] inline-block" aria-hidden="true" />
                    Axis / Central Losses
                  </span>
                </>
              )}
              {chartMode === 'casualty_breakdown' && (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2.5 bg-[#7A1F2B] inline-block" aria-hidden="true" />
                    Military Dead / Missing
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2.5 bg-[#5A6170] inline-block" aria-hidden="true" />
                    Wounded &amp; Captured
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2.5 bg-[#C26B56] inline-block" aria-hidden="true" />
                    Civilian Dead (Recorded)
                  </span>
                </>
              )}
              {chartMode === 'scatter' && (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0B0B0B] inline-block" aria-hidden="true" />
                    First World War (1914–1918)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#3D6EF2]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#3D6EF2] inline-block" aria-hidden="true" />
                    Second World War (1939–1945)
                  </span>
                  <span className="text-[#666666] normal-case tracking-normal italic">
                    (Bubble size reflects attrition rate %)
                  </span>
                </>
              )}
            </div>

            <div className="w-full h-[360px] sm:h-[420px] min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'strength_vs_casualties' ? (
                <ComposedChart
                  data={barData}
                  margin={{ top: 12, right: 12, left: 0, bottom: 56 }}
                  onClick={handleChartClick}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EC" vertical={false} />
                  <XAxis
                    dataKey="label"
                    angle={-32}
                    textAnchor="end"
                    interval={0}
                    height={68}
                    tick={{ fill: '#1F2430', fontSize: 11, fontFamily: 'var(--font-journal-sans, sans-serif)' }}
                    axisLine={{ stroke: '#0B0B0B' }}
                    tickLine={{ stroke: '#0B0B0B' }}
                  />
                  <YAxis
                    yAxisId="left"
                    tickFormatter={(v) => formatCompactNumber(Number(v))}
                    tick={{ fill: '#3F3F3F', fontSize: 11 }}
                    axisLine={{ stroke: '#0B0B0B' }}
                    tickLine={false}
                    width={54}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: '#3D6EF2', fontSize: 11 }}
                    axisLine={{ stroke: '#3D6EF2' }}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    content={<ArchivalBarTooltip mode={chartMode} />}
                    cursor={{ fill: 'rgba(61, 110, 242, 0.08)' }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="troopsTotal"
                    name="Troops Engaged"
                    fill="#0B0B0B"
                    maxBarSize={28}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  >
                    {barData.map((entry) => (
                      <Cell
                        key={`troops-${entry.battleId}`}
                        fill={entry.battleId === selectedRecord.battleId ? '#1E293B' : '#0B0B0B'}
                        fillOpacity={entry.battleId === selectedRecord.battleId ? 1 : 0.85}
                      />
                    ))}
                  </Bar>
                  <Bar
                    yAxisId="left"
                    dataKey="casualtiesTotal"
                    name="Military Casualties"
                    fill="#9B2C2C"
                    maxBarSize={28}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  >
                    {barData.map((entry) => (
                      <Cell
                        key={`cas-${entry.battleId}`}
                        fill={entry.battleId === selectedRecord.battleId ? '#B91C1C' : '#9B2C2C'}
                      />
                    ))}
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="casualtyRatePct"
                    name="Casualty Rate (%)"
                    stroke="#1668FF"
                    strokeWidth={2.5}
                    animationDuration={400}
                    dot={{ r: 4, fill: '#1668FF', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: '#3D6EF2', stroke: '#0B0B0B', strokeWidth: 1.5 }}
                  />
                </ComposedChart>
              ) : chartMode === 'coalition_split' ? (
                <BarChart
                  data={barData}
                  margin={{ top: 16, right: 16, left: 4, bottom: 52 }}
                  onClick={handleChartClick}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EC" vertical={false} />
                  <XAxis
                    dataKey="label"
                    angle={-32}
                    textAnchor="end"
                    interval={0}
                    height={68}
                    tick={{ fill: '#1F2430', fontSize: 11 }}
                    axisLine={{ stroke: '#0B0B0B' }}
                    tickLine={{ stroke: '#0B0B0B' }}
                  />
                  <YAxis
                    tickFormatter={(v) => formatCompactNumber(Number(v))}
                    tick={{ fill: '#3F3F3F', fontSize: 11 }}
                    axisLine={{ stroke: '#0B0B0B' }}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    content={<ArchivalBarTooltip mode={chartMode} />}
                    cursor={{ fill: 'rgba(61, 110, 242, 0.08)' }}
                  />
                  <Bar
                    dataKey="troopsSideA"
                    name="Allied / Entente Strength"
                    fill="#0B0B0B"
                    maxBarSize={18}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                  <Bar
                    dataKey="troopsSideB"
                    name="Axis / Central Strength"
                    fill="#3D6EF2"
                    maxBarSize={18}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                  <Bar
                    dataKey="casualtiesSideA"
                    name="Allied / Entente Losses"
                    fill="#9B2C2C"
                    maxBarSize={18}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                  <Bar
                    dataKey="casualtiesSideB"
                    name="Axis / Central Losses"
                    fill="#641E1E"
                    maxBarSize={18}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                </BarChart>
              ) : chartMode === 'casualty_breakdown' ? (
                <BarChart
                  data={barData}
                  margin={{ top: 16, right: 16, left: 4, bottom: 52 }}
                  onClick={handleChartClick}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EC" vertical={false} />
                  <XAxis
                    dataKey="label"
                    angle={-32}
                    textAnchor="end"
                    interval={0}
                    height={68}
                    tick={{ fill: '#1F2430', fontSize: 11 }}
                    axisLine={{ stroke: '#0B0B0B' }}
                    tickLine={{ stroke: '#0B0B0B' }}
                  />
                  <YAxis
                    tickFormatter={(v) => formatCompactNumber(Number(v))}
                    tick={{ fill: '#3F3F3F', fontSize: 11 }}
                    axisLine={{ stroke: '#0B0B0B' }}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    content={<ArchivalBarTooltip mode={chartMode} />}
                    cursor={{ fill: 'rgba(61, 110, 242, 0.08)' }}
                  />
                  <Bar
                    dataKey="militaryDead"
                    stackId="losses"
                    name="Military Dead / Missing"
                    fill="#7A1F2B"
                    maxBarSize={42}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                  <Bar
                    dataKey="militaryWoundedAndCaptured"
                    stackId="losses"
                    name="Wounded & Captured"
                    fill="#5A6170"
                    maxBarSize={42}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                  <Bar
                    dataKey="civilianDead"
                    stackId="losses"
                    name="Civilian Dead (Recorded)"
                    fill="#C26B56"
                    maxBarSize={42}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                </BarChart>
              ) : (
                <ScatterChart margin={{ top: 18, right: 24, left: 8, bottom: 28 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EC" />
                  <XAxis
                    type="number"
                    dataKey="troopsTotal"
                    name="Troops Engaged"
                    tickFormatter={(v) => formatCompactNumber(Number(v))}
                    tick={{ fill: '#3F3F3F', fontSize: 11 }}
                    axisLine={{ stroke: '#0B0B0B' }}
                    label={{
                      value: 'Total Troops Engaged',
                      position: 'insideBottom',
                      offset: -14,
                      style: { fill: '#3F3F3F', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em' },
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="casualtiesTotal"
                    name="Military Casualties"
                    tickFormatter={(v) => formatCompactNumber(Number(v))}
                    tick={{ fill: '#3F3F3F', fontSize: 11 }}
                    axisLine={{ stroke: '#0B0B0B' }}
                    width={58}
                    label={{
                      value: 'Military Casualties',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fill: '#3F3F3F', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em' },
                    }}
                  />
                  <ZAxis type="number" dataKey="bubbleSize" range={[90, 620]} name="Casualty Rate" />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3', stroke: '#3D6EF2' }}
                    content={<ArchivalScatterTooltip />}
                  />
                  <Scatter
                    name="First World War (1914–1918)"
                    data={scatterWw1}
                    fill="#0B0B0B"
                    fillOpacity={0.85}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                  <Scatter
                    name="Second World War (1939–1945)"
                    data={scatterWw2}
                    fill="#3D6EF2"
                    fillOpacity={0.85}
                    cursor="pointer"
                    onClick={handleBarSelect}
                  />
                </ScatterChart>
              )}
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      {/* Click-to-Inspect Selected Engagement Detail Strip */}
      <div className="border-t border-[#0B0B0B] bg-[#FAFBFD] p-5 sm:p-7">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.15em]">
              <span className="font-semibold text-[#3D6EF2]">
                {selectedRecord.period.toUpperCase()} · {selectedRecord.theatre}
              </span>
              <span className="text-[#888888]">/</span>
              <span className="px-1.5 py-0.5 border border-[#0B0B0B]/25 text-[#333333] bg-[#FFFFFF]">
                {CERTAINTY_LABELS[selectedRecord.certainty]}
              </span>
            </div>
            <h3 className="mt-1.5 font-journal-display text-2xl sm:text-3xl text-[#0B0B0B] leading-tight">
              {selectedRecord.title}
            </h3>
            <p className="mt-1 text-[12.5px] text-[#555555] tabular-nums">
              {selectedRecord.dateRange} · {selectedRecord.durationDays} days
            </p>
            <p className="mt-3 text-[12.5px] text-[#3F3F3F] leading-relaxed">
              {selectedRecord.methodologyNote}
            </p>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3 text-[12px] tabular-nums">
            <div className="border border-[#0B0B0B]/20 bg-[#FFFFFF] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[#555555] truncate">
                {selectedRecord.sideALabel}
              </p>
              <p className="mt-1 text-[14px] font-semibold text-[#0B0B0B]">
                {formatExactNumber(selectedRecord.troopsSideA)}
              </p>
              <p className="text-[11px] text-[#9B2C2C]">
                {formatExactNumber(selectedRecord.casualtiesSideA)} casualties
              </p>
            </div>
            <div className="border border-[#0B0B0B]/20 bg-[#FFFFFF] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[#555555] truncate">
                {selectedRecord.sideBLabel}
              </p>
              <p className="mt-1 text-[14px] font-semibold text-[#0B0B0B]">
                {formatExactNumber(selectedRecord.troopsSideB)}
              </p>
              <p className="text-[11px] text-[#9B2C2C]">
                {formatExactNumber(selectedRecord.casualtiesSideB)} casualties
              </p>
            </div>
            <div className="col-span-2 border border-[#0B0B0B]/15 bg-[#FFFFFF] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
              <span className="text-[#555555]">
                Total Engaged:{' '}
                <strong className="text-[#0B0B0B]">{formatExactNumber(getTotalTroops(selectedRecord))}</strong>
              </span>
              <span className="text-[#3D6EF2] font-semibold">
                {computeCasualtyRatePct(selectedRecord).toFixed(1)}% Attrition
              </span>
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col justify-between gap-3">
            <div className="text-[11.5px] leading-relaxed text-[#4A4A4A]">
              <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-[#0B0B0B]">
                Materiel Note
              </p>
              <p className="mt-0.5">{selectedRecord.materielHighlight}</p>
              {selectedSource && (
                <p className="mt-2 text-[10.5px] text-[#666666] italic">
                  Source: {selectedSource.title} ({selectedSource.institution})
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2 pt-1">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => onOpenBattle(selectedRecord.battleId)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[11px] uppercase tracking-[0.13em] font-medium transition-colors cursor-pointer rounded-none"
              >
                <span>Open Campaign Dossier</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {onOpenFullStats && (
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={onOpenFullStats}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] text-[11px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer rounded-none"
                >
                  <span>Full Statistical Hall</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
