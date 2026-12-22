import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  buildTangentNormalMapFromHeightfield,
  computeAshlarLimestoneSample,
  computeCeramicTileRelief,
  computeDappledShadowAttenuation,
  computeInteriorMarbleSlabSample,
  computeRadialMosaicRelief,
  computeTeakWoodPlankSample,
  fbm2D,
  tileableFbm2D,
} from '../../utils/museumProceduralGeometry';

export interface PbrMaterialMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

const PBR_SURFACE_CACHE = new Map<string, PbrMaterialMaps>();
let CANYON_PBR_CACHE: PbrMaterialMaps | null = null;
let SOFT_MIST_CACHE: THREE.CanvasTexture | null = null;

/**
 * Generates paired Albedo (sRGB), Tangent-Space Normal (linear), and Roughness (linear)
 * procedural PBR textures for honed marble, dappled Venetian stucco, and sedimentary rock.
 */
export function createPbrArchitecturalSurfaceMaps(options: {
  baseHex: string;
  secondaryHex: string;
  veinRgba?: string;
  dappledShadow?: boolean;
  veinStrength?: number;
  normalStrength?: number;
  baseRoughness?: number;
  roughnessVariance?: number;
  repeat?: [number, number];
  size?: number;
  seed?: number;
  maxAnisotropy?: number;
}): PbrMaterialMaps {
  const {
    baseHex,
    secondaryHex,
    veinRgba = 'rgba(146, 138, 126, 0.22)',
    dappledShadow = false,
    veinStrength = 1,
    normalStrength = 2.2,
    baseRoughness = 0.72,
    roughnessVariance = 0.16,
    repeat = [1, 1],
    size = 128,
    seed = 1918,
    maxAnisotropy = 4,
  } = options;

  const cacheKey = `${baseHex}|${secondaryHex}|${dappledShadow}|${veinStrength}|${repeat[0]}x${repeat[1]}|${size}|${seed}`;
  const cached = PBR_SURFACE_CACHE.get(cacheKey);
  if (cached) {
    return {
      map: cached.map,
      normalMap: cached.normalMap,
      roughnessMap: cached.roughnessMap,
      dispose: () => {},
    };
  }

  const [r0, g0, b0] = hexToRgb(baseHex);
  const [r1, g1, b1] = hexToRgb(secondaryHex);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      // Multi-scale trowel stucco / mineral limestone pores
      const macro = tileableFbm2D(u, v, 4, 4, seed);
      const micro = tileableFbm2D(u, v, 14, 3, seed + 173);
      const h = macro * 0.68 + micro * 0.32;
      heights[idx] = h;

      // Subtle marble cloud blending
      const blend = Math.max(0, Math.min(1, (macro - 0.22) * 1.65));
      let r = r0 + (r1 - r0) * blend;
      let g = g0 + (g1 - g0) * blend;
      let b = b0 + (b1 - b0) * blend;

      // Fine warm/cool mineral grain
      const grain = (micro - 0.5) * 18;
      r += grain;
      g += grain * 0.94;
      b += grain * 0.9;

      // Organic dappled trellis / botanical sunlight projection (im15 / im16 / Screenshot 3)
      if (dappledShadow) {
        const shade = computeDappledShadowAttenuation(u, v, seed);
        r *= shade;
        g *= shade * 0.992;
        b *= shade * 0.985;
      }

      albedoImg.data[p + 0] = Math.max(0, Math.min(255, Math.round(r)));
      albedoImg.data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedoImg.data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedoImg.data[p + 3] = 255;

      // Calibrated stone pore roughness: smoother honed peaks, matte micro-pores
      const roughVal = Math.max(
        0.2,
        Math.min(0.98, baseRoughness + (0.5 - h) * roughnessVariance)
      );
      const rByte = Math.round(roughVal * 255);
      roughImg.data[p + 0] = rByte;
      roughImg.data[p + 1] = rByte;
      roughImg.data[p + 2] = rByte;
      roughImg.data[p + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Subtle organic marble mineral veins layered cleanly over albedo
  if (veinStrength > 0.05) {
    albedoCtx.save();
    albedoCtx.strokeStyle = veinRgba;
    albedoCtx.lineCap = 'round';
    let s = seed + 409;
    const veinCount = Math.round(10 * veinStrength);
    for (let vIdx = 0; vIdx < veinCount; vIdx++) {
      s = (s * 48271) % 2147483647;
      let vx = (s % 1000) / 1000 * size;
      s = (s * 48271) % 2147483647;
      let vy = (s % 1000) / 1000 * size;
      albedoCtx.beginPath();
      albedoCtx.moveTo(vx, vy);
      albedoCtx.lineWidth = 0.6 + (vIdx % 3) * 0.45;
      for (let seg = 0; seg < 6; seg++) {
        s = (s * 48271) % 2147483647;
        vx += ((s % 64) - 24) * (size / 256);
        s = (s * 48271) % 2147483647;
        vy += ((s % 54) - 22) * (size / 256);
        albedoCtx.lineTo(vx, vy);
      }
      albedoCtx.stroke();
    }
    albedoCtx.restore();
  }

  // Sobel tangent-space normal map
  const normalRgba = buildTangentNormalMapFromHeightfield(heights, size, size, normalStrength);
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);
  normalImg.data.set(normalRgba);
  normalCtx.putImageData(normalImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.anisotropy = Math.min(4, maxAnisotropy);
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeat[0], repeat[1]);
  normalMap.anisotropy = Math.min(4, maxAnisotropy);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat[0], repeat[1]);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  const result: PbrMaterialMaps = {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {},
  };
  PBR_SURFACE_CACHE.set(cacheKey, result);
  return result;
}

/**
 * Generates stratified red-ochre & rose sandstone canyon rock PBR maps matching
 * the cantilevered cliff overhangs framing the start sanctuary.
 */
export function createCanyonRockPbrMaps(maxAnisotropy = 4): PbrMaterialMaps {
  if (CANYON_PBR_CACHE) {
    return CANYON_PBR_CACHE;
  }
  const size = 128;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      // Horizontal sedimentary strata + fractured sandstone veins
      const warp = tileableFbm2D(u, v, 3, 3, 701) * 0.22;
      const strata = 0.5 + 0.5 * Math.sin((v + warp) * Math.PI * 12);
      const grit = tileableFbm2D(u, v, 12, 3, 919);
      const crack = Math.abs(fbm2D(u * 5.2, v * 5.2, 3, 811) - 0.5) * 2.0;

      const h = strata * 0.45 + grit * 0.35 + crack * 0.2;
      heights[idx] = h;

      // Rich warm terracotta-rose sandstone mineral hues
      const r = 166 + strata * 46 + (grit - 0.5) * 32;
      const g = 112 + strata * 34 + (grit - 0.5) * 24;
      const b = 96 + strata * 30 + (grit - 0.5) * 20;

      albedoImg.data[p + 0] = Math.max(0, Math.min(255, Math.round(r)));
      albedoImg.data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedoImg.data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedoImg.data[p + 3] = 255;

      const roughByte = Math.round(Math.max(145, Math.min(248, 215 - strata * 35)) );
      roughImg.data[p + 0] = roughByte;
      roughImg.data[p + 1] = roughByte;
      roughImg.data[p + 2] = roughByte;
      roughImg.data[p + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const normalRgba = buildTangentNormalMapFromHeightfield(heights, size, size, 3.6);
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);
  normalImg.data.set(normalRgba);
  normalCtx.putImageData(normalImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = Math.min(4, maxAnisotropy);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2, 2);
  normalMap.anisotropy = Math.min(4, maxAnisotropy);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);

  CANYON_PBR_CACHE = {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {},
  };
  return CANYON_PBR_CACHE;
}

/**
 * Generates soft radial atmospheric mist cloud texture so floor haze dissolves pedestal bases
 * smoothly with zero rectangular plane cutoffs.
 */
export function createSoftMistTexture(): THREE.CanvasTexture {
  if (SOFT_MIST_CACHE) return SOFT_MIST_CACHE;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const dist = Math.hypot(nx, ny);
      const radial = Math.max(0, 1 - Math.pow(Math.min(1, dist), 1.6));
      const wisp = 0.72 + fbm2D(x / 46, y / 46, 3, 1945) * 0.28;
      const alpha = Math.max(0, Math.min(1, radial * radial * wisp));
      const p = (y * size + x) * 4;
      img.data[p + 0] = 255;
      img.data[p + 1] = 252;
      img.data[p + 2] = 250;
      img.data[p + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  SOFT_MIST_CACHE = tex;
  return tex;
}

/**
 * Custom Fresnel-attenuated Volumetric Light Shaft that eliminates harsh cylinder edges
 * so skylight beams dissolve organically into gallery mist.
 */
export function VolumetricLightShaft({
  position,
  rotation = [0.08, 0, -0.26],
  topRadius = 0.28,
  bottomRadius = 1.25,
  height = 7.2,
  color = '#FFF8EE',
  opacity = 0.24,
  additive = true,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  topRadius?: number;
  bottomRadius?: number;
  height?: number;
  color?: string;
  opacity?: number;
  additive?: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);

  const initialUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (!matRef.current) return;
    matRef.current.uniforms.uColor.value.set(color);
    matRef.current.uniforms.uOpacity.value = opacity;
  }, [color, opacity]);

  return (
    <mesh position={position} rotation={rotation} raycast={() => null}>
      <cylinderGeometry args={[topRadius, bottomRadius, height, 20, 1, true]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        uniforms={initialUniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormalView = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewDir;
          void main() {
            float edgeSoft = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.35);
            float topFade = smoothstep(1.0, 0.72, vUv.y);
            float bottomFade = smoothstep(0.0, 0.36, vUv.y);
            float alpha = edgeSoft * topFade * bottomFade * uOpacity * 0.68;
            gl_FragColor = vec4(uColor, alpha);
          }
        `}
      />
    </mesh>
  );
}

/**
 * Softly layered ground mist canopy dissolving pedestal bases into luminous rose-cream fog.
 */
export function MistFloorVeil({
  fogColor,
  mistTex,
  baseY = 0.16,
  spread = 46,
  density = 0.56,
}: {
  fogColor: string;
  mistTex: THREE.CanvasTexture;
  baseY?: number;
  spread?: number;
  density?: number;
}) {
  return (
    <group raycast={() => null}>
      {[0, 1, 2].map((layer) => (
        <mesh
          key={`mist-veil-${layer}`}
          rotation={[-Math.PI / 2, 0, layer * 0.85]}
          position={[0, baseY + layer * 0.24, -2.5]}
        >
          <planeGeometry args={[spread - layer * 5, spread * 0.86 - layer * 4]} />
          <meshBasicMaterial
            map={mistTex}
            color={fogColor}
            transparent
            opacity={Math.max(0.14, density - layer * 0.14)}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Instanced drifting botanical leaves & warm sunlit dust motes floating inside interior
 * gallery halls & rotunda bays (matching Screenshot 3 & reference interior plates).
 */
export function InteriorDriftingLeaves({
  count = 42,
  radius = 10.5,
  maxHeight = 6.2,
  tint = '#B89B7E',
  reducedMotion = false,
  paused = false,
}: {
  count?: number;
  radius?: number;
  maxHeight?: number;
  tint?: string;
  reducedMotion?: boolean;
  paused?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const leafGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.09);
    shape.quadraticCurveTo(0.055, -0.02, 0.042, 0.05);
    shape.quadraticCurveTo(0.015, 0.09, 0, 0.11);
    shape.quadraticCurveTo(-0.015, 0.09, -0.042, 0.05);
    shape.quadraticCurveTo(-0.055, -0.02, 0, -0.09);
    return new THREE.ShapeGeometry(shape, 5);
  }, []);

  const seeds = useMemo(() => {
    const arr: Array<{
      x: number;
      y: number;
      z: number;
      speed: number;
      phase: number;
      scale: number;
      rot: [number, number, number];
    }> = [];
    let s = 1916;
    for (let i = 0; i < count; i++) {
      s = (s * 48271) % 2147483647;
      const angle = ((s % 1000) / 1000) * Math.PI * 2;
      s = (s * 48271) % 2147483647;
      const r = 1.6 + ((s % 1000) / 1000) * radius;
      s = (s * 48271) % 2147483647;
      const y = 0.6 + ((s % 1000) / 1000) * maxHeight;
      s = (s * 48271) % 2147483647;
      const sc = 0.55 + ((s % 1000) / 1000) * 0.75;
      arr.push({
        x: Math.cos(angle) * r,
        y,
        z: Math.sin(angle) * r - 1.4,
        speed: 0.3 + (i % 5) * 0.09,
        phase: i * 0.85,
        scale: sc,
        rot: [i * 0.6, i * 0.9, i * 0.4],
      });
    }
    return arr;
  }, [count, radius, maxHeight]);

  useEffect(() => {
    if (!meshRef.current) return;
    seeds.forEach((lf, idx) => {
      dummy.position.set(lf.x, lf.y, lf.z);
      dummy.rotation.set(lf.rot[0], lf.rot[1], lf.rot[2]);
      dummy.scale.setScalar(lf.scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    meshRef.current.computeBoundingSphere();
  }, [seeds, dummy]);

  useEffect(() => {
    return () => {
      leafGeo.dispose();
    };
  }, [leafGeo]);

  useFrame(({ clock }) => {
    if (reducedMotion || paused || !meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < seeds.length; i++) {
      const lf = seeds[i];
      const swayX = Math.sin(t * lf.speed + lf.phase) * 0.35;
      const bobY = Math.cos(t * lf.speed * 0.8 + lf.phase) * 0.22;
      const swayZ = Math.sin(t * lf.speed * 0.6 + lf.phase * 1.3) * 0.28;
      dummy.position.set(lf.x + swayX, lf.y + bobY, lf.z + swayZ);
      dummy.rotation.set(
        lf.rot[0] + t * 0.32 * lf.speed,
        lf.rot[1] + t * 0.45 * lf.speed,
        lf.rot[2] + Math.sin(t + lf.phase) * 0.3
      );
      dummy.scale.setScalar(lf.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[leafGeo, undefined, seeds.length]} raycast={() => null}>
      <meshStandardMaterial
        color={tint}
        roughness={0.78}
        metalness={0.04}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  );
}

const RENDERER_ENV_CACHE = new WeakMap<THREE.WebGLRenderer, THREE.WebGLRenderTarget>();
const RENDERER_ENV_PENDING = new WeakMap<THREE.WebGLRenderer, Promise<THREE.WebGLRenderTarget | null>>();

/**
 * Generates and caches a PMREM RoomEnvironment per WebGLRenderer (including software WebGL)
 * so metallic bronze, glass mullions, and museum relics always reflect realistic architectural light.
 */
export function useProceduralRoomEnvironment(intensity = 0.48, _legacyDisabled?: boolean) {
  const { gl, scene, invalidate } = useThree();

  useEffect(() => {
    let active = true;
    const prevEnv: THREE.Texture | null = scene.environment;

    const applyEnv = (rt: THREE.WebGLRenderTarget | null) => {
      if (!active || !rt) return;
      scene.environment = rt.texture;
      if ('environmentIntensity' in scene) {
        (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = intensity;
      }
      invalidate();
    };

    const cached = RENDERER_ENV_CACHE.get(gl);
    if (cached) {
      applyEnv(cached);
      return () => {
        active = false;
        if (scene.environment === cached.texture) {
          scene.environment = prevEnv;
        }
      };
    }

    let pending = RENDERER_ENV_PENDING.get(gl);
    if (!pending) {
      pending = import('three/examples/jsm/environments/RoomEnvironment.js')
        .then(({ RoomEnvironment }) => {
          const pmrem = new THREE.PMREMGenerator(gl);
          const roomEnv = new RoomEnvironment();
          const envRT = pmrem.fromScene(roomEnv, 0.04);
          roomEnv.dispose();
          pmrem.dispose();
          RENDERER_ENV_CACHE.set(gl, envRT);
          return envRT;
        })
        .catch(() => null);
      RENDERER_ENV_PENDING.set(gl, pending);
    }

    pending.then((rt) => applyEnv(rt));

    return () => {
      active = false;
      const resolved = RENDERER_ENV_CACHE.get(gl);
      if (resolved && scene.environment === resolved.texture) {
        scene.environment = prevEnv;
      }
    };
  }, [gl, scene, intensity, invalidate]);
}

const CERAMIC_TILE_CACHE = new Map<string, PbrMaterialMaps>();

/**
 * Generates paired Albedo (sRGB), Sobel Tangent-Space Normal (linear), and Roughness (linear)
 * procedural PBR textures for realistic glazed architectural ceramic tiles, fluted wainscoting,
 * and honed porcelain floor masonry with matte recessed mortar joints.
 */
export function createCeramicTilePbrMaps(options: {
  tileHex: string;
  mortarHex?: string;
  glazeAccentHex?: string;
  cols?: number;
  rows?: number;
  bondOffset?: number;
  fluteCount?: number;
  mortarWidth?: number;
  bevelWidth?: number;
  normalStrength?: number;
  glazeRoughness?: number;
  repeat?: [number, number];
  size?: number;
  seed?: number;
  maxAnisotropy?: number;
}): PbrMaterialMaps {
  const {
    tileHex,
    mortarHex = '#C6B3AA',
    glazeAccentHex = '#F7ECE7',
    cols = 4,
    rows = 8,
    bondOffset = 0.5,
    fluteCount = 0,
    mortarWidth = 0.045,
    bevelWidth = 0.1,
    normalStrength = 3.2,
    glazeRoughness = 0.18,
    repeat = [1, 1],
    size = 192,
    seed = 1924,
    maxAnisotropy = 4,
  } = options;

  const cacheKey = `${tileHex}|${mortarHex}|${cols}x${rows}|${bondOffset}|${fluteCount}|${repeat[0]}x${repeat[1]}|${size}|${seed}`;
  const cached = CERAMIC_TILE_CACHE.get(cacheKey);
  if (cached) {
    return {
      map: cached.map,
      normalMap: cached.normalMap,
      roughnessMap: cached.roughnessMap,
      dispose: () => {},
    };
  }

  const [tr, tg, tb] = hexToRgb(tileHex);
  const [mr, mg, mb] = hexToRgb(mortarHex);
  const [ar, ag, ab] = hexToRgb(glazeAccentHex);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      const sample = computeCeramicTileRelief(u, v, {
        cols,
        rows,
        bondOffset,
        mortarWidth,
        bevelWidth,
        fluteCount,
        seed,
      });

      heights[idx] = sample.height;

      let r: number;
      let g: number;
      let b: number;
      let roughVal: number;

      if (sample.isMortar) {
        const groutGrain = (sample.speckle - 0.5) * 18;
        r = mr + groutGrain;
        g = mg + groutGrain;
        b = mb + groutGrain * 0.9;
        roughVal = 0.92;
      } else {
        // Subtle kiln-pooled glaze translucency toward tile center & warm edge pooling
        const centerMix = sample.bevelMask * 0.22;
        const ironSpeck = sample.speckle > 0.78 ? -16 : (sample.speckle - 0.5) * 8;
        r = (tr * (1 - centerMix) + ar * centerMix) * sample.kilnShade + ironSpeck;
        g = (tg * (1 - centerMix) + ag * centerMix) * sample.kilnShade + ironSpeck * 0.95;
        b = (tb * (1 - centerMix) + ab * centerMix) * sample.kilnShade + ironSpeck * 0.9;
        roughVal = Math.max(0.08, Math.min(0.45, glazeRoughness + (1 - sample.bevelMask) * 0.12));
      }

      albedoImg.data[p + 0] = Math.max(0, Math.min(255, Math.round(r)));
      albedoImg.data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedoImg.data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedoImg.data[p + 3] = 255;

      const rByte = Math.round(roughVal * 255);
      roughImg.data[p + 0] = rByte;
      roughImg.data[p + 1] = rByte;
      roughImg.data[p + 2] = rByte;
      roughImg.data[p + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const normalRgba = buildTangentNormalMapFromHeightfield(heights, size, size, normalStrength);
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);
  normalImg.data.set(normalRgba);
  normalCtx.putImageData(normalImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.anisotropy = Math.min(4, maxAnisotropy);
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeat[0], repeat[1]);
  normalMap.anisotropy = Math.min(4, maxAnisotropy);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat[0], repeat[1]);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  const result: PbrMaterialMaps = {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {},
  };
  CERAMIC_TILE_CACHE.set(cacheKey, result);
  return result;
}

const ROTUNDA_MOSAIC_CACHE_BY_SIZE = new Map<number, PbrMaterialMaps>();

/**
 * Generates radial concentric ceramic tesserae & honed rose-marble rotunda mosaic floor maps
 * with physical grout joints, terracotta accent bands, and glazed porcelain tile luster.
 */
export function createRotundaCeramicMosaicPbrMaps(maxAnisotropy = 4, size = 256): PbrMaterialMaps {
  const existing = ROTUNDA_MOSAIC_CACHE_BY_SIZE.get(size);
  if (existing) {
    return {
      map: existing.map,
      normalMap: existing.normalMap,
      roughnessMap: existing.roughnessMap,
      dispose: () => {},
    };
  }

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const idx = y * size + x;
      const p = idx * 4;

      const mosaic = computeRadialMosaicRelief(nx, ny);
      heights[idx] = mosaic.height;

      const rDist = Math.hypot(nx, ny);
      const mineral = (fbm2D(x / 18, y / 18, 2, 1916) - 0.5) * 14;

      let r = 247;
      let g = 236;
      let b = 232;
      let roughVal = 0.84;

      if (mosaic.isMortar) {
        r = 128 + mineral * 0.45;
        g = 121 + mineral * 0.42;
        b = 110 + mineral * 0.4;
        roughVal = 0.94;
      } else if (mosaic.ringBandIndex === 2 || mosaic.ringBandIndex === 6) {
        // Honed bronze-travertine inlay band
        r = 176 + mineral * 0.8;
        g = 160 + mineral * 0.72;
        b = 136 + mineral * 0.62;
        roughVal = 0.79;
      } else if (mosaic.ringBandIndex >= 9) {
        // Deep honed Belgian bluestone perimeter curb framing amphitheatre steps
        r = 52 + mineral * 0.4;
        g = 55 + mineral * 0.4;
        b = 58 + mineral * 0.42;
        roughVal = 0.82;
      } else if (rDist < 0.32) {
        // Honed Carrara limestone central medallion
        r = 228 + mineral * 0.55;
        g = 222 + mineral * 0.52;
        b = 211 + mineral * 0.5;
        roughVal = 0.78;
      } else {
        // Natural honed French limestone & warm travertine plaza slabs
        r = 210 + mineral * 0.75;
        g = 202 + mineral * 0.7;
        b = 188 + mineral * 0.65;
        roughVal = 0.86;
      }

      albedoImg.data[p + 0] = Math.max(0, Math.min(255, Math.round(r)));
      albedoImg.data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedoImg.data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedoImg.data[p + 3] = 255;

      const rByte = Math.round(roughVal * 255);
      roughImg.data[p + 0] = rByte;
      roughImg.data[p + 1] = rByte;
      roughImg.data[p + 2] = rByte;
      roughImg.data[p + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const normalRgba = buildTangentNormalMapFromHeightfield(heights, size, size, 2.8);
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);
  normalImg.data.set(normalRgba);
  normalCtx.putImageData(normalImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(4, maxAnisotropy);
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = Math.min(4, maxAnisotropy);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  ROTUNDA_MOSAIC_CACHE_BY_SIZE.set(size, {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {},
  });
  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {},
  };
}

/**
 * Composite 6-part museum ceramic urn / vessel (`LatheGeometry` stoneware body, glossy glazed belly,
 * unglazed terracotta foot ring, brass neck collar, flared rim, and sculpted olive foliage stem)
 * grounded cleanly at y = 0.
 */
export function ArchitecturalCeramicUrn({
  position,
  scale = 1,
  glazeColor = '#E8E2D6',
  accentBandColor = '#8E7354',
  isSoftwareGl = false,
}: {
  position: [number, number, number];
  scale?: number;
  glazeColor?: string;
  accentBandColor?: string;
  isSoftwareGl?: boolean;
}) {
  const { bodyGeo, lipGeo, footGeo, soilGeo } = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.01, 0.04),
      new THREE.Vector2(0.16, 0.04),
      new THREE.Vector2(0.19, 0.14),
      new THREE.Vector2(0.28, 0.34),
      new THREE.Vector2(0.32, 0.56),
      new THREE.Vector2(0.25, 0.76),
      new THREE.Vector2(0.18, 0.86),
      new THREE.Vector2(0.21, 0.94),
      new THREE.Vector2(0.17, 0.95),
      new THREE.Vector2(0.15, 0.84),
    ];
    const bGeo = new THREE.LatheGeometry(profile, 22);
    bGeo.computeVertexNormals();

    const lGeo = new THREE.TorusGeometry(0.195, 0.028, 10, 22);
    const fGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.08, 22);
    const sGeo = new THREE.CircleGeometry(0.15, 16);
    return { bodyGeo: bGeo, lipGeo: lGeo, footGeo: fGeo, soilGeo: sGeo };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      lipGeo.dispose();
      footGeo.dispose();
      soilGeo.dispose();
    };
  }, [bodyGeo, lipGeo, footGeo, soilGeo]);

  return (
    <group position={position} scale={scale} raycast={() => null}>
      {/* Contact grounding disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.38, 20]} />
        <meshBasicMaterial color="#2C2722" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Matte unglazed stoneware foot pedestal ring */}
      <mesh geometry={footGeo} position={[0, 0.04, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <meshStandardMaterial color="#8F7C6A" roughness={0.9} metalness={0.02} />
      </mesh>

      {/* Kiln-glazed stoneware / celadon ceramic amphora body */}
      <mesh geometry={bodyGeo} castShadow={!isSoftwareGl} receiveShadow>
        <meshPhysicalMaterial
          color={glazeColor}
          roughness={0.18}
          metalness={0.04}
          clearcoat={0.78}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Mid-belly ceramic slip-glazed bronze-ochre band */}
      <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.315, 0.018, 10, 24]} />
        <meshPhysicalMaterial
          color={accentBandColor}
          roughness={0.24}
          clearcoat={0.72}
          clearcoatRoughness={0.14}
        />
      </mesh>

      {/* Glazed rolled ceramic lip collar */}
      <mesh geometry={lipGeo} position={[0, 0.93, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <meshPhysicalMaterial
          color={glazeColor}
          roughness={0.14}
          clearcoat={0.86}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Aged brass gallery trim ring at vessel neck */}
      <mesh position={[0, 0.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.185, 0.014, 8, 24]} />
        <meshPhysicalMaterial color="#A8844A" metalness={0.78} roughness={0.28} clearcoat={0.2} />
      </mesh>

      {/* Recessed potting soil & botanical olive sprig crown */}
      <mesh geometry={soilGeo} position={[0, 0.86, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#44382E" roughness={0.96} />
      </mesh>
      {[
        { pos: [0, 1.06, 0] as [number, number, number], rot: [0.12, 0.3, 0.14] as [number, number, number], s: 0.15 },
        { pos: [-0.08, 1.02, 0.05] as [number, number, number], rot: [0.24, 1.1, -0.22] as [number, number, number], s: 0.12 },
        { pos: [0.09, 1.03, -0.04] as [number, number, number], rot: [-0.18, -0.8, 0.25] as [number, number, number], s: 0.12 },
      ].map((leaf, idx) => (
        <mesh key={`urn-fol-${idx}`} position={leaf.pos} rotation={leaf.rot}>
          <dodecahedronGeometry args={[leaf.s, 0]} />
          <meshStandardMaterial color={idx === 0 ? '#4B5B37' : '#5D6E46'} roughness={0.86} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Molded glazed architectural ceramic rosette medallion for portal friezes and gallery pilasters.
 */
export function ArchitecturalCeramicMedallion({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  glazeHex = '#DDD4C5',
  bossHex = '#9E7D48',
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  glazeHex?: string;
  bossHex?: string;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale} raycast={() => null}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.145, 0.035, 16]} />
        <meshPhysicalMaterial
          color={glazeHex}
          roughness={0.16}
          clearcoat={0.85}
          clearcoatRoughness={0.12}
        />
      </mesh>
      <mesh position={[0, 0, 0.022]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.092, 0.016, 8, 18]} />
        <meshPhysicalMaterial color="#FCF6F2" roughness={0.14} clearcoat={0.88} />
      </mesh>
      <mesh position={[0, 0, 0.028]}>
        <sphereGeometry args={[0.042, 12, 10]} />
        <meshPhysicalMaterial color={bossHex} metalness={0.62} roughness={0.28} clearcoat={0.35} />
      </mesh>
    </group>
  );
}

const TEAK_WOOD_CACHE = new Map<string, PbrMaterialMaps>();
const MARBLE_FLOOR_CACHE = new Map<string, PbrMaterialMaps>();

/**
 * Generates paired Albedo (sRGB), Tangent-Space Normal (linear), and Roughness (linear)
 * PBR maps for kiln-dried Burmese teak hardwood joinery, furniture, coffered beams, and rails.
 */
export function createTeakWoodPbrMaps(
  options: {
    baseHex?: string;
    heartwoodHex?: string;
    seamHex?: string;
    planksAcrossV?: number;
    buttJointsAcrossU?: number;
    repeat?: [number, number];
    size?: number;
    seed?: number;
    maxAnisotropy?: number;
  } = {}
): PbrMaterialMaps {
  const {
    baseHex = '#8D5834',
    heartwoodHex = '#62391F',
    seamHex = '#2E190C',
    planksAcrossV = 6,
    buttJointsAcrossU = 2,
    repeat = [1, 1],
    size = 192,
    seed = 1927,
    maxAnisotropy = 4,
  } = options;

  const cacheKey = `${baseHex}|${heartwoodHex}|${planksAcrossV}x${buttJointsAcrossU}|${repeat[0]}x${repeat[1]}|${size}|${seed}`;
  const cached = TEAK_WOOD_CACHE.get(cacheKey);
  if (cached) {
    return {
      map: cached.map,
      normalMap: cached.normalMap,
      roughnessMap: cached.roughnessMap,
      dispose: () => {},
    };
  }

  const [br, bg, bb] = hexToRgb(baseHex);
  const [hr, hg, hb] = hexToRgb(heartwoodHex);
  const [sr, sg, sb] = hexToRgb(seamHex);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      const s = computeTeakWoodPlankSample(u, v, {
        planksAcrossV,
        buttJointsAcrossU,
        seed,
      });
      heights[idx] = s.height;

      let r: number;
      let g: number;
      let b: number;
      let roughVal: number;

      if (s.isSeam) {
        r = sr;
        g = sg;
        b = sb;
        roughVal = 0.88;
      } else {
        // Golden amber sapwood blended with deep warm Burma heartwood grain
        const m = s.heartwoodMix;
        const glow = (s.grainWave - 0.5) * 26;
        r = (br * (1 - m) + hr * m) * s.plankShade + glow;
        g = (bg * (1 - m) + hg * m) * s.plankShade + glow * 0.72;
        b = (bb * (1 - m) + hb * m) * s.plankShade + glow * 0.48;
        roughVal = 0.38 + (1 - s.grainWave) * 0.16;
      }

      albedoImg.data[p + 0] = Math.max(0, Math.min(255, Math.round(r)));
      albedoImg.data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedoImg.data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedoImg.data[p + 3] = 255;

      const rByte = Math.round(roughVal * 255);
      roughImg.data[p + 0] = rByte;
      roughImg.data[p + 1] = rByte;
      roughImg.data[p + 2] = rByte;
      roughImg.data[p + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const normalRgba = buildTangentNormalMapFromHeightfield(heights, size, size, 2.8);
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);
  normalImg.data.set(normalRgba);
  normalCtx.putImageData(normalImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.anisotropy = Math.min(4, maxAnisotropy);
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeat[0], repeat[1]);
  normalMap.anisotropy = Math.min(4, maxAnisotropy);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat[0], repeat[1]);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  const res: PbrMaterialMaps = { map, normalMap, roughnessMap, dispose: () => {} };
  TEAK_WOOD_CACHE.set(cacheKey, res);
  return res;
}

/**
 * Generates large-format honed & book-matched interior marble flooring PBR maps
 * (Calacatta cream white & Breccia pale rose mineral veining with hairline bronze/stone grout).
 */
export function createMarbleFloorPbrMaps(
  options: {
    baseHex?: string;
    veinHex?: string;
    mortarHex?: string;
    cols?: number;
    rows?: number;
    bondOffset?: number;
    repeat?: [number, number];
    size?: number;
    seed?: number;
    maxAnisotropy?: number;
  } = {}
): PbrMaterialMaps {
  const {
    baseHex = '#EFECE4',
    veinHex = '#9E978B',
    mortarHex = '#B8B0A2',
    cols = 3,
    rows = 3,
    bondOffset = 0,
    repeat = [10, 9],
    size = 192,
    seed = 1933,
    maxAnisotropy = 4,
  } = options;

  const cacheKey = `${baseHex}|${veinHex}|${mortarHex}|${cols}x${rows}|${bondOffset}|${repeat[0]}x${repeat[1]}|${size}|${seed}`;
  const cached = MARBLE_FLOOR_CACHE.get(cacheKey);
  if (cached) {
    return {
      map: cached.map,
      normalMap: cached.normalMap,
      roughnessMap: cached.roughnessMap,
      dispose: () => {},
    };
  }

  const [br, bg, bb] = hexToRgb(baseHex);
  const [vr, vg, vb] = hexToRgb(veinHex);
  const [mr, mg, mb] = hexToRgb(mortarHex);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      const m = computeInteriorMarbleSlabSample(u, v, {
        cols,
        rows,
        bondOffset,
        seed,
      });
      heights[idx] = m.height;

      let r: number;
      let g: number;
      let b: number;
      let roughVal: number;

      if (m.isMortar) {
        r = mr;
        g = mg;
        b = mb;
        roughVal = 0.86;
      } else {
        const veinBlend = m.veinIntensity * 0.56;
        r = (br * (1 - veinBlend) + vr * veinBlend) * m.slabShade;
        g = (bg * (1 - veinBlend) + vg * veinBlend) * m.slabShade;
        b = (bb * (1 - veinBlend) + vb * veinBlend) * m.slabShade;
        roughVal = 0.16 + (1 - m.specularMask) * 0.16;
      }

      albedoImg.data[p + 0] = Math.max(0, Math.min(255, Math.round(r)));
      albedoImg.data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedoImg.data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedoImg.data[p + 3] = 255;

      const rByte = Math.round(roughVal * 255);
      roughImg.data[p + 0] = rByte;
      roughImg.data[p + 1] = rByte;
      roughImg.data[p + 2] = rByte;
      roughImg.data[p + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const normalRgba = buildTangentNormalMapFromHeightfield(heights, size, size, 2.4);
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);
  normalImg.data.set(normalRgba);
  normalCtx.putImageData(normalImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.anisotropy = Math.min(4, maxAnisotropy);
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeat[0], repeat[1]);
  normalMap.anisotropy = Math.min(4, maxAnisotropy);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat[0], repeat[1]);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  const res: PbrMaterialMaps = { map, normalMap, roughnessMap, dispose: () => {} };
  MARBLE_FLOOR_CACHE.set(cacheKey, res);
  return res;
}

/**
 * Handcrafted museum curator bench in kiln-dried slatted Burmese teak wood with chamfered
 * trestle legs and brushed brass ferrules, seated flush at y = 0.
 */
export function MuseumTeakBench({
  position,
  rotationY = 0,
  scale = 1,
  teakPbr,
  isSoftwareGl = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  teakPbr: PbrMaterialMaps;
  isSoftwareGl?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale} raycast={() => null}>
      {/* Grounding floor shadow pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <planeGeometry args={[2.35, 0.92]} />
        <meshBasicMaterial color="#34231A" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      {/* Slatted kiln-dried teak bench top (5 beveled planks) */}
      {[-0.22, -0.11, 0, 0.11, 0.22].map((zOff, idx) => (
        <mesh
          key={`teak-slat-${idx}`}
          position={[0, 0.45, zOff]}
          castShadow={!isSoftwareGl}
          receiveShadow
        >
          <boxGeometry args={[2.06, 0.048, 0.088]} />
          <meshPhysicalMaterial
            map={teakPbr.map}
            normalMap={isSoftwareGl ? undefined : teakPbr.normalMap}
            roughnessMap={teakPbr.roughnessMap}
            color="#FFFFFF"
            roughness={0.44}
            clearcoat={0.36}
            clearcoatRoughness={0.24}
          />
        </mesh>
      ))}

      {/* Longitudinal teak apron stretchers */}
      {[-0.2, 0.2].map((zOff, idx) => (
        <mesh key={`teak-apron-${idx}`} position={[0, 0.38, zOff]}>
          <boxGeometry args={[1.82, 0.075, 0.042]} />
          <meshStandardMaterial map={teakPbr.map} color="#F2DFD1" roughness={0.48} />
        </mesh>
      ))}

      {/* Left & Right splayed teak trestle leg frames + brushed brass floor ferrules */}
      {[-0.84, 0.84].map((xOff, sideIdx) => (
        <group key={`teak-legs-${sideIdx}`} position={[xOff, 0, 0]}>
          {[-0.2, 0.2].map((zOff, legIdx) => (
            <group key={`leg-${legIdx}`} position={[0, 0, zOff]}>
              <mesh position={[0, 0.22, 0]} castShadow={!isSoftwareGl}>
                <boxGeometry args={[0.075, 0.44, 0.068]} />
                <meshPhysicalMaterial
                  map={teakPbr.map}
                  roughnessMap={teakPbr.roughnessMap}
                  color="#FFFFFF"
                  roughness={0.44}
                  clearcoat={0.34}
                />
              </mesh>
              <mesh position={[0, 0.035, 0]}>
                <boxGeometry args={[0.084, 0.07, 0.076]} />
                <meshPhysicalMaterial color="#B58E4F" metalness={0.78} roughness={0.26} clearcoat={0.24} />
              </mesh>
            </group>
          ))}
          {/* Cross-tie bar */}
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[0.06, 0.055, 0.42]} />
            <meshStandardMaterial map={teakPbr.map} color="#EFE0D2" roughness={0.48} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Architectural warm amber brass & frosted alabaster gallery sconce adding intimate interior glow.
 */
export function MuseumAmberSconce({
  position,
  rotationY = 0,
  lightIntensity = 1.65,
  lightColor = '#FFD7A3',
}: {
  position: [number, number, number];
  rotationY?: number;
  lightIntensity?: number;
  lightColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} raycast={() => null}>
      {/* Teak wood & brass mounting backplate */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[0.2, 0.34, 0.035]} />
        <meshStandardMaterial color="#6A3E24" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <boxGeometry args={[0.14, 0.28, 0.024]} />
        <meshPhysicalMaterial color="#B89050" metalness={0.76} roughness={0.28} />
      </mesh>
      {/* Frosted warm alabaster half-cylinder diffuser */}
      <mesh position={[0, 0.02, 0.06]}>
        <cylinderGeometry args={[0.085, 0.065, 0.24, 14, 1, false, -Math.PI / 2, Math.PI]} />
        <meshStandardMaterial
          color="#FFF7EA"
          emissive={lightColor}
          emissiveIntensity={1.35}
          roughness={0.32}
        />
      </mesh>
      <pointLight
        position={[0, 0.14, 0.42]}
        color={lightColor}
        intensity={lightIntensity}
        distance={9}
        decay={2}
      />
    </group>
  );
}

/**
 * Floating luminous golden-amber dust motes drifting softly inside warm interior gallery lightbeams.
 */
export function InteriorAmberMotes({
  count = 95,
  spreadX = 14,
  spreadZ = 14,
  maxHeight = 6.0,
  color = '#FFE0AE',
  reducedMotion = false,
  paused = false,
}: {
  count?: number;
  spreadX?: number;
  spreadZ?: number;
  maxHeight?: number;
  color?: string;
  reducedMotion?: boolean;
  paused?: boolean;
}) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 3);
    let s = 1941;
    for (let i = 0; i < count; i++) {
      s = (s * 48271) % 2147483647;
      pos[i * 3 + 0] = (((s % 1000) / 1000) - 0.5) * spreadX;
      s = (s * 48271) % 2147483647;
      pos[i * 3 + 1] = 0.5 + ((s % 1000) / 1000) * maxHeight;
      s = (s * 48271) % 2147483647;
      pos[i * 3 + 2] = (((s % 1000) / 1000) - 0.5) * spreadZ - 2.0;

      s = (s * 48271) % 2147483647;
      seed[i * 3 + 0] = (s % 1000) / 1000;
      s = (s * 48271) % 2147483647;
      seed[i * 3 + 1] = 0.45 + ((s % 1000) / 1000) * 0.85;
      seed[i * 3 + 2] = 0.85 + ((s % 1000) / 1000) * 1.25;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    return g;
  }, [count, spreadX, spreadZ, maxHeight]);

  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const initialUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (matRef.current) matRef.current.uniforms.uColor.value.set(color);
  }, [color]);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  useFrame((_, delta) => {
    if (reducedMotion || paused || !matRef.current) return;
    matRef.current.uniforms.uTime.value += Math.min(0.08, delta);
  });

  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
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
            float phase = uTime * 0.22 * aSeed.y + aSeed.x * 6.2831;
            p.x += cos(phase) * 0.24;
            p.y += sin(phase * 0.7) * 0.18;
            p.z += sin(phase * 0.85) * 0.2;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp((22.0 * aSeed.z) / max(1.2, -mv.z), 1.4, 5.6);
            gl_Position = projectionMatrix * mv;
            vAlpha = 0.45 + 0.55 * sin(phase);
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.08, d);
            gl_FragColor = vec4(uColor, soft * vAlpha * 0.44);
          }
        `}
      />
    </points>
  );
}

let BOTANICAL_FOLIAGE_CACHE: {
  broadleafMap: THREE.CanvasTexture;
  cypressMap: THREE.CanvasTexture;
  shrubMap: THREE.CanvasTexture;
} | null = null;

/**
 * Generates high-detail procedural alpha-cutout botanical leaf-sprig textures (`CanvasTexture`)
 * for realistic sunlit oak/olive boughs, tufted Mediterranean cypress needles, and woodland ferns.
 */
export function createBotanicalFoliageTextures(maxAnisotropy = 4): {
  broadleafMap: THREE.CanvasTexture;
  cypressMap: THREE.CanvasTexture;
  shrubMap: THREE.CanvasTexture;
} {
  if (BOTANICAL_FOLIAGE_CACHE) return BOTANICAL_FOLIAGE_CACHE;

  let seed = 191907;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed % 10000) / 10000;
  };

  const paintLeaf = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    len: number,
    wid: number,
    fillHex: string,
    veinHex: string
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(wid * 0.85, -len * 0.25, wid * 0.92, -len * 0.72, 0, -len);
    ctx.bezierCurveTo(-wid * 0.92, -len * 0.72, -wid * 0.85, -len * 0.25, 0, 0);
    ctx.closePath();
    ctx.fillStyle = fillHex;
    ctx.fill();

    // Fine leaf midrib highlight for organic micro-depth
    ctx.strokeStyle = veinHex;
    ctx.lineWidth = Math.max(1, wid * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.08);
    ctx.lineTo(0, -len * 0.86);
    ctx.stroke();
    ctx.restore();
  };

  // 1. Broadleaf oak & Mediterranean olive sprig cluster (256x256 alpha cutout)
  const blCanvas = document.createElement('canvas');
  blCanvas.width = 256;
  blCanvas.height = 256;
  const blCtx = blCanvas.getContext('2d')!;
  blCtx.clearRect(0, 0, 256, 256);

  // Subtle inner woody twiglet forks anchored near spray center
  blCtx.strokeStyle = '#3B2D22';
  blCtx.lineCap = 'round';
  for (let t = 0; t < 11; t++) {
    const a = (t / 11) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const len = 46 + rand() * 44;
    blCtx.lineWidth = 2.2 + rand() * 1.4;
    blCtx.beginPath();
    blCtx.moveTo(128, 134);
    blCtx.quadraticCurveTo(
      128 + Math.cos(a + 0.2) * len * 0.5,
      134 + Math.sin(a + 0.2) * len * 0.5,
      128 + Math.cos(a) * len,
      134 + Math.sin(a) * len
    );
    blCtx.stroke();
  }

  // Layered leaves (deep shaded heart -> olive base -> mid olive -> sunlit tip highlights; tinted cleanly by instanceColor)
  const leafRings = [
    { count: 44, rMin: 0, rMax: 34, len: 34, wid: 15, fill: '#667458', vein: '#4E5B42' },
    { count: 42, rMin: 12, rMax: 52, len: 30, wid: 13.5, fill: '#94A087', vein: '#74806A' },
    { count: 56, rMin: 28, rMax: 80, len: 28, wid: 12, fill: '#C5CEB7', vein: '#A0AA94' },
    { count: 48, rMin: 48, rMax: 98, len: 25, wid: 10.5, fill: '#EAEEE0', vein: '#CBD2BF' },
  ];
  for (const ring of leafRings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rand() * 0.5;
      const dist = ring.rMin + rand() * (ring.rMax - ring.rMin);
      const lx = 128 + Math.cos(a) * dist;
      const ly = 130 + Math.sin(a) * dist;
      const leafAngle = a + Math.PI / 2 + (rand() - 0.5) * 0.85;
      const scale = 0.84 + rand() * 0.44;
      paintLeaf(
        blCtx,
        lx,
        ly,
        leafAngle,
        ring.len * scale,
        ring.wid * scale,
        ring.fill,
        ring.vein
      );
    }
  }

  // 2. Mediterranean cypress needle plume spray (256x256 alpha cutout)
  const cyCanvas = document.createElement('canvas');
  cyCanvas.width = 256;
  cyCanvas.height = 256;
  const cyCtx = cyCanvas.getContext('2d')!;
  cyCtx.clearRect(0, 0, 256, 256);

  cyCtx.strokeStyle = '#382B21';
  cyCtx.lineWidth = 3.6;
  cyCtx.beginPath();
  cyCtx.moveTo(128, 228);
  cyCtx.lineTo(128, 36);
  cyCtx.stroke();

  const needleColors = ['#7C8A70', '#9FAE92', '#C2CEB5', '#DBE2D0'];
  for (let i = 0; i < 215; i++) {
    const t = i / 215; // bottom to top
    const stemY = 216 - t * 178;
    const spread = (1 - t * 0.52) * 92;
    const side = i % 2 === 0 ? -1 : 1;
    const bx = 128 + side * (rand() * spread * 0.72) + (rand() - 0.5) * 14;
    const by = stemY + (rand() - 0.5) * 16;
    const tilt = side * (0.22 + rand() * 0.68);
    const col = needleColors[Math.min(3, Math.floor(rand() * 4))];
    paintLeaf(
      cyCtx,
      bx,
      by,
      tilt,
      26 + rand() * 20,
      6.4 + rand() * 4.4,
      col,
      '#68755E'
    );
  }

  // 3. Undergrowth woodland fern & maquis shrub spray (256x256 alpha cutout)
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const shCtx = shCanvas.getContext('2d')!;
  shCtx.clearRect(0, 0, 256, 256);

  for (let f = 0; f < 20; f++) {
    const a = -Math.PI * 0.48 + (f / 19) * Math.PI * 0.96 + (rand() - 0.5) * 0.08;
    const frondLen = 88 + rand() * 38;
    const stemX = 128 + (rand() - 0.5) * 20;
    const stemY = 228;
    for (let p = 0; p < 8; p++) {
      const pf = (p + 1.0) / 9.2;
      const px = stemX + Math.sin(a) * frondLen * pf;
      const py = stemY - Math.cos(a) * frondLen * pf;
      const fill = pf > 0.65 ? '#E2E7D6' : pf < 0.3 ? '#839175' : '#AEB99F';
      paintLeaf(shCtx, px, py, a + (p % 2 === 0 ? 0.55 : -0.55), 25 * (1 - pf * 0.32), 10.2, fill, '#7B876E');
    }
  }

  const mkTex = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  };

  BOTANICAL_FOLIAGE_CACHE = {
    broadleafMap: mkTex(blCanvas),
    cypressMap: mkTex(cyCanvas),
    shrubMap: mkTex(shCanvas),
  };
  return BOTANICAL_FOLIAGE_CACHE;
}

/**
 * Architectural dark-bronze museum track spotlight fixture suspended on a ceiling rail.
 * Replaces abstract floating white circles with authentic gallery hardware.
 */
export function MuseumTrackSpotlight({
  position,
  aimX = 0,
  aimZ = 0,
  bulbColor = '#FFF2D6',
}: {
  position: [number, number, number];
  aimX?: number;
  aimZ?: number;
  bulbColor?: string;
}) {
  return (
    <group position={position} raycast={() => null}>
      {/* Vertical mounting stem */}
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.16, 8]} />
        <meshStandardMaterial color="#2C2722" metalness={0.75} roughness={0.34} />
      </mesh>
      {/* Articulated cylindrical bronze lamp housing */}
      <group position={[0, -0.18, 0]} rotation={[0.38 + aimZ, aimX, 0.14]}>
        <mesh>
          <cylinderGeometry args={[0.072, 0.082, 0.24, 14]} />
          <meshPhysicalMaterial color="#36302A" metalness={0.78} roughness={0.32} />
        </mesh>
        {/* Brushed brass baffle collar */}
        <mesh position={[0, -0.11, 0]}>
          <cylinderGeometry args={[0.076, 0.076, 0.028, 14]} />
          <meshPhysicalMaterial color="#B59156" metalness={0.82} roughness={0.26} />
        </mesh>
        {/* Warm recessed halogen lens */}
        <mesh position={[0, -0.125, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.064, 12]} />
          <meshStandardMaterial
            color="#FFF7E8"
            emissive={bulbColor}
            emissiveIntensity={1.45}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Conservation-grade museum glass display vitrine with slim patinated bronze frame stiles.
 * Always raycast-disabled (`raycast={() => null}`) so clicking passes cleanly to the artefact inside.
 */
export function MuseumDisplayVitrine({
  position = [0, 0, 0],
  width = 0.92,
  height = 0.96,
  depth = 0.92,
  yBase = 0.96,
  isSoftwareGl = false,
  highlighted = false,
}: {
  position?: [number, number, number];
  width?: number;
  height?: number;
  depth?: number;
  yBase?: number;
  isSoftwareGl?: boolean;
  highlighted?: boolean;
}) {
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const yCenter = yBase + height * 0.5;
  const yTop = yBase + height;
  const frameHex = highlighted ? '#A88346' : '#6A563C';
  const stileW = 0.015;
  const railH = 0.016;

  return (
    <group position={position} raycast={() => null}>
      {/* Tempered low-iron conservation glass enclosure */}
      <mesh position={[0, yCenter, 0]} renderOrder={3}>
        <boxGeometry args={[width, height, depth]} />
        <meshPhysicalMaterial
          color="#DCE6EC"
          transparent
          opacity={highlighted ? 0.09 : isSoftwareGl ? 0.12 : 0.16}
          roughness={0.04}
          metalness={0.06}
          clearcoat={1}
          clearcoatRoughness={0.04}
          reflectivity={0.92}
          depthWrite={false}
        />
      </mesh>

      {/* Four slim patinated antique bronze corner stiles */}
      {[
        [-halfW, -halfD],
        [halfW, -halfD],
        [-halfW, halfD],
        [halfW, halfD],
      ].map(([cx, cz], idx) => (
        <mesh key={`vitrine-stile-${idx}`} position={[cx, yCenter, cz]}>
          <boxGeometry args={[stileW, height + railH, stileW]} />
          <meshPhysicalMaterial color={frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
      ))}

      {/* Top & bottom bronze frame perimeter rails */}
      {[yBase + railH * 0.5, yTop].map((ry, rIdx) => (
        <group key={`vitrine-rail-${rIdx}`} position={[0, ry, 0]}>
          <mesh position={[0, 0, halfD]}>
            <boxGeometry args={[width + stileW, railH, stileW]} />
            <meshPhysicalMaterial color={frameHex} metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, -halfD]}>
            <boxGeometry args={[width + stileW, railH, stileW]} />
            <meshPhysicalMaterial color={frameHex} metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[halfW, 0, 0]}>
            <boxGeometry args={[stileW, railH, depth + stileW]} />
            <meshPhysicalMaterial color={frameHex} metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[-halfW, 0, 0]}>
            <boxGeometry args={[stileW, railH, depth + stileW]} />
            <meshPhysicalMaterial color={frameHex} metalness={0.78} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Subtle top bronze valance cap + warm 3000K recessed conservation LED bar */}
      <mesh position={[0, yTop - 0.022, halfD - 0.06]}>
        <boxGeometry args={[width * 0.72, 0.016, 0.032]} />
        <meshStandardMaterial
          color="#FFF7E4"
          emissive="#FFD898"
          emissiveIntensity={highlighted ? 1.15 : 0.72}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

const ASHLAR_LIMESTONE_CACHE = new Map<string, PbrMaterialMaps>();

/**
 * Generates razor-sharp architectural ashlar travertine / precast limestone facade maps
 * with recessed dark shadow-reveal courses (`2.5cm`), fine bevels, and calibrated roughness.
 */
export function createAshlarLimestonePbrMaps(
  options: {
    stoneHex?: string;
    jointHex?: string;
    cols?: number;
    rows?: number;
    bondOffset?: number;
    repeat?: [number, number];
    size?: number;
    seed?: number;
    maxAnisotropy?: number;
  } = {}
): PbrMaterialMaps {
  const {
    stoneHex = '#D7CFC0',
    jointHex = '#48433B',
    cols = 4,
    rows = 6,
    bondOffset = 0.5,
    repeat = [1, 1],
    size = 256,
    seed = 1918,
    maxAnisotropy = 4,
  } = options;

  const cacheKey = `${stoneHex}|${jointHex}|${cols}x${rows}|${bondOffset}|${repeat[0]}x${repeat[1]}|${size}|${seed}`;
  const cached = ASHLAR_LIMESTONE_CACHE.get(cacheKey);
  if (cached) {
    return {
      map: cached.map,
      normalMap: cached.normalMap,
      roughnessMap: cached.roughnessMap,
      dispose: () => {},
    };
  }

  const [sr, sg, sb] = hexToRgb(stoneHex);
  const [jr, jg, jb] = hexToRgb(jointHex);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      const s = computeAshlarLimestoneSample(u, v, {
        cols,
        rows,
        bondOffset,
        seed,
      });
      heights[idx] = s.height;

      let r: number;
      let g: number;
      let b: number;
      let roughVal: number;

      if (s.isRevealJoint) {
        r = jr;
        g = jg;
        b = jb;
        roughVal = 0.94;
      } else {
        const mineral = (s.porosity - 0.5) * 20;
        r = sr * s.blockShade + mineral;
        g = sg * s.blockShade + mineral * 0.95;
        b = sb * s.blockShade + mineral * 0.88;
        roughVal = 0.48 + (1 - s.bevelMask) * 0.16 + (0.5 - s.porosity) * 0.12;
      }

      albedoImg.data[p + 0] = Math.max(0, Math.min(255, Math.round(r)));
      albedoImg.data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedoImg.data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedoImg.data[p + 3] = 255;

      const rByte = Math.round(Math.max(0.15, Math.min(0.98, roughVal)) * 255);
      roughImg.data[p + 0] = rByte;
      roughImg.data[p + 1] = rByte;
      roughImg.data[p + 2] = rByte;
      roughImg.data[p + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const normalRgba = buildTangentNormalMapFromHeightfield(heights, size, size, 3.2);
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);
  normalImg.data.set(normalRgba);
  normalCtx.putImageData(normalImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.anisotropy = Math.min(4, maxAnisotropy);
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeat[0], repeat[1]);
  normalMap.anisotropy = Math.min(4, maxAnisotropy);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat[0], repeat[1]);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  const res: PbrMaterialMaps = { map, normalMap, roughnessMap, dispose: () => {} };
  ASHLAR_LIMESTONE_CACHE.set(cacheKey, res);
  return res;
}

const CURTAIN_INTERIOR_BAY_CACHE: {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} | null = null;

/**
 * Generates paired architectural museum interior backdrop & tungsten wall-washer emissive maps
 * viewed through the curved 2-story bronze-mullioned curtain wall, replacing flat solid wall washes
 * with coffered lighting scallops, dark framed gallery alcoves, and warm exhibition depth.
 */
export function createCurtainWallInteriorBayMaps(maxAnisotropy = 4): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  if (CURTAIN_INTERIOR_BAY_CACHE) return CURTAIN_INTERIOR_BAY_CACHE;

  const w = 512;
  const h = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const aCtx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const eCtx = emissiveCanvas.getContext('2d')!;

  // Base dark architectural gallery shell (#24211E)
  aCtx.fillStyle = '#2A2622';
  aCtx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#080604';
  eCtx.fillRect(0, 0, w, h);

  // Two tiled museum gallery bays side-by-side (left = framed illuminated exhibit wall, right = dark corridor bay)
  const bayWidth = w / 2;
  for (let b = 0; b < 2; b++) {
    const bx = b * bayWidth;

    // Honed warm limestone gallery wall panel
    const wallGrad = aCtx.createLinearGradient(0, 18, 0, h - 18);
    wallGrad.addColorStop(0, '#D4C2A6');
    wallGrad.addColorStop(0.28, '#9A8870');
    wallGrad.addColorStop(0.76, '#625648');
    wallGrad.addColorStop(1, '#3B342D');
    aCtx.fillStyle = wallGrad;
    aCtx.fillRect(bx + 18, 16, bayWidth - 36, h - 32);

    // Warm 3000K upper wall-washer parabolic light scallop in emissive map
    const washGrad = eCtx.createRadialGradient(
      bx + bayWidth * 0.5,
      26,
      10,
      bx + bayWidth * 0.5,
      58,
      bayWidth * 0.55
    );
    washGrad.addColorStop(0, '#FFD89A');
    washGrad.addColorStop(0.45, '#8A5D2E');
    washGrad.addColorStop(1, '#0A0705');
    eCtx.fillStyle = washGrad;
    eCtx.fillRect(bx + 18, 16, bayWidth - 36, h * 0.65);

    if (b === 0) {
      // Illuminated framed archival display niche inside gallery bay
      aCtx.fillStyle = '#201C18';
      aCtx.fillRect(bx + bayWidth * 0.27, 72, bayWidth * 0.46, 110);
      aCtx.fillStyle = '#B89B74';
      aCtx.fillRect(bx + bayWidth * 0.3, 80, bayWidth * 0.4, 94);

      eCtx.fillStyle = '#C99554';
      eCtx.fillRect(bx + bayWidth * 0.3, 80, bayWidth * 0.4, 94);
    } else {
      // Deep shadowed museum corridor doorway / threshold frame creating authentic depth contrast
      aCtx.fillStyle = '#181614';
      aCtx.fillRect(bx + bayWidth * 0.3, 64, bayWidth * 0.4, h - 80);
      aCtx.strokeStyle = '#383028';
      aCtx.lineWidth = 4;
      aCtx.strokeRect(bx + bayWidth * 0.3, 64, bayWidth * 0.4, h - 80);

      // Faint inner corridor warm floor bounce
      const doorGlow = eCtx.createLinearGradient(0, 64, 0, h - 16);
      doorGlow.addColorStop(0, '#3C2814');
      doorGlow.addColorStop(0.6, '#140E08');
      doorGlow.addColorStop(1, '#060504');
      eCtx.fillStyle = doorGlow;
      eCtx.fillRect(bx + bayWidth * 0.31, 66, bayWidth * 0.38, h - 82);
    }

    // Structural dark bronze-clad interior pilaster column between bays
    aCtx.fillStyle = '#231F1B';
    aCtx.fillRect(bx, 0, 18, h);
    aCtx.fillRect(bx + bayWidth - 18, 0, 18, h);

    // Dark architectural ceiling slab band at top
    aCtx.fillStyle = '#1F1C19';
    aCtx.fillRect(bx, 0, bayWidth, 18);
    eCtx.fillStyle = '#120D08';
    eCtx.fillRect(bx, 0, bayWidth, 16);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(14, 2);
  map.anisotropy = Math.min(4, maxAnisotropy);
  map.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(14, 2);
  emissiveMap.anisotropy = Math.min(4, maxAnisotropy);
  emissiveMap.needsUpdate = true;

  return { map, emissiveMap };
}

/**
 * Low architectural honed Belgian bluestone & bronze planter pedestal with manicured olive foliage
 * flanking monumental museum portal staircases (replacing stylized vase urns).
 */
export function ArchitecturalBluestonePlanter({
  position,
  scale = 1,
  stoneHex = '#434548',
  foliageMap,
  isSoftwareGl = false,
}: {
  position: [number, number, number];
  scale?: number;
  stoneHex?: string;
  foliageMap?: THREE.CanvasTexture;
  isSoftwareGl?: boolean;
}) {
  return (
    <group position={position} scale={scale} raycast={() => null}>
      {/* Contact grounding shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <planeGeometry args={[0.92, 0.92]} />
        <meshBasicMaterial color="#24221F" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      {/* Honed Belgian bluestone planter plinth box */}
      <mesh position={[0, 0.25, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[0.74, 0.5, 0.74]} />
        <meshStandardMaterial color={stoneHex} roughness={0.74} metalness={0.06} />
      </mesh>
      {/* Dark bronze recessed coping reveal collar */}
      <mesh position={[0, 0.51, 0]}>
        <boxGeometry args={[0.78, 0.045, 0.78]} />
        <meshStandardMaterial color="#2C2620" metalness={0.72} roughness={0.34} />
      </mesh>
      {/* Mulched soil bed */}
      <mesh position={[0, 0.525, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.64, 0.64]} />
        <meshStandardMaterial color="#342B23" roughness={0.96} />
      </mesh>
      {/* Crossed botanical olive shrub foliage cards */}
      {[0, Math.PI / 3, (Math.PI * 2) / 3].map((rotY, idx) => (
        <mesh key={`planter-leaf-${idx}`} position={[0, 0.74, 0]} rotation={[0, rotY, 0]}>
          <planeGeometry args={[0.62, 0.52]} />
          <meshStandardMaterial
            map={foliageMap}
            alphaTest={0.35}
            side={THREE.DoubleSide}
            color={idx === 0 ? '#3C4E2B' : '#4B5E35'}
            roughness={0.86}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Architectural foreground specimen palm or columnar cypress grounded inside a limestone & bronze
 * planter curb with manicured evergreen hedge collar and warm `3000K` botanical trunk uplight.
 */
export function ArchitecturalUplightSpecimenTree({
  position,
  height,
  radius = 0.24,
  species = 'palm',
  barkTex,
  foliageMap,
  uplightStrength = 0.65,
  isSoftwareGl = false,
}: {
  position: [number, number, number];
  height: number;
  radius?: number;
  species?: 'palm' | 'cypress';
  barkTex: THREE.CanvasTexture;
  foliageMap: THREE.CanvasTexture;
  uplightStrength?: number;
  isSoftwareGl?: boolean;
}) {
  const palmFronds = useMemo(() => {
    const arr: Array<{ yaw: number; pitch: number; length: number; scaleW: number }> = [];
    if (species !== 'palm') return arr;
    const count = 12;
    for (let i = 0; i < count; i++) {
      const tier = i < 4 ? 0 : i < 8 ? 1 : 2;
      const tierCount = 4;
      const idxInTier = i % tierCount;
      arr.push({
        yaw: (idxInTier / tierCount) * Math.PI * 2 + tier * 0.52,
        pitch: tier === 0 ? 0.44 : tier === 1 ? 0.78 : 1.14,
        length: tier === 0 ? 2.15 : tier === 1 ? 2.55 : 1.95,
        scaleW: tier === 0 ? 1.02 : tier === 1 ? 1.18 : 0.94,
      });
    }
    return arr;
  }, [species]);

  return (
    <group position={position} raycast={() => null}>
      {/* Contact grounding shadow pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[1.38, 1.38]} />
        <meshBasicMaterial color="#1F1D1A" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      {/* Low Architectural Belgian Bluestone Square Planter Curb */}
      <mesh position={[0, 0.11, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[1.14, 0.22, 1.14]} />
        <meshStandardMaterial color="#434548" roughness={0.76} metalness={0.06} />
      </mesh>
      <mesh position={[0, 0.23, 0]}>
        <boxGeometry args={[1.18, 0.032, 1.18]} />
        <meshStandardMaterial color="#2C2620" metalness={0.72} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.242, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.02, 1.02]} />
        <meshStandardMaterial color="#332B23" roughness={0.96} />
      </mesh>
      {/* Crisp botanical low ornamental hedge skirt matching gateway planters */}
      {[0, Math.PI / 3, (Math.PI * 2) / 3].map((rotY, idx) => (
        <mesh key={`curb-shrub-${idx}`} position={[0, 0.42, 0]} rotation={[0, rotY, 0]}>
          <planeGeometry args={[0.98, 0.46]} />
          <meshStandardMaterial
            map={foliageMap}
            alphaTest={0.34}
            side={THREE.DoubleSide}
            color={idx === 0 ? '#314223' : '#3E502B'}
            roughness={0.88}
          />
        </mesh>
      ))}

      {/* Recessed Ground Architectural Uplight Fixture + Subtle Warm Amber Upwash */}
      <mesh position={[0.36, 0.248, 0.34]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.075, 10]} />
        <meshStandardMaterial
          color="#FFF7E4"
          emissive="#FFC678"
          emissiveIntensity={0.8 + uplightStrength * 1.1}
          roughness={0.2}
        />
      </mesh>
      {!isSoftwareGl && (
        <VolumetricLightShaft
          position={[0.14, height * 0.44, 0.12]}
          rotation={[0.05, 0, -0.04]}
          topRadius={1.15}
          bottomRadius={0.2}
          height={height * 0.76}
          color="#FFD08E"
          opacity={Math.min(0.14, 0.03 + uplightStrength * 0.085)}
        />
      )}

      {species === 'palm' ? (
        <group>
          {/* Slender two-tier tapered palm trunk in weathered natural grey-brown bark */}
          <mesh position={[0, height * 0.26, 0]} castShadow={!isSoftwareGl} receiveShadow>
            <cylinderGeometry args={[radius * 0.78, radius * 0.96, height * 0.52, 14]} />
            <meshStandardMaterial
              map={barkTex}
              color="#5E4D3E"
              emissive="#8F5E2B"
              emissiveIntensity={0.04 + uplightStrength * 0.14}
              roughness={0.94}
            />
          </mesh>
          <mesh
            position={[0.04, height * 0.75, -0.02]}
            rotation={[0.018, 0, -0.026]}
            castShadow={!isSoftwareGl}
            receiveShadow
          >
            <cylinderGeometry args={[radius * 0.54, radius * 0.78, height * 0.5, 14]} />
            <meshStandardMaterial
              map={barkTex}
              color="#58483A"
              emissive="#825628"
              emissiveIntensity={0.03 + uplightStrength * 0.11}
              roughness={0.94}
            />
          </mesh>
          {/* Fibrous palm crownshaft & warm leaf sheath */}
          <mesh position={[0.05, height - 0.14, -0.03]}>
            <cylinderGeometry args={[radius * 0.82, radius * 0.62, 0.56, 12]} />
            <meshStandardMaterial color="#4B3C2F" roughness={0.95} />
          </mesh>
          {/* Dense arching two-segment pinnate palm fronds */}
          <group position={[0.05, height + 0.05, -0.03]}>
            {palmFronds.map((fr, idx) => (
              <group key={`frond-${idx}`} rotation={[0, fr.yaw, 0]}>
                {/* Rising inner petiole & base leaflets */}
                <mesh
                  position={[0, Math.cos(fr.pitch) * fr.length * 0.24, Math.sin(fr.pitch) * fr.length * 0.28]}
                  rotation={[fr.pitch - Math.PI / 2, 0, 0]}
                >
                  <planeGeometry args={[fr.scaleW * 0.88, fr.length * 0.54]} />
                  <meshStandardMaterial
                    map={foliageMap}
                    alphaTest={0.34}
                    side={THREE.DoubleSide}
                    color={idx % 2 === 0 ? '#44572F' : '#384926'}
                    emissive="#875C29"
                    emissiveIntensity={0.03 + uplightStrength * 0.12}
                    roughness={0.78}
                  />
                </mesh>
                {/* Gracefully drooping outer frond plume */}
                <mesh
                  position={[
                    0,
                    Math.cos(fr.pitch) * fr.length * 0.42 - 0.28,
                    Math.sin(fr.pitch) * fr.length * 0.72,
                  ]}
                  rotation={[fr.pitch - Math.PI / 2 + 0.48, 0, 0]}
                >
                  <planeGeometry args={[fr.scaleW * 0.96, fr.length * 0.6]} />
                  <meshStandardMaterial
                    map={foliageMap}
                    alphaTest={0.34}
                    side={THREE.DoubleSide}
                    color={idx % 2 === 0 ? '#4E6237' : '#3E4F2B'}
                    emissive="#875C29"
                    emissiveIntensity={0.02 + uplightStrength * 0.09}
                    roughness={0.78}
                  />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ) : (
        <group>
          <mesh position={[0, height * 0.28, 0]} castShadow={!isSoftwareGl}>
            <cylinderGeometry args={[radius * 0.64, radius * 0.96, height * 0.56, 12]} />
            <meshStandardMaterial
              map={barkTex}
              color="#554436"
              emissive="#8A5726"
              emissiveIntensity={0.04 + uplightStrength * 0.14}
              roughness={0.94}
            />
          </mesh>
          {/* Feathered botanical cypress canopy planes + slim tapered core */}
          {[0, 1, 2, 3, 4, 5].map((tIdx) => {
            const f = tIdx / 5;
            const wTier = (1 - f * 0.58) * 1.24;
            const yTier = height * (0.26 + f * 0.66);
            return (
              <group key={`cyp-tier-${tIdx}`} position={[0, yTier, 0]} rotation={[0, tIdx * 0.72, 0]}>
                {[0, Math.PI / 3, (Math.PI * 2) / 3].map((rotY, pIdx) => (
                  <mesh key={`cyp-pl-${pIdx}`} rotation={[0, rotY, 0]}>
                    <planeGeometry args={[wTier, 1.52 - f * 0.28]} />
                    <meshStandardMaterial
                      map={foliageMap}
                      alphaTest={0.32}
                      side={THREE.DoubleSide}
                      color={tIdx % 2 === 0 ? '#2F4023' : '#394C2A'}
                      emissive="#745125"
                      emissiveIntensity={tIdx < 2 ? 0.03 + uplightStrength * 0.12 : 0.02}
                      roughness={0.86}
                    />
                  </mesh>
                ))}
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}

export interface MuseumInteractiveDoorwayProps {
  position: [number, number, number];
  rotationY?: number;
  eyebrow: string;
  label: string;
  subtitle?: string;
  variant?: 'courtyard' | 'pavilion' | 'vestibule' | 'rotunda' | 'chamber';
  scale?: number;
  isSoftwareGl?: boolean;
  onActivate: () => void;
  onHover?: (text: string | null) => void;
}

/**
 * Reusable grounded architectural 3D doorway with bluestone sill, honed limestone piers,
 * dark bronze portal jambs, half-open glazed double doors, directional lintel plaque,
 * and glowing interior threshold vista so visitors can visibly navigate between all museum zones.
 */
export function MuseumInteractiveDoorway({
  position,
  rotationY = 0,
  eyebrow,
  label,
  subtitle,
  variant = 'rotunda',
  scale = 1,
  isSoftwareGl = false,
  onActivate,
  onHover,
}: MuseumInteractiveDoorwayProps) {
  const [hovered, setHovered] = useState(false);

  const plaqueTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#181410';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = variant === 'pavilion' ? '#C4DFEE' : '#D9B675';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

      ctx.fillStyle = variant === 'pavilion' ? '#B9D6EA' : '#D8B474';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(eyebrow.toUpperCase(), canvas.width / 2, 56);

      ctx.fillStyle = '#FAF6EE';
      ctx.font = '600 40px Georgia, serif';
      ctx.fillText(label, canvas.width / 2, 114);

      if (subtitle) {
        ctx.fillStyle = '#C9BEAA';
        ctx.font = '500 20px system-ui, -apple-system, sans-serif';
        ctx.fillText(subtitle.slice(0, 48), canvas.width / 2, 156);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [eyebrow, label, subtitle, variant]);

  useEffect(() => {
    return () => {
      plaqueTex.dispose();
    };
  }, [plaqueTex]);

  const portalTone =
    variant === 'pavilion'
      ? {
          vistaColor: '#7D97B8',
          vistaEmissive: '#476385',
          frameHex: '#231E1A',
          stoneHex: '#EBE4D6',
          trimGlow: '#D4E4F5',
        }
      : variant === 'rotunda'
      ? {
          vistaColor: '#FFF3DC',
          vistaEmissive: '#E3B96E',
          frameHex: '#241D17',
          stoneHex: '#EAE3D5',
          trimGlow: '#F2C97D',
        }
      : {
          vistaColor: '#FFF6E6',
          vistaEmissive: '#DDA95B',
          frameHex: '#251E18',
          stoneHex: '#E5DDD0',
          trimGlow: '#E8C47B',
        };

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {/* Grounded dark bluestone threshold sill */}
      <mesh position={[0, 0.04, 0.08]} receiveShadow>
        <boxGeometry args={[2.76, 0.08, 0.84]} />
        <meshStandardMaterial color="#383430" roughness={0.62} metalness={0.14} />
      </mesh>
      {/* Brass floor doorway strip */}
      <mesh position={[0, 0.085, 0.34]}>
        <boxGeometry args={[1.92, 0.015, 0.06]} />
        <meshStandardMaterial
          color="#C9A25B"
          emissive={hovered ? '#E0B96B' : '#856630'}
          emissiveIntensity={hovered ? 0.85 : 0.25}
          metalness={0.86}
          roughness={0.28}
        />
      </mesh>

      {/* Honed limestone outer surround piers & cornice */}
      <mesh position={[-1.24, 1.56, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[0.36, 3.04, 0.56]} />
        <meshStandardMaterial color={portalTone.stoneHex} roughness={0.78} metalness={0.04} />
      </mesh>
      <mesh position={[1.24, 1.56, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[0.36, 3.04, 0.56]} />
        <meshStandardMaterial color={portalTone.stoneHex} roughness={0.78} metalness={0.04} />
      </mesh>
      <mesh position={[0, 3.16, 0.04]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[2.98, 0.34, 0.72]} />
        <meshStandardMaterial color={portalTone.stoneHex} roughness={0.76} metalness={0.05} />
      </mesh>

      {/* Recessed dark architectural bronze casing */}
      <mesh position={[-0.98, 1.46, 0.05]}>
        <boxGeometry args={[0.1, 2.84, 0.48]} />
        <meshStandardMaterial color={portalTone.frameHex} metalness={0.76} roughness={0.32} />
      </mesh>
      <mesh position={[0.98, 1.46, 0.05]}>
        <boxGeometry args={[0.1, 2.84, 0.48]} />
        <meshStandardMaterial color={portalTone.frameHex} metalness={0.76} roughness={0.32} />
      </mesh>
      <mesh position={[0, 2.74, 0.05]}>
        <boxGeometry args={[2.06, 0.1, 0.48]} />
        <meshStandardMaterial color={portalTone.frameHex} metalness={0.76} roughness={0.32} />
      </mesh>

      {/* Realistic recessed vestibule interior (indirect warm stone, finished rear masonry) */}
      <mesh position={[0, 1.42, -0.22]}>
        <boxGeometry args={[1.96, 2.74, 0.14]} />
        <meshStandardMaterial
          color={variant === 'pavilion' ? '#3B4856' : '#57483A'}
          emissive={portalTone.vistaEmissive}
          emissiveIntensity={hovered ? 0.36 : 0.22}
          roughness={0.78}
        />
      </mesh>
      {/* Solid ashlar rear casing capping the back of the doorway from behind */}
      <mesh position={[0, 1.56, -0.32]} receiveShadow>
        <boxGeometry args={[2.86, 3.06, 0.16]} />
        <meshStandardMaterial color={portalTone.stoneHex} roughness={0.8} metalness={0.04} />
      </mesh>
      {/* Architectural bronze transom bar & subtle interior framing mullions */}
      <mesh position={[0, 2.26, -0.06]}>
        <boxGeometry args={[1.9, 0.075, 0.09]} />
        <meshStandardMaterial color={portalTone.frameHex} metalness={0.76} roughness={0.3} />
      </mesh>
      {[-0.45, 0, 0.45].map((mx, mIdx) => (
        <mesh key={`door-mullion-${mIdx}`} position={[mx, 2.49, -0.06]}>
          <boxGeometry args={[0.045, 0.44, 0.07]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.76} roughness={0.3} />
        </mesh>
      ))}
      {/* Subtle coffered transom light bar inside vestibule ceiling */}
      <mesh position={[0, 2.66, -0.09]}>
        <boxGeometry args={[1.64, 0.04, 0.08]} />
        <meshStandardMaterial
          color="#FFF3D9"
          emissive={portalTone.vistaEmissive}
          emissiveIntensity={hovered ? 0.95 : 0.62}
          roughness={0.22}
        />
      </mesh>
      {/* Interior floor & side-wall depth reveals inside the open door frame */}
      <mesh position={[-0.9, 1.42, -0.06]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.3, 2.66]} />
        <meshStandardMaterial color="#8A7A68" roughness={0.78} />
      </mesh>
      <mesh position={[0.9, 1.42, -0.06]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.3, 2.66]} />
        <meshStandardMaterial color="#8A7A68" roughness={0.78} />
      </mesh>

      {/* Half-open glazed bronze architectural double doors with brass handles */}
      <group position={[-0.92, 0.08, 0.14]} rotation={[0, hovered ? -0.58 : -0.34, 0]}>
        <mesh position={[0.45, 1.31, 0]}>
          <boxGeometry args={[0.88, 2.58, 0.05]} />
          <meshStandardMaterial
            color="#98AEC2"
            transparent
            opacity={0.36}
            roughness={0.08}
            metalness={0.18}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0.04, 1.31, 0]}>
          <boxGeometry args={[0.07, 2.58, 0.06]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0.86, 1.31, 0]}>
          <boxGeometry args={[0.07, 2.58, 0.06]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0.45, 2.56, 0]}>
          <boxGeometry args={[0.88, 0.08, 0.06]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0.45, 0.12, 0]}>
          <boxGeometry args={[0.88, 0.22, 0.06]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0.78, 1.12, 0.055]}>
          <cylinderGeometry args={[0.015, 0.015, 0.42, 10]} />
          <meshStandardMaterial color="#D8B36C" metalness={0.88} roughness={0.22} />
        </mesh>
      </group>

      <group position={[0.92, 0.08, 0.14]} rotation={[0, hovered ? 0.58 : 0.34, 0]}>
        <mesh position={[-0.45, 1.31, 0]}>
          <boxGeometry args={[0.88, 2.58, 0.05]} />
          <meshStandardMaterial
            color="#98AEC2"
            transparent
            opacity={0.36}
            roughness={0.08}
            metalness={0.18}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-0.04, 1.31, 0]}>
          <boxGeometry args={[0.07, 2.58, 0.06]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[-0.86, 1.31, 0]}>
          <boxGeometry args={[0.07, 2.58, 0.06]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[-0.45, 2.56, 0]}>
          <boxGeometry args={[0.88, 0.08, 0.06]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[-0.45, 0.12, 0]}>
          <boxGeometry args={[0.88, 0.22, 0.06]} />
          <meshStandardMaterial color={portalTone.frameHex} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[-0.78, 1.12, 0.055]}>
          <cylinderGeometry args={[0.015, 0.015, 0.42, 10]} />
          <meshStandardMaterial color="#D8B36C" metalness={0.88} roughness={0.22} />
        </mesh>
      </group>

      {/* Directional lintel sign plaque */}
      <mesh position={[0, 3.16, 0.415]}>
        <planeGeometry args={[2.35, 0.58]} />
        <meshStandardMaterial
          map={plaqueTex}
          roughness={0.34}
          metalness={0.12}
          emissive={hovered ? portalTone.trimGlow : '#2A2218'}
          emissiveIntensity={hovered ? 0.35 : 0.12}
        />
      </mesh>

      {/* Generous invisible pointer collider for smooth clicking */}
      <mesh
        position={[0, 1.62, 0.18]}
        onClick={(e) => {
          e.stopPropagation();
          onActivate();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
          onHover?.(`${eyebrow} · ${label}`);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
          onHover?.(null);
        }}
      >
        <boxGeometry args={[2.85, 3.35, 0.95]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * Slim brushed-brass & bronze elliptical orbital filaments framing museum gallery monoliths.
 */
export function KineticExhibitHalo({
  position = [0, 2.2, 0],
  scale = 1,
  reducedMotion = false,
  paused = false,
}: {
  position?: [number, number, number];
  scale?: number;
  reducedMotion?: boolean;
  paused?: boolean;
}) {
  const outerRingRef = useRef<THREE.Mesh | null>(null);
  const innerRingRef = useRef<THREE.Mesh | null>(null);

  useFrame((state) => {
    if (reducedMotion || paused) return;
    const t = state.clock.getElapsedTime();
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.11;
      outerRingRef.current.rotation.x = 0.54 + Math.sin(t * 0.25) * 0.05;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.16;
      innerRingRef.current.rotation.y = -0.38 + Math.cos(t * 0.22) * 0.05;
    }
  });

  return (
    <group position={position} scale={scale} raycast={() => null}>
      <mesh ref={outerRingRef} rotation={[0.54, 0.24, 0]}>
        <torusGeometry args={[2.35, 0.014, 12, 84]} />
        <meshStandardMaterial
          color="#C9A86A"
          metalness={0.86}
          roughness={0.26}
          emissive="#7A5F33"
          emissiveIntensity={0.14}
        />
      </mesh>
      <mesh ref={innerRingRef} rotation={[-0.42, -0.38, 0.3]}>
        <torusGeometry args={[1.82, 0.011, 10, 72]} />
        <meshStandardMaterial
          color="#9A7E52"
          metalness={0.82}
          roughness={0.32}
          emissive="#584323"
          emissiveIntensity={0.1}
        />
      </mesh>
    </group>
  );
}


