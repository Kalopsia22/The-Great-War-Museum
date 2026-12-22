import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Moon,
  Mouse,
  Palette,
  Sparkles,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AMPHITHEATRE_SANCTUARY_STOPS,
  ENTRANCE_PORTAL_IMAGE,
  computeEntranceParallaxState,
  type SpatialViewMode,
} from '../../utils/museumNavigation';
import {
  ATMOSPHERE_PRESETS,
  computeAtmosphereLighting,
  getAtmosphereDefaults,
  resolveAtmosphereFromClock,
  type AtmosphereClockSnapshot,
  type AtmospherePresetId,
  type MuseumAtmosphereState,
} from '../../utils/museumAtmosphere';
import { museumAudio } from '../../utils/museumAudio';
import type { SoundscapeSnapshot } from '../../utils/museumSoundscapeConfig';
import { AudioControlPanel } from './AudioControlPanel';
import { useArchiveRouter } from '../../context/RouterContext';
import { useMuseumExperience } from '../../context/MuseumExperienceContext';
import { translate } from '../../utils/i18n';
import { detectSoftwareWebGL } from './R3FRotundaScene';

interface MuseumEntrancePortalProps {
  exteriorStopIndex: number;
  onStepExteriorStop: (delta: number) => void;
  onDiscoverExteriorStop: (mode: SpatialViewMode) => void;
  atmosphereState: MuseumAtmosphereState;
  onChangeAtmosphere: (next: MuseumAtmosphereState) => void;
  liveClockSync?: boolean;
  clockSnapshot?: AtmosphereClockSnapshot;
  onToggleLiveClockSync?: () => void;
  onToggleGuidedTour: () => void;
  onOpenFloorplan: () => void;
  onSwitchTo2D: () => void;
  pauseMotion?: boolean;
}

const PRESET_ICON: Record<AtmospherePresetId, typeof Sun> = {
  dawn: Sunrise,
  daylight: Sun,
  twilight: Moon,
  spotlight: Sparkles,
};

interface LightMote {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
}

export function MuseumEntrancePortal({
  exteriorStopIndex,
  onStepExteriorStop,
  onDiscoverExteriorStop,
  atmosphereState,
  onChangeAtmosphere,
  liveClockSync = true,
  clockSnapshot: providedClockSnapshot,
  onToggleLiveClockSync,
  onToggleGuidedTour,
  onOpenFloorplan,
  onSwitchTo2D,
  pauseMotion = false,
}: MuseumEntrancePortalProps) {
  const clockSnapshot = useMemo(
    () => providedClockSnapshot ?? resolveAtmosphereFromClock(new Date()),
    [providedClockSnapshot]
  );
  const { reducedMotion } = useArchiveRouter();
  const { language, setExhibitionModalOpen } = useMuseumExperience();

  const [isEntering, setIsEntering] = useState(false);
  const [portalHovered, setPortalHovered] = useState(false);
  const [atmospherePanelOpen, setAtmospherePanelOpen] = useState(false);
  const [audioPanelOpen, setAudioPanelOpen] = useState(false);
  const [soundscape, setSoundscape] = useState<SoundscapeSnapshot>(() => museumAudio.getSnapshot());
  const isSoftwareRenderer = useMemo(() => detectSoftwareWebGL(), []);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const portalGlowRef = useRef<HTMLDivElement | null>(null);
  const motesCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const enterTimerRef = useRef<number | null>(null);

  const computedAtmosphere = useMemo(
    () => computeAtmosphereLighting(atmosphereState),
    [atmosphereState]
  );

  const totalStops = AMPHITHEATRE_SANCTUARY_STOPS.length;
  const normalizedStopIdx = ((exteriorStopIndex % totalStops) + totalStops) % totalStops;
  const currentStop = AMPHITHEATRE_SANCTUARY_STOPS[normalizedStopIdx];
  const prevStop = AMPHITHEATRE_SANCTUARY_STOPS[(normalizedStopIdx - 1 + totalStops) % totalStops];
  const nextStop = AMPHITHEATRE_SANCTUARY_STOPS[(normalizedStopIdx + 1) % totalStops];

  const activeMotion = !reducedMotion && !pauseMotion;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        museumAudio.playStepChime();
        onStepExteriorStop(-1);
      } else if (e.key === 'ArrowRight') {
        museumAudio.playStepChime();
        onStepExteriorStop(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStepExteriorStop]);

  useEffect(() => {
    museumAudio.syncSceneContext('exterior');
    return museumAudio.subscribe(setSoundscape);
  }, []);

  useEffect(() => {
    return () => {
      if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current);
    };
  }, []);

  // 60fps GPU-composited breathing camera dolly + pointer parallax + ambient golden mote particles
  useEffect(() => {
    const canvas = motesCanvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;

    const motes: LightMote[] = [];
    let seed = 1918;
    for (let i = 0; i < 58; i++) {
      seed = (seed * 48271) % 2147483647;
      const rx = (seed % 1000) / 1000;
      seed = (seed * 48271) % 2147483647;
      const ry = (seed % 1000) / 1000;
      seed = (seed * 48271) % 2147483647;
      const rr = 1.2 + ((seed % 1000) / 1000) * 3.1;
      seed = (seed * 48271) % 2147483647;
      const spd = 0.012 + ((seed % 1000) / 1000) * 0.024;
      motes.push({
        x: rx,
        y: ry,
        r: rr,
        vy: -spd,
        vx: (rx - 0.5) * 0.006,
        alpha: 0.35 + (i % 5) * 0.12,
        phase: (i * 0.73) % (Math.PI * 2),
      });
    }

    const syncCanvasSize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize);

    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 48;
    spriteCanvas.height = 48;
    const sctx = spriteCanvas.getContext('2d');
    if (sctx) {
      const sgrad = sctx.createRadialGradient(24, 24, 0, 24, 24, 24);
      sgrad.addColorStop(0, 'rgba(255, 250, 224, 1)');
      sgrad.addColorStop(0.35, 'rgba(249, 219, 158, 0.55)');
      sgrad.addColorStop(1, 'rgba(247, 212, 148, 0)');
      sctx.fillStyle = sgrad;
      sctx.fillRect(0, 0, 48, 48);
    }

    const drawMotes = (elapsed: number, dt: number) => {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (activeMotion) {
          m.y += m.vy * dt;
          m.x += Math.sin(elapsed * 0.65 + m.phase) * 0.008 * dt + m.vx * dt;
          if (m.y < -0.04) {
            m.y = 1.04;
            m.x = ((i * 0.137 + elapsed * 0.03) % 1 + 1) % 1;
          }
          if (m.x < -0.04) m.x = 1.04;
          if (m.x > 1.04) m.x = -0.04;
        }

        const px = m.x * w;
        const py = m.y * h;
        const twinkle = activeMotion ? 0.55 + 0.45 * Math.sin(elapsed * 1.6 + m.phase) : 0.72;
        const radius = m.r * (w / 1440 + 0.75) * 2.4;

        ctx.globalAlpha = m.alpha * twinkle;
        ctx.drawImage(spriteCanvas, px - radius, py - radius, radius * 2, radius * 2);
      }
      ctx.restore();
    };

    if (!activeMotion) {
      const staticState = computeEntranceParallaxState(0, 0, 0, true);
      if (stageRef.current) {
        stageRef.current.style.transform = `scale(${staticState.scale}) translate3d(0px, 0px, 0)`;
      }
      drawMotes(0, 0);
      return () => window.removeEventListener('resize', syncCanvasSize);
    }

    let rafId = 0;
    let timerId = 0;
    let cancelled = false;
    let lastTime = performance.now();
    const startTime = lastTime;

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      // Smoothly damp pointer parallax
      pointerSmoothRef.current.x +=
        (pointerTargetRef.current.x - pointerSmoothRef.current.x) * Math.min(1, dt * 6);
      pointerSmoothRef.current.y +=
        (pointerTargetRef.current.y - pointerSmoothRef.current.y) * Math.min(1, dt * 6);

      const motion = computeEntranceParallaxState(
        pointerSmoothRef.current.x,
        pointerSmoothRef.current.y,
        elapsed,
        false
      );

      if (stageRef.current && !isEntering) {
        stageRef.current.style.transform = `perspective(1200px) rotateX(${motion.rotateX}deg) rotateY(${motion.rotateY}deg) scale(${motion.scale}) translate3d(${motion.panX}px, ${motion.panY}px, 0)`;
      }
      if (portalGlowRef.current) {
        portalGlowRef.current.style.opacity = String(portalHovered ? 1 : motion.portalGlow);
      }

      drawMotes(elapsed, dt);

      if (isSoftwareRenderer) {
        timerId = window.setTimeout(() => {
          if (!cancelled) rafId = window.requestAnimationFrame(tick);
        }, 90);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', syncCanvasSize);
    };
  }, [activeMotion, isEntering, portalHovered, isSoftwareRenderer]);

  const handleEnterMuseum = (targetMode: SpatialViewMode) => {
    if (isEntering) return;
    museumAudio.playStepChime();
    if (reducedMotion) {
      onDiscoverExteriorStop(targetMode);
      return;
    }
    setIsEntering(true);
    enterTimerRef.current = window.setTimeout(() => {
      onDiscoverExteriorStop(targetMode);
    }, 520);
  };

  const handleToggleAudioPanel = () => {
    setAudioPanelOpen((o) => !o);
    setAtmospherePanelOpen(false);
  };

  const atmosphereFilter =
    atmosphereState.preset === 'twilight'
      ? 'brightness(0.76) saturate(0.92) contrast(1.06)'
      : atmosphereState.preset === 'dawn'
      ? 'brightness(0.95) saturate(1.12) sepia(0.08)'
      : atmosphereState.preset === 'spotlight'
      ? 'brightness(0.72) contrast(1.15) saturate(0.88)'
      : 'brightness(1.0) saturate(1.02)';

  const atmosphereWash =
    atmosphereState.preset === 'twilight'
      ? 'rgba(28, 36, 56, 0.32)'
      : atmosphereState.preset === 'dawn'
      ? 'rgba(218, 138, 92, 0.14)'
      : atmosphereState.preset === 'spotlight'
      ? 'rgba(18, 14, 11, 0.42)'
      : 'rgba(255, 240, 212, 0.04)';

  return (
    <section
      aria-label="Sanctuary Entrance Threshold"
      data-testid="museum-entrance-portal"
      data-atmosphere={atmosphereState.preset}
      data-atmosphere-live-clock={liveClockSync ? 'true' : 'false'}
      data-atmosphere-phase={
        liveClockSync ? clockSnapshot.phaseId : `manual_${atmosphereState.preset}`
      }
      data-entering={isEntering ? 'true' : 'false'}
      data-soundscape-enabled={soundscape.enabled ? 'true' : 'false'}
      data-soundscape-zone={soundscape.activeZone}
      data-soundscape-preset={soundscape.preset}
      data-soundscape-autosync={soundscape.autoMatchScene ? 'true' : 'false'}
      onMouseMove={(e) => {
        if (!activeMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerTargetRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerTargetRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      }}
      onMouseLeave={() => {
        pointerTargetRef.current.x = 0;
        pointerTargetRef.current.y = 0;
      }}
      className="relative w-full h-screen min-h-[640px] overflow-hidden bg-[#1B1D21] border-b border-[#D4CCC0] select-none"
    >
      {/* LAYER 1: Parallaxed & Breathing Architectural Sanctuary Entrance Plate */}
      <div
        ref={stageRef}
        className={`absolute -inset-4 ${
          isEntering ? 'transition-[transform,opacity] duration-500 ease-in' : ''
        }`}
        style={{
          transformOrigin: '56% 42%',
          transform: isEntering ? 'scale(1.62) translate3d(-4%, 4%, 0)' : undefined,
          filter: atmosphereFilter,
          opacity: isEntering ? 0.18 : 1,
          willChange: 'transform, opacity',
        }}
      >
        <img
          src={ENTRANCE_PORTAL_IMAGE}
          alt="Curved stepped travertine amphitheatre entrance rising toward a radiant vaulted sanctuary portal beneath cantilevered terracotta sandstone slabs"
          className="w-full h-full object-cover object-[56%_40%] md:object-center"
        />

        {/* Atmospheric Color Grade Wash synced to Lighting Controls */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-colors duration-500"
          style={{ backgroundColor: atmosphereWash }}
        />

        {/* Animated Radiant Portal Aureole & Diagonal Sunbeams Locked Inside UV Space */}
        <div
          ref={portalGlowRef}
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 md:left-[55.8%] top-[41.5%] w-[34%] md:w-[30%] max-w-[380px] aspect-square rounded-full -translate-x-1/2 -translate-y-1/2 ${
            activeMotion ? 'animate-portal-glow' : ''
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(255,253,242,0.72) 0%, rgba(255,232,186,0.34) 38%, rgba(255,220,165,0) 72%)',
            transform: portalHovered ? 'translate(-50%, -50%) scale(1.18)' : undefined,
          }}
        />

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-[35%] md:left-[44%] top-[6%] w-[34%] md:w-[30%] h-[68%] ${
            activeMotion ? 'animate-entrance-beam' : ''
          }`}
          style={{
            background:
              'radial-gradient(ellipse at 50% 45%, rgba(255,244,218,0.22) 0%, rgba(255,240,206,0.12) 45%, rgba(255,232,188,0) 75%)',
          }}
        />

        {/* Seamless Sky Header Blending Mask + Targeted Sky Patches (preserves upper-left terracotta slab) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[10%]"
          style={{
            background:
              'linear-gradient(to bottom, rgba(220,208,191,0.92) 0%, rgba(224,213,196,0.45) 55%, rgba(224,213,196,0) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[82%] sm:w-[46%] md:w-[34%] min-w-[240px] max-w-[460px] h-[11.5%]"
          style={{
            background:
              'linear-gradient(to bottom, #DDD1C1 0%, #DFD3C3 76%, rgba(223,211,195,0.5) 89%, rgba(223,211,195,0) 100%)',
            maskImage: 'linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-[18%] sm:w-[14%] min-w-[96px] h-[11%]"
          style={{
            background:
              'linear-gradient(to bottom, #E8DFD2 0%, #E7DDD0 70%, rgba(231,221,208,0) 100%)',
            maskImage: 'linear-gradient(to left, black 55%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to left, black 55%, transparent 100%)',
          }}
        />

        {/* Seamless Courtyard Mist & Shadow Grounding Veil Across Lower Third (opaque over baked plate text) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[49%]"
          style={{
            background:
              'linear-gradient(to top, rgba(26,19,15,1) 0%, rgba(26,19,15,1) 66%, rgba(29,22,17,0.9) 78%, rgba(38,28,22,0.42) 90%, rgba(44,33,25,0) 100%)',
          }}
        />

        {/* Direct Interactive Portal Hotspot Positioned Right Over the Glowing Vaulted Archway */}
        <button
          type="button"
          onClick={() => handleEnterMuseum(currentStop.actionMode)}
          onMouseEnter={() => setPortalHovered(true)}
          onMouseLeave={() => setPortalHovered(false)}
          onFocus={() => setPortalHovered(true)}
          onBlur={() => setPortalHovered(false)}
          aria-label={`Step through luminous sanctuary portal into ${currentStop.title}`}
          className="group absolute left-1/2 md:left-[55.8%] top-[41.5%] -translate-x-1/2 -translate-y-1/2 w-[26%] sm:w-[20%] md:w-[18%] min-w-[110px] max-w-[230px] h-[42%] rounded-t-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6F0]"
        >
          <span
            className={`pointer-events-none absolute inset-x-3 -bottom-8 flex justify-center transition-all duration-300 ${
              portalHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
            }`}
          >
            <span className="px-3 py-1 rounded-none bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans text-[10px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap border border-[#0B0B0B]">
              Enter Sanctuary →
            </span>
          </span>
        </button>
      </div>

      {/* LAYER 2: 60fps Drifting Golden Light Motes Canvas */}
      <canvas
        ref={motesCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      />

      {/* Sanctuary Transition Veil During Portal Entry */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-30 bg-[#FFFFFF] transition-opacity duration-500 ${
          isEntering ? 'opacity-90' : 'opacity-0'
        }`}
      />

      {/* LAYER 3: Unified White & Cobalt Sanctuary Arrival HUD */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 pt-24 pb-6 sm:pb-8 px-4 sm:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-4">
          {/* Centered Monumental Title + Discover Action */}
          <div
            className={`text-center max-w-2xl mx-auto space-y-2.5 transition-opacity duration-150 ${
              audioPanelOpen || atmospherePanelOpen
                ? 'opacity-0 pointer-events-none'
                : 'pointer-events-auto opacity-100'
            }`}
          >
            <p className="font-journal-sans text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#8CB0FF] drop-shadow-[0_1px_6px_rgba(11,11,11,0.85)]">
              Virtual Museum Entrance · 1914–1945
            </p>
            <h1 className="font-journal-display text-4xl sm:text-[52px] font-normal text-[#FFFFFF] tracking-tight leading-[1.04] drop-shadow-[0_2px_12px_rgba(11,11,11,0.72)]">
              {currentStop.title}
            </h1>
            <p className="font-archival-serif text-sm sm:text-[17px] text-[#FFFFFF]/92 max-w-lg mx-auto leading-relaxed drop-shadow-[0_1px_8px_rgba(11,11,11,0.8)]">
              {currentStop.subtitle}
            </p>

            <div className="pt-2 flex flex-col items-center gap-2">
              <div className="relative inline-flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="discover-light-halo pointer-events-none absolute -inset-x-6 -inset-y-3 blur-md"
                />
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => handleEnterMuseum(currentStop.actionMode)}
                  className="discover-light-btn group inline-flex items-center gap-4 pl-6 pr-2 py-2 rounded-none bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:text-[#FFFFFF] border border-[#0B0B0B] hover:border-[#3D6EF2] font-journal-sans text-xs uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="discover-light-sweep pointer-events-none absolute inset-y-0 left-0 w-16"
                  />
                  <span className="relative z-10">{currentStop.ctaLabel}</span>
                  <span className="relative z-10 w-7 h-7 rounded-none bg-[#3D6EF2] group-hover:bg-[#FFFFFF] text-[#FFFFFF] group-hover:text-[#0B0B0B] flex items-center justify-center transition-colors">
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </button>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#FFFFFF]/78 mt-0.5">
                <Mouse className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Click glowing portal or Discover to enter the museum</span>
              </span>
            </div>
          </div>

          {/* Bottom Row: Prev Stop | Curatorial Wing Links | Next Stop + Lighting & Audio */}
          <div className="pointer-events-auto flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                museumAudio.playStepChime();
                onStepExteriorStop(-1);
              }}
              aria-label={`Previous sanctuary wing: ${prevStop.title}`}
              className="inline-flex items-center gap-2.5 text-left text-[#FFFFFF]/90 hover:text-[#FFFFFF] transition-colors cursor-pointer group"
            >
              <span className="w-9 h-9 rounded-none border border-[#FFFFFF]/45 bg-[#0B0B0B]/75 group-hover:bg-[#3D6EF2] group-hover:border-[#3D6EF2] text-[#FFFFFF] flex items-center justify-center shrink-0 transition-colors">
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="hidden sm:inline text-xs font-medium max-w-[170px] leading-tight">
                {prevStop.title}
              </span>
            </button>

            <div className="hidden md:flex items-center gap-4 text-[11px] uppercase tracking-[0.12em] text-[#FFFFFF]/88">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  onToggleGuidedTour();
                }}
                className="hover:text-[#8CB0FF] underline-offset-4 hover:underline cursor-pointer transition-colors"
              >
                {translate(language, 'startTour')}
              </button>
              <span className="opacity-35" aria-hidden="true">·</span>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setExhibitionModalOpen(true)}
                className="hover:text-[#8CB0FF] underline-offset-4 hover:underline cursor-pointer transition-colors"
              >
                {translate(language, 'openExhibition')}
              </button>
              <span className="opacity-35" aria-hidden="true">·</span>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={onOpenFloorplan}
                className="hover:text-[#8CB0FF] underline-offset-4 hover:underline cursor-pointer transition-colors"
              >
                2D / 3D Floorplan
              </button>
              <span className="opacity-35" aria-hidden="true">·</span>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={onSwitchTo2D}
                className="hover:text-[#8CB0FF] underline-offset-4 hover:underline cursor-pointer transition-colors"
              >
                2D Archive
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  museumAudio.playStepChime();
                  onStepExteriorStop(1);
                }}
                aria-label={`Next sanctuary wing: ${nextStop.title}`}
                className="inline-flex items-center gap-2.5 text-right text-[#FFFFFF]/90 hover:text-[#FFFFFF] transition-colors cursor-pointer group"
              >
                <span className="hidden sm:inline text-xs font-medium max-w-[170px] leading-tight">
                  {nextStop.title}
                </span>
                <span className="w-9 h-9 rounded-none border border-[#FFFFFF]/45 bg-[#0B0B0B]/75 group-hover:bg-[#3D6EF2] group-hover:border-[#3D6EF2] text-[#FFFFFF] flex items-center justify-center shrink-0 transition-colors">
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  setAtmospherePanelOpen((o) => !o);
                  setAudioPanelOpen(false);
                }}
                aria-label="Open atmospheric lighting modes"
                aria-expanded={atmospherePanelOpen}
                title="Lighting & Atmosphere"
                className={`w-9 h-9 rounded-none border flex items-center justify-center cursor-pointer transition-colors ${
                  atmospherePanelOpen
                    ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                    : 'border-[#FFFFFF]/45 bg-[#0B0B0B]/75 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0B0B0B]'
                }`}
              >
                <Palette className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="soundscape-panel-trigger"
                onClick={handleToggleAudioPanel}
                aria-label="Open historical ambient soundscapes panel"
                aria-expanded={audioPanelOpen}
                title="Ambient Soundscapes"
                className={`w-9 h-9 rounded-none border flex items-center justify-center cursor-pointer transition-colors ${
                  audioPanelOpen || soundscape.enabled
                    ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                    : 'border-[#FFFFFF]/45 bg-[#0B0B0B]/75 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0B0B0B]'
                }`}
              >
                {soundscape.enabled ? (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Historical Ambient Soundscapes Control Panel */}
      <AudioControlPanel
        open={audioPanelOpen}
        onClose={() => setAudioPanelOpen(false)}
        viewMode="exterior"
        bottomOffsetClass="bottom-28"
      />

      {/* Atmospheric Lighting Studio Popover on Entrance — Unified White & Cobalt */}
      {atmospherePanelOpen && (
        <section
          aria-label="Gallery lighting and atmospheric controls"
          className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30 w-[min(600px,94%)] rounded-none bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-5 space-y-4 font-journal-sans"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#0B0B0B] pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                  Sanctuary Atmosphere &amp; Daylight
                </p>
                <span className="text-[10.5px] px-2 py-0.5 border border-[#0B0B0B]/20 bg-[#F7F6F2] text-[#0B0B0B] tabular-nums">
                  {liveClockSync
                    ? `Live · ${clockSnapshot.localTimeLabel} (${clockSnapshot.phaseLabel})`
                    : `Manual · ${computedAtmosphere.label}`}
                </span>
              </div>
              <p className="font-archival-serif text-[14.5px] text-[#3F3F3F] mt-1">
                {computedAtmosphere.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onToggleLiveClockSync && (
                <button
                  type="button"
                  data-uiverse-raw="true"
                  data-testid="atmosphere-live-clock-toggle"
                  onClick={onToggleLiveClockSync}
                  aria-pressed={liveClockSync}
                  className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] px-2.5 py-1.5 rounded-none border cursor-pointer transition-colors ${
                    liveClockSync
                      ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2] font-semibold'
                      : 'border-[#0B0B0B]/35 bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2]'
                  }`}
                >
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>{liveClockSync ? 'Live Clock' : 'Sync Live Clock'}</span>
                </button>
              )}
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setAtmospherePanelOpen(false)}
                aria-label="Close lighting studio"
                className="p-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] rounded-none cursor-pointer transition-colors"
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
                  onClick={() => onChangeAtmosphere(getAtmosphereDefaults(preset.id))}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-none border text-left cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] font-semibold'
                      : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/25 hover:border-[#3D6EF2] hover:text-[#3D6EF2]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#8CB0FF]' : 'text-[#3D6EF2]'}`} aria-hidden="true" />
                  <span className="text-xs whitespace-nowrap">{preset.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </section>
  );
}
