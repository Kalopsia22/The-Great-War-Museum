import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  GitBranch,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ORDER_OF_BATTLE_DATASETS,
  findOobDatasetByBattleId,
  type OobEchelon,
  type OobNode,
  type OobSide,
} from '../../data/orderOfBattle';
import { TECHNOLOGIES } from '../../data/museumAndArchive';
import {
  computeOobTreeLayout,
  countOobByEchelon,
  findOobNodeById,
  findOobPathToNode,
  getCollapsedIdsForDepth,
  getFilteredOobIds,
} from '../../utils/orderOfBattle';

interface OrderOfBattleTreeProps {
  initialBattleOrOobId?: string | null;
  onOpenTechnology: (techId: string) => void;
  onOpenBattle: (battleId: string) => void;
}

const ECHELON_LABEL: Record<OobEchelon, string> = {
  theatre: 'Theatre HQ',
  army_group: 'Army Group',
  army: 'Field Army',
  corps: 'Corps',
  division: 'Division',
};

const SIDE_COLORS: Record<
  OobSide,
  { accent: string; softBg: string; label: string }
> = {
  allied: { accent: '#3D6EF2', softBg: '#F4F7FE', label: 'Allied / Entente' },
  central: { accent: '#7A1F2B', softBg: '#FCF5F6', label: 'Central Powers' },
  axis: { accent: '#7A1F2B', softBg: '#FCF5F6', label: 'Axis Forces' },
};

const ZOOM_MIN = 0.65;
const ZOOM_MAX = 1.35;
const ZOOM_STEP = 0.15;

export function OrderOfBattleTree({
  initialBattleOrOobId,
  onOpenTechnology,
  onOpenBattle,
}: OrderOfBattleTreeProps) {
  const initialDataset = useMemo(
    () => findOobDatasetByBattleId(initialBattleOrOobId),
    [initialBattleOrOobId]
  );

  const [datasetId, setDatasetId] = useState<string>(initialDataset.id);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(initialDataset.root.id);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [sideFilter, setSideFilter] = useState<'all' | 'allied' | 'opposing'>('all');
  const [echelonFilter, setEchelonFilter] = useState<'all' | 'army' | 'corps' | 'division'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [zoom, setZoom] = useState<number>(1);

  const dataset = useMemo(
    () =>
      ORDER_OF_BATTLE_DATASETS.find((d) => d.id === datasetId) ?? ORDER_OF_BATTLE_DATASETS[0],
    [datasetId]
  );

  // Sync deep-link param changes (e.g., arriving from a Battle Dossier)
  useEffect(() => {
    if (!initialBattleOrOobId) return;
    const target = findOobDatasetByBattleId(initialBattleOrOobId);
    setDatasetId(target.id);
    setSelectedNodeId(target.root.id);
    setCollapsedIds(new Set());
    setSideFilter('all');
    setEchelonFilter('all');
    setSearchQuery('');
  }, [initialBattleOrOobId]);

  const handleSelectDataset = (id: string) => {
    const next = ORDER_OF_BATTLE_DATASETS.find((d) => d.id === id);
    if (!next) return;
    setDatasetId(next.id);
    setSelectedNodeId(next.root.id);
    setCollapsedIds(new Set());
    setZoom(1);
    setSearchQuery('');
  };

  const echelonCounts = useMemo(() => countOobByEchelon(dataset.root), [dataset.root]);

  const effectiveSideFilter: 'all' | OobSide =
    sideFilter === 'all'
      ? 'all'
      : sideFilter === 'allied'
      ? 'allied'
      : dataset.era === 'ww1'
      ? 'central'
      : 'axis';

  const hasActiveFilter =
    sideFilter !== 'all' || echelonFilter !== 'all' || searchQuery.trim().length > 0;

  const { matchIds, visibleIds } = useMemo(
    () =>
      getFilteredOobIds(dataset.root, {
        side: effectiveSideFilter,
        echelon: echelonFilter,
        query: searchQuery,
      }),
    [dataset.root, effectiveSideFilter, echelonFilter, searchQuery]
  );

  // Automatically reveal matching nodes when a search/filter is active
  const effectiveCollapsed = useMemo(
    () => (hasActiveFilter ? new Set<string>() : collapsedIds),
    [hasActiveFilter, collapsedIds]
  );

  const layout = useMemo(
    () =>
      computeOobTreeLayout(dataset.root, effectiveCollapsed, {
        nodeWidth: 214,
        nodeHeight: 92,
        horizontalGap: 26,
        verticalGap: 52,
        padding: 30,
        visibleIds: hasActiveFilter ? visibleIds : undefined,
      }),
    [dataset.root, effectiveCollapsed, hasActiveFilter, visibleIds]
  );

  const selectedNode: OobNode =
    findOobNodeById(dataset.root, selectedNodeId) ?? dataset.root;

  const commandPath = useMemo(
    () => findOobPathToNode(dataset.root, selectedNode.id),
    [dataset.root, selectedNode.id]
  );

  const toggleCollapse = (nodeId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const handleSelectAndReveal = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    const path = findOobPathToNode(dataset.root, nodeId);
    if (path.length > 1) {
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        for (const ancestor of path.slice(0, -1)) {
          next.delete(ancestor.id);
        }
        return next;
      });
    }
  };

  const linkedTechnologies = useMemo(() => {
    const ids = selectedNode.equipmentIds ?? [];
    return TECHNOLOGIES.filter((t) => ids.includes(t.id));
  }, [selectedNode]);

  const sideMeta = SIDE_COLORS[selectedNode.side];

  return (
    <section
      id="order-of-battle"
      data-testid="order-of-battle-section"
      className="scroll-mt-20 border-t-2 border-[#0B0B0B] bg-[#FAFBF9]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-18 space-y-8 min-w-0">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#0B0B0B]">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold mb-3">
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Command Architecture &amp; Divisions · 1915–1944</span>
            </p>
            <h2 className="font-journal-display text-4xl sm:text-5xl font-normal leading-[1.04] text-[#0B0B0B]">
              Military Order of Battle
            </h2>
            <p className="mt-3 font-archival-serif text-lg sm:text-[19px] text-[#3F3F3F] max-w-3xl leading-relaxed">
              Interactive hierarchical command graphs mapping theatres, army groups, field armies, corps, and divisions. Expand or collapse branches to examine doctrine, commanders, strength, and equipment cross-links.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-px bg-[#0B0B0B] border border-[#0B0B0B] shrink-0">
            <div className="bg-[#FFFFFF] px-4 py-2.5 text-center">
              <div className="font-journal-display text-2xl leading-none text-[#0B0B0B] tabular-nums">
                {echelonCounts.army + echelonCounts.army_group}
              </div>
              <div className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-[#666666]">
                Armies / Groups
              </div>
            </div>
            <div className="bg-[#FFFFFF] px-4 py-2.5 text-center">
              <div className="font-journal-display text-2xl leading-none text-[#3D6EF2] tabular-nums">
                {echelonCounts.corps}
              </div>
              <div className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-[#666666]">
                Corps
              </div>
            </div>
            <div className="bg-[#FFFFFF] px-4 py-2.5 text-center">
              <div className="font-journal-display text-2xl leading-none text-[#0B0B0B] tabular-nums">
                {echelonCounts.division}
              </div>
              <div className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-[#666666]">
                Divisions
              </div>
            </div>
          </div>
        </div>

        {/* Campaign Dataset Switcher */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Select campaign order of battle">
          {ORDER_OF_BATTLE_DATASETS.map((ds) => {
            const active = ds.id === dataset.id;
            return (
              <button
                key={ds.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-uiverse-raw="true"
                onClick={() => handleSelectDataset(ds.id)}
                className={`px-4 py-2.5 border text-left transition-colors cursor-pointer rounded-none ${
                  active
                    ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                    : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/25 hover:border-[#3D6EF2]'
                }`}
              >
                <div className="flex items-center gap-2 text-[9.5px] uppercase tracking-[0.14em] font-semibold">
                  <span className={active ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}>
                    {ds.era.toUpperCase()}
                  </span>
                  <span className={active ? 'text-[#CCCCCC]' : 'text-[#666666]'}>
                    {ds.dateLabel}
                  </span>
                </div>
                <div className="mt-0.5 font-journal-display text-lg leading-tight">
                  {ds.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Filter, Search & Zoom Controls */}
        <div className="bg-[#FFFFFF] border border-[#0B0B0B] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search input */}
            <div className="relative flex-1 min-w-[210px] sm:flex-none sm:w-[240px]">
              <Search
                className="w-3.5 h-3.5 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search unit or commander…"
                aria-label="Search order of battle units"
                className="w-full pl-9 pr-8 py-1.5 border border-[#0B0B0B]/30 focus:border-[#3D6EF2] outline-none text-[12px] bg-[#FFFFFF] text-[#0B0B0B] rounded-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#666666] hover:text-[#0B0B0B] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Side Filter */}
            <div className="inline-flex border border-[#0B0B0B]">
              {(
                [
                  { id: 'all', label: 'Both Sides' },
                  { id: 'allied', label: 'Allied' },
                  { id: 'opposing', label: dataset.era === 'ww1' ? 'Central' : 'Axis' },
                ] as const
              ).map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setSideFilter(s.id)}
                  className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors ${
                    idx > 0 ? 'border-l border-[#0B0B0B]' : ''
                  } ${
                    sideFilter === s.id
                      ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F5F7FC]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Echelon Filter */}
            <div className="inline-flex border border-[#0B0B0B]/30">
              {(['all', 'army', 'corps', 'division'] as const).map((ec, idx) => (
                <button
                  key={ec}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setEchelonFilter(ec)}
                  className={`px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em] font-medium cursor-pointer transition-colors ${
                    idx > 0 ? 'border-l border-[#0B0B0B]/20' : ''
                  } ${
                    echelonFilter === ec
                      ? 'bg-[#3D6EF2] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] text-[#333333] hover:bg-[#F5F7FC]'
                  }`}
                >
                  {ec === 'all' ? 'All Levels' : ec}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setCollapsedIds(new Set())}
              className="px-2.5 py-1.5 border border-[#0B0B0B]/30 bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#0B0B0B] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer"
            >
              Expand All
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setCollapsedIds(getCollapsedIdsForDepth(dataset.root, 2))}
              className="px-2.5 py-1.5 border border-[#0B0B0B]/30 bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#0B0B0B] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer"
            >
              Collapse to Corps
            </button>

            <div className="inline-flex items-center border border-[#0B0B0B]">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setZoom((z) => Math.max(ZOOM_MIN, Number((z - ZOOM_STEP).toFixed(2))))}
                aria-label="Zoom out tree graph"
                className="p-1.5 bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F5F7FC] cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[10.5px] font-semibold tabular-nums border-x border-[#0B0B0B]/20">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setZoom((z) => Math.min(ZOOM_MAX, Number((z + ZOOM_STEP).toFixed(2))))}
                aria-label="Zoom in tree graph"
                className="p-1.5 bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F5F7FC] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="p-1.5 bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F5F7FC] border-l border-[#0B0B0B]/20 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Main 8/4 Tree Graph + Unit Inspector */}
        <div className="grid lg:grid-cols-12 gap-8 items-start min-w-0">
          {/* Interactive Hierarchical SVG Tree */}
          <div className="lg:col-span-8 min-w-0 w-full overflow-hidden bg-[#FFFFFF] border border-[#0B0B0B]">
            <div className="px-4 py-2.5 border-b border-[#0B0B0B]/15 bg-[#F7F7F5] flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-journal-sans">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#3D6EF2] inline-block" />
                  <span className="uppercase tracking-[0.12em]">Allied / Entente</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#7A1F2B] inline-block" />
                  <span className="uppercase tracking-[0.12em]">
                    {dataset.era === 'ww1' ? 'Central Powers' : 'Axis Forces'}
                  </span>
                </span>
              </div>
              <span className="text-[#666666]">
                {layout.nodes.length} units shown
                {hasActiveFilter ? ` · ${matchIds.size} match${matchIds.size === 1 ? '' : 'es'}` : ''}
              </span>
            </div>

            <div className="w-full overflow-x-auto overflow-y-auto max-h-[680px] p-2 bg-[#FFFFFF]">
              <div
                style={{
                  width: `${Math.round(layout.width * zoom)}px`,
                  height: `${Math.round(layout.height * zoom)}px`,
                  minWidth: '100%',
                }}
                className="flex justify-start sm:justify-center"
              >
                <svg
                  data-testid="oob-tree-svg"
                  width={Math.round(layout.width * zoom)}
                  height={Math.round(layout.height * zoom)}
                  viewBox={`0 0 ${layout.width} ${layout.height}`}
                  className="block select-none"
                  role="tree"
                  aria-label={`Order of battle command tree for ${dataset.title}`}
                >
                  {/* Subtle dot grid */}
                  <defs>
                    <pattern id="oob-dots" width="24" height="24" patternUnits="userSpaceOnUse">
                      <circle cx="1" cy="1" r="0.8" fill="#0B0B0B" fillOpacity="0.1" />
                    </pattern>
                  </defs>
                  <rect width={layout.width} height={layout.height} fill="url(#oob-dots)" />

                  {/* Orthogonal Connector Edges */}
                  {layout.edges.map((edge) => {
                    const edgeColor = edge.side === 'allied' ? '#3D6EF2' : '#7A1F2B';
                    const d = `M ${edge.x1} ${edge.y1} V ${edge.midY} H ${edge.x2} V ${edge.y2}`;
                    return (
                      <path
                        key={`${edge.fromId}-${edge.toId}`}
                        d={d}
                        fill="none"
                        stroke={edgeColor}
                        strokeWidth="1.75"
                        strokeOpacity="0.55"
                      />
                    );
                  })}

                  {/* Formation Nodes */}
                  {layout.nodes.map((item) => {
                    const { node, x, y, width, height, hasChildren, isCollapsed, totalDescendants } =
                      item;
                    const colors = SIDE_COLORS[node.side];
                    const isSelected = node.id === selectedNode.id;
                    const isMatch = hasActiveFilter && matchIds.has(node.id);
                    const isDimmed = hasActiveFilter && !matchIds.has(node.id) && node.id !== dataset.root.id;

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${x}, ${y})`}
                        opacity={isDimmed ? 0.52 : 1}
                        role="treeitem"
                        aria-selected={isSelected}
                        aria-expanded={hasChildren ? !isCollapsed : undefined}
                      >
                        {/* Clickable card body */}
                        <g
                          onClick={() => setSelectedNodeId(node.id)}
                          className="cursor-pointer"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedNodeId(node.id);
                            }
                          }}
                        >
                          <rect
                            x="0"
                            y="0"
                            width={width}
                            height={height}
                            fill={isSelected ? '#0B0B0B' : isMatch ? colors.softBg : '#FFFFFF'}
                            stroke={isSelected ? '#0B0B0B' : isMatch ? colors.accent : '#0B0B0B'}
                            strokeWidth={isSelected ? 2.4 : isMatch ? 2 : 1}
                          />
                          {/* Left side accent stripe */}
                          <rect x="0" y="0" width="5" height={height} fill={colors.accent} />

                          {/* Top row: echelon + code */}
                          <text
                            x="14"
                            y="19"
                            fill={isSelected ? '#80A6FF' : colors.accent}
                            fontSize="9"
                            fontWeight="700"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                            letterSpacing="1.2"
                          >
                            {ECHELON_LABEL[node.echelon].toUpperCase()}
                          </text>
                          <text
                            x={width - 10}
                            y="19"
                            textAnchor="end"
                            fill={isSelected ? '#CCCCCC' : '#555555'}
                            fontSize="9.5"
                            fontWeight="700"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {node.code}
                          </text>

                          {/* Formation title */}
                          <text
                            x="14"
                            y="43"
                            fill={isSelected ? '#FFFFFF' : '#0B0B0B'}
                            fontSize="13.5"
                            fontWeight="600"
                            fontFamily="Newsreader, Georgia, serif"
                          >
                            {node.name.length > 26 ? `${node.name.slice(0, 25)}…` : node.name}
                          </text>

                          {/* Commander */}
                          <text
                            x="14"
                            y="62"
                            fill={isSelected ? '#D2D6DF' : '#444444'}
                            fontSize="10.2"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {node.commander.length > 30
                              ? `${node.commander.slice(0, 29)}…`
                              : node.commander}
                          </text>

                          {/* Strength */}
                          <text
                            x="14"
                            y="78"
                            fill={isSelected ? '#A3ABC0' : '#777777'}
                            fontSize="9.5"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {node.strength.length > 30
                              ? `${node.strength.slice(0, 29)}…`
                              : node.strength}
                          </text>
                        </g>

                        {/* Collapse / Expand toggle button at bottom center */}
                        {hasChildren && !hasActiveFilter && (
                          <g
                            transform={`translate(${width / 2}, ${height})`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCollapse(node.id);
                            }}
                            className="cursor-pointer"
                            role="button"
                            aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${node.name}`}
                          >
                            <rect
                              x={isCollapsed ? -20 : -11}
                              y="-11"
                              width={isCollapsed ? 40 : 22}
                              height="22"
                              fill={isCollapsed ? colors.accent : '#FFFFFF'}
                              stroke={isCollapsed ? colors.accent : '#0B0B0B'}
                              strokeWidth="1.2"
                            />
                            {isCollapsed ? (
                              <text
                                x="0"
                                y="4"
                                textAnchor="middle"
                                fill="#FFFFFF"
                                fontSize="10"
                                fontWeight="700"
                                fontFamily="Plus Jakarta Sans, sans-serif"
                              >
                                +{totalDescendants}
                              </text>
                            ) : (
                              <line x1="-5" y1="0" x2="5" y2="0" stroke="#0B0B0B" strokeWidth="1.5" />
                            )}
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          {/* Right Sticky Formation Inspector Panel */}
          <aside className="lg:col-span-4 min-w-0 w-full lg:sticky lg:top-24 bg-[#FFFFFF] border border-[#0B0B0B] p-6 space-y-5">
            {/* Chain of Command Breadcrumb */}
            <nav aria-label="Chain of command" className="flex flex-wrap items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-[#666666]">
              {commandPath.map((step, idx) => {
                const isLast = idx === commandPath.length - 1;
                return (
                  <span key={step.id} className="inline-flex items-center gap-1">
                    {idx > 0 && <ChevronRight className="w-3 h-3 text-[#AAAAAA]" />}
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => handleSelectAndReveal(step.id)}
                      className={`cursor-pointer ${
                        isLast
                          ? 'text-[#0B0B0B] font-semibold'
                          : 'hover:text-[#3D6EF2] underline underline-offset-2'
                      }`}
                    >
                      {step.code}
                    </button>
                  </span>
                );
              })}
            </nav>

            <div className="pb-4 border-b border-[#0B0B0B]">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  style={{ backgroundColor: sideMeta.accent }}
                  className="px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] font-semibold text-[#FFFFFF]"
                >
                  {sideMeta.label}
                </span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-[#666666] font-semibold">
                  {ECHELON_LABEL[selectedNode.echelon]}
                </span>
              </div>
              <h3
                data-testid="oob-inspector-title"
                className="font-journal-display text-3xl leading-[1.1] text-[#000000]"
              >
                {selectedNode.name}
              </h3>
              <p className="mt-1.5 text-[12px] text-[#555555]">
                Designation: <span className="font-semibold text-[#0B0B0B]">{selectedNode.code}</span>
              </p>
            </div>

            <dl className="space-y-3 text-[13px]">
              <div className="pb-2.5 border-b border-[#0B0B0B]/12">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666] flex items-center gap-1.5">
                  <Users className="w-3 h-3 text-[#3D6EF2]" />
                  <span>Commanding Officer</span>
                </dt>
                <dd className="mt-0.5 font-semibold text-[#0B0B0B]">{selectedNode.commander}</dd>
              </div>
              <div className="pb-2.5 border-b border-[#0B0B0B]/12">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
                  Estimated Strength
                </dt>
                <dd className="mt-0.5 text-[#0B0B0B] font-medium tabular-nums">
                  {selectedNode.strength}
                </dd>
              </div>
              <div className="pb-2.5 border-b border-[#0B0B0B]/12">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
                  Subordinate Composition
                </dt>
                <dd className="mt-0.5 text-[#222222] leading-snug">{selectedNode.composition}</dd>
              </div>
              <div className="pb-2.5 border-b border-[#0B0B0B]/12">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
                  Operational Role
                </dt>
                <dd className="mt-0.5 text-[#222222] leading-snug">{selectedNode.role}</dd>
              </div>
            </dl>

            <div className="p-4 bg-[#F6F8FC] border-l-2 border-[#3D6EF2]">
              <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                Doctrinal Note
              </p>
              <p className="mt-1.5 font-archival-serif text-[16px] leading-relaxed text-[#1A1A1A]">
                {selectedNode.doctrineNote}
              </p>
            </div>

            {/* Direct Child Formations */}
            {selectedNode.children && selectedNode.children.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#666666] font-semibold mb-2">
                  Subordinate Commands ({selectedNode.children.length})
                </p>
                <div className="space-y-1.5">
                  {selectedNode.children.map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => handleSelectAndReveal(child.id)}
                      className="w-full text-left px-3 py-2 border border-[#0B0B0B]/20 hover:border-[#3D6EF2] bg-[#FFFFFF] flex items-center justify-between gap-2 text-[12px] cursor-pointer transition-colors"
                    >
                      <span className="truncate font-medium text-[#0B0B0B]">{child.name}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-[#3D6EF2] shrink-0">
                        {child.code}
                        {collapsedIds.has(selectedNode.id) ? (
                          <Plus className="w-3 h-3" />
                        ) : (
                          <Minus className="w-3 h-3 opacity-40" />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Linked Technologies */}
            {linkedTechnologies.length > 0 && (
              <div className="pt-3 border-t border-[#0B0B0B]/15">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold mb-2">
                  Key Systems &amp; Doctrine Tech
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {linkedTechnologies.map((tech) => (
                    <button
                      key={tech.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => onOpenTechnology(tech.id)}
                      className="px-2.5 py-1 border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10.5px] font-medium cursor-pointer transition-colors"
                    >
                      {tech.name.split('(')[0].trim()}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Link to Battle Dossier */}
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => onOpenBattle(selectedNode.battleId ?? dataset.battleId)}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[11px] uppercase tracking-[0.14em] font-semibold rounded-none cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Shield className="w-3.5 h-3.5" />
                <span>Open Battle Dossier</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </aside>
        </div>
      </div>
    </section>
  );
}
