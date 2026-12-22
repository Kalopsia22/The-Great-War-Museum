import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'motion/react';
import {
  Accessibility,
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  Eye,
  FileText,
  Film,
  Flame,
  Footprints,
  Glasses,
  Heart,
  Info,
  Layers,
  Lock,
  Map as MapIcon,
  Moon,
  Mouse,
  Palette,
  Plane,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { PrimarySourceArtifactDeck } from '../dossier/ArchivalPrimarySources';
import { getArtefactPrimarySources } from '../../data/primarySources';
import {
  R3FErrorBoundary,
  R3FRotundaRig,
  detectSoftwareWebGL,
  type MuseumWingId,
} from './R3FRotundaScene';
import { ARTEFACTS, DOCUMENTARY_FILMS } from '../../data/museumAndArchive';
import { BATTLES } from '../../data/battles';
import { TIMELINE_EVENTS } from '../../data/timelineAndPeople';
import { CURATORIAL_MEDIA } from '../../data/media';
import {
  ARTEFACT_FORENSICS,
  type ForensicLayerFilter,
} from '../../data/featuredExhibition';
import { museumAudio } from '../../utils/museumAudio';
import type { SoundscapeSnapshot } from '../../utils/museumSoundscapeConfig';
import { AudioControlPanel } from './AudioControlPanel';
import {
  ATMOSPHERE_PRESETS,
  computeAtmosphereLighting,
  getAtmosphereDefaults,
  resolveAtmosphereFromClock,
  type AtmosphereClockSnapshot,
  type AtmospherePresetId,
  type MuseumAtmosphereState,
} from '../../utils/museumAtmosphere';
import { useArchiveRouter } from '../../context/RouterContext';
import { useMuseumExperience } from '../../context/MuseumExperienceContext';
import { getRelicCollectStatus } from '../../utils/collectibles';
import { SUPPORTED_LANGUAGES, translate } from '../../utils/i18n';
import {
  AMPHITHEATRE_SANCTUARY_STOPS,
  ATLAS_CAMPAIGN_PINS,
  AVIATION_HALL_STATIONS,
  BATTLE_VESTIBULE_CONFIG,
  ROTUNDA_COURTYARD_STOPS,
  WING_CHAMBER_CONFIG,
  computeBattleHallStations,
  shouldWheelAdvanceSpiralRamp,
  type RoomDoorwayDef,
  type SpatialViewMode,
} from '../../utils/museumNavigation';
import type { SpatialDossierTabId } from '../../utils/museumOpening';
import {
  CHAMBER_FACTS_INTERSTITIAL,
  resolveChamberStudioTheme,
} from '../../utils/museumChamberStory';
import { getArtefactHotspots } from '../../utils/battleHallExhibits';
import {
  ATLAS_TABLE_HOTSPOTS,
  AUDITORIUM_HALL_HOTSPOTS,
  getAdjacentWingHotspot,
  getAtlasHotspotById,
  getAuditoriumHotspotById,
  shouldAutoOpenCutawayForHotspot,
} from '../../utils/atlasAuditoriumExhibits';
import { ArchivalHotspotPopup } from './ArchivalHotspotPopup';
import { ArtifactInspectorModal, type InspectorTabId } from './ArtifactInspectorModal';
import { TouchWalkControls, type TouchWalkState } from './TouchWalkControls';
import { MuseumComparatorModal } from './MuseumComparatorModal';
import { MiniMapRadar } from './MiniMapRadar';
import { ArchivalQuizModal } from './ArchivalQuizModal';
import type { ComparatorTab } from '../../utils/museumComparator';
import { TacticalCrossSectionCard } from './TacticalCrossSectionCanvas';
import type { ArtefactRecord, BattleRecord, MuseumGallery } from '../../data/types';

interface VirtualMuseumCanvasProps {
  gallery: MuseumGallery;
  galleryIndex: number;
  totalGalleries: number;
  spiralProgress: number;
  onSpiralProgressChange: (nextProgress: number) => void;
  artefacts: ArtefactRecord[];
  activeArtefact: ArtefactRecord | null;
  viewMode: SpatialViewMode;
  enteredMuseum?: boolean;
  exteriorStopIndex?: number;
  rotundaExploreMode?: 'courtyard' | 'spiral';
  rotundaCourtyardStopIndex?: number;
  onSelectRotundaExploreMode?: (mode: 'courtyard' | 'spiral') => void;
  onStepRotundaCourtyardStop?: (delta: number) => void;
  onSelectExteriorStop?: (idx: number) => void;
  onStepExteriorStop?: (delta: number) => void;
  onDiscoverExteriorStop?: (mode: SpatialViewMode) => void;
  onExitVestibuleToGateway?: (fromMode: 'vestibule_ww1' | 'vestibule_ww2') => void;
  onBackToHome?: () => void;
  guidedTourOpen?: boolean;
  onToggleGuidedTour?: () => void;
  onSwitchTo2D?: () => void;
  atmosphereState?: MuseumAtmosphereState;
  onChangeAtmosphere?: (next: MuseumAtmosphereState) => void;
  liveClockSync?: boolean;
  clockSnapshot?: AtmosphereClockSnapshot;
  onToggleLiveClockSync?: () => void;
  onChangeViewMode: (mode: SpatialViewMode) => void;
  onSelectArtefact: (art: ArtefactRecord) => void;
  onSelectGalleryById: (galleryId: string) => void;
  onStepGallery: (delta: number) => void;
  onOpenFloorplan: () => void;
  onToggleDossier: () => void;
  isDossierOpen: boolean;
  onOpenDossierTab?: (tab: SpatialDossierTabId) => void;
  hideBootVeil?: boolean;
  onReplayOpening?: () => void;
  pauseTicker?: boolean;
  onOpenWing: (wing: MuseumWingId) => void;
  onNavigatePortal: (route: string) => void;
  onWebGLUnavailable: () => void;
}

const PRESET_ICON: Record<AtmospherePresetId, typeof Sun> = {
  dawn: Sunrise,
  daylight: Sun,
  twilight: Moon,
  spotlight: Sparkles,
};

export function VirtualMuseumCanvas({
  gallery,
  galleryIndex,
  totalGalleries,
  spiralProgress,
  onSpiralProgressChange,
  artefacts,
  activeArtefact,
  viewMode,
  enteredMuseum = true,
  exteriorStopIndex = 0,
  rotundaExploreMode = 'courtyard',
  rotundaCourtyardStopIndex = 1,
  onSelectRotundaExploreMode,
  onStepRotundaCourtyardStop,
  onSelectExteriorStop,
  onStepExteriorStop,
  onDiscoverExteriorStop,
  onExitVestibuleToGateway,
  onBackToHome,
  guidedTourOpen = false,
  onToggleGuidedTour,
  onSwitchTo2D,
  atmosphereState: controlledAtmosphere,
  onChangeAtmosphere,
  liveClockSync: controlledLiveClockSync,
  clockSnapshot: controlledClockSnapshot,
  onToggleLiveClockSync,
  onChangeViewMode,
  onSelectArtefact,
  onSelectGalleryById,
  onStepGallery,
  onOpenFloorplan,
  onToggleDossier,
  onOpenDossierTab,
  hideBootVeil = false,
  onReplayOpening,
  pauseTicker = false,
  onOpenWing,
  onNavigatePortal,
  onWebGLUnavailable,
}: VirtualMuseumCanvasProps) {
  const [internalLiveClockSync, setInternalLiveClockSync] = useState<boolean>(true);
  const [internalClockSnapshot, setInternalClockSnapshot] = useState<AtmosphereClockSnapshot>(() =>
    resolveAtmosphereFromClock(new Date())
  );
  const [internalAtmosphere, setInternalAtmosphere] = useState<MuseumAtmosphereState>(
    () => internalClockSnapshot.state
  );
  const liveClockSync = controlledLiveClockSync ?? internalLiveClockSync;
  const clockSnapshot = controlledClockSnapshot ?? internalClockSnapshot;
  const atmosphereState = controlledAtmosphere ?? internalAtmosphere;
  const setAtmosphereState = (next: MuseumAtmosphereState) => {
    if (onChangeAtmosphere) {
      onChangeAtmosphere(next);
    } else {
      setInternalLiveClockSync(false);
      setInternalAtmosphere(next);
    }
  };
  const toggleLiveClockSync = () => {
    if (onToggleLiveClockSync) {
      onToggleLiveClockSync();
    } else {
      setInternalLiveClockSync((prev) => {
        const next = !prev;
        if (next) {
          const snap = resolveAtmosphereFromClock(new Date());
          setInternalClockSnapshot(snap);
          setInternalAtmosphere(snap.state);
        }
        return next;
      });
    }
  };

  const computedAtmosphere = useMemo(
    () => computeAtmosphereLighting(atmosphereState),
    [atmosphereState]
  );

  const {
    language,
    setLanguage,
    evidenceLayerMode,
    setEvidenceLayerMode,
    vrMode,
    setVrMode,
    savedArtefactIds,
    savedNotes,
    viewedDossierArtefactIds,
    markArtefactDossierViewed,
    toggleSaveArtefact,
    highContrast,
    setHighContrast,
    textScale,
    setTextScale,
    isSpeaking,
    spokenCaption,
    speakNarration,
    stopNarration,
    setExhibitionModalOpen,
  } = useMuseumExperience();

  const { reducedMotion, setDirectoryOpen } = useArchiveRouter();

  const [atmospherePanelOpen, setAtmospherePanelOpen] = useState(false);
  const [infoCardOpen, setInfoCardOpen] = useState(false);
  const [accessPanelOpen, setAccessPanelOpen] = useState(false);
  const [audioPanelOpen, setAudioPanelOpen] = useState(false);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [candlelightFlicker, setCandlelightFlicker] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('gwm-candlelight-flicker');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [smokeDrift, setSmokeDrift] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('gwm-smoke-drift');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('gwm-candlelight-flicker', String(candlelightFlicker));
    } catch {
      /* ignore storage errors */
    }
  }, [candlelightFlicker]);

  useEffect(() => {
    try {
      window.localStorage.setItem('gwm-smoke-drift', String(smokeDrift));
    } catch {
      /* ignore storage errors */
    }
  }, [smokeDrift]);

  const [soundscape, setSoundscape] = useState<SoundscapeSnapshot>(() => museumAudio.getSnapshot());
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [xrStatusMsg, setXrStatusMsg] = useState<string | null>(null);
  const [chamberFocus, setChamberFocus] = useState<'model' | 'relic'>('model');
  const [selectedBattleId, setSelectedBattleId] = useState<string | null>(null);
  const [focusBattleSignal, setFocusBattleSignal] = useState(0);
  const [battleCutawayActive, setBattleCutawayActive] = useState(false);
  const [activeBattleHotspotId, setActiveBattleHotspotId] = useState<string | null>(null);
  const [exhibitInfoCard, setExhibitInfoCard] = useState<{
    artefact: ArtefactRecord;
    battle?: BattleRecord;
  } | null>(null);
  const exhibitCardScrollRef = useRef<HTMLDivElement>(null);
  const [exhibitScrollState, setExhibitScrollState] = useState({
    canScrollUp: false,
    canScrollDown: false,
  });

  const syncExhibitScrollState = () => {
    const node = exhibitCardScrollRef.current;
    if (!node) {
      setExhibitScrollState({ canScrollUp: false, canScrollDown: false });
      return;
    }
    setExhibitScrollState({
      canScrollUp: node.scrollTop > 4,
      canScrollDown: node.scrollTop + node.clientHeight < node.scrollHeight - 4,
    });
  };

  useEffect(() => {
    const node = exhibitCardScrollRef.current;
    if (node) node.scrollTop = 0;
    const raf = window.requestAnimationFrame(syncExhibitScrollState);
    const t = window.setTimeout(syncExhibitScrollState, 180);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [exhibitInfoCard?.artefact.id]);

  const scrollExhibitCardBy = (delta: number) => {
    const node = exhibitCardScrollRef.current;
    if (!node) return;
    node.scrollBy({ top: delta, behavior: 'smooth' });
  };
  const [inspectorModalState, setInspectorModalState] = useState<{
    artefact: ArtefactRecord;
    battle?: BattleRecord;
    initialTab?: InspectorTabId;
  } | null>(null);
  const initialBypassVeil =
    hideBootVeil ||
    reducedMotion ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1');
  const [sceneReady, setSceneReady] = useState(initialBypassVeil);
  const [veilDismissed, setVeilDismissed] = useState(initialBypassVeil);
  const [eraFilter, setEraFilter] = useState<'all' | 'ww1' | 'ww2'>('all');
  const [chamberNoticeOpen, setChamberNoticeOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [galleryVeilFactIdx, setGalleryVeilFactIdx] = useState<number | null>(null);
  const [explodeSpread, setExplodeSpread] = useState(0);
  const [portalGlideVeil, setPortalGlideVeil] = useState(false);
  const [selectedAtlasYear, setSelectedAtlasYear] = useState<number>(1916);
  const [atlasCutawayActive, setAtlasCutawayActive] = useState<boolean>(false);
  const [activeAtlasHotspotId, setActiveAtlasHotspotId] = useState<string | null>(null);
  const [selectedAviationArtefactId, setSelectedAviationArtefactId] = useState<string>(
    () => AVIATION_HALL_STATIONS[0]?.artefactId ?? 'art-spitfire-study'
  );
  const [focusAviationSignal, setFocusAviationSignal] = useState<number>(0);
  const [aviationCutawayActive, setAviationCutawayActive] = useState<boolean>(false);
  const [activeAviationHotspotId, setActiveAviationHotspotId] = useState<string | null>(null);
  const [battleCrossSectionOpen, setBattleCrossSectionOpen] = useState<boolean>(false);
  const [selectedFilmId, setSelectedFilmId] = useState<string>(
    () => DOCUMENTARY_FILMS[0]?.id ?? 'film-western-front'
  );
  const [auditoriumCutawayActive, setAuditoriumCutawayActive] = useState<boolean>(false);
  const [activeAuditoriumHotspotId, setActiveAuditoriumHotspotId] = useState<string | null>(null);
  const [walkMode, setWalkMode] = useState<boolean>(false);
  const [quizOpen, setQuizOpen] = useState<boolean>(false);
  const [nearbyDoorway, setNearbyDoorway] = useState<RoomDoorwayDef | null>(null);
  const [comparatorState, setComparatorState] = useState<{
    open: boolean;
    tab: ComparatorTab;
    artefactId?: string | null;
    battleId?: string | null;
  }>({ open: false, tab: 'artefacts', artefactId: null, battleId: null });
  const touchWalkRef = useRef<TouchWalkState>({ forward: 0, strafe: 0, turn: 0, sprint: false });
  const canvasInvalidateRef = useRef<(() => void) | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(spiralProgress);
  progressRef.current = spiralProgress;
  const chamberReturnModeRef = useRef<SpatialViewMode>('amphitheatre');
  const galleryVeilTimerRef = useRef<number | null>(null);
  const portalGlideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setChamberFocus('model');
    setExhibitInfoCard(null);
    setHoveredLabel(null);
    setChamberNoticeOpen(false);
    setShareCopied(false);
    setExplodeSpread(0);
    setBattleCutawayActive(false);
    setActiveBattleHotspotId(null);
    setAtlasCutawayActive(false);
    setActiveAtlasHotspotId(null);
    setAviationCutawayActive(false);
    setActiveAviationHotspotId(null);
    setAuditoriumCutawayActive(false);
    setActiveAuditoriumHotspotId(null);
    setBattleCrossSectionOpen(false);
    setNearbyDoorway(null);
    if (typeof document !== 'undefined') {
      document.body.style.cursor = '';
    }
    setInfoCardOpen(false);
    if (viewMode !== 'chamber') {
      chamberReturnModeRef.current = viewMode;
    }
    if (viewMode === 'room_ww1_battles') {
      setFocusBattleSignal(0);
      setSelectedBattleId((prev) =>
        BATTLES.some((b) => b.id === prev && b.period === 'ww1') ? prev : 'battle-verdun'
      );
    } else if (viewMode === 'room_ww2_battles') {
      setFocusBattleSignal(0);
      setSelectedBattleId((prev) =>
        BATTLES.some((b) => b.id === prev && b.period === 'ww2') ? prev : 'battle-britain'
      );
    } else if (viewMode === 'wing_aviation') {
      setFocusAviationSignal(0);
    }
  }, [viewMode, resetSignal]);

  useEffect(() => {
    setChamberNoticeOpen(false);
    setShareCopied(false);
    setExplodeSpread(0);
  }, [activeArtefact?.id]);

  useEffect(() => {
    return () => {
      if (galleryVeilTimerRef.current !== null) {
        window.clearTimeout(galleryVeilTimerRef.current);
      }
      if (portalGlideTimerRef.current !== null) {
        window.clearTimeout(portalGlideTimerRef.current);
      }
    };
  }, []);

  const triggerPortalVeil = () => {
    if (reducedMotion) return;
    if (portalGlideTimerRef.current !== null) {
      window.clearTimeout(portalGlideTimerRef.current);
    }
    setPortalGlideVeil(true);
    portalGlideTimerRef.current = window.setTimeout(() => {
      setPortalGlideVeil(false);
      portalGlideTimerRef.current = null;
    }, 420);
  };

  const triggerDiscoverExterior = (mode: SpatialViewMode) => {
    if (mode === 'amphitheatre' && !reducedMotion) {
      if (galleryVeilTimerRef.current !== null) {
        window.clearTimeout(galleryVeilTimerRef.current);
      }
      setGalleryVeilFactIdx(Math.floor(Math.random() * CHAMBER_FACTS_INTERSTITIAL.length));
      galleryVeilTimerRef.current = window.setTimeout(() => {
        setGalleryVeilFactIdx(null);
        galleryVeilTimerRef.current = null;
      }, 1250);
    }
    if (onDiscoverExteriorStop) {
      onDiscoverExteriorStop(mode);
    } else {
      onChangeViewMode(mode);
    }
  };

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      // Never hijack wheel events originating inside scrollable artefact descriptions, dossiers, or overlays
      const target = e.target;
      if (target instanceof Element) {
        if (
          target.closest(
            '[data-scroll-panel="true"], [data-testid="exhibit-info-card"], [data-testid="archival-hotspot-popup"], [role="dialog"], aside'
          )
        ) {
          return;
        }
        let cursor: Element | null = target;
        while (cursor && cursor !== el) {
          const style = window.getComputedStyle(cursor);
          const overflowY = style.overflowY;
          if (
            (overflowY === 'auto' || overflowY === 'scroll') &&
            cursor.scrollHeight > cursor.clientHeight + 1
          ) {
            return;
          }
          cursor = cursor.parentElement;
        }
      }
      if (
        !shouldWheelAdvanceSpiralRamp({
          enteredMuseum,
          viewMode,
          rotundaExploreMode,
          vrMode,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
        })
      ) {
        return;
      }
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 1) return;
      e.preventDefault();
      const next = Math.max(0, Math.min(1, progressRef.current + delta * 0.00065));
      progressRef.current = next;
      onSpiralProgressChange(next);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [enteredMuseum, viewMode, rotundaExploreMode, vrMode, onSpiralProgressChange]);

  const threeDArtefacts = useMemo(
    () => ARTEFACTS.filter((a) => a.model3DType !== 'none'),
    []
  );

  const displayedArtefacts = useMemo(() => {
    if (viewMode === 'amphitheatre') {
      if (eraFilter === 'ww1') return threeDArtefacts.filter((a) => a.period === 'ww1');
      if (eraFilter === 'ww2') return threeDArtefacts.filter((a) => a.period === 'ww2');
      return threeDArtefacts;
    }
    return artefacts;
  }, [viewMode, eraFilter, threeDArtefacts, artefacts]);

  const cycleArtefact = (delta: number) => {
    const pool = displayedArtefacts.some((a) => a.model3DType !== 'none')
      ? displayedArtefacts.filter((a) => a.model3DType !== 'none')
      : threeDArtefacts;
    if (pool.length === 0) return;
    const currentIdx = Math.max(
      0,
      pool.findIndex((a) => a.id === activeArtefact?.id)
    );
    const nextIdx = (currentIdx + delta + pool.length) % pool.length;
    museumAudio.playStepChime();
    onSelectArtefact(pool[nextIdx]);
  };

  const keyHandlersRef = useRef({
    enteredMuseum,
    viewMode,
    vrMode,
    walkMode,
    selectedBattleHasModel:
      (viewMode === 'room_ww1_battles' || viewMode === 'room_ww2_battles') &&
      Boolean(
        computeBattleHallStations(
          viewMode === 'room_ww2_battles' ? 'ww2' : 'ww1',
          BATTLES,
          ARTEFACTS
        ).find((st) => st.battle.id === selectedBattleId)?.displayKind !== 'photoframe'
      ),
    onOpenFloorplan,
    onStepExteriorStop,
    cycleArtefact,
    onStepGallery,
    setVrMode,
    setBattleCutawayActive,
    setAviationCutawayActive,
  });
  keyHandlersRef.current = {
    enteredMuseum,
    viewMode,
    vrMode,
    walkMode,
    selectedBattleHasModel:
      (viewMode === 'room_ww1_battles' || viewMode === 'room_ww2_battles') &&
      Boolean(
        computeBattleHallStations(
          viewMode === 'room_ww2_battles' ? 'ww2' : 'ww1',
          BATTLES,
          ARTEFACTS
        ).find((st) => st.battle.id === selectedBattleId)?.displayKind !== 'photoframe'
      ),
    onOpenFloorplan,
    onStepExteriorStop,
    cycleArtefact,
    onStepGallery,
    setVrMode,
    setBattleCutawayActive,
    setAviationCutawayActive,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const cur = keyHandlersRef.current;
      if (e.key.toLowerCase() === 'm') {
        cur.onOpenFloorplan();
      } else if (e.key.toLowerCase() === 'e' && cur.selectedBattleHasModel) {
        museumAudio.playStepChime();
        cur.setBattleCutawayActive((prev) => !prev);
      } else if (e.key.toLowerCase() === 'e' && cur.viewMode === 'wing_aviation') {
        museumAudio.playStepChime();
        cur.setAviationCutawayActive((prev) => !prev);
      } else if (e.key === 'ArrowRight' && !(cur.walkMode && cur.vrMode !== 'stereoscopic')) {
        if (!cur.enteredMuseum) cur.onStepExteriorStop?.(1);
        else if (cur.viewMode === 'chamber') cur.cycleArtefact(1);
        else cur.onStepGallery(1);
      } else if (e.key === 'ArrowLeft' && !(cur.walkMode && cur.vrMode !== 'stereoscopic')) {
        if (!cur.enteredMuseum) cur.onStepExteriorStop?.(-1);
        else if (cur.viewMode === 'chamber') cur.cycleArtefact(-1);
        else cur.onStepGallery(-1);
      } else if (e.key === 'Escape' && cur.vrMode === 'stereoscopic') {
        cur.setVrMode('standard');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const isAutostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    if (hideBootVeil || reducedMotion || isAutostart) {
      setSceneReady(true);
      setVeilDismissed(true);
      return;
    }
    const failsafe = window.setTimeout(() => {
      setSceneReady(true);
      setVeilDismissed(true);
    }, 950);
    return () => window.clearTimeout(failsafe);
  }, [hideBootVeil, reducedMotion]);

  useEffect(() => {
    if (!sceneReady || veilDismissed) return;
    const fadeTimer = window.setTimeout(() => setVeilDismissed(true), 420);
    return () => window.clearTimeout(fadeTimer);
  }, [sceneReady, veilDismissed]);

  useEffect(() => {
    const unsubscribe = museumAudio.subscribe(setSoundscape);
    return () => {
      unsubscribe();
      museumAudio.stop();
    };
  }, []);

  useEffect(() => {
    museumAudio.syncSceneContext(viewMode);
  }, [viewMode]);

  const handleToggleAudioPanel = () => {
    setAudioPanelOpen((o) => !o);
    setAtmospherePanelOpen(false);
    setAccessPanelOpen(false);
  };

  const selectPreset = (presetId: AtmospherePresetId) => {
    setAtmosphereState(getAtmosphereDefaults(presetId));
  };

  const handleTryWebXR = async () => {
    try {
      const nav = navigator as Navigator & {
        xr?: { isSessionSupported?: (mode: string) => Promise<boolean> };
      };
      if (nav.xr && typeof nav.xr.isSessionSupported === 'function') {
        const supported = await nav.xr.isSessionSupported('immersive-vr');
        if (supported) {
          setXrStatusMsg('WebXR Headset detected — Stereoscopic StereoCamera calibrated.');
          return;
        }
      }
      setXrStatusMsg('Dual-Eye Stereoscopic WebVR active for browser optics.');
    } catch {
      setXrStatusMsg('Dual-Eye Stereoscopic WebVR active for browser optics.');
    }
  };

  const isWingChamber =
    viewMode === 'wing_atlas' ||
    viewMode === 'wing_aviation' ||
    viewMode === 'wing_remembrance' ||
    viewMode === 'wing_auditorium';
  const activeWingCfg = isWingChamber ? WING_CHAMBER_CONFIG[viewMode] : null;

  const isBattleVestibule = viewMode === 'vestibule_ww1' || viewMode === 'vestibule_ww2';
  const activeBattleVestibule = isBattleVestibule ? BATTLE_VESTIBULE_CONFIG[viewMode] : null;

  const isBattleHall = viewMode === 'room_ww1_battles' || viewMode === 'room_ww2_battles';
  const battleHallPeriod: 'ww1' | 'ww2' = viewMode === 'room_ww2_battles' ? 'ww2' : 'ww1';
  const battleStations = useMemo(
    () => (isBattleHall ? computeBattleHallStations(battleHallPeriod, BATTLES, ARTEFACTS) : []),
    [isBattleHall, battleHallPeriod]
  );
  const selectedBattleStation =
    battleStations.find((st) => st.battle.id === selectedBattleId) ?? battleStations[0] ?? null;
  const selectedBattleHotspots = useMemo(
    () =>
      selectedBattleStation && selectedBattleStation.displayKind !== 'photoframe'
        ? getArtefactHotspots(selectedBattleStation.artefact.model3DType)
        : [],
    [selectedBattleStation]
  );
  const activeBattleHotspot = useMemo(
    () => selectedBattleHotspots.find((h) => h.id === activeBattleHotspotId) ?? null,
    [selectedBattleHotspots, activeBattleHotspotId]
  );

  useEffect(() => {
    setBattleCutawayActive(false);
    setActiveBattleHotspotId(null);
  }, [selectedBattleId]);

  const activeForensic =
    activeArtefact && activeArtefact.model3DType !== 'none'
      ? ARTEFACT_FORENSICS[activeArtefact.model3DType]
      : null;
  const activeCollectStatus = activeArtefact
    ? getRelicCollectStatus(activeArtefact.id, viewedDossierArtefactIds, savedArtefactIds)
    : 'locked';
  const isSavedActive = activeCollectStatus === 'collected';

  useEffect(() => {
    if (exhibitInfoCard?.artefact.id) {
      markArtefactDossierViewed(exhibitInfoCard.artefact.id);
    }
  }, [exhibitInfoCard?.artefact.id, markArtefactDossierViewed]);

  const totalStops = AMPHITHEATRE_SANCTUARY_STOPS.length;
  const normalizedStopIdx = ((exteriorStopIndex % totalStops) + totalStops) % totalStops;
  const currentStop = AMPHITHEATRE_SANCTUARY_STOPS[normalizedStopIdx];
  const prevStop = AMPHITHEATRE_SANCTUARY_STOPS[(normalizedStopIdx - 1 + totalStops) % totalStops];
  const nextStop = AMPHITHEATRE_SANCTUARY_STOPS[(normalizedStopIdx + 1) % totalStops];

  const courtyardTotal = ROTUNDA_COURTYARD_STOPS.length;
  const normalizedCourtyardIdx =
    ((rotundaCourtyardStopIndex % courtyardTotal) + courtyardTotal) % courtyardTotal;
  const currentCourtyardStop = ROTUNDA_COURTYARD_STOPS[normalizedCourtyardIdx];
  const prevCourtyardStop =
    ROTUNDA_COURTYARD_STOPS[(normalizedCourtyardIdx - 1 + courtyardTotal) % courtyardTotal];
  const nextCourtyardStop =
    ROTUNDA_COURTYARD_STOPS[(normalizedCourtyardIdx + 1) % courtyardTotal];

  // Adaptive legibility on luminous cream white & pale pinkish marble halls vs twilight/spotlight
  const isMistHall = viewMode === 'amphitheatre' || viewMode === 'chamber' || viewMode === 'rotunda';
  const isLightMistSurface =
    (isMistHall || isBattleVestibule || isBattleHall) &&
    (atmosphereState.preset === 'daylight' || atmosphereState.preset === 'dawn');

  const chamberTheme = useMemo(
    () => resolveChamberStudioTheme(activeArtefact ?? undefined, ARTEFACTS),
    [activeArtefact]
  );
  const isChamberDarkPlaster = viewMode === 'chamber' && chamberTheme.isDarkBackdrop;
  const useLightSurfaceHud = isLightMistSurface && !isChamberDarkPlaster;

  const activeAtlasPin =
    ATLAS_CAMPAIGN_PINS.find((p) => p.year === selectedAtlasYear) ?? ATLAS_CAMPAIGN_PINS[1];
  const atlasYearEvents = useMemo(
    () => TIMELINE_EVENTS.filter((ev) => ev.year === selectedAtlasYear).slice(0, 2),
    [selectedAtlasYear]
  );
  const atlasYearBattles = useMemo(
    () =>
      BATTLES.filter(
        (b) => selectedAtlasYear >= b.startYear && selectedAtlasYear <= b.endYear
      ).slice(0, 2),
    [selectedAtlasYear]
  );
  const activeAviationStation =
    AVIATION_HALL_STATIONS.find((st) => st.artefactId === selectedAviationArtefactId) ??
    AVIATION_HALL_STATIONS[0];
  const activeAviationArtefact = useMemo(
    () => ARTEFACTS.find((a) => a.id === activeAviationStation?.artefactId) ?? null,
    [activeAviationStation]
  );
  const activeAviationHotspots = useMemo(
    () =>
      activeAviationArtefact && activeAviationArtefact.model3DType !== 'none'
        ? getArtefactHotspots(activeAviationArtefact.model3DType)
        : [],
    [activeAviationArtefact]
  );
  const activeAviationHotspot = useMemo(
    () => activeAviationHotspots.find((h) => h.id === activeAviationHotspotId) ?? null,
    [activeAviationHotspots, activeAviationHotspotId]
  );
  useEffect(() => {
    setAviationCutawayActive(false);
    setActiveAviationHotspotId(null);
  }, [selectedAviationArtefactId]);
  const activeAtlasHotspot = useMemo(
    () => getAtlasHotspotById(activeAtlasHotspotId),
    [activeAtlasHotspotId]
  );
  const activeWingFilm = useMemo(
    () => DOCUMENTARY_FILMS.find((f) => f.id === selectedFilmId) ?? DOCUMENTARY_FILMS[0],
    [selectedFilmId]
  );
  const activeAuditoriumHotspot = useMemo(
    () => getAuditoriumHotspotById(activeAuditoriumHotspotId),
    [activeAuditoriumHotspotId]
  );

  return (
    <div
      ref={viewportRef}
      className="relative w-full h-full bg-[#F6F3EC] overflow-hidden"
      data-testid="virtual-museum-3d-viewport"
      data-mode={viewMode}
      data-gallery={gallery.id}
      data-walk-mode={walkMode ? 'true' : 'false'}
      data-nearby-door={nearbyDoorway?.id ?? ''}
      data-atmosphere={atmosphereState.preset}
      data-atmosphere-live-clock={liveClockSync ? 'true' : 'false'}
      data-atmosphere-phase={
        liveClockSync ? clockSnapshot.phaseId : `manual_${atmosphereState.preset}`
      }
      data-forensic-layer={evidenceLayerMode}
      data-explode-spread={explodeSpread.toFixed(2)}
      data-vr-mode={vrMode}
      data-soundscape-enabled={soundscape.enabled ? 'true' : 'false'}
      data-soundscape-zone={soundscape.activeZone}
      data-soundscape-preset={soundscape.preset}
      data-soundscape-autosync={soundscape.autoMatchScene ? 'true' : 'false'}
    >
      <R3FErrorBoundary
        onError={onWebGLUnavailable}
        fallback={
          <div className="w-full h-full flex items-center justify-center bg-[#1B1D21] text-[#F6F3EC] font-mono text-xs">
            3D WebGL viewport unavailable — switching to 2D Conservation Mode
          </div>
        }
      >
        <Canvas
          className="touch-none"
          frameloop={isSoftwareGl ? 'demand' : 'always'}
          shadows={!isSoftwareGl ? 'percentage' : false}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{
            fov: 46,
            position: [0.0, 2.85, 13.2],
            near: 0.1,
            far: 180,
          }}
          gl={{
            antialias: !isSoftwareGl,
            preserveDrawingBuffer: isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            setSceneReady(true);
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              onWebGLUnavailable();
            });
          }}
        >
          <R3FRotundaRig
            gallery={gallery}
            viewMode={viewMode}
            chamberFocus={chamberFocus}
            exteriorStopIndex={normalizedStopIdx}
            rotundaExploreMode={rotundaExploreMode}
            rotundaCourtyardStopIndex={normalizedCourtyardIdx}
            spiralProgress={
              viewMode === 'rotunda' && rotundaExploreMode === 'spiral' ? spiralProgress : undefined
            }
            artefacts={displayedArtefacts}
            activeArtefact={activeArtefact}
            selectedBattleId={selectedBattleId}
            focusBattleSignal={focusBattleSignal}
            battleCutawayActive={battleCutawayActive}
            activeBattleHotspotId={activeBattleHotspotId}
            selectedAtlasYear={selectedAtlasYear}
            atlasCutawayActive={atlasCutawayActive}
            activeAtlasHotspotId={activeAtlasHotspotId}
            selectedAviationArtefactId={selectedAviationArtefactId}
            focusAviationSignal={focusAviationSignal}
            aviationCutawayActive={aviationCutawayActive}
            activeAviationHotspotId={activeAviationHotspotId}
            selectedFilmId={selectedFilmId}
            auditoriumCutawayActive={auditoriumCutawayActive}
            activeAuditoriumHotspotId={activeAuditoriumHotspotId}
            walkMode={walkMode}
            touchWalkRef={touchWalkRef}
            invalidateRef={canvasInvalidateRef}
            atmosphere={computedAtmosphere}
            wireframe={wireframeMode}
            evidenceLayerMode={evidenceLayerMode}
            explodeSpread={viewMode === 'chamber' ? explodeSpread : 0}
            vrMode={vrMode}
            isSoftwareGl={isSoftwareGl}
            reducedMotion={reducedMotion}
            pauseTicker={pauseTicker}
            candlelightFlicker={candlelightFlicker}
            smokeDrift={smokeDrift}
            resetSignal={resetSignal}
            onPortalTransitionPulse={triggerPortalVeil}
            onSelectArtefact={(art) => {
              museumAudio.playStepChime();
              onSelectArtefact(art);
            }}
            onSelectBattle={(battle: BattleRecord, art?: ArtefactRecord) => {
              museumAudio.playStepChime();
              setSelectedBattleId(battle.id);
              setFocusBattleSignal((s) => s + 1);
              if (art) onSelectArtefact(art);
            }}
            onSelectBattleHotspot={(hotspotId) => {
              museumAudio.playStepChime();
              setActiveBattleHotspotId((prev) => (prev === hotspotId ? null : hotspotId));
            }}
            onSelectAtlasYear={(yr) => {
              museumAudio.playStepChime();
              setSelectedAtlasYear(yr);
            }}
            onSelectAtlasHotspot={(hotspotId) => {
              museumAudio.playStepChime();
              setActiveAtlasHotspotId((prev) => {
                const next = prev === hotspotId ? null : hotspotId;
                if (next && shouldAutoOpenCutawayForHotspot(getAtlasHotspotById(next))) {
                  setAtlasCutawayActive(true);
                }
                return next;
              });
            }}
            onSelectAviationArtefact={(artefactId) => {
              museumAudio.playStepChime();
              setSelectedAviationArtefactId(artefactId);
              setFocusAviationSignal((s) => s + 1);
              const found = ARTEFACTS.find((a) => a.id === artefactId);
              if (found) onSelectArtefact(found);
            }}
            onSelectAviationHotspot={(hotspotId) => {
              museumAudio.playStepChime();
              setActiveAviationHotspotId((prev) => (prev === hotspotId ? null : hotspotId));
              setFocusAviationSignal((s) => s + 1);
            }}
            onSelectFilm={(fid) => {
              museumAudio.playStepChime();
              setSelectedFilmId(fid);
            }}
            onSelectAuditoriumHotspot={(hotspotId) => {
              museumAudio.playStepChime();
              setActiveAuditoriumHotspotId((prev) => {
                const next = prev === hotspotId ? null : hotspotId;
                if (next && shouldAutoOpenCutawayForHotspot(getAuditoriumHotspotById(next))) {
                  setAuditoriumCutawayActive(true);
                }
                return next;
              });
            }}
            onNearbyDoorwayChange={setNearbyDoorway}
            onSelectGalleryById={(id) => {
              museumAudio.playStepChime();
              onSelectGalleryById(id);
            }}
            onInspectExhibit={(art, battle) => {
              museumAudio.playStepChime();
              onSelectArtefact(art);
              if (battle) setSelectedBattleId(battle.id);
              setExhibitInfoCard({ artefact: art, battle });
            }}
            onChangeViewMode={(mode) => {
              onChangeViewMode(mode);
            }}
            onExitVestibuleToGateway={() => {
              museumAudio.playStepChime();
              onChangeViewMode('rotunda');
            }}
            onToggleChamberFocus={() =>
              setChamberFocus((prev) => (prev === 'model' ? 'relic' : 'model'))
            }
            onNavigatePortal={onNavigatePortal}
            onOpenWing={onOpenWing}
            onToggleDossier={onToggleDossier}
            onHoverLabel={setHoveredLabel}
          />
        </Canvas>
      </R3FErrorBoundary>

      {/* Brief Warm Cream Architectural Entrance Reveal (only if full opening sequence bypassed) */}
      <AnimatePresence>
        {!hideBootVeil && !veilDismissed && !reducedMotion && (
          <motion.div
            key="museum-loading-veil"
            initial={{ opacity: 1 }}
            animate={{ opacity: sceneReady ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-between bg-[#FFFFFF] text-[#0B0B0B] py-10 px-6"
            aria-hidden="true"
          >
            <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#3D6EF2] font-semibold">
              The Great War Museum · 1914–1945
            </div>

            <div className="flex items-center gap-4 sm:gap-5 select-none">
              <span className="font-sans text-4xl sm:text-5xl font-light tracking-tight text-[#0B0B0B]">
                load
              </span>
              <span className="w-11 h-11 rounded-none bg-[#0B0B0B] text-[#FFFFFF] border border-[#3D6EF2] flex items-center justify-center shadow-sm">
                <Compass className="w-5 h-5 text-[#3D6EF2]" aria-hidden="true" />
              </span>
              <span className="font-sans text-4xl sm:text-5xl font-light tracking-tight text-[#0B0B0B]">
                ing
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 opacity-80">
              <div className="w-16 h-0.5 bg-[#0B0B0B]" />
              <div className="w-12 h-0.5 bg-[#3D6EF2]" />
              <div className="w-8 h-0.5 bg-[#0B0B0B]/40" />
              <div className="w-4 h-0.5 bg-[#0B0B0B]/20" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Brief Warm Limestone Mist Pulse During Doorway Arch Glide */}
      <AnimatePresence>
        {portalGlideVeil && (
          <motion.div
            key="portal-glide-veil"
            data-testid="portal-glide-veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.42 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="pointer-events-none fixed inset-0 z-30 bg-[#FFFFFF] backdrop-blur-[1px]"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Dual-Eye Stereoscopic VR Optical Overlay */}
      {vrMode === 'stereoscopic' && (
        <div
          aria-label="Stereoscopic VR Optics Viewport"
          className="pointer-events-none fixed inset-0 z-30 flex items-stretch justify-center"
        >
          <div className="flex-1 border-r-2 border-[#0B0B0B] shadow-[inset_0_0_90px_rgba(11,11,11,0.72)] relative flex items-center justify-center">
            <div className="w-2.5 h-2.5 rounded-full border border-[#3D6EF2]" />
          </div>
          <div className="flex-1 border-l-2 border-[#0B0B0B] shadow-[inset_0_0_90px_rgba(11,11,11,0.72)] relative flex items-center justify-center">
            <div className="w-2.5 h-2.5 rounded-full border border-[#3D6EF2]" />
          </div>

          <div className="pointer-events-auto absolute top-22 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 bg-[#FFFFFF]/95 backdrop-blur-md border border-[#0B0B0B] rounded-none px-5 py-2 shadow-lg">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
              <Glasses className="w-4 h-4" aria-hidden="true" />
              <span>Dual-Eye Stereoscopic VR · IPD 64mm</span>
            </span>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={handleTryWebXR}
              className="px-3 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] font-mono text-[10px] uppercase cursor-pointer"
            >
              Detect WebXR
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                setXrStatusMsg(null);
                setVrMode('standard');
              }}
              className="px-3.5 py-1 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] font-semibold font-mono text-[10px] uppercase cursor-pointer"
            >
              {translate(language, 'exitVr')}
            </button>
            {xrStatusMsg && (
              <p className="w-full text-center font-mono text-[10px] text-[#0B0B0B]/80 pt-1">
                {xrStatusMsg}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ACTIVE 3D MUSEUM HUD: ROTUNDA STARTER, GALLERY HALLS, VESTIBULES & 360 */}
      {/* ===================================================================== */}
      {vrMode !== 'stereoscopic' && (
        <>
          {/* Top-Left Minimal Outline Back Button & Sibling Navigation Pills */}
          <div className="absolute top-[4.25rem] left-3 sm:top-5 sm:left-8 z-20 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {viewMode !== 'rotunda' && (
              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="hud-primary-back-btn"
                onClick={() => {
                  setInfoCardOpen(false);
                  if (viewMode === 'chamber') {
                    const backTarget = chamberReturnModeRef.current;
                    onChangeViewMode(backTarget === 'chamber' ? 'amphitheatre' : backTarget);
                  } else if (viewMode === 'room_ww1_battles') {
                    onChangeViewMode('vestibule_ww1');
                  } else if (viewMode === 'room_ww2_battles') {
                    onChangeViewMode('vestibule_ww2');
                  } else {
                    onChangeViewMode('rotunda');
                  }
                }}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-none border border-[#0B0B0B]/45 bg-[#FFFFFF]/36 backdrop-blur-[4px] text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:border-[#0B0B0B] hover:[text-shadow:none] font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {viewMode === 'chamber'
                    ? chamberReturnModeRef.current === 'room_ww1_battles'
                      ? 'Back to WWI Battles'
                      : chamberReturnModeRef.current === 'room_ww2_battles'
                      ? 'Back to WWII Battles'
                      : chamberReturnModeRef.current === 'vestibule_ww1'
                      ? 'Back to WWI Vestibule'
                      : chamberReturnModeRef.current === 'vestibule_ww2'
                      ? 'Back to WWII Vestibule'
                      : 'Back to Gallery'
                    : viewMode === 'room_ww1_battles'
                    ? 'Back to WWI Vestibule'
                    : viewMode === 'room_ww2_battles'
                    ? 'Back to WWII Vestibule'
                    : 'Back to Rotunda'}
                </span>
              </button>
            )}

            {(isBattleHall || viewMode === 'chamber') && (
              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="hud-return-rotunda-btn"
                onClick={() => {
                  setInfoCardOpen(false);
                  onChangeViewMode('rotunda');
                }}
                className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-none border border-[#0B0B0B]/40 bg-[#FFFFFF]/32 backdrop-blur-[4px] text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:border-[#0B0B0B] hover:[text-shadow:none] font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer"
              >
                Rotunda
              </button>
            )}

            {viewMode === 'rotunda' && (
              <>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="hud-rotunda-gallery-btn"
                  onClick={() => {
                    setInfoCardOpen(false);
                    onChangeViewMode('amphitheatre');
                  }}
                  className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-none border border-[#0B0B0B]/40 bg-[#FFFFFF]/32 backdrop-blur-[4px] text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:border-[#0B0B0B] hover:[text-shadow:none] font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer"
                >
                  Gallery Hall
                </button>
                {rotundaExploreMode === 'spiral' && onSelectRotundaExploreMode && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="hud-courtyard-vista-btn"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onSelectRotundaExploreMode('courtyard');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-none border border-[#0B0B0B]/40 bg-[#FFFFFF]/32 backdrop-blur-[4px] text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:border-[#0B0B0B] hover:[text-shadow:none] font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Courtyard Vista</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* Subtle Hover Object Feedback Chip (bottom-aligned center-top when hovering 3D object) */}
          {hoveredLabel && (
            <div className="pointer-events-none absolute top-22 left-1/2 -translate-x-1/2 z-15 px-3.5 py-1 rounded-none bg-[#FFFFFF]/95 backdrop-blur-sm border border-[#0B0B0B] text-[#0B0B0B] text-xs font-medium shadow-sm">
              {hoveredLabel}
            </div>
          )}

          {/* =============================================================== */}
          {/* STATE 3: SINGLE-OBJECT 360° CONSERVATION STAGE                  */}
          {/* =============================================================== */}
          {viewMode === 'chamber' && activeArtefact && (
            <>
              {isChamberDarkPlaster && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-56 z-10 bg-gradient-to-t from-[#241712]/55 via-[#241712]/18 to-transparent"
                />
              )}

              {/* Mid-Left & Mid-Right Architectural Object Cyclers */}
              <button
                type="button"
                onClick={() => cycleArtefact(-1)}
                aria-label="Previous gallery artefact"
                className={`absolute left-3 sm:left-7 top-1/2 -translate-y-1/2 z-25 w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                  useLightSurfaceHud
                    ? 'border-[#C9C0B2] bg-[#FAF8F4]/92 text-[#1B1D21] hover:bg-[#FFFFFF] shadow-sm'
                    : 'border-[#FAF8F4]/35 bg-[#1B1D21]/68 text-[#FAF8F4] hover:bg-[#FAF8F4] hover:text-[#1B1D21]'
                }`}
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => cycleArtefact(1)}
                aria-label="Next gallery artefact"
                className={`absolute right-3 sm:right-7 top-1/2 -translate-y-1/2 z-25 w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                  useLightSurfaceHud
                    ? 'border-[#C9C0B2] bg-[#FAF8F4]/92 text-[#1B1D21] hover:bg-[#FFFFFF] shadow-sm'
                    : 'border-[#FAF8F4]/35 bg-[#1B1D21]/68 text-[#FAF8F4] hover:bg-[#FAF8F4] hover:text-[#1B1D21]'
                }`}
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* Bottom-Left Archival Identity + Save & Share Buttons */}
              <div className="absolute bottom-16 sm:bottom-8 left-4 sm:left-8 right-4 sm:right-auto z-20 max-w-md space-y-2.5 sm:space-y-3 text-[#0B0B0B]">
                <div className="rounded-none border border-[#0B0B0B] px-4 py-3 shadow-lg bg-[#FFFFFF]/94 backdrop-blur-sm text-[#0B0B0B]">
                  <p className="text-[11px] uppercase tracking-[0.14em] font-mono text-[#555555]">
                    Inventory Number
                  </p>
                  <p className="font-mono text-xs tabular-nums font-semibold text-[#3D6EF2]">
                    #{activeArtefact.archivalReference}
                  </p>
                  <h2 className="font-sans text-xl sm:text-[30px] font-light tracking-tight leading-[1.1] mt-1 text-[#0B0B0B]">
                    {activeArtefact.name}
                  </h2>
                </div>

                {/* Compact Exploded Forensic Layer Inspection Bar */}
                <div className="rounded-none border border-[#0B0B0B] px-3.5 py-2.5 shadow-md space-y-2 bg-[#FFFFFF]/94 backdrop-blur-sm text-[#0B0B0B]">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="chamber-explode-toggle"
                      aria-pressed={explodeSpread > 0.05}
                      onClick={() => {
                        museumAudio.playStepChime();
                        setExplodeSpread((prev) => (prev > 0.05 ? 0 : 0.85));
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none border text-[11px] font-medium transition-colors cursor-pointer ${
                        explodeSpread > 0.05
                          ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                          : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{explodeSpread > 0.05 ? 'Assemble Specimen' : 'Explode Forensic Layers'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {activeArtefact.model3DType !== 'none' && (
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          data-testid="chamber-open-metallurgy-btn"
                          onClick={() => {
                            museumAudio.playStepChime();
                            setInspectorModalState({ artefact: activeArtefact });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                        >
                          <Box className="w-3 h-3" aria-hidden="true" />
                          <span>3D Assay</span>
                        </button>
                      )}
                      <span className="font-mono text-[10px] tabular-nums font-semibold text-[#3D6EF2]">
                        {Math.round(explodeSpread * 100)}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <input
                      type="range"
                      data-testid="chamber-explode-slider"
                      aria-label="Exploded forensic assembly spread"
                      min={0}
                      max={1}
                      step={0.05}
                      value={explodeSpread}
                      onChange={(e) => setExplodeSpread(parseFloat(e.target.value))}
                      className="flex-1 h-1.5 accent-[#3D6EF2] cursor-pointer"
                    />
                    <div className="flex items-center gap-1" role="group" aria-label="Forensic layer filter">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'original', label: 'Orig' },
                          { id: 'restored', label: 'Rest' },
                          { id: 'cgi', label: 'CGI' },
                        ] as const
                      ).map((opt) => {
                        const active = evidenceLayerMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => setEvidenceLayerMode(opt.id as ForensicLayerFilter)}
                            aria-pressed={active}
                            className={`px-1.5 py-0.5 rounded-none font-mono text-[10px] transition-colors cursor-pointer border ${
                              active
                                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                                : 'bg-[#FFFFFF] border-[#0B0B0B]/30 text-[#0B0B0B] hover:border-[#0B0B0B]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      if (activeCollectStatus === 'locked') {
                        markArtefactDossierViewed(activeArtefact.id);
                        onToggleDossier();
                      } else {
                        toggleSaveArtefact(activeArtefact.id);
                      }
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-none border text-xs font-medium transition-colors cursor-pointer ${
                      isSavedActive
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                        : 'border-[#0B0B0B] bg-[#FFFFFF]/95 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <span>
                      {activeCollectStatus === 'collected'
                        ? translate(language, 'savedInCollection')
                        : activeCollectStatus === 'collectable'
                        ? 'Collect Relic'
                        : 'Dossier to Collect'}
                    </span>
                    {activeCollectStatus === 'locked' ? (
                      <Lock className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    ) : (
                      <Heart
                        className={`w-3.5 h-3.5 ${isSavedActive ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="chamber-share-btn"
                    onClick={() => {
                      const shareUrl =
                        typeof window !== 'undefined'
                          ? `${window.location.origin}/museum?view=chamber&autostart=1&artefact=${activeArtefact.id}`
                          : '';
                      if (shareUrl && navigator.clipboard?.writeText) {
                        navigator.clipboard.writeText(shareUrl).catch(() => undefined);
                      }
                      setShareCopied(true);
                      window.setTimeout(() => setShareCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-none border border-[#0B0B0B] bg-[#FFFFFF]/95 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-xs font-medium transition-colors cursor-pointer"
                  >
                    {shareCopied ? (
                      <Check className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{shareCopied ? 'Copied' : 'Share'}</span>
                  </button>

                  {activeArtefact.imageKey && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() =>
                        setChamberFocus((prev) => (prev === 'model' ? 'relic' : 'model'))
                      }
                      aria-pressed={chamberFocus === 'relic'}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none border text-xs font-medium transition-colors cursor-pointer ${
                        chamberFocus === 'relic'
                          ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                          : 'border-[#0B0B0B] bg-[#FFFFFF]/95 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {chamberFocus === 'relic' ? '3D Sculpture' : 'Animated Relic'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() =>
                      isSpeaking
                        ? stopNarration()
                        : speakNarration(`${activeArtefact.name}. ${activeArtefact.description}`)
                    }
                    aria-label={isSpeaking ? 'Stop Audio Guide' : 'Play Audio Guide'}
                    className={`p-2 rounded-none border transition-colors cursor-pointer ${
                      isSpeaking
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                        : 'border-[#0B0B0B] bg-[#FFFFFF]/95 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {isSpeaking ? (
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="soundscape-panel-trigger"
                    onClick={handleToggleAudioPanel}
                    aria-label="Open historical ambient soundscapes panel"
                    aria-expanded={audioPanelOpen}
                    title="Historical Soundscapes & Audio Controls"
                    className={`p-2 rounded-none border text-xs font-medium transition-colors cursor-pointer ${
                      audioPanelOpen || soundscape.enabled
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                        : 'border-[#0B0B0B] bg-[#FFFFFF]/95 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Bottom-Center Scroll Cue to below-fold Archival Dossier */}
              <button
                type="button"
                data-testid="chamber-scroll-cue-btn"
                onClick={() => {
                  const target = document.getElementById('chamber-story-dossier');
                  if (target) {
                    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
                  } else {
                    onToggleDossier();
                  }
                }}
                className={`hidden md:flex flex-col items-center gap-1 absolute bottom-5 left-1/2 -translate-x-1/2 z-20 text-[11px] font-medium cursor-pointer transition-opacity hover:opacity-100 ${
                  useLightSurfaceHud ? 'text-[#1B1D21]/80' : 'text-[#FAF8F4]/88'
                }`}
              >
                <Mouse className="w-4 h-4" aria-hidden="true" />
                <span>Scroll to learn more</span>
              </button>

              {/* Bottom-Right "Info and Characteristics +" Card, Forensic Toggle & Digital 3D Notice Trigger */}
              <div className="absolute bottom-4 sm:bottom-8 right-4 sm:right-8 z-25 flex flex-col items-end gap-2.5 max-w-[calc(100vw-2rem)]">
                {infoCardOpen && (
                  <aside
                    aria-label="Object Characteristics and Forensic Evidence"
                    data-scroll-panel="true"
                    onWheel={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchMove={(e) => e.stopPropagation()}
                    className="w-[min(390px,calc(100vw-2rem))] max-h-[60vh] overflow-y-auto overscroll-contain touch-pan-y select-text journal-scrollbar rounded-none bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-5 space-y-4 font-journal-sans"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#0B0B0B]">
                      <span className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                        Object Characteristics
                      </span>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => setInfoCardOpen(false)}
                        aria-label="Close characteristics panel"
                        className="p-1 text-[#0B0B0B] hover:text-[#3D6EF2] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <dl className="space-y-2.5 text-xs">
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#635F59]">Category</dt>
                        <dd className="font-semibold text-right">{activeArtefact.category}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#635F59]">Material</dt>
                        <dd className="font-semibold text-right">{activeArtefact.materials}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#635F59]">Origin / Date</dt>
                        <dd className="font-semibold text-right">
                          {activeArtefact.origin} · {activeArtefact.yearLabel}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#635F59]">Dimensions</dt>
                        <dd className="font-semibold text-right tabular-nums">{activeArtefact.dimensions}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#635F59]">Status</dt>
                        <dd className="font-semibold text-right">{activeArtefact.reconstructionStatus}</dd>
                      </div>
                    </dl>

                    {activeForensic && (
                      <div className="pt-3 border-t border-[#0B0B0B] space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em]">
                          <span className="text-[#3D6EF2] font-semibold flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Forensic Evidence</span>
                          </span>
                          <span className="font-semibold tabular-nums text-[#0B0B0B]">
                            {activeForensic.confidencePercent}% Verified
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'all', key: 'layerAll', swatch: 'bg-[#3D6EF2]' },
                              { id: 'original', key: 'layerOriginal', swatch: 'bg-[#0B0B0B]' },
                              { id: 'restored', key: 'layerRestored', swatch: 'bg-[#666666]' },
                              { id: 'cgi', key: 'layerCgi', swatch: 'bg-[#5B758A]' },
                            ] as const
                          ).map((opt) => {
                            const active = evidenceLayerMode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => setEvidenceLayerMode(opt.id as ForensicLayerFilter)}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-none text-[10px] font-medium text-left transition-colors cursor-pointer border ${
                                  active
                                    ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                                    : 'bg-[#FAF9F7] border-[#0B0B0B]/30 text-[#0B0B0B] hover:border-[#0B0B0B]'
                                }`}
                              >
                                <span className={`w-2 h-2 shrink-0 ${opt.swatch}`} />
                                <span className="truncate">{translate(language, opt.key)}</span>
                              </button>
                            );
                          })}
                        </div>

                        <p className="font-archival-serif text-[13px] leading-relaxed text-[#222222] bg-[#FAF9F7] border border-[#0B0B0B]/20 rounded-none p-2.5">
                          {evidenceLayerMode === 'original'
                            ? activeForensic.originalSummary
                            : evidenceLayerMode === 'restored'
                            ? activeForensic.restoredSummary
                            : evidenceLayerMode === 'cgi'
                            ? activeForensic.unknownCgiSummary
                            : translate(language, 'evidenceLegendNote')}
                        </p>
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#0B0B0B] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => setWireframeMode((w) => !w)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                          wireframeMode
                            ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                            : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                        }`}
                      >
                        <Box className="w-3 h-3" aria-hidden="true" />
                        <span>Wireframe</span>
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => setAtmospherePanelOpen((o) => !o)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                      >
                        <Palette className="w-3 h-3" aria-hidden="true" />
                        <span>Lighting</span>
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          setWireframeMode(false);
                          setEvidenceLayerMode('all');
                          setExplodeSpread(0);
                          setResetSignal((s) => s + 1);
                        }}
                        aria-label="Reset camera and layers"
                        className="p-1.5 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </aside>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="chamber-info-characteristics-btn"
                    onClick={() => setInfoCardOpen((o) => !o)}
                    aria-expanded={infoCardOpen}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-none text-[10.5px] uppercase tracking-[0.14em] font-medium font-journal-sans transition-colors cursor-pointer border ${
                      infoCardOpen
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <span>Info and Characteristics</span>
                    {infoCardOpen ? (
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="chamber-reconstruction-notice-btn"
                    onClick={() => setChamberNoticeOpen((o) => !o)}
                    aria-label="Digital 3D reconstruction notice"
                    aria-expanded={chamberNoticeOpen}
                    className={`w-9 h-9 rounded-none border flex items-center justify-center transition-colors cursor-pointer ${
                      chamberNoticeOpen
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <Info className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Digital 3D Reconstruction Notice Modal */}
              {chamberNoticeOpen && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Digital 3D Reconstruction Notice"
                  className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0B0B0B]/60"
                  onClick={() => setChamberNoticeOpen(false)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md rounded-none bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-6 sm:p-7 space-y-4 font-journal-sans"
                  >
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                      Archival Conservation Note · {activeArtefact.archivalReference}
                    </p>
                    <h3 className="font-journal-display text-2xl sm:text-[1.75rem] leading-tight text-[#000000]">
                      Digital 3D Reconstruction
                    </h3>
                    <p className="font-archival-serif text-[16px] text-[#222222] leading-relaxed">
                      The 3D specimen shown in the studio is an interactive photogrammetric and archival reconstruction compiled from wartime blueprints, surviving physical fragments, and curator conservation records.
                    </p>
                    <p className="text-xs text-[#555555] leading-relaxed">
                      Original metal, leather, or paper assemblies can be isolated against reconstructed sections under Info and Characteristics.
                    </p>
                    <div className="pt-3 border-t border-[#0B0B0B] flex justify-end">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        data-testid="chamber-notice-confirm-btn"
                        onClick={() => setChamberNoticeOpen(false)}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-none bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10.5px] uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer"
                      >
                        <span>I understand</span>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* =============================================================== */}
          {/* STATE 2: ROTUNDA & MIST-LIT GALLERY HALL HUD (im2 / im12 / im16)*/}
          {/* =============================================================== */}
          {viewMode !== 'chamber' && (
            <>
              {/* Bottom-Left Curatorial Readout: Vestibule Card, Selected Battle Placard, or Gallery Stepper */}
              {isBattleVestibule && activeBattleVestibule ? (
                <div
                  aria-label={`${activeBattleVestibule.title} entrance summary`}
                  className="hidden md:flex flex-col items-start gap-1.5 absolute bottom-[4.5rem] left-6 z-20 max-w-[280px] rounded-none bg-[#FFFFFF]/68 backdrop-blur-[6px] border border-[#0B0B0B]/35 px-4 py-3 text-[#0B0B0B] font-journal-sans"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2]"
                  />
                  <span className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    {activeBattleVestibule.period === 'ww1'
                      ? 'Vestibule I · 1914–1918'
                      : 'Vestibule II · 1939–1945'}
                  </span>
                  <p className="font-journal-display text-lg leading-snug text-[#000000]">
                    {activeBattleVestibule.title}
                  </p>
                  <p className="font-archival-serif text-[13px] text-[#333333] leading-relaxed">
                    {activeBattleVestibule.roomSubtitle}
                  </p>
                </div>
              ) : isBattleHall && selectedBattleStation ? (
                <div
                  aria-label="Selected battle pedestal dossier summary"
                  className="hidden md:flex flex-col items-start gap-2.5 absolute top-[4.75rem] left-6 z-20 max-w-[324px] rounded-none bg-[#FFFFFF]/74 backdrop-blur-[6px] border border-[#0B0B0B]/40 px-4 py-3.5 text-[#0B0B0B] font-journal-sans"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2]"
                  />
                  <div className="w-full">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                      {selectedBattleStation.battle.theatre} · {selectedBattleStation.battle.dateRange}
                    </span>
                    <p className="font-journal-display text-[1.25rem] leading-tight text-[#000000] mt-1">
                      {selectedBattleStation.battle.title}
                    </p>
                    <p className="font-archival-serif italic text-[13px] text-[#4A4A4A] mt-0.5 line-clamp-1">
                      {selectedBattleStation.displayKind === 'photoframe'
                        ? `Photoframe: ${selectedBattleStation.artefact.name}`
                        : `Relic: ${selectedBattleStation.artefact.name}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        museumAudio.playStepChime();
                        onSelectArtefact(selectedBattleStation.artefact);
                        setExhibitInfoCard({
                          artefact: selectedBattleStation.artefact,
                          battle: selectedBattleStation.battle,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none bg-[#FAF9F7] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3 h-3" aria-hidden="true" />
                      <span>Exhibit Info</span>
                    </button>
                    {selectedBattleStation.artefact.model3DType !== 'none' && (
                      <>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => {
                            museumAudio.playStepChime();
                            onSelectArtefact(selectedBattleStation.artefact);
                            onChangeViewMode('chamber');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                        >
                          <Search className="w-3 h-3" aria-hidden="true" />
                          <span>Inspect 360°</span>
                        </button>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          data-testid="battle-open-metallurgy-btn"
                          onClick={() => {
                            museumAudio.playStepChime();
                            setInspectorModalState({
                              artefact: selectedBattleStation.artefact,
                              battle: selectedBattleStation.battle,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                        >
                          <Box className="w-3 h-3" aria-hidden="true" />
                          <span>3D Assay</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => onNavigatePortal(`/battles/${selectedBattleStation.battle.id}`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none bg-[#FFFFFF] border border-[#0B0B0B]/35 text-[#0B0B0B] hover:border-[#0B0B0B] hover:text-[#3D6EF2] text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                    >
                      <span>Battle Dossier</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                  {selectedBattleStation.displayKind !== 'photoframe' &&
                    selectedBattleHotspots.length > 0 && (
                      <div className="w-full pt-2.5 mt-0.5 border-t border-[#0B0B0B]/15 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => {
                              museumAudio.playStepChime();
                              setBattleCutawayActive((prev) => {
                                const next = !prev;
                                if (next) {
                                  setFocusBattleSignal((s) => s + 1);
                                }
                                return next;
                              });
                            }}
                            aria-pressed={battleCutawayActive}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none text-[10px] font-medium uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                              battleCutawayActive
                                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                            }`}
                          >
                            <Layers className="w-3 h-3" aria-hidden="true" />
                            <span>{battleCutawayActive ? 'Assemble' : 'Cutaway View'}</span>
                          </button>
                          <div className="inline-flex items-center gap-1" role="group" aria-label="Artefact hotspot callouts">
                            {selectedBattleHotspots.map((spot) => {
                              const isActive = activeBattleHotspotId === spot.id;
                              return (
                                <button
                                  key={spot.id}
                                  type="button"
                                  data-uiverse-raw="true"
                                  onClick={() => {
                                    museumAudio.playStepChime();
                                    setActiveBattleHotspotId((prev) => {
                                      const next = prev === spot.id ? null : spot.id;
                                      if (next) {
                                        setFocusBattleSignal((s) => s + 1);
                                      }
                                      return next;
                                    });
                                  }}
                                  aria-pressed={isActive}
                                  title={spot.title}
                                  className={`w-6 h-6 rounded-none text-[10px] font-semibold tabular-nums border transition-colors cursor-pointer flex items-center justify-center ${
                                    isActive
                                      ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                      : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                                  }`}
                                >
                                  {spot.number}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {activeBattleHotspot && (
                          <div
                            aria-live="polite"
                            className="rounded-none bg-[#F6F8FC] border border-[#0B0B0B] border-l-2 border-l-[#3D6EF2] px-2.5 py-2 text-[#0B0B0B]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10.5px] font-semibold text-[#0B0B0B]">
                                {activeBattleHotspot.number}. {activeBattleHotspot.title}
                              </span>
                              <span className="text-[9px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold shrink-0">
                                {activeBattleHotspot.tier}
                              </span>
                            </div>
                            <p className="font-archival-serif text-[12px] text-[#2A2A2A] leading-snug mt-1">
                              {activeBattleHotspot.detail}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  <div className="w-full pt-2.5 mt-0.5 border-t border-[#0B0B0B]/15 flex flex-col gap-2">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        museumAudio.playStepChime();
                        setBattleCrossSectionOpen((prev) => !prev);
                      }}
                      aria-expanded={battleCrossSectionOpen}
                      className={`w-full inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-none text-[10px] font-medium uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                        battleCrossSectionOpen
                          ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                          : 'bg-[#FAF9F7] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                      }`}
                    >
                      <span>Tactical Cross-Section</span>
                      <span className={`text-[9px] ${battleCrossSectionOpen ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}`}>
                        {battleCrossSectionOpen ? 'Hide' : 'Draft Plate'}
                      </span>
                    </button>
                    {battleCrossSectionOpen && (
                      <TacticalCrossSectionCard
                        battleId={selectedBattleStation.battle.id}
                        period={battleHallPeriod}
                        activeHotspotNum={activeBattleHotspot?.number ?? null}
                        onSelectCallout={(num) => {
                          museumAudio.playStepChime();
                          const match = selectedBattleHotspots.find((h) => h.number === num);
                          if (match) {
                            setActiveBattleHotspotId(match.id);
                            setFocusBattleSignal((s) => s + 1);
                          }
                        }}
                      />
                    )}
                  </div>
                </div>
              ) : (!viewMode.startsWith('wing_') && viewMode !== 'rotunda' && !isWingChamber) ||
                (viewMode === 'rotunda' && rotundaExploreMode === 'spiral') ? (
                <div className="hidden sm:flex flex-col items-start gap-1.5 absolute bottom-[4.75rem] left-6 z-20 font-journal-sans">
                  <div className="inline-flex items-center border border-[#0B0B0B]/40 bg-[#FFFFFF]/36 backdrop-blur-[4px]">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        museumAudio.playStepChime();
                        onStepGallery(-1);
                      }}
                      aria-label="Previous exhibition gallery"
                      className="w-7 h-7 rounded-none flex items-center justify-center text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={onOpenFloorplan}
                      className="max-w-[260px] truncate px-3 py-1 rounded-none border-x border-[#0B0B0B]/30 bg-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none] text-[10.5px] uppercase tracking-[0.1em] font-semibold cursor-pointer transition-colors"
                    >
                      Gallery {gallery.number}/{totalGalleries} · {gallery.title}
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        museumAudio.playStepChime();
                        onStepGallery(1);
                      }}
                      aria-label="Next exhibition gallery"
                      className="w-7 h-7 rounded-none flex items-center justify-center text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="hidden lg:inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.1em] font-semibold bg-[#FFFFFF]/30 backdrop-blur-[3px] text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] border border-[#0B0B0B]/25 px-2.5 py-1 rounded-none max-w-[260px]">
                    <Mouse className="w-3.5 h-3.5 shrink-0 text-[#3D6EF2]" aria-hidden="true" />
                    <span className="truncate">
                      {viewMode === 'rotunda'
                        ? rotundaExploreMode === 'spiral'
                          ? 'Scroll to ascend spiral ramp'
                          : 'Pinch or scroll to zoom · Drag to orbit'
                        : 'Click any relic or frame for dossier'}
                    </span>
                  </div>
                </div>
              ) : null}

              {/* Bottom-Center Stack: Walk/Doorway Prompt, 3D Wing HUDs, Courtyard Switcher & Toolbar */}
              <div className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2.5 max-w-[calc(100vw-1rem)]">
                {nearbyDoorway && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="walk-doorway-prompt"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onChangeViewMode(nearbyDoorway.targetMode);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-none bg-[#0B0B0B]/82 backdrop-blur-[4px] text-[#FFFFFF] border border-[#3D6EF2] text-[11px] uppercase tracking-[0.1em] font-medium cursor-pointer hover:bg-[#3D6EF2] transition-colors font-journal-sans"
                  >
                    <span className="px-1.5 py-0.5 rounded-none bg-[#3D6EF2] text-[#FFFFFF] font-mono text-[10px] font-bold">
                      E
                    </span>
                    <span>
                      Press E or Click Door · {nearbyDoorway.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#FFFFFF]" aria-hidden="true" />
                  </button>
                )}

                {!nearbyDoorway && walkMode && (
                  <div className="hidden sm:block pointer-events-none px-3.5 py-1 rounded-none bg-[#FFFFFF]/32 backdrop-blur-[4px] border border-[#0B0B0B]/35 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] font-journal-sans text-[10px] uppercase tracking-[0.14em] font-semibold">
                    Walk Active · WASD / Arrows · Q/E Turn · Shift Sprint · Drag to Look
                  </div>
                )}

                {viewMode === 'wing_atlas' && activeWingCfg && (
                  <section
                    aria-label="Cartographic Atlas 3D wing controls"
                    data-testid="wing-atlas-hud"
                    className="relative w-[min(860px,calc(100vw-1.5rem))] rounded-none bg-[#FFFFFF]/66 backdrop-blur-[6px] border border-[#0B0B0B]/38 px-4 py-3 text-[#0B0B0B] space-y-2.5 font-journal-sans"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                          3D Room · {activeWingCfg.title} · {activeAtlasPin.theatre}
                        </p>
                        <h2 className="font-journal-display text-lg sm:text-[1.3rem] text-[#000000] leading-tight truncate">
                          {activeAtlasPin.label}
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => onChangeViewMode('wing_auditorium')}
                          className="px-2.5 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                        >
                          Auditorium
                        </button>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => onNavigatePortal('/atlas')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-none border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                        >
                          <span>Full Geo-Atlas</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div role="tablist" aria-label="Campaign relief years" className="flex items-center gap-1 overflow-x-auto pb-0.5">
                      {ATLAS_CAMPAIGN_PINS.map((pin) => {
                        const active = pin.year === selectedAtlasYear;
                        return (
                          <button
                            key={pin.year}
                            role="tab"
                            type="button"
                            data-uiverse-raw="true"
                            aria-selected={active}
                            data-testid={`atlas-year-tab-${pin.year}`}
                            onClick={() => {
                              museumAudio.playStepChime();
                              setSelectedAtlasYear(pin.year);
                            }}
                            className={`px-2.5 py-1 rounded-none text-[10px] uppercase tracking-[0.1em] tabular-nums whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                              active
                                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                                : 'bg-[#FAF9F7] border-[#0B0B0B]/25 text-[#0B0B0B] hover:border-[#0B0B0B]'
                            }`}
                          >
                            {pin.year} · {pin.period.toUpperCase()}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#333333] pt-2 border-t border-[#0B0B0B]/15">
                      <span className="font-archival-serif text-[13px] truncate max-w-[360px]">
                        {atlasYearEvents[0]
                          ? `${atlasYearEvents[0].title} (${atlasYearEvents[0].locationName})`
                          : activeWingCfg.subtitle}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          data-testid="atlas-cutaway-btn"
                          onClick={() => {
                            museumAudio.playStepChime();
                            setAtlasCutawayActive((prev) => !prev);
                          }}
                          aria-pressed={atlasCutawayActive}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-none text-[10px] font-medium uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                            atlasCutawayActive
                              ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                              : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                          }`}
                        >
                          <Layers className="w-3 h-3" aria-hidden="true" />
                          <span>{atlasCutawayActive ? 'Assemble' : 'Cutaway View'}</span>
                        </button>
                        <div className="inline-flex items-center gap-1" role="group" aria-label="Atlas table hotspot callouts">
                          {ATLAS_TABLE_HOTSPOTS.map((spot) => {
                            const isActive = activeAtlasHotspotId === spot.id;
                            return (
                              <button
                                key={spot.id}
                                type="button"
                                data-uiverse-raw="true"
                                data-testid={`atlas-hotspot-btn-${spot.number}`}
                                onClick={() => {
                                  museumAudio.playStepChime();
                                  setActiveAtlasHotspotId((prev) => {
                                    const next = prev === spot.id ? null : spot.id;
                                    if (next && shouldAutoOpenCutawayForHotspot(spot)) {
                                      setAtlasCutawayActive(true);
                                    }
                                    return next;
                                  });
                                }}
                                aria-pressed={isActive}
                                title={`${spot.number}. ${spot.title}`}
                                className={`w-6 h-6 rounded-none text-[10px] font-semibold tabular-nums border transition-colors cursor-pointer flex items-center justify-center ${
                                  isActive
                                    ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                    : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                                }`}
                              >
                                {spot.number}
                              </button>
                            );
                          })}
                        </div>
                        {atlasYearBattles[0] && (
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => onNavigatePortal(`/battles/${atlasYearBattles[0].id}`)}
                            className="text-[10px] uppercase tracking-[0.12em] font-semibold text-[#3D6EF2] hover:underline shrink-0 cursor-pointer"
                          >
                            Campaign: {atlasYearBattles[0].title} →
                          </button>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {viewMode === 'wing_aviation' && activeWingCfg && activeAviationStation && (
                  <section
                    aria-label="Aviation and Maritime Engineering 3D hall controls"
                    data-testid="wing-aviation-hud"
                    className="relative w-[min(860px,calc(100vw-1.5rem))] rounded-none bg-[#FFFFFF]/66 backdrop-blur-[6px] border border-[#0B0B0B]/38 px-4 py-3 text-[#0B0B0B] space-y-2.5 font-journal-sans"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                          3D Room · {activeWingCfg.title} · {activeAviationStation.shortLabel}
                        </p>
                        <h2 className="font-journal-display text-lg sm:text-[1.3rem] text-[#000000] leading-tight truncate">
                          {activeAviationStation.title}
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          data-testid="aviation-overview-btn"
                          onClick={() => {
                            setFocusAviationSignal(0);
                            setResetSignal((s) => s + 1);
                          }}
                          className={`px-2.5 py-1 rounded-none border text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                            focusAviationSignal === 0
                              ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                              : 'border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                          }`}
                        >
                          Hall Overview
                        </button>
                        {activeAviationArtefact && (
                          <>
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => {
                                museumAudio.playStepChime();
                                onSelectArtefact(activeAviationArtefact);
                                onToggleDossier();
                              }}
                              className="px-2.5 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                            >
                              Archive Record
                            </button>
                            <button
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => {
                                museumAudio.playStepChime();
                                onSelectArtefact(activeAviationArtefact);
                                onChangeViewMode('chamber');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-none border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                            >
                              <Search className="w-3 h-3" aria-hidden="true" />
                              <span>Inspect 360°</span>
                            </button>
                            {activeAviationArtefact.model3DType !== 'none' && (
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => {
                                  museumAudio.playStepChime();
                                  setInspectorModalState({ artefact: activeAviationArtefact });
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                              >
                                <Box className="w-3 h-3" aria-hidden="true" />
                                <span>3D Assay</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div
                      role="tablist"
                      aria-label="Aviation and maritime engineering specimens"
                      className="flex items-center gap-1 overflow-x-auto pb-0.5"
                    >
                      {AVIATION_HALL_STATIONS.map((station) => {
                        const active = station.artefactId === selectedAviationArtefactId;
                        return (
                          <button
                            key={station.artefactId}
                            role="tab"
                            type="button"
                            data-uiverse-raw="true"
                            aria-selected={active}
                            data-testid={`aviation-station-tab-${station.artefactId}`}
                            onClick={() => {
                              museumAudio.playStepChime();
                              setSelectedAviationArtefactId(station.artefactId);
                              setFocusAviationSignal((s) => s + 1);
                              const found = ARTEFACTS.find((a) => a.id === station.artefactId);
                              if (found) onSelectArtefact(found);
                            }}
                            className={`px-2.5 py-1 rounded-none text-[10px] uppercase tracking-[0.1em] whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                              active
                                ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] font-semibold'
                                : 'bg-[#FAF9F7] border-[#0B0B0B]/25 text-[#0B0B0B] hover:border-[#0B0B0B]'
                            }`}
                          >
                            {station.shortLabel}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#333333] pt-2 border-t border-[#0B0B0B]/15">
                      <span className="font-archival-serif text-[13px] truncate">{activeAviationStation.engineeringNote}</span>
                      {activeAviationHotspots.length > 0 && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => {
                              museumAudio.playStepChime();
                              setAviationCutawayActive((prev) => {
                                const next = !prev;
                                if (next) setFocusAviationSignal((s) => s + 1);
                                return next;
                              });
                            }}
                            aria-pressed={aviationCutawayActive}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-none text-[10px] font-medium uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                              aviationCutawayActive
                                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                            }`}
                          >
                            <Layers className="w-3 h-3" aria-hidden="true" />
                            <span>{aviationCutawayActive ? 'Assemble' : 'Cutaway View'}</span>
                          </button>
                          <div className="inline-flex items-center gap-1" role="group" aria-label="Engineering hotspot callouts">
                            {activeAviationHotspots.map((spot) => {
                              const isActive = activeAviationHotspotId === spot.id;
                              return (
                                <button
                                  key={spot.id}
                                  type="button"
                                  data-uiverse-raw="true"
                                  onClick={() => {
                                    museumAudio.playStepChime();
                                    setActiveAviationHotspotId((prev) => {
                                      const next = prev === spot.id ? null : spot.id;
                                      if (next) setFocusAviationSignal((s) => s + 1);
                                      return next;
                                    });
                                  }}
                                  aria-pressed={isActive}
                                  title={spot.title}
                                  className={`w-6 h-6 rounded-none text-[10px] font-semibold tabular-nums border transition-colors cursor-pointer flex items-center justify-center ${
                                    isActive
                                      ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                      : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                                  }`}
                                >
                                  {spot.number}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {activeAviationHotspot && (
                        <div
                          aria-live="polite"
                          className="w-full rounded-none bg-[#F6F8FC] border border-[#0B0B0B] border-l-2 border-l-[#3D6EF2] px-2.5 py-1.5 text-[#0B0B0B]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-semibold">
                              {activeAviationHotspot.number}. {activeAviationHotspot.title}
                            </span>
                            <span className="text-[9px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold shrink-0">
                              {activeAviationHotspot.tier}
                            </span>
                          </div>
                          <p className="font-archival-serif text-[12px] text-[#2A2A2A] leading-snug mt-0.5">
                            {activeAviationHotspot.detail}
                          </p>
                        </div>
                      )}
                      {activeAviationArtefact && (() => {
                        const aviationStatus = getRelicCollectStatus(
                          activeAviationArtefact.id,
                          viewedDossierArtefactIds,
                          savedArtefactIds
                        );
                        return (
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => {
                              if (aviationStatus === 'locked') {
                                setExhibitInfoCard({ artefact: activeAviationArtefact });
                              } else {
                                toggleSaveArtefact(activeAviationArtefact.id);
                              }
                            }}
                            className="text-[10px] uppercase tracking-[0.12em] font-semibold text-[#3D6EF2] hover:underline shrink-0 cursor-pointer"
                          >
                            {aviationStatus === 'collected'
                              ? 'Collected ✓'
                              : aviationStatus === 'collectable'
                              ? 'Collect Relic +'
                              : 'Read Dossier to Collect'}
                          </button>
                        );
                      })()}
                    </div>
                  </section>
                )}

                {viewMode === 'wing_auditorium' && activeWingCfg && activeWingFilm && (
                  <section
                    aria-label="Imperial Documentary Auditorium controls"
                    data-testid="wing-auditorium-hud"
                    className="relative w-[min(860px,calc(100vw-1.5rem))] rounded-none bg-[#FFFFFF]/66 backdrop-blur-[6px] border border-[#0B0B0B]/38 px-4 py-3 text-[#0B0B0B] space-y-2.5 font-journal-sans"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                          3D Room · {activeWingCfg.title} · {activeWingFilm.theatre} ({activeWingFilm.dateSpan})
                        </p>
                        <h2 className="font-journal-display text-lg sm:text-[1.3rem] text-[#000000] leading-tight truncate">
                          {activeWingFilm.title}
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() =>
                            isSpeaking
                              ? stopNarration()
                              : speakNarration(
                                  `${activeWingFilm.title}. ${activeWingFilm.synopsis} ${activeWingFilm.chapters[0]?.narration ?? ''}`
                                )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                        >
                          {isSpeaking ? (
                            <VolumeX className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                          )}
                          <span>{isSpeaking ? 'Stop Audio' : 'Narrate Reel'}</span>
                        </button>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => onNavigatePortal(`/films?film=${activeWingFilm.id}`)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-none border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                        >
                          <span>Full Screening Room</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div role="tablist" aria-label="Documentary screening reels" className="flex items-center gap-1 overflow-x-auto pb-0.5">
                      {DOCUMENTARY_FILMS.slice(0, 4).map((film, idx) => {
                        const active = film.id === activeWingFilm.id;
                        return (
                          <button
                            key={film.id}
                            role="tab"
                            type="button"
                            data-uiverse-raw="true"
                            aria-selected={active}
                            data-testid={`auditorium-reel-tab-${film.id}`}
                            onClick={() => {
                              museumAudio.playStepChime();
                              setSelectedFilmId(film.id);
                            }}
                            className={`px-2.5 py-1 rounded-none text-[10px] uppercase tracking-[0.1em] tabular-nums whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                              active
                                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                                : 'bg-[#FAF9F7] border-[#0B0B0B]/25 text-[#0B0B0B] hover:border-[#0B0B0B]'
                            }`}
                          >
                            Reel 0{idx + 1} · {film.dateSpan}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#333333] pt-2 border-t border-[#0B0B0B]/15">
                      <span className="font-archival-serif text-[13px] line-clamp-1 max-w-[440px]">
                        {activeWingFilm.synopsis}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          data-testid="auditorium-cutaway-btn"
                          onClick={() => {
                            museumAudio.playStepChime();
                            setAuditoriumCutawayActive((prev) => !prev);
                          }}
                          aria-pressed={auditoriumCutawayActive}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-none text-[10px] font-medium uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                            auditoriumCutawayActive
                              ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                              : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                          }`}
                        >
                          <Layers className="w-3 h-3" aria-hidden="true" />
                          <span>{auditoriumCutawayActive ? 'Assemble' : 'Cutaway View'}</span>
                        </button>
                        <div className="inline-flex items-center gap-1" role="group" aria-label="Auditorium stage hotspot callouts">
                          {AUDITORIUM_HALL_HOTSPOTS.map((spot) => {
                            const isActive = activeAuditoriumHotspotId === spot.id;
                            return (
                              <button
                                key={spot.id}
                                type="button"
                                data-uiverse-raw="true"
                                data-testid={`auditorium-hotspot-btn-${spot.number}`}
                                onClick={() => {
                                  museumAudio.playStepChime();
                                  setActiveAuditoriumHotspotId((prev) => {
                                    const next = prev === spot.id ? null : spot.id;
                                    if (next && shouldAutoOpenCutawayForHotspot(spot)) {
                                      setAuditoriumCutawayActive(true);
                                    }
                                    return next;
                                  });
                                }}
                                aria-pressed={isActive}
                                title={`${spot.number}. ${spot.title}`}
                                className={`w-6 h-6 rounded-none text-[10px] font-semibold tabular-nums border transition-colors cursor-pointer flex items-center justify-center ${
                                  isActive
                                    ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                                    : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                                }`}
                              >
                                {spot.number}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {viewMode === 'wing_remembrance' && activeWingCfg && (
                  <section
                    aria-label="Hall of Remembrance 3D wing briefing"
                    data-testid="wing-remembrance-hud"
                    className="relative w-[min(780px,calc(100vw-1.5rem))] rounded-none bg-[#FFFFFF]/66 backdrop-blur-[6px] border border-[#0B0B0B]/38 px-4 py-3 text-[#0B0B0B] flex flex-wrap items-center justify-between gap-3 font-journal-sans"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2]"
                    />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                        3D Sanctuary · {activeWingCfg.title}
                      </p>
                      <p className="font-archival-serif text-[13px] text-[#333333] mt-0.5">{activeWingCfg.subtitle}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        data-testid="toggle-candlelight-flicker"
                        aria-pressed={candlelightFlicker}
                        onClick={() => setCandlelightFlicker((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-none border text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                          candlelightFlicker
                            ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2]'
                            : 'border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Flicker {candlelightFlicker ? 'On' : 'Off'}</span>
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        data-testid="toggle-smoke-drift"
                        aria-pressed={smokeDrift}
                        onClick={() => setSmokeDrift((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-none border text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                          smokeDrift
                            ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2]'
                            : 'border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                        }`}
                      >
                        <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Smoke {smokeDrift ? 'On' : 'Off'}</span>
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => onNavigatePortal('/life')}
                        className="px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                      >
                        Civilian Histories
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => onNavigatePortal('/timeline')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-none border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                      >
                        <span>Full 1914–1945 Timeline</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </section>
                )}
                {viewMode === 'rotunda' && rotundaExploreMode === 'courtyard' && (
                  <div
                    role="region"
                    aria-label="Rotunda courtyard wing landmarks"
                    data-testid="courtyard-landmark-switcher"
                    className="relative w-[min(860px,calc(100vw-1.5rem))] rounded-none bg-[#FFFFFF]/22 backdrop-blur-[3px] border border-[#0B0B0B]/25 px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-[#0B0B0B] font-journal-sans"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-[#3D6EF2]/80"
                    />

                    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-3.5">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        data-testid="courtyard-prev-stop-btn"
                        onClick={() => {
                          museumAudio.playStepChime();
                          onStepRotundaCourtyardStop?.(-1);
                        }}
                        aria-label={`Pan left to ${prevCourtyardStop.shortLabel}`}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-none border border-[#0B0B0B]/60 bg-transparent text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:border-[#0B0B0B] text-[10px] uppercase tracking-[0.12em] font-semibold [text-shadow:0_1px_6px_rgba(255,255,255,1),0_0_3px_rgba(255,255,255,0.95)] hover:[text-shadow:none] transition-colors shrink-0 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline whitespace-nowrap">{prevCourtyardStop.shortLabel}</span>
                      </button>

                      <div className="min-w-0 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-4 px-2 sm:px-4 border-x border-[#0B0B0B]/20">
                        <div className="min-w-0 text-center sm:text-left">
                          <div className="flex items-center justify-center sm:justify-start gap-2">
                            <p className="text-[9px] uppercase tracking-[0.18em] text-[#1D4ED8] font-bold [text-shadow:0_1px_10px_rgba(255,255,255,1),0_0_4px_rgba(255,255,255,1)] truncate">
                              {currentCourtyardStop.eyebrow}
                            </p>
                            <span
                              aria-hidden="true"
                              className="hidden md:inline-flex items-center gap-1 shrink-0"
                            >
                              {Array.from({ length: courtyardTotal }).map((_, idx) => (
                                <span
                                  key={idx}
                                  className={`h-1 transition-all duration-300 ${
                                    idx === normalizedCourtyardIdx
                                      ? 'w-4 bg-[#3D6EF2]'
                                      : 'w-1.5 bg-[#0B0B0B]/35'
                                  }`}
                                />
                              ))}
                            </span>
                          </div>
                          <p className="font-journal-display text-[15px] sm:text-[18px] leading-tight font-semibold text-[#000000] [text-shadow:0_0_12px_rgba(255,255,255,1),0_1px_6px_rgba(255,255,255,1),0_0_2px_rgba(255,255,255,1)] truncate mt-0.5">
                            {currentCourtyardStop.title}
                          </p>
                        </div>

                        <div
                          aria-hidden="true"
                          className="hidden sm:block w-px h-8 bg-[#0B0B0B]/20 shrink-0"
                        />

                        <button
                          type="button"
                          data-uiverse-raw="true"
                          data-testid="courtyard-discover-btn"
                          onClick={() => {
                            museumAudio.playStepChime();
                            if (currentCourtyardStop.actionTarget === 'spiral') {
                              onSelectRotundaExploreMode?.('spiral');
                            } else {
                              if (currentCourtyardStop.actionTarget === 'vestibule_ww1') {
                                onSelectGalleryById('gal-12');
                              }
                              onChangeViewMode(currentCourtyardStop.actionTarget);
                            }
                          }}
                          className="inline-flex items-center justify-center gap-2 pl-3.5 pr-2 py-1.5 rounded-none border border-[#0B0B0B]/85 bg-[#0B0B0B]/85 text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10.5px] uppercase tracking-[0.12em] font-medium transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          <span>{currentCourtyardStop.ctaLabel}</span>
                          <span className="w-5 h-5 rounded-none bg-[#3D6EF2] text-[#FFFFFF] flex items-center justify-center shrink-0">
                            <ArrowRight className="w-3 h-3" aria-hidden="true" />
                          </span>
                        </button>
                      </div>

                      <button
                        type="button"
                        data-uiverse-raw="true"
                        data-testid="courtyard-next-stop-btn"
                        onClick={() => {
                          museumAudio.playStepChime();
                          onStepRotundaCourtyardStop?.(1);
                        }}
                        aria-label={`Pan right to ${nextCourtyardStop.shortLabel}`}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-none border border-[#0B0B0B]/55 bg-transparent text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:border-[#0B0B0B] text-[10px] uppercase tracking-[0.12em] font-semibold [text-shadow:0_1px_6px_rgba(255,255,255,0.95),0_0_2px_rgba(255,255,255,0.9)] hover:[text-shadow:none] transition-colors shrink-0 cursor-pointer"
                      >
                        <span className="hidden sm:inline whitespace-nowrap">{nextCourtyardStop.shortLabel}</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {viewMode === 'amphitheatre' && activeArtefact && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onChangeViewMode('chamber');
                    }}
                    aria-label={`Inspect ${activeArtefact.name} in 360°`}
                    title={`Inspect ${activeArtefact.name} in 360°`}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-none bg-[#FFFFFF]/36 backdrop-blur-[4px] border border-[#0B0B0B]/50 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none] text-[10.5px] uppercase tracking-[0.12em] font-semibold font-journal-sans transition-colors cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Inspect {activeArtefact.name} in 360°</span>
                  </button>
                )}

                {isBattleVestibule && activeBattleVestibule && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="vestibule-return-rotunda-btn"
                      onClick={() => {
                        museumAudio.playStepChime();
                        onChangeViewMode('rotunda');
                      }}
                      className="inline-flex items-center gap-2 pl-2.5 pr-4 py-2 rounded-none bg-[#FFFFFF]/36 backdrop-blur-[4px] text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none] border border-[#0B0B0B]/50 text-[10.5px] uppercase tracking-[0.12em] font-semibold font-journal-sans cursor-pointer transition-colors"
                    >
                      <span className="w-6 h-6 rounded-none bg-[#FAF9F7] border border-[#0B0B0B]/25 text-[#0B0B0B] flex items-center justify-center">
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <span>Back to Rotunda</span>
                    </button>

                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="vestibule-enter-hall-btn"
                      onClick={() => {
                        museumAudio.playStepChime();
                        onSelectGalleryById(activeBattleVestibule.galleryId);
                        onChangeViewMode(activeBattleVestibule.roomMode);
                      }}
                      className="inline-flex items-center gap-2.5 pl-4 pr-2 py-2 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] border border-[#0B0B0B] hover:border-[#3D6EF2] text-[10.5px] uppercase tracking-[0.12em] font-semibold font-journal-sans cursor-pointer transition-colors"
                    >
                      <span>
                        Enter {activeBattleVestibule.roomTitle.split('(')[0].trim()}
                      </span>
                      <span className="w-6 h-6 rounded-none bg-[#3D6EF2] text-[#FFFFFF] flex items-center justify-center">
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  </div>
                )}

                {isBattleHall && battleStations.length > 0 && (
                  <div
                    role="tablist"
                    aria-label={
                      battleHallPeriod === 'ww1'
                        ? 'WWI battles exhibited in Room I'
                        : 'WWII battles exhibited in Room II'
                    }
                    className="bg-[#FFFFFF]/42 backdrop-blur-[5px] border border-[#0B0B0B]/38 rounded-none px-1.5 py-1 flex items-center gap-1 overflow-x-auto max-w-[94vw] font-journal-sans"
                  >
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        setFocusBattleSignal(0);
                        setResetSignal((s) => s + 1);
                      }}
                      className={`px-2.5 py-1 rounded-none text-[10px] uppercase tracking-[0.12em] whitespace-nowrap cursor-pointer transition-colors shrink-0 border ${
                        focusBattleSignal === 0
                          ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                          : 'bg-transparent border-transparent text-[#0B0B0B] hover:bg-[#F6F8FC]'
                      }`}
                    >
                      Hall Overview
                    </button>
                    {battleStations.map((st) => {
                      const active = selectedBattleId === st.battle.id && focusBattleSignal > 0;
                      const shortBattle = st.battle.title
                        .replace(/^The Second Battle of /i, '')
                        .replace(/^Second Battle of /i, '')
                        .replace(/^First Battle of (the )?/i, '')
                        .replace(/^The Battle of (the )?/i, '')
                        .replace(/^Battle of (the )?/i, '')
                        .replace(/^D-Day & The Battle of /i, '')
                        .replace(/^The /i, '')
                        .replace(/\s*\([^)]*\)/g, '')
                        .replace(/\s*& Prokhorovka$/i, '')
                        .replace(/ Campaign$/i, '')
                        .replace(/ Offensive$/i, '');
                      return (
                        <button
                          key={st.battle.id}
                          role="tab"
                          type="button"
                          data-uiverse-raw="true"
                          aria-selected={selectedBattleId === st.battle.id}
                          onClick={() => {
                            museumAudio.playStepChime();
                            setSelectedBattleId(st.battle.id);
                            setFocusBattleSignal((s) => s + 1);
                            onSelectArtefact(st.artefact);
                          }}
                          className={`px-2.5 py-1 rounded-none text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors shrink-0 border ${
                            active
                              ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] font-semibold'
                              : selectedBattleId === st.battle.id
                              ? 'bg-[#F6F8FC] border-[#3D6EF2] text-[#0B0B0B]'
                              : 'bg-transparent border-transparent text-[#0B0B0B] hover:bg-[#F6F8FC]'
                          }`}
                        >
                          {shortBattle}
                        </button>
                      );
                    })}
                    {selectedBattleStation && (
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          museumAudio.playStepChime();
                          onSelectArtefact(selectedBattleStation.artefact);
                          setExhibitInfoCard({
                            artefact: selectedBattleStation.artefact,
                            battle: selectedBattleStation.battle,
                          });
                        }}
                        aria-label={`View info for ${selectedBattleStation.artefact.name}`}
                        className="md:hidden px-2.5 py-1 rounded-none bg-[#0B0B0B] text-[#FFFFFF] text-[10px] uppercase tracking-[0.12em] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Info
                      </button>
                    )}
                  </div>
                )}

                <div
                  role="toolbar"
                  aria-label="Museum spatial navigation bar"
                  data-testid="bottom-museum-toolbar"
                  className="relative bg-[#FFFFFF]/28 backdrop-blur-[4px] border border-[#0B0B0B]/30 rounded-none px-1.5 sm:px-2 py-1 flex items-center gap-1 overflow-x-auto max-w-full font-journal-sans"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-[#3D6EF2]/80"
                  />
                  {onBackToHome && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        museumAudio.playStepChime();
                        onBackToHome();
                      }}
                      title="Return to Main Rotunda Courtyard"
                      aria-pressed={viewMode === 'rotunda'}
                      className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none border text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                        viewMode === 'rotunda'
                          ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                          : 'bg-transparent border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none]'
                      }`}
                    >
                      <Compass className={`w-3.5 h-3.5 ${viewMode === 'rotunda' ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}`} aria-hidden="true" />
                      <span>Rotunda</span>
                    </button>
                  )}

                  {viewMode === 'amphitheatre' && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="gallery-era-filter-btn"
                      onClick={() =>
                        setEraFilter((f) => (f === 'all' ? 'ww1' : f === 'ww1' ? 'ww2' : 'all'))
                      }
                      title="Filter exhibition hall specimens by era"
                      className={`px-2 sm:px-2.5 py-1 rounded-none text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 border ${
                        eraFilter !== 'all'
                          ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                          : 'bg-transparent border-[#0B0B0B]/35 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#FFFFFF]/45 hover:[text-shadow:none]'
                      }`}
                    >
                      {eraFilter === 'ww1'
                        ? 'WWI (1914–18)'
                        : eraFilter === 'ww2'
                        ? 'WWII (1939–45)'
                        : 'All Eras'}
                    </button>
                  )}

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={onOpenFloorplan}
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none bg-transparent border border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none] text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Galleries</span>
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onSelectGalleryById('gal-12');
                      onChangeViewMode('vestibule_ww1');
                    }}
                    aria-pressed={viewMode === 'vestibule_ww1' || viewMode === 'room_ww1_battles'}
                    title="Enter WWI Battles Vestibule & Room I"
                    className={`px-2 sm:px-2.5 py-1 rounded-none border text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      viewMode === 'vestibule_ww1' || viewMode === 'room_ww1_battles'
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-transparent border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none]'
                    }`}
                  >
                    WWI Hall
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onSelectGalleryById('gal-13');
                      onChangeViewMode('vestibule_ww2');
                    }}
                    aria-pressed={viewMode === 'vestibule_ww2' || viewMode === 'room_ww2_battles'}
                    title="Enter WWII Battles Vestibule & Room II"
                    className={`px-2 sm:px-2.5 py-1 rounded-none border text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      viewMode === 'vestibule_ww2' || viewMode === 'room_ww2_battles'
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-transparent border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none]'
                    }`}
                  >
                    WWII Hall
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="toolbar-atlas-wing-btn"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onChangeViewMode('wing_atlas');
                    }}
                    aria-pressed={viewMode === 'wing_atlas'}
                    title="Enter 3D Cartographic Atlas Wing"
                    className={`px-2 sm:px-2.5 py-1 rounded-none border text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      viewMode === 'wing_atlas'
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-transparent border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none]'
                    }`}
                  >
                    Atlas
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="toolbar-aviation-wing-btn"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onChangeViewMode('wing_aviation');
                    }}
                    aria-pressed={viewMode === 'wing_aviation'}
                    title="Enter 3D Aviation & Maritime Engineering Hall"
                    className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none border text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      viewMode === 'wing_aviation'
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-transparent border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none]'
                    }`}
                  >
                    <Plane className={`w-3 h-3 ${viewMode === 'wing_aviation' ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}`} aria-hidden="true" />
                    <span>Aviation</span>
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="toolbar-auditorium-wing-btn"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onChangeViewMode('wing_auditorium');
                    }}
                    aria-pressed={viewMode === 'wing_auditorium'}
                    title="Enter 3D Imperial Documentary Auditorium"
                    className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none border text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      viewMode === 'wing_auditorium'
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-transparent border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none]'
                    }`}
                  >
                    <Film className={`w-3.5 h-3.5 ${viewMode === 'wing_auditorium' ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}`} aria-hidden="true" />
                    <span>Auditorium</span>
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="hud-walk-mode-toggle"
                    onClick={() => {
                      museumAudio.playStepChime();
                      setWalkMode((w) => !w);
                    }}
                    aria-pressed={walkMode}
                    title="Toggle smooth WASD, Arrow & Touch gallery walking"
                    className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none border text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      walkMode
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                        : 'bg-transparent border-[#0B0B0B]/35 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none]'
                    }`}
                  >
                    <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{walkMode ? 'Walk: On' : 'Walk'}</span>
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="toolbar-open-comparator-btn"
                    onClick={() => {
                      museumAudio.playStepChime();
                      setComparatorState({
                        open: true,
                        tab: isBattleHall ? 'battles' : 'artefacts',
                        artefactId: activeArtefact?.id ?? null,
                        battleId: selectedBattleId ?? null,
                      });
                    }}
                    title="Open side-by-side Artefact & Battle Comparator"
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none bg-transparent border border-[#0B0B0B]/35 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none] text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0"
                  >
                    <Scale className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Compare</span>
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="toolbar-open-quiz-btn"
                    onClick={() => {
                      museumAudio.playStepChime();
                      setQuizOpen(true);
                    }}
                    title="Open Archival History Quiz & Collector Badges"
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none bg-transparent border border-[#0B0B0B]/35 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none] text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0"
                  >
                    <Award className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Quiz</span>
                  </button>

                  {onOpenDossierTab && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="toolbar-open-dossiers-btn"
                      onClick={() => onOpenDossierTab('holdings')}
                      className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none bg-transparent border border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none] text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                      <span>Dossiers</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="toolbar-open-stats-btn"
                    onClick={() => {
                      museumAudio.playStepChime();
                      onNavigatePortal('/statistics');
                    }}
                    title="Open Campaign Casualty & Troop Statistics Hall"
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none bg-transparent border border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none] text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Stats</span>
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setDirectoryOpen(true)}
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-none bg-transparent border border-transparent text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45 hover:[text-shadow:none] text-[10px] uppercase tracking-[0.1em] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0"
                  >
                    <Search className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Search</span>
                  </button>

                  <span className="w-px h-4 bg-[#0B0B0B]/25 mx-0.5 shrink-0" aria-hidden="true" />

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() =>
                      onChangeViewMode(viewMode === 'amphitheatre' ? 'rotunda' : 'amphitheatre')
                    }
                    aria-label={
                      viewMode === 'amphitheatre'
                        ? 'Return to helical spiral rotunda'
                        : 'Enter skylit limestone exhibition gallery hall'
                    }
                    title={
                      viewMode === 'amphitheatre' ? 'Spiral Rotunda' : 'Skylit Gallery Hall'
                    }
                    className={`w-7 h-7 rounded-none flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                      viewMode === 'amphitheatre'
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-transparent border-transparent text-[#0B0B0B] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  {onToggleGuidedTour && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={onToggleGuidedTour}
                      aria-label={translate(language, 'guidedTour')}
                      title={translate(language, 'guidedTour')}
                      className={`w-7 h-7 rounded-none flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                        guidedTourOpen
                          ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                          : 'bg-transparent border-transparent text-[#0B0B0B] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      setAtmospherePanelOpen((o) => !o);
                      setAccessPanelOpen(false);
                      setAudioPanelOpen(false);
                    }}
                    aria-expanded={atmospherePanelOpen}
                    aria-label="Open gallery lighting and atmospheric modes"
                    title="Gallery Lighting & Atmosphere"
                    className={`w-7 h-7 rounded-none flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                      atmospherePanelOpen
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-transparent border-transparent text-[#0B0B0B] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      setAccessPanelOpen((o) => !o);
                      setAtmospherePanelOpen(false);
                      setAudioPanelOpen(false);
                    }}
                    aria-expanded={accessPanelOpen}
                    aria-label="Open VR, Audio, Language and Accessibility controls"
                    title="VR, Audio & Accessibility"
                    className={`w-7 h-7 rounded-none flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                      accessPanelOpen
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-transparent border-transparent text-[#0B0B0B] hover:border-[#0B0B0B]/50 hover:bg-[#FFFFFF]/45'
                    }`}
                  >
                    <Accessibility className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Bottom-Right Subtle Soundscapes & Full Exhibition Shortcuts */}
              <div
                data-testid="bottom-right-utility-controls"
                className="hidden sm:flex items-center gap-1.5 absolute bottom-5 right-4 z-20 font-journal-sans"
              >
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setExhibitionModalOpen(true)}
                  aria-label="Full Exhibition"
                  title="Full Exhibition Guide"
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-none text-[10px] uppercase tracking-[0.1em] font-semibold transition-colors cursor-pointer border bg-[#FFFFFF]/32 backdrop-blur-[4px] border-[#0B0B0B]/35 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none]"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0" aria-hidden="true" />
                  <span className="hidden xl:inline">Exhibition</span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="soundscape-panel-trigger"
                  onClick={handleToggleAudioPanel}
                  aria-label="Open historical ambient soundscapes panel"
                  aria-expanded={audioPanelOpen}
                  title="Historical Soundscapes & Audio Controls"
                  className={`inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-none cursor-pointer transition-colors border text-[10px] uppercase tracking-[0.1em] font-semibold ${
                    audioPanelOpen || soundscape.enabled
                      ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF]/32 backdrop-blur-[4px] border-[#0B0B0B]/35 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none]'
                  }`}
                >
                  {soundscape.enabled ? (
                    <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="hidden 2xl:inline">
                    Soundscapes
                  </span>
                </button>
              </div>
            </>
          )}

          {/* =============================================================== */}
          {/* DETAILED ARCHIVAL HOTSPOT POPUP (ATLAS & AUDITORIUM)            */}
          {/* =============================================================== */}
          {viewMode === 'wing_atlas' && activeAtlasHotspot && !exhibitInfoCard && (
            <ArchivalHotspotPopup
              hotspot={activeAtlasHotspot}
              totalCount={ATLAS_TABLE_HOTSPOTS.length}
              cutawayActive={atlasCutawayActive}
              isSpeaking={isSpeaking}
              contextualLink={
                atlasYearBattles[0]
                  ? {
                      label: `Dossier: ${atlasYearBattles[0].title}`,
                      route: `/battles/${atlasYearBattles[0].id}`,
                    }
                  : null
              }
              onToggleCutaway={() => {
                museumAudio.playStepChime();
                setAtlasCutawayActive((prev) => !prev);
              }}
              onStep={(delta) => {
                museumAudio.playStepChime();
                const next = getAdjacentWingHotspot('atlas', activeAtlasHotspot.id, delta);
                setActiveAtlasHotspotId(next.id);
                if (shouldAutoOpenCutawayForHotspot(next)) {
                  setAtlasCutawayActive(true);
                }
              }}
              onNarrate={speakNarration}
              onStopNarration={stopNarration}
              onNavigate={onNavigatePortal}
              onClose={() => setActiveAtlasHotspotId(null)}
            />
          )}

          {viewMode === 'wing_auditorium' && activeAuditoriumHotspot && !exhibitInfoCard && (
            <ArchivalHotspotPopup
              hotspot={activeAuditoriumHotspot}
              totalCount={AUDITORIUM_HALL_HOTSPOTS.length}
              cutawayActive={auditoriumCutawayActive}
              isSpeaking={isSpeaking}
              contextualLink={
                activeWingFilm
                  ? {
                      label: 'Open Screening Room',
                      route: `/films?film=${activeWingFilm.id}`,
                    }
                  : null
              }
              onToggleCutaway={() => {
                museumAudio.playStepChime();
                setAuditoriumCutawayActive((prev) => !prev);
              }}
              onStep={(delta) => {
                museumAudio.playStepChime();
                const next = getAdjacentWingHotspot('auditorium', activeAuditoriumHotspot.id, delta);
                setActiveAuditoriumHotspotId(next.id);
                if (shouldAutoOpenCutawayForHotspot(next)) {
                  setAuditoriumCutawayActive(true);
                }
              }}
              onNarrate={speakNarration}
              onStopNarration={stopNarration}
              onNavigate={onNavigatePortal}
              onClose={() => setActiveAuditoriumHotspotId(null)}
            />
          )}

          {/* =============================================================== */}
          {/* INTERACTIVE ARTEFACT & PHOTOFRAME INFORMATION CARD              */}
          {/* =============================================================== */}
          {exhibitInfoCard && viewMode !== 'chamber' && (() => {
            const mediaAsset = exhibitInfoCard.artefact.imageKey
              ? CURATORIAL_MEDIA[exhibitInfoCard.artefact.imageKey]
              : undefined;
            const isCollectedCard = savedArtefactIds.includes(exhibitInfoCard.artefact.id);
            return (
              <aside
                role="region"
                aria-label="Artefact and Exhibit Information"
                data-testid="exhibit-info-card"
                data-scroll-panel="true"
                onWheel={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                className="absolute top-[4.5rem] sm:top-[4.75rem] right-3 sm:right-6 z-30 w-[min(440px,calc(100vw-1.5rem))] max-h-[calc(100%-12rem)] sm:max-h-[calc(100%-11.5rem)] flex flex-col overflow-hidden rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] font-journal-sans"
              >
                {/* Pinned Exhibit Label Masthead with Quick Scroll Controls */}
                <header className="shrink-0 flex items-start justify-between gap-3 px-5 pt-4 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4 bg-[#FFFFFF] border-b border-[#0B0B0B]">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-medium">
                      <span>{exhibitInfoCard.artefact.archivalReference}</span>
                      <span aria-hidden="true" className="text-[#0B0B0B]/35">·</span>
                      <span>
                        {exhibitInfoCard.artefact.model3DType !== 'none'
                          ? '3D Relic Folio'
                          : 'Archival Plate'}
                      </span>
                    </div>
                    <h3 className="font-journal-display text-[1.45rem] sm:text-[1.65rem] text-[#000000] leading-[1.1] tracking-[-0.005em]">
                      {exhibitInfoCard.artefact.name}
                    </h3>
                    <p className="font-journal-sans text-[11px] text-[#555555] leading-snug pt-0.5">
                      <span className="text-[#0B0B0B] font-medium">{exhibitInfoCard.artefact.category}</span>
                      <span aria-hidden="true" className="mx-1.5 text-[#BDBDBD]">·</span>
                      <span className="tabular-nums">{exhibitInfoCard.artefact.yearLabel}</span>
                      <span className="block text-[#666666] mt-0.5">
                        {exhibitInfoCard.artefact.origin}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setExhibitInfoCard(null)}
                      aria-label="Close exhibit information"
                      className="w-8 h-8 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <div className="inline-flex border border-[#0B0B0B] bg-[#FFFFFF]" role="group" aria-label="Scroll description">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => scrollExhibitCardBy(-220)}
                        disabled={!exhibitScrollState.canScrollUp}
                        aria-label="Scroll description up"
                        title="Scroll up"
                        className="w-6 h-6 flex items-center justify-center text-[#0B0B0B] hover:bg-[#F6F8FC] hover:text-[#3D6EF2] disabled:opacity-25 disabled:cursor-default transition-colors cursor-pointer rounded-none"
                      >
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => scrollExhibitCardBy(220)}
                        disabled={!exhibitScrollState.canScrollDown}
                        aria-label="Scroll description down"
                        title="Scroll down"
                        className="w-6 h-6 border-l border-[#0B0B0B] flex items-center justify-center text-[#0B0B0B] hover:bg-[#F6F8FC] hover:text-[#3D6EF2] disabled:opacity-25 disabled:cursor-default transition-colors cursor-pointer rounded-none"
                      >
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </header>

                <div
                  ref={exhibitCardScrollRef}
                  data-scroll-panel="true"
                  data-testid="exhibit-info-card-body"
                  tabIndex={0}
                  onScroll={syncExhibitScrollState}
                  onWheel={(e) => e.stopPropagation()}
                  className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y select-text journal-scrollbar px-5 pt-4 pb-6 sm:px-6 sm:pt-5 sm:pb-6 space-y-5 focus:outline-none"
                >

                  {/* Hairline-Framed Exhibition Plate Photograph + Caption */}
                  {mediaAsset && (
                    <figure className="space-y-2">
                      <div className="p-1 bg-[#FFFFFF] border border-[#0B0B0B] rounded-none">
                        <div className="relative overflow-hidden aspect-[16/10] bg-[#111317]">
                          <img
                            src={mediaAsset.src}
                            alt={mediaAsset.alt || exhibitInfoCard.artefact.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                      <figcaption className="flex flex-col gap-0.5 px-0.5">
                        <span className="font-archival-serif italic text-[14px] text-[#222222] leading-snug">
                          {mediaAsset.caption}
                        </span>
                        <span className="font-journal-sans text-[9.5px] uppercase tracking-[0.12em] text-[#3D6EF2] font-medium">
                          {mediaAsset.classification}
                        </span>
                      </figcaption>
                    </figure>
                  )}

                  {/* Archival Serif Editorial Lead */}
                  <p className="font-archival-serif text-[18px] text-[#111111] leading-[1.64]">
                    {exhibitInfoCard.artefact.description}
                  </p>

                  {/* Historical Significance — Crisp Hairline Block */}
                  <blockquote className="py-3.5 border-y border-[#0B0B0B] space-y-1">
                    <span className="block font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                      Historical Significance
                    </span>
                    <p className="font-archival-serif italic text-[16.5px] text-[#0B0B0B] leading-[1.56]">
                      {exhibitInfoCard.artefact.significance}
                    </p>
                  </blockquote>

                  {/* Primary Source Evidence Folio — Interactive Testimony / Telegram / Dispatch */}
                  <PrimarySourceArtifactDeck
                    bundle={getArtefactPrimarySources(exhibitInfoCard.artefact)}
                    mode="compact"
                    theme="light"
                    heading="Verified Primary Sources"
                    isSpeaking={isSpeaking}
                    onSpeak={speakNarration}
                    onStop={stopNarration}
                  />

                  {/* Clean Stacked Archival Specification Ledger */}
                  <dl className="grid grid-cols-1 gap-3 pt-4 border-t border-[#0B0B0B]">
                    <div>
                      <dt className="font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                        Materials &amp; Construction
                      </dt>
                      <dd className="mt-1 font-journal-sans text-[12.5px] text-[#111111] leading-relaxed">
                        {exhibitInfoCard.artefact.materials}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 border-t border-[#D4D4D4]">
                      <div>
                        <dt className="font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                          Dimensions
                        </dt>
                        <dd className="mt-1 font-journal-sans text-[12px] tabular-nums text-[#111111] leading-snug">
                          {exhibitInfoCard.artefact.dimensions}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                          Status
                        </dt>
                        <dd className="mt-1 font-journal-sans text-[12px] font-medium text-[#0B0B0B] leading-snug">
                          {isCollectedCard ? 'Collected in Folio ✓' : 'Dossier Unlocked'}
                        </dd>
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-[#D4D4D4]">
                      <dt className="font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                        Provenance
                      </dt>
                      <dd className="mt-1 font-journal-sans text-[12px] text-[#4A4A4A] leading-relaxed">
                        {exhibitInfoCard.artefact.provenance}
                      </dd>
                    </div>
                  </dl>

                  {/* Linked Campaign Plate */}
                  {exhibitInfoCard.battle && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => onNavigatePortal(`/battles/${exhibitInfoCard.battle!.id}`)}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-none bg-[#F7F7F5] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] border border-[#0B0B0B] text-left transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <span className="block font-journal-sans text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] group-hover:text-[#80A6FF] font-medium">
                          Linked Campaign · {exhibitInfoCard.battle.dateRange}
                        </span>
                        <span className="font-journal-display text-[17px] text-[#000000] group-hover:text-[#FFFFFF] truncate block mt-0.5">
                          {exhibitInfoCard.battle.title}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#3D6EF2] group-hover:text-[#FFFFFF] shrink-0" aria-hidden="true" />
                    </button>
                  )}

                  {/* Personal Curator Note Snippet & Quick Access */}
                  {(() => {
                    const existingNote = savedNotes[exhibitInfoCard.artefact.id]?.trim() ?? '';
                    return (
                      <div className="pt-4 border-t border-[#0B0B0B] space-y-3">
                        {existingNote && (
                          <div className="bg-[#F6F8FC] border border-[#0B0B0B]/20 border-l-2 border-l-[#3D6EF2] px-3.5 py-2.5 space-y-1">
                            <span className="block font-journal-sans text-[9.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                              Personal Curator Note
                            </span>
                            <p className="font-archival-serif text-[13.5px] text-[#111111] leading-snug line-clamp-3 whitespace-pre-wrap">
                              {existingNote}
                            </p>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => toggleSaveArtefact(exhibitInfoCard.artefact.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              isCollectedCard
                                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] hover:bg-[#2A55CC]'
                                : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
                            }`}
                          >
                            <Bookmark
                              className={`w-3.5 h-3.5 ${isCollectedCard ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                            <span>{isCollectedCard ? 'Collected' : 'Collect'}</span>
                          </button>

                          <button
                            type="button"
                            data-uiverse-raw="true"
                            data-testid="exhibit-open-notes-btn"
                            onClick={() => {
                              museumAudio.playStepChime();
                              setInspectorModalState({
                                artefact: exhibitInfoCard.artefact,
                                battle: exhibitInfoCard.battle,
                                initialTab: 'notes',
                              });
                              setExhibitInfoCard(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC] hover:text-[#3D6EF2] hover:border-[#3D6EF2] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                            <span>{existingNote ? 'Edit Note' : 'Add Note'}</span>
                          </button>

                          <button
                            type="button"
                            data-uiverse-raw="true"
                            data-testid="exhibit-open-compare-btn"
                            onClick={() => {
                              museumAudio.playStepChime();
                              setComparatorState({
                                open: true,
                                tab: exhibitInfoCard.battle ? 'battles' : 'artefacts',
                                artefactId: exhibitInfoCard.artefact.id,
                                battleId: exhibitInfoCard.battle?.id ?? null,
                              });
                              setExhibitInfoCard(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC] hover:text-[#3D6EF2] hover:border-[#3D6EF2] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Scale className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                            <span>Compare</span>
                          </button>

                          {exhibitInfoCard.artefact.model3DType !== 'none' && (
                            <>
                              <button
                                type="button"
                                data-uiverse-raw="true"
                                data-testid="exhibit-open-metallurgy-btn"
                                onClick={() => {
                                  museumAudio.playStepChime();
                                  setInspectorModalState({
                                    artefact: exhibitInfoCard.artefact,
                                    battle: exhibitInfoCard.battle,
                                    initialTab: 'metallurgy',
                                  });
                                  setExhibitInfoCard(null);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Box className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>3D Assay</span>
                              </button>

                              <button
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => {
                                  museumAudio.playStepChime();
                                  onSelectArtefact(exhibitInfoCard.artefact);
                                  setExhibitInfoCard(null);
                                  onChangeViewMode('chamber');
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>360° View</span>
                              </button>
                            </>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => {
                              onSelectArtefact(exhibitInfoCard.artefact);
                              onToggleDossier();
                            }}
                            className="inline-flex items-center gap-1.5 font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-medium text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                            <span>Full Archive Record</span>
                          </button>

                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() =>
                              isSpeaking
                                ? stopNarration()
                                : speakNarration(
                                    `${exhibitInfoCard.artefact.name}. ${exhibitInfoCard.artefact.description}`
                                  )
                            }
                            className="inline-flex items-center gap-1.5 font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-medium text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 transition-colors cursor-pointer"
                          >
                            {isSpeaking ? (
                              <VolumeX className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                            )}
                            <span>{isSpeaking ? 'Stop Audio' : 'Listen'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Discreet Scroll Continuation Cue Footer */}
                {exhibitScrollState.canScrollDown && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => scrollExhibitCardBy(260)}
                    className="shrink-0 w-full flex items-center justify-center gap-1.5 py-2 border-t border-[#0B0B0B] bg-[#F6F8FC] text-[#3D6EF2] hover:bg-[#3D6EF2] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer rounded-none"
                  >
                    <span>Scroll for full dossier</span>
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </aside>
            );
          })()}
        </>
      )}

      {/* ===================================================================== */}
      {/* HISTORICAL AMBIENT SOUNDSCAPES CONTROL PANEL (Available in Any View)  */}
      {/* ===================================================================== */}
      {vrMode !== 'stereoscopic' && (
        <AudioControlPanel
          open={audioPanelOpen}
          onClose={() => setAudioPanelOpen(false)}
          viewMode={viewMode}
          isSpeaking={isSpeaking}
          onToggleNarration={() => {
            if (isSpeaking) {
              stopNarration();
            } else {
              const text =
                activeArtefact && viewMode === 'chamber'
                  ? `${activeArtefact.name}. ${activeArtefact.description}`
                  : `Gallery ${gallery.number}: ${gallery.title}. ${gallery.curatorialStatement}`;
              speakNarration(text);
            }
          }}
          narrationLabel={
            isSpeaking
              ? translate(language, 'stopNarration')
              : translate(language, 'audioNarration')
          }
        />
      )}

      {/* ===================================================================== */}
      {/* INTERACTIVE LIGHTING & ATMOSPHERE POPOVER (Available in Any View)     */}
      {/* ===================================================================== */}
      {atmospherePanelOpen && vrMode !== 'stereoscopic' && (
        <section
          aria-label="Gallery lighting and atmospheric controls"
          className={`absolute left-1/2 -translate-x-1/2 z-40 w-[min(640px,94%)] rounded-none bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-5 space-y-4 font-journal-sans ${
            viewMode === 'wing_remembrance' ? 'bottom-[180px]' : 'bottom-28'
          }`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#0B0B0B] pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Gallery Lighting &amp; Atmosphere Studio
                </p>
                <span className="text-[10px] px-2 py-0.5 rounded-none bg-[#FAF9F7] border border-[#0B0B0B]/25 text-[#0B0B0B] tabular-nums">
                  {liveClockSync
                    ? `Live · ${clockSnapshot.localTimeLabel} (${clockSnapshot.phaseLabel})`
                    : `Manual · ${computedAtmosphere.label}`}
                </span>
              </div>
              <p className="font-archival-serif text-[13px] text-[#333333] mt-1">{computedAtmosphere.subtitle}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="atmosphere-live-clock-toggle"
                onClick={toggleLiveClockSync}
                aria-pressed={liveClockSync}
                className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] px-2.5 py-1 rounded-none border cursor-pointer transition-colors ${
                  liveClockSync
                    ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2] font-semibold'
                    : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                }`}
              >
                <Clock className="w-3 h-3" aria-hidden="true" />
                <span>{liveClockSync ? 'Live Clock' : 'Sync Live Clock'}</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setAtmospherePanelOpen(false)}
                aria-label="Close lighting studio"
                className="p-1 text-[#0B0B0B] hover:text-[#3D6EF2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ATMOSPHERE_PRESETS.map((preset) => {
              const Icon = PRESET_ICON[preset.id];
              const active = atmosphereState.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => selectPreset(preset.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-none text-left cursor-pointer border transition-colors ${
                    active
                      ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] font-semibold'
                      : 'bg-[#FAF9F7] text-[#0B0B0B] border-[#0B0B0B]/25 hover:border-[#0B0B0B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] whitespace-nowrap">{preset.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-1">
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.12em] text-[#0B0B0B]">
                <span>Solar Elevation</span>
                <span className="text-[#3D6EF2] font-semibold tabular-nums">{atmosphereState.sunElevationDeg}°</span>
              </div>
              <input
                type="range"
                min={6}
                max={82}
                step={1}
                value={atmosphereState.sunElevationDeg}
                onChange={(e) =>
                  setAtmosphereState({
                    ...atmosphereState,
                    sunElevationDeg: Number(e.target.value),
                  })
                }
                className="w-full accent-[#3D6EF2] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.12em] text-[#0B0B0B]">
                <span>Solar Azimuth</span>
                <span className="text-[#3D6EF2] font-semibold tabular-nums">{atmosphereState.sunAzimuthDeg}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={5}
                value={atmosphereState.sunAzimuthDeg}
                onChange={(e) =>
                  setAtmosphereState({
                    ...atmosphereState,
                    sunAzimuthDeg: Number(e.target.value),
                  })
                }
                className="w-full accent-[#3D6EF2] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.12em] text-[#0B0B0B]">
                <span>Archival Spotlight Beam</span>
                <span className="text-[#3D6EF2] font-semibold tabular-nums">
                  {atmosphereState.spotlightIntensity.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2.5}
                step={0.05}
                value={atmosphereState.spotlightIntensity}
                onChange={(e) =>
                  setAtmosphereState({
                    ...atmosphereState,
                    spotlightIntensity: Number(e.target.value),
                  })
                }
                className="w-full accent-[#3D6EF2] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.12em] text-[#0B0B0B]">
                <span>Gallery Haze &amp; Shaft Glow</span>
                <span className="text-[#3D6EF2] font-semibold tabular-nums">
                  {atmosphereState.mistDensity.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={2.2}
                step={0.05}
                value={atmosphereState.mistDensity}
                onChange={(e) =>
                  setAtmosphereState({
                    ...atmosphereState,
                    mistDensity: Number(e.target.value),
                    interiorGlow: Number(
                      Math.min(2.0, Math.max(0.2, atmosphereState.interiorGlow)).toFixed(2)
                    ),
                  })
                }
                className="w-full accent-[#3D6EF2] cursor-pointer"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#0B0B0B]/15">
            <span className="text-[10px] uppercase tracking-[0.14em] text-[#555555]">
              Sanctuary Flame &amp; Drift
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="atmosphere-candlelight-toggle"
                aria-pressed={candlelightFlicker}
                onClick={() => setCandlelightFlicker((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] px-2.5 py-1.5 rounded-none border cursor-pointer transition-colors ${
                  candlelightFlicker
                    ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2] font-semibold'
                    : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                }`}
              >
                <Flame className="w-3 h-3" aria-hidden="true" />
                <span>Candlelight Flicker: {candlelightFlicker ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="atmosphere-smoke-toggle"
                aria-pressed={smokeDrift}
                onClick={() => setSmokeDrift((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] px-2.5 py-1.5 rounded-none border cursor-pointer transition-colors ${
                  smokeDrift
                    ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2] font-semibold'
                    : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                }`}
              >
                <Wind className="w-3 h-3" aria-hidden="true" />
                <span>Smoke Drift: {smokeDrift ? 'On' : 'Off'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* ACCESSIBILITY, VR, AUDIO GUIDE & MULTILINGUAL POPOVER                 */}
      {/* ===================================================================== */}
      {enteredMuseum && accessPanelOpen && vrMode !== 'stereoscopic' && (
        <section
          aria-label="Accessibility, VR, Audio Guide and Multilingual Suite"
          className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 w-[min(390px,94%)] rounded-none bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-5 space-y-4 font-journal-sans"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#0B0B0B] pb-2.5">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold flex items-center gap-1.5">
              <Accessibility className="w-3.5 h-3.5" aria-hidden="true" />
              <span>VR, Audio &amp; Accessibility</span>
            </p>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setAccessPanelOpen(false)}
              aria-label="Close accessibility controls"
              className="p-1 text-[#0B0B0B] hover:text-[#3D6EF2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                setAccessPanelOpen(false);
                setXrStatusMsg(null);
                setVrMode('stereoscopic');
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-none bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] text-[10.5px] uppercase tracking-[0.12em] font-medium hover:bg-[#3D6EF2] hover:border-[#3D6EF2] transition-colors cursor-pointer"
            >
              <Glasses className="w-4 h-4" aria-hidden="true" />
              <span>Enter Stereoscopic VR Headset Mode</span>
            </button>

            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                if (isSpeaking) {
                  stopNarration();
                } else {
                  const text =
                    activeArtefact && viewMode === 'chamber'
                      ? `${activeArtefact.name}. ${activeArtefact.description}`
                      : `Gallery ${gallery.number}: ${gallery.title}. ${gallery.curatorialStatement}`;
                  speakNarration(text);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-none bg-[#FAF9F7] border border-[#0B0B0B] text-[#0B0B0B] text-[10.5px] uppercase tracking-[0.12em] font-medium hover:bg-[#F6F8FC] transition-colors cursor-pointer"
            >
              {isSpeaking ? (
                <VolumeX className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
              )}
              <span>
                {isSpeaking
                  ? translate(language, 'stopNarration')
                  : translate(language, 'audioNarration')}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setHighContrast(!highContrast)}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-none border text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                  highContrast
                    ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                    : 'bg-[#FFFFFF] border-[#0B0B0B]/35 text-[#0B0B0B] hover:border-[#0B0B0B]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>High Contrast</span>
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setTextScale(textScale === 'large' ? 'standard' : 'large')}
                className={`px-3 py-1.5 rounded-none border text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors ${
                  textScale === 'large'
                    ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                    : 'bg-[#FFFFFF] border-[#0B0B0B]/35 text-[#0B0B0B] hover:border-[#0B0B0B]'
                }`}
              >
                Large Type: {textScale === 'large' ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className="space-y-1.5 pt-2.5 border-t border-[#0B0B0B]/15">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#555555]">
              <span>Museum Language</span>
              {onSwitchTo2D && (
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={onSwitchTo2D}
                  className="text-[#3D6EF2] font-semibold hover:underline cursor-pointer"
                >
                  Open 2D Catalogue
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setLanguage(lang.code)}
                  className={`py-1.5 rounded-none border text-[10.5px] uppercase tracking-[0.1em] cursor-pointer transition-colors ${
                    language === lang.code
                      ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] font-semibold'
                      : 'bg-[#FAF9F7] border-[#0B0B0B]/25 text-[#0B0B0B] hover:border-[#0B0B0B]'
                  }`}
                >
                  {lang.shortCode}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Live Spoken Audio Caption Strip */}
      {spokenCaption && vrMode !== 'stereoscopic' && (
        <div
          role="status"
          aria-live="polite"
          className="absolute bottom-24 left-1/2 -translate-x-1/2 z-25 w-[min(600px,92%)] rounded-none bg-[#FFFFFF] border border-[#0B0B0B] border-l-2 border-l-[#3D6EF2] px-5 py-2.5 flex items-center justify-between gap-3 font-journal-sans"
        >
          <p className="font-archival-serif text-[13.5px] text-[#0B0B0B] line-clamp-1">{spokenCaption}</p>
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={stopNarration}
            aria-label="Stop narration and close caption"
            className="text-[#3D6EF2] hover:text-[#0B0B0B] text-[10px] font-semibold uppercase tracking-[0.14em] shrink-0 cursor-pointer"
          >
            Stop
          </button>
        </div>
      )}

      {/* Brief "Did you know?" Architectural Gallery Transition Interstitial */}
      <AnimatePresence>
        {galleryVeilFactIdx !== null && !reducedMotion && (
          <motion.div
            key="gallery-transition-veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            data-testid="gallery-transition-veil"
            aria-live="polite"
            className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between bg-[#FFFFFF] text-[#0B0B0B] px-6 sm:px-14 py-10"
          >
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#3D6EF2] font-semibold">
              Did you know? · {CHAMBER_FACTS_INTERSTITIAL[galleryVeilFactIdx]?.code}
            </div>

            <div className="max-w-2xl mx-auto text-center space-y-4">
              <p className="font-serif text-3xl sm:text-5xl font-normal text-[#0B0B0B] leading-tight">
                {CHAMBER_FACTS_INTERSTITIAL[galleryVeilFactIdx]?.title}
              </p>
              <p className="text-sm sm:text-base text-[#444444] leading-relaxed max-w-xl mx-auto">
                {CHAMBER_FACTS_INTERSTITIAL[galleryVeilFactIdx]?.detail}
              </p>
            </div>

            <div className="flex items-end justify-between gap-4">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#555555]">
                The Great War Museum · 1914–1945
              </span>
              <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Entering Exhibition Hall</span>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive 3D Artifact Inspector & Metallurgical Breakdown Modal */}
      {inspectorModalState && (
        <ArtifactInspectorModal
          artefact={inspectorModalState.artefact}
          battle={inspectorModalState.battle}
          initialTab={inspectorModalState.initialTab}
          isSaved={savedArtefactIds.includes(inspectorModalState.artefact.id)}
          isSpeaking={isSpeaking}
          onToggleSave={() => toggleSaveArtefact(inspectorModalState.artefact.id)}
          onToggleSpeak={() =>
            isSpeaking
              ? stopNarration()
              : speakNarration(
                  `${inspectorModalState.artefact.name}. ${inspectorModalState.artefact.description}`
                )
          }
          onOpenBattle={(battleId) => onNavigatePortal(`/battles/${battleId}`)}
          onClose={() => setInspectorModalState(null)}
        />
      )}

      {/* Touch & Desktop Analog Thumbstick when Walk Mode is Active */}
      {walkMode && vrMode !== 'stereoscopic' && (
        <TouchWalkControls
          touchWalkRef={touchWalkRef}
          onActivity={() => canvasInvalidateRef.current?.()}
        />
      )}

      {/* Collapsible Frosted Mini-Map Radar with One-Click Room Teleport */}
      {vrMode !== 'stereoscopic' && (
        <div className="fixed top-[4.5rem] right-3 sm:right-5 z-20 flex flex-col items-end">
          <MiniMapRadar
            activeMode={viewMode}
            onTeleport={(targetMode) => {
              museumAudio.playStepChime();
              onChangeViewMode(targetMode);
            }}
          />
        </div>
      )}

      {/* Side-by-Side Artefact & Battle Comparator Modal (Pure White Paper Style) */}
      <MuseumComparatorModal
        open={comparatorState.open}
        initialTab={comparatorState.tab}
        initialArtefactId={comparatorState.artefactId}
        initialBattleId={comparatorState.battleId}
        onClose={() => setComparatorState((s) => ({ ...s, open: false }))}
        onInspectArtefact3D={(art) => {
          museumAudio.playStepChime();
          onSelectArtefact(art);
          setInspectorModalState({ artefact: art, initialTab: 'metallurgy' });
        }}
        onNavigateRoute={(route) => onNavigatePortal(route)}
      />

      {/* Interactive Archival Quiz & Collector Badges Modal (Pure White Paper Style) */}
      <ArchivalQuizModal
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        onNavigate={(route) => onNavigatePortal(route)}
      />
    </div>
  );
}
