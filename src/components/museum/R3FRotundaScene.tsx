import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  applyForensicEvidenceFilter,
  applyForensicExplodeSpread,
  buildCompositeArtefact,
  createArchitecturalBumpTexture,
  createBaobabBarkTexture,
  createDarkMarbleTexture,
  createStoneTexture,
  createTerracottaEarthTexture,
} from './artefactBuilders';
import {
  ArchitecturalBluestonePlanter,
  ArchitecturalCeramicMedallion,
  ArchitecturalUplightSpecimenTree,
  InteriorAmberMotes,
  InteriorDriftingLeaves,
  KineticExhibitHalo,
  MistFloorVeil,
  MuseumAmberSconce,
  MuseumDisplayVitrine,
  MuseumInteractiveDoorway,
  MuseumTeakBench,
  MuseumTrackSpotlight,
  VolumetricLightShaft,
  createAshlarLimestonePbrMaps,
  createBotanicalFoliageTextures,
  createCeramicTilePbrMaps,
  createCurtainWallInteriorBayMaps,
  createMarbleFloorPbrMaps,
  createPbrArchitecturalSurfaceMaps,
  createRotundaCeramicMosaicPbrMaps,
  createSoftMistTexture,
  createTeakWoodPbrMaps,
  useProceduralRoomEnvironment,
  type PbrMaterialMaps,
} from './museumMaterials';
import {
  CANYON_CANTILEVER_CONFIGS,
  computeCinemaForestLayout,
  computeMonumentColonnadeLayout,
  displaceStratifiedRockVertices,
  normalizeCylindricalArcGeometryUVs,
} from '../../utils/museumProceduralGeometry';
import { resolveChamberStudioTheme } from '../../utils/museumChamberStory';
import {
  isWalkVelocityActive,
  rotateOffsetYaw,
  stepWalkVelocity,
  type WalkVelocityState,
} from '../../utils/walkControls';
import type { ForensicLayerFilter } from '../../data/featuredExhibition';
import { CURATORIAL_MEDIA } from '../../data/media';
import { ARTEFACTS, MUSEUM_GALLERIES } from '../../data/museumAndArchive';
import {
  HELICAL_RAMP_BASE_Y,
  HELICAL_RAMP_CENTER_RADIUS,
  HELICAL_RAMP_RISE_Y,
  HELICAL_RAMP_START_ANGLE,
  HELICAL_RAMP_TOTAL_SWEEP,
  HELICAL_RAMP_WIDTH,
  ROTUNDA_START_GATEWAYS,
  AMPHITHEATRE_SANCTUARY_STOPS,
  AVIATION_HALL_STATIONS,
  WING_CHAMBER_CONFIG,
  computeCameraOnHelicalRamp,
  computeHelicalGalleryStations,
  computePortalGlideCameraPath,
  findNearbyWalkDoorway,
  getAmphitheatreStopFraming,
  getCameraFramingForMode,
  getGalleryVisualKey,
  getRotundaCourtyardStopFraming,
  isWalkableSpatialMode,
  resolveWalkBoundaryForMode,
  type HelicalGalleryStation,
  type RoomDoorwayDef,
  type SpatialViewMode,
} from '../../utils/museumNavigation';
import {
  computeAtmosphereLighting,
  getAtmosphereDefaults,
  type AtmospherePresetId,
  type ComputedAtmosphereLighting,
} from '../../utils/museumAtmosphere';
import {
  VALLEY_INNER_RADIUS,
  VALLEY_OUTER_RADIUS,
  computeExteriorBreathingOffset,
  computeValleyTerrainHeight,
} from '../../utils/museumScenePhysics';
import type { ArtefactRecord, BattleRecord, MuseumGallery } from '../../data/types';
import { BattleCampaignHallScene, BattleVestibuleScene } from './BattleVestibuleAndHall';
import { MuseumWingRooms3D } from './MuseumWingRooms3D';
import {
  BATTLE_VESTIBULE_CONFIG,
  computeBattleHallStations,
} from '../../utils/museumNavigation';
import { BATTLES } from '../../data/battles';

export type LightingPreset = AtmospherePresetId;
export type MuseumWingId = 'atlas' | 'timeline' | 'films';

const NORMAL_SCALE_SOFT = new THREE.Vector2(0.38, 0.38);
const NORMAL_SCALE_MED = new THREE.Vector2(0.55, 0.55);
const NORMAL_SCALE_WALL = new THREE.Vector2(0.7, 0.7);
const NORMAL_SCALE_ROCK = new THREE.Vector2(1.1, 1.1);

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class R3FErrorBoundary extends Component<
  { fallback: ReactNode; onError?: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * Software-WebGL-safe animation ticker (`addAfterEffect` + `fenceSync`):
 * waits for R3F to actually finish rendering a frame and for WebGL commands to signal
 * completion before resting briefly and requesting the next `invalidate()`, preventing
 * frame pileup on SwiftShader while keeping live museum motion smooth.
 */
let pendingTextureInvalidateTimer = 0;
function scheduleCoalescedInvalidate(invalidate: () => void) {
  if (pendingTextureInvalidateTimer) return;
  pendingTextureInvalidateTimer = window.setTimeout(() => {
    pendingTextureInvalidateTimer = 0;
    invalidate();
  }, 120);
}

function SoftwareSafeTicker({
  enabled,
  paused,
}: {
  enabled: boolean;
  paused: boolean;
}) {
  const { invalidate } = useThree();

  useEffect(() => {
    if (!enabled || paused) return;
    let cancelled = false;

    // Single coalesced settling tick for async PBR/curatorial textures without piling up software renders
    const t1 = window.setTimeout(() => {
      if (!cancelled && !document.hidden) invalidate();
    }, 600);

    const onVisibilityChange = () => {
      if (!document.hidden && !cancelled) {
        invalidate();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearTimeout(t1);
    };
  }, [enabled, paused, invalidate]);

  return null;
}

const CURATORIAL_TEXTURE_CACHE = new Map<string, THREE.Texture>();
const CURATORIAL_TEXTURE_PENDING = new Map<string, Promise<THREE.Texture | null>>();

function useCuratorialTexture(imageKey: string): THREE.Texture | null {
  const { gl, invalidate } = useThree();
  const src = CURATORIAL_MEDIA[imageKey]?.src;
  const [texture, setTexture] = useState<THREE.Texture | null>(() =>
    src ? CURATORIAL_TEXTURE_CACHE.get(src) ?? null : null
  );

  useEffect(() => {
    if (!src) {
      setTexture(null);
      return;
    }

    const cached = CURATORIAL_TEXTURE_CACHE.get(src);
    if (cached) {
      setTexture(cached);
      scheduleCoalescedInvalidate(invalidate);
      return;
    }

    let cancelled = false;
    let pending = CURATORIAL_TEXTURE_PENDING.get(src);
    if (!pending) {
      const loader = new THREE.TextureLoader();
      const maxAniso = gl.capabilities.getMaxAnisotropy();
      pending = new Promise<THREE.Texture | null>((resolve) => {
        loader.load(
          src,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = Math.min(4, maxAniso);
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.userData.sharedCachedTexture = true;
            tex.needsUpdate = true;
            CURATORIAL_TEXTURE_CACHE.set(src, tex);
            CURATORIAL_TEXTURE_PENDING.delete(src);
            resolve(tex);
          },
          undefined,
          () => {
            CURATORIAL_TEXTURE_PENDING.delete(src);
            resolve(null);
          }
        );
      });
      CURATORIAL_TEXTURE_PENDING.set(src, pending);
    }

    pending.then((tex) => {
      if (cancelled) return;
      setTexture(tex);
      if (tex) scheduleCoalescedInvalidate(invalidate);
    });

    return () => {
      cancelled = true;
    };
  }, [src, gl, invalidate]);

  return texture;
}

/**
 * 2.5D Relief-Parallax & Spotlight Shader Plate that transforms actual high-resolution
 * relic photographs into living illuminated conservation specimens inside WebGL galleries.
 */
function AnimatedRelicReliefPlate({
  texture,
  width,
  height,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  isActive = false,
  reducedMotion = false,
  paused = false,
  phaseOffset = 0,
  onClick,
  onPointerOver,
  onPointerOut,
}: {
  texture: THREE.Texture | null;
  width: number;
  height: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  isActive?: boolean;
  reducedMotion?: boolean;
  paused?: boolean;
  phaseOffset?: number;
  onClick?: (e: { stopPropagation: () => void }) => void;
  onPointerOver?: (e: { stopPropagation: () => void }) => void;
  onPointerOut?: () => void;
}) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const { invalidate } = useThree();

  const initialUniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uHasMap: { value: texture ? 1 : 0 },
      uTime: { value: phaseOffset },
      uReducedMotion: { value: reducedMotion ? 1 : 0 },
      uActive: { value: isActive ? 1 : 0 },
      uTexelStep: { value: new THREE.Vector2(1 / 512, 1 / 512) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;
    mat.uniforms.uMap.value = texture;
    mat.uniforms.uHasMap.value = texture ? 1 : 0;
    mat.uniformsNeedUpdate = true;
    if (texture) invalidate();
  }, [texture, invalidate]);

  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;
    mat.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
    mat.uniforms.uActive.value = isActive ? 1 : 0;
    invalidate();
  }, [reducedMotion, isActive, invalidate]);

  useFrame((_, delta) => {
    if (reducedMotion || paused || !matRef.current) return;
    matRef.current.uniforms.uTime.value += Math.min(0.08, delta);
  });

  return (
    <mesh
      position={position}
      rotation={rotation}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      <planeGeometry args={[width, height]} />
      <shaderMaterial
        ref={matRef}
        uniforms={initialUniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPosition.xyz;
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform sampler2D uMap;
          uniform float uHasMap;
          uniform float uTime;
          uniform float uReducedMotion;
          uniform float uActive;
          uniform vec2 uTexelStep;
          varying vec2 vUv;
          varying vec3 vViewPos;

          float relicLuma(vec3 c) {
            return dot(c, vec3(0.299, 0.587, 0.114));
          }

          void main() {
            if (uHasMap < 0.5) {
              gl_FragColor = vec4(0.88, 0.82, 0.74, 1.0);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
              return;
            }

            float motion = (1.0 - uReducedMotion);
            // Gentle archival dolly breathing & subtle camera-angle relief parallax
            float zoom = 1.0 + motion * (0.028 + 0.02 * sin(uTime * 0.55));
            vec2 pan = motion * vec2(sin(uTime * 0.36) * 0.012, cos(uTime * 0.29) * 0.008);
            vec2 baseUv = (vUv - 0.5) / zoom + 0.5 + pan;

            float baseLum = relicLuma(texture2D(uMap, clamp(baseUv, 0.01, 0.99)).rgb);
            vec3 viewNorm = normalize(vViewPos);
            vec2 parallaxOffset = viewNorm.xy * (baseLum - 0.45) * (0.014 + uActive * 0.008);
            vec2 sampleUv = clamp(baseUv - parallaxOffset, 0.006, 0.994);

            vec3 albedo = texture2D(uMap, sampleUv).rgb;

            // Subtle Sobel relief gradient for museum bronze/steel edge catchlight
            float lumL = relicLuma(texture2D(uMap, clamp(sampleUv - vec2(uTexelStep.x, 0.0), 0.0, 1.0)).rgb);
            float lumR = relicLuma(texture2D(uMap, clamp(sampleUv + vec2(uTexelStep.x, 0.0), 0.0, 1.0)).rgb);
            float lumD = relicLuma(texture2D(uMap, clamp(sampleUv - vec2(0.0, uTexelStep.y), 0.0, 1.0)).rgb);
            float lumU = relicLuma(texture2D(uMap, clamp(sampleUv + vec2(0.0, uTexelStep.y), 0.0, 1.0)).rgb);
            float edge = clamp(length(vec2(lumR - lumL, lumU - lumD)) * 2.2, 0.0, 1.0);

            // Sweeping golden museum spotlight sheen
            float sweepCenter = 0.5 + motion * 0.48 * sin(uTime * 0.78);
            float diagCoord = sampleUv.x * 0.78 + sampleUv.y * 0.34;
            float beam = exp(-pow((diagCoord - sweepCenter) * 4.4, 2.0));

            vec3 spotlightTint = vec3(1.0, 0.91, 0.72);
            vec3 rimHighlight = spotlightTint * edge * (0.14 + uActive * 0.14);
            vec3 sheenBoost = spotlightTint * beam * (0.11 + uActive * 0.08 + edge * 0.14);

            // Soft gallery vignette framing the artefact silhouette
            float edgeDist = length((vUv - 0.5) * vec2(1.08, 1.04));
            float vignette = smoothstep(0.84, 0.38, edgeDist);
            vec3 lit = (albedo * (0.9 + 0.12 * vignette)) + rimHighlight + sheenBoost;

            gl_FragColor = vec4(lit, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

function createRotundaFloorTexture(maxAniso: number, isSoftwareGl = false): THREE.CanvasTexture {
  const size = isSoftwareGl ? 256 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Cream white marble center disc transitioning into pale pinkish veined marble ring & warm rose-charcoal margin
  const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, size / 2);
  grad.addColorStop(0, '#FCF9F5');
  grad.addColorStop(0.32, '#F6ECE8');
  grad.addColorStop(0.68, '#EEDCD8');
  grad.addColorStop(0.75, '#E4CAC4');
  grad.addColorStop(0.765, '#3E2F2D');
  grad.addColorStop(0.92, '#352826');
  grad.addColorStop(1, '#54403D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural stone joint rings
  [128, 245, 384, 472].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 2 ? 'rgba(236, 210, 204, 0.45)' : 'rgba(155, 118, 112, 0.16)';
    ctx.lineWidth = idx === 2 ? 2.2 : 1.1;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(58, 42, 34, 0.34)');
  grad.addColorStop(0.55, 'rgba(58, 42, 34, 0.12)');
  grad.addColorStop(1, 'rgba(58, 42, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates contoured mountain ridge valley geometry using the shared heightfield
 * so instanced trees and sandstone boulders always rest flush on the slope.
 */
function buildHillsideTerrainGeometry(isSoftwareGl: boolean): THREE.BufferGeometry {
  const radialSegs = isSoftwareGl ? 16 : 36;
  const angularSegs = isSoftwareGl ? 36 : 84;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const cLow = new THREE.Color('#6F7E54');
  const cMid = new THREE.Color('#958272');
  const cHigh = new THREE.Color('#C7AFA4');
  const cMix = new THREE.Color();

  for (let i = 0; i <= radialSegs; i++) {
    const rt = i / radialSegs;
    const r = VALLEY_INNER_RADIUS + rt * (VALLEY_OUTER_RADIUS - VALLEY_INNER_RADIUS);
    for (let j = 0; j <= angularSegs; j++) {
      const at = j / angularSegs;
      const a = at * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = computeValleyTerrainHeight(x, z);

      positions.push(x, h, z);
      uvs.push(at * 12, rt * 6);
      const ht = Math.max(0, Math.min(1, (h + 0.3) / 14));
      if (ht < 0.45) {
        cMix.copy(cLow).lerp(cMid, ht / 0.45);
      } else {
        cMix.copy(cMid).lerp(cHigh, (ht - 0.45) / 0.55);
      }
      colors.push(cMix.r, cMix.g, cMix.b);
    }
  }

  const stride = angularSegs + 1;
  for (let i = 0; i < radialSegs; i++) {
    for (let j = 0; j < angularSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}



/**
 * Generates custom swept BufferGeometry for the ascending helical ramp deck & subtle handrails.
 */
function buildHelicalRampGeometries() {
  const segs = 120;
  const rInner = HELICAL_RAMP_CENTER_RADIUS - HELICAL_RAMP_WIDTH / 2;
  const rOuter = HELICAL_RAMP_CENTER_RADIUS + HELICAL_RAMP_WIDTH / 2;
  const thickness = 0.24;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = HELICAL_RAMP_START_ANGLE + t * HELICAL_RAMP_TOTAL_SWEEP;
    const yTop = HELICAL_RAMP_BASE_Y + t * HELICAL_RAMP_RISE_Y;
    const yBot = yTop - thickness;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    positions.push(
      cosA * rInner,
      yTop,
      sinA * rInner,
      cosA * rOuter,
      yTop,
      sinA * rOuter,
      cosA * rInner,
      yBot,
      sinA * rInner,
      cosA * rOuter,
      yBot,
      sinA * rOuter
    );

    const u = t * 18;
    uvs.push(u, 0, u, 1, u, 0.3, u, 0.7);

    if (i < segs) {
      const a = i * 4;
      const b = (i + 1) * 4;
      indices.push(a + 0, a + 1, b + 0, b + 0, a + 1, b + 1);
      indices.push(a + 2, b + 2, a + 3, b + 2, b + 3, a + 3);
      indices.push(a + 0, b + 0, a + 2, b + 0, b + 2, a + 2);
      indices.push(a + 1, a + 3, b + 1, b + 1, a + 3, b + 3);
    }
  }

  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  deckGeo.setIndex(indices);
  deckGeo.computeVertexNormals();

  const railPts: THREE.Vector3[] = [];
  const midRailPts: THREE.Vector3[] = [];
  const balusterMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i <= 84; i++) {
    const t = i / 84;
    const angle = HELICAL_RAMP_START_ANGLE + t * HELICAL_RAMP_TOTAL_SWEEP;
    const y = HELICAL_RAMP_BASE_Y + t * HELICAL_RAMP_RISE_Y;
    const rRail = rInner + 0.14;
    railPts.push(new THREE.Vector3(Math.cos(angle) * rRail, y + 0.92, Math.sin(angle) * rRail));
    midRailPts.push(new THREE.Vector3(Math.cos(angle) * rRail, y + 0.44, Math.sin(angle) * rRail));

    if (i % 2 === 0 && i < 84) {
      dummy.position.set(Math.cos(angle) * rRail, y + 0.46, Math.sin(angle) * rRail);
      dummy.rotation.set(0, -angle, 0);
      dummy.updateMatrix();
      balusterMatrices.push(dummy.matrix.clone());
    }
  }

  const handrailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 120, 0.036, 8, false);
  const midRailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midRailPts), 120, 0.02, 6, false);

  return { deckGeo, handrailGeo, midRailGeo, balusterMatrices };
}

function SkyDome({ lighting }: { lighting: ComputedAtmosphereLighting }) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const initialUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(lighting.skyTopColor) },
      uMidColor: { value: new THREE.Color(lighting.skyMidColor) },
      uHorizonColor: { value: new THREE.Color(lighting.skyHorizonColor) },
      uGroundColor: { value: new THREE.Color(lighting.skyGroundColor) },
      uSunColor: { value: new THREE.Color(lighting.sunColor) },
      uSunDir: { value: new THREE.Vector3(...lighting.sunDirection).normalize() },
      uTwilightAmount: { value: lighting.preset === 'twilight' ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;
    mat.uniforms.uTopColor.value.set(lighting.skyTopColor);
    mat.uniforms.uMidColor.value.set(lighting.skyMidColor);
    mat.uniforms.uHorizonColor.value.set(lighting.skyHorizonColor);
    mat.uniforms.uGroundColor.value.set(lighting.skyGroundColor);
    mat.uniforms.uSunColor.value.set(lighting.sunColor);
    mat.uniforms.uSunDir.value.set(...lighting.sunDirection).normalize();
    mat.uniforms.uTwilightAmount.value = lighting.preset === 'twilight' ? 1.0 : 0.0;
  }, [lighting]);

  return (
    <mesh>
      <sphereGeometry args={[98, 40, 24]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={initialUniforms}
        vertexShader={`
          varying vec3 vWorldDir;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldDir = normalize(wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uGroundColor;
          uniform vec3 uSunColor;
          uniform vec3 uSunDir;
          uniform float uTwilightAmount;
          varying vec3 vWorldDir;

          float hash2(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            float a = hash2(i);
            float b = hash2(i + vec2(1.0, 0.0));
            float c = hash2(i + vec2(0.0, 1.0));
            float d = hash2(i + vec2(1.0, 1.0));
            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
          }

          float fbmCloud(vec2 p) {
            float v = 0.0;
            v += 0.54 * vnoise(p);
            v += 0.28 * vnoise(p * 2.13 + vec2(1.7, 9.2));
            v += 0.14 * vnoise(p * 4.31 + vec2(8.3, 2.8));
            return v;
          }

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = dir.y;
            vec3 sky;
            if (h >= 0.0) {
              vec3 lowToMid = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
              sky = mix(lowToMid, uTopColor, smoothstep(0.24, 0.88, h));
              // Soft natural cirrus/cumulus cloud wisps overhead
              vec2 cloudUv = dir.xz / (h + 0.22) * 1.45;
              float cDensity = fbmCloud(cloudUv + vec2(3.1, -1.4));
              float cloudMask = smoothstep(0.50, 0.78, cDensity) * smoothstep(0.06, 0.24, h) * smoothstep(0.95, 0.36, h);
              vec3 cloudTint = mix(uHorizonColor, uSunColor, 0.45);
              sky = mix(sky, cloudTint, cloudMask * mix(0.46, 0.22, uTwilightAmount));

              // Delicate pinpoint upper sky stars during evening blue hour (clear of architectural roofline)
              if (uTwilightAmount > 0.01 && h > 0.32) {
                vec2 starGrid = dir.xz / (h + 0.35) * 64.0;
                vec2 starCell = floor(starGrid);
                vec2 starLocal = fract(starGrid) - 0.5;
                float starSeed = hash2(starCell);
                float starDist = length(starLocal);
                float starDot = smoothstep(0.055, 0.008, starDist) * step(0.986, starSeed);
                float elevFade = smoothstep(0.32, 0.62, h);
                sky += vec3(0.86, 0.91, 1.0) * starDot * elevFade * uTwilightAmount * 0.42;
              }
            } else {
              sky = mix(uHorizonColor, uGroundColor, pow(clamp(-h * 2.8, 0.0, 1.0), 0.72));
            }
            float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
            float sunHalo = pow(sunDot, 12.0) * mix(0.36, 0.22, uTwilightAmount);
            float sunDisc = smoothstep(0.9972, 0.9994, sunDot) * mix(0.92, 0.35, uTwilightAmount);
            vec3 finalCol = sky + uSunColor * (sunHalo + sunDisc);
            gl_FragColor = vec4(finalCol, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/**
 * Animated rippling reflecting basin encircling the Francis Kéré pavilion.
 * Drives live wind-wave caustics, Fresnel sky reflection, and glowing slit reflections.
 */
function ReflectiveWaterBasin({
  lighting,
  reducedMotion,
}: {
  lighting: ComputedAtmosphereLighting;
  reducedMotion: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const initialUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaterColor: { value: new THREE.Color(lighting.waterColor) },
      uSkyHorizon: { value: new THREE.Color(lighting.skyHorizonColor) },
      uSkyTop: { value: new THREE.Color(lighting.skyTopColor) },
      uSunColor: { value: new THREE.Color(lighting.sunColor) },
      uSunDir: { value: new THREE.Vector3(...lighting.sunDirection).normalize() },
      uSlitGlow: { value: new THREE.Color(lighting.slitGlowColor) },
      uGlowStrength: { value: lighting.interiorEmissiveIntensity },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;
    mat.uniforms.uWaterColor.value.set(lighting.waterColor);
    mat.uniforms.uSkyHorizon.value.set(lighting.skyHorizonColor);
    mat.uniforms.uSkyTop.value.set(lighting.skyTopColor);
    mat.uniforms.uSunColor.value.set(lighting.sunColor);
    mat.uniforms.uSunDir.value.set(...lighting.sunDirection).normalize();
    mat.uniforms.uSlitGlow.value.set(lighting.slitGlowColor);
    mat.uniforms.uGlowStrength.value = lighting.interiorEmissiveIntensity;
  }, [lighting]);

  useFrame((_, delta) => {
    if (reducedMotion || !matRef.current) return;
    matRef.current.uniforms.uTime.value += Math.min(0.08, delta);
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.17, 0]}>
      <ringGeometry args={[11.9, 16.5, 84, 6]} />
      <shaderMaterial
        ref={matRef}
        uniforms={initialUniforms}
        vertexShader={`
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uWaterColor;
          uniform vec3 uSkyHorizon;
          uniform vec3 uSkyTop;
          uniform vec3 uSunColor;
          uniform vec3 uSunDir;
          uniform vec3 uSlitGlow;
          uniform float uGlowStrength;
          varying vec3 vWorldPos;

          void main() {
            float dist = length(vWorldPos.xz);
            float ang = atan(vWorldPos.z, vWorldPos.x);

            // Multi-layered gentle surface ripples & concentric ripples from causeway/pavilion
            float w1 = sin(vWorldPos.x * 2.6 + uTime * 1.35 + vWorldPos.z * 1.2) * 0.045;
            float w2 = cos(vWorldPos.z * 3.1 - uTime * 1.1 + vWorldPos.x * 0.9) * 0.038;
            float wRing = sin(dist * 5.2 - uTime * 1.7) * 0.028 * exp(-max(0.0, dist - 12.0) * 0.35);

            vec3 n = normalize(vec3(w1 + wRing * cos(ang), 1.0, w2 + wRing * sin(ang)));
            vec3 viewDir = normalize(cameraPosition - vWorldPos);

            float fresnel = pow(clamp(1.0 - max(dot(viewDir, n), 0.0), 0.0, 1.0), 2.8);
            vec3 skyRefl = mix(uSkyTop, uSkyHorizon, clamp(fresnel * 1.15 + 0.25, 0.0, 1.0));

            vec3 reflDir = reflect(-viewDir, n);
            float sunSpec = pow(max(dot(reflDir, normalize(uSunDir)), 0.0), 34.0);

            // Subtle warm architectural glow cast outward from radial slit apertures
            float slitMask = pow(0.5 + 0.5 * cos(ang * 16.0), 4.0) * exp(-max(0.0, dist - 12.1) * 0.55);
            vec3 col = mix(uWaterColor, skyRefl, clamp(0.28 + fresnel * 0.65, 0.0, 0.92));
            col += uSunColor * sunSpec * 0.72;
            col += uSlitGlow * slitMask * (0.14 + uGlowStrength * 0.28);

            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/**
 * Floating luminous golden dust motes rising gently through the central sunlit oculus column.
 */
function OculusAtmosphereMotes({
  lighting,
  reducedMotion,
}: {
  lighting: ComputedAtmosphereLighting;
  reducedMotion: boolean;
}) {
  const count = 170;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 3);
    let s = 1918;
    for (let i = 0; i < count; i++) {
      s = (s * 48271) % 2147483647;
      const r = 0.35 + ((s % 1000) / 1000) * 4.2;
      s = (s * 48271) % 2147483647;
      const a = ((s % 1000) / 1000) * Math.PI * 2;
      s = (s * 48271) % 2147483647;
      const y = 0.6 + ((s % 1000) / 1000) * 13.8;

      pos[i * 3 + 0] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;

      s = (s * 48271) % 2147483647;
      seed[i * 3 + 0] = (s % 1000) / 1000;
      s = (s * 48271) % 2147483647;
      seed[i * 3 + 1] = 0.4 + ((s % 1000) / 1000) * 0.9;
      seed[i * 3 + 2] = 0.7 + ((s % 1000) / 1000) * 1.4;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    return g;
  }, []);

  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const initialUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(lighting.oculusBeamColor) },
      uOpacity: { value: 0.45 + lighting.interiorEmissiveIntensity * 0.25 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;
    mat.uniforms.uColor.value.set(lighting.oculusBeamColor);
    mat.uniforms.uOpacity.value = Math.min(0.85, 0.38 + lighting.interiorEmissiveIntensity * 0.3);
  }, [lighting]);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  useFrame((_, delta) => {
    if (reducedMotion || !matRef.current) return;
    matRef.current.uniforms.uTime.value += Math.min(0.08, delta);
  });

  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={initialUniforms}
        vertexShader={`
          attribute vec3 aSeed;
          uniform float uTime;
          varying float vAlpha;
          void main() {
            vec3 p = position;
            float cycle = mod(p.y + uTime * (0.28 * aSeed.y), 14.0);
            p.y = cycle + 0.5;
            float swirl = uTime * (0.18 * aSeed.y) + aSeed.x * 6.2831;
            p.x += cos(swirl) * 0.28;
            p.z += sin(swirl) * 0.28;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp((24.0 * aSeed.z) / max(1.0, -mv.z), 1.5, 6.5);
            gl_Position = projectionMatrix * mv;
            vAlpha = sin(clamp(cycle / 14.0, 0.0, 1.0) * 3.14159);
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.05, d);
            gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
          }
        `}
      />
    </points>
  );
}

/**
 * Photographic monumental colonnade + 2-story bronze-mullioned architectural glass gallery wing
 * crowning the northern sanctuary rim:
 * - Coursed ashlar travertine stylobate with dark bronze coping reveal
 * - 16 multi-part limestone columns (Attic bluestone plinths, bronze base collars, drum joints,
 *   abacus capitals, and warm 3000K plinth uplight washers)
 * - Sweeping 2-level curved architectural glass pavilion behind the colonnade revealing warm 3000K
 *   coffered ceilings, luminous linear LED light strips, interior stone piers, and soffit downlights
 * - Grounded forecourt specimen palms & cypresses in stone planter curbs with botanical uplights.
 */
function MuseumPerimeterColonnade({
  stonePbr,
  ashlarPbr,
  barkTex,
  lighting,
  isSoftwareGl,
}: {
  stonePbr: PbrMaterialMaps;
  ashlarPbr: PbrMaterialMaps;
  barkTex: THREE.CanvasTexture;
  lighting: ComputedAtmosphereLighting;
  isSoftwareGl: boolean;
}) {
  const layout = useMemo(() => computeMonumentColonnadeLayout({ columnCount: 16, curtainBayCount: 32 }), []);
  const foliageTexs = useMemo(() => createBotanicalFoliageTextures(4), []);
  const curtainInteriorMaps = useMemo(
    () => createCurtainWallInteriorBayMaps(isSoftwareGl ? 1 : 4),
    [isSoftwareGl]
  );

  const mullionRef = useRef<THREE.InstancedMesh | null>(null);
  const interiorPierRef = useRef<THREE.InstancedMesh | null>(null);
  const ceilingLightRef = useRef<THREE.InstancedMesh | null>(null);
  const soffitPuckRef = useRef<THREE.InstancedMesh | null>(null);
  const clerestoryPierRef = useRef<THREE.InstancedMesh | null>(null);
  const clerestoryRearPierRef = useRef<THREE.InstancedMesh | null>(null);
  const pergolaRafterRef = useRef<THREE.InstancedMesh | null>(null);

  const {
    corniceGeo,
    bronzeRevealGeo,
    stylobateGeo,
    curbGeo,
    spandrelFasciaGeo,
    transomRingGeo,
    mezzanineDeckGeo,
    glassArcGeo,
    backGalleryWallGeo,
    exteriorRearDrumGeo,
    roofCapGeo,
    clerestoryMidTransomGeo,
    clerestoryFrontFasciaGeo,
    clerestoryRearFasciaGeo,
    clerestoryPurlinInnerGeo,
    clerestoryPurlinOuterGeo,
  } = useMemo(() => {
    // Negated arc angles compensate for rotateX(-PI/2) mapping +Y_2d -> -Z_world (North arc)
    const shapeStartA = -layout.arcEnd;
    const shapeEndA = -layout.arcStart;
    const segs = isSoftwareGl ? 36 : 64;

    const makeArcRing = (rIn: number, rOut: number, depth: number, bevel = false, normalizeStoneUV = false) => {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, rOut, shapeStartA, shapeEndA, false);
      shape.absarc(0, 0, rIn, shapeEndA, shapeStartA, true);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: bevel,
        bevelThickness: bevel ? 0.025 : 0,
        bevelSize: bevel ? 0.025 : 0,
        bevelSegments: 1,
        curveSegments: segs,
      });
      geo.rotateX(-Math.PI / 2);
      if (normalizeStoneUV) {
        const pos = geo.getAttribute('position');
        const uv = geo.getAttribute('uv');
        if (pos && uv && uv.array instanceof Float32Array) {
          normalizeCylindricalArcGeometryUVs(pos.array, uv.array, {
            metersPerTileU: 2.8,
            metersPerTileV: 1.4,
          });
          uv.needsUpdate = true;
        }
      }
      return geo;
    };

    const cGeo = makeArcRing(16.25, 17.75, 0.48, true, true);
    const revGeo = makeArcRing(16.32, 17.62, 0.08, false);
    const styGeo = makeArcRing(16.2, 20.68, 0.36, false, true);
    const cbGeo = makeArcRing(16.16, 16.28, 0.08, false);
    const spanGeo = makeArcRing(17.94, 20.6, 0.24, false);
    const tRingGeo = makeArcRing(17.98, 18.14, 0.065, false);
    const mezGeo = makeArcRing(18.08, 20.5, 0.14, false);
    const rCapGeo = makeArcRing(16.22, 20.72, 0.26, true);
    const extRearGeo = makeArcRing(20.5, 20.92, 8.77, false, true);
    const clMidTransom = makeArcRing(16.56, 16.74, 0.12, false);
    const clFrontFascia = makeArcRing(16.14, 16.96, 0.34, true, true);
    const clRearFascia = makeArcRing(19.92, 20.64, 0.34, true, true);
    const clPurlinIn = makeArcRing(17.66, 17.8, 0.11, false);
    const clPurlinOut = makeArcRing(18.88, 19.02, 0.11, false);

    // Three.js CylinderGeometry uses theta=0 at +Z, clockwise; compute thetaStart & length cleanly
    // Our world angle: x = r*cos(a), z = r*sin(a) maps to Three Cylinder theta = Math.PI/2 - a
    const arcSpan = layout.arcEnd - layout.arcStart;
    const cylThetaStart = Math.PI / 2 - layout.arcEnd;
    const gArcGeo = new THREE.CylinderGeometry(
      layout.glassFacadeRadius,
      layout.glassFacadeRadius,
      4.58,
      segs,
      1,
      true,
      cylThetaStart,
      arcSpan
    );
    const bWallGeo = new THREE.CylinderGeometry(
      layout.interiorWallRadius,
      layout.interiorWallRadius,
      4.68,
      segs,
      1,
      true,
      cylThetaStart,
      arcSpan
    );

    return {
      corniceGeo: cGeo,
      bronzeRevealGeo: revGeo,
      stylobateGeo: styGeo,
      curbGeo: cbGeo,
      spandrelFasciaGeo: spanGeo,
      transomRingGeo: tRingGeo,
      mezzanineDeckGeo: mezGeo,
      glassArcGeo: gArcGeo,
      backGalleryWallGeo: bWallGeo,
      exteriorRearDrumGeo: extRearGeo,
      roofCapGeo: rCapGeo,
      clerestoryMidTransomGeo: clMidTransom,
      clerestoryFrontFasciaGeo: clFrontFascia,
      clerestoryRearFasciaGeo: clRearFascia,
      clerestoryPurlinInnerGeo: clPurlinIn,
      clerestoryPurlinOuterGeo: clPurlinOut,
    };
  }, [layout, isSoftwareGl]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (mullionRef.current && interiorPierRef.current) {
      layout.curtainWallBays.forEach((bay, idx) => {
        dummy.position.set(...bay.mullionPosition);
        dummy.rotation.set(0, bay.rotationY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mullionRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(...bay.interiorPierPosition);
        dummy.rotation.set(0, bay.rotationY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        interiorPierRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      mullionRef.current.instanceMatrix.needsUpdate = true;
      mullionRef.current.computeBoundingSphere();
      interiorPierRef.current.instanceMatrix.needsUpdate = true;
      interiorPierRef.current.computeBoundingSphere();
    }

    if (clerestoryPierRef.current && clerestoryRearPierRef.current && pergolaRafterRef.current) {
      layout.columns.forEach((col, idx) => {
        const cosA = Math.cos(col.angleRad);
        const sinA = Math.sin(col.angleRad);

        // Front stone clerestory pier aligned coaxially directly atop each colonnade column
        dummy.position.set(cosA * layout.colonnadeRadius, 9.48, sinA * layout.colonnadeRadius);
        dummy.rotation.set(0, -col.angleRad, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        clerestoryPierRef.current!.setMatrixAt(idx, dummy.matrix);

        // Rear stone pier anchored on outer colonnade roof parapet
        dummy.position.set(cosA * 20.28, 9.48, sinA * 20.28);
        dummy.rotation.set(0, -col.angleRad, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        clerestoryRearPierRef.current!.setMatrixAt(idx, dummy.matrix);

        // Radial structural pergola rafter spanning from rear pier across front pier
        dummy.position.set(cosA * 18.25, 10.42, sinA * 18.25);
        dummy.rotation.set(0, -col.angleRad, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pergolaRafterRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      clerestoryPierRef.current.instanceMatrix.needsUpdate = true;
      clerestoryPierRef.current.computeBoundingSphere();
      clerestoryRearPierRef.current.instanceMatrix.needsUpdate = true;
      clerestoryRearPierRef.current.computeBoundingSphere();
      pergolaRafterRef.current.instanceMatrix.needsUpdate = true;
      pergolaRafterRef.current.computeBoundingSphere();
    }

    const baySpanBays = layout.curtainWallBays.slice(0, -1);
    if (ceilingLightRef.current && soffitPuckRef.current) {
      baySpanBays.forEach((bay, idx) => {
        const bayAngle = bay.bayMidAngleRad;
        // Ground gallery linear recessed ceiling luminaire
        dummy.position.set(...bay.ceilingLightPositionLower);
        dummy.rotation.set(0, -bayAngle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ceilingLightRef.current!.setMatrixAt(idx * 3, dummy.matrix);

        // Mid-tier architectural ceiling luminaire row
        dummy.position.set(...bay.ceilingLightPositionMid);
        dummy.rotation.set(0, -bayAngle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ceilingLightRef.current!.setMatrixAt(idx * 3 + 1, dummy.matrix);

        // Upper mezzanine linear recessed ceiling luminaire
        dummy.position.set(...bay.ceilingLightPositionUpper);
        dummy.rotation.set(0, -bayAngle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ceilingLightRef.current!.setMatrixAt(idx * 3 + 2, dummy.matrix);

        // Cornice soffit downlight puck
        dummy.position.set(...bay.soffitDownlightPosition);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        soffitPuckRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      ceilingLightRef.current.instanceMatrix.needsUpdate = true;
      ceilingLightRef.current.computeBoundingSphere();
      soffitPuckRef.current.instanceMatrix.needsUpdate = true;
      soffitPuckRef.current.computeBoundingSphere();
    }
  }, [layout]);

  useEffect(() => {
    return () => {
      corniceGeo.dispose();
      bronzeRevealGeo.dispose();
      stylobateGeo.dispose();
      curbGeo.dispose();
      spandrelFasciaGeo.dispose();
      transomRingGeo.dispose();
      mezzanineDeckGeo.dispose();
      glassArcGeo.dispose();
      backGalleryWallGeo.dispose();
      exteriorRearDrumGeo.dispose();
      roofCapGeo.dispose();
      clerestoryMidTransomGeo.dispose();
      clerestoryFrontFasciaGeo.dispose();
      clerestoryRearFasciaGeo.dispose();
      clerestoryPurlinInnerGeo.dispose();
      clerestoryPurlinOuterGeo.dispose();
    };
  }, [
    corniceGeo,
    bronzeRevealGeo,
    stylobateGeo,
    curbGeo,
    spandrelFasciaGeo,
    transomRingGeo,
    mezzanineDeckGeo,
    glassArcGeo,
    backGalleryWallGeo,
    exteriorRearDrumGeo,
    roofCapGeo,
    clerestoryMidTransomGeo,
    clerestoryFrontFasciaGeo,
    clerestoryRearFasciaGeo,
    clerestoryPurlinInnerGeo,
    clerestoryPurlinOuterGeo,
  ]);

  const bayLightCount = (layout.curtainWallBays.length - 1) * 3;
  const soffitPuckCount = layout.curtainWallBays.length - 1;
  const interiorGlow = lighting.interiorEmissiveIntensity;
  const isDarkMode = lighting.preset === 'twilight' || lighting.preset === 'spotlight';
  const uplightAlpha = isDarkMode ? 0.14 : 0.05;

  return (
    <group raycast={() => null}>
      {/* Grounded Continuous Ashlar Limestone Stylobate Crown & Dark Bluestone Curb Coping */}
      <mesh geometry={stylobateGeo} position={[0, 2.86, 0]} receiveShadow>
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          roughnessMap={ashlarPbr.roughnessMap}
          normalScale={NORMAL_SCALE_WALL}
          color={lighting.amphitheatreStepColor}
          roughness={0.68}
        />
      </mesh>
      <mesh geometry={curbGeo} position={[0, 3.21, 0]} receiveShadow>
        <meshPhysicalMaterial color="#343537" metalness={0.58} roughness={0.36} />
      </mesh>

      {/* Solid Coursed Ashlar Exterior Back Drum & Finished End-Return Gable Walls Grounded to y=-0.35 */}
      <mesh geometry={exteriorRearDrumGeo} position={[0, -0.35, 0]} receiveShadow>
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color="#CFC6B5"
          roughness={0.78}
        />
      </mesh>
      {[layout.arcStart, layout.arcEnd].map((endAng, eIdx) => {
        const midR = 18.56;
        return (
          <group
            key={`colonnade-end-cap-${eIdx}`}
            position={[Math.cos(endAng) * midR, 4.135, Math.sin(endAng) * midR]}
            rotation={[0, -endAng, 0]}
          >
            <mesh receiveShadow castShadow={!isSoftwareGl}>
              <boxGeometry args={[4.76, 8.97, 0.56]} />
              <meshStandardMaterial
                map={ashlarPbr.map}
                normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
                color="#D6CEC0"
                roughness={0.76}
              />
            </mesh>
            {/* Dark bronze corner trim band sealing the end-return elevation */}
            <mesh position={[0, 4.4, 0]}>
              <boxGeometry args={[4.88, 0.24, 0.64]} />
              <meshPhysicalMaterial color="#2D2721" metalness={0.74} roughness={0.34} />
            </mesh>
          </group>
        );
      })}

      {/* Recessed Architectural Gallery Interior Bay Back-Drop (wall-washer scallops, dark doorways, niches) */}
      <mesh geometry={backGalleryWallGeo} position={[0, 5.55, 0]} receiveShadow>
        <meshStandardMaterial
          map={curtainInteriorMaps.map}
          emissiveMap={curtainInteriorMaps.emissiveMap}
          color={isDarkMode ? '#D8D0C4' : '#E6DFD3'}
          emissive="#FFD194"
          emissiveIntensity={isDarkMode ? 0.72 + interiorGlow * 0.45 : 0.42 + interiorGlow * 0.24}
          roughness={0.76}
          side={THREE.BackSide}
        />
      </mesh>
      <mesh geometry={mezzanineDeckGeo} position={[0, 5.48, 0]}>
        <meshStandardMaterial
          color="#2E2721"
          emissive="#54381B"
          emissiveIntensity={0.05 + interiorGlow * 0.12}
          roughness={0.66}
        />
      </mesh>

      {/* Warm Recessed Interior Travertine Structural Piers Seen Through Glass */}
      <instancedMesh
        ref={interiorPierRef}
        args={[undefined, undefined, layout.curtainWallBays.length]}
      >
        <boxGeometry args={[0.24, 4.55, 0.34]} />
        <meshStandardMaterial
          map={stonePbr.map}
          color="#A69884"
          emissive="#8F6334"
          emissiveIntensity={0.08 + interiorGlow * 0.2}
          roughness={0.68}
        />
      </instancedMesh>

      {/* Crisp 3000K Linear Recessed Coffered Ceiling Light Rows Running Deep Into Gallery Bays */}
      <instancedMesh ref={ceilingLightRef} args={[undefined, undefined, bayLightCount]}>
        <boxGeometry args={[1.95, 0.065, 0.18]} />
        <meshStandardMaterial
          color="#FFF9EA"
          emissive="#FFE4B0"
          emissiveIntensity={1.1 + interiorGlow * 1.15}
          roughness={0.16}
        />
      </instancedMesh>

      {/* Slim Dark Bronze-Anodized Structural Curtain-Wall Mullions & 4-Tier Horizontal Transoms */}
      <instancedMesh
        ref={mullionRef}
        args={[undefined, undefined, layout.curtainWallBays.length]}
      >
        <boxGeometry args={[0.072, 4.62, 0.095]} />
        <meshStandardMaterial color="#1F1B17" metalness={0.76} roughness={0.28} />
      </instancedMesh>
      <mesh geometry={spandrelFasciaGeo} position={[0, 5.42, 0]}>
        <meshStandardMaterial color="#231F1A" metalness={0.74} roughness={0.32} />
      </mesh>
      <mesh geometry={transomRingGeo} position={[0, 4.34, 0]}>
        <meshStandardMaterial color="#231F1A" metalness={0.74} roughness={0.32} />
      </mesh>
      <mesh geometry={transomRingGeo} position={[0, 6.66, 0]}>
        <meshStandardMaterial color="#231F1A" metalness={0.74} roughness={0.32} />
      </mesh>
      <mesh geometry={spandrelFasciaGeo} position={[0, 3.22, 0]}>
        <meshStandardMaterial color="#211D18" metalness={0.74} roughness={0.32} />
      </mesh>

      {/* Low-Iron Architectural Reflective Curtain-Wall Glass Arc */}
      <mesh geometry={glassArcGeo} position={[0, 5.55, 0]} renderOrder={2}>
        {isSoftwareGl ? (
          <meshStandardMaterial
            color={isDarkMode ? '#142230' : '#3C596B'}
            transparent
            opacity={isDarkMode ? 0.36 : 0.32}
            roughness={0.08}
            metalness={0.34}
            depthWrite={false}
            side={THREE.BackSide}
          />
        ) : (
          <meshPhysicalMaterial
            color={isDarkMode ? '#142230' : '#3C596B'}
            transparent
            opacity={isDarkMode ? 0.36 : 0.32}
            roughness={0.05}
            metalness={0.26}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
            reflectivity={0.96}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        )}
      </mesh>

      {/* Three Warm Architectural Interior Point Pools Inside the Glazed Gallery Wing */}
      {!isSoftwareGl &&
        [-Math.PI * 0.82, -Math.PI * 0.5, -Math.PI * 0.18].map((ang, idx) => (
          <pointLight
            key={`wing-glow-${idx}`}
            position={[Math.cos(ang) * 19.0, 6.2, Math.sin(ang) * 19.0]}
            color="#FFD799"
            intensity={1.6 + interiorGlow * 1.65}
            distance={14}
            decay={1.6}
          />
        ))}

      {/* 16 Multi-Part Monumental Limestone Columns With Attic Plinths, Bronze Collars & Uplights */}
      {layout.columns.map((col, idx) => (
        <group key={`colonnade-col-${idx}`} position={col.position}>
          {/* Dark Belgian bluestone Attic plinth base */}
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <boxGeometry args={[0.78, 0.28, 0.78]} />
            <meshStandardMaterial color="#3A3C3F" roughness={0.68} metalness={0.08} />
          </mesh>
          {/* Molded bronze base torus */}
          <mesh position={[0, 0.31, 0]}>
            <cylinderGeometry args={[0.34, 0.37, 0.07, 20]} />
            <meshPhysicalMaterial color="#42362B" metalness={0.78} roughness={0.28} />
          </mesh>
          {/* Honed ashlar-jointed limestone drum shaft */}
          <mesh position={[0, 2.38, 0]} castShadow={!isSoftwareGl} receiveShadow>
            <cylinderGeometry args={[0.26, 0.32, 4.1, 20]} />
            <meshPhysicalMaterial
              map={ashlarPbr.map}
              normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
              roughnessMap={ashlarPbr.roughnessMap}
              normalScale={NORMAL_SCALE_MED}
              color={lighting.galleryPlinthColor}
              roughness={0.56}
              clearcoat={0.14}
            />
          </mesh>
          {/* Mid-shaft & upper-neck bronze reveal collars */}
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[0.298, 0.298, 0.035, 20]} />
            <meshPhysicalMaterial color="#362E25" metalness={0.76} roughness={0.32} />
          </mesh>
          <mesh position={[0, 4.38, 0]}>
            <cylinderGeometry args={[0.285, 0.285, 0.065, 20]} />
            <meshPhysicalMaterial color="#7C623F" metalness={0.8} roughness={0.28} />
          </mesh>
          {/* Stepped limestone & bronze echinus/abacus capital */}
          <mesh position={[0, 4.53, 0]} receiveShadow>
            <boxGeometry args={[0.78, 0.24, 0.78]} />
            <meshStandardMaterial map={stonePbr.map} color={lighting.galleryPlinthColor} roughness={0.58} />
          </mesh>
          {/* Ground-mounted warm 3000K column uplight puck + subtle wash shaft */}
          <mesh position={[0, 0.03, 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.09, 10]} />
            <meshStandardMaterial
              color="#FFF6DF"
              emissive="#FFD086"
              emissiveIntensity={0.8 + interiorGlow * 1.1}
              roughness={0.2}
            />
          </mesh>
          {idx % 2 === 0 && (
            <VolumetricLightShaft
              position={[0, 2.25, 0.26]}
              rotation={[-0.06, 0, 0]}
              topRadius={0.62}
              bottomRadius={0.14}
              height={4.2}
              color="#FFD99E"
              opacity={uplightAlpha}
            />
          )}
        </group>
      ))}

      {/* Razor-Sharp Limestone Entablature Cornice, Dark Bronze Shadow-Reveal & Recessed Soffit Downlights */}
      <mesh geometry={bronzeRevealGeo} position={[0, 7.82, 0]}>
        <meshPhysicalMaterial color="#27231E" metalness={0.78} roughness={0.3} />
      </mesh>
      <mesh geometry={corniceGeo} position={[0, 7.88, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          roughnessMap={ashlarPbr.roughnessMap}
          normalScale={NORMAL_SCALE_WALL}
          color={lighting.galleryPlinthColor}
          roughness={0.58}
        />
      </mesh>
      <mesh geometry={roofCapGeo} position={[0, 8.36, 0]} receiveShadow>
        <meshPhysicalMaterial color="#312E2B" metalness={0.62} roughness={0.36} />
      </mesh>
      <instancedMesh ref={soffitPuckRef} args={[undefined, undefined, soffitPuckCount]}>
        <circleGeometry args={[0.11, 10]} />
        <meshStandardMaterial
          color="#FFF7E4"
          emissive="#FFD996"
          emissiveIntensity={0.95 + interiorGlow * 1.3}
          roughness={0.2}
        />
      </instancedMesh>

      {/* Structurally Grounded Upper Clerestory Piers, Radial Pergola Rafters & Fascia Rings Seated Directly on Roof Cap (y=8.62..10.68) */}
      <instancedMesh ref={clerestoryPierRef} args={[undefined, undefined, layout.columns.length]}>
        <boxGeometry args={[0.54, 1.76, 0.54]} />
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color={lighting.galleryPlinthColor}
          roughness={0.68}
        />
      </instancedMesh>
      <instancedMesh ref={clerestoryRearPierRef} args={[undefined, undefined, layout.columns.length]}>
        <boxGeometry args={[0.58, 1.76, 0.58]} />
        <meshStandardMaterial
          map={ashlarPbr.map}
          color={lighting.galleryPlinthColor}
          roughness={0.72}
        />
      </instancedMesh>
      <instancedMesh ref={pergolaRafterRef} args={[undefined, undefined, layout.columns.length]}>
        <boxGeometry args={[4.85, 0.24, 0.26]} />
        <meshPhysicalMaterial color="#2C2620" metalness={0.76} roughness={0.32} />
      </instancedMesh>
      <mesh geometry={clerestoryMidTransomGeo} position={[0, 9.44, 0]}>
        <meshPhysicalMaterial color="#2D2721" metalness={0.76} roughness={0.32} />
      </mesh>
      <mesh geometry={clerestoryPurlinInnerGeo} position={[0, 10.38, 0]}>
        <meshPhysicalMaterial color="#3A3127" metalness={0.72} roughness={0.34} />
      </mesh>
      <mesh geometry={clerestoryPurlinOuterGeo} position={[0, 10.38, 0]}>
        <meshPhysicalMaterial color="#3A3127" metalness={0.72} roughness={0.34} />
      </mesh>
      <mesh geometry={clerestoryFrontFasciaGeo} position={[0, 10.36, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color={lighting.galleryPlinthColor}
          roughness={0.62}
        />
      </mesh>
      <mesh geometry={clerestoryRearFasciaGeo} position={[0, 10.36, 0]} receiveShadow>
        <meshStandardMaterial
          map={ashlarPbr.map}
          color={lighting.galleryPlinthColor}
          roughness={0.68}
        />
      </mesh>

      {/* Architectural Uplighted Forecourt Specimen Palms & Cypresses in Bronze-Curbed Planters */}
      {layout.landscapeUplightTrees.map((tree, idx) => (
        <ArchitecturalUplightSpecimenTree
          key={`specimen-tree-${idx}`}
          position={tree.position}
          height={tree.height}
          radius={tree.radius}
          species={tree.species}
          barkTex={barkTex}
          foliageMap={tree.species === 'palm' ? foliageTexs.shrubMap : foliageTexs.cypressMap}
          uplightStrength={isDarkMode ? 0.85 : 0.35}
          isSoftwareGl={isSoftwareGl}
        />
      ))}
    </group>
  );
}

function buildCrossedBotanicalClusterGeo(width: number, height: number, tiltAngle = 0.28): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const planes: Array<{ rotY: number; rotX: number; scale: number }> = [
    { rotY: 0, rotX: tiltAngle, scale: 1.0 },
    { rotY: Math.PI / 3, rotX: -tiltAngle * 0.85, scale: 0.96 },
    { rotY: (Math.PI * 2) / 3, rotX: tiltAngle * 0.72, scale: 0.94 },
    { rotY: Math.PI / 6, rotX: Math.PI * 0.38, scale: 0.86 },
  ];

  const v = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const eul = new THREE.Euler();
  const hw = width * 0.5;
  const hh = height * 0.5;

  planes.forEach((pl, pIdx) => {
    eul.set(pl.rotX, pl.rotY, 0);
    const s = pl.scale;
    const corners: Array<[number, number, number, number, number]> = [
      [-hw * s, -hh * s, 0, 0, 0],
      [hw * s, -hh * s, 0, 1, 0],
      [hw * s, hh * s, 0, 1, 1],
      [-hw * s, hh * s, 0, 0, 1],
    ];
    const baseVert = pIdx * 4;
    for (const [cx, cy, cz, cu, cv] of corners) {
      v.set(cx, cy, cz).applyEuler(eul);
      positions.push(v.x, v.y, v.z);
      // Outward spherical canopy-biased normals so foliage wraps sunlight smoothly
      nVec.set(v.x, v.y + height * 0.35, v.z).normalize();
      normals.push(nVec.x, nVec.y, nVec.z);
      uvs.push(cu, cv);
    }
    indices.push(baseVert + 0, baseVert + 1, baseVert + 2, baseVert + 0, baseVert + 2, baseVert + 3);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Cinema-level multi-species Mediterranean broadleaf & cypress woodland surrounding the museum
 * grounds in three layered depth belts (`near`, `mid`, `ridge`) with sinuous root-flared textured bark,
 * 3-way forked limbs, dark inner bough cores, alpha-tested leaf-sprig & cypress-needle clusters,
 * undergrowth ferns, woodland horizon mist, and oblique golden sun shafts.
 */
function ValleyFloraAndBoulders({
  barkTex,
  lighting,
  isSoftwareGl = false,
}: {
  barkTex: THREE.CanvasTexture;
  lighting: ComputedAtmosphereLighting;
  isSoftwareGl?: boolean;
}) {
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const branchRef = useRef<THREE.InstancedMesh | null>(null);
  const broadleafRef = useRef<THREE.InstancedMesh | null>(null);
  const cypressRef = useRef<THREE.InstancedMesh | null>(null);
  const shrubRef = useRef<THREE.InstancedMesh | null>(null);

  const foliageTexs = useMemo(() => createBotanicalFoliageTextures(4), []);

  const {
    trunkGeo,
    branchGeo,
    broadleafGeo,
    cypressGeo,
    shrubGeo,
    trees,
    shrubs,
    broadleafCount,
    broadleafClusterTotal,
    cypressClusterTotal,
  } = useMemo(() => {
    // Organic sinuous root-flared tree trunk
    const trunkProfile = [
      new THREE.Vector2(0.46, -0.1),
      new THREE.Vector2(0.32, 0.24),
      new THREE.Vector2(0.22, 0.88),
      new THREE.Vector2(0.18, 1.82),
      new THREE.Vector2(0.13, 2.75),
      new THREE.Vector2(0.07, 3.45),
      new THREE.Vector2(0.015, 3.8),
    ];
    const trGeo = new THREE.LatheGeometry(trunkProfile, isSoftwareGl ? 6 : 10);
    const trPos = trGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < trPos.count; i++) {
      const py = trPos.getY(i);
      const px = trPos.getX(i);
      const pz = trPos.getZ(i);
      const bend = Math.sin(py * 1.15) * 0.08 * Math.min(1, py / 2.2);
      trPos.setXYZ(i, px + bend, py, pz + bend * 0.55);
    }
    trPos.needsUpdate = true;
    trGeo.computeVertexNormals();

    // Angled forked woody boughs for broadleaf trees
    const brGeo = new THREE.CylinderGeometry(0.048, 0.12, 1.72, isSoftwareGl ? 5 : 7);
    brGeo.translate(0, 0.8, 0);

    // Multi-plane alpha-tested botanical foliage cluster geometries
    const blGeo = buildCrossedBotanicalClusterGeo(1.86, 1.64, 0.3);
    const cyGeo = buildCrossedBotanicalClusterGeo(1.74, 1.92, 0.2);
    const shGeo = buildCrossedBotanicalClusterGeo(1.62, 1.38, 0.26);

    const layout = computeCinemaForestLayout(isSoftwareGl ? 32 : 156);
    const blTrees = layout.trees.filter((t) => t.species === 'broadleaf');
    const cyTrees = layout.trees.filter((t) => t.species === 'cypress');

    return {
      trunkGeo: trGeo,
      branchGeo: brGeo,
      broadleafGeo: blGeo,
      cypressGeo: cyGeo,
      shrubGeo: shGeo,
      trees: layout.trees,
      shrubs: layout.shrubs,
      broadleafCount: blTrees.length,
      broadleafClusterTotal: blTrees.reduce((acc, t) => acc + t.canopyClusters.length, 0),
      cypressClusterTotal: cyTrees.reduce((acc, t) => acc + t.canopyClusters.length, 0),
    };
  }, [isSoftwareGl]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (
      trunkRef.current &&
      branchRef.current &&
      broadleafRef.current &&
      cypressRef.current &&
      shrubRef.current
    ) {
      let branchIdx = 0;
      let blClusterIdx = 0;
      let cyClusterIdx = 0;

      trees.forEach((tree, idx) => {
        // Subtle organic trunk lean
        const leanX = ((idx % 5) - 2) * 0.025;
        const leanZ = (((idx + 2) % 5) - 2) * 0.025;
        dummy.position.set(...tree.position);
        dummy.rotation.set(leanX, tree.rotationY, leanZ);
        dummy.scale.set(...tree.trunkScale);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(idx, dummy.matrix);

        if (tree.species === 'broadleaf') {
          // Three asymmetric diverging scaffold limbs reaching into leafy boughs
          for (let b = 0; b < 3; b++) {
            const bAngle = tree.rotationY + (b * Math.PI * 2) / 3 + (idx % 3) * 0.16;
            const lean = 0.46 + ((idx + b) % 3) * 0.09;
            dummy.position.set(
              tree.position[0],
              tree.position[1] + 2.02 * tree.trunkScale[1],
              tree.position[2]
            );
            dummy.rotation.set(Math.sin(bAngle) * lean, bAngle, -Math.cos(bAngle) * lean);
            dummy.scale.set(
              tree.trunkScale[0] * 0.92,
              tree.trunkScale[1] * 0.86,
              tree.trunkScale[2] * 0.92
            );
            dummy.updateMatrix();
            branchRef.current!.setMatrixAt(branchIdx++, dummy.matrix);
          }

          tree.canopyClusters.forEach((crown, cIdx) => {
            dummy.position.set(
              tree.position[0] + crown.offset[0],
              tree.position[1] + crown.offset[1],
              tree.position[2] + crown.offset[2]
            );
            dummy.rotation.set(
              0.14 * ((blClusterIdx % 3) - 1),
              tree.rotationY + cIdx * 0.88 + idx * 0.25,
              0.12 * ((cIdx % 3) - 1)
            );
            dummy.scale.set(...crown.scale);
            dummy.updateMatrix();
            broadleafRef.current!.setMatrixAt(blClusterIdx, dummy.matrix);
            color.set(crown.colorHex);
            broadleafRef.current!.setColorAt(blClusterIdx, color);
            blClusterIdx++;
          });
        } else {
          tree.canopyClusters.forEach((crown, tIdx) => {
            dummy.position.set(
              tree.position[0] + crown.offset[0],
              tree.position[1] + crown.offset[1],
              tree.position[2] + crown.offset[2]
            );
            dummy.rotation.set(
              0.04 * ((idx + tIdx) % 3 - 1),
              tree.rotationY + tIdx * 0.94,
              0.04 * ((tIdx % 3) - 1)
            );
            dummy.scale.set(...crown.scale);
            dummy.updateMatrix();
            cypressRef.current!.setMatrixAt(cyClusterIdx, dummy.matrix);
            color.set(crown.colorHex);
            cypressRef.current!.setColorAt(cyClusterIdx, color);
            cyClusterIdx++;
          });
        }
      });

      shrubs.forEach((sh, idx) => {
        dummy.position.set(sh.position[0], sh.position[1] + 0.44 * sh.scale[1], sh.position[2]);
        dummy.rotation.set(0.05 * ((idx % 3) - 1), sh.rotationY, 0);
        dummy.scale.set(...sh.scale);
        dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(idx, dummy.matrix);
        color.set(sh.colorHex);
        shrubRef.current!.setColorAt(idx, color);
      });

      trunkRef.current.instanceMatrix.needsUpdate = true;
      trunkRef.current.computeBoundingSphere();

      branchRef.current.instanceMatrix.needsUpdate = true;
      branchRef.current.computeBoundingSphere();

      broadleafRef.current.instanceMatrix.needsUpdate = true;
      if (broadleafRef.current.instanceColor) broadleafRef.current.instanceColor.needsUpdate = true;
      broadleafRef.current.computeBoundingSphere();

      cypressRef.current.instanceMatrix.needsUpdate = true;
      if (cypressRef.current.instanceColor) cypressRef.current.instanceColor.needsUpdate = true;
      cypressRef.current.computeBoundingSphere();

      shrubRef.current.instanceMatrix.needsUpdate = true;
      if (shrubRef.current.instanceColor) shrubRef.current.instanceColor.needsUpdate = true;
      shrubRef.current.computeBoundingSphere();
    }
  }, [trees, shrubs]);

  useEffect(() => {
    return () => {
      trunkGeo.dispose();
      branchGeo.dispose();
      broadleafGeo.dispose();
      cypressGeo.dispose();
      shrubGeo.dispose();
    };
  }, [trunkGeo, branchGeo, broadleafGeo, cypressGeo, shrubGeo]);

  return (
    <group>
      {/* Root-flared textured bark trunks */}
      <instancedMesh ref={trunkRef} args={[trunkGeo, undefined, trees.length]}>
        <meshStandardMaterial map={barkTex} color="#66503F" roughness={0.92} metalness={0.02} />
      </instancedMesh>

      {/* Forked 3-way broadleaf woody limbs */}
      <instancedMesh ref={branchRef} args={[branchGeo, undefined, broadleafCount * 3]}>
        <meshStandardMaterial map={barkTex} color="#5A4637" roughness={0.92} metalness={0.02} />
      </instancedMesh>

      {/* Perforated alpha-tested oak & olive leaf-sprig botanical clusters */}
      <instancedMesh ref={broadleafRef} args={[broadleafGeo, undefined, broadleafClusterTotal]}>
        <meshStandardMaterial
          map={foliageTexs.broadleafMap}
          alphaTest={0.42}
          side={THREE.DoubleSide}
          roughness={0.8}
          metalness={0.02}
        />
      </instancedMesh>

      {/* Feathery tufted Mediterranean cypress needle plumes */}
      <instancedMesh ref={cypressRef} args={[cypressGeo, undefined, cypressClusterTotal]}>
        <meshStandardMaterial
          map={foliageTexs.cypressMap}
          alphaTest={0.4}
          side={THREE.DoubleSide}
          roughness={0.82}
          metalness={0.02}
        />
      </instancedMesh>

      {/* Undergrowth fern & maquis shrub sprays around woodland roots */}
      <instancedMesh ref={shrubRef} args={[shrubGeo, undefined, shrubs.length]}>
        <meshStandardMaterial
          map={foliageTexs.shrubMap}
          alphaTest={0.4}
          side={THREE.DoubleSide}
          roughness={0.86}
          metalness={0.01}
        />
      </instancedMesh>

      {/* Golden perimeter woodland sun shafts */}
      {[
        { pos: [-19.2, 9.4, -6.8] as [number, number, number], rot: [0.08, 0, -0.32] as [number, number, number] },
        { pos: [18.6, 9.6, -7.6] as [number, number, number], rot: [0.06, 0, -0.28] as [number, number, number] },
        { pos: [-14.4, 10.1, -17.2] as [number, number, number], rot: [0.1, 0, -0.3] as [number, number, number] },
        { pos: [13.8, 9.8, -16.4] as [number, number, number], rot: [0.08, 0, -0.26] as [number, number, number] },
      ].map((shaft, idx) => (
        <VolumetricLightShaft
          key={`forest-shaft-${idx}`}
          position={shaft.pos}
          rotation={shaft.rot}
          topRadius={1.25}
          bottomRadius={4.8}
          height={15.0}
          color={lighting.oculusBeamColor}
          opacity={0.085}
        />
      ))}
    </group>
  );
}

export function ProceduralStudioEnvironment({ isSoftwareGl = false }: { isSoftwareGl?: boolean }) {
  useProceduralRoomEnvironment(0.62, isSoftwareGl);
  return <ambientLight intensity={0.1} color="#EEF3FB" />;
}

const PORTAL_DEFS: ReadonlyArray<{
  angle: number;
  label: string;
  hoverText: string;
  route: string;
  wingMode: SpatialViewMode;
  wingId?: MuseumWingId;
  imageKey: string;
  glowColor: string;
  accentWallColor: string;
}> = [
  {
    angle: -Math.PI * 0.88,
    label: 'WWI Vestibule',
    hoverText: 'Enter WWI Battles Vestibule → 9 Great War Battles',
    route: '/museum?view=vestibule_ww1',
    wingMode: 'vestibule_ww1',
    imageKey: 'ww1WesternFront',
    glowColor: '#FAF5EC',
    accentWallColor: '#E5DFD2',
  },
  {
    angle: -Math.PI * 0.728,
    label: 'Atlas Wing',
    hoverText: 'Enter Wing → Cartographic Atlas Hall',
    route: '/atlas',
    wingMode: 'wing_atlas',
    wingId: 'atlas',
    imageKey: 'museumCartographyWing',
    glowColor: '#FAF6EE',
    accentWallColor: '#EDEAE0',
  },
  {
    angle: -Math.PI * 0.576,
    label: 'Aviation & Sea',
    hoverText: 'Enter Wing → Aviation & Maritime Engineering Hall',
    route: '/museum?view=wing_aviation',
    wingMode: 'wing_aviation',
    imageKey: 'museumAviationHall',
    glowColor: '#FAF6EE',
    accentWallColor: '#DCE3E8',
  },
  {
    angle: -Math.PI * 0.424,
    label: 'Remembrance',
    hoverText: 'Enter Wing → Hall of Remembrance & Testimony',
    route: '/life',
    wingMode: 'wing_remembrance',
    wingId: 'timeline',
    imageKey: 'memorialLightwell',
    glowColor: '#FDFBF7',
    accentWallColor: '#F2EEE6',
  },
  {
    angle: -Math.PI * 0.272,
    label: 'Auditorium',
    hoverText: 'Enter Wing → Documentary Auditorium',
    route: '/films',
    wingMode: 'wing_auditorium',
    wingId: 'films',
    imageKey: 'museumAuditorium',
    glowColor: '#FAF5EC',
    accentWallColor: '#E3DDD0',
  },
  {
    angle: -Math.PI * 0.12,
    label: 'WWII Vestibule',
    hoverText: 'Enter WWII Battles Vestibule → 8 World War II Battles',
    route: '/museum?view=vestibule_ww2',
    wingMode: 'vestibule_ww2',
    imageKey: 'ww2NormandyCoast',
    glowColor: '#FAF5EC',
    accentWallColor: '#DCD6C8',
  },
];

interface PortalRenderDef {
  angle: number;
  label: string;
  friezeTitle?: string;
  friezeDates?: string;
  hoverText: string;
  route: string;
  wingMode: SpatialViewMode;
  wingId?: MuseumWingId;
  imageKey: string;
  glowColor: string;
  accentWallColor: string;
}

/**
 * Stepped concentric ribbed travertine portal with luminous radiant white interior tunnel (im4).
 */
function PortalArchway({
  portal,
  stoneTex,
  ashlarPbr,
  darkMarbleTex,
  bumpTex,
  flutedCeramicPbr,
  glowIntensity,
  highlighted = false,
  showGatewayUrns = false,
  isSoftwareGl,
  onEnterWingMode,
  onDoorwayGlide,
  onOpenWing,
  onHoverLabel,
}: {
  portal: PortalRenderDef;
  stoneTex: THREE.CanvasTexture;
  ashlarPbr?: PbrMaterialMaps;
  darkMarbleTex: THREE.CanvasTexture;
  bumpTex?: THREE.CanvasTexture;
  flutedCeramicPbr?: PbrMaterialMaps;
  glowIntensity: number;
  highlighted?: boolean;
  showGatewayUrns?: boolean;
  isSoftwareGl: boolean;
  onEnterWingMode?: (mode: SpatialViewMode) => void;
  onDoorwayGlide?: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number
  ) => void;
  onOpenWing?: (wing: MuseumWingId) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const portalTex = useCuratorialTexture(portal.imageKey);
  const planterFoliage = useMemo(() => createBotanicalFoliageTextures(4).broadleafMap, []);
  const pr = 10.65;

  const { archWindowGeo, archSpandrelGeo } = useMemo(() => {
    const r = 1.24;
    const h = 2.42;
    const shape = new THREE.Shape();
    shape.moveTo(-r, 0);
    shape.lineTo(-r, h);
    shape.absarc(0, h, r, Math.PI, 0, true);
    shape.lineTo(r, 0);
    shape.closePath();

    // True curved stone spandrel wall framing arch ring up to horizontal arcade entablature
    const spShape = new THREE.Shape();
    spShape.moveTo(-1.86, 2.65);
    spShape.lineTo(-1.86, 4.36);
    spShape.lineTo(1.86, 4.36);
    spShape.lineTo(1.86, 2.65);
    spShape.absarc(0, 2.65, 1.66, 0, Math.PI, false);
    spShape.closePath();
    const spGeo = new THREE.ExtrudeGeometry(spShape, {
      depth: 0.44,
      bevelEnabled: false,
      curveSegments: 24,
    });

    return {
      archWindowGeo: new THREE.ShapeGeometry(shape, 24),
      archSpandrelGeo: spGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      archWindowGeo.dispose();
      archSpandrelGeo.dispose();
    };
  }, [archWindowGeo, archSpandrelGeo]);

  const enterChamber = () => {
    const doorPos: [number, number, number] = [
      Math.cos(portal.angle) * pr,
      0,
      Math.sin(portal.angle) * pr,
    ];
    const doorRotY = -portal.angle - Math.PI / 2;
    if (onDoorwayGlide) {
      onDoorwayGlide(portal.wingMode, doorPos, doorRotY);
    } else if (onEnterWingMode) {
      onEnterWingMode(portal.wingMode);
    } else if (portal.wingId) {
      onOpenWing?.(portal.wingId);
    }
  };

  return (
    <group
      position={[Math.cos(portal.angle) * pr, 0, Math.sin(portal.angle) * pr]}
      rotation={[0, -portal.angle - Math.PI / 2, 0]}
    >
      {/* Stepped Ashlar Limestone & Dark Bronze Shadow-Reveal Portal Vaults (Compact Depth Seated Cleanly Inside Arcade) */}
      {[0, 1, 2].map((ribIdx) => {
        const zOff = -ribIdx * 0.56;
        const archR = 1.62 - ribIdx * 0.08;
        const legH = 2.65 - ribIdx * 0.04;
        return (
          <group key={`arch-rib-${ribIdx}`} position={[0, 0, zOff]}>
            <mesh position={[-archR, legH / 2, 0]} castShadow={!isSoftwareGl} receiveShadow>
              <boxGeometry args={[0.38, legH, 0.48]} />
              <meshPhysicalMaterial
                map={ashlarPbr?.map ?? stoneTex}
                normalMap={isSoftwareGl ? undefined : ashlarPbr?.normalMap}
                roughnessMap={ashlarPbr?.roughnessMap}
                bumpMap={ashlarPbr ? undefined : bumpTex}
                bumpScale={0.025}
                color={highlighted ? '#EFE8D9' : ribIdx === 0 ? '#DDD4C3' : '#CCC3B2'}
                roughness={0.62}
                clearcoat={0.08}
              />
            </mesh>
            <mesh position={[archR, legH / 2, 0]} castShadow={!isSoftwareGl} receiveShadow>
              <boxGeometry args={[0.38, legH, 0.48]} />
              <meshPhysicalMaterial
                map={ashlarPbr?.map ?? stoneTex}
                normalMap={isSoftwareGl ? undefined : ashlarPbr?.normalMap}
                roughnessMap={ashlarPbr?.roughnessMap}
                bumpMap={ashlarPbr ? undefined : bumpTex}
                bumpScale={0.025}
                color={highlighted ? '#EFE8D9' : ribIdx === 0 ? '#DDD4C3' : '#CCC3B2'}
                roughness={0.62}
                clearcoat={0.08}
              />
            </mesh>
            <mesh position={[0, legH, 0]}>
              <torusGeometry args={[archR, 0.24, 14, 34, Math.PI]} />
              <meshPhysicalMaterial
                map={ashlarPbr?.map ?? stoneTex}
                normalMap={isSoftwareGl ? undefined : ashlarPbr?.normalMap}
                roughnessMap={ashlarPbr?.roughnessMap}
                color={highlighted ? '#EFE8D9' : ribIdx === 0 ? '#E2D9C9' : '#CFC6B5'}
                roughness={0.6}
                clearcoat={0.08}
              />
            </mesh>
            {/* Dark bronze architectural shadow-reveal channel separating rib tiers */}
            {ribIdx < 2 && (
              <mesh position={[0, legH, -0.26]}>
                <torusGeometry args={[archR - 0.04, 0.04, 8, 28, Math.PI]} />
                <meshPhysicalMaterial color="#27221D" metalness={0.78} roughness={0.32} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Solid Ashlar Spandrel Piers & Tunnel Enclosure Walls Seated Flush Inside Arcade Entablature */}
      {[-1.66, 1.66].map((sx, sIdx) => (
        <mesh key={`portal-spandrel-wall-${sIdx}`} position={[sx, 2.18, -0.72]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[0.42, 4.36, 1.48]} />
          <meshStandardMaterial
            map={ashlarPbr?.map ?? stoneTex}
            normalMap={isSoftwareGl ? undefined : ashlarPbr?.normalMap}
            color="#D2C9B8"
            roughness={0.74}
          />
        </mesh>
      ))}
      <mesh position={[0, 4.22, -0.72]} receiveShadow>
        <boxGeometry args={[3.34, 0.28, 1.46]} />
        <meshStandardMaterial map={ashlarPbr?.map ?? stoneTex} color="#CFC6B5" roughness={0.74} />
      </mesh>
      <mesh geometry={archSpandrelGeo} position={[0, 0, -0.34]} receiveShadow>
        <meshStandardMaterial
          map={ashlarPbr?.map ?? stoneTex}
          normalMap={isSoftwareGl ? undefined : ashlarPbr?.normalMap}
          color="#DDD4C3"
          roughness={0.7}
        />
      </mesh>

      {/* Honed Stone Jamb Dado Piers, Impost Capitals, Bronze Archivolt Trim & Limestone Keystone */}
      {[-1.62, 1.62].map((px, idx) => (
        <group key={`portal-ceramic-jamb-${idx}`} position={[px, 0, 0.02]}>
          {/* Belgian bluestone base plinth */}
          <mesh position={[0, 0.11, 0]} receiveShadow>
            <boxGeometry args={[0.48, 0.22, 0.64]} />
            <meshStandardMaterial color="#4A4D50" roughness={0.78} />
          </mesh>
          {/* Fluted warm architectural ceramic dado sleeve */}
          <mesh position={[0, 0.72, 0]} castShadow={!isSoftwareGl} receiveShadow>
            <boxGeometry args={[0.44, 1.0, 0.6]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr?.map ?? stoneTex}
              normalMap={isSoftwareGl ? undefined : flutedCeramicPbr?.normalMap}
              roughnessMap={flutedCeramicPbr?.roughnessMap}
              color="#FFFFFF"
              roughness={0.32}
              clearcoat={0.54}
              clearcoatRoughness={0.16}
            />
          </mesh>
          {/* Carved limestone dado cap & impost springer */}
          <mesh position={[0, 1.25, 0]}>
            <boxGeometry args={[0.49, 0.09, 0.65]} />
            <meshStandardMaterial color="#EAE3D6" roughness={0.62} />
          </mesh>
          <mesh position={[0, 2.58, 0]}>
            <boxGeometry args={[0.5, 0.14, 0.66]} />
            <meshStandardMaterial color="#D5CCB9" roughness={0.62} />
          </mesh>
          {/* Ground-mounted warm 3000K architectural pier uplight puck */}
          <mesh position={[0, 0.024, 0.44]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.085, 10]} />
            <meshStandardMaterial
              color="#FFF6DF"
              emissive="#FFCE82"
              emissiveIntensity={0.85 + glowIntensity * 1.15}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.65, 0.22]}>
        <torusGeometry args={[1.62, 0.075, 10, 32, Math.PI]} />
        <meshPhysicalMaterial color="#4D3F30" metalness={0.8} roughness={0.28} />
      </mesh>
      {/* Carved Limestone Keystone Crown */}
      <mesh position={[0, 4.26, 0.24]} castShadow={!isSoftwareGl}>
        <boxGeometry args={[0.34, 0.44, 0.24]} />
        <meshStandardMaterial color="#E6DFD2" roughness={0.6} />
      </mesh>

      {/* Honed Belgian Bluestone Planters Flanking Monumental Start Gateways */}
      {showGatewayUrns && (
        <>
          <ArchitecturalBluestonePlanter
            position={[-2.24, 0, 0.78]}
            scale={0.94}
            foliageMap={planterFoliage}
            isSoftwareGl={isSoftwareGl}
          />
          <ArchitecturalBluestonePlanter
            position={[2.24, 0, 0.78]}
            scale={0.94}
            foliageMap={planterFoliage}
            isSoftwareGl={isSoftwareGl}
          />
        </>
      )}

      {/* Realistic Recessed Vestibule Steps, Illuminated 3000K Foyer Interior & Bronze Glazed Doors */}
      <group position={[0, 0, -0.78]}>
        {[0, 1, 2, 3].map((stepIdx) => (
          <group key={`pstep-${stepIdx}`} position={[0, 0.09 + stepIdx * 0.18, 0.78 - stepIdx * 0.48]}>
            <mesh receiveShadow castShadow={!isSoftwareGl}>
              <boxGeometry args={[2.55, 0.18, 0.52]} />
              <meshPhysicalMaterial
                map={ashlarPbr?.map ?? stoneTex}
                normalMap={isSoftwareGl ? undefined : ashlarPbr?.normalMap}
                color={highlighted ? '#E5DEC9' : '#D5CCB9'}
                roughness={0.6}
                clearcoat={0.1}
              />
            </mesh>
            {/* Dark bronze stair-nosing tread edge */}
            <mesh position={[0, 0.092, 0.25]}>
              <boxGeometry args={[2.52, 0.02, 0.04]} />
              <meshPhysicalMaterial color="#312A23" metalness={0.78} roughness={0.32} />
            </mesh>
            {/* Warm recessed LED step riser cove glow on entry stairs */}
            {stepIdx === 0 || stepIdx === 2 ? (
              <mesh position={[0, 0.072, 0.268]}>
                <planeGeometry args={[2.32, 0.022]} />
                <meshStandardMaterial
                  color="#FFF6DF"
                  emissive="#FFCF85"
                  emissiveIntensity={0.65 + glowIntensity * 0.8}
                />
              </mesh>
            ) : null}
          </group>
        ))}

        {/* Balanced 3000K Architectural Museum Foyer Backdrop + Coffered Ceiling Light Strips */}
        <mesh geometry={archWindowGeo} position={[0, 0, -0.58]}>
          <meshStandardMaterial
            map={stoneTex}
            color="#96816A"
            emissive="#9E6730"
            emissiveIntensity={(highlighted ? 0.2 : 0.16) + glowIntensity * 0.18}
            roughness={0.76}
          />
        </mesh>
        {/* Recessed Foyer Side Walls & Warm Coffered Soffit Light Bars */}
        {[-1.22, 1.22].map((fx, fIdx) => (
          <mesh key={`foyer-wall-${fIdx}`} position={[fx, 1.45, -0.1]}>
            <boxGeometry args={[0.12, 2.9, 1.0]} />
            <meshStandardMaterial
              color="#685543"
              emissive="#8F5E2B"
              emissiveIntensity={(highlighted ? 0.15 : 0.11) + glowIntensity * 0.16}
              roughness={0.76}
            />
          </mesh>
        ))}
        {[-0.02, -0.4].map((fz, lIdx) => (
          <mesh key={`foyer-led-${lIdx}`} position={[0, 2.52, fz]}>
            <boxGeometry args={[2.05, 0.05, 0.12]} />
            <meshStandardMaterial
              color="#FFF7E4"
              emissive="#FFE1A6"
              emissiveIntensity={0.85 + glowIntensity * 0.8}
              roughness={0.18}
            />
          </mesh>
        ))}
        {/* Illuminated Curatorial Gallery Artwork Centered Deep Inside Every Gateway */}
        {portalTex && (
          <group position={[0, 1.88, -0.5]}>
            <mesh position={[0, 0, -0.02]}>
              <boxGeometry args={[1.62, 1.12, 0.05]} />
              <meshPhysicalMaterial color="#362C22" metalness={0.78} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <planeGeometry args={[1.46, 0.96]} />
              <meshStandardMaterial
                map={portalTex}
                emissive="#FFE4BC"
                emissiveMap={portalTex}
                emissiveIntensity={0.28 + glowIntensity * 0.24}
                roughness={0.5}
              />
            </mesh>
          </group>
        )}

        {/* Patinated Dark Bronze Curtain-Wall Mullions & Glazed Arch Entrance Doors Slightly Ajar */}
        <group position={[0, 0, 0.42]}>
          {/* Transom horizontal lintel beam & semicircular arch perimeter ring */}
          <mesh position={[0, 2.42, 0]}>
            <boxGeometry args={[2.72, 0.095, 0.11]} />
            <meshStandardMaterial color="#211D18" metalness={0.76} roughness={0.28} />
          </mesh>
          <mesh position={[0, 2.42, 0]}>
            <torusGeometry args={[1.22, 0.036, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#211D18" metalness={0.76} roughness={0.28} />
          </mesh>
          {/* Radial bronze transom spokes anchored inside fanlight arch */}
          {[-0.6, 0, 0.6].map((ang, sIdx) => (
            <mesh
              key={`fan-spoke-${sIdx}`}
              position={[Math.sin(ang) * 0.58, 2.42 + Math.cos(ang) * 0.58, 0]}
              rotation={[0, 0, -ang]}
            >
              <boxGeometry args={[0.038, 1.14, 0.065]} />
              <meshStandardMaterial color="#211D18" metalness={0.76} roughness={0.28} />
            </mesh>
          ))}
          {/* Glazed bronze transom glass */}
          <mesh position={[0, 2.42, -0.02]}>
            <circleGeometry args={[1.22, 24, 0, Math.PI]} />
            <meshPhysicalMaterial
              color="#2E3F4D"
              emissive="#FFCF86"
              emissiveIntensity={0.08 + glowIntensity * 0.1}
              transparent
              opacity={0.26}
              roughness={0.06}
              clearcoat={isSoftwareGl ? 0.45 : 1.0}
              clearcoatRoughness={0.04}
              depthWrite={false}
            />
          </mesh>

          {/* Left & Right tall bronze museum doorway jambs + partly opened glazed bronze leaves */}
          {[-0.78, 0.78].map((doorX, dIdx) => (
            <group
              key={`bronze-door-${dIdx}`}
              position={[doorX, 1.18, -0.14]}
              rotation={[0, dIdx === 0 ? 0.48 : -0.48, 0]}
            >
              <mesh>
                <boxGeometry args={[0.72, 2.34, 0.06]} />
                <meshStandardMaterial color="#211D18" metalness={0.76} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.1, 0.036]}>
                <planeGeometry args={[0.52, 1.72]} />
                <meshPhysicalMaterial
                  color="#394B57"
                  emissive="#FFD491"
                  emissiveIntensity={0.08 + glowIntensity * 0.1}
                  transparent
                  opacity={0.3}
                  roughness={0.06}
                  clearcoat={isSoftwareGl ? 0.45 : 1.0}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Subtle warm interior foyer wash spilling across steps without overexposing doorway */}
        <VolumetricLightShaft
          position={[0, 1.85, 0.95]}
          rotation={[0.42, 0, 0]}
          topRadius={0.82}
          bottomRadius={1.6}
          height={4.0}
          color="#FFE3B4"
          opacity={highlighted ? 0.075 : 0.055}
        />

        {/* Subtle Antique Brass Threshold Marker Ring on Floor */}
        {highlighted && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 2.75]}>
            <ringGeometry args={[1.05, 1.2, 32]} />
            <meshBasicMaterial color="#B99252" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Wing-Specific Interior Landmark Visible Inside Open Vestibule */}
        {portal.wingMode === 'wing_atlas' && (
          <group position={[0, 0.45, -0.65]}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.76, 0.9, 0.88, 24]} />
              <meshStandardMaterial map={darkMarbleTex} color="#342E28" roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.25, 0]}>
              <sphereGeometry args={[0.36, 20, 16]} />
              <meshPhysicalMaterial color="#B58E52" metalness={0.76} roughness={0.28} />
            </mesh>
          </group>
        )}
        {portal.wingMode === 'wing_auditorium' && portalTex && (
          <mesh position={[0, 2.15, -1.02]}>
            <planeGeometry args={[2.1, 1.38]} />
            <meshStandardMaterial map={portalTex} roughness={0.6} />
          </mesh>
        )}

        {!isSoftwareGl && (
          <pointLight
            position={[0, 2.35, -0.2]}
            color="#FFDFA8"
            intensity={(highlighted ? 3.2 : 2.1) + glowIntensity * 1.2}
            distance={10}
            decay={1.5}
          />
        )}
      </group>

      {/* Transparent Interactive Threshold Trigger */}
      <mesh
        position={[0, 2.35, 0.35]}
        onClick={(e) => {
          e.stopPropagation();
          enterChamber();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverLabel?.(portal.hoverText);
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
          onHoverLabel?.(null);
        }}
      >
        <planeGeometry args={[3.4, 4.9]} />
        <meshBasicMaterial transparent opacity={0.01} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/**
 * Staggered dappled rose-marble & limestone plaster monolith slab holding framed archival artwork (im2 / im14 / im16).
 */
function SpiralBayMural({
  station,
  gallery,
  stoneTex,
  earthTex,
  dappledPbr,
  flutedCeramicPbr,
  isSoftwareGl,
  isActive,
  interiorGlow,
  reducedMotion,
  paused,
  wallColor = '#EAE4D8',
  onSelectGallery,
  onHoverLabel,
}: {
  station: HelicalGalleryStation;
  gallery: MuseumGallery;
  stoneTex: THREE.CanvasTexture;
  earthTex: THREE.CanvasTexture;
  dappledPbr?: PbrMaterialMaps;
  flutedCeramicPbr?: PbrMaterialMaps;
  isSoftwareGl?: boolean;
  isActive: boolean;
  interiorGlow: number;
  reducedMotion: boolean;
  paused: boolean;
  wallColor?: string;
  onSelectGallery: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const imageKey = getGalleryVisualKey(gallery.id);
  const tex = useCuratorialTexture(imageKey);

  return (
    <group position={station.muralPosition} rotation={[0, station.muralRotationY, 0]}>
      {/* Honed Limestone Gallery Partition Wall Slab */}
      <mesh position={[0, 1.95, -0.18]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[2.85, 4.15, 0.34]} />
        <meshStandardMaterial
          map={dappledPbr?.map ?? earthTex}
          normalMap={!isSoftwareGl ? dappledPbr?.normalMap : undefined}
          normalScale={NORMAL_SCALE_MED}
          roughnessMap={dappledPbr?.roughnessMap}
          color={isActive ? wallColor : '#E5DFD3'}
          roughness={0.76}
          metalness={0.02}
        />
      </mesh>
      {/* Bluestone Foot, Fluted Stoneware Wainscot Dado & Limestone Cornice */}
      <mesh position={[0, 0.11, -0.18]} receiveShadow>
        <boxGeometry args={[2.96, 0.22, 0.42]} />
        <meshStandardMaterial color="#58544C" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.72, -0.17]} receiveShadow>
        <boxGeometry args={[2.91, 1.02, 0.38]} />
        <meshPhysicalMaterial
          map={flutedCeramicPbr?.map ?? stoneTex}
          normalMap={!isSoftwareGl ? flutedCeramicPbr?.normalMap : undefined}
          roughnessMap={flutedCeramicPbr?.roughnessMap}
          color="#FFFFFF"
          roughness={0.32}
          clearcoat={0.52}
          clearcoatRoughness={0.16}
        />
      </mesh>
      <mesh position={[0, 1.26, -0.17]}>
        <boxGeometry args={[2.95, 0.08, 0.41]} />
        <meshStandardMaterial color="#EFEAE0" roughness={0.54} />
      </mesh>
      <mesh position={[0, 4.08, -0.18]}>
        <boxGeometry args={[2.98, 0.14, 0.44]} />
        <meshStandardMaterial color="#E6DFD2" roughness={0.58} />
      </mesh>

      {/* Secondary Stepped Limestone Backing Pier */}
      <mesh position={[-1.02, 2.35, -0.32]} receiveShadow>
        <boxGeometry args={[1.38, 4.55, 0.26]} />
        <meshStandardMaterial map={stoneTex} color="#E8E2D6" roughness={0.7} />
      </mesh>

      {/* Beveled Antique Bronze Curatorial Frame + Glazed Ceramic Medallion Boss */}
      <mesh position={[0, 2.38, 0.01]}>
        <boxGeometry args={[2.08, 1.48, 0.06]} />
        <meshPhysicalMaterial
          color={isActive ? '#B58D4C' : '#58493A'}
          roughness={0.34}
          metalness={isActive ? 0.72 : 0.42}
          clearcoat={0.22}
          emissive={isActive ? '#4A3820' : '#000000'}
          emissiveIntensity={isActive ? 0.12 + interiorGlow * 0.06 : 0}
        />
      </mesh>
      <ArchitecturalCeramicMedallion position={[0, 3.36, 0.01]} scale={0.74} />

      {/* Animated 2.5D Relief Archival Study */}
      <AnimatedRelicReliefPlate
        texture={tex}
        width={1.88}
        height={1.28}
        position={[0, 2.38, 0.05]}
        isActive={isActive}
        reducedMotion={reducedMotion}
        paused={paused}
        phaseOffset={station.index * 0.7}
        onClick={(e) => {
          e.stopPropagation();
          onSelectGallery();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverLabel?.(`Gallery ${gallery.number} · ${gallery.title}`);
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
          onHoverLabel?.(null);
        }}
      />

      {/* Soft museum wash comes from real directional/spot lighting without harsh cone polygons */}
    </group>
  );
}

/**
 * Sculpted overhanging stratified sedimentary sandstone canyon monoliths framing
 * the left and right horizon around the sunlit amphitheatre courtyard.
 */
function CantileveredCanyonRocks({
  stoneTex,
  bumpTex,
  lighting,
  isSoftwareGl,
}: {
  stoneTex: THREE.CanvasTexture;
  bumpTex?: THREE.CanvasTexture;
  lighting: ComputedAtmosphereLighting;
  isSoftwareGl: boolean;
}) {
  const rockMeshes = useMemo(() => {
    const detail = 2;
    return CANYON_CANTILEVER_CONFIGS.map((cfg) => {
      const geo = new THREE.DodecahedronGeometry(1, detail);
      const pos = geo.getAttribute('position') as THREE.BufferAttribute;
      const colors = displaceStratifiedRockVertices(pos.array as Float32Array, cfg.seed);
      const colorAttr = new THREE.BufferAttribute(colors, 3);
      geo.setAttribute('color', colorAttr);
      geo.scale(cfg.scale[0], cfg.scale[1], cfg.scale[2]);
      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      geo.computeVertexNormals();
      return { cfg, geo };
    });
  }, []);

  useEffect(() => {
    return () => {
      rockMeshes.forEach((item) => item.geo.dispose());
    };
  }, [rockMeshes]);

  const rockTint =
    lighting.preset === 'twilight' || lighting.preset === 'spotlight' ? '#8A7363' : '#E6D3BC';

  return (
    <group raycast={() => null}>
      {rockMeshes.map(({ cfg, geo }, idx) => (
        <mesh
          key={`canyon-cantilever-${idx}`}
          geometry={geo}
          position={cfg.position}
          rotation={cfg.rotation}
          receiveShadow
          castShadow={!isSoftwareGl}
        >
          <meshStandardMaterial
            map={stoneTex}
            bumpMap={bumpTex}
            bumpScale={0.28}
            vertexColors
            color={rockTint}
            roughness={0.92}
            metalness={0.02}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Grounded 4-pier travertine & bronze memorial astrolabe sanctuary pavilion seated
 * cleanly at the center of the Rotunda Courtyard dais (zero floating geometry).
 */
function SanctuaryHelicalMonolith({
  stonePbr,
  lighting,
  isSoftwareGl,
  reducedMotion,
  onOpenAtlas,
  onHoverLabel,
}: {
  stonePbr: PbrMaterialMaps;
  lighting: ComputedAtmosphereLighting;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  onOpenAtlas: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const astrolabeRef = useRef<THREE.Group | null>(null);

  useFrame((_, delta) => {
    if (reducedMotion || !astrolabeRef.current) return;
    astrolabeRef.current.rotation.y += Math.min(0.06, delta) * 0.16;
  });

  const isDark = lighting.preset === 'twilight' || lighting.preset === 'spotlight';
  const pierAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  return (
    <group
      position={[0, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onOpenAtlas();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHoverLabel?.('Memorial Meridian Astrolabe · Open Cartographic Atlas');
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
        onHoverLabel?.(null);
      }}
    >
      {/* Stepped Cream Travertine & Belgian Bluestone Courtyard Dais + Bronze Compass Inlay */}
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[2.58, 2.78, 0.2, isSoftwareGl ? 28 : 44]} />
        <meshStandardMaterial
          map={stonePbr.map}
          normalMap={isSoftwareGl ? undefined : stonePbr.normalMap}
          roughnessMap={stonePbr.roughnessMap}
          color="#EAE4D8"
          roughness={0.68}
        />
      </mesh>
      <mesh position={[0, 0.26, 0]} receiveShadow>
        <cylinderGeometry args={[2.06, 2.2, 0.14, isSoftwareGl ? 24 : 38]} />
        <meshStandardMaterial color="#45474A" roughness={0.82} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.39, 0]} receiveShadow>
        <cylinderGeometry args={[1.68, 1.78, 0.14, isSoftwareGl ? 24 : 38]} />
        <meshStandardMaterial map={stonePbr.map} color="#F2EDE4" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.465, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.58, 42]} />
        <meshPhysicalMaterial color="#8F6E3D" metalness={0.82} roughness={0.26} />
      </mesh>

      {/* Four Grounded Travertine & Bronze Corner Piers Seated Solidly on Dais (y=0.46..2.66) */}
      {pierAngles.map((ang, idx) => {
        const pr = 1.24;
        const px = Math.cos(ang) * pr;
        const pz = Math.sin(ang) * pr;
        return (
          <group key={`sanctuary-pier-${idx}`} position={[px, 0.46, pz]} rotation={[0, -ang, 0]}>
            {/* Bronze base shoe */}
            <mesh position={[0, 0.08, 0]} receiveShadow>
              <boxGeometry args={[0.32, 0.16, 0.32]} />
              <meshPhysicalMaterial color="#342C24" metalness={0.78} roughness={0.3} />
            </mesh>
            {/* Honed travertine shaft */}
            <mesh position={[0, 1.12, 0]} castShadow={!isSoftwareGl} receiveShadow>
              <boxGeometry args={[0.24, 1.94, 0.24]} />
              <meshStandardMaterial
                map={stonePbr.map}
                normalMap={isSoftwareGl ? undefined : stonePbr.normalMap}
                color="#ECE6DA"
                roughness={0.68}
              />
            </mesh>
            {/* Stepped bronze capital supporting entablature ring */}
            <mesh position={[0, 2.13, 0]}>
              <boxGeometry args={[0.32, 0.12, 0.32]} />
              <meshPhysicalMaterial color="#6D573B" metalness={0.78} roughness={0.28} />
            </mesh>
            {/* Mitered bronze canopy rib cleanly connecting pier capital (r=1.22, y=2.66) to lantern drum (r=0.36, y=3.44) */}
            <mesh position={[-0.45, 2.59, 0]} rotation={[0, 0, 0.834]}>
              <boxGeometry args={[0.068, 1.14, 0.085]} />
              <meshPhysicalMaterial color="#3B3127" metalness={0.78} roughness={0.28} />
            </mesh>
          </group>
        );
      })}

      {/* Continuous Grounded Bronze & Stone Entablature Crown Ring (y=2.66) Resting Squarely on 4 Piers */}
      <mesh position={[0, 2.66, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={!isSoftwareGl}>
        <torusGeometry args={[1.24, 0.085, 12, 42]} />
        <meshPhysicalMaterial color="#3B3127" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[0, 2.75, 0]} receiveShadow>
        <cylinderGeometry args={[1.32, 1.32, 0.08, 36, 1, true]} />
        <meshStandardMaterial map={stonePbr.map} color="#E6DFD1" roughness={0.66} side={THREE.DoubleSide} />
      </mesh>

      {/* Top Stepped Bronze & Frosted-Glass Oculus Lantern Drum Anchored by the 4 Canopy Ribs (y=3.38..3.84) */}
      <mesh position={[0, 3.44, 0]}>
        <cylinderGeometry args={[0.38, 0.44, 0.16, 24]} />
        <meshPhysicalMaterial color="#3B3127" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[0, 3.56, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.16, 20]} />
        <meshStandardMaterial
          color="#FFF3DA"
          emissive="#FFE1A8"
          emissiveIntensity={isDark ? 0.85 : 0.48}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 3.66, 0]}>
        <cylinderGeometry args={[0.28, 0.34, 0.08, 20]} />
        <meshPhysicalMaterial color="#7B623D" metalness={0.84} roughness={0.24} />
      </mesh>
      <mesh position={[0, 3.82, 0]}>
        <coneGeometry args={[0.075, 0.28, 12]} />
        <meshPhysicalMaterial color="#B58E52" metalness={0.86} roughness={0.22} />
      </mesh>

      {/* Central Grounded Belgian Bluestone Chronometer Plinth & Bronze Meridian Cradle (y=0.46..2.02) */}
      <mesh position={[0, 0.92, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <cylinderGeometry args={[0.36, 0.44, 0.92, 8]} />
        <meshStandardMaterial color="#3D3F42" roughness={0.8} metalness={0.08} />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.06, 24]} />
        <meshPhysicalMaterial color="#8F6E3D" metalness={0.8} roughness={0.26} />
      </mesh>
      {/* Twin grounded vertical cradle stanchion */}
      <mesh position={[0, 1.72, 0]}>
        <cylinderGeometry args={[0.065, 0.09, 0.62, 14]} />
        <meshPhysicalMaterial color="#342C24" metalness={0.8} roughness={0.28} />
      </mesh>

      {/* Precision Geodesic Meridian Astrolabe & Illuminated Cartographic Sphere */}
      <group ref={astrolabeRef} position={[0, 2.02, 0]}>
        <mesh rotation={[0, 0, Math.PI * 0.12]}>
          <torusGeometry args={[0.66, 0.032, 10, 40]} />
          <meshPhysicalMaterial color="#B58E52" metalness={0.84} roughness={0.24} />
        </mesh>
        <mesh rotation={[Math.PI * 0.46, Math.PI * 0.22, 0]}>
          <torusGeometry args={[0.56, 0.024, 10, 36]} />
          <meshPhysicalMaterial color="#7C613B" metalness={0.82} roughness={0.26} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.48, 0.018, 8, 36]} />
          <meshPhysicalMaterial color="#D4B072" metalness={0.86} roughness={0.22} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.36, isSoftwareGl ? 18 : 28, isSoftwareGl ? 14 : 20]} />
          <meshStandardMaterial
            map={stonePbr.map}
            color="#EADCC4"
            emissive="#E8B974"
            emissiveIntensity={isDark ? 0.36 : 0.22}
            roughness={0.44}
            metalness={0.12}
          />
        </mesh>
      </group>

      {!isSoftwareGl && (
        <pointLight
          position={[0, 3.15, 0]}
          color="#FFE8BD"
          intensity={1.5 + lighting.interiorEmissiveIntensity * 1.1}
          distance={14}
          decay={1.6}
        />
      )}
    </group>
  );
}

/**
 * Interactive focused gallery spotlight tracking active artefact.
 */
function ActiveGallerySpotlight({
  targetPosition,
  lighting,
}: {
  targetPosition: [number, number, number];
  lighting: ComputedAtmosphereLighting;
}) {
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const spotRef = useRef<THREE.SpotLight | null>(null);

  useEffect(() => {
    spotTarget.position.set(...targetPosition);
    spotTarget.updateMatrixWorld();
    if (spotRef.current) {
      spotRef.current.target = spotTarget;
    }
  }, [targetPosition, spotTarget]);

  const sourceY = targetPosition[1] + 4.8;
  const isChiaroscuro = lighting.activeSpotlightIntensity > 5;
  const spotIntensity = isChiaroscuro
    ? lighting.activeSpotlightIntensity
    : Math.min(2.1, lighting.activeSpotlightIntensity * 0.46);
  return (
    <group>
      <primitive object={spotTarget} />
      <spotLight
        ref={spotRef}
        position={[targetPosition[0] * 0.88 + 1.2, sourceY, targetPosition[2] * 0.88 + 1.0]}
        target={spotTarget}
        color={lighting.activeSpotlightColor}
        intensity={spotIntensity}
        distance={18}
        angle={0.46}
        penumbra={0.74}
        decay={1.2}
      />
    </group>
  );
}

/**
 * Vaulted Perforated-Skylight Mist-Lit Gallery Hall (im7, im10, im12, im13, im15, im16).
 * Renders luminous ceiling circular spotlights, angled volumetric sunbeams, glowing arched
 * window portals in distant fog, low-lying ground mist dissolving pedestal bases, and
 * staggered plaster walls + clean geometric plinths.
 */
function MistLitGalleryHall({
  gallery,
  artefacts,
  activeArtefact,
  mode,
  chamberFocus = 'model',
  lighting,
  wireframe,
  evidenceLayerMode,
  explodeSpread = 0,
  isSoftwareGl,
  reducedMotion,
  paused = false,
  dappledPbr,
  shadowTex,
  onSelectArtefact,
  onInspect360,
  onToggleChamberFocus,
  onReturnToRotunda,
  onExitToExterior,
  onReturnFromChamber,
  onDoorwayGlide,
  onHoverLabel,
}: {
  gallery: MuseumGallery;
  artefacts: ArtefactRecord[];
  activeArtefact: ArtefactRecord | null;
  mode: 'amphitheatre' | 'chamber';
  chamberFocus?: 'model' | 'relic';
  lighting: ComputedAtmosphereLighting;
  wireframe: boolean;
  evidenceLayerMode: ForensicLayerFilter;
  explodeSpread?: number;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused?: boolean;
  stoneTex: THREE.CanvasTexture;
  dappledPbr: PbrMaterialMaps;
  shadowTex: THREE.CanvasTexture;
  onSelectArtefact: (art: ArtefactRecord) => void;
  onInspect360: (art: ArtefactRecord) => void;
  onToggleChamberFocus?: () => void;
  onReturnToRotunda?: () => void;
  onExitToExterior?: () => void;
  onReturnFromChamber?: () => void;
  onDoorwayGlide?: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number
  ) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const marbleFloorPbr = useMemo(
    () =>
      createMarbleFloorPbrMaps({
        baseHex: '#EFECE3',
        veinHex: '#A0988C',
        mortarHex: '#BCB5A8',
        cols: 3,
        rows: 3,
        bondOffset: 0,
        repeat: [11, 10],
        size: isSoftwareGl ? 96 : 192,
        seed: 1933,
        maxAnisotropy: maxAniso,
      }),
    [maxAniso, isSoftwareGl]
  );

  const displayArtefacts = useMemo(() => {
    const valid3D = artefacts.filter((a) => a.model3DType !== 'none');
    const source = valid3D.length > 0 ? valid3D : ARTEFACTS.filter((a) => a.model3DType !== 'none');
    return source.slice(0, 5);
  }, [artefacts]);

  const heroArt =
    activeArtefact && activeArtefact.model3DType !== 'none'
      ? activeArtefact
      : displayArtefacts[0];

  const studioTheme = useMemo(
    () => resolveChamberStudioTheme(heroArt, ARTEFACTS),
    [heroArt]
  );

  const softMistTex = useMemo(() => createSoftMistTexture(), []);

  const primaryKey = heroArt?.imageKey ?? getGalleryVisualKey(gallery.id);
  const primaryTex = useCuratorialTexture(primaryKey);

  // Curved horizontal striped cyclorama wall ribs (sandstone cream or warm terracotta blush)
  const cycloramaBands = useMemo(() => {
    const bands: Array<{ geo: THREE.BufferGeometry; isEven: boolean }> = [];
    const totalBands = 14;
    const segs = isSoftwareGl ? 40 : 64;
    const baseRadius = 11.4;
    const startAngle = Math.PI * 0.64;
    const endAngle = Math.PI * 2.36;

    for (let b = 0; b < totalBands; b++) {
      const yBot = -0.15 + b * 0.68;
      const bandH = 0.72;
      const radius = baseRadius + (b % 2 === 0 ? 0 : 0.016);
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const a = startAngle + t * (endAngle - startAngle);
        const x = Math.cos(a) * radius;
        const z = Math.sin(a) * radius * 0.74 - 1.4;
        const wave = Math.sin(t * Math.PI) * 0.06;
        positions.push(x, yBot + wave, z, x, yBot + bandH + wave, z);
        uvs.push(t * 7, 0, t * 7, 1);
        if (i < segs) {
          const r0 = i * 2;
          const r1 = (i + 1) * 2;
          indices.push(r0, r1, r0 + 1, r0 + 1, r1, r1 + 1);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      bands.push({ geo, isEven: b % 2 === 0 });
    }
    return bands;
  }, [isSoftwareGl]);

  useEffect(() => {
    return () => {
      marbleFloorPbr.dispose();
      cycloramaBands.forEach((b) => b.geo.dispose());
    };
  }, [marbleFloorPbr, cycloramaBands]);

  const hallArtefactSlots: Array<{
    pos: [number, number, number];
    variant: 'cylinder' | 'hexagon' | 'slab';
    scale: number;
    plinthColor: string;
  }> = [
    { pos: [-3.55, 0, 0.7], variant: 'hexagon', scale: 0.74, plinthColor: '#EFEBE1' },
    { pos: [-1.15, 0, 0.2], variant: 'cylinder', scale: 0.84, plinthColor: '#C48668' },
    { pos: [1.45, 0, -0.35], variant: 'slab', scale: 0.78, plinthColor: '#EAE4D8' },
    { pos: [3.85, 0, -1.15], variant: 'cylinder', scale: 0.72, plinthColor: '#BA8064' },
    { pos: [5.95, 0, 0.3], variant: 'hexagon', scale: 0.74, plinthColor: '#EFEBE1' },
  ];

  const isDarkMode = lighting.preset === 'twilight' || lighting.preset === 'spotlight';
  const backdropBg = isDarkMode
    ? '#232024'
    : mode === 'chamber'
    ? studioTheme.baseHex
    : '#EAE4D8';
  const bandColorA = isDarkMode
    ? '#2D292F'
    : mode === 'chamber'
    ? studioTheme.bandLightHex
    : '#F2EDE3';
  const bandColorB = isDarkMode
    ? '#231F25'
    : mode === 'chamber'
    ? studioTheme.bandDarkHex
    : '#DFD7CA';
  const floorTint = isDarkMode ? '#353136' : studioTheme.floorHex;

  return (
    <>
      <color attach="background" args={[backdropBg]} />
      <fogExp2 attach="fog" args={[backdropBg, mode === 'chamber' ? 0.011 : 0.013]} />

      <hemisphereLight
        args={[
          isDarkMode ? '#8DA0C2' : '#FFFBF2',
          isDarkMode ? '#29221E' : '#CBBAA8',
          lighting.hemiIntensity * 0.98,
        ]}
      />
      <directionalLight
        position={[7, 13, 8]}
        color={lighting.sunColor}
        intensity={lighting.sunLightIntensity * 0.92}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-7, 8, -4]} color={lighting.fillRimColor} intensity={0.46} />
      <pointLight
        position={[0, 4.8, 1.5]}
        color="#FFE9C7"
        intensity={1.55}
        distance={18}
        decay={1.7}
      />

      {/* Curved Striped Architectural Cyclorama Studio Wall & Pergola Skylight Ribs */}
      <group raycast={() => null}>
        {cycloramaBands.map(({ geo, isEven }, idx) => (
          <mesh key={`studio-cyclorama-band-${idx}`} geometry={geo} receiveShadow>
            <meshStandardMaterial
              map={dappledPbr.map}
              normalMap={isSoftwareGl ? undefined : dappledPbr.normalMap}
              normalScale={NORMAL_SCALE_SOFT}
              color={isEven ? bandColorA : bandColorB}
              roughness={0.82}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}

        {/* Overhead Architectural Skylight Louver Fins Casting Diagonal Gallery Sunbeams */}
        {[-6.5, -3.8, -1.1, 1.6, 4.3, 7.0].map((lx, idx) => (
          <mesh
            key={`studio-louver-fin-${idx}`}
            position={[lx, 7.8, -4.4]}
            rotation={[0.18, 0.22, -0.32]}
            castShadow={!isSoftwareGl}
          >
            <boxGeometry args={[0.16, 0.72, 10.5]} />
            <meshStandardMaterial color="#DFD6C5" roughness={0.78} />
          </mesh>
        ))}

        {/* Diagonal Sunlit Architectural Louver Beams */}
        {[-5.2, 0.2, 5.4].map((bx, idx) => (
          <VolumetricLightShaft
            key={`studio-louver-shaft-${idx}`}
            position={[bx, 3.6, -4.6]}
            rotation={[0.28, 0, -0.34]}
            topRadius={0.55}
            bottomRadius={1.55}
            height={7.4}
            color="#FFF5E2"
            opacity={isDarkMode ? 0.05 : 0.13}
          />
        ))}
      </group>

      {/* Honed Warm Limestone Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]} receiveShadow>
        <circleGeometry args={[14, isSoftwareGl ? 32 : 56]} />
        <meshPhysicalMaterial
          map={marbleFloorPbr.map}
          normalMap={isSoftwareGl ? undefined : marbleFloorPbr.normalMap}
          normalScale={NORMAL_SCALE_SOFT}
          roughnessMap={marbleFloorPbr.roughnessMap}
          color={floorTint}
          roughness={0.32}
          clearcoat={isSoftwareGl ? 0 : 0.48}
          clearcoatRoughness={0.18}
        />
      </mesh>

      <InteriorAmberMotes
        count={42}
        spreadX={10}
        spreadZ={8}
        maxHeight={5.2}
        color="#FFE5BA"
        reducedMotion={reducedMotion}
        paused={paused}
      />

      <MistFloorVeil
        fogColor={backdropBg}
        mistTex={softMistTex}
        baseY={0.1}
        spread={28}
        density={mode === 'chamber' ? 0.36 : 0.56}
      />

      <InteriorDriftingLeaves
        count={22}
        radius={6.4}
        maxHeight={5.0}
        tint="#B89B7E"
        reducedMotion={reducedMotion}
        paused={paused}
      />

      {mode === 'amphitheatre' ? (
        <group>
          <KineticExhibitHalo
            position={[-4.05, 2.35, -3.55]}
            scale={0.58}
            reducedMotion={reducedMotion}
            paused={paused}
          />
          {/* Minimalist Sandstone Curatorial Plate Stele in Background Left */}
          <group position={[-4.05, 2.15, -3.6]} rotation={[0, 0.28, 0]}>
            <mesh castShadow={!isSoftwareGl} receiveShadow>
              <boxGeometry args={[2.55, 4.3, 0.55]} />
              <meshStandardMaterial
                map={dappledPbr.map}
                color="#EFEBE1"
                roughness={0.78}
              />
            </mesh>
            <mesh position={[0, 0.15, 0.29]}>
              <boxGeometry args={[1.66, 2.02, 0.04]} />
              <meshStandardMaterial color="#B58E52" metalness={0.56} roughness={0.36} />
            </mesh>
            <AnimatedRelicReliefPlate
              texture={primaryTex}
              width={1.5}
              height={1.84}
              position={[0, 0.15, 0.325]}
              isActive
              reducedMotion={reducedMotion}
              paused={paused}
              phaseOffset={0.3}
              onClick={
                heroArt
                  ? (e) => {
                      e.stopPropagation();
                      onSelectArtefact(heroArt);
                      onInspect360(heroArt);
                    }
                  : undefined
              }
              onPointerOver={
                heroArt
                  ? (e) => {
                      e.stopPropagation();
                      document.body.style.cursor = 'pointer';
                      onHoverLabel?.(`${heroArt.name} · Inspect 360°`);
                    }
                  : undefined
              }
              onPointerOut={() => {
                document.body.style.cursor = '';
                onHoverLabel?.(null);
              }}
            />
          </group>

          {/* Staggered Foreground & Midground Cream + Terracotta Pedestals With Open Silhouettes */}
          {displayArtefacts.map((art, idx) => {
            const slot = hallArtefactSlots[idx] ?? hallArtefactSlots[0];
            const isSelected = heroArt?.id === art.id;
            return (
              <ArtefactPlinth
                key={`hall-art-${art.id}`}
                artefact={art}
                position={slot.pos}
                rotationY={-0.15 + idx * 0.14}
                scaleFactor={slot.scale}
                variant={slot.variant}
                plinthColor={slot.plinthColor}
                isHighlighted={isSelected}
                minimalVitrine
                wireframe={wireframe}
                evidenceLayerMode={evidenceLayerMode}
                isSoftwareGl={isSoftwareGl}
                reducedMotion={reducedMotion}
                stoneTex={dappledPbr.map}
                pbrMaps={dappledPbr}
                shadowTex={shadowTex}
                onSelect={() => {
                  onSelectArtefact(art);
                  onInspect360(art);
                }}
                onHoverLabel={onHoverLabel}
              />
            );
          })}
        </group>
      ) : (
        /* Uncluttered Single-Object 360° Conservation Pedestal Stage */
        heroArt && (
          <group>
            <ArtefactPlinth
              artefact={heroArt}
              position={[0, 0, 0]}
              rotationY={0.22}
              scaleFactor={chamberFocus === 'relic' ? 1.24 : 1.15}
              variant="hexagon"
              plinthColor={studioTheme.pedestalHex}
              isHighlighted
              minimalVitrine
              wireframe={wireframe}
              evidenceLayerMode={evidenceLayerMode}
              explodeSpread={explodeSpread}
              isSoftwareGl={isSoftwareGl}
              reducedMotion={reducedMotion}
              stoneTex={dappledPbr.map}
              pbrMaps={dappledPbr}
              shadowTex={shadowTex}
              onSelect={() => onToggleChamberFocus?.()}
              onHoverLabel={onHoverLabel}
            />

            <ActiveGallerySpotlight targetPosition={[0, 1.05, 0]} lighting={lighting} />
          </group>
        )
      )}

      {/* Grounded Curved-Wall Return Doorways inside Gallery Hall & 360° Chamber */}
      <MuseumInteractiveDoorway
        position={[-8.22, 0.02, -7.06]}
        rotationY={0.667}
        eyebrow={mode === 'chamber' ? 'Chamber Return Door' : 'West Sanctuary Door'}
        label={mode === 'chamber' ? 'Back to Gallery Hall' : 'Return to Main Rotunda'}
        subtitle={mode === 'chamber' ? 'Exhibition Vault Floor' : 'Helical Galleries & Wings'}
        variant={mode === 'chamber' ? 'chamber' : 'rotunda'}
        scale={0.98}
        isSoftwareGl={isSoftwareGl}
        onActivate={() =>
          onDoorwayGlide
            ? onDoorwayGlide(
                mode === 'chamber' ? 'amphitheatre' : 'rotunda',
                [-8.22, 0.02, -7.06],
                0.667
              )
            : mode === 'chamber'
            ? (onReturnFromChamber ?? onReturnToRotunda)?.()
            : onReturnToRotunda?.()
        }
        onHover={onHoverLabel}
      />
      <MuseumInteractiveDoorway
        position={[8.22, 0.02, -7.06]}
        rotationY={-0.667}
        eyebrow={mode === 'chamber' ? 'Sanctuary Door' : 'East Vestibule Door'}
        label={mode === 'chamber' ? 'Return to Main Rotunda' : 'WWI Battles Vestibule'}
        subtitle={mode === 'chamber' ? 'Central Courtyard & Wings' : '1914–1918 Campaign Archways'}
        variant={mode === 'chamber' ? 'rotunda' : 'vestibule'}
        scale={0.98}
        isSoftwareGl={isSoftwareGl}
        onActivate={() =>
          onDoorwayGlide
            ? onDoorwayGlide(
                mode === 'chamber' ? 'rotunda' : 'vestibule_ww1',
                [8.22, 0.02, -7.06],
                -0.667
              )
            : mode === 'chamber'
            ? onReturnToRotunda?.()
            : onExitToExterior?.()
        }
        onHover={onHoverLabel}
      />
    </>
  );
}

/**
 * Grounded classical perimeter return wings (East Artefacts & Relics Hall Entrance Pavilion
 * and symmetrical West Cloister Return Pavilion), low curved forecourt balustrades, and
 * ceremonial South Arrival Causeway Bridge so the Rotunda courtyard reads as complete,
 * authentic limestone museum architecture from every zoomed-out and orbited angle.
 */
function RotundaPerimeterWingsAndCauseway({
  ashlarPbr,
  travertinePbr,
  flutedCeramicPbr,
  glowIntensity,
  isSoftwareGl,
  onEnterRelicsHall,
  onHoverLabel,
}: {
  ashlarPbr: PbrMaterialMaps;
  travertinePbr: PbrMaterialMaps;
  flutedCeramicPbr: PbrMaterialMaps;
  glowIntensity: number;
  isSoftwareGl: boolean;
  onEnterRelicsHall: (doorPos: [number, number, number], doorRotY: number) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const [hovered, setHovered] = useState(false);

  const plaqueTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 176;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1B1611';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#CFA968';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
      ctx.fillStyle = '#D8B575';
      ctx.font = '700 21px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EAST WING · EXHIBITION HALL', canvas.width / 2, 54);
      ctx.fillStyle = '#FAF5EC';
      ctx.font = '600 40px Georgia, serif';
      ctx.fillText('Artefacts & Relics Hall', canvas.width / 2, 114);
      ctx.fillStyle = '#C9BDA8';
      ctx.font = '500 18px system-ui, -apple-system, sans-serif';
      ctx.fillText('Original Relics & Conservation Vault', canvas.width / 2, 150);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, []);

  const {
    eastBalustradeBaseGeo,
    eastBalustradeWallGeo,
    westBalustradeBaseGeo,
    westBalustradeWallGeo,
    eastConnectorGeo,
    westConnectorGeo,
  } = useMemo(() => {
    const segs = isSoftwareGl ? 18 : 32;
    const makeArc = (
      worldStart: number,
      worldEnd: number,
      rIn: number,
      rOut: number,
      depth: number
    ) => {
      // shapeAngle = -worldAngle after rotateX(-PI/2)
      const sA = -worldEnd;
      const eA = -worldStart;
      const shape = new THREE.Shape();
      shape.absarc(0, 0, rOut, sA, eA, false);
      shape.absarc(0, 0, rIn, eA, sA, true);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: segs,
      });
      geo.rotateX(-Math.PI / 2);
      const pos = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');
      if (pos && uv && uv.array instanceof Float32Array) {
        normalizeCylindricalArcGeometryUVs(pos.array, uv.array, {
          metersPerTileU: 2.6,
          metersPerTileV: 1.4,
        });
        uv.needsUpdate = true;
      }
      return geo;
    };

    return {
      eastBalustradeBaseGeo: makeArc(Math.PI * 0.135, Math.PI * 0.365, 11.72, 12.22, 0.34),
      eastBalustradeWallGeo: makeArc(Math.PI * 0.145, Math.PI * 0.355, 11.82, 12.14, 0.62),
      westBalustradeBaseGeo: makeArc(Math.PI * 0.635, Math.PI * 0.865, 11.72, 12.22, 0.34),
      westBalustradeWallGeo: makeArc(Math.PI * 0.645, Math.PI * 0.855, 11.82, 12.14, 0.62),
      eastConnectorGeo: makeArc(-Math.PI * 0.055, Math.PI * 0.035, 10.62, 12.55, 4.72),
      westConnectorGeo: makeArc(Math.PI * 0.965, Math.PI * 1.055, 10.62, 12.55, 4.72),
    };
  }, [isSoftwareGl]);

  useEffect(() => {
    return () => {
      plaqueTex.dispose();
      eastBalustradeBaseGeo.dispose();
      eastBalustradeWallGeo.dispose();
      westBalustradeBaseGeo.dispose();
      westBalustradeWallGeo.dispose();
      eastConnectorGeo.dispose();
      westConnectorGeo.dispose();
    };
  }, [
    plaqueTex,
    eastBalustradeBaseGeo,
    eastBalustradeWallGeo,
    westBalustradeBaseGeo,
    westBalustradeWallGeo,
    eastConnectorGeo,
    westConnectorGeo,
  ]);

  const eastAng = Math.PI * 0.068;
  const westAng = Math.PI - eastAng;
  const pavR = 11.15;
  const eastPos: [number, number, number] = [Math.cos(eastAng) * pavR, 0, Math.sin(eastAng) * pavR];
  const westPos: [number, number, number] = [Math.cos(westAng) * pavR, 0, Math.sin(westAng) * pavR];
  const eastRotY = -eastAng - Math.PI / 2;
  const westRotY = -westAng - Math.PI / 2;

  const pierAngles = [
    Math.PI * 0.145,
    Math.PI * 0.255,
    Math.PI * 0.365,
    Math.PI * 0.635,
    Math.PI * 0.745,
    Math.PI * 0.855,
  ];

  const renderWingShell = (isEntrance: boolean) => (
    <>
      {/* Submerged bluestone foundation podium bridging courtyard mosaic flush over basin rim */}
      <mesh position={[0, -0.14, -0.25]} receiveShadow>
        <boxGeometry args={[4.48, 0.42, 3.05]} />
        <meshStandardMaterial color="#3E4043" roughness={0.82} metalness={0.06} />
      </mesh>
      {/* Solid ashlar limestone flanking walls & full finished rear wall */}
      <mesh position={[-1.66, 2.28, -0.35]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[0.96, 4.46, 2.48]} />
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color="#DDD4C3"
          roughness={0.72}
        />
      </mesh>
      <mesh position={[1.66, 2.28, -0.35]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[0.96, 4.46, 2.48]} />
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color="#DDD4C3"
          roughness={0.72}
        />
      </mesh>
      <mesh position={[0, 2.28, -1.32]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[4.28, 4.46, 0.56]} />
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color="#CFC6B5"
          roughness={0.76}
        />
      </mesh>
      {/* Upper ashlar spandrel header, classical cornice & dark bronze hipped roof cap */}
      <mesh position={[0, 3.92, -0.35]} receiveShadow>
        <boxGeometry args={[4.28, 1.18, 2.48]} />
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color="#DDD4C3"
          roughness={0.72}
        />
      </mesh>
      <mesh position={[0, 4.62, -0.32]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[4.66, 0.34, 2.86]} />
        <meshStandardMaterial map={travertinePbr.map} color="#E6DFD2" roughness={0.62} />
      </mesh>
      <mesh position={[0, 4.92, -0.32]} receiveShadow>
        <boxGeometry args={[4.44, 0.28, 2.64]} />
        <meshPhysicalMaterial color="#312B25" metalness={0.72} roughness={0.36} />
      </mesh>
      {/* Grounded fluted ceramic dado sleeves flanking entrance opening */}
      {[-1.56, 1.56].map((dx, dIdx) => (
        <group key={`wing-dado-${dIdx}`} position={[dx, 0, 0.72]}>
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <boxGeometry args={[1.08, 0.28, 0.62]} />
            <meshStandardMaterial color="#46484B" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow={!isSoftwareGl} receiveShadow>
            <boxGeometry args={[1.0, 1.0, 0.56]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr.map}
              normalMap={isSoftwareGl ? undefined : flutedCeramicPbr.normalMap}
              roughnessMap={flutedCeramicPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.34}
              clearcoat={0.45}
            />
          </mesh>
          <mesh position={[0, 1.32, 0]}>
            <boxGeometry args={[1.1, 0.1, 0.64]} />
            <meshStandardMaterial color="#EAE3D6" roughness={0.64} />
          </mesh>
        </group>
      ))}
      {/* Entry threshold steps joining seamlessly onto the circular mosaic floor */}
      {[0, 1].map((sIdx) => (
        <mesh key={`wing-step-${sIdx}`} position={[0, 0.08 + sIdx * 0.12, 0.96 - sIdx * 0.34]} receiveShadow>
          <boxGeometry args={[2.52, 0.16, 0.42]} />
          <meshStandardMaterial map={travertinePbr.map} color="#D8CFC0" roughness={0.68} />
        </mesh>
      ))}

      {isEntrance ? (
        <>
          {/* Recessed museum foyer with subtle warm illumination */}
          <mesh position={[0, 1.85, -0.96]}>
            <boxGeometry args={[2.32, 3.1, 0.18]} />
            <meshStandardMaterial
              color="#635140"
              emissive="#A66D36"
              emissiveIntensity={(hovered ? 0.36 : 0.2) + glowIntensity * 0.18}
              roughness={0.76}
            />
          </mesh>
          <mesh position={[0, 3.04, -0.45]}>
            <boxGeometry args={[2.16, 0.06, 0.16]} />
            <meshStandardMaterial
              color="#FFF6E2"
              emissive="#FFD898"
              emissiveIntensity={0.85 + glowIntensity * 0.65}
              roughness={0.2}
            />
          </mesh>
          {/* Patinated dark bronze door frame, arched fanlight transom & radial mullions */}
          <mesh position={[0, 2.38, 0.64]}>
            <boxGeometry args={[2.46, 0.1, 0.14]} />
            <meshPhysicalMaterial color="#231E19" metalness={0.78} roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.38, 0.66]}>
            <torusGeometry args={[1.14, 0.045, 8, 24, Math.PI]} />
            <meshPhysicalMaterial color="#231E19" metalness={0.78} roughness={0.3} />
          </mesh>
          {[-0.55, 0, 0.55].map((ang, rIdx) => (
            <mesh
              key={`pav-spoke-${rIdx}`}
              position={[Math.sin(ang) * 0.54, 2.38 + Math.cos(ang) * 0.54, 0.66]}
              rotation={[0, 0, -ang]}
            >
              <boxGeometry args={[0.04, 1.06, 0.07]} />
              <meshPhysicalMaterial color="#231E19" metalness={0.78} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, 2.38, 0.62]}>
            <circleGeometry args={[1.14, 24, 0, Math.PI]} />
            <meshPhysicalMaterial
              color="#2D3E4B"
              emissive="#FFD085"
              emissiveIntensity={0.1 + glowIntensity * 0.08}
              transparent
              opacity={0.3}
              roughness={0.08}
              depthWrite={false}
            />
          </mesh>
          {/* Half-open glazed bronze double doors with brass pull handles */}
          {[-0.74, 0.74].map((doorX, dIdx) => (
            <group
              key={`pav-door-${dIdx}`}
              position={[doorX, 1.24, 0.46]}
              rotation={[0, dIdx === 0 ? (hovered ? 0.68 : 0.44) : hovered ? -0.68 : -0.44, 0]}
            >
              <mesh>
                <boxGeometry args={[0.74, 2.26, 0.06]} />
                <meshPhysicalMaterial color="#241F1A" metalness={0.76} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.14, 0.036]}>
                <planeGeometry args={[0.52, 1.56]} />
                <meshPhysicalMaterial
                  color="#394B57"
                  emissive="#FFD38E"
                  emissiveIntensity={0.08 + glowIntensity * 0.1}
                  transparent
                  opacity={0.32}
                  roughness={0.08}
                />
              </mesh>
              <mesh position={[dIdx === 0 ? 0.28 : -0.28, -0.06, 0.055]}>
                <cylinderGeometry args={[0.016, 0.016, 0.42, 10]} />
                <meshPhysicalMaterial color="#D5B06B" metalness={0.88} roughness={0.22} />
              </mesh>
            </group>
          ))}
          {/* Brass-framed directional entablature plaque */}
          <mesh position={[0, 3.92, 0.91]}>
            <planeGeometry args={[2.72, 0.62]} />
            <meshStandardMaterial
              map={plaqueTex}
              roughness={0.36}
              metalness={0.14}
              emissive={hovered ? '#E2BD75' : '#2C2318'}
              emissiveIntensity={hovered ? 0.28 : 0.08}
            />
          </mesh>
          {/* Pointer collider for entering the Artefacts & Relics Hall */}
          <mesh
            position={[0, 1.85, 0.78]}
            onClick={(e) => {
              e.stopPropagation();
              onEnterRelicsHall(eastPos, eastRotY);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = 'pointer';
              onHoverLabel?.('East Wing · Enter Artefacts & Relics Hall');
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setHovered(false);
              document.body.style.cursor = '';
              onHoverLabel?.(null);
            }}
          >
            <planeGeometry args={[3.2, 3.8]} />
            <meshBasicMaterial transparent opacity={0.01} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </>
      ) : (
        /* Symmetrical West Cloister Blind Arch Niche with Framed Commemorative Bronze Tablet */
        <group position={[0, 0, 0.22]}>
          <mesh position={[0, 1.85, -0.54]} receiveShadow>
            <boxGeometry args={[2.32, 3.05, 0.36]} />
            <meshStandardMaterial map={ashlarPbr.map} color="#C7BFAE" roughness={0.78} />
          </mesh>
          <mesh position={[0, 2.02, -0.3]}>
            <boxGeometry args={[1.42, 2.1, 0.08]} />
            <meshPhysicalMaterial color="#9E7C48" metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh position={[0, 2.02, -0.25]}>
            <boxGeometry args={[1.24, 1.9, 0.06]} />
            <meshPhysicalMaterial color="#514233" metalness={0.7} roughness={0.38} />
          </mesh>
          <mesh position={[0, 1.05, -0.2]}>
            <boxGeometry args={[1.38, 0.06, 0.1]} />
            <meshStandardMaterial
              color="#FFF4DD"
              emissive="#FFD086"
              emissiveIntensity={0.42 + glowIntensity * 0.52}
              roughness={0.25}
            />
          </mesh>
        </group>
      )}
    </>
  );

  return (
    <group>
      {/* Solid curved masonry connector wing walls tying the arcade ends cleanly into both pavilions */}
      <mesh geometry={eastConnectorGeo} position={[0, 0, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color="#D8CFC0"
          roughness={0.74}
        />
      </mesh>
      <mesh geometry={westConnectorGeo} position={[0, 0, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          color="#D8CFC0"
          roughness={0.74}
        />
      </mesh>

      {/* East Artefacts & Relics Hall Entrance Pavilion (grounded onto courtyard rim & basin) */}
      <group position={eastPos} rotation={[0, eastRotY, 0]}>
        {renderWingShell(true)}
      </group>

      {/* Symmetrical West Cloister Return Pavilion */}
      <group position={westPos} rotation={[0, westRotY, 0]}>
        {renderWingShell(false)}
      </group>

      {/* Low Curved Travertine Forecourt Balustrades Framing East & West Reflecting Basin Margins */}
      <group raycast={() => null}>
        {[eastBalustradeBaseGeo, westBalustradeBaseGeo].map((geo, bIdx) => (
          <mesh key={`bal-base-${bIdx}`} geometry={geo} position={[0, -0.05, 0]} receiveShadow>
            <meshStandardMaterial color="#3F4144" roughness={0.82} metalness={0.06} />
          </mesh>
        ))}
        {[eastBalustradeWallGeo, westBalustradeWallGeo].map((geo, wIdx) => (
          <mesh key={`bal-wall-${wIdx}`} geometry={geo} position={[0, 0.28, 0]} receiveShadow castShadow={!isSoftwareGl}>
            <meshStandardMaterial
              map={ashlarPbr.map}
              color="#DDD4C3"
              roughness={0.72}
            />
          </mesh>
        ))}
        {pierAngles.map((ang, pIdx) => {
          const r = 11.98;
          return (
            <group
              key={`bal-pier-${pIdx}`}
              position={[Math.cos(ang) * r, 0, Math.sin(ang) * r]}
              rotation={[0, -ang - Math.PI / 2, 0]}
            >
              <mesh position={[0, 0.56, 0]} castShadow={!isSoftwareGl} receiveShadow>
                <boxGeometry args={[0.72, 1.12, 0.66]} />
                <meshStandardMaterial map={travertinePbr.map} color="#E6DFD2" roughness={0.66} />
              </mesh>
              <mesh position={[0, 1.16, 0]}>
                <boxGeometry args={[0.84, 0.1, 0.78]} />
                <meshPhysicalMaterial color="#302A24" metalness={0.72} roughness={0.34} />
              </mesh>
              <mesh position={[0, 1.24, 0]}>
                <boxGeometry args={[0.24, 0.08, 0.24]} />
                <meshStandardMaterial
                  color="#FFF4DD"
                  emissive="#FFD086"
                  emissiveIntensity={0.48 + glowIntensity * 0.68}
                  roughness={0.26}
                />
              </mesh>
            </group>
          );
        })}

        {/* Ceremonial South Arrival Bridge Causeway Spanning Reflecting Pool + Travertine Entry Apron */}
        <group position={[0, 0, 14.35]}>
          {/* Main honed limestone bridge deck flush with courtyard floor (y=0) */}
          <mesh position={[0, -0.11, 0]} receiveShadow>
            <boxGeometry args={[7.4, 0.22, 5.9]} />
            <meshStandardMaterial map={travertinePbr.map} color="#DFD8CA" roughness={0.72} />
          </mesh>
          {/* Solid submerged bluestone bridge piers anchoring the causeway into the basin bed */}
          {[-2.85, 0, 2.85].map((px, pIdx) => (
            <mesh key={`causeway-pier-${pIdx}`} position={[px, -0.34, 0]} receiveShadow>
              <boxGeometry args={[0.76, 0.48, 5.65]} />
              <meshStandardMaterial color="#3C3E41" roughness={0.84} />
            </mesh>
          ))}
          {/* Low flared stone cheek walls & bronze coping framing the ceremonial approach */}
          {[-3.52, 3.52].map((cx, cIdx) => (
            <group key={`causeway-cheek-${cIdx}`} position={[cx, 0, 0]}>
              <mesh position={[0, 0.34, 0]} castShadow={!isSoftwareGl} receiveShadow>
                <boxGeometry args={[0.46, 0.68, 5.8]} />
                <meshStandardMaterial map={ashlarPbr.map} color="#DCD3C2" roughness={0.72} />
              </mesh>
              <mesh position={[0, 0.72, 0]}>
                <boxGeometry args={[0.54, 0.08, 5.92]} />
                <meshPhysicalMaterial color="#2E2923" metalness={0.74} roughness={0.34} />
              </mesh>
            </group>
          ))}
          {/* Broad travertine arrival apron tying the south bridge cleanly onto the forested grounds */}
          <mesh position={[0, -0.18, 4.9]} receiveShadow>
            <boxGeometry args={[12.8, 0.16, 4.4]} />
            <meshStandardMaterial map={travertinePbr.map} color="#D8D0C1" roughness={0.78} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

const DEFAULT_ROTUNDA_GALLERY: MuseumGallery = {
  id: 'gal-01',
  number: '01',
  title: 'The World Before War — 1914',
  periodLabel: '1900–1914',
  architecturalMood: 'Honed Limestone & Carrara Marble Rotunda — Classical Memorial Sanctuary',
  wallColorHex: '#EFEAE0',
  accentHex: '#9E7E53',
  summary: 'European empires, alliance treaties, industrial modernity, and the Sarajevo crisis.',
  curatorialStatement: '',
  artefactIds: ['art-dispatch-folio'],
  relatedEventIds: [],
};

export function RotundaArchitecture({
  viewMode = 'rotunda',
  gallery = DEFAULT_ROTUNDA_GALLERY,
  showCenterCompass = false,
  showSpiralWallBands = false,
  showHelicalWalkway = false,
  showOnlyThreeGateways = false,
  activeGatewayMode,
  isSoftwareGl,
  reducedMotion = false,
  atmosphere,
  lightingPreset = 'daylight',
  onNavigatePortal,
  onEnterWingMode,
  onDoorwayGlide,
  onOpenWing,
  onHoverLabel,
}: {
  viewMode?: SpatialViewMode;
  gallery?: MuseumGallery;
  showCenterCompass?: boolean;
  showSpiralWallBands?: boolean;
  showHelicalWalkway?: boolean;
  showOnlyThreeGateways?: boolean;
  activeGatewayMode?: SpatialViewMode;
  isSoftwareGl: boolean;
  reducedMotion?: boolean;
  atmosphere?: ComputedAtmosphereLighting;
  lightingPreset?: LightingPreset;
  onNavigatePortal?: (route: string) => void;
  onEnterWingMode?: (mode: SpatialViewMode) => void;
  onDoorwayGlide?: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number
  ) => void;
  onOpenWing?: (wing: MuseumWingId) => void;
  onToggleDossier?: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const lighting = useMemo(
    () => atmosphere ?? computeAtmosphereLighting(getAtmosphereDefaults(lightingPreset)),
    [atmosphere, lightingPreset]
  );

  const { gl } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const pbrSize = isSoftwareGl ? 96 : 192;
  const floorTex = useMemo(() => createRotundaFloorTexture(maxAniso, isSoftwareGl), [maxAniso, isSoftwareGl]);
  const rotundaMosaicPbr = useMemo(
    () => createRotundaCeramicMosaicPbrMaps(maxAniso, isSoftwareGl ? 256 : 384),
    [maxAniso, isSoftwareGl]
  );
  const flutedCeramicPbr = useMemo(
    () =>
      createCeramicTilePbrMaps({
        tileHex: '#E5DDD0',
        mortarHex: '#CFC7B8',
        glazeAccentHex: '#F3EFE6',
        cols: 12,
        rows: 1,
        bondOffset: 0,
        fluteCount: 8,
        mortarWidth: 0.012,
        bevelWidth: 0.06,
        normalStrength: 3.1,
        glazeRoughness: 0.28,
        repeat: [2, 1],
        size: pbrSize,
        seed: 1920,
        maxAnisotropy: maxAniso,
      }),
    [maxAniso, pbrSize]
  );
  const stoneTex = useMemo(() => createStoneTexture(maxAniso), [maxAniso]);
  const darkMarbleTex = useMemo(() => createDarkMarbleTexture(maxAniso), [maxAniso]);
  const earthTex = useMemo(() => createTerracottaEarthTexture(maxAniso), [maxAniso]);
  const barkTex = useMemo(() => createBaobabBarkTexture(maxAniso), [maxAniso]);
  const bumpTex = useMemo(() => createArchitecturalBumpTexture(maxAniso), [maxAniso]);
  const travertinePbr = useMemo(
    () =>
      createPbrArchitecturalSurfaceMaps({
        baseHex: '#EFEBE1',
        secondaryHex: '#DFD8CA',
        veinRgba: 'rgba(148, 138, 124, 0.16)',
        dappledShadow: false,
        veinStrength: 0.75,
        normalStrength: 2.0,
        baseRoughness: 0.68,
        roughnessVariance: 0.14,
        repeat: [3, 3],
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: 1918,
      }),
    [maxAniso, pbrSize]
  );
  const ashlarPbr = useMemo(
    () =>
      createAshlarLimestonePbrMaps({
        stoneHex: '#DBD2C2',
        jointHex: '#403C36',
        cols: 4,
        rows: 5,
        bondOffset: 0.5,
        repeat: [1, 1],
        size: pbrSize,
        seed: 1918,
        maxAnisotropy: maxAniso,
      }),
    [maxAniso, pbrSize]
  );
  const teakWoodPbr = useMemo(
    () =>
      createTeakWoodPbrMaps({
        planksAcrossV: 4,
        buttJointsAcrossU: 3,
        repeat: [12, 1],
        size: pbrSize,
        seed: 1927,
        maxAnisotropy: maxAniso,
      }),
    [maxAniso, pbrSize]
  );
  const teakJoineryPbr = useMemo(
    () =>
      createTeakWoodPbrMaps({
        planksAcrossV: 4,
        buttJointsAcrossU: 2,
        repeat: [2, 1],
        size: pbrSize,
        seed: 1929,
        maxAnisotropy: maxAniso,
      }),
    [maxAniso, pbrSize]
  );
  const activeBumpTex = bumpTex;

  const balusterRef = useRef<THREE.InstancedMesh | null>(null);

  const {
    hillsideGeo,
    arcadeEntablatureGeo,
    arcadeCopingGeo,
    arcadeRearWallGeo,
    courtyardCurbGeo,
    deckGeo,
    handrailGeo,
    midRailGeo,
    balusterMatrices,
    amphitheatreStepGeos,
  } = useMemo(() => {
    const hGeo = buildHillsideTerrainGeometry(isSoftwareGl);
    const segs = isSoftwareGl ? 32 : 56;

    const makeArcadeArc = (rIn: number, rOut: number, depth: number, bevel = false) => {
      const shapeStartA = Math.PI * 0.03;
      const shapeEndA = Math.PI * 0.97;
      const shape = new THREE.Shape();
      shape.absarc(0, 0, rOut, shapeStartA, shapeEndA, false);
      shape.absarc(0, 0, rIn, shapeEndA, shapeStartA, true);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: bevel,
        bevelThickness: bevel ? 0.025 : 0,
        bevelSize: bevel ? 0.025 : 0,
        bevelSegments: 1,
        curveSegments: segs,
      });
      geo.rotateX(-Math.PI / 2);
      const pos = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');
      if (pos && uv && uv.array instanceof Float32Array) {
        normalizeCylindricalArcGeometryUVs(pos.array, uv.array, {
          metersPerTileU: 2.8,
          metersPerTileV: 1.4,
        });
        uv.needsUpdate = true;
      }
      return geo;
    };

    const entabGeo = makeArcadeArc(10.18, 12.15, 0.42, true);
    const copingGeo = makeArcadeArc(10.12, 12.22, 0.09, false);
    const rearWallGeo = makeArcadeArc(12.14, 12.68, 4.74, false);

    // Full 360° Belgian bluestone perimeter curb framing the mosaic plaza against the water basin
    const curbShape = new THREE.Shape();
    curbShape.absarc(0, 0, 12.12, 0, Math.PI * 2, false);
    curbShape.absarc(0, 0, 11.72, Math.PI * 2, 0, true);
    curbShape.closePath();
    const cCurbGeo = new THREE.ExtrudeGeometry(curbShape, {
      depth: 0.14,
      bevelEnabled: false,
      curveSegments: segs,
    });
    cCurbGeo.rotateX(-Math.PI / 2);

    // 7 Rising Concentric Travertine Amphitheatre Bowl Steps seated cleanly behind the portal arcade (r=12.85..16.35)
    const stepGeos = Array.from({ length: 7 }, (_, step) => {
      const innerR = 12.85 + step * 0.5;
      const outerR = innerR + 0.54;
      const shapeStartA = -Math.PI * 0.04;
      const shapeEndA = Math.PI * 1.04;
      const shape = new THREE.Shape();
      shape.absarc(0, 0, outerR, shapeStartA, shapeEndA, false);
      shape.absarc(0, 0, innerR, shapeEndA, shapeStartA, true);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.48 + step * 0.39,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 1,
        curveSegments: isSoftwareGl ? 32 : 48,
      });
      geo.rotateX(-Math.PI / 2);
      const pos = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');
      if (pos && uv && uv.array instanceof Float32Array) {
        normalizeCylindricalArcGeometryUVs(pos.array, uv.array, {
          metersPerTileU: 2.8,
          metersPerTileV: 1.4,
        });
        uv.needsUpdate = true;
      }
      return geo;
    });

    const helical = buildHelicalRampGeometries();
    return {
      hillsideGeo: hGeo,
      arcadeEntablatureGeo: entabGeo,
      arcadeCopingGeo: copingGeo,
      arcadeRearWallGeo: rearWallGeo,
      courtyardCurbGeo: cCurbGeo,
      amphitheatreStepGeos: stepGeos,
      ...helical,
    };
  }, [isSoftwareGl]);

  const arcadePilasterAngles = useMemo(() => {
    const midpoints: number[] = [-Math.PI * 0.955];
    for (let i = 0; i < PORTAL_DEFS.length - 1; i++) {
      midpoints.push((PORTAL_DEFS[i].angle + PORTAL_DEFS[i + 1].angle) * 0.5);
    }
    midpoints.push(-Math.PI * 0.045);
    return midpoints;
  }, []);

  useEffect(() => {
    if (balusterRef.current) {
      balusterMatrices.forEach((mat, idx) => {
        balusterRef.current!.setMatrixAt(idx, mat);
      });
      balusterRef.current.instanceMatrix.needsUpdate = true;
      balusterRef.current.computeBoundingSphere();
    }
  }, [balusterMatrices]);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      stoneTex.dispose();
      darkMarbleTex.dispose();
      earthTex.dispose();
      barkTex.dispose();
      bumpTex.dispose();
      travertinePbr.dispose();
      hillsideGeo.dispose();
      arcadeEntablatureGeo.dispose();
      arcadeCopingGeo.dispose();
      arcadeRearWallGeo.dispose();
      courtyardCurbGeo.dispose();
      deckGeo.dispose();
      handrailGeo.dispose();
      midRailGeo.dispose();
      amphitheatreStepGeos.forEach((g) => g.dispose());
    };
  }, [
    floorTex,
    stoneTex,
    darkMarbleTex,
    earthTex,
    barkTex,
    bumpTex,
    travertinePbr,
    hillsideGeo,
    arcadeEntablatureGeo,
    arcadeCopingGeo,
    arcadeRearWallGeo,
    courtyardCurbGeo,
    deckGeo,
    handrailGeo,
    midRailGeo,
    amphitheatreStepGeos,
  ]);

  void showOnlyThreeGateways;

  return (
    <>
      <SkyDome lighting={lighting} />
      <fogExp2 attach="fog" args={[lighting.fogColor, lighting.fogDensity]} />

      {/* Natural Solar & Sky Illumination — Warm Key vs Cool Skylight Rim Contrast */}
      <hemisphereLight
        args={[lighting.hemiSkyColor, lighting.hemiGroundColor, lighting.hemiIntensity]}
      />
      <directionalLight
        position={lighting.sunPosition}
        color={lighting.sunColor}
        intensity={lighting.sunLightIntensity}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={4}
        shadow-camera-far={62}
        shadow-camera-left={-15.5}
        shadow-camera-right={15.5}
        shadow-camera-top={15.5}
        shadow-camera-bottom={-15.5}
        shadow-radius={3}
        shadow-bias={-0.00035}
        shadow-normalBias={0.018}
      />
      <directionalLight
        position={[-14, 11, -10]}
        color={lighting.fillRimColor}
        intensity={lighting.fillRimIntensity}
      />
      <pointLight
        position={[0, 8.8, 0]}
        color={lighting.oculusBeamColor}
        intensity={lighting.oculusPointIntensity * 1.15}
        distance={22}
        decay={1.8}
      />

      {/* Undulating Forested Grounds & Multi-Tiered Woodland Canopy */}
      <mesh geometry={hillsideGeo} receiveShadow>
        <meshStandardMaterial
          map={earthTex}
          bumpMap={activeBumpTex}
          bumpScale={0.12}
          vertexColors
          color="#FFFFFF"
          roughness={0.94}
          metalness={0.01}
        />
      </mesh>
      <ValleyFloraAndBoulders barkTex={barkTex} lighting={lighting} isSoftwareGl={isSoftwareGl} />

      {/* Grounded Monumental Colonnade & Anchored Clerestory Pergola Crown */}
      <MuseumPerimeterColonnade
        stonePbr={travertinePbr}
        ashlarPbr={ashlarPbr}
        barkTex={barkTex}
        lighting={lighting}
        isSoftwareGl={isSoftwareGl}
      />

      {/* Reflecting Basin Margin */}
      <ReflectiveWaterBasin lighting={lighting} reducedMotion={reducedMotion} />

      {/* Sanctuary Honed Travertine, Limestone & Mineral Radial Mosaic Courtyard Plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[11.85, 64]} />
        <meshPhysicalMaterial
          map={rotundaMosaicPbr.map}
          normalMap={rotundaMosaicPbr.normalMap}
          normalScale={NORMAL_SCALE_MED}
          roughnessMap={rotundaMosaicPbr.roughnessMap}
          color="#FFFFFF"
          emissiveIntensity={0}
          roughness={0.78}
          metalness={0.03}
          clearcoat={isSoftwareGl ? 0 : 0.14}
          clearcoatRoughness={0.46}
        />
      </mesh>
      {/* Grounded Belgian Bluestone Basin Coping Ring Framing Courtyard Edge */}
      <mesh geometry={courtyardCurbGeo} position={[0, -0.09, 0]} receiveShadow>
        <meshPhysicalMaterial
          color="#383B40"
          roughness={0.48}
          metalness={0.14}
          clearcoat={isSoftwareGl ? 0 : 0.12}
          clearcoatRoughness={0.5}
        />
      </mesh>

      {/* Stepped 7-Tier Honed Ashlar Travertine Amphitheatre Bowl Behind the Portal Arcade */}
      {amphitheatreStepGeos.map((geo, step) => {
        const altTone = step % 2 === 0;
        const pbr = altTone ? ashlarPbr : travertinePbr;
        return (
          <mesh key={`amph-step-${step}`} geometry={geo} position={[0, 0, 0]} receiveShadow>
            <meshPhysicalMaterial
              map={pbr.map}
              normalMap={pbr.normalMap}
              normalScale={NORMAL_SCALE_SOFT}
              roughnessMap={pbr.roughnessMap}
              color={lighting.amphitheatreStepColor}
              roughness={altTone ? 0.56 : 0.66}
              clearcoat={altTone ? 0.12 : 0.06}
              clearcoatRoughness={0.26}
            />
          </mesh>
        );
      })}

      {/* Sculpted Terracotta Canyon Overhangs Framing Left & Right Horizons */}
      <CantileveredCanyonRocks
        stoneTex={travertinePbr.map}
        bumpTex={activeBumpTex}
        lighting={lighting}
        isSoftwareGl={isSoftwareGl}
      />

      {/* Unified Classical Courtyard Arcade Piers & Continuous Entablature Crown Linking All 6 Wing Portals */}
      <group raycast={() => null}>
        {arcadePilasterAngles.map((ang, idx) => {
          const isEndPier = idx === 0 || idx === arcadePilasterAngles.length - 1;
          const r = 11.25;
          const pierW = isEndPier ? 1.56 : 1.32;
          return (
            <group
              key={`arcade-pilaster-${idx}`}
              position={[Math.cos(ang) * r, 0, Math.sin(ang) * r]}
              rotation={[0, -ang - Math.PI / 2, 0]}
            >
              {/* Bluestone base plinth */}
              <mesh position={[0, 0.12, 0]} receiveShadow>
                <boxGeometry args={[pierW + 0.1, 0.24, 1.96]} />
                <meshStandardMaterial color="#46484B" roughness={0.82} />
              </mesh>
              {/* Fluted ceramic dado */}
              <mesh position={[0, 0.74, 0]} castShadow={!isSoftwareGl} receiveShadow>
                <boxGeometry args={[pierW + 0.04, 1.0, 1.9]} />
                <meshPhysicalMaterial
                  map={flutedCeramicPbr.map}
                  normalMap={isSoftwareGl ? undefined : flutedCeramicPbr.normalMap}
                  roughnessMap={flutedCeramicPbr.roughnessMap}
                  color="#FFFFFF"
                  roughness={0.34}
                  clearcoat={0.45}
                />
              </mesh>
              {/* Ashlar travertine pilaster pier body reaching up to entablature */}
              <mesh position={[0, 2.8, 0]} castShadow={!isSoftwareGl} receiveShadow>
                <boxGeometry args={[pierW, 3.12, 1.84]} />
                <meshStandardMaterial
                  map={ashlarPbr.map}
                  normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
                  color="#E1D8C7"
                  roughness={0.72}
                />
              </mesh>
              {/* Patinated brass-framed commemorative bronze tablet & subtle warm sconce uplight */}
              <mesh position={[0, 2.45, 0.93]}>
                <boxGeometry args={[pierW * 0.62, 1.22, 0.03]} />
                <meshPhysicalMaterial color="#9C7A46" metalness={0.84} roughness={0.26} />
              </mesh>
              <mesh position={[0, 2.45, 0.95]}>
                <boxGeometry args={[pierW * 0.5, 1.06, 0.03]} />
                <meshPhysicalMaterial color="#584938" metalness={0.72} roughness={0.36} />
              </mesh>
              {[-0.3, 0.3].map((ry, rIdx) => (
                <mesh key={`plaque-rule-${rIdx}`} position={[0, 2.45 + ry, 0.97]}>
                  <boxGeometry args={[pierW * 0.38, 0.025, 0.015]} />
                  <meshPhysicalMaterial color="#B89356" metalness={0.86} roughness={0.24} />
                </mesh>
              ))}
              <mesh position={[0, 1.32, 0.96]}>
                <boxGeometry args={[pierW * 0.68, 0.06, 0.08]} />
                <meshStandardMaterial
                  color="#FFF4DC"
                  emissive="#FFD086"
                  emissiveIntensity={0.45 + lighting.interiorEmissiveIntensity * 0.65}
                  roughness={0.25}
                />
              </mesh>
            </group>
          );
        })}

        {/* Continuous Solid Ashlar Rear Enclosure Sealing the Back of All 6 Vaulted Portals */}
        <mesh geometry={arcadeRearWallGeo} position={[0, 0, 0]} receiveShadow>
          <meshStandardMaterial
            map={ashlarPbr.map}
            normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
            color="#CFC6B5"
            roughness={0.78}
          />
        </mesh>

        {/* Continuous Semicircular Arcade Entablature & Bronze Coping Crown Seated Across All 6 Portals */}
        <mesh geometry={arcadeEntablatureGeo} position={[0, 4.34, 0]} castShadow={!isSoftwareGl} receiveShadow>
          <meshStandardMaterial
            map={ashlarPbr.map}
            normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
            color={lighting.galleryPlinthColor}
            roughness={0.62}
          />
        </mesh>
        <mesh geometry={arcadeCopingGeo} position={[0, 4.76, 0]} receiveShadow>
          <meshPhysicalMaterial color="#332C25" metalness={0.74} roughness={0.34} />
        </mesh>
      </group>

      {/* Central Courtyard Focal Core: Grounded 4-Pier Bronze & Travertine Memorial Astrolabe Pavilion */}
      {showCenterCompass && (
        <SanctuaryHelicalMonolith
          stonePbr={travertinePbr}
          lighting={lighting}
          isSoftwareGl={isSoftwareGl}
          reducedMotion={reducedMotion}
          onOpenAtlas={() => {
            const ang = WING_CHAMBER_CONFIG.wing_atlas.angle;
            if (onDoorwayGlide) {
              onDoorwayGlide(
                'wing_atlas',
                [Math.cos(ang) * 10.65, 0.02, Math.sin(ang) * 10.65],
                -ang - Math.PI / 2
              );
            } else if (onEnterWingMode) {
              onEnterWingMode('wing_atlas');
            } else {
              onOpenWing ? onOpenWing('atlas') : onNavigatePortal?.('/atlas');
            }
          }}
          onHoverLabel={onHoverLabel}
        />
      )}

      {/* Grounded Teak Courtyard Benches & Atmospheric Dust Motes */}
      {showSpiralWallBands && (
        <group>
          <InteriorAmberMotes
            count={62}
            spreadX={15}
            spreadZ={15}
            maxHeight={6.4}
            color="#FFE5BA"
            reducedMotion={reducedMotion}
          />
          <MuseumTeakBench
            position={[-6.4, 0.01, -4.6]}
            rotationY={0.62}
            scale={0.95}
            teakPbr={teakJoineryPbr}
            isSoftwareGl={isSoftwareGl}
          />
          <MuseumTeakBench
            position={[6.4, 0.01, -4.6]}
            rotationY={-0.62}
            scale={0.95}
            teakPbr={teakJoineryPbr}
            isSoftwareGl={isSoftwareGl}
          />
        </group>
      )}

      {/* Ascending Helical Limestone Ramp With Oiled Burmese Teak Handrail & Grounded Support Columns */}
      {showHelicalWalkway && (
        <group>
          <mesh geometry={deckGeo} receiveShadow castShadow={!isSoftwareGl}>
            <meshStandardMaterial
              map={travertinePbr.map}
              normalMap={travertinePbr.normalMap}
              color="#ECE6DA"
              roughness={0.66}
            />
          </mesh>
          <mesh geometry={handrailGeo}>
            <meshPhysicalMaterial
              map={teakWoodPbr.map}
              normalMap={teakWoodPbr.normalMap}
              roughnessMap={teakWoodPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.4}
              clearcoat={0.44}
              clearcoatRoughness={0.2}
            />
          </mesh>
          <mesh geometry={midRailGeo}>
            <meshPhysicalMaterial color="#7C6345" metalness={0.58} roughness={0.38} />
          </mesh>
          <instancedMesh ref={balusterRef} args={[undefined, undefined, balusterMatrices.length]}>
            <cylinderGeometry args={[0.02, 0.024, 0.92, 8]} />
            <meshStandardMaterial color="#38312A" metalness={0.45} roughness={0.42} />
          </instancedMesh>
          {/* Grounded bronze structural support stanchions anchoring the helical ramp down to the floor */}
          {[0.12, 0.28, 0.44, 0.6, 0.76, 0.92].map((t, sIdx) => {
            const ang = HELICAL_RAMP_START_ANGLE + t * HELICAL_RAMP_TOTAL_SWEEP;
            const deckY = HELICAL_RAMP_BASE_Y + t * HELICAL_RAMP_RISE_Y - 0.14;
            return (
              <mesh
                key={`ramp-pier-${sIdx}`}
                position={[
                  Math.cos(ang) * HELICAL_RAMP_CENTER_RADIUS,
                  deckY * 0.5,
                  Math.sin(ang) * HELICAL_RAMP_CENTER_RADIUS,
                ]}
              >
                <cylinderGeometry args={[0.075, 0.095, Math.max(0.2, deckY), 10]} />
                <meshPhysicalMaterial color="#312A23" metalness={0.76} roughness={0.32} />
              </mesh>
            );
          })}
        </group>
      )}

      <OculusAtmosphereMotes lighting={lighting} reducedMotion={reducedMotion} />

      {/* 5 Interior Wing & Battle Vestibule Portals */}
      {PORTAL_DEFS.map((portal) => (
        <PortalArchway
          key={portal.route}
          portal={portal}
          stoneTex={travertinePbr.map}
          ashlarPbr={ashlarPbr}
          darkMarbleTex={darkMarbleTex}
          bumpTex={activeBumpTex}
          flutedCeramicPbr={flutedCeramicPbr}
          glowIntensity={lighting.interiorEmissiveIntensity}
          highlighted={false}
          showGatewayUrns={false}
          isSoftwareGl={isSoftwareGl}
          onEnterWingMode={onEnterWingMode}
          onDoorwayGlide={onDoorwayGlide}
          onOpenWing={onOpenWing}
          onHoverLabel={onHoverLabel}
        />
      ))}

      {/* Grounded East Relics Hall Pavilion, Symmetrical West Cloister, Balustrades & South Arrival Causeway */}
      {(viewMode === 'rotunda' || viewMode === 'exterior') && (
        <RotundaPerimeterWingsAndCauseway
          ashlarPbr={ashlarPbr}
          travertinePbr={travertinePbr}
          flutedCeramicPbr={flutedCeramicPbr}
          glowIntensity={lighting.interiorEmissiveIntensity}
          isSoftwareGl={isSoftwareGl}
          onEnterRelicsHall={(doorPos, doorRotY) =>
            onDoorwayGlide
              ? onDoorwayGlide('amphitheatre', doorPos, doorRotY)
              : onEnterWingMode?.('amphitheatre')
          }
          onHoverLabel={onHoverLabel}
        />
      )}
    </>
  );
}

export function ArtefactPlinth({
  artefact,
  position,
  rotationY,
  scaleFactor = 0.78,
  variant = 'cylinder',
  plinthColor = '#E8E2D6',
  waypointPosition,
  isHighlighted,
  minimalVitrine = false,
  wireframe,
  evidenceLayerMode = 'all',
  explodeSpread = 0,
  isSoftwareGl,
  reducedMotion = false,
  stoneTex: sharedStoneTex,
  pbrMaps,
  shadowTex: sharedShadowTex,
  onSelect,
  onHoverLabel,
}: {
  artefact: ArtefactRecord;
  position: [number, number, number];
  rotationY: number;
  scaleFactor?: number;
  variant?: 'cylinder' | 'hexagon' | 'slab';
  plinthColor?: string;
  waypointPosition?: [number, number, number];
  isHighlighted: boolean;
  minimalVitrine?: boolean;
  wireframe: boolean;
  evidenceLayerMode?: ForensicLayerFilter;
  explodeSpread?: number;
  isSoftwareGl: boolean;
  reducedMotion?: boolean;
  showHtmlTag?: boolean;
  stoneTex?: THREE.CanvasTexture;
  pbrMaps?: PbrMaterialMaps;
  shadowTex?: THREE.CanvasTexture;
  onSelect: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl, invalidate } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const ownStoneTex = useMemo(
    () => (sharedStoneTex || pbrMaps ? null : createStoneTexture(maxAniso)),
    [sharedStoneTex, pbrMaps, maxAniso]
  );
  const ownShadowTex = useMemo(
    () => (sharedShadowTex ? null : createContactShadowTexture()),
    [sharedShadowTex]
  );

  const turntableRef = useRef<THREE.Group | null>(null);
  const beaconRef = useRef<THREE.Mesh | null>(null);
  const currentExplodeRef = useRef(0);

  const activeStoneTex = pbrMaps?.map ?? sharedStoneTex ?? ownStoneTex!;
  const activeShadowTex = sharedShadowTex ?? ownShadowTex!;

  const plinthRadius = scaleFactor > 0.9 ? 0.66 : 0.52;
  const vitrineSize = variant === 'slab' ? plinthRadius * 1.74 : plinthRadius * 1.46;
  const vitrineHeight = scaleFactor > 0.9 ? 1.12 : 0.98;

  const artefactGroup = useMemo(() => {
    const grp = buildCompositeArtefact(artefact.model3DType, maxAniso);
    grp.scale.setScalar(scaleFactor);
    if (!minimalVitrine) {
      grp.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(grp);
      if (!box.isEmpty()) {
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxXZ = Math.max(size.x, size.z, 0.001);
        const fitXZ = (vitrineSize * 0.78) / maxXZ;
        const fitY = (vitrineHeight * 0.84) / Math.max(size.y, 0.001);
        const fit = Math.min(1, fitXZ, fitY);
        if (fit < 1) {
          grp.scale.setScalar(scaleFactor * fit);
        }
      }
    }
    return grp;
  }, [artefact.model3DType, maxAniso, scaleFactor, minimalVitrine, vitrineSize, vitrineHeight]);

  useEffect(() => {
    applyForensicEvidenceFilter(artefactGroup, evidenceLayerMode, wireframe, explodeSpread);
    artefactGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = !isSoftwareGl;
      }
    });
    if (reducedMotion || isSoftwareGl) {
      currentExplodeRef.current = explodeSpread;
      applyForensicExplodeSpread(artefactGroup, explodeSpread);
    }
    invalidate();
  }, [artefactGroup, evidenceLayerMode, wireframe, explodeSpread, isSoftwareGl, reducedMotion, invalidate]);

  useEffect(() => {
    return () => {
      ownStoneTex?.dispose();
      ownShadowTex?.dispose();
      artefactGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
    };
  }, [ownStoneTex, ownShadowTex, artefactGroup]);

  useFrame((_, delta) => {
    const dt = Math.min(0.08, delta);
    if (!reducedMotion && !isSoftwareGl) {
      const diff = explodeSpread - currentExplodeRef.current;
      if (Math.abs(diff) > 0.002) {
        currentExplodeRef.current = THREE.MathUtils.damp(currentExplodeRef.current, explodeSpread, 7.5, dt);
        applyForensicExplodeSpread(artefactGroup, currentExplodeRef.current);
        invalidate();
      } else if (currentExplodeRef.current !== explodeSpread) {
        currentExplodeRef.current = explodeSpread;
        applyForensicExplodeSpread(artefactGroup, explodeSpread);
        invalidate();
      }
    }
    if (reducedMotion) return;
    if (turntableRef.current) {
      turntableRef.current.rotation.y += dt * (isHighlighted ? 0.34 : 0.12);
    }
    if (beaconRef.current) {
      beaconRef.current.rotation.y -= dt * 0.55;
    }
  });

  return (
    <group>
      <group
        position={position}
        rotation={[0, rotationY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverLabel?.(`${artefact.name} — Click to inspect 360°`);
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
          onHoverLabel?.(null);
        }}
      >
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <circleGeometry args={[plinthRadius + 0.32, 24]} />
          <meshBasicMaterial map={activeShadowTex} transparent opacity={0.48} depthWrite={false} />
        </mesh>

        {/* Invisible raycast hit-collider covering pedestal + 3D artefact for crisp single-click selection */}
        <mesh position={[0, 1.1, 0]}>
          <cylinderGeometry args={[plinthRadius * 1.18, plinthRadius * 1.18, 2.25, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Architectural Museum Pedestal With Belgian Bluestone Base, Limestone Dado & Glass Vitrine */}
        {variant === 'slab' ? (
          <group>
            <mesh position={[0, 0.06, 0]} receiveShadow>
              <boxGeometry args={[plinthRadius * 2.06, 0.12, plinthRadius * 2.06]} />
              <meshStandardMaterial color="#4D4E50" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.48, 0]} castShadow={!isSoftwareGl} receiveShadow>
              <boxGeometry args={[plinthRadius * 1.9, 0.86, plinthRadius * 1.9]} />
              <meshPhysicalMaterial
                map={activeStoneTex}
                normalMap={!isSoftwareGl ? pbrMaps?.normalMap : undefined}
                normalScale={NORMAL_SCALE_MED}
                roughnessMap={pbrMaps?.roughnessMap}
                color={plinthColor}
                roughness={0.42}
                metalness={0.03}
                clearcoat={isSoftwareGl ? 0 : 0.32}
                clearcoatRoughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0.925, 0]} receiveShadow>
              <boxGeometry args={[plinthRadius * 2.02, 0.07, plinthRadius * 2.02]} />
              <meshStandardMaterial color="#EFEBE1" roughness={0.44} />
            </mesh>
          </group>
        ) : (
          <group>
            <mesh position={[0, 0.06, 0]} receiveShadow>
              <cylinderGeometry
                args={[plinthRadius * 1.1, plinthRadius * 1.12, 0.12, variant === 'hexagon' ? 6 : 30]}
              />
              <meshStandardMaterial color="#4D4E50" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.48, 0]} castShadow={!isSoftwareGl} receiveShadow>
              <cylinderGeometry
                args={[plinthRadius, plinthRadius * 1.03, 0.86, variant === 'hexagon' ? 6 : 30]}
              />
              <meshPhysicalMaterial
                map={activeStoneTex}
                normalMap={!isSoftwareGl ? pbrMaps?.normalMap : undefined}
                normalScale={NORMAL_SCALE_MED}
                roughnessMap={pbrMaps?.roughnessMap}
                color={plinthColor}
                roughness={0.42}
                metalness={0.03}
                clearcoat={isSoftwareGl ? 0 : 0.32}
                clearcoatRoughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0.925, 0]} receiveShadow>
              <cylinderGeometry
                args={[plinthRadius * 1.07, plinthRadius * 1.04, 0.07, variant === 'hexagon' ? 6 : 30]}
              />
              <meshStandardMaterial color="#EFEBE1" roughness={0.44} />
            </mesh>
          </group>
        )}

        {/* Brass Conservation Turntable Collar + Protective Glass Vitrine Case */}
        <mesh position={[0, 0.968, 0]} receiveShadow>
          <cylinderGeometry args={[plinthRadius * 0.62, plinthRadius * 0.66, 0.02, 24]} />
          <meshPhysicalMaterial color="#9E7E53" metalness={0.76} roughness={0.3} clearcoat={0.22} />
        </mesh>
        <group ref={turntableRef} position={[0, minimalVitrine ? 1.04 : 0.985, 0]}>
          <primitive object={artefactGroup} />
        </group>

        {minimalVitrine ? (
          <mesh position={[0, 1.0, 0]} receiveShadow>
            <cylinderGeometry args={[0.025, 0.032, 0.08, 12]} />
            <meshPhysicalMaterial color="#8E7247" metalness={0.8} roughness={0.28} />
          </mesh>
        ) : (
          <MuseumDisplayVitrine
            width={vitrineSize}
            height={vitrineHeight}
            depth={vitrineSize}
            yBase={0.96}
            isSoftwareGl={isSoftwareGl}
          />
        )}

        {isHighlighted && (
          <mesh ref={beaconRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.022, 0]}>
            <ringGeometry args={[plinthRadius + 0.16, plinthRadius + 0.22, 32]} />
            <meshBasicMaterial color="#B59156" transparent opacity={0.75} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {waypointPosition && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={waypointPosition}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverLabel?.(`Inspect ${artefact.name}`);
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
            onHoverLabel?.(null);
          }}
        >
          <ringGeometry args={[0.16, 0.24, 24]} />
          <meshBasicMaterial
            color={isHighlighted ? '#FAF6F0' : '#A68652'}
            transparent
            opacity={isHighlighted ? 0.85 : 0.48}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _baseExteriorPos = new THREE.Vector3();
const _baseExteriorTarget = new THREE.Vector3();
const _fwd = new THREE.Vector3();

/**
 * Side-by-side Stereoscopic VR Headset Dual-Eye Renderer.
 * Splits the WebGL canvas cleanly into calibrated Left/Right perspective viewports.
 */
function StereoscopicVRPass() {
  const { gl, scene, camera, size, invalidate } = useThree();
  const stereo = useMemo(() => {
    const sc = new THREE.StereoCamera();
    sc.eyeSep = 0.064;
    return sc;
  }, []);

  useEffect(() => {
    invalidate();
    return () => {
      gl.setScissorTest(false);
      gl.setViewport(0, 0, size.width, size.height);
      invalidate();
    };
  }, [gl, size, invalidate]);

  useFrame(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;
    const w = size.width;
    const h = size.height;
    const halfW = Math.floor(w / 2);

    const origAspect = persp.aspect;
    persp.aspect = halfW / Math.max(1, h);
    persp.updateProjectionMatrix();
    persp.updateMatrixWorld();
    stereo.update(persp);
    persp.aspect = origAspect;
    persp.updateProjectionMatrix();

    gl.setScissorTest(true);
    gl.clear();

    gl.setScissor(0, 0, halfW, h);
    gl.setViewport(0, 0, halfW, h);
    gl.render(scene, stereo.cameraL);

    gl.setScissor(halfW, 0, w - halfW, h);
    gl.setViewport(halfW, 0, w - halfW, h);
    gl.render(scene, stereo.cameraR);

    gl.setScissorTest(false);
    gl.setViewport(0, 0, w, h);
  }, 1);

  return null;
}

export function R3FRotundaRig({
  gallery,
  viewMode,
  chamberFocus = 'model',
  exteriorStopIndex = 0,
  rotundaExploreMode = 'courtyard',
  rotundaCourtyardStopIndex = 1,
  spiralProgress,
  artefacts,
  activeArtefact,
  selectedBattleId = null,
  focusBattleSignal = 0,
  battleCutawayActive = false,
  activeBattleHotspotId = null,
  selectedAtlasYear = 1916,
  atlasCutawayActive = false,
  activeAtlasHotspotId = null,
  selectedAviationArtefactId = 'art-spitfire-study',
  focusAviationSignal = 0,
  aviationCutawayActive = false,
  activeAviationHotspotId = null,
  selectedFilmId = 'film-western-front',
  auditoriumCutawayActive = false,
  activeAuditoriumHotspotId = null,
  walkMode = false,
  touchWalkRef,
  invalidateRef,
  atmosphere,
  lightingPreset = 'daylight',
  wireframe,
  evidenceLayerMode = 'all',
  explodeSpread = 0,
  vrMode = 'standard',
  isSoftwareGl,
  reducedMotion = false,
  pauseTicker = false,
  candlelightFlicker = true,
  smokeDrift = true,
  resetSignal,
  onSelectArtefact,
  onSelectBattle,
  onSelectBattleHotspot,
  onSelectAtlasYear,
  onSelectAtlasHotspot,
  onSelectAviationArtefact,
  onSelectAviationHotspot,
  onSelectFilm,
  onSelectAuditoriumHotspot,
  onNearbyDoorwayChange,
  onSelectGalleryById,
  onInspectExhibit,
  onChangeViewMode,
  onPortalTransitionPulse,
  onExitVestibuleToGateway,
  onToggleChamberFocus,
  onNavigatePortal,
  onOpenWing,
  onToggleDossier,
  onHoverLabel,
}: {
  gallery: MuseumGallery;
  viewMode: SpatialViewMode;
  chamberFocus?: 'model' | 'relic';
  exteriorStopIndex?: number;
  rotundaExploreMode?: 'courtyard' | 'spiral';
  rotundaCourtyardStopIndex?: number;
  spiralProgress?: number;
  artefacts: ArtefactRecord[];
  activeArtefact: ArtefactRecord | null;
  selectedBattleId?: string | null;
  focusBattleSignal?: number;
  battleCutawayActive?: boolean;
  activeBattleHotspotId?: string | null;
  selectedAtlasYear?: number;
  atlasCutawayActive?: boolean;
  activeAtlasHotspotId?: string | null;
  selectedAviationArtefactId?: string;
  focusAviationSignal?: number;
  aviationCutawayActive?: boolean;
  activeAviationHotspotId?: string | null;
  selectedFilmId?: string;
  auditoriumCutawayActive?: boolean;
  activeAuditoriumHotspotId?: string | null;
  walkMode?: boolean;
  touchWalkRef?: React.MutableRefObject<{ forward: number; strafe: number; turn: number; sprint: boolean }>;
  invalidateRef?: React.MutableRefObject<(() => void) | null>;
  atmosphere?: ComputedAtmosphereLighting;
  lightingPreset?: LightingPreset;
  wireframe: boolean;
  evidenceLayerMode?: ForensicLayerFilter;
  explodeSpread?: number;
  vrMode?: 'standard' | 'stereoscopic';
  isSoftwareGl: boolean;
  reducedMotion?: boolean;
  pauseTicker?: boolean;
  candlelightFlicker?: boolean;
  smokeDrift?: boolean;
  resetSignal: number;
  onSelectArtefact: (art: ArtefactRecord) => void;
  onSelectBattle?: (battle: BattleRecord, artefact?: ArtefactRecord) => void;
  onSelectBattleHotspot?: (hotspotId: string | null) => void;
  onSelectAtlasYear?: (year: number) => void;
  onSelectAtlasHotspot?: (hotspotId: string | null) => void;
  onSelectAviationArtefact?: (artefactId: string) => void;
  onSelectAviationHotspot?: (hotspotId: string | null) => void;
  onSelectFilm?: (filmId: string) => void;
  onSelectAuditoriumHotspot?: (hotspotId: string | null) => void;
  onNearbyDoorwayChange?: (door: RoomDoorwayDef | null) => void;
  onSelectGalleryById?: (galleryId: string) => void;
  onInspectExhibit?: (art: ArtefactRecord, battle?: BattleRecord) => void;
  onChangeViewMode: (mode: SpatialViewMode) => void;
  onPortalTransitionPulse?: () => void;
  onExitVestibuleToGateway?: (fromMode: 'vestibule_ww1' | 'vestibule_ww2') => void;
  onToggleChamberFocus?: () => void;
  onNavigatePortal: (route: string) => void;
  onOpenWing: (wing: MuseumWingId) => void;
  onToggleDossier: () => void;
  onHoverLabel: (label: string | null) => void;
}) {
  const lighting = useMemo(
    () => atmosphere ?? computeAtmosphereLighting(getAtmosphereDefaults(lightingPreset)),
    [atmosphere, lightingPreset]
  );

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, gl, invalidate } = useThree();
  if (invalidateRef) invalidateRef.current = invalidate;
  const glidingRef = useRef(false);
  const portalGlideRef = useRef<{
    active: boolean;
    progress: number;
    duration: number;
    fromPos: [number, number, number];
    fromTarget: [number, number, number];
    doorPos: [number, number, number];
    doorRotY: number;
    targetMode: SpatialViewMode;
    switched: boolean;
    onBeforeSwitch?: () => void;
  } | null>(null);
  const userInteractedRef = useRef(false);
  const internalControlUpdateRef = useRef(false);
  const elapsedRef = useRef(0);
  const keysRef = useRef<Record<string, boolean>>({});
  const walkVelocityRef = useRef<WalkVelocityState>({ vx: 0, vz: 0, yawRate: 0 });
  const walkModeRef = useRef(walkMode);
  walkModeRef.current = walkMode;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const nearbyDoorRef = useRef<RoomDoorwayDef | null>(null);
  const lastNearbyDoorIdRef = useRef<string | null>(null);
  const onNearbyDoorwayChangeRef = useRef(onNearbyDoorwayChange);
  onNearbyDoorwayChangeRef.current = onNearbyDoorwayChange;

  const clearNearbyDoorway = () => {
    if (lastNearbyDoorIdRef.current !== null || nearbyDoorRef.current !== null) {
      lastNearbyDoorIdRef.current = null;
      nearbyDoorRef.current = null;
      onNearbyDoorwayChangeRef.current?.(null);
    }
  };

  useEffect(() => {
    clearNearbyDoorway();
  }, [viewMode]);

  const startDoorwayGlide = (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number,
    onBeforeSwitch?: () => void
  ) => {
    clearNearbyDoorway();
    if (reducedMotion || isSoftwareGl) {
      onBeforeSwitch?.();
      onChangeViewMode(targetMode);
      return;
    }
    const ctrlTarget = controlsRef.current?.target ?? _goalTarget;
    glidingRef.current = false;
    portalGlideRef.current = {
      active: true,
      progress: 0,
      duration: 0.48,
      fromPos: [camera.position.x, camera.position.y, camera.position.z],
      fromTarget: [ctrlTarget.x, ctrlTarget.y, ctrlTarget.z],
      doorPos,
      doorRotY,
      targetMode,
      switched: false,
      onBeforeSwitch,
    };
    onPortalTransitionPulse?.();
    invalidate();
  };

  const startDoorwayGlideRef = useRef(startDoorwayGlide);
  startDoorwayGlideRef.current = startDoorwayGlide;

  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const sharedStoneTex = useMemo(() => createStoneTexture(maxAniso), [maxAniso]);
  const sharedEarthTex = useMemo(() => createTerracottaEarthTexture(maxAniso), [maxAniso]);
  const sharedPbrSize = isSoftwareGl ? 96 : 192;
  const sharedDappledPbr = useMemo(
    () =>
      createPbrArchitecturalSurfaceMaps({
        baseHex: '#EFECE4',
        secondaryHex: '#E0D9CC',
        veinRgba: 'rgba(138, 126, 110, 0.16)',
        dappledShadow: true,
        veinStrength: 0.85,
        normalStrength: 2.0,
        baseRoughness: 0.7,
        roughnessVariance: 0.14,
        size: sharedPbrSize,
        maxAnisotropy: maxAniso,
        seed: 1919,
      }),
    [maxAniso, sharedPbrSize]
  );
  const sharedFlutedCeramicPbr = useMemo(
    () =>
      createCeramicTilePbrMaps({
        tileHex: '#E5DDD0',
        mortarHex: '#CFC7B8',
        glazeAccentHex: '#F3EFE6',
        cols: 12,
        rows: 1,
        bondOffset: 0,
        fluteCount: 8,
        mortarWidth: 0.012,
        bevelWidth: 0.06,
        normalStrength: 3.1,
        glazeRoughness: 0.26,
        repeat: [2, 1],
        size: sharedPbrSize,
        seed: 1920,
        maxAnisotropy: maxAniso,
      }),
    [maxAniso, sharedPbrSize]
  );
  const sharedShadowTex = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      sharedStoneTex.dispose();
      sharedEarthTex.dispose();
      sharedDappledPbr.dispose();
      sharedShadowTex.dispose();
    };
  }, [sharedStoneTex, sharedEarthTex, sharedDappledPbr, sharedShadowTex]);

  useEffect(() => {
    gl.toneMappingExposure = lighting.exposure;
    invalidate();
  }, [lighting, gl, invalidate]);

  const spiralStations = useMemo(() => computeHelicalGalleryStations(MUSEUM_GALLERIES), []);

  const activeStation = useMemo(
    () => spiralStations.find((s) => s.galleryId === gallery.id) ?? spiralStations[0],
    [spiralStations, gallery.id]
  );

  const stationExhibits = useMemo(() => {
    const fallback3D = ARTEFACTS.filter((a) => a.model3DType !== 'none');
    return spiralStations.map((st, idx) => {
      const gal = MUSEUM_GALLERIES.find((g) => g.id === st.galleryId) ?? gallery;
      const candidateIds = gal.artefactIds;
      const matched =
        ARTEFACTS.find((a) => candidateIds.includes(a.id) && a.model3DType !== 'none') ??
        fallback3D[idx % fallback3D.length];
      return { station: st, gallery: gal, artefact: matched };
    });
  }, [spiralStations, gallery]);

  const focusedPlacement = useMemo(() => {
    if (!activeStation) return undefined;
    const activeEx = stationExhibits.find((e) => e.station.galleryId === activeStation.galleryId);
    return {
      artefactId: activeEx?.artefact.id ?? activeArtefact?.id ?? '',
      position: activeStation.plinthPosition,
      rotationY: activeStation.plinthRotationY,
      waypointPosition: activeStation.waypointPosition,
    };
  }, [activeStation, stationExhibits, activeArtefact]);

  useEffect(() => {
    const isBattleHall = viewMode === 'room_ww1_battles' || viewMode === 'room_ww2_battles';
    let battleFocusFraming: { position: [number, number, number]; target: [number, number, number] } | null = null;
    if (isBattleHall && focusBattleSignal > 0 && selectedBattleId) {
      const period = viewMode === 'room_ww1_battles' ? 'ww1' : 'ww2';
      const hallStations = computeBattleHallStations(period, BATTLES, ARTEFACTS);
      const found = hallStations.find((s) => s.battle.id === selectedBattleId);
      if (found) {
        battleFocusFraming = {
          position: found.cameraFocusPosition,
          target: found.cameraFocusTarget,
        };
      }
    }
    let aviationFocusFraming: { position: [number, number, number]; target: [number, number, number] } | null = null;
    if (viewMode === 'wing_aviation' && focusAviationSignal > 0 && selectedAviationArtefactId) {
      const foundStation = AVIATION_HALL_STATIONS.find(
        (s) => s.artefactId === selectedAviationArtefactId
      );
      if (foundStation) {
        aviationFocusFraming = {
          position: foundStation.cameraFocusPosition,
          target: foundStation.cameraFocusTarget,
        };
      }
    }

    const framing =
      viewMode === 'chamber' && chamberFocus === 'relic'
        ? {
            position: [0.22, 1.32, 2.38] as [number, number, number],
            target: [0, 1.05, 0] as [number, number, number],
          }
        : viewMode === 'chamber'
        ? getCameraFramingForMode('chamber')
        : viewMode === 'amphitheatre'
        ? getCameraFramingForMode('amphitheatre')
        : battleFocusFraming
        ? battleFocusFraming
        : aviationFocusFraming
        ? aviationFocusFraming
        : viewMode === 'rotunda' || viewMode === 'exterior'
        ? typeof spiralProgress === 'number'
          ? computeCameraOnHelicalRamp(spiralProgress)
          : getRotundaCourtyardStopFraming(rotundaCourtyardStopIndex)
        : getCameraFramingForMode(viewMode, focusedPlacement, activeStation);
    _goalPos.set(...framing.position);
    _goalTarget.set(...framing.target);
    _baseExteriorPos.set(...framing.position);
    _baseExteriorTarget.set(...framing.target);
    userInteractedRef.current = false;

    if (isSoftwareGl) {
      camera.position.copy(_goalPos);
      if (controlsRef.current) {
        internalControlUpdateRef.current = true;
        controlsRef.current.target.copy(_goalTarget);
        controlsRef.current.update();
        internalControlUpdateRef.current = false;
      }
      glidingRef.current = false;
      invalidate();
    } else {
      glidingRef.current = true;
      invalidate();
    }
  }, [
    viewMode,
    chamberFocus,
    exteriorStopIndex,
    rotundaCourtyardStopIndex,
    spiralProgress,
    focusedPlacement,
    activeStation,
    selectedBattleId,
    focusBattleSignal,
    selectedAviationArtefactId,
    focusAviationSignal,
    resetSignal,
    isSoftwareGl,
    camera,
    invalidate,
  ]);

  const walkPendingTimerRef = useRef(0);

  useEffect(() => {
    const hasMovementKey = () => {
      const k = keysRef.current;
      const t = touchWalkRef?.current;
      return Boolean(
        k['KeyW'] ||
          k['KeyS'] ||
          k['KeyA'] ||
          k['KeyD'] ||
          k['KeyQ'] ||
          (walkModeRef.current &&
            (k['ArrowUp'] || k['ArrowDown'] || k['ArrowLeft'] || k['ArrowRight'])) ||
          (t && (Math.abs(t.forward) > 0.05 || Math.abs(t.strafe) > 0.05 || Math.abs(t.turn) > 0.05))
      );
    };

    const scheduleSingleWalkFrame = () => {
      if (!isSoftwareGl || walkPendingTimerRef.current || (!hasMovementKey() && !isWalkVelocityActive(walkVelocityRef.current))) return;
      walkPendingTimerRef.current = window.setTimeout(() => {
        walkPendingTimerRef.current = 0;
        if (hasMovementKey() || isWalkVelocityActive(walkVelocityRef.current)) invalidate();
      }, 65);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      const code = e.code;
      const isArrowInWalk =
        walkModeRef.current &&
        (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight');
      if (
        code === 'KeyW' ||
        code === 'KeyS' ||
        code === 'KeyA' ||
        code === 'KeyD' ||
        code === 'KeyQ' ||
        code === 'ShiftLeft' ||
        code === 'ShiftRight' ||
        isArrowInWalk
      ) {
        if (isArrowInWalk) e.preventDefault();
        const wasHeld = Boolean(keysRef.current[code]);
        keysRef.current[code] = true;
        glidingRef.current = false;
        userInteractedRef.current = true;
        if (!wasHeld) invalidate();
        scheduleSingleWalkFrame();
      } else if (code === 'KeyE' && nearbyDoorRef.current && isWalkableSpatialMode(viewModeRef.current)) {
        const door = nearbyDoorRef.current;
        startDoorwayGlideRef.current(door.targetMode, door.position, door.rotationY);
      } else if (code === 'KeyE' && walkModeRef.current && !nearbyDoorRef.current) {
        keysRef.current[code] = true;
        glidingRef.current = false;
        userInteractedRef.current = true;
        invalidate();
        scheduleSingleWalkFrame();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (!hasMovementKey() && !isWalkVelocityActive(walkVelocityRef.current) && walkPendingTimerRef.current) {
        window.clearTimeout(walkPendingTimerRef.current);
        walkPendingTimerRef.current = 0;
      }
    };
    const onBlur = () => {
      keysRef.current = {};
      walkVelocityRef.current = { vx: 0, vz: 0, yawRate: 0 };
      if (walkPendingTimerRef.current) {
        window.clearTimeout(walkPendingTimerRef.current);
        walkPendingTimerRef.current = 0;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      if (walkPendingTimerRef.current) {
        window.clearTimeout(walkPendingTimerRef.current);
        walkPendingTimerRef.current = 0;
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [invalidate, isSoftwareGl, touchWalkRef]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    const dt = Math.min(0.08, Math.max(0.001, delta));
    if (!reducedMotion) elapsedRef.current += dt;

    const syncControlsSafely = () => {
      internalControlUpdateRef.current = true;
      controlsRef.current!.update();
      internalControlUpdateRef.current = false;
    };

    const keys = keysRef.current;
    const touch = touchWalkRef?.current;
    const rawForward =
      (keys['KeyW'] || (walkModeRef.current && keys['ArrowUp']) ? 1 : 0) -
      (keys['KeyS'] || (walkModeRef.current && keys['ArrowDown']) ? 1 : 0) +
      (touch?.forward ?? 0);
    const rawStrafe =
      (keys['KeyD'] || (walkModeRef.current && keys['ArrowRight']) ? 1 : 0) -
      (keys['KeyA'] || (walkModeRef.current && keys['ArrowLeft']) ? 1 : 0) +
      (touch?.strafe ?? 0);
    const rawTurn =
      (keys['KeyQ'] ? 1 : 0) -
      (walkModeRef.current && keys['KeyE'] && !nearbyDoorRef.current ? 1 : 0) +
      (touch?.turn ?? 0);
    const sprint = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || touch?.sprint);
    const hasWalkInput = Math.abs(rawForward) > 0.05 || Math.abs(rawStrafe) > 0.05 || Math.abs(rawTurn) > 0.05;

    if (
      (hasWalkInput || isWalkVelocityActive(walkVelocityRef.current)) &&
      isWalkableSpatialMode(viewMode)
    ) {
      if (hasWalkInput) {
        glidingRef.current = false;
        userInteractedRef.current = true;
      }
      camera.getWorldDirection(_fwd);
      _fwd.y = 0;
      if (_fwd.lengthSq() > 0.0001) _fwd.normalize();
      const walkDt = isSoftwareGl ? Math.min(0.12, Math.max(0.016, delta)) : dt;

      const nextVel = stepWalkVelocity({
        current: walkVelocityRef.current,
        input: {
          forward: Math.max(-1, Math.min(1, rawForward)),
          strafe: Math.max(-1, Math.min(1, rawStrafe)),
          turn: Math.max(-1, Math.min(1, rawTurn)),
          sprint,
        },
        forwardDirX: _fwd.x,
        forwardDirZ: _fwd.z,
        dt: walkDt,
      });
      walkVelocityRef.current = nextVel;

      if (Math.abs(nextVel.yawRate) > 0.002) {
        const deltaYaw = nextVel.yawRate * walkDt;
        const offX = controlsRef.current.target.x - camera.position.x;
        const offZ = controlsRef.current.target.z - camera.position.z;
        const rotated = rotateOffsetYaw(offX, offZ, deltaYaw);
        controlsRef.current.target.x = camera.position.x + rotated.x;
        controlsRef.current.target.z = camera.position.z + rotated.z;
      }

      const dx = nextVel.vx * walkDt;
      const dz = nextVel.vz * walkDt;
      const clamped = resolveWalkBoundaryForMode(viewMode, camera.position.x + dx, camera.position.z + dz);
      const actualDx = clamped.x - camera.position.x;
      const actualDz = clamped.z - camera.position.z;
      camera.position.x = clamped.x;
      camera.position.z = clamped.z;
      controlsRef.current.target.x += actualDx;
      controlsRef.current.target.z += actualDz;

      const door = findNearbyWalkDoorway(viewMode, camera.position.x, camera.position.z);
      const nextId = door?.id ?? null;
      if (nextId !== lastNearbyDoorIdRef.current) {
        lastNearbyDoorIdRef.current = nextId;
        nearbyDoorRef.current = door;
        onNearbyDoorwayChangeRef.current?.(door);
      }

      syncControlsSafely();
      if (isSoftwareGl) {
        if (!walkPendingTimerRef.current && (hasWalkInput || isWalkVelocityActive(nextVel))) {
          walkPendingTimerRef.current = window.setTimeout(() => {
            walkPendingTimerRef.current = 0;
            invalidate();
          }, 65);
        }
      } else {
        invalidate();
      }
      return;
    }

    const portalGlide = portalGlideRef.current;
    if (portalGlide && portalGlide.active) {
      portalGlide.progress = Math.min(1, portalGlide.progress + dt / portalGlide.duration);
      const sample = computePortalGlideCameraPath({
        fromPosition: portalGlide.fromPos,
        fromTarget: portalGlide.fromTarget,
        doorPosition: portalGlide.doorPos,
        doorRotationY: portalGlide.doorRotY,
        progress: portalGlide.progress,
      });
      if (!portalGlide.switched) {
        camera.position.set(...sample.position);
        controlsRef.current.target.set(...sample.target);
        syncControlsSafely();
      }
      if (portalGlide.progress >= 0.56 && !portalGlide.switched) {
        portalGlide.switched = true;
        portalGlide.onBeforeSwitch?.();
        onChangeViewMode(portalGlide.targetMode);
      }
      if (portalGlide.progress >= 1) {
        portalGlide.active = false;
        portalGlideRef.current = null;
      } else if (isSoftwareGl) {
        window.setTimeout(() => invalidate(), 45);
      }
      return;
    }

    if (glidingRef.current) {
      const lambda = isSoftwareGl ? 9.5 : 4.2;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _goalPos.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _goalPos.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _goalPos.z, lambda, dt);
      controlsRef.current.target.x = THREE.MathUtils.damp(
        controlsRef.current.target.x,
        _goalTarget.x,
        lambda,
        dt
      );
      controlsRef.current.target.y = THREE.MathUtils.damp(
        controlsRef.current.target.y,
        _goalTarget.y,
        lambda,
        dt
      );
      controlsRef.current.target.z = THREE.MathUtils.damp(
        controlsRef.current.target.z,
        _goalTarget.z,
        lambda,
        dt
      );
      syncControlsSafely();

      if (
        camera.position.distanceToSquared(_goalPos) < 0.004 &&
        controlsRef.current.target.distanceToSquared(_goalTarget) < 0.004
      ) {
        glidingRef.current = false;
      }
      return;
    }

    if (walkModeRef.current && isWalkableSpatialMode(viewMode)) {
      const door = findNearbyWalkDoorway(viewMode, camera.position.x, camera.position.z);
      const nextId = door?.id ?? null;
      if (nextId !== lastNearbyDoorIdRef.current) {
        lastNearbyDoorIdRef.current = nextId;
        nearbyDoorRef.current = door;
        onNearbyDoorwayChangeRef.current?.(door);
      }
    }
  });

  const isMistGalleryMode = viewMode === 'amphitheatre' || viewMode === 'chamber';
  const isBattleVestibule = viewMode === 'vestibule_ww1' || viewMode === 'vestibule_ww2';
  const isBattleHall = viewMode === 'room_ww1_battles' || viewMode === 'room_ww2_battles';
  const isWingChamber =
    viewMode === 'wing_atlas' ||
    viewMode === 'wing_aviation' ||
    viewMode === 'wing_auditorium' ||
    viewMode === 'wing_remembrance';

  const spotlightTargetPos: [number, number, number] =
    viewMode === 'rotunda'
      ? [
          activeStation.plinthPosition[0],
          activeStation.plinthPosition[1] + 0.95,
          activeStation.plinthPosition[2],
        ]
      : [0, 1.24, 0];

  return (
    <>
      <SoftwareSafeTicker enabled={isSoftwareGl} paused={reducedMotion || pauseTicker} />
      {vrMode === 'stereoscopic' && <StereoscopicVRPass />}
      <ProceduralStudioEnvironment isSoftwareGl={isSoftwareGl} />

      {isBattleVestibule ? (
        <BattleVestibuleScene
          vestibuleMode={viewMode}
          lighting={lighting}
          wireframe={wireframe}
          evidenceLayerMode={evidenceLayerMode}
          isSoftwareGl={isSoftwareGl}
          reducedMotion={reducedMotion}
          paused={pauseTicker}
          onEnterBattleRoom={() => {
            const cfg = BATTLE_VESTIBULE_CONFIG[viewMode];
            onSelectGalleryById?.(cfg.galleryId);
            onChangeViewMode(cfg.roomMode);
          }}
          onReturnToRotunda={() => onChangeViewMode('rotunda')}
          onExitToGateway={() =>
            onChangeViewMode(viewMode === 'vestibule_ww1' ? 'vestibule_ww2' : 'vestibule_ww1')
          }
          onDoorwayGlide={startDoorwayGlide}
          onInspectArtefact={(art, battle) => {
            onSelectArtefact(art);
            if (onInspectExhibit) {
              onInspectExhibit(art, battle);
            } else if (art.model3DType !== 'none') {
              onChangeViewMode('chamber');
            }
          }}
          onHoverLabel={onHoverLabel}
        />
      ) : isBattleHall ? (
        <BattleCampaignHallScene
          period={viewMode === 'room_ww1_battles' ? 'ww1' : 'ww2'}
          selectedBattleId={selectedBattleId}
          cutawayActive={battleCutawayActive}
          activeHotspotId={activeBattleHotspotId}
          onSelectHotspot={onSelectBattleHotspot ? (h) => onSelectBattleHotspot(h.id) : undefined}
          lighting={lighting}
          wireframe={wireframe}
          evidenceLayerMode={evidenceLayerMode}
          isSoftwareGl={isSoftwareGl}
          reducedMotion={reducedMotion}
          paused={pauseTicker}
          onSelectBattleStation={(station) => {
            onSelectArtefact(station.artefact);
            onSelectBattle?.(station.battle, station.artefact);
            onInspectExhibit?.(station.artefact, station.battle);
          }}
          onInspectArtefact={(art, battle) => {
            onSelectArtefact(art);
            if (battle) onSelectBattle?.(battle, art);
            onInspectExhibit?.(art, battle);
          }}
          onReturnToVestibule={() =>
            onChangeViewMode(viewMode === 'room_ww1_battles' ? 'vestibule_ww1' : 'vestibule_ww2')
          }
          onReturnToRotunda={() => onChangeViewMode('rotunda')}
          onDoorwayGlide={startDoorwayGlide}
          onHoverLabel={onHoverLabel}
        />
      ) : isMistGalleryMode ? (
        <MistLitGalleryHall
          gallery={gallery}
          artefacts={artefacts}
          activeArtefact={activeArtefact}
          mode={viewMode}
          chamberFocus={chamberFocus}
          lighting={lighting}
          wireframe={wireframe}
          evidenceLayerMode={evidenceLayerMode}
          explodeSpread={viewMode === 'chamber' ? explodeSpread : 0}
          isSoftwareGl={isSoftwareGl}
          reducedMotion={reducedMotion}
          paused={pauseTicker}
          stoneTex={sharedStoneTex}
          dappledPbr={sharedDappledPbr}
          shadowTex={sharedShadowTex}
          onSelectArtefact={onSelectArtefact}
          onInspect360={(art) => {
            onSelectArtefact(art);
            if (viewMode === 'amphitheatre' && onInspectExhibit) {
              onInspectExhibit(art);
            } else {
              onChangeViewMode('chamber');
            }
          }}
          onToggleChamberFocus={onToggleChamberFocus}
          onReturnToRotunda={() => onChangeViewMode('rotunda')}
          onExitToExterior={() => onChangeViewMode('vestibule_ww1')}
          onReturnFromChamber={() => onChangeViewMode('amphitheatre')}
          onDoorwayGlide={startDoorwayGlide}
          onHoverLabel={onHoverLabel}
        />
      ) : isWingChamber ? (
        <MuseumWingRooms3D
          wingMode={viewMode}
          lighting={lighting}
          selectedAtlasYear={selectedAtlasYear}
          atlasCutawayActive={atlasCutawayActive}
          activeAtlasHotspotId={activeAtlasHotspotId}
          onSelectAtlasHotspot={onSelectAtlasHotspot}
          selectedAviationArtefactId={selectedAviationArtefactId}
          aviationCutawayActive={aviationCutawayActive}
          activeAviationHotspotId={activeAviationHotspotId}
          onSelectAviationHotspot={onSelectAviationHotspot}
          selectedFilmId={selectedFilmId}
          auditoriumCutawayActive={auditoriumCutawayActive}
          activeAuditoriumHotspotId={activeAuditoriumHotspotId}
          onSelectAuditoriumHotspot={onSelectAuditoriumHotspot}
          isSoftwareGl={isSoftwareGl}
          reducedMotion={reducedMotion}
          paused={pauseTicker}
          candlelightFlicker={candlelightFlicker}
          smokeDrift={smokeDrift}
          onSelectAtlasYear={(yr) => onSelectAtlasYear?.(yr)}
          onSelectAviationArtefact={(aid) => onSelectAviationArtefact?.(aid)}
          onSelectFilm={(fid) => onSelectFilm?.(fid)}
          onDoorwayGlide={startDoorwayGlide}
          onNavigatePortal={onNavigatePortal}
          onHoverLabel={onHoverLabel}
        />
      ) : (
        <>
          <RotundaArchitecture
            viewMode={viewMode === 'exterior' ? 'rotunda' : viewMode}
            gallery={gallery}
            showCenterCompass={!viewMode.startsWith('wing_')}
            showSpiralWallBands={viewMode === 'rotunda' || viewMode === 'exterior'}
            showHelicalWalkway={(viewMode === 'rotunda' || viewMode === 'exterior') && rotundaExploreMode === 'spiral'}
            showOnlyThreeGateways={false}
            isSoftwareGl={isSoftwareGl}
            reducedMotion={reducedMotion}
            atmosphere={lighting}
            onNavigatePortal={onNavigatePortal}
            onEnterWingMode={onChangeViewMode}
            onDoorwayGlide={startDoorwayGlide}
            onOpenWing={onOpenWing}
            onToggleDossier={onToggleDossier}
            onHoverLabel={onHoverLabel}
          />

          <ActiveGallerySpotlight targetPosition={spotlightTargetPos} lighting={lighting} />

          {/* Helical Spiral Gallery Bays mounted inside the spiral sanctuary when ascending galleries */}
          {(viewMode === 'rotunda' || viewMode === 'exterior') &&
            rotundaExploreMode === 'spiral' &&
            stationExhibits.map(({ station, gallery: bayGal, artefact }, bayIdx) => {
              const isCurrentBay = bayGal.id === gallery.id;
              const variant = bayIdx % 3 === 0 ? 'hexagon' : bayIdx % 3 === 1 ? 'cylinder' : 'slab';
              return (
                <group key={bayGal.id}>
                  <SpiralBayMural
                    station={station}
                    gallery={bayGal}
                    stoneTex={sharedStoneTex}
                    earthTex={sharedEarthTex}
                    dappledPbr={sharedDappledPbr}
                    flutedCeramicPbr={sharedFlutedCeramicPbr}
                    isSoftwareGl={isSoftwareGl}
                    isActive={isCurrentBay}
                    interiorGlow={lighting.interiorEmissiveIntensity}
                    reducedMotion={reducedMotion}
                    paused={pauseTicker}
                    wallColor={lighting.galleryWallColor}
                    onSelectGallery={() => {
                      onSelectGalleryById?.(bayGal.id);
                      onSelectArtefact(artefact);
                      onInspectExhibit?.(artefact);
                    }}
                    onHoverLabel={onHoverLabel}
                  />
                  <ArtefactPlinth
                    artefact={artefact}
                    position={station.plinthPosition}
                    rotationY={station.plinthRotationY}
                    scaleFactor={isCurrentBay ? 0.78 : 0.68}
                    variant={variant}
                    plinthColor={lighting.galleryPlinthColor}
                    waypointPosition={station.waypointPosition}
                    isHighlighted={isCurrentBay}
                    wireframe={wireframe}
                    evidenceLayerMode={evidenceLayerMode}
                    isSoftwareGl={isSoftwareGl}
                    reducedMotion={reducedMotion}
                    stoneTex={sharedDappledPbr.map}
                    pbrMaps={sharedDappledPbr}
                    shadowTex={sharedShadowTex}
                    onSelect={() => {
                      onSelectGalleryById?.(bayGal.id);
                      onSelectArtefact(artefact);
                      if (onInspectExhibit) {
                        onInspectExhibit(artefact);
                      } else {
                        onChangeViewMode('chamber');
                      }
                    }}
                    onHoverLabel={onHoverLabel}
                  />
                </group>
              );
            })}
        </>
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableZoom
        zoomSpeed={1.15}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.06}
        minDistance={isWingChamber ? 1.8 : 2.2}
        maxDistance={
          isWingChamber
            ? 12.5
            : isBattleVestibule || isBattleHall
            ? 16
            : (viewMode === 'rotunda' || viewMode === 'exterior') && rotundaExploreMode !== 'spiral'
            ? 25
            : 28
        }
        minAzimuthAngle={
          (viewMode === 'rotunda' || viewMode === 'exterior') && rotundaExploreMode !== 'spiral'
            ? -Math.PI * 0.44
            : -Infinity
        }
        maxAzimuthAngle={
          (viewMode === 'rotunda' || viewMode === 'exterior') && rotundaExploreMode !== 'spiral'
            ? Math.PI * 0.44
            : Infinity
        }
        maxPolarAngle={Math.PI / 2 - 0.03}
        onStart={() => {
          glidingRef.current = false;
          userInteractedRef.current = true;
        }}
        onChange={() => {
          if (!internalControlUpdateRef.current) invalidate();
        }}
      />
    </>
  );
}
