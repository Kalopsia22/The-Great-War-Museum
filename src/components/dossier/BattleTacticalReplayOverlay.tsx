import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  BattleTacticalReplay,
  TacticalUnitToken,
  UnitEchelon,
  UnitRole,
} from '../../data/tacticalReplays';
import {
  buildSmoothSvgPath,
  clampUnitTime,
  computeUnitHeadingDeg,
  formatReplayPercent,
  getActiveMilestoneIndex,
  getActiveZonesAtTime,
  getUnitTrailPoints,
  interpolateFrontline,
  interpolateUnitPosition,
} from '../../utils/tacticalReplay';

interface BattleTacticalReplayOverlayProps {
  replay: BattleTacticalReplay;
  activePhaseIndex: number;
  onSelectPhase?: (phaseIndex: number) => void;
  /** Render inside a fullscreen modal overlay instead of inline card. */
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

const CHART_W = 1000;
const CHART_H = 560;

const SCALE_X = CHART_W / 100;
const SCALE_Y = CHART_H / 100;

function scalePt([x, y]: [number, number]): [number, number] {
  return [x * SCALE_X, y * SCALE_Y];
}

function buildTerritoryPolygon(
  frontlinePts: Array<[number, number]>,
  side: BattleTacticalReplay['primaryTerritorySide']
): string {
  if (frontlinePts.length < 2) return '';
  const scaled = frontlinePts.map(scalePt);
  const path = buildSmoothSvgPath(scaled, 1);
  const first = scaled[0];
  const last = scaled[scaled.length - 1];

  // Closed loop check (e.g. Stalingrad encirclement pocket)
  if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 45) {
    return `${path} Z`;
  }

  if (side === 'south') {
    return `${path} L ${CHART_W} ${CHART_H} L 0 ${CHART_H} Z`;
  }
  if (side === 'north') {
    return `${path} L ${CHART_W} 0 L 0 0 Z`;
  }
  if (side === 'east') {
    return `${path} L ${CHART_W} ${CHART_H} L ${CHART_W} 0 Z`;
  }
  return `${path} L 0 ${CHART_H} L 0 0 Z`;
}

function getEchelonMark(echelon: UnitEchelon): string {
  switch (echelon) {
    case 'army':
      return 'XXXX';
    case 'corps':
      return 'XXX';
    case 'division':
      return 'XX';
    case 'fleet':
      return 'FLT';
    case 'air':
      return 'AIR';
    default:
      return '';
  }
}

function UnitSymbolGlyph({ role, color }: { role: UnitRole; color: string }) {
  switch (role) {
    case 'infantry':
      return (
        <>
          <line x1="-11" y1="-7" x2="11" y2="7" stroke={color} strokeWidth="1.4" />
          <line x1="11" y1="-7" x2="-11" y2="7" stroke={color} strokeWidth="1.4" />
        </>
      );
    case 'armour':
      return (
        <rect
          x="-9"
          y="-4.5"
          width="18"
          height="9"
          rx="4.5"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
        />
      );
    case 'artillery':
      return <circle cx="0" cy="0" r="3.8" fill={color} />;
    case 'naval':
      return (
        <path
          d="M-8 1 L0 -6 L8 1 L0 6 Z"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
        />
      );
    case 'air':
      return (
        <path
          d="M-9 2 L0 -5 L9 2 M-3 3 L0 0 L3 3"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
        />
      );
    case 'airborne':
      return (
        <path
          d="M-9 -2 Q-4.5 -7 0 -2 Q4.5 -7 9 -2 M-10 4 L10 -4"
          fill="none"
          stroke={color}
          strokeWidth="1.4"
        />
      );
    default:
      return <line x1="-10" y1="6" x2="10" y2="-6" stroke={color} strokeWidth="1.5" />;
  }
}

const SPEEDS = [0.5, 1, 2] as const;

export function BattleTacticalReplayOverlay({
  replay,
  activePhaseIndex,
  onSelectPhase,
  isExpanded = false,
  onToggleExpand,
}: BattleTacticalReplayOverlayProps) {
  const [progress, setProgress] = useState<number>(() => {
    const matching = replay.milestones.find((m) => m.phaseIndex === activePhaseIndex);
    return matching ? matching.t : 0.04;
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [showFrontlines, setShowFrontlines] = useState<boolean>(true);
  const [showTrails, setShowTrails] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(
    replay.units[0]?.id ?? null
  );

  const lastFrameRef = useRef<number | null>(null);
  const lastMilestonePhaseRef = useRef<number>(activePhaseIndex);

  // Reset when battle replay changes
  useEffect(() => {
    setIsPlaying(false);
    setProgress(0.04);
    setSelectedUnitId(replay.units[0]?.id ?? null);
    lastMilestonePhaseRef.current = 0;
  }, [replay.battleId, replay.units]);

  // Escape closes expanded overlay
  useEffect(() => {
    if (!isExpanded || !onToggleExpand) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleExpand();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded, onToggleExpand]);

  // Smooth requestAnimationFrame replay clock
  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current !== null) {
        const dtSec = Math.min((now - lastFrameRef.current) / 1000, 0.1);
        setProgress((prev) => {
          const next = prev + (dtSec * speed) / replay.durationSeconds;
          if (next >= 1) {
            setIsPlaying(false);
            return 1;
          }
          return next;
        });
      }
      lastFrameRef.current = now;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, replay.durationSeconds]);

  const activeMilestoneIndex = useMemo(
    () => getActiveMilestoneIndex(replay.milestones, progress),
    [replay.milestones, progress]
  );
  const activeMilestone = replay.milestones[activeMilestoneIndex];

  // Sync phase selection upward gently when scrubbing/playing crosses a milestone boundary
  useEffect(() => {
    if (!onSelectPhase || !activeMilestone) return;
    if (activeMilestone.phaseIndex !== lastMilestonePhaseRef.current) {
      lastMilestonePhaseRef.current = activeMilestone.phaseIndex;
      onSelectPhase(activeMilestone.phaseIndex);
    }
  }, [activeMilestone, onSelectPhase]);

  const frontlinePts = useMemo(
    () => interpolateFrontline(replay.frontlines, progress, 18),
    [replay.frontlines, progress]
  );

  const isClosedPocket = useMemo(() => {
    if (frontlinePts.length < 3) return false;
    const a = frontlinePts[0];
    const b = frontlinePts[frontlinePts.length - 1];
    return Math.hypot(a[0] - b[0], a[1] - b[1]) < 6;
  }, [frontlinePts]);

  const frontlinePath = useMemo(() => {
    const base = buildSmoothSvgPath(frontlinePts.map(scalePt), 1);
    return isClosedPocket ? `${base} Z` : base;
  }, [frontlinePts, isClosedPocket]);

  const territoryPath = useMemo(
    () => buildTerritoryPolygon(frontlinePts, replay.primaryTerritorySide),
    [frontlinePts, replay.primaryTerritorySide]
  );

  const activeZones = useMemo(
    () => getActiveZonesAtTime(replay.zones, progress),
    [replay.zones, progress]
  );

  const unitSnapshots = useMemo(() => {
    return replay.units.map((unit) => {
      const pos = interpolateUnitPosition(unit.waypoints, progress);
      const heading = computeUnitHeadingDeg(unit.waypoints, progress);
      const trail = getUnitTrailPoints(unit.waypoints, progress, 20).map(scalePt);
      return {
        unit,
        pos,
        sx: pos.x * SCALE_X,
        sy: pos.y * SCALE_Y,
        heading,
        trailPath: buildSmoothSvgPath(trail, 1),
      };
    });
  }, [replay.units, progress]);

  const selectedSnapshot =
    unitSnapshots.find((s) => s.unit.id === selectedUnitId) ?? unitSnapshots[0] ?? null;

  const handlePlayToggle = () => {
    if (progress >= 0.995) {
      setProgress(0);
    }
    setIsPlaying((p) => !p);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setProgress(0);
  };

  const handleJumpMilestone = (t: number, phaseIndex: number) => {
    setProgress(clampUnitTime(t));
    lastMilestonePhaseRef.current = phaseIndex;
    onSelectPhase?.(phaseIndex);
  };

  const body = (
    <div
      data-testid="tactical-replay-overlay"
      className={`bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] flex flex-col ${
        isExpanded ? 'w-full max-w-[1320px] max-h-[92vh] overflow-y-auto shadow-2xl' : 'w-full'
      }`}
    >
      {/* Header Control Strip */}
      <div className="px-4 py-3 border-b border-[#0B0B0B] bg-[#F7F7F5] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Animated Tactical Replay</span>
            <span className="text-[#888888]" aria-hidden="true">·</span>
            <span className="text-[#0B0B0B] tabular-nums">{formatReplayPercent(progress)}</span>
          </div>
          <h3 className="font-journal-display text-xl sm:text-2xl leading-tight text-[#000000] truncate">
            {replay.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => setShowFrontlines((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.12em] border rounded-none cursor-pointer transition-colors ${
              showFrontlines
                ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/30 hover:border-[#0B0B0B]'
            }`}
          >
            {showFrontlines ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>Frontline</span>
          </button>
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => setShowTrails((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.12em] border rounded-none cursor-pointer transition-colors ${
              showTrails
                ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/30 hover:border-[#0B0B0B]'
            }`}
          >
            <span>Vectors</span>
          </button>
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.12em] border rounded-none cursor-pointer transition-colors ${
              showLabels
                ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/30 hover:border-[#0B0B0B]'
            }`}
          >
            <span>Labels</span>
          </button>
          {onToggleExpand && (
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={onToggleExpand}
              aria-label={isExpanded ? 'Close fullscreen replay overlay' : 'Expand replay overlay'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.12em] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] rounded-none cursor-pointer transition-colors"
            >
              {isExpanded ? (
                <>
                  <Minimize2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Exit</span>
                  <X className="w-3 h-3 sm:hidden" />
                </>
              ) : (
                <>
                  <Maximize2 className="w-3 h-3" />
                  <span>Expand</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Canvas + Unit Inspector Split */}
      <div className={`grid ${isExpanded ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        {/* Animated SVG Tactical Chart */}
        <div
          className={`flex flex-col min-w-0 ${
            isExpanded ? 'lg:col-span-9 lg:border-r border-[#0B0B0B]' : ''
          }`}
        >
          <div className="relative bg-[#FAFBF9] overflow-hidden">
          <svg
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            className={`w-full block select-none ${
              isExpanded ? 'h-[360px] sm:h-[460px] lg:h-[520px]' : 'h-[310px] sm:h-[385px]'
            }`}
            role="img"
            aria-label={`Animated tactical replay chart for ${replay.title}`}
          >
            <defs>
              <pattern
                id={`tac-hatch-${replay.battleId}`}
                width="10"
                height="10"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="10" stroke="#7A1F2B" strokeWidth="1" strokeOpacity="0.14" />
              </pattern>
              <marker
                id={`arrow-primary-${replay.battleId}`}
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#3D6EF2" />
              </marker>
              <marker
                id={`arrow-secondary-${replay.battleId}`}
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#7A1F2B" />
              </marker>
            </defs>

            {/* Hairline architectural graticule */}
            {Array.from({ length: 11 }, (_, i) => i * 100).map((gx) => (
              <line
                key={`gx-${gx}`}
                x1={gx}
                y1={0}
                x2={gx}
                y2={CHART_H}
                stroke="#0B0B0B"
                strokeOpacity={gx === 0 || gx === CHART_W ? 0.14 : 0.06}
                strokeWidth="1"
              />
            ))}
            {Array.from({ length: 7 }, (_, i) => Math.round((i / 6) * CHART_H)).map((gy) => (
              <line
                key={`gy-${gy}`}
                x1={0}
                y1={gy}
                x2={CHART_W}
                y2={gy}
                stroke="#0B0B0B"
                strokeOpacity={gy === 0 || gy === CHART_H ? 0.14 : 0.06}
                strokeWidth="1"
              />
            ))}

            {/* Subtle grid labels */}
            {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map((letter, i) => (
              <text
                key={letter}
                x={i * 100 + 50}
                y={16}
                textAnchor="middle"
                fill="#0B0B0B"
                fillOpacity="0.32"
                fontSize="10"
                fontFamily="Plus Jakarta Sans, sans-serif"
                letterSpacing="1.5"
              >
                {letter}
              </text>
            ))}

            {/* Morphing controlled territory fill */}
            {showFrontlines && territoryPath && (
              <path
                d={territoryPath}
                fill={isClosedPocket ? `url(#tac-hatch-${replay.battleId})` : '#3D6EF2'}
                fillOpacity={isClosedPocket ? 1 : 0.075}
              />
            )}

            {/* Geographic feature lines (rivers, coastlines, ridges, rail) */}
            {replay.features.map((feat) => {
              const path = buildSmoothSvgPath(feat.points.map(scalePt), 1);
              const stroke =
                feat.kind === 'river' || feat.kind === 'coast'
                  ? '#5D87C1'
                  : feat.kind === 'rail'
                  ? '#444444'
                  : '#8A8478';
              const mid = feat.points[Math.floor(feat.points.length / 2)];
              return (
                <g key={feat.id}>
                  <path
                    d={path}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={feat.kind === 'coast' ? 3 : feat.kind === 'river' ? 2.4 : 1.5}
                    strokeDasharray={
                      feat.kind === 'rail'
                        ? '8 5'
                        : feat.kind === 'ridge'
                        ? '3 5'
                        : undefined
                    }
                    strokeOpacity={feat.kind === 'river' || feat.kind === 'coast' ? 0.55 : 0.45}
                  />
                  {showLabels && mid && (
                    <text
                      x={mid[0] * SCALE_X}
                      y={mid[1] * SCALE_Y - 8}
                      textAnchor="middle"
                      fill={stroke}
                      fontSize="11"
                      fontStyle="italic"
                      fontFamily="Newsreader, Georgia, serif"
                      fontWeight="500"
                    >
                      {feat.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Zone annotations (forts, cities, objectives, pockets) */}
            {activeZones.map((zone) => {
              const zx = zone.x * SCALE_X;
              const zy = zone.y * SCALE_Y;
              const isPocket = zone.kind === 'pocket';
              const isFort = zone.kind === 'fort';
              const isObj = zone.kind === 'objective' || zone.kind === 'salient';
              return (
                <g key={zone.id} transform={`translate(${zx}, ${zy})`}>
                  {isPocket ? (
                    <circle
                      r="34"
                      fill="#7A1F2B"
                      fillOpacity="0.09"
                      stroke="#7A1F2B"
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                    />
                  ) : isFort ? (
                    <rect
                      x="-6"
                      y="-6"
                      width="12"
                      height="12"
                      fill="#FFFFFF"
                      stroke="#0B0B0B"
                      strokeWidth="1.4"
                      transform="rotate(45)"
                    />
                  ) : (
                    <circle
                      r={isObj ? 5 : 4}
                      fill={isObj ? '#3D6EF2' : '#0B0B0B'}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                  )}
                  {showLabels && (
                    <text
                      x="0"
                      y={isPocket ? -40 : 18}
                      textAnchor="middle"
                      fill={isPocket ? '#7A1F2B' : '#0B0B0B'}
                      fontSize="11"
                      fontWeight={zone.kind === 'city' || isFort ? '700' : '600'}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      style={{ paintOrder: 'stroke', stroke: '#FAFBF9', strokeWidth: 3.5 }}
                    >
                      {zone.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Interpolated Frontline Curve */}
            {showFrontlines && frontlinePath && (
              <g>
                <path
                  d={frontlinePath}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="6"
                  strokeOpacity="0.7"
                  strokeLinecap="round"
                />
                <path
                  d={frontlinePath}
                  fill="none"
                  stroke={isClosedPocket ? '#7A1F2B' : '#0B0B0B'}
                  strokeWidth="2.8"
                  strokeDasharray="10 6"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Unit Movement Trail Vectors */}
            {showTrails &&
              unitSnapshots.map(({ unit, trailPath }) => {
                if (!trailPath) return null;
                const isPrimary = unit.side === 'primary';
                const isSelected = unit.id === selectedUnitId;
                const color = isPrimary ? '#3D6EF2' : '#7A1F2B';
                return (
                  <path
                    key={`trail-${unit.id}`}
                    d={trailPath}
                    fill="none"
                    stroke={color}
                    strokeWidth={isSelected ? 3.2 : 2.1}
                    strokeOpacity={isSelected ? 0.92 : 0.56}
                    strokeDasharray="6 4"
                    markerEnd={`url(#arrow-${isPrimary ? 'primary' : 'secondary'}-${replay.battleId})`}
                  />
                );
              })}

            {/* Clickable NATO-Style Animated Unit Tokens */}
            {unitSnapshots.map(({ unit, sx, sy, heading }) => {
              const isPrimary = unit.side === 'primary';
              const color = isPrimary ? '#3D6EF2' : '#7A1F2B';
              const isSelected = unit.id === selectedUnitId;

              return (
                <g
                  key={unit.id}
                  transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)})`}
                  onClick={() => setSelectedUnitId(unit.id)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${unit.label}: ${unit.objective}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedUnitId(unit.id);
                    }
                  }}
                >
                  {/* Selection halo */}
                  {isSelected && (
                    <rect
                      x="-23"
                      y="-16"
                      width="46"
                      height="32"
                      fill="none"
                      stroke={color}
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                    />
                  )}

                  {/* Subtle heading tick */}
                  {progress > 0.02 && progress < 0.98 && (
                    <g transform={`rotate(${heading.toFixed(1)})`}>
                      <polygon points="22,0 16,-3.5 16,3.5" fill={color} fillOpacity="0.8" />
                    </g>
                  )}

                  {/* Echelon label above token */}
                  <text
                    x="0"
                    y="-16"
                    textAnchor="middle"
                    fill={color}
                    fontSize="8"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    letterSpacing="0.8"
                  >
                    {getEchelonMark(unit.echelon)}
                  </text>

                  {/* NATO rectangular marker */}
                  <rect
                    x="-17"
                    y="-11"
                    width="34"
                    height="22"
                    fill={isSelected ? color : '#FFFFFF'}
                    stroke={color}
                    strokeWidth="2"
                  />
                  <UnitSymbolGlyph role={unit.role} color={isSelected ? '#FFFFFF' : color} />

                  {/* Unit code label below */}
                  {showLabels && (
                    <text
                      x="0"
                      y="24"
                      textAnchor="middle"
                      fill="#0B0B0B"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      style={{ paintOrder: 'stroke', stroke: '#FAFBF9', strokeWidth: 3.5 }}
                    >
                      {unit.code}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Bottom-right scale bar inside SVG */}
            <g transform={`translate(${CHART_W - 148}, ${CHART_H - 28})`}>
              <line x1="0" y1="0" x2="100" y2="0" stroke="#0B0B0B" strokeWidth="1.5" />
              <line x1="0" y1="-5" x2="0" y2="3" stroke="#0B0B0B" strokeWidth="1.5" />
              <line x1="100" y1="-5" x2="100" y2="3" stroke="#0B0B0B" strokeWidth="1.5" />
              <text
                x="50"
                y="13"
                textAnchor="middle"
                fill="#0B0B0B"
                fontSize="9.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
                letterSpacing="0.8"
              >
                {replay.gridScaleLabel}
              </text>
            </g>
          </svg>

          {/* Compact Legend Overlay — pinned inside the SVG viewport only */}
          <div className="absolute bottom-2.5 left-3 flex flex-wrap items-center gap-3 px-2.5 py-1.5 bg-[#FFFFFF]/94 border border-[#0B0B0B]/25 text-[10px] uppercase tracking-[0.1em] font-journal-sans pointer-events-none">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#3D6EF2] inline-block" />
              <span>{replay.sides.primaryShort}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#7A1F2B] inline-block" />
              <span>{replay.sides.secondaryShort}</span>
            </span>
            <span className="hidden sm:inline text-[#666666]">{replay.terrainLabel}</span>
          </div>
          </div>

          {/* Active Milestone Caption — cleanly below the SVG viewport */}
          {activeMilestone && (
            <div className="border-t border-[#0B0B0B] bg-[#FFFFFF] px-4 py-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2.5 min-w-0">
                <span className="font-journal-sans text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold tabular-nums shrink-0">
                  {activeMilestone.dateLabel}
                </span>
                <span className="font-journal-display text-lg text-[#000000] leading-none">
                  {activeMilestone.title}
                </span>
              </div>
              <p className="font-journal-sans text-[12px] text-[#444444] leading-snug max-w-2xl">
                {activeMilestone.summary}
              </p>
            </div>
          )}
        </div>

        {/* Expanded Mode Right Inspector Sidebar */}
        {isExpanded && (
          <aside className="lg:col-span-3 bg-[#FFFFFF] p-5 flex flex-col gap-5">
            <div>
              <p className="font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Formations On Chart
              </p>
              <div className="mt-2.5 space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                {replay.units.map((u) => {
                  const active = u.id === selectedUnitId;
                  const isPrimary = u.side === 'primary';
                  return (
                    <button
                      key={u.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setSelectedUnitId(u.id)}
                      className={`w-full text-left px-3 py-2 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                          : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/15 hover:border-[#0B0B0B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.12em]">
                        <span
                          className={`font-semibold ${
                            active
                              ? isPrimary
                                ? 'text-[#80A6FF]'
                                : 'text-[#F29AA4]'
                              : isPrimary
                              ? 'text-[#3D6EF2]'
                              : 'text-[#7A1F2B]'
                          }`}
                        >
                          {u.code}
                        </span>
                        <span className={active ? 'text-[#CCCCCC]' : 'text-[#666666]'}>
                          {u.echelon}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] font-medium leading-snug truncate">
                        {u.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedSnapshot && (
              <div className="border-t border-[#0B0B0B] pt-4 space-y-2.5">
                <UnitDetailBlock unit={selectedSnapshot.unit} action={selectedSnapshot.pos.action} />
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Inline Compact Selected Unit Strip */}
      {!isExpanded && selectedSnapshot && (
        <div className="border-t border-[#0B0B0B]/15 bg-[#F6F8FC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span
              className={`px-1.5 py-0.5 text-[10px] uppercase tracking-[0.12em] font-semibold text-[#FFFFFF] ${
                selectedSnapshot.unit.side === 'primary' ? 'bg-[#3D6EF2]' : 'bg-[#7A1F2B]'
              }`}
            >
              {selectedSnapshot.unit.code}
            </span>
            <span className="font-semibold text-[#0B0B0B]">{selectedSnapshot.unit.label}</span>
            {selectedSnapshot.pos.action && (
              <span className="text-[#444444] truncate">— {selectedSnapshot.pos.action}</span>
            )}
          </div>
          {selectedSnapshot.unit.commander && (
            <span className="font-journal-sans text-[11px] text-[#555555] shrink-0">
              {selectedSnapshot.unit.commander}
            </span>
          )}
        </div>
      )}

      {/* Playback Transport Bar & Scrubber */}
      <div className="border-t border-[#0B0B0B] bg-[#FFFFFF] px-4 py-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={handlePlayToggle}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[11px] uppercase tracking-[0.14em] font-semibold rounded-none transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : progress >= 0.995 ? 'Replay' : 'Play'}</span>
          </button>

          <button
            type="button"
            data-uiverse-raw="true"
            onClick={handleReset}
            aria-label="Reset replay"
            className="inline-flex items-center justify-center w-9 h-9 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F2F4F8] rounded-none cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Range Scrubber */}
          <div className="flex-1 min-w-[160px] flex items-center gap-2.5">
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(progress * 1000)}
              onChange={(e) => {
                setIsPlaying(false);
                setProgress(Number(e.target.value) / 1000);
              }}
              aria-label="Tactical replay timeline scrubber"
              className="w-full accent-[#3D6EF2] cursor-pointer"
            />
          </div>

          {/* Speed Selector */}
          <div className="flex items-center border border-[#0B0B0B]">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                data-uiverse-raw="true"
                onClick={() => setSpeed(s)}
                className={`px-2 py-1.5 text-[10px] font-semibold tabular-nums cursor-pointer transition-colors ${
                  speed === s
                    ? 'bg-[#3D6EF2] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F2F4F8]'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>

        {/* Clickable Milestone Timeline Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {replay.milestones.map((m, idx) => {
            const active = idx === activeMilestoneIndex;
            return (
              <button
                key={`${m.dateLabel}-${idx}`}
                type="button"
                data-uiverse-raw="true"
                onClick={() => handleJumpMilestone(m.t, m.phaseIndex)}
                className={`text-left px-2.5 py-1.5 border transition-colors cursor-pointer min-w-0 ${
                  active
                    ? 'bg-[#F6F8FC] border-[#3D6EF2] text-[#0B0B0B]'
                    : 'bg-[#FFFFFF] border-[#0B0B0B]/15 text-[#555555] hover:border-[#0B0B0B]'
                }`}
              >
                <div className="text-[9.5px] uppercase tracking-[0.12em] font-semibold text-[#3D6EF2] truncate tabular-nums">
                  {m.dateLabel}
                </div>
                <div className="text-[11px] font-medium truncate">{m.title}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (isExpanded) {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#0B0B0B]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label={`Fullscreen tactical replay for ${replay.title}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) onToggleExpand?.();
        }}
      >
        {body}
      </div>
    );
  }

  return body;
}

function UnitDetailBlock({ unit, action }: { unit: TacticalUnitToken; action?: string }) {
  const isPrimary = unit.side === 'primary';
  return (
    <div className="space-y-2.5 font-journal-sans">
      <div className="flex items-center gap-2">
        <span
          className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] font-semibold text-[#FFFFFF] ${
            isPrimary ? 'bg-[#3D6EF2]' : 'bg-[#7A1F2B]'
          }`}
        >
          {unit.code}
        </span>
        <span className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
          {unit.echelon} · {unit.role}
        </span>
      </div>
      <h4 className="font-journal-display text-2xl leading-tight text-[#000000]">{unit.label}</h4>
      {unit.commander && (
        <p className="text-[12px] text-[#333333]">
          <span className="uppercase tracking-[0.1em] text-[10px] text-[#666666] block">
            Commander
          </span>
          {unit.commander}
        </p>
      )}
      <p className="text-[12px] text-[#333333]">
        <span className="uppercase tracking-[0.1em] text-[10px] text-[#666666] block">
          Composition
        </span>
        {unit.strengthNote}
      </p>
      <p className="text-[12px] text-[#333333]">
        <span className="uppercase tracking-[0.1em] text-[10px] text-[#666666] block">
          Objective
        </span>
        {unit.objective}
      </p>
      {action && (
        <div className="p-2.5 bg-[#F6F8FC] border-l-2 border-[#3D6EF2] text-[12px] text-[#0B0B0B]">
          <span className="block text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
            Current Status
          </span>
          {action}
        </div>
      )}
    </div>
  );
}
