import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CAMPAIGN_STATISTICS, GLOBAL_WAR_SUMMARIES } from '../../data/campaignStats';
import {
  computeTheatreBreakdown,
  formatCompactNumber,
  formatExactNumber,
  getTotalMilitaryCasualties,
  getTotalTroops,
} from '../../utils/campaignStatistics';

interface TheatreTooltipPayload {
  payload?: {
    theatre: string;
    totalTroops: number;
    totalCasualties: number;
    militaryDead: number;
    civilianDead: number;
    campaignCount: number;
  };
}

function TheatreTooltip({ active, payload }: { active?: boolean; payload?: TheatreTooltipPayload[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0]?.payload;
  if (!d) return null;

  return (
    <div className="bg-[#FFFFFF] border border-[#0B0B0B] p-3 shadow-lg font-journal-sans text-[11.5px] rounded-none max-w-[260px]">
      <p className="text-[10px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold pb-1.5 mb-1.5 border-b border-[#0B0B0B]/15">
        {d.theatre} · {d.campaignCount} Campaign{d.campaignCount === 1 ? '' : 's'}
      </p>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Troops Engaged</span>
          <span className="font-semibold">{formatExactNumber(d.totalTroops)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Military Casualties</span>
          <span className="font-semibold text-[#9B2C2C]">{formatExactNumber(d.totalCasualties)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Military Dead</span>
          <span className="font-semibold">{formatExactNumber(d.militaryDead)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Civilian Dead (Rec.)</span>
          <span className="font-semibold">{formatExactNumber(d.civilianDead)}</span>
        </div>
      </div>
    </div>
  );
}

interface TimelineTooltipPayload {
  payload?: {
    label: string;
    title: string;
    year: number;
    period: 'ww1' | 'ww2';
    casualties: number;
    cumulativeCasualties: number;
  };
}

function TimelineTooltip({ active, payload }: { active?: boolean; payload?: TimelineTooltipPayload[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0]?.payload;
  if (!d) return null;

  return (
    <div className="bg-[#FFFFFF] border border-[#0B0B0B] p-3 shadow-lg font-journal-sans text-[11.5px] rounded-none max-w-[260px]">
      <p className="text-[10px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
        {d.year} · {d.period.toUpperCase()}
      </p>
      <p className="font-journal-display text-base text-[#0B0B0B] mt-0.5 pb-1.5 mb-1.5 border-b border-[#0B0B0B]/15">
        {d.title}
      </p>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Campaign Losses</span>
          <span className="font-semibold text-[#9B2C2C]">{formatExactNumber(d.casualties)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#4A4A4A]">Cumulative Toll</span>
          <span className="font-semibold text-[#0B0B0B]">{formatExactNumber(d.cumulativeCasualties)}</span>
        </div>
      </div>
    </div>
  );
}

export function RechartsTheatreBreakdownPanel() {
  const theatreData = useMemo(() => computeTheatreBreakdown(CAMPAIGN_STATISTICS), []);
  const macroWarData = useMemo(
    () =>
      GLOBAL_WAR_SUMMARIES.map((w) => ({
        label: w.period === 'ww1' ? 'First World War (1914–18)' : 'Second World War (1939–45)',
        mobilized: w.totalMobilized,
        militaryDead: w.militaryDead,
        civilianDead: w.civilianDead,
        wounded: w.militaryWounded,
      })),
    []
  );

  return (
    <div className="space-y-8" data-testid="recharts-theatre-panel">
      {/* Macro Global War Comparison */}
      <section className="border border-[#0B0B0B] bg-[#FFFFFF] font-journal-sans">
        <div className="p-6 sm:p-8 border-b border-[#0B0B0B]">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
            Global Scale · 1914–1918 vs. 1939–1945
          </p>
          <h2 className="mt-1.5 font-journal-display text-3xl sm:text-4xl text-[#0B0B0B]">
            Total Mobilization &amp; Fatalities by War
          </h2>
        </div>

        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-center gap-5 pb-4 mb-2 border-b border-[#0B0B0B]/10 text-[10.5px] uppercase tracking-[0.09em] font-semibold text-[#3F3F3F]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 bg-[#0B0B0B] inline-block" aria-hidden="true" />
              Total Mobilized
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 bg-[#7A1F2B] inline-block" aria-hidden="true" />
              Military Dead
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#1D4ED8]">
              <span className="w-3 h-2.5 bg-[#3D6EF2] inline-block" aria-hidden="true" />
              Civilian Dead
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 bg-[#6E7685] inline-block" aria-hidden="true" />
              Military Wounded
            </span>
          </div>

          <div className="w-full h-[300px] sm:h-[340px] min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={macroWarData} margin={{ top: 14, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EC" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#1F2430', fontSize: 12 }}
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
                  formatter={(value) => formatExactNumber(Number(value))}
                  contentStyle={{
                    borderRadius: 0,
                    border: '1px solid #0B0B0B',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="mobilized" name="Total Mobilized" fill="#0B0B0B" maxBarSize={56} animationDuration={400} />
                <Bar dataKey="militaryDead" name="Military Dead" fill="#7A1F2B" maxBarSize={56} animationDuration={400} />
                <Bar dataKey="civilianDead" name="Civilian Dead" fill="#3D6EF2" maxBarSize={56} animationDuration={400} />
                <Bar dataKey="wounded" name="Military Wounded" fill="#6E7685" maxBarSize={56} animationDuration={400} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Horizontal Theatre Breakdown */}
      <section className="border border-[#0B0B0B] bg-[#FFFFFF] font-journal-sans">
        <div className="p-6 sm:p-8 border-b border-[#0B0B0B]">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
            Geographic Distribution · {theatreData.length} Operational Theatres
          </p>
          <h2 className="mt-1.5 font-journal-display text-3xl sm:text-4xl text-[#0B0B0B]">
            Cumulative Engagement &amp; Losses by Theatre
          </h2>
        </div>

        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-center gap-5 pb-4 mb-2 border-b border-[#0B0B0B]/10 text-[10.5px] uppercase tracking-[0.09em] font-semibold text-[#3F3F3F]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 bg-[#0B0B0B] inline-block" aria-hidden="true" />
              Troops Engaged
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 bg-[#9B2C2C] inline-block" aria-hidden="true" />
              Military Casualties
            </span>
          </div>

          <div className="w-full h-[360px] sm:h-[400px] min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={theatreData}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 10, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EC" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                  tick={{ fill: '#3F3F3F', fontSize: 11 }}
                  axisLine={{ stroke: '#0B0B0B' }}
                />
                <YAxis
                  type="category"
                  dataKey="theatre"
                  tick={{ fill: '#1F2430', fontSize: 11 }}
                  axisLine={{ stroke: '#0B0B0B' }}
                  tickLine={false}
                  width={132}
                />
                <Tooltip content={<TheatreTooltip />} cursor={{ fill: 'rgba(61, 110, 242, 0.08)' }} />
                <Bar dataKey="totalTroops" name="Troops Engaged" fill="#0B0B0B" maxBarSize={18} animationDuration={400} />
                <Bar dataKey="totalCasualties" name="Military Casualties" fill="#9B2C2C" maxBarSize={18} animationDuration={400} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}

export function RechartsChronologicalTollPanel({
  onOpenBattle,
}: {
  onOpenBattle: (battleId: string) => void;
}) {
  const timelineData = useMemo(() => {
    const ordered = [...CAMPAIGN_STATISTICS].sort((a, b) =>
      a.startYear !== b.startYear ? a.startYear - b.startYear : b.durationDays - a.durationDays
    );
    let running = 0;
    return ordered.map((c) => {
      const cas = getTotalMilitaryCasualties(c);
      running += cas;
      return {
        battleId: c.battleId,
        label: `${c.startYear} ${c.shortLabel}`,
        title: c.title,
        year: c.startYear,
        period: c.period,
        troops: getTotalTroops(c),
        casualties: cas,
        cumulativeCasualties: running,
      };
    });
  }, []);

  return (
    <section
      data-testid="recharts-timeline-panel"
      className="border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans"
    >
      <div className="p-6 sm:p-8 border-b border-[#0B0B0B]">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
          Chronological Progression · 1914–1945
        </p>
        <h2 className="mt-1.5 font-journal-display text-3xl sm:text-4xl text-[#0B0B0B]">
          Cumulative Military Casualties Across Both World Wars
        </h2>
        <p className="mt-2 text-[13.5px] text-[#3F3F3F] max-w-2xl leading-relaxed">
          Traces the compounding human cost across the archive’s 17 major documented engagements ordered chronologically from Tannenberg (1914) to the Ardennes (1944–45).
        </p>
      </div>

      <div className="p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-center gap-5 pb-4 mb-2 border-b border-[#0B0B0B]/10 text-[10.5px] uppercase tracking-[0.09em] font-semibold text-[#3F3F3F]">
          <span className="inline-flex items-center gap-1.5 text-[#1D4ED8]">
            <span className="w-4 h-0.5 bg-[#1668FF] inline-block" aria-hidden="true" />
            Cumulative Losses
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2.5 bg-[#9B2C2C] inline-block" aria-hidden="true" />
            Individual Campaign Losses
          </span>
        </div>

        <div className="w-full h-[360px] sm:h-[420px] min-w-0 overflow-hidden">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={timelineData}
              margin={{ top: 14, right: 18, left: 4, bottom: 64 }}
              onClick={(state) => {
                const idx = typeof state?.activeTooltipIndex === 'number' ? state.activeTooltipIndex : -1;
                if (idx >= 0 && idx < timelineData.length) {
                  onOpenBattle(timelineData[idx].battleId);
                }
              }}
            >
              <defs>
                <linearGradient id="cumulativeCobaltFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3D6EF2" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#3D6EF2" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EC" vertical={false} />
              <XAxis
                dataKey="label"
                angle={-38}
                textAnchor="end"
                interval={0}
                height={78}
                tick={{ fill: '#1F2430', fontSize: 10 }}
                axisLine={{ stroke: '#0B0B0B' }}
              />
              <YAxis
                tickFormatter={(v) => formatCompactNumber(Number(v))}
                tick={{ fill: '#3F3F3F', fontSize: 11 }}
                axisLine={{ stroke: '#0B0B0B' }}
                tickLine={false}
                width={56}
              />
              <Tooltip content={<TimelineTooltip />} />
              <Area
                type="monotone"
                dataKey="cumulativeCasualties"
                name="Cumulative Losses"
                stroke="#1668FF"
                strokeWidth={2.5}
                fill="url(#cumulativeCobaltFill)"
                animationDuration={400}
              />
              <Area
                type="monotone"
                dataKey="casualties"
                name="Campaign Losses"
                stroke="#9B2C2C"
                strokeWidth={1.75}
                fill="#9B2C2C"
                fillOpacity={0.14}
                animationDuration={400}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
