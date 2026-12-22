import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Box,
  Compass,
  Eye,
  Layers,
  Map as MapIcon,
  RotateCw,
  X,
} from 'lucide-react';
import {
  WING_OVERVIEW_MARKERS,
  computeArchitecturalOverview,
  type WingOverviewMarker,
} from '../../utils/museumNavigation';
import {
  FloorplanMaquette3D,
  type FloorplanWingJumpMode,
  type MaquetteCameraPreset,
} from './FloorplanMaquette3D';
import { detectSoftwareWebGL } from './R3FRotundaScene';
import type { MuseumGallery } from '../../data/types';

interface RotundaFloorplanModalProps {
  isOpen: boolean;
  galleries: MuseumGallery[];
  activeGalleryId: string;
  webglSupported?: boolean;
  onSelectGallery: (galleryId: string) => void;
  onEnterSpatialWing?: (wingMode: FloorplanWingJumpMode) => void;
  onNavigateWing: (route: string) => void;
  onClose: () => void;
}

export function RotundaFloorplanModal({
  isOpen,
  galleries,
  activeGalleryId,
  webglSupported = true,
  onSelectGallery,
  onEnterSpatialWing,
  onNavigateWing,
  onClose,
}: RotundaFloorplanModalProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const [planMode, setPlanMode] = useState<'3d' | '2d'>(
    webglSupported && !isSoftwareGl ? '3d' : '2d'
  );
  const [maquetteWebglFailed, setMaquetteWebglFailed] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<MaquetteCameraPreset>('axonometric');
  const [autoRotate, setAutoRotate] = useState(false);
  const [hoveredGalleryId, setHoveredGalleryId] = useState<string | null>(null);
  const [hoveredWingMode, setHoveredWingMode] = useState<WingOverviewMarker['mode'] | null>(null);

  const overviewStations = useMemo(
    () => computeArchitecturalOverview(galleries),
    [galleries]
  );

  useEffect(() => {
    if (!webglSupported && planMode === '3d') {
      setPlanMode('2d');
    }
  }, [webglSupported, planMode]);

  useEffect(() => {
    if (!isOpen) {
      setHoveredGalleryId(null);
      setHoveredWingMode(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '2') {
        setPlanMode('2d');
      } else if (e.key === '3' && webglSupported && !maquetteWebglFailed) {
        setPlanMode('3d');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, webglSupported, maquetteWebglFailed]);

  const effectiveMode: '3d' | '2d' =
    planMode === '3d' && webglSupported && !maquetteWebglFailed ? '3d' : '2d';

  const spiralPath = useMemo(() => {
    if (overviewStations.length === 0) return '';
    return overviewStations
      .map((st, idx) => `${idx === 0 ? 'M' : 'L'} ${st.svgX} ${st.svgY}`)
      .join(' ');
  }, [overviewStations]);

  const focusedStation =
    overviewStations.find((st) => st.galleryId === (hoveredGalleryId ?? activeGalleryId)) ??
    overviewStations[0];

  const focusedWing = hoveredWingMode
    ? WING_OVERVIEW_MARKERS.find((w) => w.mode === hoveredWingMode) ?? null
    : null;

  const handleJumpGallery = (galleryId: string) => {
    onSelectGallery(galleryId);
    onClose();
  };

  const handleJumpWing = (wing: WingOverviewMarker) => {
    onClose();
    if (onEnterSpatialWing) {
      onEnterSpatialWing(wing.mode);
    } else {
      onNavigateWing(wing.route);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Interactive 2D and 3D architectural rotunda floorplan"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-[#0B0B0B]/60 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 1, scale: 1, y: 0 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: 6 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="w-full max-w-6xl max-h-[92vh] overflow-y-auto journal-scrollbar bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] rounded-none shadow-[0_24px_70px_rgba(11,11,11,0.22)] p-4 sm:p-7 my-auto"
          >
            {/* Header & 2D / 3D Switch */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#0B0B0B]">
              <div className="min-w-0">
                <p className="font-journal-sans text-[10px] sm:text-[10.5px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
                  Architectural Sanctuary Overview · Helical Rotunda &amp; Spatial Wings
                </p>
                <h2 className="font-journal-display text-2xl sm:text-[34px] text-[#0B0B0B] leading-[1.08] mt-1">
                  Interactive 2D / 3D Museum Floorplan
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* 3D Model vs 2D Blueprint Toggle */}
                <div
                  role="group"
                  aria-label="Floorplan projection mode"
                  className="inline-flex items-center bg-[#FFFFFF] border border-[#0B0B0B] rounded-none divide-x divide-[#0B0B0B]"
                >
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    disabled={!webglSupported || maquetteWebglFailed}
                    onClick={() => setPlanMode('3d')}
                    aria-pressed={effectiveMode === '3d'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-journal-sans text-[10.5px] uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-40 ${
                      effectiveMode === '3d'
                        ? 'bg-[#0B0B0B] text-[#FFFFFF] font-semibold'
                        : 'bg-[#FFFFFF] text-[#444444] hover:text-[#0B0B0B] hover:bg-[#FAF9F7]'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>3D Model</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setPlanMode('2d')}
                    aria-pressed={effectiveMode === '2d'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-journal-sans text-[10.5px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                      effectiveMode === '2d'
                        ? 'bg-[#0B0B0B] text-[#FFFFFF] font-semibold'
                        : 'bg-[#FFFFFF] text-[#444444] hover:text-[#0B0B0B] hover:bg-[#FAF9F7]'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>2D Blueprint</span>
                  </button>
                </div>

                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={onClose}
                  aria-label="Close floorplan"
                  className="p-2 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
              {/* Left: Dynamic 3D Cutaway Maquette OR 2D Architectural Schematic + Live Preview */}
              <div className="lg:col-span-7 min-w-0 space-y-3">
                {effectiveMode === '3d' ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF9F7] border border-[#0B0B0B] px-3 py-2 text-[#0B0B0B]">
                      <div className="flex items-center gap-1.5 font-journal-sans text-[10px] uppercase tracking-[0.14em] font-medium">
                        <Layers className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                        <span>Cutaway Helical Maquette · Click any beacon to jump</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => setCameraPreset('axonometric')}
                          className={`px-2 py-1 rounded-none font-journal-sans text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
                            cameraPreset === 'axonometric'
                              ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] font-semibold'
                              : 'bg-[#FFFFFF] border-[#0B0B0B]/30 text-[#0B0B0B] hover:border-[#0B0B0B]'
                          }`}
                        >
                          Axonometric
                        </button>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => setCameraPreset('top')}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-none font-journal-sans text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
                            cameraPreset === 'top'
                              ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] font-semibold'
                              : 'bg-[#FFFFFF] border-[#0B0B0B]/30 text-[#0B0B0B] hover:border-[#0B0B0B]'
                          }`}
                        >
                          <Eye className="w-3 h-3" aria-hidden="true" />
                          <span>Plan View</span>
                        </button>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => setAutoRotate((r) => !r)}
                          aria-pressed={autoRotate}
                          title="Toggle slow turntable rotation"
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-none font-journal-sans text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
                            autoRotate
                              ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2] font-semibold'
                              : 'bg-[#FFFFFF] border-[#0B0B0B]/30 text-[#0B0B0B] hover:border-[#0B0B0B]'
                          }`}
                        >
                          <RotateCw className="w-3 h-3" aria-hidden="true" />
                          <span className="hidden sm:inline">Orbit</span>
                        </button>
                      </div>
                    </div>

                    <FloorplanMaquette3D
                      stations={overviewStations}
                      activeGalleryId={activeGalleryId}
                      hoveredGalleryId={hoveredGalleryId}
                      hoveredWingMode={hoveredWingMode}
                      cameraPreset={cameraPreset}
                      autoRotate={autoRotate}
                      onHoverGallery={setHoveredGalleryId}
                      onSelectGallery={handleJumpGallery}
                      onHoverWing={setHoveredWingMode}
                      onSelectWing={(wingMode, route) => {
                        onClose();
                        if (onEnterSpatialWing) {
                          onEnterSpatialWing(wingMode);
                        } else {
                          onNavigateWing(route);
                        }
                      }}
                      onWebGLError={() => {
                        setMaquetteWebglFailed(true);
                        setPlanMode('2d');
                      }}
                    />
                  </div>
                ) : (
                  <div
                    className="bg-[#FFFFFF] border border-[#0B0B0B] p-3.5 sm:p-5"
                    data-testid="floorplan-2d-blueprint"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#0B0B0B] font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#555555]">
                      <span className="text-[#3D6EF2] font-semibold">Top-Down Architectural Plan · Scale 1:200</span>
                      <span className="tabular-nums">310° Continuous Spiral</span>
                    </div>
                    <svg
                      viewBox="0 0 360 360"
                      className="w-full max-w-[380px] mx-auto h-auto block select-none"
                      role="img"
                      aria-label="Interactive 2D spiral floorplan of the fifteen galleries, WWI and WWII battle vestibules, and three spatial wings surrounding the central Baobab oculus"
                    >
                      {/* Outer Reflecting Basin & Colonnade Perimeter */}
                      <circle
                        cx="180"
                        cy="180"
                        r="146"
                        fill="#F6F8FC"
                        stroke="#3D6EF2"
                        strokeOpacity="0.35"
                        strokeDasharray="3 4"
                      />
                      <circle
                        cx="180"
                        cy="180"
                        r="130"
                        fill="#FFFFFF"
                        stroke="#0B0B0B"
                        strokeWidth="1.25"
                      />
                      <circle
                        cx="180"
                        cy="180"
                        r="98"
                        fill="none"
                        stroke="#0B0B0B"
                        strokeOpacity="0.18"
                        strokeDasharray="2 3"
                      />

                      {/* South Entrance Causeway Portal */}
                      <rect
                        x="164"
                        y="306"
                        width="32"
                        height="38"
                        fill="#FAF9F7"
                        stroke="#0B0B0B"
                        strokeWidth="1"
                      />
                      <text
                        x="180"
                        y="353"
                        textAnchor="middle"
                        fill="#0B0B0B"
                        fontSize="7.5"
                        fontWeight="600"
                        letterSpacing="1.6"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        SOUTH ENTRY
                      </text>

                      {/* Inner Amphitheatre Tiers & Central Baobab Oculus Core */}
                      <circle
                        cx="180"
                        cy="180"
                        r="54"
                        fill="#FAF9F7"
                        stroke="#0B0B0B"
                        strokeOpacity="0.4"
                      />
                      <circle
                        cx="180"
                        cy="180"
                        r="30"
                        fill="#FFFFFF"
                        stroke="#0B0B0B"
                        strokeWidth="1.4"
                      />
                      <text
                        x="180"
                        y="177"
                        textAnchor="middle"
                        fill="#0B0B0B"
                        fontSize="8.2"
                        fontWeight="700"
                        letterSpacing="0.8"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        BAOBAB
                      </text>
                      <text
                        x="180"
                        y="189"
                        textAnchor="middle"
                        fill="#3D6EF2"
                        fontSize="7.2"
                        fontWeight="600"
                        letterSpacing="0.8"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        OCULUS
                      </text>

                      {/* 5 Adjoining Architectural Wing & Battle Vestibule Corridors */}
                      {WING_OVERVIEW_MARKERS.map((wing) => {
                        const isHovered = hoveredWingMode === wing.mode;
                        const innerX = 180 + Math.cos(wing.angleRad) * 126;
                        const innerY = 180 + Math.sin(wing.angleRad) * 126;
                        return (
                          <g
                            key={wing.mode}
                            role="button"
                            tabIndex={0}
                            aria-label={`Enter ${wing.title}`}
                            onMouseEnter={() => setHoveredWingMode(wing.mode)}
                            onMouseLeave={() => setHoveredWingMode(null)}
                            onFocus={() => setHoveredWingMode(wing.mode)}
                            onBlur={() => setHoveredWingMode(null)}
                            onClick={() => handleJumpWing(wing)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleJumpWing(wing);
                              }
                            }}
                            className="cursor-pointer outline-none"
                          >
                            <line
                              x1={innerX}
                              y1={innerY}
                              x2={wing.svgX}
                              y2={wing.svgY}
                              stroke={isHovered ? '#3D6EF2' : '#0B0B0B'}
                              strokeOpacity={isHovered ? 1 : 0.45}
                              strokeWidth={isHovered ? 1.8 : 1.1}
                              strokeDasharray="2 2"
                            />
                            <rect
                              x={wing.svgX - 28}
                              y={wing.svgY - 10}
                              width="56"
                              height="20"
                              fill={isHovered ? '#3D6EF2' : '#FFFFFF'}
                              stroke={isHovered ? '#3D6EF2' : '#0B0B0B'}
                              strokeWidth="1.1"
                            />
                            <text
                              x={wing.svgX}
                              y={wing.svgY + 3}
                              textAnchor="middle"
                              fill={isHovered ? '#FFFFFF' : '#0B0B0B'}
                              fontSize="6.8"
                              fontWeight="600"
                              letterSpacing="0.5"
                              fontFamily="Inter, system-ui, sans-serif"
                            >
                              {wing.shortLabel.toUpperCase()}
                            </text>
                          </g>
                        );
                      })}

                      {/* Continuous Ascending Spiral Path */}
                      <path
                        d={spiralPath}
                        fill="none"
                        stroke="#3D6EF2"
                        strokeWidth="2"
                        strokeOpacity="0.72"
                      />

                      {/* 15 Interactive Gallery Nodes */}
                      {overviewStations.map((st) => {
                        const isActive = st.galleryId === activeGalleryId;
                        const isHovered = st.galleryId === hoveredGalleryId;
                        return (
                          <g
                            key={st.galleryId}
                            role="button"
                            tabIndex={0}
                            aria-label={`Jump to Gallery ${st.number}: ${st.title}`}
                            onMouseEnter={() => setHoveredGalleryId(st.galleryId)}
                            onMouseLeave={() => setHoveredGalleryId(null)}
                            onFocus={() => setHoveredGalleryId(st.galleryId)}
                            onBlur={() => setHoveredGalleryId(null)}
                            onClick={() => handleJumpGallery(st.galleryId)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleJumpGallery(st.galleryId);
                              }
                            }}
                            className="cursor-pointer outline-none"
                          >
                            {(isActive || isHovered) && (
                              <circle
                                cx={st.svgX}
                                cy={st.svgY}
                                r="16"
                                fill="#3D6EF2"
                                fillOpacity="0.14"
                                stroke="#3D6EF2"
                                strokeWidth="1"
                              />
                            )}
                            <circle
                              cx={st.svgX}
                              cy={st.svgY}
                              r={isActive ? 11.5 : isHovered ? 11 : 9.5}
                              fill={
                                isActive
                                  ? '#3D6EF2'
                                  : isHovered
                                  ? '#0B0B0B'
                                  : '#FFFFFF'
                              }
                              stroke={isActive ? '#3D6EF2' : '#0B0B0B'}
                              strokeWidth="1.25"
                            />
                            <text
                              x={st.svgX}
                              y={st.svgY + 3.2}
                              textAnchor="middle"
                              fill={isActive || isHovered ? '#FFFFFF' : '#0B0B0B'}
                              fontSize="8"
                              fontWeight="700"
                              fontFamily="Inter, system-ui, sans-serif"
                            >
                              {st.number}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                )}

                {/* Live Architectural Station / Wing Spotlight Inspector */}
                <div className="bg-[#FAF9F7] border border-[#0B0B0B] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  {focusedWing ? (
                    <>
                      <div className="min-w-0">
                        <p className="font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                          Adjoining Spatial Wing · Perimeter Portal
                        </p>
                        <p className="font-journal-display text-xl text-[#0B0B0B] leading-snug mt-0.5">
                          {focusedWing.title}
                        </p>
                        <p className="font-archival-serif text-[14px] text-[#333333] mt-0.5">{focusedWing.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => handleJumpWing(focusedWing)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-semibold shrink-0 cursor-pointer transition-colors"
                      >
                        <span>Enter Wing</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  ) : focusedStation ? (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold tabular-nums">
                          Gallery {focusedStation.number} · {focusedStation.periodLabel} · Ramp{' '}
                          {focusedStation.ascentPercent}% ({focusedStation.elevationMeters.toFixed(1)}m) ·{' '}
                          {focusedStation.artefactCount} Objects
                        </p>
                        <p className="font-journal-display text-xl text-[#0B0B0B] leading-snug mt-0.5">
                          {focusedStation.title}
                        </p>
                        <p className="font-archival-serif text-[14px] text-[#333333] mt-0.5 line-clamp-2">
                          {focusedStation.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => handleJumpGallery(focusedStation.galleryId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-semibold shrink-0 cursor-pointer transition-colors"
                      >
                        <span>Jump to Gallery {focusedStation.number}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Right: Synchronized 15-Gallery Directory & Adjoining Wings */}
              <div className="lg:col-span-5 min-w-0 space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-2">
                    <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                      Ascending Helical Directory (01–{String(overviewStations.length).padStart(2, '0')})
                    </p>
                    <span className="font-journal-sans text-[10px] text-[#555555] uppercase tracking-[0.1em]">
                      Keys: 3 / 2 / Esc
                    </span>
                  </div>
                  <div className="max-h-[290px] sm:max-h-[330px] overflow-y-auto journal-scrollbar divide-y divide-[#0B0B0B]/15 border border-[#0B0B0B] bg-[#FFFFFF]">
                    {overviewStations.map((st) => {
                      const isActive = st.galleryId === activeGalleryId;
                      const isHovered = st.galleryId === hoveredGalleryId;
                      return (
                        <button
                          key={st.galleryId}
                          type="button"
                          data-uiverse-raw="true"
                          onMouseEnter={() => setHoveredGalleryId(st.galleryId)}
                          onMouseLeave={() => setHoveredGalleryId(null)}
                          onFocus={() => setHoveredGalleryId(st.galleryId)}
                          onBlur={() => setHoveredGalleryId(null)}
                          onClick={() => handleJumpGallery(st.galleryId)}
                          className={`w-full text-left py-2.5 px-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                              : isHovered
                              ? 'bg-[#F6F8FC] text-[#0B0B0B]'
                              : 'bg-[#FFFFFF] hover:bg-[#FAF9F7] text-[#0B0B0B]'
                          }`}
                        >
                          <div className="flex items-baseline gap-2.5 min-w-0">
                            <span
                              className={`font-journal-sans text-[11px] shrink-0 tabular-nums font-semibold ${
                                isActive ? 'text-[#8CB0FF]' : 'text-[#3D6EF2]'
                              }`}
                            >
                              {st.number}
                            </span>
                            <div className="min-w-0">
                              <div className="font-journal-display text-[15.5px] truncate">
                                {st.title}
                              </div>
                              <div
                                className={`font-journal-sans text-[10px] truncate tabular-nums ${
                                  isActive ? 'text-[#FFFFFF]/70' : 'text-[#555555]'
                                }`}
                              >
                                {st.artefactCount} Archival Objects · Ramp {st.ascentPercent}%
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`font-journal-sans text-[10px] tabular-nums ${
                                isActive ? 'text-[#8CB0FF]' : 'text-[#555555]'
                              }`}
                            >
                              {st.periodLabel}
                            </div>
                            <div
                              className={`font-journal-sans text-[9.5px] tabular-nums ${
                                isActive ? 'text-[#FFFFFF]/65' : 'text-[#777777]'
                              }`}
                            >
                              +{st.elevationMeters.toFixed(1)}m
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Battle Vestibules & Adjoining Architectural Wings */}
                <div className="space-y-3">
                  <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Battle Vestibules &amp; Adjoining Spatial Wings</span>
                  </p>

                  {/* 2 Dedicated WWI & WWII Battles Vestibules */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {WING_OVERVIEW_MARKERS.filter(
                      (w) => w.mode === 'vestibule_ww1' || w.mode === 'vestibule_ww2'
                    ).map((wing) => {
                      const isWingHover = hoveredWingMode === wing.mode;
                      return (
                        <button
                          key={wing.mode}
                          type="button"
                          data-uiverse-raw="true"
                          onMouseEnter={() => setHoveredWingMode(wing.mode)}
                          onMouseLeave={() => setHoveredWingMode(null)}
                          onClick={() => handleJumpWing(wing)}
                          aria-label={`${onEnterSpatialWing ? 'Step into 3D' : 'Open'} ${wing.title}`}
                          className={`text-left p-2.5 rounded-none border transition-colors cursor-pointer flex flex-col justify-between ${
                            isWingHover
                              ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                              : 'bg-[#FAF9F7] text-[#0B0B0B] border-[#0B0B0B]'
                          }`}
                        >
                          <div className="font-journal-display text-[15px] flex items-center justify-between gap-1">
                            <span>{wing.shortLabel}</span>
                            <ArrowRight
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isWingHover ? 'text-[#8CB0FF]' : 'text-[#3D6EF2]'
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                          <div
                            className={`font-journal-sans text-[10px] mt-1 leading-snug line-clamp-1 ${
                              isWingHover ? 'text-[#FFFFFF]/80' : 'text-[#555555]'
                            }`}
                          >
                            {wing.mode === 'vestibule_ww1'
                              ? 'Vestibule → 9 WWI Battles'
                              : 'Vestibule → 8 WWII Battles'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* 4 Adjoining Thematic Wings (balanced 2x2 grid) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {WING_OVERVIEW_MARKERS.filter(
                      (w) => w.mode !== 'vestibule_ww1' && w.mode !== 'vestibule_ww2'
                    ).map((wing) => {
                      const isWingHover = hoveredWingMode === wing.mode;
                      return (
                        <div
                          key={wing.mode}
                          onMouseEnter={() => setHoveredWingMode(wing.mode)}
                          onMouseLeave={() => setHoveredWingMode(null)}
                          className={`border border-[#0B0B0B] rounded-none transition-colors flex flex-col justify-between ${
                            isWingHover
                              ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                              : 'bg-[#FFFFFF] text-[#0B0B0B]'
                          }`}
                        >
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => handleJumpWing(wing)}
                            aria-label={`${onEnterSpatialWing ? 'Step into 3D' : 'Open'} ${wing.title}`}
                            className="text-left p-2.5 cursor-pointer flex-1"
                          >
                            <div className="font-journal-display text-[15px] flex items-center justify-between gap-1">
                              <span>{wing.shortLabel}</span>
                              <ArrowRight
                                className={`w-3 h-3 shrink-0 ${
                                  isWingHover ? 'text-[#8CB0FF]' : 'text-[#3D6EF2]'
                                }`}
                                aria-hidden="true"
                              />
                            </div>
                            <div
                              className={`font-journal-sans text-[10px] mt-1 leading-snug ${
                                isWingHover ? 'text-[#FFFFFF]/75' : 'text-[#555555]'
                              }`}
                            >
                              {onEnterSpatialWing ? 'Step into 3D Wing' : 'Open Wing Archive'}
                            </div>
                          </button>
                          {onEnterSpatialWing && (
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => {
                                onClose();
                                onNavigateWing(wing.route);
                              }}
                              aria-label={`Open ${wing.shortLabel} full page`}
                              className={`w-full text-left px-2.5 py-1.5 border-t font-journal-sans text-[9.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                                isWingHover
                                  ? 'border-[#FFFFFF]/20 text-[#8CB0FF] hover:text-[#FFFFFF]'
                                  : 'border-[#0B0B0B]/20 text-[#3D6EF2] hover:text-[#0B0B0B]'
                              }`}
                            >
                              Open Full Page →
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
