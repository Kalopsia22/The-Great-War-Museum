import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Box,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  Radio,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import { useMuseumExperience } from '../context/MuseumExperienceContext';
import { MUSEUM_GALLERIES, ARTEFACTS } from '../data/museumAndArchive';
import { BATTLE_MAP } from '../data/battles';
import { SOURCE_MAP } from '../data/sources';
import {
  ARTEFACT_FORENSICS,
  COMPLETE_ANCHOR_EXHIBITION,
  type ForensicLayerFilter,
} from '../data/featuredExhibition';
import { translate } from '../utils/i18n';
import { AnimatedRelicPlate } from '../components/AnimatedRelicPlate';
import { DossierCompassSeal, DossierOrnamentalRule } from '../components/dossier/DossierArtElements';
import { PrimarySourceArtifactDeck } from '../components/dossier/ArchivalPrimarySources';
import { getArtefactPrimarySources } from '../data/primarySources';
import { CURATORIAL_MEDIA } from '../data/media';
import { VirtualMuseumCanvas } from '../components/museum/VirtualMuseumCanvas';
import { RotundaFloorplanModal } from '../components/museum/RotundaFloorplanModal';
import { InMuseumWingDrawer } from '../components/museum/InMuseumWingDrawer';
import { AnchorExhibitionModal } from '../components/museum/AnchorExhibitionModal';
import { PersonalCollectionDrawer } from '../components/museum/PersonalCollectionDrawer';
import { TrenchCrossSection3D } from '../components/museum/TrenchCrossSection3D';
import { WartimeBroadcastPlayer } from '../components/museum/WartimeBroadcastPlayer';
import type { MuseumWingId } from '../components/museum/R3FRotundaScene';
import {
  resolveAtmosphereFromClock,
  type AtmosphereClockSnapshot,
  type MuseumAtmosphereState,
} from '../utils/museumAtmosphere';
import {
  AMPHITHEATRE_SANCTUARY_STOPS,
  COMPLETION_BADGES,
  EXHIBITION_TRAILS,
  GUIDED_TOUR_STOPS,
  ROTUNDA_COURTYARD_STOPS,
  computeTrailProgress,
  getExhibitionTrailById,
  getGalleryPreferredSpatialMode,
  getGalleryVisualKey,
  progressToNearestGalleryIndex,
  stepGalleryIndex,
  type SpatialViewMode,
} from '../utils/museumNavigation';
import {
  getInitialOpeningStage,
  resolveOpeningCloudPalette,
  shouldLockSpatialFrontPage,
  shouldMountPrimaryMuseumCanvas,
  shouldMountSecondaryScene,
  shouldPlayOpeningSequence,
  type OpeningStage,
  type SpatialDossierTabId,
} from '../utils/museumOpening';
import { MuseumOpeningSequence } from '../components/museum/MuseumOpeningSequence';
import { MuseumDossiersModal } from '../components/museum/MuseumDossiersModal';
import { ArtifactInspectorModal, type InspectorTabId } from '../components/museum/ArtifactInspectorModal';
import { ArtefactChamberStory } from '../components/museum/ArtefactChamberStory';
import type { ArtefactRecord } from '../data/types';

export function VirtualMuseumPage({ showEntranceThreshold = false }: { showEntranceThreshold?: boolean }) {
  const { navigate, params, isDirectoryOpen, reducedMotion } = useArchiveRouter();
  const {
    language,
    savedArtefactIds,
    viewedDossierArtefactIds,
    markArtefactDossierViewed,
    toggleSaveArtefact,
    evidenceLayerMode,
    setEvidenceLayerMode,
    markGalleryVisited,
    visitedStopIds,
    completedTrailIds,
    earnedBadgeIds,
    recordTrailStopVisited,
    isSpeaking,
    speakNarration,
    stopNarration,
    collectionDrawerOpen,
    setCollectionDrawerOpen,
    exhibitionModalOpen,
    setExhibitionModalOpen,
  } = useMuseumExperience();

  const initialGalleryParam = params.get('gallery');
  const initialArtefactParam = params.get('artefact');
  const initialViewParam = (params.get('view') || params.get('room')) as SpatialViewMode | null;
  const initialTourParam = params.get('tour') === '1';
  const initialTrailParam = params.get('trail');
  const initialIntroParam = params.get('intro') === '1';
  const autostartParam = params.get('autostart') === '1';
  const initialFloorplanParam = params.get('floorplan') === '1';

  const initialArtefact =
    ARTEFACTS.find((a) => a.id === initialArtefactParam) ?? ARTEFACTS[0];

  const playIntroOnBoot = shouldPlayOpeningSequence({
    showEntranceThreshold,
    introParam: initialIntroParam,
    autostart: autostartParam,
    viewParam: initialViewParam,
    galleryParam: initialGalleryParam,
    artefactParam: initialArtefactParam,
    tourParam: initialTourParam,
    floorplanParam: initialFloorplanParam,
  });

  const [openingStage, setOpeningStage] = useState<OpeningStage>(() =>
    getInitialOpeningStage(playIntroOnBoot, reducedMotion)
  );
  const [suppressBootVeil, setSuppressBootVeil] = useState<boolean>(true);
  const [enteredMuseum, setEnteredMuseum] = useState<boolean>(true);
  const [navMode, setNavMode] = useState<'3d' | '2d'>('3d');
  const [exteriorStopIndex, setExteriorStopIndex] = useState(0);
  const [rotundaExploreMode, setRotundaExploreMode] = useState<'courtyard' | 'spiral'>('courtyard');
  const [rotundaCourtyardStopIndex, setRotundaCourtyardStopIndex] = useState(1);
  const [spatialViewMode, setSpatialViewMode] = useState<SpatialViewMode>(
    initialViewParam && initialViewParam !== 'exterior'
      ? initialViewParam
      : initialArtefactParam
      ? 'chamber'
      : 'rotunda'
  );
  const [liveClockSync, setLiveClockSync] = useState<boolean>(true);
  const [clockSnapshot, setClockSnapshot] = useState<AtmosphereClockSnapshot>(() =>
    resolveAtmosphereFromClock(new Date())
  );
  const [atmosphereState, setAtmosphereState] = useState<MuseumAtmosphereState>(
    () => clockSnapshot.state
  );

  useEffect(() => {
    const syncClockAtmosphere = () => {
      const snap = resolveAtmosphereFromClock(new Date());
      setClockSnapshot(snap);
      if (liveClockSync) {
        setAtmosphereState(snap.state);
      }
    };
    syncClockAtmosphere();
    const intervalId = window.setInterval(syncClockAtmosphere, 30_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncClockAtmosphere();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [liveClockSync]);

  const handleManualAtmosphereChange = (next: MuseumAtmosphereState) => {
    setLiveClockSync(false);
    setAtmosphereState(next);
  };

  const handleToggleLiveClockSync = () => {
    setLiveClockSync((prev) => {
      const next = !prev;
      if (next) {
        const snap = resolveAtmosphereFromClock(new Date());
        setClockSnapshot(snap);
        setAtmosphereState(snap.state);
      }
      return next;
    });
  };
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const initialGalleryIdResolved =
    initialGalleryParam && MUSEUM_GALLERIES.some((g) => g.id === initialGalleryParam)
      ? initialGalleryParam
      : initialArtefact.galleryId;
  const initialGalleryIdxResolved = Math.max(
    0,
    MUSEUM_GALLERIES.findIndex((g) => g.id === initialGalleryIdResolved)
  );

  const [selectedGalleryId, setSelectedGalleryId] = useState<string>(initialGalleryIdResolved);
  const [spiralProgress, setSpiralProgress] = useState<number>(
    MUSEUM_GALLERIES.length > 1 ? initialGalleryIdxResolved / (MUSEUM_GALLERIES.length - 1) : 0
  );
  const [selectedArtefactId, setSelectedArtefactId] = useState<string>(initialArtefact.id);
  const [floorplanOpen, setFloorplanOpen] = useState(initialFloorplanParam);
  const [dossierDrawerOpen, setDossierDrawerOpen] = useState(false);
  const [dossierHubTab, setDossierHubTab] = useState<SpatialDossierTabId | null>(null);
  const [activeWingDrawer, setActiveWingDrawer] = useState<MuseumWingId | null>(null);
  const [activeTrailId, setActiveTrailId] = useState<string>(
    () => getExhibitionTrailById(initialTrailParam ?? 'trail-grand-tour').id
  );
  const [guidedTourOpen, setGuidedTourOpen] = useState(initialTourParam);
  const [tourIndex, setTourIndex] = useState(0);
  const [tourAutoAdvance, setTourAutoAdvance] = useState(false);
  const [tourVoiceSync, setTourVoiceSync] = useState(false);
  const [expandedRelicArtefact, setExpandedRelicArtefact] = useState<ArtefactRecord | null>(null);
  const [exhibitionInspector, setExhibitionInspector] = useState<{
    artefact: ArtefactRecord;
    initialTab: InspectorTabId;
  } | null>(null);

  useEffect(() => {
    if (!expandedRelicArtefact) return;
    markArtefactDossierViewed(expandedRelicArtefact.id);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedRelicArtefact(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedRelicArtefact, markArtefactDossierViewed]);

  useEffect(() => {
    const onReturnToEntrance = () => {
      setNavMode('3d');
      setEnteredMuseum(true);
      setRotundaExploreMode('courtyard');
      setRotundaCourtyardStopIndex(1);
      setGuidedTourOpen(false);
      setDossierDrawerOpen(false);
      setSpatialViewMode('rotunda');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('museum:return-to-entrance', onReturnToEntrance);
    return () => window.removeEventListener('museum:return-to-entrance', onReturnToEntrance);
  }, []);

  useEffect(() => {
    const aParam = params.get('artefact');
    if (aParam) {
      const found = ARTEFACTS.find((a) => a.id === aParam);
      if (found) {
        setSelectedArtefactId(found.id);
        setSelectedGalleryId(found.galleryId);
        markGalleryVisited(found.galleryId);
        const idx = MUSEUM_GALLERIES.findIndex((g) => g.id === found.galleryId);
        if (idx >= 0 && MUSEUM_GALLERIES.length > 1) {
          setSpiralProgress(idx / (MUSEUM_GALLERIES.length - 1));
        }
        setEnteredMuseum(true);
        if (found.model3DType !== 'none') setSpatialViewMode('chamber');
      }
    }
    const gParam = params.get('gallery');
    if (gParam && MUSEUM_GALLERIES.some((g) => g.id === gParam)) {
      setSelectedGalleryId(gParam);
      markGalleryVisited(gParam);
      const idx = MUSEUM_GALLERIES.findIndex((g) => g.id === gParam);
      if (idx >= 0 && MUSEUM_GALLERIES.length > 1) {
        setSpiralProgress(idx / (MUSEUM_GALLERIES.length - 1));
      }
      setEnteredMuseum(true);
    }
    const vParam = params.get('view') as SpatialViewMode | null;
    if (vParam && vParam !== 'exterior') {
      setEnteredMuseum(true);
      setSpatialViewMode(vParam);
    } else if (vParam === 'exterior') {
      setEnteredMuseum(true);
      setRotundaExploreMode('courtyard');
      setRotundaCourtyardStopIndex(1);
      setSpatialViewMode('rotunda');
    }
    if (params.get('floorplan') === '1') {
      setEnteredMuseum(true);
      setFloorplanOpen(true);
    }
    if (params.get('tour') === '1') {
      const trailParam = params.get('trail');
      const targetTrail = getExhibitionTrailById(trailParam ?? 'trail-grand-tour');
      setActiveTrailId(targetTrail.id);
      setTourIndex(0);
      setGuidedTourOpen(true);
      setEnteredMuseum(true);
      const firstStop = targetTrail.stops[0];
      if (firstStop) {
        setSelectedGalleryId(firstStop.galleryId);
        markGalleryVisited(firstStop.galleryId);
        recordTrailStopVisited(firstStop.id);
        setSelectedArtefactId(firstStop.artefactId);
        if (!vParam) {
          setSpatialViewMode(firstStop.viewMode);
        }
      }
    }
    const dossierParam = params.get('dossier') as SpatialDossierTabId | null;
    if (dossierParam === 'holdings' || dossierParam === 'trench' || dossierParam === 'radio') {
      setDossierHubTab(dossierParam);
      setOpeningStage('complete');
    }
    if (params.get('autostart') === '1') {
      setOpeningStage('complete');
      setEnteredMuseum(true);
      if (!vParam && !aParam) {
        setSpatialViewMode('rotunda');
      }
    } else if (!showEntranceThreshold && !vParam && !aParam && !gParam && params.get('tour') !== '1') {
      setOpeningStage('complete');
      setEnteredMuseum(true);
      setSpatialViewMode('rotunda');
    } else if (aParam || gParam || vParam || params.get('floorplan') === '1' || params.get('tour') === '1') {
      setOpeningStage('complete');
    }
  }, [params, markGalleryVisited, recordTrailStopVisited, showEntranceThreshold]);

  const galleryIndex = Math.max(
    0,
    MUSEUM_GALLERIES.findIndex((g) => g.id === selectedGalleryId)
  );
  const activeGallery = MUSEUM_GALLERIES[galleryIndex] ?? MUSEUM_GALLERIES[0];

  const activeArtefact: ArtefactRecord =
    ARTEFACTS.find((a) => a.id === selectedArtefactId) ?? ARTEFACTS[0];

  useEffect(() => {
    if (dossierDrawerOpen || dossierHubTab === 'holdings') {
      markArtefactDossierViewed(activeArtefact.id);
    }
  }, [dossierDrawerOpen, dossierHubTab, activeArtefact.id, markArtefactDossierViewed]);

  const galleryArtefacts = ARTEFACTS.filter((a) => activeGallery.artefactIds.includes(a.id));
  const threeDArtefacts = ARTEFACTS.filter((a) => a.model3DType !== 'none');
  const stageArtefacts = galleryArtefacts.some((a) => a.model3DType !== 'none')
    ? galleryArtefacts
    : threeDArtefacts;

  const handleSelectGallery = (galleryId: string, explicitMode?: SpatialViewMode) => {
    setEnteredMuseum(true);
    setSelectedGalleryId(galleryId);
    markGalleryVisited(galleryId);
    const idx = MUSEUM_GALLERIES.findIndex((g) => g.id === galleryId);
    if (idx >= 0 && MUSEUM_GALLERIES.length > 1) {
      setSpiralProgress(idx / (MUSEUM_GALLERIES.length - 1));
    }
    const gal = MUSEUM_GALLERIES.find((g) => g.id === galleryId);
    if (gal && gal.artefactIds.length > 0) {
      const firstArt = ARTEFACTS.find((a) => a.id === gal.artefactIds[0]);
      if (firstArt) setSelectedArtefactId(firstArt.id);
    }
    const targetMode = explicitMode ?? getGalleryPreferredSpatialMode(galleryId) ?? 'rotunda';
    if (explicitMode === 'rotunda') {
      setRotundaExploreMode('spiral');
    }
    setSpatialViewMode(targetMode);
  };

  const handleSpiralProgressChange = (next: number) => {
    setRotundaExploreMode('spiral');
    const clamped = Math.max(0, Math.min(1, next));
    setSpiralProgress(clamped);
    const nearestIdx = progressToNearestGalleryIndex(clamped, MUSEUM_GALLERIES.length);
    const nearestGal = MUSEUM_GALLERIES[nearestIdx];
    if (nearestGal && nearestGal.id !== selectedGalleryId) {
      setSelectedGalleryId(nearestGal.id);
      if (nearestGal.artefactIds.length > 0) {
        const firstArt = ARTEFACTS.find((a) => a.id === nearestGal.artefactIds[0]);
        if (firstArt) setSelectedArtefactId(firstArt.id);
      }
    }
  };

  const handleStepGallery = (delta: number) => {
    const nextIdx = stepGalleryIndex(galleryIndex, delta, MUSEUM_GALLERIES.length);
    const keepMode = spatialViewMode === 'amphitheatre' ? 'amphitheatre' : 'rotunda';
    handleSelectGallery(MUSEUM_GALLERIES[nextIdx].id, keepMode);
  };

  const activeTrail = getExhibitionTrailById(activeTrailId);
  const trailStops = activeTrail.stops.length > 0 ? activeTrail.stops : GUIDED_TOUR_STOPS;
  const clampedTourIndex = Math.max(0, Math.min(trailStops.length - 1, tourIndex));
  const activeTourStop = trailStops[clampedTourIndex] ?? trailStops[0];
  const activeTrailProgress = computeTrailProgress(activeTrail, visitedStopIds);
  const activeTrailBadge = COMPLETION_BADGES.find((b) => b.id === activeTrail.badgeId);
  const isActiveTrailBadgeEarned = earnedBadgeIds.includes(activeTrail.badgeId);

  const applyTourStop = useCallback(
    (idx: number, trailIdOverride?: string) => {
      const targetTrail = getExhibitionTrailById(trailIdOverride ?? activeTrailId);
      const stops = targetTrail.stops.length > 0 ? targetTrail.stops : GUIDED_TOUR_STOPS;
      const safeIdx = ((idx % stops.length) + stops.length) % stops.length;
      const stop = stops[safeIdx];
      if (!stop) return;
      if (trailIdOverride) {
        setActiveTrailId(targetTrail.id);
      }
      setTourIndex(safeIdx);
      setSelectedGalleryId(stop.galleryId);
      markGalleryVisited(stop.galleryId);
      recordTrailStopVisited(stop.id);
      const gIdx = MUSEUM_GALLERIES.findIndex((g) => g.id === stop.galleryId);
      if (gIdx >= 0 && MUSEUM_GALLERIES.length > 1) {
        setSpiralProgress(gIdx / (MUSEUM_GALLERIES.length - 1));
      }
      setSelectedArtefactId(stop.artefactId);
      if (stop.viewMode === 'rotunda') {
        setRotundaExploreMode('spiral');
      }
      setSpatialViewMode(stop.viewMode);
      setNavMode('3d');
    },
    [activeTrailId, markGalleryVisited, recordTrailStopVisited]
  );

  useEffect(() => {
    if (!guidedTourOpen) {
      setTourAutoAdvance(false);
      setTourVoiceSync(false);
      stopNarration();
    }
  }, [guidedTourOpen, stopNarration]);

  useEffect(() => {
    if (!guidedTourOpen || !tourVoiceSync || !activeTourStop) return;
    speakNarration(
      `${activeTourStop.roomLabel}. ${activeTourStop.headline}. ${activeTourStop.curatorialNarration}`
    );
  }, [guidedTourOpen, tourVoiceSync, activeTourStop, speakNarration]);

  useEffect(() => {
    if (!guidedTourOpen || !tourAutoAdvance || reducedMotion) return;
    const timer = window.setInterval(() => {
      applyTourStop(clampedTourIndex + 1);
    }, tourVoiceSync ? 9500 : 6200);
    return () => window.clearInterval(timer);
  }, [guidedTourOpen, tourAutoAdvance, tourVoiceSync, reducedMotion, clampedTourIndex, applyTourStop]);

  const handleChangeSpatialViewMode = (mode: SpatialViewMode) => {
    if (mode === 'chamber' && activeArtefact.model3DType === 'none') {
      const first3D = stageArtefacts.find((a) => a.model3DType !== 'none') ?? threeDArtefacts[0];
      if (first3D) setSelectedArtefactId(first3D.id);
    }
    if (mode === 'rotunda' && spatialViewMode !== 'rotunda') {
      setRotundaExploreMode('courtyard');
    }
    if (mode !== 'chamber' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setSpatialViewMode(mode);
  };

  const [courtyardMistVeil, setCourtyardMistVeil] = useState<'hidden' | 'solid' | 'fading'>('hidden');

  useEffect(() => {
    if (courtyardMistVeil === 'solid') {
      const fadeTimer = window.setTimeout(() => setCourtyardMistVeil('fading'), 90);
      return () => window.clearTimeout(fadeTimer);
    }
    if (courtyardMistVeil === 'fading') {
      const clearTimer = window.setTimeout(() => setCourtyardMistVeil('hidden'), 540);
      return () => window.clearTimeout(clearTimer);
    }
  }, [courtyardMistVeil]);

  const handleAdvanceToArrival = useCallback(() => setOpeningStage('arrival'), []);
  const handleStartPrologue = useCallback(() => setOpeningStage('prologue'), []);
  const handleBeginDissolve = useCallback(() => setOpeningStage('dissolve'), []);
  const handleCompleteOpening = useCallback(() => {
    setOpeningStage((prev) => {
      if (prev === 'dissolve' && !reducedMotion) {
        setCourtyardMistVeil('solid');
      }
      return 'complete';
    });
  }, [reducedMotion]);

  const mountPrimaryCanvas = shouldMountPrimaryMuseumCanvas(openingStage);
  const mountSecondaryScene = shouldMountSecondaryScene(openingStage);
  const spatialLocked = shouldLockSpatialFrontPage(navMode, webglUnavailable);
  const isChamberScrollView = spatialLocked && spatialViewMode === 'chamber';

  return (
    <div
      className={
        !spatialLocked || isChamberScrollView
          ? 'bg-[#F6F3EC] text-[#1B1D21] min-h-dvh overflow-x-hidden'
          : 'bg-[#F6F3EC] text-[#1B1D21] h-dvh overflow-hidden'
      }
      data-museum-entered={enteredMuseum ? 'true' : 'false'}
      data-opening-stage={openingStage}
      data-spatial-locked={spatialLocked ? 'true' : 'false'}
    >
      {openingStage !== 'complete' && (
        <MuseumOpeningSequence
          stage={openingStage}
          atmospherePreset={atmosphereState.preset}
          reducedMotion={reducedMotion}
          onAdvanceToArrival={handleAdvanceToArrival}
          onReturnToArrival={handleAdvanceToArrival}
          onStartPrologue={handleStartPrologue}
          onBeginDissolve={handleBeginDissolve}
          onComplete={handleCompleteOpening}
        />
      )}

      {courtyardMistVeil !== 'hidden' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-40 transition-opacity duration-500 ease-out ${
            courtyardMistVeil === 'fading' ? 'opacity-0' : 'opacity-100'
          }`}
          style={{
            backgroundColor: resolveOpeningCloudPalette(atmosphereState.preset).bloomBgColor,
          }}
        />
      )}

      {/* FULL-VIEWPORT 3D ROTUNDA WITH THREE GATEWAYS ON BOOT & ALL INTERIOR SPACES (Zero Scroll Front Page) */}
      {spatialLocked ? (
        <section
          aria-label="Interactive 3D Virtual Museum"
          className="relative w-full h-dvh overflow-hidden bg-[#F6F3EC] shrink-0"
        >
          {mountPrimaryCanvas ? (
            <VirtualMuseumCanvas
            gallery={activeGallery}
            galleryIndex={galleryIndex}
            totalGalleries={MUSEUM_GALLERIES.length}
            spiralProgress={spiralProgress}
            onSpiralProgressChange={(next) => {
              handleSpiralProgressChange(next);
              const nearestIdx = progressToNearestGalleryIndex(next, MUSEUM_GALLERIES.length);
              const gal = MUSEUM_GALLERIES[nearestIdx];
              if (gal) markGalleryVisited(gal.id);
            }}
            artefacts={stageArtefacts}
            activeArtefact={activeArtefact}
            viewMode={spatialViewMode}
            enteredMuseum={enteredMuseum}
            exteriorStopIndex={exteriorStopIndex}
            rotundaExploreMode={rotundaExploreMode}
            rotundaCourtyardStopIndex={rotundaCourtyardStopIndex}
            onSelectRotundaExploreMode={(mode) => setRotundaExploreMode(mode)}
            onStepRotundaCourtyardStop={(delta) =>
              setRotundaCourtyardStopIndex(
                (i) => (i + delta + ROTUNDA_COURTYARD_STOPS.length) % ROTUNDA_COURTYARD_STOPS.length
              )
            }
            onSelectExteriorStop={(idx) => setExteriorStopIndex(idx)}
            onStepExteriorStop={(delta) =>
              setExteriorStopIndex(
                (i) => (i + delta + AMPHITHEATRE_SANCTUARY_STOPS.length) % AMPHITHEATRE_SANCTUARY_STOPS.length
              )
            }
            onDiscoverExteriorStop={(mode) => {
              setEnteredMuseum(true);
              const targetGalId =
                mode === 'vestibule_ww1'
                  ? 'gal-12'
                  : mode === 'vestibule_ww2'
                  ? 'gal-13'
                  : mode === 'amphitheatre'
                  ? 'gal-02'
                  : activeGallery.id;
              setSelectedGalleryId(targetGalId);
              const idx = MUSEUM_GALLERIES.findIndex((g) => g.id === targetGalId);
              if (idx >= 0 && MUSEUM_GALLERIES.length > 1) {
                setSpiralProgress(idx / (MUSEUM_GALLERIES.length - 1));
              }
              const targetGal = MUSEUM_GALLERIES.find((g) => g.id === targetGalId);
              if (targetGal && targetGal.artefactIds.length > 0) {
                const firstArt = ARTEFACTS.find((a) => a.id === targetGal.artefactIds[0]);
                if (firstArt) setSelectedArtefactId(firstArt.id);
              }
              markGalleryVisited(targetGalId);
              handleChangeSpatialViewMode(mode);
            }}
            onExitVestibuleToGateway={() => {
              setEnteredMuseum(true);
              setRotundaExploreMode('courtyard');
              setRotundaCourtyardStopIndex(1);
              setGuidedTourOpen(false);
              setSpatialViewMode('rotunda');
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
            }}
            onBackToHome={() => {
              setEnteredMuseum(true);
              setRotundaExploreMode('courtyard');
              setRotundaCourtyardStopIndex(1);
              setGuidedTourOpen(false);
              setSpatialViewMode('rotunda');
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
            }}
            guidedTourOpen={guidedTourOpen}
            onToggleGuidedTour={() => {
              if (!guidedTourOpen) {
                setGuidedTourOpen(true);
                applyTourStop(tourIndex);
              } else {
                setGuidedTourOpen(false);
              }
            }}
            onSwitchTo2D={() => setDossierHubTab('holdings')}
            onOpenDossierTab={(tab) => setDossierHubTab(tab)}
            atmosphereState={atmosphereState}
            onChangeAtmosphere={handleManualAtmosphereChange}
            liveClockSync={liveClockSync}
            clockSnapshot={clockSnapshot}
            onToggleLiveClockSync={handleToggleLiveClockSync}
            onChangeViewMode={handleChangeSpatialViewMode}
            onSelectArtefact={(art) => setSelectedArtefactId(art.id)}
            onSelectGalleryById={(galId) => handleSelectGallery(galId, 'rotunda')}
            onStepGallery={handleStepGallery}
            onOpenFloorplan={() => setFloorplanOpen(true)}
            onToggleDossier={() => setDossierDrawerOpen((o) => !o)}
            isDossierOpen={dossierDrawerOpen}
            hideBootVeil={suppressBootVeil || openingStage !== 'complete'}
            onReplayOpening={() => {
              setSuppressBootVeil(true);
              setEnteredMuseum(true);
              setRotundaExploreMode('courtyard');
              setRotundaCourtyardStopIndex(1);
              setGuidedTourOpen(false);
              setDossierDrawerOpen(false);
              setDossierHubTab(null);
              setSpatialViewMode('rotunda');
              setOpeningStage('arrival');
            }}
            pauseTicker={
              openingStage !== 'complete' ||
              floorplanOpen ||
              Boolean(activeWingDrawer) ||
              Boolean(dossierHubTab) ||
              exhibitionModalOpen ||
              collectionDrawerOpen ||
              isDirectoryOpen ||
              Boolean(expandedRelicArtefact) ||
              Boolean(exhibitionInspector)
            }
            onOpenWing={(wing) => {
              if (!webglUnavailable) {
                const targetMode =
                  wing === 'atlas'
                    ? 'wing_atlas'
                    : wing === 'films'
                    ? 'wing_auditorium'
                    : 'wing_remembrance';
                setEnteredMuseum(true);
                setNavMode('3d');
                handleChangeSpatialViewMode(targetMode);
              } else {
                setActiveWingDrawer(wing);
              }
            }}
            onNavigatePortal={(route) => navigate(route)}
            onWebGLUnavailable={() => {
              setWebglUnavailable(true);
              setNavMode('2d');
            }}
          />
          ) : (
            <div className="w-full h-full bg-[#EAE6DC]" aria-hidden="true" />
          )}

          {/* Curated Docent-Led Spatial Tour Card (Bottom-Left cleanly above minimal HUD) */}
          {guidedTourOpen && activeTourStop && (
            <aside
              aria-label="Docent-led spatial tour commentary"
              data-testid="guided-spatial-tour-card"
              className="absolute bottom-32 sm:bottom-36 left-4 sm:left-6 z-20 w-[min(476px,calc(100%-2rem))] rounded-none bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-4 sm:p-5 space-y-3 font-journal-sans"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2]"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold tabular-nums">
                  Docent Spatial Tour · Stop 0{activeTourStop.stepNumber} / 0{trailStops.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="tour-docent-voice-btn"
                    aria-pressed={tourVoiceSync || isSpeaking}
                    onClick={() => {
                      if (tourVoiceSync || isSpeaking) {
                        setTourVoiceSync(false);
                        stopNarration();
                      } else {
                        setTourVoiceSync(true);
                        speakNarration(
                          `${activeTourStop.roomLabel}. ${activeTourStop.headline}. ${activeTourStop.curatorialNarration}`
                        );
                      }
                    }}
                    aria-label={tourVoiceSync || isSpeaking ? 'Stop synced docent voice' : 'Enable voice-guided narration'}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-none border text-[10px] uppercase tracking-[0.1em] cursor-pointer transition-colors ${
                      tourVoiceSync || isSpeaking
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                        : 'border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                    }`}
                  >
                    {tourVoiceSync || isSpeaking ? (
                      <VolumeX className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3 h-3 text-[#3D6EF2]" aria-hidden="true" />
                    )}
                    <span>{tourVoiceSync ? 'Voice Sync' : isSpeaking ? 'Mute' : 'Docent'}</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="tour-auto-advance-btn"
                    onClick={() => setTourAutoAdvance((a) => !a)}
                    aria-pressed={tourAutoAdvance}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-none border text-[10px] uppercase tracking-[0.1em] cursor-pointer transition-colors ${
                      tourAutoAdvance
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-semibold'
                        : 'border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                    }`}
                  >
                    {tourAutoAdvance ? (
                      <Pause className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{tourAutoAdvance ? 'Auto On' : 'Auto'}</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setGuidedTourOpen(false)}
                    aria-label="Close guided tour"
                    className="p-0.5 text-[#0B0B0B] hover:text-[#3D6EF2] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stop Synchronization Progress Bar */}
              <div
                aria-hidden="true"
                className="h-[2px] w-full bg-[#0B0B0B]/10 overflow-hidden"
              >
                <div
                  className="h-full bg-[#3D6EF2] transition-all duration-300"
                  style={{
                    width: `${Math.round(((clampedTourIndex + 1) / Math.max(1, trailStops.length)) * 100)}%`,
                  }}
                />
              </div>

              <div
                role="tablist"
                aria-label="Curated exhibition trails"
                className="flex items-center gap-1 overflow-x-auto pb-0.5"
              >
                {EXHIBITION_TRAILS.map((trail) => {
                  const selected = trail.id === activeTrail.id;
                  const prog = computeTrailProgress(trail, visitedStopIds);
                  return (
                    <button
                      key={trail.id}
                      role="tab"
                      type="button"
                      data-uiverse-raw="true"
                      aria-selected={selected}
                      data-testid={`tour-trail-tab-${trail.id}`}
                      onClick={() => applyTourStop(0, trail.id)}
                      className={`px-2 py-1 rounded-none text-[10px] uppercase tracking-[0.08em] whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                        selected
                          ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] font-semibold'
                          : 'bg-[#FAF9F7] text-[#0B0B0B] border-[#0B0B0B]/25 hover:border-[#0B0B0B]'
                      }`}
                    >
                      {trail.shortLabel} ({prog.completedCount}/{prog.totalStops})
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.12em]">
                <span className="text-[#555555] truncate">{activeTourStop.roomLabel}</span>
                <span className="text-[#3D6EF2] font-semibold shrink-0 tabular-nums">
                  {activeTrailProgress.completedCount}/{activeTrailProgress.totalStops} Explored
                  {isActiveTrailBadgeEarned && activeTrailBadge ? ` · ${activeTrailBadge.title} ★` : ''}
                </span>
              </div>

              <h3 className="font-journal-display text-xl sm:text-[1.4rem] text-[#000000] leading-tight">
                {activeTourStop.headline}
              </h3>
              <p className="font-archival-serif text-[14.5px] text-[#222222] leading-relaxed">
                {activeTourStop.curatorialNarration}
              </p>
              <p className="text-[10.5px] text-[#555555] pt-2 border-t border-[#0B0B0B]/15">
                {activeTourStop.archivalWitnessNote}
              </p>
              <div className="pt-2 border-t border-[#0B0B0B] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="tour-prev-stop-btn"
                  onClick={() => applyTourStop(clampedTourIndex - 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[10px] uppercase tracking-[0.12em] font-medium text-[#0B0B0B] hover:bg-[#F6F8FC] cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setDossierDrawerOpen(true)}
                    className="text-[10px] uppercase tracking-[0.12em] font-semibold text-[#3D6EF2] hover:text-[#0B0B0B] underline underline-offset-4 cursor-pointer"
                  >
                    Archive Record
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="tour-open-badges-btn"
                    onClick={() => setCollectionDrawerOpen(true)}
                    className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-[#0B0B0B] hover:text-[#3D6EF2] cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Badges ({earnedBadgeIds.length})</span>
                  </button>
                </div>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="tour-next-stop-btn"
                  onClick={() => applyTourStop(clampedTourIndex + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-none bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                >
                  <span>Next Stop</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {completedTrailIds.length > 0 && (
                <p className="text-[10px] uppercase tracking-[0.12em] text-[#3D6EF2] pt-0.5 tabular-nums">
                  Completed trails synced: {completedTrailIds.length}/{EXHIBITION_TRAILS.length}
                </p>
              )}
            </aside>
          )}

          {/* Slide-Over Vita Journal Accession Dossier / Archive Record Drawer */}
          {dossierDrawerOpen && (
            <aside
              aria-label="Object accession dossier"
              data-scroll-panel="true"
              onWheel={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              className="fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[476px] bg-[#FFFFFF] text-[#0B0B0B] border-l border-[#0B0B0B] overflow-y-auto overscroll-contain touch-pan-y select-text journal-scrollbar font-journal-sans"
            >
              <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#0B0B0B]">
                <div className="min-w-0">
                  <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-medium">
                    Accession Dossier · {activeArtefact.archivalReference}
                  </p>
                  <h3 className="font-journal-display text-[1.75rem] sm:text-[1.95rem] text-[#000000] mt-2 leading-[1.1] tracking-[-0.005em]">
                    {activeArtefact.name}
                  </h3>
                </div>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setDossierDrawerOpen(false)}
                  aria-label="Close accession dossier"
                  className="w-8 h-8 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => {
                    if (!viewedDossierArtefactIds.includes(activeArtefact.id)) {
                      markArtefactDossierViewed(activeArtefact.id);
                    }
                    toggleSaveArtefact(activeArtefact.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-medium border cursor-pointer transition-colors ${
                    savedArtefactIds.includes(activeArtefact.id)
                      ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2] hover:bg-[#2A55CC]'
                      : 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      savedArtefactIds.includes(activeArtefact.id) ? 'fill-current' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {savedArtefactIds.includes(activeArtefact.id)
                      ? translate(language, 'savedInCollection')
                      : 'Collect Relic'}
                  </span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() =>
                    isSpeaking
                      ? stopNarration()
                      : speakNarration(`${activeArtefact.name}. ${activeArtefact.description}`)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                >
                  {isSpeaking ? (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {isSpeaking
                      ? translate(language, 'stopNarration')
                      : translate(language, 'audioNarration')}
                  </span>
                </button>
              </div>

              {activeArtefact.imageKey && (
                <div className="p-1 bg-[#FFFFFF] border border-[#0B0B0B] rounded-none">
                  <AnimatedRelicPlate
                    assetKey={activeArtefact.imageKey}
                    title={activeArtefact.name}
                    archivalReference={activeArtefact.archivalReference}
                    aspectClass="aspect-[16/10]"
                    onExpandStudy={() => setExpandedRelicArtefact(activeArtefact)}
                  />
                </div>
              )}

              <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                {activeArtefact.reconstructionStatus}
              </p>

              <p className="font-archival-serif text-[18.5px] text-[#111111] leading-[1.68]">
                {activeArtefact.description}
              </p>

              {activeArtefact.model3DType !== 'none' && ARTEFACT_FORENSICS[activeArtefact.model3DType] && (
                <div className="bg-[#F7F7F5] text-[#0B0B0B] p-4 rounded-none border border-[#0B0B0B] space-y-2.5 text-[12.5px]">
                  <div className="flex items-center justify-between gap-2 font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                      <span>Forensic Material Transparency</span>
                    </span>
                    <span className="tabular-nums text-[#0B0B0B]">
                      {ARTEFACT_FORENSICS[activeArtefact.model3DType].confidencePercent}% Verified
                    </span>
                  </div>
                  <p className="text-[#222222] leading-relaxed">
                    <strong className="text-[#000000] font-journal-sans text-[10px] uppercase tracking-[0.08em] mr-1.5">
                      Original:
                    </strong>
                    {ARTEFACT_FORENSICS[activeArtefact.model3DType].originalSummary}
                  </p>
                  <p className="text-[#222222] leading-relaxed">
                    <strong className="text-[#3D6EF2] font-journal-sans text-[10px] uppercase tracking-[0.08em] mr-1.5">
                      Restored:
                    </strong>
                    {ARTEFACT_FORENSICS[activeArtefact.model3DType].restoredSummary}
                  </p>
                  <p className="text-[#222222] leading-relaxed">
                    <strong className="text-[#555555] font-journal-sans text-[10px] uppercase tracking-[0.08em] mr-1.5">
                      Unknown / CGI:
                    </strong>
                    {ARTEFACT_FORENSICS[activeArtefact.model3DType].unknownCgiSummary}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-1.5">
                    {(['all', 'original', 'restored', 'cgi'] as const).map((tier: ForensicLayerFilter) => (
                      <button
                        key={tier}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          setEvidenceLayerMode(tier);
                          setSpatialViewMode('chamber');
                        }}
                        className={`px-2.5 py-1 rounded-none font-journal-sans text-[10px] uppercase tracking-[0.1em] border cursor-pointer transition-colors ${
                          evidenceLayerMode === tier
                            ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] font-semibold'
                            : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2]'
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <blockquote className="py-4 border-y border-[#0B0B0B] space-y-1.5">
                <span className="block font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                  Historical Significance
                </span>
                <p className="font-archival-serif italic text-[17.5px] text-[#0B0B0B] leading-[1.58]">
                  {activeArtefact.significance}
                </p>
              </blockquote>

              <PrimarySourceArtifactDeck
                bundle={getArtefactPrimarySources(activeArtefact)}
                mode="compact"
                theme="light"
                heading="Verified Primary Sources"
                isSpeaking={isSpeaking}
                onSpeak={speakNarration}
                onStop={stopNarration}
              />

              <dl className="grid grid-cols-1 gap-3.5 pt-4 border-t border-[#0B0B0B]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <dt className="font-journal-sans uppercase tracking-[0.14em] text-[10px] text-[#3D6EF2] font-medium">
                      Date
                    </dt>
                    <dd className="mt-1 font-journal-sans text-[13px] text-[#000000] tabular-nums font-medium">
                      {activeArtefact.yearLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-journal-sans uppercase tracking-[0.14em] text-[10px] text-[#3D6EF2] font-medium">
                      Origin
                    </dt>
                    <dd className="mt-1 font-journal-sans text-[13px] text-[#000000] leading-snug">
                      {activeArtefact.origin}
                    </dd>
                  </div>
                </div>
                <div className="pt-2.5 border-t border-[#D4D4D4]">
                  <dt className="font-journal-sans uppercase tracking-[0.14em] text-[10px] text-[#3D6EF2] font-medium">
                    Materials &amp; Construction
                  </dt>
                  <dd className="mt-1 font-journal-sans text-[13px] text-[#111111] leading-relaxed">
                    {activeArtefact.materials}
                  </dd>
                </div>
                <div className="pt-2.5 border-t border-[#D4D4D4]">
                  <dt className="font-journal-sans uppercase tracking-[0.14em] text-[10px] text-[#3D6EF2] font-medium">
                    Dimensions
                  </dt>
                  <dd className="mt-1 font-journal-sans text-[12.5px] text-[#111111] tabular-nums">
                    {activeArtefact.dimensions}
                  </dd>
                </div>
                <div className="pt-2.5 border-t border-[#D4D4D4]">
                  <dt className="font-journal-sans uppercase tracking-[0.14em] text-[10px] text-[#3D6EF2] font-medium">
                    Provenance
                  </dt>
                  <dd className="mt-1 font-journal-sans text-[12.5px] text-[#4A4A4A] leading-relaxed">
                    {activeArtefact.provenance}
                  </dd>
                </div>
              </dl>

              {activeArtefact.relatedBattleIds.length > 0 && (
                <div className="space-y-1.5 pt-4 border-t border-[#0B0B0B]">
                  <p className="font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    Linked Campaigns
                  </p>
                  {activeArtefact.relatedBattleIds.map((bid) => {
                    const b = BATTLE_MAP[bid];
                    if (!b) return null;
                    return (
                      <button
                        key={bid}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/battles/${bid}`)}
                        className="w-full text-left flex items-center justify-between py-2.5 text-[15px] font-archival-serif text-[#0B0B0B] hover:text-[#3D6EF2] border-b border-[#D4D4D4] cursor-pointer transition-colors"
                      >
                        <span>{b.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Connected Historical World Portals */}
              <div className="pt-2 space-y-2.5">
                <p className="font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  {translate(language, 'connectedWorld')}
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11.5px] font-journal-sans">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate('/timeline')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Timeline</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate('/atlas')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Atlas</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate('/people')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                  >
                    <Users className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Witnesses</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate('/documents')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>Primary Records</span>
                  </button>
                </div>
              </div>
              </div>
            </aside>
          )}
        </section>
      ) : null}

      {/* BELOW-THE-FOLD EDITORIAL ARCHIVAL DOSSIER IN 360° CONSERVATION CHAMBER */}
      {isChamberScrollView && activeArtefact && (
        <ArtefactChamberStory
          artefact={activeArtefact}
          allArtefacts={ARTEFACTS}
          onSelectArtefact={(art) => {
            setSelectedArtefactId(art.id);
            setSelectedGalleryId(art.galleryId);
            markGalleryVisited(art.galleryId);
            if (art.model3DType === 'none') {
              setDossierDrawerOpen(true);
            }
          }}
          onReturnToGallery={() => handleChangeSpatialViewMode('amphitheatre')}
          onOpenBattle={(bid) => navigate(`/battles/${bid}`)}
        />
      )}

      {/* FALLBACK 2D CATALOGUE, GALLERIES BAR, TRENCH & BROADCASTS (Only when 3D WebGL is unavailable) */}
      {!spatialLocked && (
        <>
          <section className="bg-[#EFEAE0] border-b border-[#D4CCC0]">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#8B6B38] font-medium">
                Gallery {activeGallery.number} · {activeGallery.periodLabel} · {activeGallery.architecturalMood}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1B1D21] mt-2">
                {activeGallery.title}
              </h2>
              <p className="text-sm sm:text-base text-[#4A4945] mt-2.5 max-w-3xl leading-relaxed">
                {activeGallery.curatorialStatement}
              </p>

              {/* Dual Mode Switch + Wing Shortcuts */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-[#FAF8F4] border border-[#D4CCC0]">
                  <button
                    type="button"
                    disabled={webglUnavailable}
                    onClick={() => {
                      setNavMode('3d');
                      setEnteredMuseum(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2 font-mono text-xs transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                      navMode === '3d' && !webglUnavailable
                        ? 'bg-[#1B1D21] text-[#FAF8F4] font-semibold'
                        : 'text-[#4A4945] hover:text-[#1B1D21]'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>3D Rotunda</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNavMode('2d')}
                    className={`inline-flex items-center gap-2 px-4 py-2 font-mono text-xs transition-colors whitespace-nowrap cursor-pointer ${
                      navMode === '2d' || webglUnavailable
                        ? 'bg-[#1B1D21] text-[#FAF8F4] font-semibold'
                        : 'text-[#4A4945] hover:text-[#1B1D21]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>2D Gallery Mode</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFloorplanOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FAF8F4] text-[#1B1D21] border border-[#D4CCC0] hover:border-[#8B6B38] font-mono text-xs uppercase tracking-wider cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5 text-[#8B6B38]" aria-hidden="true" />
                  <span>2D / 3D Floorplan</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!webglUnavailable) {
                      setEnteredMuseum(true);
                      setNavMode('3d');
                      handleChangeSpatialViewMode('wing_atlas');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else {
                      setActiveWingDrawer('atlas');
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B1D21] text-[#FAF8F4] border border-[#1B1D21] hover:bg-[#2A2D33] font-mono text-xs uppercase tracking-wider cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-[#C9A769]" aria-hidden="true" />
                  <span>{translate(language, 'openAtlasWing')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExhibitionModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FAF8F4] text-[#1B1D21] border border-[#D4CCC0] hover:border-[#8B6B38] font-mono text-xs uppercase tracking-wider cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#8B6B38]" aria-hidden="true" />
                  <span>{translate(language, 'openExhibition')}</span>
                </button>
                {!webglUnavailable && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectGallery('gal-12', 'vestibule_ww1');
                        setNavMode('3d');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#E5DFD2] text-[#1B1D21] border border-[#C9C0B2] hover:border-[#8B6B38] font-mono text-xs uppercase tracking-wider font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>WWI Vestibule</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8B6B38]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectGallery('gal-13', 'vestibule_ww2');
                        setNavMode('3d');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#E5DFD2] text-[#1B1D21] border border-[#C9C0B2] hover:border-[#8B6B38] font-mono text-xs uppercase tracking-wider font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>WWII Vestibule</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8B6B38]" aria-hidden="true" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('trench-cutaway')
                      ?.scrollIntoView({ behavior: 'auto', block: 'start' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#FAF8F4] text-[#1B1D21] border border-[#D4CCC0] hover:border-[#8B6B38] font-mono text-xs uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-[#8B6B38]" aria-hidden="true" />
                  <span>3D Trench Cutaway</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('wartime-radio')
                      ?.scrollIntoView({ behavior: 'auto', block: 'start' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#FAF8F4] text-[#1B1D21] border border-[#D4CCC0] hover:border-[#8B6B38] font-mono text-xs uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 text-[#8B6B38]" aria-hidden="true" />
                  <span>Wartime Radio &amp; Oral History</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <AnimatedRelicPlate
                assetKey={getGalleryVisualKey(activeGallery.id)}
                title={activeGallery.title}
                archivalReference={`Gallery ${activeGallery.number} · ${activeGallery.periodLabel}`}
                aspectClass="aspect-[16/10]"
                onExpandStudy={() =>
                  setExpandedRelicArtefact(galleryArtefacts[0] ?? activeArtefact)
                }
              />
            </div>
          </div>

          {/* Flagship Exhibition Banner Card */}
          <article className="mt-8 bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] border-t-2 border-t-[#3D6EF2] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 font-journal-sans">
            <div className="space-y-2 max-w-3xl">
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                {COMPLETE_ANCHOR_EXHIBITION.eyebrow}
              </p>
              <h3 className="font-journal-display text-2xl sm:text-3xl text-[#000000] leading-tight">
                {COMPLETE_ANCHOR_EXHIBITION.title}
              </h3>
              <p className="font-archival-serif text-[15px] text-[#333333] leading-relaxed">
                {COMPLETE_ANCHOR_EXHIBITION.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setExhibitionModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-none bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10.5px] font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Full Exhibition</span>
              </button>
            </div>
          </article>

          {/* 15 Galleries Continuous Spiral Strip */}
          <div
            role="tablist"
            aria-label="Fifteen museum exhibition galleries"
            className="mt-8 flex items-center gap-2 overflow-x-auto pb-2"
          >
            {MUSEUM_GALLERIES.map((gal) => {
              const selected = gal.id === activeGallery.id;
              return (
                <button
                  key={gal.id}
                  role="tab"
                  type="button"
                  data-uiverse-raw="true"
                  aria-selected={selected}
                  onClick={() => handleSelectGallery(gal.id)}
                  className={`px-3.5 py-2 rounded-none text-left border transition-colors whitespace-nowrap shrink-0 cursor-pointer font-journal-sans ${
                    selected
                      ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border-[#0B0B0B]/25 text-[#0B0B0B] hover:border-[#0B0B0B]'
                  }`}
                >
                  <span
                    className={`text-[10px] mr-2 tabular-nums font-semibold ${
                      selected ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'
                    }`}
                  >
                    {gal.number}
                  </span>
                  <span className="text-xs font-medium">{gal.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive 3D Layered Trench Cross-Section Viewer */}
      {mountSecondaryScene && (
        <TrenchCrossSection3D
          onInspectArtefactIn3D={(artId) => {
            const found = ARTEFACTS.find((a) => a.id === artId);
            if (found) {
              setSelectedArtefactId(found.id);
              setSelectedGalleryId(found.galleryId);
            }
            setSpatialViewMode('chamber');
            setNavMode('3d');
            setEnteredMuseum(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* Immersive Oral History & Wartime Radio Broadcast Player */}
      <WartimeBroadcastPlayer />

      {/* Complete Artefact Holdings & Full Parchment Accession Record */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 py-12 space-y-12">
        {navMode === '3d' && !webglUnavailable ? (
          <div className="font-journal-sans">
            <h2 className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold mb-5">
              Exhibition Holdings — Select Any Artefact or Photoframe ({ARTEFACTS.length} Objects)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {ARTEFACTS.map((art) => {
                const selected = art.id === activeArtefact.id;
                return (
                  <article
                    key={art.id}
                    className={`p-3.5 rounded-none border transition-colors flex flex-col justify-between gap-3 ${
                      selected
                        ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#0B0B0B]/25 text-[#0B0B0B] hover:border-[#0B0B0B]'
                    }`}
                  >
                    <div>
                      <AnimatedRelicPlate
                        assetKey={art.imageKey ?? 'heroAtrium'}
                        title={art.name}
                        archivalReference={art.archivalReference}
                        aspectClass="aspect-[4/3]"
                        showMetadataScrim={false}
                        onExpandStudy={() => setExpandedRelicArtefact(art)}
                      />
                      <p
                        className={`text-[10px] uppercase tracking-[0.14em] tabular-nums mt-3 font-medium ${
                          selected ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'
                        }`}
                      >
                        {art.model3DType !== 'none' ? '3D Interactive' : 'Archival Photoframe'} · {art.yearLabel}
                      </p>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          setSelectedArtefactId(art.id);
                          setSelectedGalleryId(art.galleryId);
                          setEnteredMuseum(true);
                          if (art.model3DType !== 'none') {
                            setSpatialViewMode('chamber');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className={`text-left font-journal-display text-lg mt-1 leading-snug hover:underline underline-offset-4 cursor-pointer ${
                          selected ? 'text-[#FFFFFF]' : 'text-[#000000]'
                        }`}
                      >
                        {art.name}
                      </button>
                    </div>
                    <div className={`flex items-center justify-between gap-2 pt-2.5 border-t ${selected ? 'border-white/20' : 'border-[#0B0B0B]/15'}`}>
                      <span
                        className={`text-[10px] uppercase tracking-[0.12em] truncate ${
                          selected ? 'text-[#D4D4D4]' : 'text-[#666666]'
                        }`}
                      >
                        {art.category}
                      </span>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          setSelectedArtefactId(art.id);
                          setSelectedGalleryId(art.galleryId);
                          setEnteredMuseum(true);
                          if (art.model3DType !== 'none') {
                            setSpatialViewMode('chamber');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className={`text-[10px] uppercase tracking-[0.12em] font-semibold shrink-0 cursor-pointer hover:underline ${
                          selected ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'
                        }`}
                      >
                        {art.model3DType !== 'none' ? '360° Study →' : 'Read Dossier'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 font-journal-sans">
            {ARTEFACTS.map((art) => {
              const selected = art.id === activeArtefact.id;
              return (
                <article
                  key={art.id}
                  className={`rounded-none border p-6 flex flex-col justify-between transition-colors ${
                    selected
                      ? 'bg-[#F6F8FC] border-[#3D6EF2]'
                      : 'bg-[#FFFFFF] border-[#0B0B0B]'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium tabular-nums">
                      <span>{art.category}</span>
                      <span>{art.yearLabel}</span>
                    </div>
                    <h3 className="font-journal-display text-2xl text-[#000000] mt-2 leading-tight">{art.name}</h3>
                    <p className="text-[11px] text-[#555555] uppercase tracking-[0.1em] mt-1">{art.archivalReference}</p>
                    {art.imageKey && (
                      <div className="mt-4">
                        <AnimatedRelicPlate
                          assetKey={art.imageKey}
                          title={art.name}
                          archivalReference={art.archivalReference}
                          aspectClass="aspect-[4/3]"
                          showMetadataScrim={false}
                          onExpandStudy={() => setExpandedRelicArtefact(art)}
                        />
                      </div>
                    )}
                    <p className="font-archival-serif text-[14.5px] text-[#222222] leading-relaxed mt-4">
                      {art.significance}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#0B0B0B]/15 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setSelectedArtefactId(art.id)}
                      className="text-[10.5px] uppercase tracking-[0.12em] font-medium text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 cursor-pointer"
                    >
                      Inspect Full Accession Record
                    </button>
                    {art.model3DType !== 'none' && !webglUnavailable && (
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          setSelectedArtefactId(art.id);
                          setSelectedGalleryId(art.galleryId);
                          setSpatialViewMode('chamber');
                          setNavMode('3d');
                          setEnteredMuseum(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-[10.5px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold hover:text-[#0B0B0B] cursor-pointer"
                      >
                        Open in 3D →
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

      {/* Complete Museum Accession & Provenance Record (Vita Journal Dossier) */}
        <article className="bg-[#FFFFFF] text-[#0B0B0B] relative p-6 sm:p-10 border border-[#0B0B0B] font-journal-sans">
          <div className="mb-6 pb-4 border-b border-[#0B0B0B] flex items-center justify-between gap-4">
            <span className="font-journal-sans text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-medium">
              Curatorial Accession Dossier · {activeArtefact.archivalReference}
            </span>
            <DossierCompassSeal label="ACCESSION" size={46} className="hidden sm:block" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-medium">
                Specimen Record · {activeArtefact.yearLabel}
              </p>
              <h3 className="font-journal-display text-3xl sm:text-[2.25rem] text-[#000000] mt-2 leading-[1.08]">
                {activeArtefact.name}
              </h3>
              <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] mt-2.5 font-medium">
                {activeArtefact.reconstructionStatus}
              </p>
              {activeArtefact.imageKey && (
                <div className="mt-5 p-1 bg-[#FFFFFF] border border-[#0B0B0B]">
                  <AnimatedRelicPlate
                    assetKey={activeArtefact.imageKey}
                    title={activeArtefact.name}
                    archivalReference={activeArtefact.archivalReference}
                    aspectClass="aspect-[4/3]"
                    onExpandStudy={() => setExpandedRelicArtefact(activeArtefact)}
                  />
                </div>
              )}
              <p className="font-archival-serif text-[18px] text-[#111111] leading-[1.68] mt-5">
                {activeArtefact.description}
              </p>
              <p className="font-archival-serif italic text-[16.5px] text-[#222222] leading-[1.6] mt-4 pt-4 border-t border-[#D4D4D4]">
                <strong className="not-italic font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] mr-2">
                  Historical Significance
                </strong>
                {activeArtefact.significance}
              </p>
            </div>

            <div className="lg:col-span-7">
              <dl className="divide-y divide-[#D4D4D4] border-t border-b border-[#0B0B0B] text-sm font-journal-sans">
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">Historical Period</dt>
                  <dd className="sm:col-span-2 text-[#0B0B0B] tabular-nums">{activeArtefact.yearLabel}</dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">Country / Origin</dt>
                  <dd className="sm:col-span-2 text-[#0B0B0B]">{activeArtefact.origin}</dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">Associated Organisation</dt>
                  <dd className="sm:col-span-2 text-[#0B0B0B]">{activeArtefact.associatedEntity}</dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">Materials</dt>
                  <dd className="sm:col-span-2 text-[#0B0B0B]">{activeArtefact.materials}</dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">Dimensions</dt>
                  <dd className="sm:col-span-2 text-[#0B0B0B] tabular-nums">{activeArtefact.dimensions}</dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">Provenance</dt>
                  <dd className="sm:col-span-2 text-[#4A4A4A]">{activeArtefact.provenance}</dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">Source Citations</dt>
                  <dd className="sm:col-span-2 text-[12.5px] text-[#4A4A4A]">
                    {activeArtefact.sourceIds
                      .map((id) => SOURCE_MAP[id]?.institution)
                      .filter(Boolean)
                      .join(' · ')}
                  </dd>
                </div>
              </dl>

              {activeArtefact.relatedBattleIds.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="font-journal-sans text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">
                    Linked Campaigns:
                  </span>
                  {activeArtefact.relatedBattleIds.map((bid) => {
                    const b = BATTLE_MAP[bid];
                    if (!b) return null;
                    return (
                      <button
                        key={bid}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/battles/${bid}`)}
                        className="inline-flex items-center gap-1.5 font-journal-sans text-xs text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 cursor-pointer"
                      >
                        <span>{b.title}</span>
                        <ArrowRight className="w-3 h-3 text-[#3D6EF2]" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-[#D4D4D4] flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => {
                    if (
                      !savedArtefactIds.includes(activeArtefact.id) &&
                      !viewedDossierArtefactIds.includes(activeArtefact.id)
                    ) {
                      markArtefactDossierViewed(activeArtefact.id);
                      setDossierDrawerOpen(true);
                    } else {
                      toggleSaveArtefact(activeArtefact.id);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none font-journal-sans text-[11px] uppercase tracking-[0.12em] font-medium border cursor-pointer transition-colors ${
                    savedArtefactIds.includes(activeArtefact.id)
                      ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2] hover:bg-[#2A55CC]'
                      : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {savedArtefactIds.includes(activeArtefact.id)
                      ? translate(language, 'savedInCollection')
                      : viewedDossierArtefactIds.includes(activeArtefact.id)
                      ? 'Collect Relic'
                      : 'Read Dossier to Collect'}
                  </span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() =>
                    isSpeaking
                      ? stopNarration()
                      : speakNarration(`${activeArtefact.name}. ${activeArtefact.description}`)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[11px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                >
                  {isSpeaking ? (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {isSpeaking
                      ? translate(language, 'stopNarration')
                      : translate(language, 'audioNarration')}
                  </span>
                </button>
                {activeArtefact.model3DType !== 'none' && !webglUnavailable && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      setEvidenceLayerMode('cgi');
                      setSpatialViewMode('chamber');
                      setNavMode('3d');
                      setEnteredMuseum(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] font-journal-sans text-[11px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Inspect Forensic CGI Layer in 3D</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </article>
      </section>
        </>
      )}

      <MuseumDossiersModal
        activeTab={dossierHubTab}
        onChangeTab={(tab) => setDossierHubTab(tab)}
        onClose={() => setDossierHubTab(null)}
        activeGallery={activeGallery}
        activeArtefact={activeArtefact}
        language={language}
        savedArtefactIds={savedArtefactIds}
        isSpeaking={isSpeaking}
        webglUnavailable={webglUnavailable}
        onSelectGallery={(galId, mode) => handleSelectGallery(galId, mode)}
        onSelectArtefact={(art) => {
          setSelectedArtefactId(art.id);
          setSelectedGalleryId(art.galleryId);
        }}
        onInspectArtefactIn3D={(art, withCgiLayer) => {
          setDossierHubTab(null);
          setSelectedArtefactId(art.id);
          setSelectedGalleryId(art.galleryId);
          if (withCgiLayer) setEvidenceLayerMode('cgi');
          setSpatialViewMode('chamber');
          setNavMode('3d');
          setEnteredMuseum(true);
        }}
        onOpenFloorplan={() => setFloorplanOpen(true)}
        onOpenWing={(wing) => {
          if (!webglUnavailable) {
            const targetMode =
              wing === 'atlas'
                ? 'wing_atlas'
                : wing === 'films'
                ? 'wing_auditorium'
                : 'wing_remembrance';
            setDossierHubTab(null);
            setEnteredMuseum(true);
            setNavMode('3d');
            handleChangeSpatialViewMode(targetMode);
          } else {
            setActiveWingDrawer(wing);
          }
        }}
        onOpenExhibitionModal={() => {
          setDossierHubTab(null);
          setExhibitionModalOpen(true);
        }}
        onExpandRelic={(art) => setExpandedRelicArtefact(art)}
        onToggleSaveArtefact={(id) => toggleSaveArtefact(id)}
        onSpeakNarration={(text) => speakNarration(text)}
        onStopNarration={() => stopNarration()}
        onNavigate={(route) => navigate(route)}
      />

      <RotundaFloorplanModal
        isOpen={floorplanOpen}
        galleries={MUSEUM_GALLERIES}
        activeGalleryId={activeGallery.id}
        webglSupported={!webglUnavailable}
        onSelectGallery={(galId) => {
          handleSelectGallery(galId);
          setNavMode('3d');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onEnterSpatialWing={
          !webglUnavailable
            ? (wingMode) => {
                setEnteredMuseum(true);
                setNavMode('3d');
                setSpatialViewMode(wingMode);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            : undefined
        }
        onNavigateWing={(route) => navigate(route)}
        onClose={() => {
          setFloorplanOpen(false);
          if (params.get('floorplan') === '1') {
            const nextParams = new URLSearchParams(params);
            nextParams.delete('floorplan');
            const qs = nextParams.toString();
            navigate(qs ? `/museum?${qs}` : '/museum');
          }
        }}
      />

      <InMuseumWingDrawer
        activeWing={activeWingDrawer}
        onSelectWing={setActiveWingDrawer}
        onClose={() => setActiveWingDrawer(null)}
        onNavigate={navigate}
      />

      <AnchorExhibitionModal
        isOpen={exhibitionModalOpen}
        onClose={() => setExhibitionModalOpen(false)}
        onInspectArtefactIn3D={(artId, layer = 'all') => {
          const found = ARTEFACTS.find((a) => a.id === artId);
          if (found) {
            setSelectedArtefactId(found.id);
            setSelectedGalleryId(found.galleryId);
          }
          setEvidenceLayerMode(layer);
          setSpatialViewMode('chamber');
          setNavMode('3d');
          setEnteredMuseum(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onJumpToGallery={(galId) => {
          handleSelectGallery(galId);
          setNavMode('3d');
          setEnteredMuseum(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenDossierTab={(tab, artId) => {
          if (artId) {
            const found = ARTEFACTS.find((a) => a.id === artId);
            if (found) {
              setSelectedArtefactId(found.id);
              setSelectedGalleryId(found.galleryId);
            }
          }
          setDossierHubTab(tab);
        }}
        onOpenInspector={(artId, initialTab) => {
          const found = ARTEFACTS.find((a) => a.id === artId);
          if (found) {
            setSelectedArtefactId(found.id);
            setSelectedGalleryId(found.galleryId);
            markArtefactDossierViewed(found.id);
            setExhibitionInspector({ artefact: found, initialTab });
          }
        }}
        savedArtefactIds={savedArtefactIds}
        onToggleSaveArtefact={(artId) => toggleSaveArtefact(artId)}
        onNavigate={(route) => navigate(route)}
      />

      {exhibitionInspector && (
        <ArtifactInspectorModal
          artefact={exhibitionInspector.artefact}
          battle={
            exhibitionInspector.artefact.relatedBattleIds[0]
              ? BATTLE_MAP[exhibitionInspector.artefact.relatedBattleIds[0]]
              : undefined
          }
          initialTab={exhibitionInspector.initialTab}
          isSaved={savedArtefactIds.includes(exhibitionInspector.artefact.id)}
          isSpeaking={isSpeaking}
          onToggleSave={() => toggleSaveArtefact(exhibitionInspector.artefact.id)}
          onToggleSpeak={() =>
            isSpeaking
              ? stopNarration()
              : speakNarration(
                  `${exhibitionInspector.artefact.name}. ${exhibitionInspector.artefact.description}`
                )
          }
          onOpenBattle={(battleId) => {
            setExhibitionInspector(null);
            navigate(`/battles/${battleId}`);
          }}
          onClose={() => setExhibitionInspector(null)}
        />
      )}

      <PersonalCollectionDrawer
        onInspectArtefactIn3D={(artId) => {
          const found = ARTEFACTS.find((a) => a.id === artId);
          if (found) {
            setSelectedArtefactId(found.id);
            setSelectedGalleryId(found.galleryId);
          }
          setSpatialViewMode('chamber');
          setNavMode('3d');
          setEnteredMuseum(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {expandedRelicArtefact && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Animated relic study: ${expandedRelicArtefact.name}`}
          onClick={() => setExpandedRelicArtefact(null)}
          className="fixed inset-0 z-50 bg-[#0B0B0B]/65 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] rounded-none overflow-hidden grid grid-cols-1 md:grid-cols-12 font-journal-sans"
          >
            <div className="md:col-span-7 bg-[#111317] md:border-r md:border-[#0B0B0B]">
              <AnimatedRelicPlate
                assetKey={expandedRelicArtefact.imageKey ?? 'heroAtrium'}
                title={expandedRelicArtefact.name}
                archivalReference={expandedRelicArtefact.archivalReference}
                aspectClass="aspect-[4/3]"
              />
            </div>
            <div className="md:col-span-5 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                      2.5D Conservation Plate · {expandedRelicArtefact.yearLabel}
                    </p>
                    <h3 className="font-journal-display text-2xl text-[#000000] mt-1 leading-tight">
                      {expandedRelicArtefact.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setExpandedRelicArtefact(null)}
                    aria-label="Close animated relic spotlight"
                    className="w-8 h-8 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="font-archival-serif text-[14.5px] text-[#222222] leading-relaxed">
                  {expandedRelicArtefact.description}
                </p>

                <p className="font-archival-serif italic text-[13px] text-[#555555] leading-relaxed pt-3 border-t border-[#0B0B0B]/15">
                  {expandedRelicArtefact.imageKey && CURATORIAL_MEDIA[expandedRelicArtefact.imageKey]
                    ? CURATORIAL_MEDIA[expandedRelicArtefact.imageKey].caption
                    : expandedRelicArtefact.provenance}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#0B0B0B]">
                {expandedRelicArtefact.model3DType !== 'none' && !webglUnavailable && (
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      const target = expandedRelicArtefact;
                      setExpandedRelicArtefact(null);
                      setSelectedArtefactId(target.id);
                      setSelectedGalleryId(target.galleryId);
                      setSpatialViewMode('chamber');
                      setNavMode('3d');
                      setEnteredMuseum(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-none bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[10.5px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer"
                  >
                    <Box className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Inspect in 3D Stage</span>
                  </button>
                )}
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setExpandedRelicArtefact(null)}
                  className="px-4 py-2 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC] text-[10.5px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                >
                  Close Study
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
