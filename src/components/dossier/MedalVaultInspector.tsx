import { useMemo, useState } from 'react';
import { ArrowRight, Award, Columns2, Layers, Scale, ShieldCheck, ZoomIn, ZoomOut } from 'lucide-react';
import type { MedalDecoration } from '../../data/medalsAndDecorations';
import { buildRibbonGradientCss } from '../../utils/medalCatalog';

type VaultTab = 'specimen' | 'recipients' | 'compare';
type LightingMode = 'studio' | 'raking' | 'monochrome';

interface MedalVaultInspectorProps {
  medal: MedalDecoration;
  allMedals: readonly MedalDecoration[];
  onOpenBattle: (battleId: string) => void;
}

function MedalSpecimenSvg({
  medal,
  lighting = 'studio',
  size = 180,
}: {
  medal: MedalDecoration;
  lighting?: LightingMode;
  size?: number;
}) {
  const gradId = `medal-grad-${medal.id}-${lighting}`;
  const isMono = lighting === 'monochrome';
  const primary = isMono ? '#6F6F6F' : medal.metalPrimary;
  const secondary = isMono ? '#2B2B2B' : medal.metalSecondary;
  const enamel = isMono ? '#3B3B3B' : medal.enamelColor;
  const ribbonBg = buildRibbonGradientCss(medal.ribbonStripes, medal.ribbonOrientation);

  return (
    <div className="flex flex-col items-center select-none">
      {/* Ribbon Suspension */}
      <div
        aria-hidden="true"
        className={`relative border border-[#0B0B0B] transition-all duration-200 ${
          isMono ? 'grayscale contrast-125' : ''
        }`}
        style={{
          width: Math.round(size * 0.42),
          height: Math.round(size * 0.3),
          background: ribbonBg,
        }}
      >
        {/* Subtle silk weave lines */}
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 3px)',
          }}
        />
        {medal.ribbonDevice !== 'none' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="px-1 py-0.5 text-[7px] font-semibold tracking-wider bg-[#0B0B0B]/70 text-[#FFFFFF] uppercase">
              {medal.ribbonDevice === 'vc_mini'
                ? 'BAR'
                : medal.ribbonDevice === 'stars_5'
                ? '★'
                : medal.ribbonDevice === 'bronze_palm'
                ? 'PALM'
                : medal.ribbonDevice === 'silver_rosette'
                ? 'ROS'
                : 'CRN'}
            </span>
          </div>
        )}
      </div>

      {/* Suspension Bar & Ring */}
      <div
        aria-hidden="true"
        className="h-2.5 border-x border-b border-[#0B0B0B]"
        style={{
          width: Math.round(size * 0.44),
          background: `linear-gradient(90deg, ${secondary}, ${primary}, ${secondary})`,
        }}
      />
      <div
        aria-hidden="true"
        className="w-3.5 h-3.5 rounded-full border-2 -mt-0.5 -mb-1 relative z-10"
        style={{ borderColor: secondary, backgroundColor: 'transparent' }}
      />

      {/* Planchet Geometry */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        role="img"
        aria-label={`${medal.name} planchet illustration`}
        className="transition-all duration-200"
        style={{
          filter:
            lighting === 'raking'
              ? 'contrast(1.18) brightness(0.96)'
              : lighting === 'monochrome'
              ? 'grayscale(1) contrast(1.12)'
              : undefined,
        }}
      >
        <defs>
          <linearGradient
            id={gradId}
            x1={lighting === 'raking' ? '0%' : '15%'}
            y1="0%"
            x2={lighting === 'raking' ? '100%' : '85%'}
            y2="100%"
          >
            <stop offset="0%" stopColor={primary} />
            <stop offset="52%" stopColor={enamel ?? primary} stopOpacity={enamel ? 0.92 : 1} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
        </defs>

        {medal.shape === 'cross_pattee' && (
          <path
            d="M44 12 H76 L70 46 L108 44 V76 L70 70 L76 108 H44 L50 70 L12 76 V44 L50 46 Z"
            fill={`url(#${gradId})`}
            stroke="#0B0B0B"
            strokeWidth="2.2"
          />
        )}

        {medal.shape === 'maltese' && (
          <path
            d="M36 10 L60 28 L84 10 L74 44 L110 36 L92 60 L110 84 L74 76 L84 110 L60 92 L36 110 L46 76 L10 84 L28 60 L10 36 L46 44 Z"
            fill={`url(#${gradId})`}
            stroke="#0B0B0B"
            strokeWidth="2.2"
          />
        )}

        {medal.shape === 'cross_fleury' && (
          <g>
            <path
              d="M46 14 H74 V46 H106 V74 H74 V106 H46 V74 H14 V46 H46 Z"
              fill={`url(#${gradId})`}
              stroke="#0B0B0B"
              strokeWidth="2.2"
            />
            <path
              d="M44 108 L108 44"
              stroke={secondary}
              strokeWidth="4"
              opacity="0.35"
            />
            <path
              d="M12 44 L76 108"
              stroke={secondary}
              strokeWidth="4"
              opacity="0.35"
            />
          </g>
        )}

        {medal.shape === 'star' && (
          <polygon
            points="60,8 73,41 109,43 81,66 90,101 60,81 30,101 39,66 11,43 47,41"
            fill={`url(#${gradId})`}
            stroke="#0B0B0B"
            strokeWidth="2.2"
          />
        )}

        {medal.shape === 'disk' && (
          <g>
            <circle cx="60" cy="60" r="48" fill={`url(#${gradId})`} stroke="#0B0B0B" strokeWidth="2.2" />
            <circle cx="60" cy="60" r="41" fill="none" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
          </g>
        )}

        {/* Central Medallion */}
        <circle
          cx="60"
          cy="60"
          r="21"
          fill={secondary}
          stroke="#FFFFFF"
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />
        <text
          x="60"
          y="63"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="7.2"
          fontWeight="600"
          letterSpacing="0.8"
          className="font-journal-sans"
        >
          {medal.shortCode}
        </text>
      </svg>
    </div>
  );
}

export function MedalVaultInspector({
  medal,
  allMedals,
  onOpenBattle,
}: MedalVaultInspectorProps) {
  const [activeTab, setActiveTab] = useState<VaultTab>('specimen');
  const [zoom, setZoom] = useState<number>(1);
  const [lighting, setLighting] = useState<LightingMode>('studio');
  const [compareId, setCompareId] = useState<string>(() => {
    const fallback = allMedals.find((m) => m.id !== medal.id);
    return fallback?.id ?? medal.id;
  });

  const compareMedal = useMemo(() => {
    const found = allMedals.find((m) => m.id === compareId && m.id !== medal.id);
    return found ?? allMedals.find((m) => m.id !== medal.id) ?? medal;
  }, [allMedals, compareId, medal]);

  const tabOptions: Array<{ id: VaultTab; label: string; icon: typeof ShieldCheck }> = [
    { id: 'specimen', label: 'Specimen & Criteria', icon: ShieldCheck },
    { id: 'recipients', label: `Ribbon & Recipients (${medal.recipients.length})`, icon: Award },
    { id: 'compare', label: 'Compare Awards', icon: Columns2 },
  ];

  const lightingOptions: Array<{ id: LightingMode; label: string }> = [
    { id: 'studio', label: 'Studio' },
    { id: 'raking', label: 'Raking' },
    { id: 'monochrome', label: 'Plate B&W' },
  ];

  return (
    <article
      data-testid="medal-vault-inspector"
      className="folio-surface border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B]"
    >
      {/* Top Specimen Header */}
      <div className="p-6 sm:p-8 border-b border-[#0B0B0B] flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <span className="text-[#3D6EF2] font-semibold uppercase tracking-[0.16em]">
          {medal.nation} · {medal.tier} · Rank #{medal.precedenceRank}
        </span>
        <span className="archival-rubber-stamp text-[9px] tabular-nums">
          {medal.shortCode} · EST. {medal.foundedYear}
        </span>
      </div>

      {/* Vault Interactive Display Stage */}
      <div className="grid sm:grid-cols-12 border-b border-[#0B0B0B]">
        <div className="sm:col-span-5 bg-[#F7F6F2] archival-paper-grain border-b sm:border-b-0 sm:border-r border-[#0B0B0B] p-6 flex flex-col items-center justify-between gap-5 min-h-[270px]">
          <div className="w-full flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#555555]">
            <span>Conservation Plate</span>
            <span className="tabular-nums">{Math.round(zoom * 100)}%</span>
          </div>

          <div
            className="flex items-center justify-center py-2 transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
          >
            <MedalSpecimenSvg medal={medal} lighting={lighting} size={136} />
          </div>

          <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#0B0B0B]/15">
            <div className="inline-flex items-center gap-1" role="group" aria-label="Lighting mode">
              {lightingOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setLighting(opt.id)}
                  aria-pressed={lighting === opt.id}
                  className={`px-2 py-1 text-[10px] uppercase tracking-[0.08em] border rounded-none cursor-pointer transition-colors ${
                    lighting === opt.id
                      ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border-[#0B0B0B]/25 text-[#3F3F3F] hover:border-[#3D6EF2]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out medal specimen"
                className="w-7 h-7 border border-[#0B0B0B]/35 bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] flex items-center justify-center rounded-none cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in medal specimen"
                className="w-7 h-7 border border-[#0B0B0B]/35 bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] flex items-center justify-center rounded-none cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="sm:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-journal-display text-4xl sm:text-5xl text-[#000000] leading-[1.02]">
              {medal.name}
            </h2>
            <p className="mt-2 font-archival-serif italic text-xl text-[#333333]">
              &ldquo;{medal.citation.motto}&rdquo;
            </p>
            <p className="mt-4 font-archival-serif text-[17.5px] text-[#1A1A1A] leading-[1.72]">
              {medal.summary}
            </p>
          </div>

          <div className="pt-4 border-t border-[#0B0B0B]/15 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#555555]">
                Official Ribbon Bar ({medal.ribbonOrientation})
              </div>
              <div
                aria-label={`${medal.name} ribbon bar`}
                className="w-40 h-7 border border-[#0B0B0B]"
                style={{
                  background: buildRibbonGradientCss(medal.ribbonStripes, medal.ribbonOrientation),
                }}
              />
            </div>
            <div className="text-left sm:text-right text-[11px] text-[#555555] tabular-nums">
              <div className="font-semibold text-[#0B0B0B]">{medal.dimensions}</div>
              <div>{medal.shape.replace('_', ' ')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Vault Inspector Tabs */}
      <div
        role="tablist"
        aria-label="Medal vault inspector sections"
        className="flex flex-wrap border-b border-[#0B0B0B] bg-[#FAF9F6]"
      >
        {tabOptions.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-uiverse-raw="true"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-5 py-3.5 text-[11px] uppercase tracking-[0.14em] border-r border-[#0B0B0B]/20 transition-colors whitespace-nowrap rounded-none cursor-pointer ${
                active
                  ? 'bg-[#FFFFFF] text-[#3D6EF2] font-semibold border-b-2 border-b-[#3D6EF2] -mb-[1px]'
                  : 'text-[#555555] hover:text-[#0B0B0B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="p-6 sm:p-8">
        {activeTab === 'specimen' && (
          <div className="space-y-6">
            <dl className="grid sm:grid-cols-2 border-t border-l border-[#0B0B0B] text-[13.5px]">
              <div className="p-4 border-r border-b border-[#0B0B0B] bg-[#FFFFFF]">
                <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Alloy &amp; Fabrication
                </dt>
                <dd className="mt-1 text-[#000000] leading-snug">{medal.alloy}</dd>
              </div>
              <div className="p-4 border-r border-b border-[#0B0B0B] bg-[#FAF9F6]">
                <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Dimensions &amp; Mass
                </dt>
                <dd className="mt-1 text-[#000000] tabular-nums">{medal.dimensions}</dd>
              </div>
              <div className="p-4 border-r border-b border-[#0B0B0B] bg-[#FAF9F6]">
                <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Awarding Authority
                </dt>
                <dd className="mt-1 text-[#000000] leading-snug">{medal.citation.authority}</dd>
              </div>
              <div className="p-4 border-r border-b border-[#0B0B0B] bg-[#FFFFFF]">
                <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Posthumous Policy
                </dt>
                <dd className="mt-1 text-[#000000] leading-snug">{medal.citation.posthumousRule}</dd>
              </div>
            </dl>

            <div className="border border-[#0B0B0B] p-5 bg-[#FAF9F6] space-y-2">
              <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Statutory Standard &amp; Criteria</span>
              </div>
              <p className="font-archival-serif text-[18px] text-[#0B0B0B] leading-relaxed">
                {medal.citation.standard}
              </p>
              <p className="text-[12px] text-[#555555] pt-2 border-t border-[#0B0B0B]/15">
                <strong className="text-[#0B0B0B]">Gazette Publication:</strong> {medal.citation.gazetteNote}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'recipients' && (
          <div className="space-y-8">
            {/* Ribbon Stripe Breakdown */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ribbon Stripe Geometry ({medal.ribbonStripes.length} bands)</span>
              </div>
              <div className="flex h-10 w-full border border-[#0B0B0B] overflow-hidden">
                {medal.ribbonStripes.map((s, idx) => (
                  <div
                    key={`${s.color}-${idx}`}
                    title={`${s.color} (${s.widthPct}%)`}
                    className="h-full border-r border-[#0B0B0B]/20 last:border-r-0"
                    style={{ width: `${s.widthPct}%`, backgroundColor: s.color }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[#555555] tabular-nums">
                {medal.ribbonStripes.map((s, idx) => (
                  <span key={`${s.color}-legend-${idx}`} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 border border-[#0B0B0B]/40 inline-block"
                      style={{ backgroundColor: s.color }}
                      aria-hidden="true"
                    />
                    <span className="font-mono">{s.color.toUpperCase()}</span>
                    <span>· {s.widthPct}%</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Recipients Citations */}
            <div className="space-y-3">
              <div className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                Documented Recipients ({medal.recipients.length})
              </div>
              <div className="divide-y divide-[#D4D4D4] border-t border-b border-[#0B0B0B]">
                {medal.recipients.map((rec) => (
                  <div key={rec.id} className="py-4 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-journal-display text-2xl text-[#000000]">{rec.name}</p>
                      <span className="text-[11px] text-[#3D6EF2] font-semibold tabular-nums">
                        {rec.actionDate}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#555555]">
                      <strong className="text-[#000000]">{rec.rank}</strong> — {rec.unit} · {rec.theater}
                    </p>
                    <p className="font-archival-serif text-[17.5px] text-[#222222] leading-relaxed">
                      {rec.citationExcerpt}
                    </p>
                    {rec.battleId && (
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => onOpenBattle(rec.battleId!)}
                        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] font-semibold text-[#3D6EF2] hover:text-[#000000] pt-1 cursor-pointer transition-colors"
                      >
                        <span>Open Linked Campaign Dossier</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'compare' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[12px] text-[#555555]">
                Select a second decoration to compare planchet geometry, ribbon, founding year, and criteria side by side.
              </p>
              <select
                aria-label="Select medal to compare against"
                value={compareMedal.id}
                onChange={(e) => setCompareId(e.target.value)}
                className="bg-[#FFFFFF] border border-[#0B0B0B] rounded-none text-[#0B0B0B] text-[12px] px-3 py-2 focus:outline-none focus:border-[#3D6EF2]"
              >
                {allMedals
                  .filter((m) => m.id !== medal.id)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.shortCode})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[#0B0B0B]">
              {[medal, compareMedal].map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="p-5 border-r border-b border-[#0B0B0B] flex flex-col items-center text-center space-y-4 bg-[#FFFFFF]"
                >
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    {idx === 0 ? 'Active Specimen' : 'Comparison Specimen'}
                  </div>
                  <div className="bg-[#F7F6F2] archival-paper-grain border border-[#0B0B0B]/20 w-full py-5 flex items-center justify-center">
                    <MedalSpecimenSvg medal={item} lighting="studio" size={112} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-journal-display text-2xl text-[#0B0B0B]">{item.name}</h3>
                    <p className="text-[11px] text-[#666666]">{item.nation}</p>
                  </div>
                  <dl className="w-full text-left divide-y divide-[#0B0B0B]/15 border-t border-[#0B0B0B]/20 text-[12px]">
                    <div className="py-2 flex justify-between gap-2">
                      <dt className="text-[#666666]">Founded</dt>
                      <dd className="font-medium text-[#0B0B0B] tabular-nums">{item.foundedYear}</dd>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <dt className="text-[#666666]">Tier</dt>
                      <dd className="font-medium text-[#0B0B0B] capitalize">{item.tier}</dd>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <dt className="text-[#666666]">Dimensions</dt>
                      <dd className="font-medium text-[#0B0B0B] tabular-nums text-right">{item.dimensions}</dd>
                    </div>
                    <div className="py-2 space-y-1">
                      <dt className="text-[#666666]">Alloy</dt>
                      <dd className="text-[#0B0B0B] leading-snug">{item.alloy}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
