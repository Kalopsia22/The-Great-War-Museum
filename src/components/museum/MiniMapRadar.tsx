import { useState } from 'react';
import { Compass, Minimize2, Radio } from 'lucide-react';
import type { SpatialViewMode } from '../../utils/museumNavigation';

interface MiniMapNode {
  id: string;
  label: string;
  shortLabel: string;
  mode: SpatialViewMode;
  x: number;
  y: number;
  kind: 'core' | 'hall' | 'wing';
}

const RADAR_NODES: readonly MiniMapNode[] = [
  { id: 'rotunda', label: 'Memorial Rotunda', shortLabel: 'Rotunda', mode: 'rotunda', x: 50, y: 50, kind: 'core' },
  { id: 'amphitheatre', label: 'Galleries Hall', shortLabel: 'Galleries', mode: 'amphitheatre', x: 50, y: 21, kind: 'core' },
  { id: 'vestibule_ww1', label: 'WWI Vestibule', shortLabel: 'WWI V.', mode: 'vestibule_ww1', x: 24, y: 40, kind: 'hall' },
  { id: 'room_ww1', label: 'WWI Battle Hall', shortLabel: 'WWI Hall', mode: 'room_ww1_battles', x: 14, y: 26, kind: 'hall' },
  { id: 'vestibule_ww2', label: 'WWII Vestibule', shortLabel: 'WWII V.', mode: 'vestibule_ww2', x: 76, y: 40, kind: 'hall' },
  { id: 'room_ww2', label: 'WWII Battle Hall', shortLabel: 'WWII Hall', mode: 'room_ww2_battles', x: 86, y: 26, kind: 'hall' },
  { id: 'wing_atlas', label: 'Cartographic Atlas', shortLabel: 'Atlas', mode: 'wing_atlas', x: 20, y: 74, kind: 'wing' },
  { id: 'wing_aviation', label: 'Aviation & Maritime', shortLabel: 'Aviation', mode: 'wing_aviation', x: 50, y: 83, kind: 'wing' },
  { id: 'wing_auditorium', label: 'Imperial Auditorium', shortLabel: 'Audio', mode: 'wing_auditorium', x: 80, y: 74, kind: 'wing' },
  { id: 'wing_remembrance', label: 'Remembrance Hall', shortLabel: 'Memory', mode: 'wing_remembrance', x: 50, y: 66, kind: 'wing' },
];

const RADAR_LINKS: ReadonlyArray<readonly [string, string]> = [
  ['rotunda', 'amphitheatre'],
  ['rotunda', 'vestibule_ww1'],
  ['vestibule_ww1', 'room_ww1'],
  ['rotunda', 'vestibule_ww2'],
  ['vestibule_ww2', 'room_ww2'],
  ['rotunda', 'wing_atlas'],
  ['rotunda', 'wing_remembrance'],
  ['wing_remembrance', 'wing_aviation'],
  ['rotunda', 'wing_auditorium'],
];

interface MiniMapRadarProps {
  activeMode: SpatialViewMode;
  onTeleport: (mode: SpatialViewMode) => void;
}

export function MiniMapRadar({ activeMode, onTeleport }: MiniMapRadarProps) {
  const [expanded, setExpanded] = useState(false);

  const activeNode =
    RADAR_NODES.find((n) => n.mode === activeMode) ??
    (activeMode === 'chamber' ? RADAR_NODES[0] : RADAR_NODES[0]);

  const nodeById = Object.fromEntries(RADAR_NODES.map((n) => [n.id, n]));

  if (!expanded) {
    return (
      <button
        type="button"
        data-uiverse-raw="true"
        data-testid="minimap-radar-toggle"
        onClick={() => setExpanded(true)}
        aria-label={`Open mini-map radar. Currently in ${activeNode.label}`}
        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-none border border-[#0B0B0B]/40 bg-[#FFFFFF]/34 backdrop-blur-[4px] text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
      >
        <Compass className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
        <span className="hidden sm:inline">Radar · {activeNode.shortLabel}</span>
        <span className="sm:hidden">Map</span>
      </button>
    );
  }

  return (
    <aside
      aria-label="Expandable museum mini-map radar"
      data-testid="minimap-radar-panel"
      className="relative w-[min(300px,calc(100vw-1.5rem))] rounded-none bg-[#FFFFFF]/76 backdrop-blur-[6px] border border-[#0B0B0B]/55 text-[#0B0B0B] font-journal-sans overflow-hidden shadow-[0_14px_40px_rgba(11,11,11,0.16)]"
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2]" />

      <div className="px-3 py-2 border-b border-[#0B0B0B]/20 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Radio className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0" aria-hidden="true" />
          <span className="text-[10px] uppercase tracking-[0.14em] font-semibold truncate">
            {activeNode.label}
          </span>
        </div>
        <button
          type="button"
          data-uiverse-raw="true"
          data-testid="minimap-radar-close"
          onClick={() => setExpanded(false)}
          aria-label="Collapse mini-map radar"
          className="p-1 text-[#0B0B0B] hover:text-[#3D6EF2] cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Schematic Interactive Radar SVG */}
      <div className="relative bg-[#F5F7FB]/65 px-2 py-2">
        <svg
          viewBox="0 0 100 96"
          className="w-full h-[176px] block select-none"
          role="img"
          aria-label="Schematic museum wing map"
        >
          {/* Architectural concentric radar rings */}
          <circle cx="50" cy="50" r="17" fill="none" stroke="#0B0B0B" strokeOpacity="0.12" strokeWidth="0.5" strokeDasharray="1.5 1.5" />
          <circle cx="50" cy="50" r="32" fill="none" stroke="#0B0B0B" strokeOpacity="0.12" strokeWidth="0.5" />
          <circle cx="50" cy="50" r="44" fill="none" stroke="#3D6EF2" strokeOpacity="0.18" strokeWidth="0.5" />

          {/* Connecting corridors */}
          {RADAR_LINKS.map(([fromId, toId]) => {
            const a = nodeById[fromId];
            const b = nodeById[toId];
            if (!a || !b) return null;
            return (
              <line
                key={`${fromId}-${toId}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#0B0B0B"
                strokeOpacity="0.28"
                strokeWidth="0.9"
              />
            );
          })}

          {/* Clickable room nodes */}
          {RADAR_NODES.map((node) => {
            const isActive = node.mode === activeMode || (activeMode === 'chamber' && node.id === 'rotunda');
            const r = node.kind === 'core' ? 4.4 : 3.4;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                data-testid={`radar-node-${node.id}`}
                aria-label={`Teleport to ${node.label}`}
                onClick={() => onTeleport(node.mode)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onTeleport(node.mode);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                {isActive && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r + 3.2}
                    fill="#3D6EF2"
                    fillOpacity="0.22"
                    stroke="#3D6EF2"
                    strokeWidth="0.8"
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r}
                  fill={isActive ? '#3D6EF2' : '#FFFFFF'}
                  stroke={isActive ? '#0B0B0B' : '#0B0B0B'}
                  strokeWidth="1.05"
                />
                <text
                  x={node.x}
                  y={node.y + (node.y < 30 ? -6.5 : 8.2)}
                  textAnchor="middle"
                  fontSize="4.1"
                  fontWeight={isActive ? '700' : '600'}
                  fill={isActive ? '#3D6EF2' : '#0B0B0B'}
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                >
                  {node.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Quick teleport strip */}
      <div className="px-2.5 py-2 border-t border-[#0B0B0B]/15 grid grid-cols-3 gap-1 bg-[#FFFFFF]/70">
        {(['rotunda', 'wing_atlas', 'wing_aviation', 'wing_auditorium', 'room_ww1_battles', 'room_ww2_battles'] as SpatialViewMode[]).map((mode) => {
          const n = RADAR_NODES.find((x) => x.mode === mode);
          if (!n) return null;
          const active = activeMode === mode;
          return (
            <button
              key={mode}
              type="button"
              data-uiverse-raw="true"
              data-testid={`radar-btn-${n.id}`}
              onClick={() => onTeleport(mode)}
              className={`px-1.5 py-1 text-[9px] uppercase tracking-[0.08em] font-semibold border rounded-none cursor-pointer transition-colors truncate ${
                active
                  ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] border-[#0B0B0B]/30 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
              }`}
            >
              {n.shortLabel}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
