import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Network, Search } from 'lucide-react';
import { buildKnowledgeGraph } from '../../utils/archiveEngine';
import {
  buildEgoConnectionGraph,
  CONNECTION_ENTITY_META,
  MAP_CENTER_X,
  MAP_CENTER_Y,
  truncateMapLabel,
  type ConnectionEntityType,
} from '../../utils/connectionMap';

interface HistoricalConnectionMapProps {
  initialNodeId?: string | null;
  onNavigate: (route: string) => void;
}

const ALL_TYPES: ConnectionEntityType[] = [
  'battle',
  'person',
  'document',
  'event',
  'artefact',
  'source',
];

export function HistoricalConnectionMap({
  initialNodeId,
  onNavigate,
}: HistoricalConnectionMapProps) {
  const graph = useMemo(() => buildKnowledgeGraph(), []);

  const defaultCenter = useMemo(() => {
    if (initialNodeId && graph.nodes.some((n) => n.id === initialNodeId)) {
      return initialNodeId;
    }
    return graph.nodes.some((n) => n.id === 'battle-normandy')
      ? 'battle-normandy'
      : graph.nodes[0]?.id ?? '';
  }, [graph.nodes, initialNodeId]);

  const [selectedId, setSelectedId] = useState<string>(defaultCenter);
  const [history, setHistory] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSecondHop, setShowSecondHop] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeTypes, setActiveTypes] = useState<Set<ConnectionEntityType>>(
    () => new Set<ConnectionEntityType>(['battle', 'person', 'document', 'event', 'artefact'])
  );

  useEffect(() => {
    if (initialNodeId && graph.nodes.some((n) => n.id === initialNodeId)) {
      setSelectedId(initialNodeId);
    }
  }, [initialNodeId, graph.nodes]);

  const egoGraph = useMemo(
    () =>
      buildEgoConnectionGraph(graph.nodes, graph.edges, selectedId, activeTypes, {
        showSecondHop,
        maxPrimary: 14,
        maxSecondary: 12,
      }),
    [graph.nodes, graph.edges, selectedId, activeTypes, showSecondHop]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return graph.nodes
      .filter((n) => activeTypes.has(n.entityType))
      .filter((n) =>
        q
          ? `${n.label} ${n.subtitle} ${n.entityType}`.toLowerCase().includes(q)
          : n.entityType === 'battle' || n.entityType === 'document' || n.entityType === 'person'
      )
      .slice(0, 28);
  }, [graph.nodes, searchQuery, activeTypes]);

  const focusNode = (nextId: string) => {
    if (nextId === selectedId) return;
    setHistory((prev) => [...prev.slice(-8), selectedId]);
    setSelectedId(nextId);
  };

  const goBack = () => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setSelectedId(previous);
      return prev.slice(0, -1);
    });
  };

  const toggleType = (type: ConnectionEntityType) => {
    setActiveTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        if (next.size > 1) next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  const hoveredNode = egoGraph.nodes.find((n) => n.node.id === hoveredId) ?? null;
  const inspectedNode = hoveredNode ?? egoGraph.center;

  return (
    <section
      id="connection-map"
      data-testid="historical-connection-map"
      className="scroll-mt-24 space-y-6 font-journal-sans"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold flex items-center gap-2">
            <Network className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Relational Archive Cartography</span>
          </p>
          <h2 className="mt-1 font-journal-display text-4xl font-normal text-[#0B0B0B]">
            Historical Connection Map
          </h2>
          <p className="mt-1.5 text-[13.5px] text-[#3F3F3F] leading-relaxed">
            Explore how commanders, eyewitnesses, treaties, campaigns, timeline milestones, and museum artefacts interlock across both World Wars. Click any node to re-center the network.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-[0.13em]">
          {history.length > 0 && (
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={goBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] cursor-pointer rounded-none"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous Focus</span>
            </button>
          )}
          <div className="inline-flex border border-[#0B0B0B]">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setShowSecondHop(false)}
              className={`px-3 py-1.5 font-semibold cursor-pointer rounded-none ${
                !showSecondHop ? 'bg-[#0B0B0B] text-[#FFFFFF]' : 'bg-[#FFFFFF] text-[#3F3F3F]'
              }`}
            >
              1st Hop
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setShowSecondHop(true)}
              className={`px-3 py-1.5 font-semibold border-l border-[#0B0B0B] cursor-pointer rounded-none ${
                showSecondHop ? 'bg-[#0B0B0B] text-[#FFFFFF]' : 'bg-[#FFFFFF] text-[#3F3F3F]'
              }`}
            >
              2nd Hop Bridge
            </button>
          </div>
          <span className="text-[#555555] tabular-nums pl-1">
            {graph.nodes.length} Entities · {graph.edges.length} Links
          </span>
        </div>
      </div>

      {/* Type Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {ALL_TYPES.map((type) => {
          const meta = CONNECTION_ENTITY_META[type];
          const active = activeTypes.has(type);
          const count = egoGraph.countsByType[type];
          return (
            <button
              key={type}
              type="button"
              data-uiverse-raw="true"
              onClick={() => toggleType(type)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-[10.5px] uppercase tracking-[0.12em] font-semibold border transition-colors cursor-pointer rounded-none ${
                active
                  ? 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B]'
                  : 'bg-[#F5F5F5] border-[#D4D4D4] text-[#8A8A8A]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 inline-block shrink-0"
                style={{ backgroundColor: active ? meta.color : '#C4C4C4' }}
                aria-hidden="true"
              />
              <span>{meta.shortLabel}</span>
              <span className="tabular-nums text-[10px] opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid lg:grid-cols-12 border border-[#0B0B0B] bg-[#FFFFFF] min-w-0 overflow-hidden">
        {/* Left: Entity Search & Jump List */}
        <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#0B0B0B] flex flex-col max-h-[560px] min-w-0">
          <div className="p-3 border-b border-[#0B0B0B]/20 bg-[#FAFBFD]">
            <label className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#666666] absolute left-2.5 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to person, battle, treaty..."
                aria-label="Search connection map entities"
                className="w-full pl-8 pr-3 py-1.5 bg-[#FFFFFF] border border-[#0B0B0B] text-[12px] text-[#0B0B0B] rounded-none focus:outline-none focus:border-[#3D6EF2]"
              />
            </label>
          </div>
          <div className="overflow-y-auto divide-y divide-[#0B0B0B]/12 flex-1">
            {searchResults.map((node) => {
              const active = node.id === selectedId;
              const meta = CONNECTION_ENTITY_META[node.entityType];
              return (
                <button
                  key={node.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => focusNode(node.id)}
                  className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer rounded-none ${
                    active ? 'bg-[#0B0B0B] text-[#FFFFFF]' : 'hover:bg-[#F6F8FC] text-[#0B0B0B]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.14em] font-semibold">
                    <span
                      className="w-2 h-2 inline-block shrink-0"
                      style={{ backgroundColor: active ? '#7AC4FF' : meta.color }}
                      aria-hidden="true"
                    />
                    <span className={active ? 'text-[#8CB0FF]' : 'text-[#555555]'}>
                      {meta.shortLabel}
                    </span>
                  </div>
                  <div className="font-journal-display text-[17px] leading-snug truncate mt-0.5">
                    {node.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Interactive Network SVG */}
        <div className="lg:col-span-6 bg-[#F6F8FC] relative flex flex-col min-w-0">
          <div className="px-4 py-2.5 border-b border-[#0B0B0B]/15 bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.13em] text-[#555555]">
            <span>
              Focal: <strong className="text-[#0B0B0B]">{egoGraph.center?.node.label}</strong>
            </span>
            <span className="tabular-nums">
              {egoGraph.totalDirectConnections} direct link{egoGraph.totalDirectConnections === 1 ? '' : 's'}
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center p-2 overflow-hidden">
            <svg
              viewBox="0 0 840 600"
              className="w-full h-auto max-h-[520px]"
              role="img"
              aria-label={`Interactive historical connection map centered on ${egoGraph.center?.node.label ?? 'archive'}`}
            >
              {/* Architectural concentric guide rings */}
              <ellipse
                cx={MAP_CENTER_X}
                cy={MAP_CENTER_Y}
                rx={205}
                ry={152}
                fill="none"
                stroke="#0B0B0B"
                strokeOpacity="0.1"
                strokeDasharray="4 4"
              />
              {showSecondHop && (
                <ellipse
                  cx={MAP_CENTER_X}
                  cy={MAP_CENTER_Y}
                  rx={338}
                  ry={248}
                  fill="none"
                  stroke="#3D6EF2"
                  strokeOpacity="0.14"
                  strokeDasharray="3 5"
                />
              )}

              {/* Edges */}
              {egoGraph.edges.map((edge) => {
                const isIncident =
                  hoveredId === null || hoveredId === edge.fromId || hoveredId === edge.toId;
                return (
                  <g key={edge.id}>
                    <line
                      x1={edge.x1}
                      y1={edge.y1}
                      x2={edge.x2}
                      y2={edge.y2}
                      stroke={edge.hop === 1 ? '#3D6EF2' : '#64748B'}
                      strokeWidth={edge.hop === 1 ? (hoveredId && isIncident ? 2.2 : 1.4) : 1}
                      strokeOpacity={isIncident ? (edge.hop === 1 ? 0.62 : 0.34) : 0.1}
                      strokeDasharray={edge.hop === 2 ? '3 3' : undefined}
                    />
                  </g>
                );
              })}

              {/* Nodes */}
              {egoGraph.nodes.map((pn) => {
                const meta = CONNECTION_ENTITY_META[pn.node.entityType];
                const isCenter = pn.hop === 0;
                const isHovered = hoveredId === pn.node.id;
                const radius = isCenter ? 19 : pn.hop === 1 ? 9 : 6;
                const isDimmed =
                  hoveredId !== null &&
                  !isCenter &&
                  !isHovered &&
                  !egoGraph.edges.some(
                    (e) =>
                      (e.fromId === hoveredId && e.toId === pn.node.id) ||
                      (e.toId === hoveredId && e.fromId === pn.node.id)
                  );

                return (
                  <g
                    key={pn.node.id}
                    className="cursor-pointer transition-opacity"
                    style={{ opacity: isDimmed ? 0.25 : 1 }}
                    onMouseEnter={() => setHoveredId(pn.node.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => focusNode(pn.node.id)}
                  >
                    {isCenter ? (
                      <>
                        <circle
                          cx={pn.x}
                          cy={pn.y}
                          r={27}
                          fill="#3D6EF2"
                          fillOpacity="0.14"
                        />
                        <circle
                          cx={pn.x}
                          cy={pn.y}
                          r={radius}
                          fill="#0B0B0B"
                          stroke="#3D6EF2"
                          strokeWidth="2.5"
                        />
                        <text
                          x={pn.x}
                          y={pn.y + 42}
                          textAnchor="middle"
                          fill="#0B0B0B"
                          stroke="#F6F8FC"
                          strokeWidth="4"
                          style={{ paintOrder: 'stroke' }}
                          fontSize="13.5"
                          fontWeight="600"
                          fontFamily="Bodoni Moda, Georgia, serif"
                        >
                          {truncateMapLabel(pn.node.label, 28)}
                        </text>
                      </>
                    ) : (
                      <>
                        {pn.node.entityType === 'document' ? (
                          <rect
                            x={pn.x - radius}
                            y={pn.y - radius}
                            width={radius * 2}
                            height={radius * 2}
                            fill={meta.color}
                            stroke="#FFFFFF"
                            strokeWidth={isHovered ? 2.5 : 1.5}
                          />
                        ) : pn.node.entityType === 'battle' ? (
                          <polygon
                            points={`${pn.x},${pn.y - radius - 1} ${pn.x + radius + 1},${pn.y} ${pn.x},${pn.y + radius + 1} ${pn.x - radius - 1},${pn.y}`}
                            fill={meta.color}
                            stroke="#FFFFFF"
                            strokeWidth={isHovered ? 2.5 : 1.5}
                          />
                        ) : (
                          <circle
                            cx={pn.x}
                            cy={pn.y}
                            r={radius}
                            fill={meta.color}
                            stroke="#FFFFFF"
                            strokeWidth={isHovered ? 2.5 : 1.5}
                          />
                        )}
                        <text
                          x={pn.x}
                          y={pn.y + (pn.hop === 1 ? 21 : 17)}
                          textAnchor="middle"
                          fill={pn.hop === 1 ? '#0B0B0B' : '#475569'}
                          fontSize={pn.hop === 1 ? 10.5 : 9.2}
                          fontWeight={isHovered ? 700 : 500}
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          {truncateMapLabel(pn.node.label, pn.hop === 1 ? 22 : 18)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Active Node Inspector */}
        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-[#0B0B0B] p-5 bg-[#FFFFFF] flex flex-col justify-between gap-5 min-w-0">
          {inspectedNode && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] font-semibold">
                <span
                  className="w-2.5 h-2.5 inline-block"
                  style={{
                    backgroundColor: CONNECTION_ENTITY_META[inspectedNode.node.entityType].color,
                  }}
                />
                <span className="text-[#1D4ED8]">
                  {CONNECTION_ENTITY_META[inspectedNode.node.entityType].label}
                </span>
              </div>

              <div>
                <h3 className="font-journal-display text-2xl text-[#0B0B0B] leading-tight">
                  {inspectedNode.node.label}
                </h3>
                <p className="mt-1 text-[12px] text-[#555555]">{inspectedNode.node.subtitle}</p>
              </div>

              <div className="border-t border-b border-[#0B0B0B]/15 py-3 text-[11.5px] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#666666]">Network Degree</span>
                  <span className="font-semibold tabular-nums">{inspectedNode.degree} links</span>
                </div>
                {inspectedNode.relation && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#666666]">Relation</span>
                    <span className="font-medium text-[#1D4ED8] text-right">
                      {inspectedNode.relation}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {inspectedNode.node.id !== selectedId && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => focusNode(inspectedNode.node.id)}
                    className="w-full px-3 py-2 border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#F7F9FC] text-[10.5px] uppercase tracking-[0.13em] font-semibold cursor-pointer rounded-none"
                  >
                    Center Graph Here
                  </button>
                )}
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => onNavigate(inspectedNode.node.route)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[10.5px] uppercase tracking-[0.13em] font-semibold transition-colors cursor-pointer rounded-none"
                >
                  <span>Open Full Dossier</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#0B0B0B]/15 text-[10.5px] text-[#666666] leading-relaxed">
            <strong className="text-[#0B0B0B] uppercase tracking-[0.1em] block mb-1">
              Glyph Key
            </strong>
            Diamond = Battle · Circle = Person / Event · Square = Treaty / Document.
          </div>
        </aside>
      </div>
    </section>
  );
}
