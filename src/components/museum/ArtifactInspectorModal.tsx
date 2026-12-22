import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Move,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ArtefactRecord, BattleRecord, Model3DType } from '../../data/types';
import { getArtefactMetallurgy, sumElementPercentages } from '../../data/metallurgyData';
import { ARTEFACT_FORENSICS } from '../../data/featuredExhibition';
import { getRelicHotspots, type RelicAnatomicalHotspot } from '../../data/relicHotspots';
import { CURATORIAL_MEDIA } from '../../data/media';
import { useMuseumExperience } from '../../context/MuseumExperienceContext';
import { getRelicCollectStatus } from '../../utils/collectibles';
import { applyForensicEvidenceFilter, buildCompositeArtefact } from './artefactBuilders';
import { detectSoftwareWebGL } from './R3FRotundaScene';
import { PrimarySourceArtifactDeck } from '../dossier/ArchivalPrimarySources';
import { getArtefactPrimarySources } from '../../data/primarySources';
import { MAX_NOTE_LENGTH } from '../../utils/collectionSyncValidation';
import {
  LOUPE_DIAMETER_PX,
  clampPanTarget,
  computeCanvasLoupeCrop,
  computeTextLoupeTransform,
  cycleLoupeZoom,
  formatNavHint,
  type LoupeZoomLevel,
  type NavDragMode,
} from '../../utils/artifactInspector';

type LightingPresetId = 'gallery' | 'brass' | 'forensic';
export type InspectorTabId = 'metallurgy' | 'dossier' | 'notes';

const LIGHTING_PRESETS: Record<
  LightingPresetId,
  {
    label: string;
    bg: string;
    hemiSky: string;
    hemiGround: string;
    hemiInt: number;
    keyColor: string;
    keyInt: number;
    keyPos: [number, number, number];
    fillColor: string;
    fillInt: number;
    fillPos: [number, number, number];
    rimColor: string;
    rimInt: number;
    rimPos: [number, number, number];
  }
> = {
  gallery: {
    label: 'Gallery Studio',
    bg: '#F4F3EF',
    hemiSky: '#FFFFFF',
    hemiGround: '#D6D2C9',
    hemiInt: 1.15,
    keyColor: '#FFFBF2',
    keyInt: 2.35,
    keyPos: [3.2, 4.4, 3.6],
    fillColor: '#DCE5F2',
    fillInt: 0.9,
    fillPos: [-3.5, 2.0, 2.4],
    rimColor: '#C9D8F2',
    rimInt: 1.1,
    rimPos: [-1.8, 2.6, -3.4],
  },
  brass: {
    label: 'Warm Limestone',
    bg: '#ECE7DC',
    hemiSky: '#FFF6E6',
    hemiGround: '#C9BFA9',
    hemiInt: 0.95,
    keyColor: '#FFE8BF',
    keyInt: 2.6,
    keyPos: [3.8, 3.4, 2.0],
    fillColor: '#D8C8AE',
    fillInt: 0.85,
    fillPos: [-2.8, 1.6, 2.8],
    rimColor: '#F2DEC0',
    rimInt: 1.45,
    rimPos: [0.4, 2.8, -3.8],
  },
  forensic: {
    label: 'Forensic Daylight',
    bg: '#EEF2F8',
    hemiSky: '#F5F8FC',
    hemiGround: '#CBD4E1',
    hemiInt: 1.35,
    keyColor: '#FFFFFF',
    keyInt: 2.4,
    keyPos: [2.6, 4.8, 3.8],
    fillColor: '#C7D8EE',
    fillInt: 1.05,
    fillPos: [-3.6, 2.2, 2.4],
    rimColor: '#9FB8E6',
    rimInt: 1.1,
    rimPos: [-1.2, 3.0, -3.2],
  },
};

class InspectorCanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

interface RelicStageProps {
  modelType: Exclude<Model3DType, 'none'>;
  lighting: LightingPresetId;
  navMode: NavDragMode;
  shiftPanActive: boolean;
  autoRotate: boolean;
  showCgiLayer: boolean;
  showHotspots: boolean;
  hotspots: RelicAnatomicalHotspot[];
  activeHotspotId: string | null;
  onSelectHotspot: (id: string) => void;
  onUserDragStart: () => void;
  onCameraChange?: () => void;
  webglCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  pinDomRefs: React.RefObject<Record<string, HTMLButtonElement | null>>;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  resetCounter: number;
  zoomStep: { delta: number; seq: number };
}

function RelicInspectionStage({
  modelType,
  lighting,
  navMode,
  shiftPanActive,
  autoRotate,
  showCgiLayer,
  showHotspots,
  hotspots,
  activeHotspotId,
  onSelectHotspot,
  onUserDragStart,
  onCameraChange,
  webglCanvasRef,
  pinDomRefs,
  controlsRef,
  resetCounter,
  zoomStep,
}: RelicStageProps) {
  const { gl, camera, size } = useThree();
  const pivotRef = useRef<THREE.Group | null>(null);
  const anchorRefs = useRef<Record<string, THREE.Object3D | null>>({});
  const projVecRef = useRef(new THREE.Vector3());
  const lightCfg = LIGHTING_PRESETS[lighting];

  const normalizedRelic = useMemo(() => {
    const maxAniso = gl.capabilities?.getMaxAnisotropy?.() ?? 4;
    const raw = buildCompositeArtefact(modelType, Math.min(8, maxAniso));
    applyForensicEvidenceFilter(raw, 'all', false, 0);
    raw.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(raw);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const targetSpan = 1.68;
    const scale = targetSpan / maxDim;

    raw.scale.setScalar(scale);
    raw.position.set(
      -center.x * scale,
      -box.min.y * scale + 0.14,
      -center.z * scale
    );
    return raw;
  }, [modelType, gl]);

  useEffect(() => {
    applyForensicEvidenceFilter(
      normalizedRelic,
      showCgiLayer ? 'cgi' : 'all',
      false,
      showCgiLayer ? 0.22 : 0
    );
  }, [normalizedRelic, showCgiLayer]);

  useEffect(() => {
    return () => {
      disposeGroup(normalizedRelic);
    };
  }, [normalizedRelic]);

  useEffect(() => {
    camera.position.set(3.65, 2.25, 4.15);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0.44, 0);
      controlsRef.current.update();
    }
    if (pivotRef.current) {
      pivotRef.current.rotation.y = 0;
    }
  }, [resetCounter, modelType, camera, controlsRef]);

  useEffect(() => {
    webglCanvasRef.current = gl.domElement;
    return () => {
      if (webglCanvasRef.current === gl.domElement) {
        webglCanvasRef.current = null;
      }
    };
  }, [gl, webglCanvasRef]);

  useEffect(() => {
    const target = controlsRef.current?.target;
    const offset = target ? camera.position.clone().sub(target) : null;
    if (zoomStep.seq === 0 || !controlsRef.current || !target || !offset) return;
    const currentLen = offset.length();
    const nextLen = THREE.MathUtils.clamp(currentLen * zoomStep.delta, 1.15, 7.6);
    offset.setLength(nextLen);
    camera.position.copy(target).add(offset);
    controlsRef.current.update();
    onCameraChange?.();
  }, [zoomStep, camera, controlsRef, onCameraChange]);

  useFrame((_, delta) => {
    if (autoRotate && pivotRef.current) {
      pivotRef.current.rotation.y += Math.min(delta, 0.05) * 0.42;
    }
    if (showHotspots && hotspots.length > 0) {
      const vec = projVecRef.current;
      for (const pin of hotspots) {
        const el = pinDomRefs.current[pin.id];
        const anchor = anchorRefs.current[pin.id];
        if (!el || !anchor) continue;
        anchor.getWorldPosition(vec);
        vec.project(camera);
        const visible = vec.z >= -1 && vec.z <= 1;
        if (visible) {
          const x = (vec.x * 0.5 + 0.5) * size.width;
          const y = (-vec.y * 0.5 + 0.5) * size.height;
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
        } else {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        }
      }
    }
  });

  return (
    <>
      <color attach="background" args={[lightCfg.bg]} />
      <hemisphereLight args={[lightCfg.hemiSky, lightCfg.hemiGround, lightCfg.hemiInt]} />
      <directionalLight
        color={lightCfg.keyColor}
        intensity={lightCfg.keyInt}
        position={lightCfg.keyPos}
      />
      <directionalLight
        color={lightCfg.fillColor}
        intensity={lightCfg.fillInt}
        position={lightCfg.fillPos}
      />
      <directionalLight
        color={lightCfg.rimColor}
        intensity={lightCfg.rimInt}
        position={lightCfg.rimPos}
      />

      {/* Normalized relic centered on a brushed brass & dark obsidian plinth */}
      <group ref={pivotRef}>
        <primitive object={normalizedRelic} />

        {/* Interactive Anatomical Hotspot Anchor Spheres attached to the rotating relic */}
        {showHotspots &&
          hotspots.map((pin) => {
            const isActive = pin.id === activeHotspotId;
            return (
              <group
                key={pin.id}
                position={pin.position}
                ref={(obj) => {
                  anchorRefs.current[pin.id] = obj;
                }}
              >
                <mesh
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectHotspot(pin.id);
                  }}
                >
                  <sphereGeometry args={[isActive ? 0.042 : 0.03, 16, 16]} />
                  <meshStandardMaterial
                    color={isActive ? '#3D6EF2' : '#0B0B0B'}
                    emissive={isActive ? '#3D6EF2' : '#000000'}
                    emissiveIntensity={isActive ? 0.45 : 0}
                    metalness={0.35}
                    roughness={0.32}
                  />
                </mesh>
              </group>
            );
          })}
      </group>

      {/* Honed Limestone Plinth Disc + Architectural Cobalt & Obsidian Hairline Rings */}
      <group position={[0, -0.02, 0]}>
        <mesh receiveShadow position={[0, -0.08, 0]}>
          <cylinderGeometry args={[1.55, 1.66, 0.16, 48]} />
          <meshStandardMaterial color="#E6E2DA" metalness={0.05} roughness={0.72} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <ringGeometry args={[1.45, 1.49, 64]} />
          <meshStandardMaterial color="#3D6EF2" metalness={0.18} roughness={0.38} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.155, 0]}>
          <ringGeometry args={[1.64, 1.675, 64]} />
          <meshStandardMaterial color="#0B0B0B" metalness={0.2} roughness={0.55} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.162, 0]}>
          <circleGeometry args={[3.8, 48]} />
          <meshStandardMaterial color={lightCfg.bg} roughness={0.96} metalness={0.02} />
        </mesh>
      </group>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan
        screenSpacePanning
        mouseButtons={{
          LEFT:
            navMode === 'pan' || shiftPanActive ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT:
            navMode === 'pan' || shiftPanActive ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN,
        }}
        touches={{
          ONE: navMode === 'pan' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        }}
        onStart={onUserDragStart}
        onChange={() => {
          const ctrl = controlsRef.current;
          if (ctrl) {
            const clamped = clampPanTarget(ctrl.target.x, ctrl.target.y, ctrl.target.z);
            if (
              clamped.x !== ctrl.target.x ||
              clamped.y !== ctrl.target.y ||
              clamped.z !== ctrl.target.z
            ) {
              ctrl.target.set(clamped.x, clamped.y, clamped.z);
            }
          }
          onCameraChange?.();
        }}
        minDistance={1.15}
        maxDistance={7.6}
        maxPolarAngle={Math.PI * 0.49}
        target={[0, 0.48, 0]}
      />
    </>
  );
}

/**
 * Reusable antique-brass circular magnifying glass lens shell with beveled
 * bezel, subtle vernier ticks, optical specular arc, and angled ebony handle.
 */
function BrassLoupeFrame({
  left,
  top,
  zoom,
  diameter = LOUPE_DIAMETER_PX,
  children,
}: {
  left: number;
  top: number;
  zoom: LoupeZoomLevel;
  diameter?: number;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      data-testid="inspector-loupe-lens"
      style={{
        left: `${left}px`,
        top: `${top}px`,
        width: `${diameter}px`,
        height: `${diameter}px`,
      }}
      className="pointer-events-none absolute z-30 select-none"
    >
      {/* Minimal architectural cobalt & obsidian magnifying handle extending down-right */}
      <div
        className="absolute origin-left flex items-center"
        style={{
          left: `${diameter * 0.84}px`,
          top: `${diameter * 0.82}px`,
          transform: 'rotate(42deg)',
        }}
      >
        <div className="w-5 h-3 bg-[#3D6EF2] border border-[#0B0B0B] shadow-sm" />
        <div className="w-14 h-3.5 bg-[#0B0B0B] border border-[#0B0B0B] shadow-[0_8px_20px_rgba(11,11,11,0.22)]" />
      </div>

      {/* Circular optical aperture (0px box-offset for exact magnification center) */}
      <div className="relative w-full h-full rounded-full overflow-hidden bg-[#FFFFFF] ring-2 ring-[#0B0B0B] shadow-[inset_0_0_0_1px_rgba(11,11,11,0.14),0_20px_46px_rgba(11,11,11,0.22)]">
        {children}

        {/* Subtle optical sheen */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.05) 28%, rgba(255,255,255,0) 58%, rgba(11,11,11,0.08) 100%)',
          }}
        />
        {/* Crisp cobalt vernier crosshair ticks */}
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-[1px] h-2.5 bg-[#3D6EF2]/80" />
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-[1px] h-2.5 bg-[#3D6EF2]/80" />
        <div className="absolute left-1.5 top-1/2 -translate-y-1/2 h-[1px] w-2.5 bg-[#3D6EF2]/80" />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 h-[1px] w-2.5 bg-[#3D6EF2]/80" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full border border-[#3D6EF2]/80" />
      </div>

      {/* Sharp obsidian zoom stamp badge */}
      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-none bg-[#0B0B0B] text-[#FFFFFF] shadow-sm font-journal-sans text-[9.5px] font-semibold tabular-nums tracking-[0.1em] whitespace-nowrap">
        {zoom.toFixed(1)}×
      </div>
    </div>
  );
}

export interface ArtifactInspectorModalProps {
  artefact: ArtefactRecord;
  battle?: BattleRecord;
  isSaved?: boolean;
  isSpeaking?: boolean;
  initialTab?: InspectorTabId;
  onToggleSave?: () => void;
  onToggleSpeak?: () => void;
  onOpenBattle?: (battleId: string) => void;
  onClose: () => void;
}

const NOTE_PROMPT_CHIPS = [
  { label: 'Provenance observation', prefix: 'Provenance note: ' },
  { label: 'Design detail', prefix: 'Design detail: ' },
  { label: 'Teaching link', prefix: 'Teaching link: ' },
  { label: 'Follow-up research', prefix: 'Follow-up question: ' },
] as const;

export function ArtifactInspectorModal({
  artefact,
  battle,
  isSaved = false,
  isSpeaking = false,
  initialTab = 'metallurgy',
  onToggleSave,
  onToggleSpeak,
  onOpenBattle,
  onClose,
}: ArtifactInspectorModalProps) {
  const {
    savedArtefactIds,
    savedNotes,
    viewedDossierArtefactIds,
    markArtefactDossierViewed,
    toggleSaveArtefact,
    setArtefactNote,
    flushArtefactNoteSync,
    cloudSyncStatus,
    visitorUser,
  } = useMuseumExperience();

  const [activeTab, setActiveTab] = useState<InspectorTabId>(initialTab);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isReaderExpanded, setIsReaderExpanded] = useState(false);
  const [noteJustSaved, setNoteJustSaved] = useState(false);
  const [lighting, setLighting] = useState<LightingPresetId>('gallery');
  const [navMode, setNavMode] = useState<NavDragMode>('rotate');
  const [shiftPanActive, setShiftPanActive] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showCgiLayer, setShowCgiLayer] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [resetCounter, setResetCounter] = useState(0);
  const [zoomStep, setZoomStep] = useState<{ delta: number; seq: number }>({ delta: 1, seq: 0 });
  const [loupeActive, setLoupeActive] = useState(false);
  const [loupeZoom, setLoupeZoom] = useState<LoupeZoomLevel>(2.4);
  const [activeLoupePane, setActiveLoupePane] = useState<'canvas' | 'text'>('text');
  const [textCursor, setTextCursor] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 220,
    y: 165,
    w: 440,
    h: 500,
  });
  const [textScrollTop, setTextScrollTop] = useState(0);
  const [canvasCursor, setCanvasCursor] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 320,
    y: 240,
    w: 640,
    h: 480,
  });
  const [canvasTick, setCanvasTick] = useState(0);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackImgRef = useRef<HTMLImageElement | null>(null);
  const canvasStageRef = useRef<HTMLDivElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textViewportRef = useRef<HTMLDivElement | null>(null);
  const textScrollRef = useRef<HTMLDivElement | null>(null);
  const pinDomRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const hotspots = useMemo(() => getRelicHotspots(artefact.model3DType), [artefact.model3DType]);
  const activeHotspotIndex = hotspots.findIndex((h) => h.id === activeHotspotId);
  const activeHotspot = activeHotspotIndex >= 0 ? hotspots[activeHotspotIndex] : null;
  const metallurgy = useMemo(
    () => getArtefactMetallurgy(artefact.model3DType),
    [artefact.model3DType]
  );
  const forensics =
    artefact.model3DType !== 'none' ? ARTEFACT_FORENSICS[artefact.model3DType] : null;
  const media = artefact.imageKey ? CURATORIAL_MEDIA[artefact.imageKey] : undefined;
  const collectStatus = getRelicCollectStatus(
    artefact.id,
    viewedDossierArtefactIds,
    savedArtefactIds
  );
  const resolvedSaved = isSaved || collectStatus === 'collected';

  const currentNote = savedNotes[artefact.id] ?? '';
  const hasCuratorNote = currentNote.trim().length > 0;
  const noteCharCount = currentNote.length;

  useEffect(() => {
    setActiveHotspotId(null);
    setNoteJustSaved(false);
  }, [artefact.id]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [artefact.id, initialTab]);

  // Turn off text lens when opening the notes editor so typing is unobstructed
  useEffect(() => {
    if (activeTab === 'notes' && activeLoupePane === 'text') {
      setLoupeActive(false);
    }
  }, [activeTab, activeLoupePane]);

  // Viewing the Archival Dossier tab unlocks this relic for collection
  useEffect(() => {
    if (activeTab === 'dossier') {
      markArtefactDossierViewed(artefact.id);
    }
  }, [activeTab, artefact.id, markArtefactDossierViewed]);

  const handleSaveNoteNow = async () => {
    try {
      await flushArtefactNoteSync(artefact.id);
    } catch {
      /* localStorage persistence already completed */
    }
    setNoteJustSaved(true);
    window.setTimeout(() => setNoteJustSaved(false), 1800);
  };

  const handleInsertPrompt = (prefix: string) => {
    const trimmedEnd = currentNote.trimEnd();
    const next = trimmedEnd ? `${trimmedEnd}\n\n${prefix}` : prefix;
    if (next.length <= MAX_NOTE_LENGTH) {
      setArtefactNote(artefact.id, next);
      setNoteJustSaved(false);
    }
  };

  const handleSelectHotspot = (id: string) => {
    setActiveHotspotId((prev) => (prev === id ? null : id));
    setAutoRotate(false);
  };

  const handleStepHotspot = (delta: number) => {
    if (!hotspots.length) return;
    const base = activeHotspotIndex >= 0 ? activeHotspotIndex : 0;
    const nextIdx = (base + delta + hotspots.length) % hotspots.length;
    setActiveHotspotId(hotspots[nextIdx].id);
    setAutoRotate(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftPanActive(true);
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'l' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setLoupeActive((prev) => !prev);
      } else if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setIsExpanded((prev) => !prev);
      } else if (e.key.toLowerCase() === 'e' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setIsReaderExpanded((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftPanActive(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onClose]);

  // Park the loupe directly over readable left-aligned typography when toggled on
  useEffect(() => {
    if (!loupeActive) return;
    const tv = textViewportRef.current;
    if (tv) {
      const rect = tv.getBoundingClientRect();
      setTextCursor({
        x: Math.round(Math.min(180, rect.width * 0.34)),
        y: activeTab === 'metallurgy' ? 108 : Math.round(Math.min(132, rect.height * 0.28)),
        w: rect.width,
        h: rect.height,
      });
      setTextScrollTop(textScrollRef.current?.scrollTop ?? 0);
    }
    const cv = canvasStageRef.current;
    if (cv) {
      const rect = cv.getBoundingClientRect();
      setCanvasCursor({
        x: Math.round(rect.width * 0.5),
        y: Math.round(rect.height * 0.46),
        w: rect.width,
        h: rect.height,
      });
    }
  }, [loupeActive, activeTab]);

  // Paint magnified crop of the 3D WebGL canvas (or 2D reference plate) into the circular loupe canvas
  useEffect(() => {
    if (!loupeActive || activeLoupePane !== 'canvas') return;
    const dest = loupeCanvasRef.current;
    if (!dest) return;
    const ctx = dest.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const px = Math.round(LOUPE_DIAMETER_PX * dpr);
    if (dest.width !== px || dest.height !== px) {
      dest.width = px;
      dest.height = px;
    }

    const paint = () => {
      ctx.clearRect(0, 0, px, px);
      ctx.fillStyle = LIGHTING_PRESETS[lighting].bg;
      ctx.fillRect(0, 0, px, px);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (artefact.model3DType !== 'none' && webglCanvasRef.current) {
        const src = webglCanvasRef.current;
        const rect = src.getBoundingClientRect();
        const crop = computeCanvasLoupeCrop(
          canvasCursor.x,
          canvasCursor.y,
          rect.width || canvasCursor.w,
          rect.height || canvasCursor.h,
          src.width,
          src.height,
          loupeZoom,
          LOUPE_DIAMETER_PX
        );
        try {
          ctx.drawImage(src, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, px, px);
        } catch {
          /* ignore transient GPU readback errors */
        }
      } else if (fallbackImgRef.current && fallbackImgRef.current.complete) {
        const img = fallbackImgRef.current;
        const stage = canvasStageRef.current;
        if (!stage || img.naturalWidth === 0) return;
        const imgRect = img.getBoundingClientRect();
        const stageRect = stage.getBoundingClientRect();
        const localX = canvasCursor.x - (imgRect.left - stageRect.left);
        const localY = canvasCursor.y - (imgRect.top - stageRect.top);
        const crop = computeCanvasLoupeCrop(
          localX,
          localY,
          imgRect.width,
          imgRect.height,
          img.naturalWidth,
          img.naturalHeight,
          loupeZoom,
          LOUPE_DIAMETER_PX
        );
        ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, px, px);
      }
    };

    paint();
    if (isSoftwareGl || !autoRotate || artefact.model3DType === 'none') return;
    let rafId = 0;
    const loop = () => {
      paint();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    loupeActive,
    activeLoupePane,
    canvasCursor,
    canvasTick,
    loupeZoom,
    autoRotate,
    isSoftwareGl,
    artefact.model3DType,
    lighting,
  ]);

  const handleToggleLoupe = (preferredPane?: 'canvas' | 'text') => {
    setLoupeActive((prev) => {
      const next = !prev;
      if (next) {
        setActiveLoupePane(preferredPane ?? 'text');
      }
      return next;
    });
  };

  const fallbackPlate = (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#F4F3EF]">
      {media ? (
        <img
          ref={fallbackImgRef}
          src={media.src}
          alt={media.alt || artefact.name}
          className="max-h-[65%] max-w-[85%] object-contain rounded-none border border-[#0B0B0B] bg-[#FFFFFF] p-2"
        />
      ) : (
        <div className="w-32 h-32 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] flex items-center justify-center text-[#0B0B0B] font-journal-sans text-[10px] uppercase tracking-[0.16em] font-semibold">
          Archival Plate
        </div>
      )}
      <p className="mt-4 font-journal-sans text-[11px] text-[#555555] max-w-sm leading-relaxed">
        {artefact.model3DType === 'none'
          ? 'This archival holding has no procedural 3D model. Displaying high-resolution reference plate.'
          : 'WebGL preview unavailable on this device. Displaying reference archival plate.'}
      </p>
    </div>
  );

  const renderInlineNotesWorkbench = (idSuffix: string) => {
    const syncLabel = visitorUser
      ? cloudSyncStatus === 'syncing'
        ? 'Syncing…'
        : cloudSyncStatus === 'error'
        ? 'Saved locally'
        : 'Synced'
      : 'Saved locally';

    return (
      <div
        className="p-5 bg-[#FAF9F7] border border-[#0B0B0B] rounded-none space-y-3"
        data-testid="inspector-expanded-notes-panel"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#0B0B0B]/20">
          <p className="font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
            <PenLine className="w-3 h-3" aria-hidden="true" />
            <span>Research Notes &amp; Marginalia</span>
          </p>
          <span
            className={`font-journal-sans text-[10px] tabular-nums ${
              noteCharCount >= MAX_NOTE_LENGTH ? 'text-[#B42318] font-semibold' : 'text-[#555555]'
            }`}
          >
            {noteCharCount} / {MAX_NOTE_LENGTH} · {syncLabel}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {NOTE_PROMPT_CHIPS.map((chip) => (
            <button
              key={`inline-${chip.label}`}
              type="button"
              data-uiverse-raw="true"
              onClick={() => handleInsertPrompt(chip.prefix)}
              className="px-2 py-0.5 rounded-none border border-[#0B0B0B]/25 bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] font-journal-sans text-[9.5px] uppercase tracking-[0.1em] transition-colors cursor-pointer"
            >
              + {chip.label}
            </button>
          ))}
        </div>

        <textarea
          id={`curator-note-${idSuffix}-${artefact.id}`}
          data-testid="inspector-expanded-note-textarea"
          rows={5}
          maxLength={MAX_NOTE_LENGTH}
          value={currentNote}
          onChange={(e) => {
            setArtefactNote(artefact.id, e.target.value);
            setNoteJustSaved(false);
          }}
          placeholder="Record observations, alloy anomalies, provenance cross-references, or follow-up questions..."
          className="w-full rounded-none border border-[#0B0B0B] bg-[#FFFFFF] p-3 font-archival-serif text-[15px] leading-[1.6] text-[#0B0B0B] placeholder-[#777777] focus:outline-none focus:border-[#3D6EF2] resize-y"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={handleSaveNoteNow}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer ${
                noteJustSaved
                  ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                  : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
              }`}
            >
              {noteJustSaved ? (
                <Check className="w-3 h-3" aria-hidden="true" />
              ) : (
                <Save className="w-3 h-3" aria-hidden="true" />
              )}
              <span>{noteJustSaved ? 'Saved' : 'Save Note'}</span>
            </button>
            {currentNote.length > 0 && (
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  setArtefactNote(artefact.id, '');
                  setNoteJustSaved(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none border border-[#0B0B0B]/35 bg-[#FFFFFF] text-[#444444] hover:border-[#0B0B0B] hover:text-[#0B0B0B] font-journal-sans text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => setActiveTab('notes')}
            className="font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#3D6EF2] hover:underline underline-offset-4 cursor-pointer"
          >
            Full Notes Studio →
          </button>
        </div>
      </div>
    );
  };

  const renderAssayAndDossierContent = (keyPrefix: string, expandedLayout = false) => {
    const primarySources = getArtefactPrimarySources(artefact);
    const useDossierGrid = expandedLayout && keyPrefix === 'main';

    if (activeTab === 'metallurgy') {
      if (!metallurgy) {
        const emptyContent = (
          <div className="py-6 space-y-3 border-t border-[#0B0B0B]">
            <p className="font-journal-sans text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
              Material Record
            </p>
            <p className="font-journal-display text-2xl text-[#0B0B0B] leading-snug">
              {artefact.materials}
            </p>
            <p className="font-archival-serif text-[15px] text-[#444444] leading-relaxed">
              Quantitative metallurgical assay is reserved for 3D-scanned metallic relics. Switch to the Archival Dossier tab for full provenance and conservation context.
            </p>
          </div>
        );

        return useDossierGrid ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6">{emptyContent}</div>
            <div className="lg:col-span-6">{renderInlineNotesWorkbench('mat-empty')}</div>
          </div>
        ) : (
          emptyContent
        );
      }

      const compositionSection = (
        <div className="space-y-5">
          <div>
            <p className="font-journal-sans text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
              Alloy &amp; Structural Class
            </p>
            <h3 className={`mt-1.5 font-journal-display text-[#0B0B0B] leading-[1.12] tracking-[-0.015em] ${useDossierGrid ? 'text-3xl sm:text-[34px]' : 'text-[26px]'}`}>
              {metallurgy.alloyDesignation}
            </h3>
            <p className="mt-1 font-journal-sans text-[11px] text-[#555555] tabular-nums">
              {metallurgy.densityLabel}
            </p>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#0B0B0B]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#0B0B0B] font-semibold">
                Elemental Composition (wt%)
              </span>
              <span className="font-journal-sans text-[10px] text-[#3D6EF2] font-semibold tabular-nums tracking-[0.12em]">
                Total {sumElementPercentages(metallurgy).toFixed(1)}%
              </span>
            </div>

            <div
              className="h-3.5 w-full rounded-none overflow-hidden flex border border-[#0B0B0B] bg-[#FAF9F7]"
              aria-label="Elemental alloy composition chart"
            >
              {metallurgy.elements.map((el) => (
                <div
                  key={`${keyPrefix}-bar-${el.symbol}`}
                  title={`${el.name} (${el.symbol}): ${el.percent}% — ${el.role}`}
                  style={{
                    width: `${el.percent}%`,
                    backgroundColor: el.color,
                  }}
                  className="h-full border-r border-[#FFFFFF]/80 last:border-r-0"
                />
              ))}
            </div>

            <ul className="divide-y divide-[#0B0B0B]/15 border-t border-b border-[#0B0B0B]">
              {metallurgy.elements.map((el) => (
                <li
                  key={`${keyPrefix}-el-${el.symbol}`}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-none border border-[#0B0B0B]/30 shrink-0"
                      style={{ backgroundColor: el.color }}
                    />
                    <span className="font-journal-sans text-[11px] text-[#3D6EF2] w-9 shrink-0 font-semibold tracking-[0.06em]">
                      {el.symbol}
                    </span>
                    <div className="min-w-0">
                      <span className="font-journal-sans text-[12.5px] text-[#0B0B0B] font-medium block truncate">
                        {el.name}
                      </span>
                      <span className="text-[10.5px] font-journal-sans text-[#555555] block truncate">
                        {el.role}
                      </span>
                    </div>
                  </div>
                  <span className="font-journal-sans text-[12.5px] text-[#0B0B0B] font-semibold tabular-nums shrink-0">
                    {el.percent.toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 bg-[#F6F8FC] border-l-2 border-[#3D6EF2] border-y border-r border-y-[#0B0B0B]/15 border-r-[#0B0B0B]/15 rounded-none">
            <p className="font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
              XRF / Spectroscopy Note
            </p>
            <p className="mt-1.5 font-archival-serif italic text-[14.5px] text-[#222222] leading-relaxed">
              {metallurgy.xrfNote}
            </p>
          </div>
        </div>
      );

      const engineeringSection = (
        <div className="space-y-5">
          {useDossierGrid && media && (
            <div className="border border-[#0B0B0B] bg-[#FAF9F7]">
              <img
                src={media.src}
                alt={media.alt || artefact.name}
                className="w-full max-h-[220px] object-cover block"
              />
              <div className="px-3 py-2 border-t border-[#0B0B0B]/15 flex items-center justify-between gap-2 text-[10px] font-journal-sans uppercase tracking-[0.12em] text-[#555555]">
                <span>Archival Reference Plate</span>
                <span className="tabular-nums text-[#0B0B0B]">{artefact.yearLabel}</span>
              </div>
            </div>
          )}

          <dl className="divide-y divide-[#0B0B0B]/15 border-t border-b border-[#0B0B0B]">
            <div className="py-3">
              <dt className="font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Hardness &amp; Mechanical Strength
              </dt>
              <dd className="mt-1 font-archival-serif text-[15px] text-[#0B0B0B] leading-relaxed">
                {metallurgy.hardnessOrStrength}
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Manufacturing Method
              </dt>
              <dd className="mt-1 font-archival-serif text-[15px] text-[#222222] leading-relaxed">
                {metallurgy.manufacturingMethod}
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Surface Finish &amp; Patina
              </dt>
              <dd className="mt-1 font-archival-serif text-[15px] text-[#222222] leading-relaxed">
                {metallurgy.surfaceFinish}. {metallurgy.patinaNote}
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Conservation State
              </dt>
              <dd className="mt-1 font-archival-serif text-[15px] text-[#222222] leading-relaxed">
                {metallurgy.conservationState}
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Origin Foundry / Arsenal
              </dt>
              <dd className="mt-1 font-archival-serif text-[15px] text-[#0B0B0B] leading-relaxed">
                {metallurgy.originFoundry}
              </dd>
            </div>
          </dl>

          {useDossierGrid && forensics && (
            <div className="p-4 bg-[#FFFFFF] border border-[#0B0B0B] rounded-none space-y-2">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#0B0B0B]/15">
                <span className="inline-flex items-center gap-1.5 font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                  <Layers className="w-3 h-3" aria-hidden="true" />
                  <span>Forensic Transparency</span>
                </span>
                <span className="font-journal-sans text-[10px] text-[#0B0B0B] font-semibold tabular-nums">
                  {forensics.confidencePercent}% verified
                </span>
              </div>
              <p className="font-archival-serif text-[14px] text-[#222222] leading-relaxed">
                <strong className="font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#0B0B0B]">Original:</strong>{' '}
                {forensics.originalSummary}
              </p>
              <p className="font-archival-serif text-[14px] text-[#222222] leading-relaxed">
                <strong className="font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#0B0B0B]">Restored:</strong>{' '}
                {forensics.restoredSummary}
              </p>
            </div>
          )}
        </div>
      );

      if (useDossierGrid) {
        return (
          <div className="space-y-8 font-journal-sans text-[#0B0B0B]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6">{compositionSection}</div>
              <div className="lg:col-span-6 space-y-6">
                {engineeringSection}
                {renderInlineNotesWorkbench('assay')}
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="space-y-5 font-journal-sans text-[#0B0B0B]">
          {compositionSection}
          {engineeringSection}
        </div>
      );
    }

    const descriptionBlock = (
      <div className="space-y-5">
        {useDossierGrid && media && (
          <div className="border border-[#0B0B0B] bg-[#FAF9F7]">
            <img
              src={media.src}
              alt={media.alt || artefact.name}
              className="w-full aspect-[4/3] object-cover block"
            />
          </div>
        )}
        <p className={`font-archival-serif text-[#0B0B0B] leading-[1.68] ${useDossierGrid ? 'text-[19px] editorial-dropcap' : 'text-[17.5px]'}`}>
          {artefact.description}
        </p>
        <blockquote className="py-3.5 border-y border-[#0B0B0B] space-y-1.5">
          <span className="block font-journal-sans text-[9.5px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
            Historical Significance
          </span>
          <p className="font-archival-serif italic text-[15.5px] text-[#222222] leading-[1.58]">
            {artefact.significance}
          </p>
        </blockquote>
      </div>
    );

    const specAndForensicBlock = (
      <div className="space-y-5">
        <dl className="grid grid-cols-1 gap-3 pt-4 border-t border-[#0B0B0B]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <dt className="font-journal-sans uppercase tracking-[0.16em] text-[9.5px] text-[#3D6EF2] font-semibold">
                Origin
              </dt>
              <dd className="mt-1 font-journal-sans text-[12.5px] text-[#0B0B0B] leading-snug">
                {artefact.origin}
              </dd>
            </div>
            <div>
              <dt className="font-journal-sans uppercase tracking-[0.16em] text-[9.5px] text-[#3D6EF2] font-semibold">
                Dimensions
              </dt>
              <dd className="mt-1 font-journal-sans tabular-nums text-[12px] text-[#222222] leading-snug">
                {artefact.dimensions}
              </dd>
            </div>
          </div>
          <div className="pt-2.5 border-t border-[#0B0B0B]/15">
            <dt className="font-journal-sans uppercase tracking-[0.16em] text-[9.5px] text-[#3D6EF2] font-semibold">
              Materials &amp; Construction
            </dt>
            <dd className="mt-1 font-journal-sans text-[12.5px] text-[#0B0B0B] leading-relaxed">
              {artefact.materials}
            </dd>
          </div>
          <div className="pt-2.5 border-t border-[#0B0B0B]/15">
            <dt className="font-journal-sans uppercase tracking-[0.16em] text-[9.5px] text-[#3D6EF2] font-semibold">
              Provenance
            </dt>
            <dd className="mt-1 font-journal-sans text-[12px] text-[#444444] leading-relaxed">
              {artefact.provenance}
            </dd>
          </div>
          <div className="pt-2.5 border-t border-[#0B0B0B]/15">
            <dt className="font-journal-sans uppercase tracking-[0.16em] text-[9.5px] text-[#3D6EF2] font-semibold">
              Conservation / Reconstruction Status
            </dt>
            <dd className="mt-1 font-journal-sans text-[12px] text-[#0B0B0B] leading-relaxed">
              {artefact.reconstructionStatus}
            </dd>
          </div>
        </dl>

        {forensics && (
          <div className="p-4 bg-[#FAF9F7] border border-[#0B0B0B] rounded-none space-y-2">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#0B0B0B]/15">
              <span className="inline-flex items-center gap-1.5 font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                <Layers className="w-3 h-3" aria-hidden="true" />
                <span>Forensic Transparency</span>
              </span>
              <span className="font-journal-sans text-[10px] text-[#0B0B0B] font-semibold tabular-nums">
                {forensics.confidencePercent}% verified
              </span>
            </div>
            <p className="font-archival-serif text-[14px] text-[#222222] leading-relaxed">
              <strong className="font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#0B0B0B]">Original:</strong>{' '}
              {forensics.originalSummary}
            </p>
            <p className="font-archival-serif text-[14px] text-[#222222] leading-relaxed">
              <strong className="font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#0B0B0B]">Restored:</strong>{' '}
              {forensics.restoredSummary}
            </p>
            <p className="text-[10.5px] font-journal-sans text-[#555555] pt-1 border-t border-[#0B0B0B]/10">
              Ref: {forensics.repositoryReference}
            </p>
          </div>
        )}
      </div>
    );

    if (useDossierGrid) {
      return (
        <div className="space-y-9 font-journal-sans text-[#0B0B0B]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">{descriptionBlock}</div>
            <div className="lg:col-span-7 space-y-6">
              {specAndForensicBlock}
              {renderInlineNotesWorkbench('dossier')}
            </div>
          </div>

          <div className="pt-8 border-t border-[#0B0B0B]">
            <PrimarySourceArtifactDeck
              bundle={primarySources}
              mode="full"
              layout="threeColumn"
              theme="light"
              heading="Eyewitness Testimonies, Field Telegrams & Official Dispatches"
              isSpeaking={isSpeaking}
              onSpeak={onToggleSpeak}
              onStop={onToggleSpeak}
            />
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-5 font-journal-sans text-[#0B0B0B]">
        {descriptionBlock}
        <PrimarySourceArtifactDeck
          bundle={primarySources}
          mode="compact"
          theme="light"
          heading="Verified Primary Sources"
        />
        {specAndForensicBlock}
      </div>
    );
  };

  const renderNotesPanel = () => {
    const syncLabel = visitorUser
      ? cloudSyncStatus === 'syncing'
        ? 'Syncing to cloud…'
        : cloudSyncStatus === 'error'
        ? 'Saved locally (offline)'
        : 'Synced to cloud folio'
      : 'Saved locally on device';

    const editorColumn = (
      <div className="space-y-5 font-journal-sans text-[#0B0B0B]" data-testid="inspector-notes-panel">
        <div className="pb-4 border-b border-[#0B0B0B]">
          <p className="font-journal-sans text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
            <PenLine className="w-3 h-3" aria-hidden="true" />
            <span>Personal Curator Annotation</span>
          </p>
          <h3 className="mt-1.5 font-journal-display text-[25px] text-[#0B0B0B] leading-[1.15]">
            Study Notes &amp; Research Marginalia
          </h3>
          <p className="mt-1.5 font-archival-serif text-[14.5px] text-[#444444] leading-relaxed">
            Record observations, provenance cross-references, or teaching notes for{' '}
            <span className="italic text-[#0B0B0B]">{artefact.name}</span>.
          </p>
        </div>

        {/* Quick starter prompts */}
        <div className="space-y-2">
          <p className="font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#555555] font-semibold">
            Insert Prompt
          </p>
          <div className="flex flex-wrap gap-1.5">
            {NOTE_PROMPT_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                data-uiverse-raw="true"
                onClick={() => handleInsertPrompt(chip.prefix)}
                className="px-2.5 py-1 rounded-none border border-[#0B0B0B]/30 bg-[#FAF9F7] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] font-journal-sans text-[10px] uppercase tracking-[0.1em] transition-colors cursor-pointer"
              >
                + {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Editor sheet */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor={`curator-note-${artefact.id}`}
              className="font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#0B0B0B] font-semibold"
            >
              Annotation Text
            </label>
            <span
              className={`font-journal-sans text-[10.5px] tabular-nums ${
                noteCharCount >= MAX_NOTE_LENGTH ? 'text-[#B42318] font-semibold' : 'text-[#555555]'
              }`}
            >
              {noteCharCount} / {MAX_NOTE_LENGTH}
            </span>
          </div>
          <textarea
            id={`curator-note-${artefact.id}`}
            data-testid="inspector-note-textarea"
            rows={isReaderExpanded ? 13 : 8}
            maxLength={MAX_NOTE_LENGTH}
            value={currentNote}
            onChange={(e) => {
              setArtefactNote(artefact.id, e.target.value);
              setNoteJustSaved(false);
            }}
            placeholder="Write your curatorial note, comparative observation, or archival citation..."
            className="w-full rounded-none border border-[#0B0B0B] bg-[#FAF9F7] focus:bg-[#FFFFFF] p-3.5 font-archival-serif text-[16px] leading-[1.65] text-[#0B0B0B] placeholder-[#777777] focus:outline-none focus:border-[#3D6EF2] resize-y"
          />
        </div>

        {/* Save & Clear Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="inspector-note-save-btn"
              onClick={handleSaveNoteNow}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer ${
                noteJustSaved
                  ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                  : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
              }`}
            >
              {noteJustSaved ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{noteJustSaved ? 'Note Saved' : 'Save Note'}</span>
            </button>

            {currentNote.length > 0 && (
              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="inspector-note-clear-btn"
                onClick={() => {
                  setArtefactNote(artefact.id, '');
                  setNoteJustSaved(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B]/35 bg-[#FFFFFF] text-[#444444] hover:border-[#0B0B0B] hover:text-[#0B0B0B] font-journal-sans text-[10px] uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <span className="font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#3D6EF2] font-medium">
            {syncLabel}
          </span>
        </div>

        <div className="p-3.5 bg-[#F6F8FC] border-l-2 border-[#3D6EF2] border-y border-r border-y-[#0B0B0B]/15 border-r-[#0B0B0B]/15 space-y-1">
          <p className="font-journal-sans text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
            Private Folio Integration
          </p>
          <p className="font-archival-serif text-[14px] text-[#222222] leading-relaxed">
            Notes are included inside your My Collection drawer and printable Folio export. They remain private and are omitted when generating public share links.
          </p>
        </div>
      </div>
    );

    if (!isReaderExpanded) return editorColumn;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">{editorColumn}</div>
        <aside className="lg:col-span-5 p-5 border border-[#0B0B0B] bg-[#FAF9F7] space-y-4 font-journal-sans">
          <div className="pb-3 border-b border-[#0B0B0B]">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
              Quick Reference Sheet
            </p>
            <h4 className="font-journal-display text-2xl text-[#0B0B0B] mt-1 leading-tight">
              {artefact.name}
            </h4>
            <p className="text-[11px] text-[#555555] mt-1 tabular-nums">
              {artefact.archivalReference} · {artefact.yearLabel}
            </p>
          </div>

          <dl className="divide-y divide-[#0B0B0B]/15 text-[12px]">
            {metallurgy && (
              <div className="py-2.5">
                <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Alloy Designation
                </dt>
                <dd className="mt-0.5 text-[#0B0B0B] font-medium">{metallurgy.alloyDesignation}</dd>
              </div>
            )}
            <div className="py-2.5">
              <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                Origin &amp; Materials
              </dt>
              <dd className="mt-0.5 text-[#222222] leading-snug">
                {artefact.origin} — {artefact.materials}
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                Dimensions
              </dt>
              <dd className="mt-0.5 text-[#222222] tabular-nums">{artefact.dimensions}</dd>
            </div>
            {metallurgy && (
              <div className="py-2.5">
                <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  XRF Assay Summary
                </dt>
                <dd className="mt-0.5 font-archival-serif italic text-[14px] text-[#222222] leading-relaxed">
                  {metallurgy.xrfNote}
                </dd>
              </div>
            )}
            <div className="py-2.5">
              <dt className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                Historical Significance
              </dt>
              <dd className="mt-0.5 font-archival-serif text-[14px] text-[#222222] leading-relaxed">
                {artefact.significance}
              </dd>
            </div>
          </dl>

          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setActiveTab('metallurgy')}
              className="px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
            >
              View Assay
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setActiveTab('dossier')}
              className="px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
            >
              View Dossier
            </button>
          </div>
        </aside>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`3D Artifact Inspector: ${artefact.name}`}
      data-testid="artifact-inspector-modal"
      className={`fixed inset-0 z-[70] bg-[#0B0B0B]/55 backdrop-blur-sm flex items-center justify-center ${
        isExpanded ? 'p-0' : 'p-2 sm:p-5 lg:p-8'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-expanded={isExpanded ? 'true' : 'false'}
        data-reader-expanded={isReaderExpanded ? 'true' : 'false'}
        className={`relative bg-[#FFFFFF] border-[#0B0B0B] rounded-none shadow-[0_28px_80px_rgba(11,11,11,0.28)] flex flex-col overflow-hidden text-[#0B0B0B] transition-all duration-200 ${
          isExpanded
            ? 'w-full h-full max-w-none max-h-none border-0'
            : 'w-full max-w-[1380px] h-[min(92vh,880px)] border'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2] z-20"
        />
        {/* Header Bar */}
        <header className="px-4 sm:px-6 py-4 bg-[#FFFFFF] border-b border-[#0B0B0B] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="font-journal-sans text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold truncate">
              {artefact.archivalReference} · {artefact.period === 'ww1' ? 'First World War' : 'Second World War'} · {artefact.yearLabel}
            </p>
            <h2 className="mt-0.5 font-journal-display text-2xl sm:text-[30px] leading-[1.1] tracking-[-0.015em] text-[#0B0B0B] truncate">
              {artefact.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {loupeActive && (
              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="inspector-loupe-zoom"
                onClick={() => setLoupeZoom((z) => cycleLoupeZoom(z))}
                title="Cycle magnifying glass zoom (1.8×, 2.4×, 3.2×)"
                aria-label={`Magnifier zoom ${loupeZoom.toFixed(1)}x. Click to cycle magnification.`}
                className="px-2.5 py-1.5 rounded-none border border-[#3D6EF2] bg-[#F6F8FC] text-[#3D6EF2] hover:bg-[#3D6EF2] hover:text-[#FFFFFF] font-journal-sans text-[10px] font-semibold tabular-nums cursor-pointer transition-colors"
              >
                {loupeZoom.toFixed(1)}×
              </button>
            )}
            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="inspector-loupe-toggle"
              aria-pressed={loupeActive}
              onClick={() => handleToggleLoupe()}
              title="Toggle magnifying glass inspection lens (Shortcut: L)"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer ${
                loupeActive
                  ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
              }`}
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{loupeActive ? 'Lens On' : 'Magnify Lens'}</span>
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="inspector-expand-toggle"
              aria-pressed={isExpanded}
              onClick={() => setIsExpanded((prev) => !prev)}
              title={isExpanded ? 'Exit fullscreen assay (Shortcut: F)' : 'Expand assay to fullscreen (Shortcut: F)'}
              aria-label={isExpanded ? 'Restore Assay size' : 'Expand Assay to fullscreen'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer ${
                isExpanded
                  ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
              }`}
            >
              {isExpanded ? (
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isExpanded ? 'Restore' : 'Expand'}</span>
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="inspector-close-btn"
              onClick={onClose}
              aria-label="Close Artifact Inspector"
              className="w-9 h-9 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Body Split: Left 3D Gallery Stage (~58%) + Right Vita Journal Dossier/Assay Panel (~42%) or Full-Width Expanded Reader */}
        <div
          className={`flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 ${
            isReaderExpanded ? 'overflow-hidden' : 'overflow-y-auto lg:overflow-hidden'
          }`}
        >
          {/* Left Interactive 3D Viewport */}
          <div
            className={`${
              isReaderExpanded
                ? 'hidden'
                : 'lg:col-span-7 relative min-h-[280px] sm:min-h-[360px] lg:min-h-0 bg-[#F4F3EF] border-b lg:border-b-0 lg:border-r border-[#0B0B0B] flex flex-col'
            }`}
          >
            <div
              ref={canvasStageRef}
              onPointerMove={(e) => {
                if (!loupeActive) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveLoupePane('canvas');
                setCanvasCursor({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                  w: rect.width,
                  h: rect.height,
                });
              }}
              onPointerEnter={(e) => {
                if (!loupeActive) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveLoupePane('canvas');
                setCanvasCursor({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                  w: rect.width,
                  h: rect.height,
                });
              }}
              className={`flex-1 relative min-h-[260px] overflow-hidden ${
                navMode === 'pan' || shiftPanActive ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              {artefact.model3DType === 'none' ? (
                fallbackPlate
              ) : (
                <InspectorCanvasErrorBoundary fallback={fallbackPlate}>
                  <Canvas
                    dpr={isSoftwareGl ? 1 : [1, 2]}
                    camera={{ position: [3.65, 2.25, 4.15], fov: 35, near: 0.1, far: 40 }}
                    gl={{
                      antialias: !isSoftwareGl,
                      alpha: false,
                      powerPreference: 'high-performance',
                      preserveDrawingBuffer: true,
                    }}
                  >
                    <RelicInspectionStage
                      modelType={artefact.model3DType}
                      lighting={lighting}
                      navMode={navMode}
                      shiftPanActive={shiftPanActive}
                      autoRotate={autoRotate}
                      showCgiLayer={showCgiLayer}
                      showHotspots={showHotspots}
                      hotspots={hotspots}
                      activeHotspotId={activeHotspotId}
                      onSelectHotspot={handleSelectHotspot}
                      onUserDragStart={() => setAutoRotate(false)}
                      onCameraChange={() => {
                        if (loupeActive && activeLoupePane === 'canvas') {
                          setCanvasTick((t) => t + 1);
                        }
                      }}
                      webglCanvasRef={webglCanvasRef}
                      pinDomRefs={pinDomRefs}
                      controlsRef={controlsRef}
                      resetCounter={resetCounter}
                      zoomStep={zoomStep}
                    />
                  </Canvas>
                </InspectorCanvasErrorBoundary>
              )}

              {/* Antique-brass circular optical loupe magnifying the 3D relic or plate */}
              {loupeActive && activeLoupePane === 'canvas' && (
                <BrassLoupeFrame
                  left={canvasCursor.x - LOUPE_DIAMETER_PX * 0.5}
                  top={canvasCursor.y - LOUPE_DIAMETER_PX * 0.5}
                  zoom={loupeZoom}
                >
                  <canvas
                    ref={loupeCanvasRef}
                    className="w-full h-full block"
                  />
                </BrassLoupeFrame>
              )}

              {/* Screen-Space Projected Anatomical Brass Pins (Zero nested React roots) */}
              {artefact.model3DType !== 'none' && showHotspots && hotspots.length > 0 && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
                  {hotspots.map((pin) => {
                    const isActive = pin.id === activeHotspotId;
                    return (
                      <button
                        key={pin.id}
                        ref={(el) => {
                          pinDomRefs.current[pin.id] = el;
                        }}
                        type="button"
                        data-uiverse-raw="true"
                        data-testid={`inspector-pin-${pin.id}`}
                        aria-label={`Inspect component ${pin.number}: ${pin.label}`}
                        aria-pressed={isActive}
                        onClick={() => handleSelectHotspot(pin.id)}
                        style={{ opacity: 0, left: 0, top: 0 }}
                        className={`absolute w-7 h-7 rounded-none flex items-center justify-center font-journal-sans text-[10px] font-semibold border shadow-[0_4px_12px_rgba(11,11,11,0.18)] transition-colors cursor-pointer select-none tabular-nums ${
                          isActive
                            ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2] z-20'
                            : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                        }`}
                      >
                        {pin.number}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Subtle Interactive Hint */}
              <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-0.5 max-w-[65%]">
                <span className="font-journal-sans text-[9.5px] uppercase tracking-[0.14em] text-[#0B0B0B] font-semibold leading-snug">
                  {formatNavHint(navMode === 'pan' || shiftPanActive ? 'pan' : 'rotate', loupeActive)}
                </span>
                {metallurgy && (
                  <span className="font-journal-sans text-[10.5px] text-[#555555]">
                    {metallurgy.materialClass}
                    {showHotspots && hotspots.length > 0 ? ` · ${hotspots.length} pins` : ''}
                  </span>
                )}
              </div>

              {/* Active Anatomical Hotspot Callout Card */}
              {showHotspots && activeHotspot && (
                <div
                  data-testid="inspector-hotspot-card"
                  className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[340px] bg-[#FFFFFF] border border-[#0B0B0B] rounded-none p-4 shadow-[0_14px_34px_rgba(11,11,11,0.14)] space-y-1.5 z-20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-journal-sans text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                        Pin {activeHotspot.number} · {activeHotspot.partType}
                      </p>
                      <h4 className="font-journal-display text-lg text-[#0B0B0B] leading-snug">
                        {activeHotspot.label}
                      </h4>
                    </div>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      aria-label="Close component callout"
                      onClick={() => setActiveHotspotId(null)}
                      className="p-1 text-[#555555] hover:text-[#0B0B0B] cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="font-journal-sans text-[10px] uppercase tracking-[0.1em] text-[#3D6EF2] font-medium">
                    {activeHotspot.material}
                  </p>
                  <p className="font-archival-serif text-[14px] text-[#222222] leading-relaxed">
                    {activeHotspot.note}
                  </p>
                  {hotspots.length > 1 && (
                    <div className="pt-2 flex items-center justify-between border-t border-[#0B0B0B]/15">
                      <span className="font-journal-sans text-[10px] text-[#555555] tabular-nums">
                        {activeHotspotIndex + 1} / {hotspots.length} components
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          aria-label="Previous component pin"
                          onClick={() => handleStepHotspot(-1)}
                          className="p-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                        >
                          <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          aria-label="Next component pin"
                          onClick={() => handleStepHotspot(1)}
                          className="p-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                        >
                          <ChevronRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Lighting Presets Top-Right */}
              {artefact.model3DType !== 'none' && (
                <div
                  className="absolute top-3 right-3 flex items-center bg-[#FFFFFF] border border-[#0B0B0B] rounded-none divide-x divide-[#0B0B0B]"
                  role="group"
                  aria-label="Lighting presets"
                >
                  <span className="px-2 py-1 hidden sm:inline-flex items-center text-[#3D6EF2]">
                    <Sun className="w-3 h-3" aria-hidden="true" />
                  </span>
                  {(Object.keys(LIGHTING_PRESETS) as LightingPresetId[]).map((presetId) => (
                    <button
                      key={presetId}
                      type="button"
                      data-uiverse-raw="true"
                      aria-pressed={lighting === presetId}
                      onClick={() => setLighting(presetId)}
                      className={`px-2.5 py-1 text-[9.5px] font-journal-sans uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer whitespace-nowrap rounded-none ${
                        lighting === presetId
                          ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] text-[#555555] hover:text-[#0B0B0B]'
                      }`}
                    >
                      {LIGHTING_PRESETS[presetId].label.split(' ')[0]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom 3D Controls Bar */}
            {artefact.model3DType !== 'none' && (
              <div className="px-3 py-2.5 bg-[#FFFFFF] border-t border-[#0B0B0B] flex flex-wrap items-center justify-between gap-1.5 shrink-0">
                <div className="flex items-center gap-1.5">
                  <div
                    role="group"
                    aria-label="3D drag navigation mode"
                    className="inline-flex items-center rounded-none border border-[#0B0B0B] bg-[#FFFFFF] divide-x divide-[#0B0B0B]"
                  >
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="inspector-mode-rotate"
                      aria-pressed={navMode === 'rotate'}
                      onClick={() => setNavMode('rotate')}
                      title="Drag to rotate in 3D (Right/Shift+drag to pan)"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-journal-sans text-[9.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                        navMode === 'rotate'
                          ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] text-[#555555] hover:text-[#0B0B0B]'
                      }`}
                    >
                      <RotateCw className="w-3 h-3" aria-hidden="true" />
                      <span className="hidden sm:inline">Rotate</span>
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="inspector-mode-pan"
                      aria-pressed={navMode === 'pan'}
                      onClick={() => {
                        setNavMode('pan');
                        setAutoRotate(false);
                      }}
                      title="Drag to pan across close-up 3D details (Right/Shift+drag to rotate)"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-journal-sans text-[9.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                        navMode === 'pan'
                          ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] text-[#555555] hover:text-[#0B0B0B]'
                      }`}
                    >
                      <Move className="w-3 h-3" aria-hidden="true" />
                      <span className="hidden sm:inline">Pan</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="inspector-zoom-in"
                    onClick={() => setZoomStep((prev) => ({ delta: 0.78, seq: prev.seq + 1 }))}
                    aria-label="Zoom in"
                    title="Zoom In"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[9.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors"
                  >
                    <ZoomIn className="w-3 h-3" aria-hidden="true" />
                    <span className="hidden xl:inline">In</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="inspector-zoom-out"
                    onClick={() => setZoomStep((prev) => ({ delta: 1.28, seq: prev.seq + 1 }))}
                    aria-label="Zoom out"
                    title="Zoom Out"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[9.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors"
                  >
                    <ZoomOut className="w-3 h-3" aria-hidden="true" />
                    <span className="hidden xl:inline">Out</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="inspector-reset-view"
                    onClick={() => setResetCounter((c) => c + 1)}
                    aria-label="Reset 3D camera"
                    title="Reset View"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[9.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {hotspots.length > 0 && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="inspector-pins-toggle"
                      aria-pressed={showHotspots}
                      onClick={() => setShowHotspots((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none border font-journal-sans text-[9.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                        showHotspots
                          ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#555555] hover:text-[#0B0B0B]'
                      }`}
                    >
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      <span className="hidden sm:inline">{showHotspots ? 'Pins' : 'Pins Off'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="inspector-cgi-toggle"
                    aria-pressed={showCgiLayer}
                    onClick={() => setShowCgiLayer((c) => !c)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none border font-journal-sans text-[9.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                      showCgiLayer
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#555555] hover:text-[#0B0B0B]'
                    }`}
                  >
                    <Layers className="w-3 h-3" aria-hidden="true" />
                    <span className="hidden sm:inline">{showCgiLayer ? 'CGI On' : 'CGI'}</span>
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="inspector-turntable-toggle"
                    aria-pressed={autoRotate}
                    onClick={() => setAutoRotate((r) => !r)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none border font-journal-sans text-[9.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                      autoRotate
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#555555] hover:text-[#0B0B0B]'
                    }`}
                  >
                    {autoRotate ? (
                      <Pause className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{autoRotate ? 'Spin On' : 'Spin Off'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Metallurgy Assay & Archival Dossier (Vita Journal Paper Sheet) */}
          <div
            className={`${
              isReaderExpanded ? 'lg:col-span-12' : 'lg:col-span-5'
            } flex flex-col min-h-0 bg-[#FFFFFF] text-[#0B0B0B]`}
          >
            {/* Tab Switcher + Quick Text Loupe Action */}
            <div
              role="tablist"
              aria-label="Artifact inspection panels"
              className="px-5 pt-4 pb-0 border-b border-[#0B0B0B] flex items-center justify-between gap-2 shrink-0 bg-[#FFFFFF]"
            >
              <div className="flex items-center gap-4 min-w-0 overflow-x-auto">
                <button
                  type="button"
                  role="tab"
                  data-uiverse-raw="true"
                  aria-selected={activeTab === 'metallurgy'}
                  data-testid="inspector-tab-metallurgy"
                  onClick={() => setActiveTab('metallurgy')}
                  className={`pb-3 font-journal-sans text-[10.5px] uppercase tracking-[0.16em] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'metallurgy'
                      ? 'text-[#0B0B0B] border-[#3D6EF2]'
                      : 'text-[#666666] border-transparent hover:text-[#0B0B0B]'
                  }`}
                >
                  Metallurgy &amp; Assay
                </button>
                <button
                  type="button"
                  role="tab"
                  data-uiverse-raw="true"
                  aria-selected={activeTab === 'dossier'}
                  data-testid="inspector-tab-dossier"
                  onClick={() => setActiveTab('dossier')}
                  className={`pb-3 font-journal-sans text-[10.5px] uppercase tracking-[0.16em] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'dossier'
                      ? 'text-[#0B0B0B] border-[#3D6EF2]'
                      : 'text-[#666666] border-transparent hover:text-[#0B0B0B]'
                  }`}
                >
                  Archival Dossier
                </button>
                <button
                  type="button"
                  role="tab"
                  data-uiverse-raw="true"
                  aria-selected={activeTab === 'notes'}
                  data-testid="inspector-tab-notes"
                  onClick={() => setActiveTab('notes')}
                  className={`pb-3 inline-flex items-center gap-1.5 font-journal-sans text-[10.5px] uppercase tracking-[0.16em] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'notes'
                      ? 'text-[#0B0B0B] border-[#3D6EF2]'
                      : 'text-[#666666] border-transparent hover:text-[#0B0B0B]'
                  }`}
                >
                  <span>Notes</span>
                  {hasCuratorNote && (
                    <span
                      aria-label="Has saved curator note"
                      className="w-1.5 h-1.5 bg-[#3D6EF2] shrink-0"
                    />
                  )}
                </button>
              </div>
              <div className="flex items-center gap-1.5 mb-2 shrink-0">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="inspector-reader-expand-toggle"
                  aria-pressed={isReaderExpanded}
                  onClick={() => setIsReaderExpanded((prev) => !prev)}
                  title={isReaderExpanded ? 'Show 3D stage beside assay (Shortcut: E)' : 'Expand detailed analysis & research notes (Shortcut: E)'}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-none border font-journal-sans text-[9.5px] uppercase tracking-[0.14em] font-medium cursor-pointer transition-colors shrink-0 ${
                    isReaderExpanded
                      ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                  }`}
                >
                  {isReaderExpanded ? (
                    <PanelRightClose className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <PanelRightOpen className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{isReaderExpanded ? 'Show 3D' : 'Detailed View'}</span>
                </button>
                {activeTab !== 'notes' && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="inspector-text-loupe-toggle"
                    aria-pressed={loupeActive && activeLoupePane === 'text'}
                    onClick={() => {
                      if (loupeActive && activeLoupePane === 'text') {
                        setLoupeActive(false);
                      } else {
                        setLoupeActive(true);
                        setActiveLoupePane('text');
                      }
                    }}
                    title="Inspect close-up text with magnifying glass (Shortcut: L)"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-none border font-journal-sans text-[9.5px] uppercase tracking-[0.14em] font-medium cursor-pointer transition-colors shrink-0 ${
                      loupeActive && activeLoupePane === 'text'
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <Search className="w-3 h-3" aria-hidden="true" />
                    <span className="hidden sm:inline">Lens</span>
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Panel Content with Live Vector Magnifying Glass Overlay */}
            <div
              ref={textViewportRef}
              onPointerMove={(e) => {
                if (!loupeActive || activeTab === 'notes') return;
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveLoupePane('text');
                setTextCursor({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                  w: rect.width,
                  h: rect.height,
                });
              }}
              onPointerEnter={(e) => {
                if (!loupeActive || activeTab === 'notes') return;
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveLoupePane('text');
                setTextCursor({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                  w: rect.width,
                  h: rect.height,
                });
              }}
              className={`flex-1 min-h-0 relative overflow-hidden bg-[#FFFFFF] ${
                loupeActive && activeLoupePane === 'text' && activeTab !== 'notes' ? 'cursor-crosshair' : ''
              }`}
            >
              <div
                ref={textScrollRef}
                onScroll={(e) => setTextScrollTop(e.currentTarget.scrollTop)}
                className="h-full overflow-y-auto px-5 py-5 sm:px-6 journal-scrollbar"
              >
                <div className={isReaderExpanded ? 'max-w-[1320px] mx-auto space-y-6' : 'space-y-5'}>
                  {isReaderExpanded && (
                    <div
                      data-testid="inspector-expanded-banner"
                      className="pb-4 border-b border-[#0B0B0B] flex flex-wrap items-end justify-between gap-3"
                    >
                      <div>
                        <p className="font-journal-sans text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
                          Expanded Assay &amp; Research Dossier · {artefact.archivalReference}
                        </p>
                        <p className="mt-1 font-journal-sans text-[12px] text-[#555555]">
                          {artefact.reconstructionStatus} · Full-width analysis with inline research notes
                        </p>
                      </div>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => setIsReaderExpanded(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.14em] font-semibold cursor-pointer transition-colors"
                      >
                        <PanelRightClose className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Return to 3D Split</span>
                      </button>
                    </div>
                  )}

                  {activeTab === 'notes'
                    ? renderNotesPanel()
                    : renderAssayAndDossierContent('main', isReaderExpanded)}

                  {!isReaderExpanded && activeTab !== 'notes' && (
                    <div className="pt-4 border-t border-[#0B0B0B]/15">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        data-testid="inspector-expand-analysis-cta"
                        onClick={() => {
                          setIsReaderExpanded(true);
                          setIsExpanded(true);
                        }}
                        className="w-full py-2.5 px-3 border border-[#0B0B0B] bg-[#F6F8FC] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Expand for Detailed Analysis &amp; Research Notes</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Razor-Sharp Live Vector Text Clone Inside the Architectural Magnifier */}
              {loupeActive && activeLoupePane === 'text' && activeTab !== 'notes' && (() => {
                const tf = computeTextLoupeTransform(
                  textCursor.x,
                  textCursor.y,
                  textCursor.w,
                  textCursor.h,
                  textScrollTop,
                  loupeZoom,
                  LOUPE_DIAMETER_PX
                );
                return (
                  <BrassLoupeFrame left={tf.lensLeft} top={tf.lensTop} zoom={loupeZoom}>
                    <div
                      className="absolute top-0 left-0 bg-[#FFFFFF] px-5 py-5 sm:px-6 text-[#0B0B0B]"
                      style={{
                        width: `${Math.max(240, textCursor.w)}px`,
                        transformOrigin: '0 0',
                        transform: `translate3d(${tf.contentTranslateX.toFixed(1)}px, ${tf.contentTranslateY.toFixed(1)}px, 0) scale(${loupeZoom})`,
                      }}
                    >
                      {renderAssayAndDossierContent('loupe', false)}
                    </div>
                  </BrassLoupeFrame>
                );
              })()}
            </div>

            {/* Footer Actions with Dossier-Gated Collect Mechanic */}
            <div className="px-5 py-3.5 bg-[#FFFFFF] border-t border-[#0B0B0B] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                {collectStatus === 'locked' ? (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="inspector-unlock-dossier-btn"
                    onClick={() => {
                      markArtefactDossierViewed(artefact.id);
                      setActiveTab('dossier');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.14em] font-medium cursor-pointer transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Read Dossier to Collect</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="inspector-collect-btn"
                    onClick={() => {
                      if (onToggleSave) {
                        onToggleSave();
                      } else {
                        toggleSaveArtefact(artefact.id);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.14em] font-medium cursor-pointer transition-colors ${
                      resolvedSaved
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                        : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
                    }`}
                  >
                    {resolvedSaved ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{resolvedSaved ? 'Collected' : 'Collect Relic'}</span>
                  </button>
                )}

                {battle && onOpenBattle && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      onClose();
                      onOpenBattle(battle.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.14em] font-medium cursor-pointer transition-colors"
                  >
                    <span>Battle Dossier</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}

                {onToggleSpeak && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={onToggleSpeak}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.14em] font-medium cursor-pointer transition-colors"
                  >
                    {isSpeaking ? (
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{isSpeaking ? 'Stop Audio' : 'Audio'}</span>
                  </button>
                )}
              </div>

              <span className="font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#555555] font-medium">
                {collectStatus === 'locked'
                  ? 'Dossier unread'
                  : collectStatus === 'collectable'
                  ? 'Unlocked'
                  : 'In Folio'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
