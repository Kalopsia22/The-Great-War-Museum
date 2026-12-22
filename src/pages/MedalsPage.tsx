import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { MEDAL_CATALOG, type MedalDecoration } from '../data/medalsAndDecorations';
import {
  buildRibbonGradientCss,
  filterAndSortMedals,
  summarizeMedalCatalog,
  type MedalEraFilter,
  type MedalSortOption,
  type MedalTierFilter,
} from '../utils/medalCatalog';
import { useArchiveRouter } from '../context/RouterContext';
import { MedalVaultInspector } from '../components/dossier/MedalVaultInspector';

export function MedalsPage() {
  const { navigate } = useArchiveRouter();
  const [era, setEra] = useState<MedalEraFilter>('all');
  const [tier, setTier] = useState<MedalTierFilter>('all');
  const [nation, setNation] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<MedalSortOption>('precedence');
  const [selectedId, setSelectedId] = useState<string>(MEDAL_CATALOG[0]?.id ?? '');

  const nations = useMemo(
    () => ['all', ...Array.from(new Set(MEDAL_CATALOG.map((m) => m.nation)))],
    []
  );

  const summary = useMemo(() => summarizeMedalCatalog(MEDAL_CATALOG), []);

  const filtered = useMemo(
    () => filterAndSortMedals(MEDAL_CATALOG, { era, tier, nation, query, sortBy }),
    [era, tier, nation, query, sortBy]
  );

  const activeMedal: MedalDecoration | undefined =
    filtered.find((m) => m.id === selectedId) ?? filtered[0] ?? MEDAL_CATALOG[0];

  const eraTabs: Array<[MedalEraFilter, string]> = [
    ['all', 'All Eras'],
    ['ww1', '1914–1918'],
    ['ww2', '1939–1945'],
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      {/* Pure White Architectural Header */}
      <section className="border-b border-[#0B0B0B] bg-[#F7F6F2] archival-paper-grain">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold mb-4">
                Orders, Decorations &amp; Citations · {summary.decorationCount} Awards · {summary.recipientCount} Recipients
              </p>
              <h1 className="font-journal-display uppercase tracking-[-0.02em] text-5xl sm:text-6xl lg:text-[4.8rem] leading-[0.96] text-[#0B0B0B]">
                Medal Vault
              </h1>
              <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] max-w-2xl leading-relaxed">
                Verified military decorations, interactive planchet and ribbon inspection, statutory award criteria, side-by-side comparison, and documented recipient citations across {summary.nationCount} nations.
              </p>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#0B0B0B]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-1 gap-y-2 text-[13px]">
              {eraTabs.map(([id, label], idx) => (
                <span key={id} className="inline-flex items-center">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setEra(id)}
                    className={`transition-colors whitespace-nowrap cursor-pointer ${
                      era === id
                        ? 'text-[#0B0B0B] font-semibold underline underline-offset-4 decoration-[#3D6EF2]'
                        : 'text-[#666666] hover:text-[#0B0B0B]'
                    }`}
                  >
                    {label}
                  </button>
                  {idx < eraTabs.length - 1 && (
                    <span className="text-[#999999] mr-2.5" aria-hidden="true">,</span>
                  )}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filter medals by tier"
                value={tier}
                onChange={(e) => setTier(e.target.value as MedalTierFilter)}
                className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] text-[12px] px-3 py-2 focus:outline-none focus:border-[#3D6EF2]"
              >
                <option value="all">All Tiers</option>
                <option value="gallantry">Gallantry</option>
                <option value="distinguished">Distinguished</option>
                <option value="service">Service</option>
              </select>

              <select
                aria-label="Filter medals by nation"
                value={nation}
                onChange={(e) => setNation(e.target.value)}
                className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] text-[12px] px-3 py-2 focus:outline-none focus:border-[#3D6EF2]"
              >
                {nations.map((n) => (
                  <option key={n} value={n}>
                    {n === 'all' ? 'All Nations' : n}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort medals"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as MedalSortOption)}
                className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] text-[12px] px-3 py-2 focus:outline-none focus:border-[#3D6EF2]"
              >
                <option value="precedence">Sort: Precedence</option>
                <option value="founded">Sort: Founded</option>
                <option value="name">Sort: Name</option>
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#555555] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search award or recipient..."
                  className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] placeholder-[#777777] text-[12px] pl-8 pr-3.5 py-2 w-56 focus:outline-none focus:border-[#3D6EF2]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 grid lg:grid-cols-12 gap-10 items-start">
        {/* Left Directory */}
        <div className="lg:col-span-4 xl:col-span-5">
          <div className="flex items-baseline justify-between mb-4 pb-3 border-b border-[#0B0B0B]">
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
              Decorations Index
            </span>
            <span className="text-[11px] text-[#555555] tabular-nums">{filtered.length} Awards</span>
          </div>

          {filtered.length === 0 ? (
            <div className="border border-[#0B0B0B] p-8 text-center bg-[#FAF9F6] space-y-2">
              <p className="font-journal-display text-2xl text-[#0B0B0B]">No Decorations Match</p>
              <p className="text-[12.5px] text-[#555555]">Adjust the nation, era, tier, or search filter.</p>
            </div>
          ) : (
            <div className="border border-[#0B0B0B] divide-y divide-[#0B0B0B]/20">
              {filtered.map((medal) => {
                const active = activeMedal?.id === medal.id;
                return (
                  <button
                    key={medal.id}
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setSelectedId(medal.id)}
                    className={`w-full text-left p-5 rounded-none transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#FAF9F7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className={`text-[10.5px] uppercase tracking-[0.14em] font-semibold ${active ? 'text-[#8CB0FF]' : 'text-[#3D6EF2]'}`}>
                        {medal.shortCode} · {medal.tier}
                      </span>
                      <span className={`text-[11px] tabular-nums ${active ? 'text-[#FFFFFF]/75' : 'text-[#555555]'}`}>
                        Est. {medal.foundedYear}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`w-10 h-3.5 shrink-0 border ${active ? 'border-[#FFFFFF]/40' : 'border-[#0B0B0B]/30'}`}
                        style={{
                          background: buildRibbonGradientCss(medal.ribbonStripes, medal.ribbonOrientation),
                        }}
                      />
                      <h2 className={`font-journal-display text-2xl leading-tight ${active ? 'text-[#FFFFFF]' : 'text-[#0B0B0B]'}`}>
                        {medal.name}
                      </h2>
                    </div>
                    <p className={`mt-1.5 text-[11.5px] truncate ${active ? 'text-[#FFFFFF]/75' : 'text-[#555555]'}`}>
                      {medal.nation}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Interactive Medal Vault Inspector */}
        {activeMedal && (
          <div className="lg:col-span-8 xl:col-span-7 lg:sticky lg:top-20">
            <MedalVaultInspector
              medal={activeMedal}
              allMedals={MEDAL_CATALOG}
              onOpenBattle={(battleId) => navigate(`/battles/${battleId}`)}
            />
          </div>
        )}
      </section>
    </div>
  );
}
