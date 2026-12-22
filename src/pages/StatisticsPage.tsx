import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarRange,
  Download,
  Globe2,
  Scale,
  Table2,
} from 'lucide-react';
import { CAMPAIGN_STATISTICS, GLOBAL_WAR_SUMMARIES } from '../data/campaignStats';
import { SOURCE_MAP } from '../data/sources';
import { useArchiveRouter } from '../context/RouterContext';
import { RechartsCasualtyComparisonChart } from '../components/statistics/RechartsCasualtyComparisonChart';
import { RechartsHeadToHeadComparator } from '../components/statistics/RechartsHeadToHeadComparator';
import {
  RechartsChronologicalTollPanel,
  RechartsTheatreBreakdownPanel,
} from '../components/statistics/RechartsTheatreAndTimelineSuite';
import {
  buildCampaignStatsCsv,
  computeCasualtyRatePct,
  formatCompactNumber,
  formatExactNumber,
  getTotalMilitaryCasualties,
  getTotalTroops,
  sortCampaignStats,
  type CampaignSortKey,
} from '../utils/campaignStatistics';

type StatsHallTab = 'strength' | 'comparator' | 'theatres' | 'timeline' | 'ledger';

const STATS_TABS: { id: StatsHallTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'strength', label: 'Strength vs. Casualties', icon: BarChart3 },
  { id: 'comparator', label: 'Head-to-Head', icon: ArrowLeftRight },
  { id: 'theatres', label: 'Wars & Theatres', icon: Globe2 },
  { id: 'timeline', label: '1914–1945 Toll', icon: CalendarRange },
  { id: 'ledger', label: 'Data Ledger', icon: Table2 },
];

export function StatisticsPage() {
  const { navigate } = useArchiveRouter();
  const [activeTab, setActiveTab] = useState<StatsHallTab>('strength');
  const [ledgerSort, setLedgerSort] = useState<CampaignSortKey>('casualties');

  const sortedLedger = useMemo(
    () => sortCampaignStats(CAMPAIGN_STATISTICS, ledgerSort),
    [ledgerSort]
  );

  const handleDownloadCsv = () => {
    const csv = buildCampaignStatsCsv(sortedLedger);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'great-war-museum-campaign-statistics.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      {/* Architectural Editorial Header */}
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-12 lg:py-16">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => navigate('/museum')}
              className="inline-flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-[0.16em] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors rounded-none cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Return to 3D Museum</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-[0.14em] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#1D4ED8] transition-colors rounded-none cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => navigate('/battles')}
                className="inline-flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-[0.16em] border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] transition-colors rounded-none cursor-pointer"
              >
                <span>Browse Battle Dossiers</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-semibold">
            Statistical &amp; Demographic Hall &nbsp;·&nbsp; 1914–1945 &nbsp;·&nbsp; Recharts Archive
          </p>
          <h1 className="mt-3 font-journal-display text-5xl sm:text-6xl lg:text-[4.25rem] font-normal leading-[1.02] text-[#0B0B0B] max-w-4xl">
            Campaign Casualties &amp; Force Comparison
          </h1>
          <p className="mt-4 font-archival-serif text-xl text-[#3F3F3F] max-w-3xl leading-relaxed">
            An interactive Recharts companion to the museum’s seventeen battle dossiers—measuring mobilized armies, naval fleets, aircrews, military casualties, captured personnel, and documented civilian losses across both World Wars.
          </p>

          {/* Macro War Comparison Cards */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 border-t border-l border-[#0B0B0B] items-stretch">
            {GLOBAL_WAR_SUMMARIES.map((war) => {
              const source = SOURCE_MAP[war.sourceId];
              const isWwi = war.period === 'ww1';
              return (
                <article
                  key={war.period}
                  className={`border-r border-b border-[#0B0B0B] p-6 sm:p-8 flex flex-col justify-between gap-6 ${
                    isWwi ? 'bg-[#FFFFFF]' : 'bg-[#F6F8FC]'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#0B0B0B]/15">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                          {war.dateSpan} &nbsp;·&nbsp; {war.peakNationsInvolved} Nations &amp; Territories
                        </p>
                        <h2 className="mt-1 font-journal-display text-3xl font-normal text-[#0B0B0B]">
                          {war.label}
                        </h2>
                      </div>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(isWwi ? '/ww1' : '/ww2')}
                        className="px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] transition-colors rounded-none cursor-pointer whitespace-nowrap"
                      >
                        {isWwi ? 'WWI Collection' : 'WWII Collection'}
                      </button>
                    </div>

                    <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
                          Mobilized
                        </dt>
                        <dd className="mt-1 text-2xl font-journal-display text-[#0B0B0B] tabular-nums">
                          {formatCompactNumber(war.totalMobilized)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
                          Military Dead
                        </dt>
                        <dd className="mt-1 text-2xl font-journal-display text-[#9B2C2C] tabular-nums">
                          {formatCompactNumber(war.militaryDead)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
                          Civilian Dead
                        </dt>
                        <dd className="mt-1 text-2xl font-journal-display text-[#3D6EF2] tabular-nums">
                          {formatCompactNumber(war.civilianDead)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
                          Wounded
                        </dt>
                        <dd className="mt-1 text-2xl font-journal-display text-[#0B0B0B] tabular-nums">
                          {formatCompactNumber(war.militaryWounded)}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-6 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[#3F3F3F] tabular-nums">
                        <span>Allies: {formatExactNumber(war.alliedMobilized)}</span>
                        <span>
                          {war.opposingLabel}: {formatExactNumber(war.opposingMobilized)}
                        </span>
                      </div>
                      <div className="h-2 bg-[#E5E7EB] overflow-hidden flex">
                        <div
                          className="h-full bg-[#0B0B0B]"
                          style={{
                            width: `${(war.alliedMobilized / (war.alliedMobilized + war.opposingMobilized)) * 100}%`,
                          }}
                        />
                        <div
                          className="h-full bg-[#3D6EF2]"
                          style={{
                            width: `${(war.opposingMobilized / (war.alliedMobilized + war.opposingMobilized)) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#0B0B0B]/15 space-y-1">
                    <p className="font-archival-serif text-[16px] text-[#3F3F3F] leading-relaxed">{war.note}</p>
                    {source && (
                      <p className="text-[11px] text-[#666666]">
                        Cited reference: {source.institution}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Primary Interactive Recharts Navigation Bar */}
      <div className="sticky top-16 z-30 border-b border-[#0B0B0B] bg-[#FFFFFF]/96 backdrop-blur-md">
        <div
          role="tablist"
          aria-label="Statistical Hall sections"
          className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex overflow-x-auto"
        >
          {STATS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-uiverse-raw="true"
                data-testid={`stats-hall-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 sm:px-5 py-4 text-[11px] uppercase tracking-[0.13em] font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#3D6EF2] text-[#0B0B0B] bg-[#F7F9FC]'
                    : 'border-transparent text-[#555555] hover:text-[#0B0B0B]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#3D6EF2]' : ''}`} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Recharts Content */}
      <main className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-10">
        {activeTab === 'strength' && (
          <RechartsCasualtyComparisonChart onOpenBattle={(id) => navigate(`/battles/${id}`)} />
        )}

        {activeTab === 'comparator' && (
          <RechartsHeadToHeadComparator onOpenBattle={(id) => navigate(`/battles/${id}`)} />
        )}

        {activeTab === 'theatres' && <RechartsTheatreBreakdownPanel />}

        {activeTab === 'timeline' && (
          <RechartsChronologicalTollPanel onOpenBattle={(id) => navigate(`/battles/${id}`)} />
        )}

        {activeTab === 'ledger' && (
          <section
            data-testid="stats-hall-ledger"
            className="border border-[#0B0B0B] bg-[#FFFFFF]"
          >
            <div className="p-6 sm:p-8 border-b border-[#0B0B0B] flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                  Complete Archival Dataset · 17 Campaigns
                </p>
                <h2 className="mt-1 font-journal-display text-3xl text-[#0B0B0B]">
                  Campaign Force &amp; Casualty Ledger
                </h2>
              </div>
              <select
                aria-label="Sort statistical ledger"
                value={ledgerSort}
                onChange={(e) => setLedgerSort(e.target.value as CampaignSortKey)}
                className="border border-[#0B0B0B] bg-[#FFFFFF] px-3 py-2 text-[12px] rounded-none"
              >
                <option value="casualties">Sort: Military Casualties</option>
                <option value="troops">Sort: Troops Engaged</option>
                <option value="dead">Sort: Fatalities</option>
                <option value="rate">Sort: Casualty Rate %</option>
                <option value="chronological">Sort: Chronological</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px] tabular-nums">
                <thead>
                  <tr className="border-b border-[#0B0B0B] bg-[#FAFBFD] text-[10px] uppercase tracking-[0.13em] text-[#555555]">
                    <th className="py-3.5 px-5 font-semibold">Campaign</th>
                    <th className="py-3.5 px-3 font-semibold">War</th>
                    <th className="py-3.5 px-3 font-semibold">Theatre</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Troops</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Casualties</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Mil. Dead</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Civ. Dead</th>
                    <th className="py-3.5 px-5 font-semibold text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0B0B0B]/12">
                  {sortedLedger.map((c) => (
                    <tr
                      key={c.battleId}
                      onClick={() => navigate(`/battles/${c.battleId}`)}
                      className="hover:bg-[#F7F9FC] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#0B0B0B]">{c.title}</div>
                        <div className="text-[10.5px] text-[#666666]">{c.dateRange}</div>
                      </td>
                      <td className="py-3.5 px-3 uppercase text-[10.5px] font-semibold text-[#1D4ED8]">
                        {c.period}
                      </td>
                      <td className="py-3.5 px-3 text-[#4A4A4A]">{c.theatre}</td>
                      <td className="py-3.5 px-3 text-right font-medium text-[#0B0B0B]">
                        {formatExactNumber(getTotalTroops(c))}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold text-[#9B2C2C]">
                        {formatExactNumber(getTotalMilitaryCasualties(c))}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[#4A4A4A]">
                        {formatExactNumber(c.militaryDead)}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[#4A4A4A]">
                        {c.civilianDead > 0 ? formatExactNumber(c.civilianDead) : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right font-semibold text-[#1D4ED8]">
                        {computeCasualtyRatePct(c).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Methodology & Historiographical Integrity Note */}
        <section
          aria-label="Statistical methodology and archival caveats"
          className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#0B0B0B]"
        >
          <article className="bg-[#FFFFFF] border-r border-b border-[#0B0B0B] p-6 sm:p-8 space-y-3">
            <div className="flex items-center gap-2 text-[#3D6EF2]">
              <Scale className="w-4 h-4" aria-hidden="true" />
              <h2 className="font-journal-display text-2xl font-normal text-[#0B0B0B]">
                Why Historical Casualty Counts Differ
              </h2>
            </div>
            <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
              National war ministries used different reporting thresholds. German ten-day lists on the Western Front frequently omitted lightly wounded soldiers treated at regimental aid posts, whereas British and Commonwealth rolls recorded virtually every evacuation from the line. Figures shown here use widely cited archival midpoints and flag contested ranges explicitly.
            </p>
          </article>

          <article className="bg-[#F7F7F5] border-r border-b border-[#0B0B0B] p-6 sm:p-8 space-y-3">
            <div className="flex items-center gap-2 text-[#3D6EF2]">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <h2 className="font-journal-display text-2xl font-normal text-[#0B0B0B]">
                Interpreting Personnel &amp; Civilian Totals
              </h2>
            </div>
            <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
              In prolonged multi-month campaigns (Verdun, the Somme, Stalingrad, Atlantic), troops rotated in and out continuously—meaning combined engaged totals reflect cumulative rotations rather than a single day’s front-line strength. Civilian fatalities are recorded only where directly documented within a campaign’s operational footprint; unrecorded entries indicate missing archive parity, not zero civilian harm.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
