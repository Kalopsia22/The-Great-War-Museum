import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CURATORIAL_MEDIA } from '../../data/media';
import { ARTEFACTS, DOCUMENTARY_FILMS } from '../../data/museumAndArchive';
import type { ComputedAtmosphereLighting } from '../../utils/museumAtmosphere';
import {
  ATLAS_CAMPAIGN_PINS,
  AVIATION_HALL_STATIONS,
  ROOM_DOORWAY_ROUTES,
  type AtlasCampaignPinDef,
  type SpatialViewMode,
} from '../../utils/museumNavigation';
import { applyForensicExplodeSpread, buildCompositeArtefact } from './artefactBuilders';
import { computeBattleTerrainMapHeight } from '../../utils/museumProceduralGeometry';
import { getArtefactHotspots, stepCutawaySpread } from '../../utils/battleHallExhibits';
import {
  ATLAS_TABLE_HOTSPOTS,
  AUDITORIUM_HALL_HOTSPOTS,
  computeAtlasTableCutawayOffsets,
  computeAuditoriumStageCutawayOffsets,
} from '../../utils/atlasAuditoriumExhibits';
import { ArtefactHotspotPins3D, PedestalBrassPlaque } from './BattleVestibuleAndHall';
import {
  ArchitecturalCeramicMedallion,
  InteriorAmberMotes,
  MuseumAmberSconce,
  MuseumDisplayVitrine,
  MuseumInteractiveDoorway,
  MuseumTeakBench,
  MuseumTrackSpotlight,
  VolumetricLightShaft,
  createAshlarLimestonePbrMaps,
  createMarbleFloorPbrMaps,
  createPbrArchitecturalSurfaceMaps,
  createRotundaCeramicMosaicPbrMaps,
  createTeakWoodPbrMaps,
} from './museumMaterials';
import { sampleChamberCandlelight } from '../../utils/remembranceMonument';
import { RemembranceMonument3D } from './RemembranceMonument3D';

const WING_MEDIA_CACHE = new Map<string, THREE.Texture>();
const WING_MEDIA_PENDING = new Map<string, Promise<THREE.Texture | null>>();
const NORMAL_SCALE_STONE = new THREE.Vector2(0.55, 0.55);
const NORMAL_SCALE_TEAK = new THREE.Vector2(0.45, 0.45);

function useWingCuratorialTexture(imageKey: string): THREE.Texture | null {
  const { gl, invalidate } = useThree();
  const src = CURATORIAL_MEDIA[imageKey]?.src;
  const [tex, setTex] = useState<THREE.Texture | null>(() =>
    src ? WING_MEDIA_CACHE.get(src) ?? null : null
  );

  useEffect(() => {
    if (!src) {
      setTex(null);
      return;
    }
    const existing = WING_MEDIA_CACHE.get(src);
    if (existing) {
      setTex(existing);
      invalidate();
      return;
    }
    let cancelled = false;
    let pending = WING_MEDIA_PENDING.get(src);
    if (!pending) {
      const loader = new THREE.TextureLoader();
      const maxAniso = gl.capabilities.getMaxAnisotropy();
      pending = new Promise<THREE.Texture | null>((resolve) => {
        loader.load(
          src,
          (loaded) => {
            loaded.colorSpace = THREE.SRGBColorSpace;
            loaded.anisotropy = Math.min(4, maxAniso);
            loaded.wrapS = THREE.ClampToEdgeWrapping;
            loaded.wrapT = THREE.ClampToEdgeWrapping;
            loaded.needsUpdate = true;
            WING_MEDIA_CACHE.set(src, loaded);
            WING_MEDIA_PENDING.delete(src);
            resolve(loaded);
          },
          undefined,
          () => {
            WING_MEDIA_PENDING.delete(src);
            resolve(null);
          }
        );
      });
      WING_MEDIA_PENDING.set(src, pending);
    }

    pending.then((loaded) => {
      if (cancelled) return;
      setTex(loaded);
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => invalidate());
      } else {
        invalidate();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [src, gl, invalidate]);

  useEffect(() => {
    if (tex) invalidate();
  }, [tex, invalidate]);

  return tex;
}

function useCanvasPlaqueTexture(
  eyebrow: string,
  title: string,
  subtitle: string,
  accentHex = '#D8B474'
): THREE.CanvasTexture | null {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#181512';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

    ctx.strokeStyle = 'rgba(250, 246, 238, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = accentHex;
    ctx.font = '700 24px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(eyebrow.toUpperCase(), canvas.width / 2, 68);

    const cleanTitle = title.replace(/\s*\(\d{4}[^)]*\)\s*$/, '').trim();
    const displayTitle =
      cleanTitle.length > 52 ? `${cleanTitle.slice(0, 49).trimEnd()}…` : cleanTitle;
    const fontSize = displayTitle.length > 36 ? 34 : displayTitle.length > 26 ? 38 : 44;

    ctx.fillStyle = '#FAF6EE';
    ctx.font = `600 ${fontSize}px Georgia, "Times New Roman", serif`;
    ctx.fillText(displayTitle, canvas.width / 2, 134, canvas.width - 96);

    ctx.fillStyle = '#CFC5B3';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle.slice(0, 66), canvas.width / 2, 194, canvas.width - 96);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }, [eyebrow, title, subtitle, accentHex]);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  return tex;
}

function FramedArchivalPlate({
  position,
  rotationY,
  width = 2.6,
  height = 1.72,
  imageKey,
  eyebrow,
  title,
  hoverLabel,
  onClick,
  onHoverLabel,
}: {
  position: [number, number, number];
  rotationY: number;
  width?: number;
  height?: number;
  imageKey: string;
  eyebrow: string;
  title: string;
  hoverLabel: string;
  onClick?: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const plateTex = useWingCuratorialTexture(imageKey);
  const plaqueTex = useCanvasPlaqueTexture(eyebrow, title, 'Archival Exhibition Plate');
  const [hovered, setHovered] = useState(false);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!onClick) return;
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        if (onClick) document.body.style.cursor = 'pointer';
        onHoverLabel?.(hoverLabel);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = '';
        onHoverLabel?.(null);
      }}
    >
      {/* Brushed dark bronze frame surround */}
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[width + 0.24, height + 0.24, 0.09]} />
        <meshPhysicalMaterial
          color={hovered ? '#8F7143' : '#2D261F'}
          metalness={0.78}
          roughness={0.34}
        />
      </mesh>
      {/* Warm cream linen mat bevel */}
      <mesh position={[0, 0, 0.008]}>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.022]} />
        <meshStandardMaterial color="#EFEAE0" roughness={0.78} />
      </mesh>
      {/* High-resolution archival curatorial plate */}
      <mesh position={[0, 0, 0.024]}>
        <planeGeometry args={[width, height]} />
        {plateTex ? (
          <meshStandardMaterial
            key="plate-loaded"
            map={plateTex}
            emissive="#FFF8EB"
            emissiveMap={plateTex}
            emissiveIntensity={0.28}
            roughness={0.42}
            metalness={0.04}
          />
        ) : (
          <meshStandardMaterial key="plate-pending" color="#403B34" roughness={0.7} />
        )}
      </mesh>
      {/* Caption bronze plaque below frame */}
      {plaqueTex && (
        <mesh position={[0, -height * 0.5 - 0.28, 0.01]}>
          <planeGeometry args={[1.6, 0.36]} />
          <meshStandardMaterial map={plaqueTex} roughness={0.42} metalness={0.14} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Wing I: Cartographic Atlas Wing (1914–1945)
 * Octagonal limestone & mosaic gallery anchored by the Obsidian Meridian Table,
 * interactive 3D topographic relief terrain, rotating brass armillary meridian arcs,
 * and 7 clickable campaign year pins (1914..1945).
 */
function CartographicAtlas3DScene({
  lighting,
  selectedAtlasYear,
  cutawayActive = false,
  activeHotspotId = null,
  onSelectHotspot,
  isSoftwareGl,
  reducedMotion,
  paused,
  onSelectAtlasYear,
  onDoorwayGlide,
  onNavigatePortal,
  onHoverLabel,
}: {
  lighting: ComputedAtmosphereLighting;
  selectedAtlasYear: number;
  cutawayActive?: boolean;
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspotId: string | null) => void;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused: boolean;
  onSelectAtlasYear: (year: number) => void;
  onDoorwayGlide: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number,
    onBeforeSwitch?: () => void
  ) => void;
  onNavigatePortal?: (route: string) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl, invalidate } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const pbrSize = isSoftwareGl ? 96 : 192;
  const isDark = lighting.preset === 'twilight' || lighting.preset === 'spotlight';

  const ashlarPbr = useMemo(
    () =>
      createAshlarLimestonePbrMaps({
        stoneHex: isDark ? '#4E5158' : '#D3CBBB',
        jointHex: isDark ? '#27292E' : '#4A443C',
        repeat: [5, 2],
        size: pbrSize,
        seed: 1919,
        maxAnisotropy: maxAniso,
      }),
    [isDark, pbrSize, maxAniso]
  );

  const mosaicFloorPbr = useMemo(
    () => createRotundaCeramicMosaicPbrMaps(maxAniso, isSoftwareGl ? 128 : 256),
    [isSoftwareGl, maxAniso]
  );

  const teakPbr = useMemo(
    () =>
      createTeakWoodPbrMaps({
        repeat: [2, 1],
        size: pbrSize,
        seed: 1942,
        maxAnisotropy: maxAniso,
      }),
    [pbrSize, maxAniso]
  );

  const reliefPeriod: 'ww1' | 'ww2' = selectedAtlasYear >= 1939 ? 'ww2' : 'ww1';
  const mapWidth = 3.55;
  const mapDepth = 2.15;
  const reliefScale = 2.25;
  const tableSurfaceY = 0.96;

  const { terrainGeo, skirtGeo } = useMemo(() => {
    const segX = isSoftwareGl ? 44 : 72;
    const segZ = isSoftwareGl ? 30 : 48;
    const geo = new THREE.PlaneGeometry(mapWidth, mapDepth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const halfW = mapWidth * 0.5;
    const halfD = mapDepth * 0.5;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const nx = vx / halfW;
      const nz = vz / halfD;
      const h = computeBattleTerrainMapHeight(nx, nz, reliefPeriod);
      pos.setY(i, h * reliefScale);

      const t = Math.max(0, Math.min(1, (h - 0.012) / 0.21));
      const contour = Math.abs(((h * 42) % 1) - 0.5) < 0.068 ? 0.78 : 1.0;
      let r: number;
      let g: number;
      let b: number;
      if (h < 0.062) {
        r = 0.04 + t * 0.09;
        g = 0.14 + t * 0.18;
        b = 0.25 + t * 0.22;
      } else if (t < 0.46) {
        const lt = t / 0.46;
        r = 0.14 + lt * 0.14;
        g = 0.21 + lt * 0.12;
        b = 0.11 + lt * 0.07;
      } else {
        const ht = (t - 0.46) / 0.54;
        r = 0.34 + ht * 0.38;
        g = 0.31 + ht * 0.32;
        b = 0.21 + ht * 0.26;
      }
      colors[i * 3 + 0] = Math.min(1, r * contour);
      colors[i * 3 + 1] = Math.min(1, g * contour);
      colors[i * 3 + 2] = Math.min(1, b * contour);
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    // Sealed vertical perimeter skirt sealing every terrain edge down into the brass bezel
    const skirtVerts: number[] = [];
    const baseEdgeY = -0.024;
    const pushQuad = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
      skirtVerts.push(x1, y1, z1, x2, y2, z2, x2, baseEdgeY, z2);
      skirtVerts.push(x1, y1, z1, x2, baseEdgeY, z2, x1, baseEdgeY, z1);
    };
    const rowStride = segX + 1;
    for (let ix = 0; ix < segX; ix++) {
      const i0 = segZ * rowStride + ix;
      const i1 = i0 + 1;
      pushQuad(pos.getX(i0), pos.getY(i0), pos.getZ(i0), pos.getX(i1), pos.getY(i1), pos.getZ(i1));
      const b0 = ix;
      const b1 = ix + 1;
      pushQuad(pos.getX(b1), pos.getY(b1), pos.getZ(b1), pos.getX(b0), pos.getY(b0), pos.getZ(b0));
    }
    for (let iz = 0; iz < segZ; iz++) {
      const l0 = iz * rowStride;
      const l1 = (iz + 1) * rowStride;
      pushQuad(pos.getX(l0), pos.getY(l0), pos.getZ(l0), pos.getX(l1), pos.getY(l1), pos.getZ(l1));
      const r0 = iz * rowStride + segX;
      const r1 = (iz + 1) * rowStride + segX;
      pushQuad(pos.getX(r1), pos.getY(r1), pos.getZ(r1), pos.getX(r0), pos.getY(r0), pos.getZ(r0));
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtVerts, 3));
    sGeo.computeVertexNormals();
    return { terrainGeo: geo, skirtGeo: sGeo };
  }, [reliefPeriod, isSoftwareGl]);

  useEffect(() => {
    invalidate();
    return () => {
      terrainGeo.dispose();
      skirtGeo.dispose();
    };
  }, [terrainGeo, skirtGeo, invalidate]);

  const tablePlaqueTex = useCanvasPlaqueTexture(
    `Obsidian Meridian Table · ${selectedAtlasYear}`,
    selectedAtlasYear >= 1939 ? 'Second World War Theatres' : 'First World War Theatres',
    'Click Beacon Pins or Timeline Years to Shift Campaign Relief'
  );

  const armillaryRef = useRef<THREE.Group | null>(null);
  const atlasSpreadRef = useRef<number>(cutawayActive ? 1 : 0);
  const [atlasSpread, setAtlasSpread] = useState<number>(cutawayActive ? 1 : 0);

  useEffect(() => {
    const target = cutawayActive ? 1 : 0;
    if (isSoftwareGl || reducedMotion) {
      atlasSpreadRef.current = target;
      setAtlasSpread(target);
      invalidate();
    }
  }, [cutawayActive, isSoftwareGl, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    const target = cutawayActive ? 1 : 0;
    if (!isSoftwareGl && !reducedMotion) {
      const next = stepCutawaySpread(atlasSpreadRef.current, target, delta);
      if (Math.abs(next - atlasSpreadRef.current) > 0.002) {
        atlasSpreadRef.current = next;
        setAtlasSpread(next);
      }
    }
    if (reducedMotion || paused || isSoftwareGl || !armillaryRef.current) return;
    const t = state.clock.getElapsedTime();
    armillaryRef.current.rotation.y = t * 0.08;
  });

  const atlasOffsets = computeAtlasTableCutawayOffsets(atlasSpread);

  const hallRadius = 12.6;
  const wallHeight = 7.4;
  const doors = ROOM_DOORWAY_ROUTES.wing_atlas;

  return (
    <group>
      {/* Room illumination — warm oculus key with cool skylight rim */}
      <hemisphereLight
        args={[lighting.hemiSkyColor, isDark ? '#2B3038' : '#C9C2B6', lighting.hemiIntensity * 0.92]}
      />
      <directionalLight
        position={[4, 11, 5]}
        intensity={lighting.sunLightIntensity * 0.9}
        color={lighting.sunColor}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-6, 7, -5]}
        intensity={0.45}
        color={lighting.fillRimColor}
      />
      <pointLight position={[0, 5.2, -1.6]} intensity={2.4} distance={16} color="#FFE5B4" />

      {/* Honed mosaic Rotunda-lineage floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[hallRadius + 0.4, 48]} />
        <meshStandardMaterial
          map={mosaicFloorPbr.map}
          normalMap={isSoftwareGl ? undefined : mosaicFloorPbr.normalMap}
          roughnessMap={mosaicFloorPbr.roughnessMap}
          color={isDark ? '#666A70' : '#ECE6DA'}
          roughness={0.76}
        />
      </mesh>
      {/* Inlaid architectural compass rings & cardinal ticks circling the Atlas table */}
      {[2.6, 4.15, 5.8].map((r, i) => (
        <mesh key={`atlas-ring-${i}`} position={[0, 0.009, -1.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.035, r, 64]} />
          <meshStandardMaterial
            color={i === 1 ? '#3D6EF2' : '#9C8254'}
            metalness={i === 1 ? 0.35 : 0.72}
            roughness={i === 1 ? 0.42 : 0.3}
          />
        </mesh>
      ))}
      {Array.from({ length: 12 }).map((_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        const isCardinal = i % 3 === 0;
        const dist = isCardinal ? 4.45 : 4.32;
        return (
          <mesh
            key={`atlas-tick-${i}`}
            position={[Math.cos(ang) * dist, 0.01, -1.6 + Math.sin(ang) * dist]}
            rotation={[-Math.PI / 2, 0, -ang]}
          >
            <planeGeometry args={[isCardinal ? 0.55 : 0.25, isCardinal ? 0.06 : 0.03]} />
            <meshStandardMaterial
              color={isCardinal ? '#3D6EF2' : '#8F7248'}
              roughness={0.35}
              metalness={isCardinal ? 0.25 : 0.65}
            />
          </mesh>
        );
      })}

      {/* Octagonal limestone enclosure wall */}
      <mesh position={[0, wallHeight * 0.5, 0]}>
        <cylinderGeometry args={[hallRadius, hallRadius, wallHeight, 8, 1, true]} />
        <meshStandardMaterial
          map={ashlarPbr.map}
          normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
          normalScale={NORMAL_SCALE_STONE}
          roughnessMap={ashlarPbr.roughnessMap}
          color={isDark ? '#4B4E54' : '#E8E0D2'}
          roughness={0.82}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Coffered ceiling soffit with central oculus ring */}
      <mesh position={[0, wallHeight, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.1, hallRadius + 0.3, 36]} />
        <meshStandardMaterial color={isDark ? '#2B2E33' : '#EFEAE0'} roughness={0.85} />
      </mesh>
      <mesh position={[0, wallHeight - 0.12, -1.6]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.1, 0.22, 14, 48]} />
        <meshPhysicalMaterial color="#8F7248" metalness={0.76} roughness={0.32} />
      </mesh>
      <mesh position={[0, wallHeight + 0.35, -1.6]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.2, 32]} />
        <meshBasicMaterial color={lighting.skyTopColor} side={THREE.DoubleSide} />
      </mesh>

      {/* 8 Structural Fluted Pilasters + Amber Sconces */}
      {Array.from({ length: 8 }).map((_, idx) => {
        const ang = (idx / 8) * Math.PI * 2 + Math.PI / 8;
        const r = hallRadius - 0.38;
        const px = Math.cos(ang) * r;
        const pz = Math.sin(ang) * r;
        const rotY = -ang - Math.PI / 2;
        return (
          <group key={`atlas-pilaster-${idx}`} position={[px, 0, pz]} rotation={[0, rotY, 0]}>
            <mesh position={[0, wallHeight * 0.5, 0]} castShadow={!isSoftwareGl} receiveShadow>
              <boxGeometry args={[0.78, wallHeight, 0.62]} />
              <meshStandardMaterial color={isDark ? '#3E4045' : '#DDD4C3'} roughness={0.76} />
            </mesh>
            <mesh position={[0, 0.2, 0.08]}>
              <boxGeometry args={[0.92, 0.4, 0.72]} />
              <meshStandardMaterial color="#2D3136" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.415, 0.08]}>
              <boxGeometry args={[0.94, 0.026, 0.74]} />
              <meshPhysicalMaterial color="#C9A25B" metalness={0.9} roughness={0.2} clearcoat={0.45} />
            </mesh>
            <MuseumAmberSconce position={[0, 2.75, 0.38]} rotationY={0} lightIntensity={isDark ? 1.85 : 1.05} />
          </group>
        );
      })}

      {/* Architectural Oculus Light Shaft + Spotlights illuminating the Obsidian Meridian Table */}
      <VolumetricLightShaft
        position={[0, 3.8, -1.6]}
        topRadius={2.6}
        bottomRadius={4.2}
        height={6.8}
        color={lighting.oculusBeamColor}
        opacity={isDark ? 0.14 : 0.09}
      />
      <MuseumTrackSpotlight position={[-2.4, 6.2, 1.2]} aimX={0} aimZ={-1.6} />
      <MuseumTrackSpotlight position={[2.4, 6.2, 1.2]} aimX={0} aimZ={-1.6} />

      {/* Central Obsidian Meridian Map Table + Sculpted 3D Relief */}
      <group position={[0, 0, -1.6]}>
        {/* Stepped Belgian bluestone dais */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[4.45, 0.16, 2.95]} />
          <meshStandardMaterial color="#383531" roughness={0.72} metalness={0.1} />
        </mesh>
        {/* Obsidian fluted pedestal */}
        <mesh position={[0, 0.48, 0]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[3.72, 0.68, 2.28]} />
          <meshStandardMaterial color="#1F2227" roughness={0.62} metalness={0.18} />
        </mesh>
        {/* Oiled Burmese teak surround frame (lifts gently on cutaway) */}
        <group position={[0, atlasOffsets.teakFrameY, 0]}>
          <mesh position={[0, 0.87, 0]} receiveShadow>
            <boxGeometry args={[4.02, 0.12, 2.58]} />
            <meshPhysicalMaterial
              map={teakPbr.map}
              normalMap={isSoftwareGl ? undefined : teakPbr.normalMap}
              normalScale={NORMAL_SCALE_TEAK}
              roughnessMap={teakPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.44}
              clearcoat={0.28}
            />
          </mesh>
        </group>

        {/* Internal Brass Coordinate Datum Truss + Compass Rose + Telescoping Stanchions */}
        <group position={[0, 0.94 + atlasOffsets.bezelY * 0.44, 0]}>
          <mesh position={[0, 0.0, 0]}>
            <boxGeometry args={[3.58, 0.026, 2.18]} />
            <meshStandardMaterial color="#181D24" roughness={0.72} metalness={0.32} />
          </mesh>
          {[-1.2, -0.6, 0, 0.6, 1.2].map((gx) => (
            <mesh key={`atlas-grid-x-${gx}`} position={[gx, 0.02, 0]}>
              <boxGeometry args={[0.028, 0.018, 2.14]} />
              <meshStandardMaterial
                color="#DFC48D"
                emissive="#A67E44"
                emissiveIntensity={0.28 + atlasOffsets.gridOpacity * 0.72}
                metalness={0.86}
                roughness={0.24}
              />
            </mesh>
          ))}
          {[-0.68, 0, 0.68].map((gz) => (
            <mesh key={`atlas-grid-z-${gz}`} position={[0, 0.02, gz]}>
              <boxGeometry args={[3.54, 0.018, 0.028]} />
              <meshStandardMaterial
                color="#DFC48D"
                emissive="#A67E44"
                emissiveIntensity={0.28 + atlasOffsets.gridOpacity * 0.72}
                metalness={0.86}
                roughness={0.24}
              />
            </mesh>
          ))}
          {/* Central Engraved Brass Compass Rose Ring */}
          <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.38, 0.45, 36]} />
            <meshStandardMaterial
              color="#DFC48D"
              emissive="#C9A769"
              emissiveIntensity={0.3 + atlasOffsets.gridOpacity * 0.7}
              metalness={0.88}
              roughness={0.22}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.08, 0.14, 24]} />
            <meshStandardMaterial
              color="#F5D692"
              emissive="#C9A769"
              emissiveIntensity={0.35 + atlasOffsets.gridOpacity * 0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* 4 Corner Telescoping Brass Cutaway Stanchions */}
          {atlasOffsets.reliefY > 0.02 &&
            [
              [-1.58, -0.92],
              [1.58, -0.92],
              [-1.58, 0.92],
              [1.58, 0.92],
            ].map(([sx, sz], idx) => (
              <mesh
                key={`atlas-stanchion-${idx}`}
                position={[sx, atlasOffsets.reliefY * 0.42, sz]}
              >
                <cylinderGeometry args={[0.018, 0.024, Math.max(0.08, atlasOffsets.reliefY * 0.84), 10]} />
                <meshPhysicalMaterial
                  color="#C9A769"
                  emissive="#6B5228"
                  emissiveIntensity={0.22}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
            ))}
        </group>

        {/* Hollow 4-Bar Brushed Brass Bezel Frame + Corner Rivets (reveals datum truss below!) */}
        <group position={[0, atlasOffsets.bezelY, 0]}>
          <mesh position={[0, 0.94, -1.1]}>
            <boxGeometry args={[3.72, 0.038, 0.1]} />
            <meshPhysicalMaterial color="#C9A769" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.94, 1.1]}>
            <boxGeometry args={[3.72, 0.038, 0.1]} />
            <meshPhysicalMaterial color="#C9A769" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[-1.81, 0.94, 0]}>
            <boxGeometry args={[0.1, 0.038, 2.1]} />
            <meshPhysicalMaterial color="#C9A769" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[1.81, 0.94, 0]}>
            <boxGeometry args={[0.1, 0.038, 2.1]} />
            <meshPhysicalMaterial color="#C9A769" metalness={0.88} roughness={0.22} />
          </mesh>
          {[
            [-1.78, -1.07],
            [1.78, -1.07],
            [-1.78, 1.07],
            [1.78, 1.07],
          ].map(([rx, rz], idx) => (
            <mesh key={`atlas-rivet-${idx}`} position={[rx, 0.968, rz]}>
              <cylinderGeometry args={[0.028, 0.028, 0.02, 12]} />
              <meshPhysicalMaterial color="#F5D692" metalness={0.92} roughness={0.18} />
            </mesh>
          ))}
        </group>

        {/* Sculpted 3D Relief Map Mesh + Sealed Perimeter Skirt + Beacon Pins (lifts top-tier on cutaway) */}
        <group position={[0, atlasOffsets.reliefY, 0]}>
          <mesh
            geometry={terrainGeo}
            position={[0, tableSurfaceY, 0]}
            receiveShadow
            castShadow={!isSoftwareGl}
          >
            <meshStandardMaterial vertexColors roughness={0.82} metalness={0.05} />
          </mesh>
          <mesh geometry={skirtGeo} position={[0, tableSurfaceY, 0]}>
            <meshStandardMaterial color="#322E28" roughness={0.82} side={THREE.DoubleSide} />
          </mesh>

          {/* 7 Clickable Campaign Year Beacon Pins */}
          {ATLAS_CAMPAIGN_PINS.map((pin: AtlasCampaignPinDef) => {
            const isSelected = pin.year === selectedAtlasYear;
            const elev = computeBattleTerrainMapHeight(pin.nx, pin.nz, reliefPeriod);
            const px = pin.nx * (mapWidth * 0.5);
            const pz = pin.nz * (mapDepth * 0.5);
            const py = tableSurfaceY + elev * reliefScale;
            return (
              <group
                key={`atlas-pin-${pin.year}`}
                position={[px, py, pz]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectAtlasYear(pin.year);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = 'pointer';
                  onHoverLabel?.(`${pin.label} (${pin.theatre})`);
                }}
                onPointerOut={() => {
                  document.body.style.cursor = '';
                  onHoverLabel?.(null);
                }}
              >
                <mesh position={[0, 0.16, 0]}>
                  <cylinderGeometry args={[0.14, 0.14, 0.34, 10]} />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>
                <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[isSelected ? 0.065 : 0.04, isSelected ? 0.098 : 0.062, 18]} />
                  <meshBasicMaterial
                    color={isSelected ? '#F2C97D' : '#A98A56'}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh position={[0, isSelected ? 0.13 : 0.085, 0]}>
                  <cylinderGeometry args={[0.012, 0.016, isSelected ? 0.26 : 0.17, 10]} />
                  <meshPhysicalMaterial
                    color={isSelected ? '#E0B96B' : '#856B45'}
                    metalness={0.84}
                    roughness={0.26}
                  />
                </mesh>
                <mesh position={[0, isSelected ? 0.27 : 0.18, 0]}>
                  <sphereGeometry args={[isSelected ? 0.054 : 0.036, 14, 12]} />
                  <meshStandardMaterial
                    color={isSelected ? '#FFE39E' : '#D5C7AE'}
                    emissive={isSelected ? '#E8B856' : '#6B552E'}
                    emissiveIntensity={isSelected ? 0.95 : 0.25}
                    roughness={0.24}
                    metalness={0.48}
                  />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Front bronze curatorial plaque */}
        {tablePlaqueTex && (
          <group position={[0, 0.85, 1.32]} rotation={[-0.36, 0, 0]}>
            <mesh>
              <boxGeometry args={[1.9, 0.44, 0.04]} />
              <meshPhysicalMaterial color="#7C623B" metalness={0.78} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0, 0.024]}>
              <planeGeometry args={[1.8, 0.38]} />
              <meshStandardMaterial map={tablePlaqueTex} roughness={0.38} />
            </mesh>
          </group>
        )}

        {/* Armillary Meridian Brass Rings Orbiting Cleanly Above Relief Table */}
        <group
          ref={armillaryRef}
          position={[0, 2.38 + atlasOffsets.armillaryY, 0]}
          raycast={() => null}
        >
          <mesh rotation={[1.15, 0.2, 0]}>
            <torusGeometry args={[1.62, 0.016, 12, 80]} />
            <meshPhysicalMaterial color="#C8A565" metalness={0.86} roughness={0.24} />
          </mesh>
          <mesh rotation={[-1.12, -0.45, 0.25]}>
            <torusGeometry args={[1.34, 0.013, 10, 72]} />
            <meshPhysicalMaterial color="#9A7E52" metalness={0.82} roughness={0.28} />
          </mesh>
        </group>

        {/* Numbered 3D Brass Hotspot Callout Pins */}
        <ArtefactHotspotPins3D
          hotspots={ATLAS_TABLE_HOTSPOTS}
          cutawayActive={cutawayActive}
          activeHotspotId={activeHotspotId}
          baseY={0}
          onSelectHotspot={(h) => onSelectHotspot?.(h.id)}
          onHoverLabel={onHoverLabel}
        />
      </group>

      {/* Framed Cartographic Plates Along North, West, and East Walls */}
      <FramedArchivalPlate
        position={[0, 2.75, -11.45]}
        rotationY={0}
        width={3.35}
        height={2.1}
        imageKey="museumCartographyWing"
        eyebrow="Cartographic Archive"
        title="Global Theatres of 1914–1945"
        hoverLabel="Open Full Geo-Atlas & Operational Map"
        onClick={() => onNavigatePortal?.('/atlas')}
        onHoverLabel={onHoverLabel}
      />
      <FramedArchivalPlate
        position={[-10.2, 2.6, 1.2]}
        rotationY={Math.PI * 0.48}
        width={2.6}
        height={1.68}
        imageKey="ww1WesternFront"
        eyebrow="1914–1918 Plate"
        title="Western Front Trench Survey"
        hoverLabel="Select 1916 Western Front Survey on Table"
        onClick={() => onSelectAtlasYear(1916)}
        onHoverLabel={onHoverLabel}
      />
      <FramedArchivalPlate
        position={[10.2, 2.6, 1.2]}
        rotationY={-Math.PI * 0.48}
        width={2.6}
        height={1.68}
        imageKey="ww2NormandyCoast"
        eyebrow="1939–1945 Plate"
        title="Overlord Hydrographic Chart"
        hoverLabel="Select 1944 Overlord Campaign on Table"
        onClick={() => onSelectAtlasYear(1944)}
        onHoverLabel={onHoverLabel}
      />

      {/* Study Benches & Atmospheric Dust Motes */}
      <MuseumTeakBench position={[-4.8, 0.01, 3.2]} rotationY={0.42} teakPbr={teakPbr} isSoftwareGl={isSoftwareGl} />
      <MuseumTeakBench position={[4.8, 0.01, 3.2]} rotationY={-0.42} teakPbr={teakPbr} isSoftwareGl={isSoftwareGl} />
      <ArchitecturalCeramicMedallion position={[0, 4.9, -11.4]} scale={1.05} />
      <InteriorAmberMotes count={44} spreadX={12} spreadZ={12} maxHeight={6.2} reducedMotion={reducedMotion} />

      {/* Grounded Return & Cross-Wing Doorways */}
      {doors.map((door) => (
        <MuseumInteractiveDoorway
          key={door.id}
          position={door.position}
          rotationY={door.rotationY}
          eyebrow={door.eyebrow}
          label={door.label}
          subtitle={door.subtitle}
          variant={door.variant ?? 'rotunda'}
          scale={0.96}
          isSoftwareGl={isSoftwareGl}
          onActivate={() => onDoorwayGlide(door.targetMode, door.position, door.rotationY)}
          onHover={onHoverLabel}
        />
      ))}
    </group>
  );
}

/**
 * Wing II: Imperial Documentary Auditorium
 * Fluted-teak acoustic screening hall with stepped mahogany seating tiers,
 * glowing Cinema Proscenium Screen synced to active film, overhead projection cone,
 * and 4 interactive film reel canisters on stage plinths.
 */
function ImperialAuditorium3DScene({
  lighting,
  selectedFilmId,
  cutawayActive = false,
  activeHotspotId = null,
  onSelectHotspot,
  isSoftwareGl,
  reducedMotion,
  paused,
  onSelectFilm,
  onDoorwayGlide,
  onNavigatePortal,
  onHoverLabel,
}: {
  lighting: ComputedAtmosphereLighting;
  selectedFilmId: string;
  cutawayActive?: boolean;
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspotId: string | null) => void;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused: boolean;
  onSelectFilm: (filmId: string) => void;
  onDoorwayGlide: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number,
    onBeforeSwitch?: () => void
  ) => void;
  onNavigatePortal?: (route: string) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl, invalidate } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const pbrSize = isSoftwareGl ? 96 : 192;
  const activeFilm =
    DOCUMENTARY_FILMS.find((f) => f.id === selectedFilmId) ?? DOCUMENTARY_FILMS[0];
  const screenTex = useWingCuratorialTexture(activeFilm.imageKey);

  const marquetryFloorPbr = useMemo(
    () =>
      createMarbleFloorPbrMaps({
        baseHex: '#2B2725',
        veinHex: '#504944',
        mortarHex: '#1C1917',
        cols: 4,
        rows: 4,
        bondOffset: 0,
        repeat: [7, 7],
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: 1940,
      }),
    [pbrSize, maxAniso]
  );

  const teakPbr = useMemo(
    () =>
      createTeakWoodPbrMaps({
        repeat: [3, 1],
        size: pbrSize,
        seed: 1938,
        maxAnisotropy: maxAniso,
      }),
    [pbrSize, maxAniso]
  );

  const wallStonePbr = useMemo(
    () =>
      createAshlarLimestonePbrMaps({
        stoneHex: '#3A3734',
        jointHex: '#1A1816',
        cols: 6,
        rows: 5,
        bondOffset: 0.5,
        repeat: [5, 2],
        size: pbrSize,
        seed: 1943,
        maxAnisotropy: maxAniso,
      }),
    [pbrSize, maxAniso]
  );

  const friezePlaqueTex = useCanvasPlaqueTexture(
    `Now Screening · ${activeFilm.dateSpan}`,
    activeFilm.title,
    `${activeFilm.theatre} · ${activeFilm.runtimeLabel}`,
    '#E0B96B'
  );

  const activeReelRef = useRef<THREE.Group | null>(null);
  const audSpreadRef = useRef<number>(cutawayActive ? 1 : 0);
  const [audSpread, setAudSpread] = useState<number>(cutawayActive ? 1 : 0);

  useEffect(() => {
    const target = cutawayActive ? 1 : 0;
    if (isSoftwareGl || reducedMotion) {
      audSpreadRef.current = target;
      setAudSpread(target);
      invalidate();
    }
  }, [cutawayActive, isSoftwareGl, reducedMotion, invalidate]);

  useFrame((_, delta) => {
    const target = cutawayActive ? 1 : 0;
    if (!isSoftwareGl && !reducedMotion) {
      const next = stepCutawaySpread(audSpreadRef.current, target, delta);
      if (Math.abs(next - audSpreadRef.current) > 0.002) {
        audSpreadRef.current = next;
        setAudSpread(next);
      }
    }
    if (reducedMotion || paused || isSoftwareGl || !activeReelRef.current) return;
    activeReelRef.current.rotation.z -= delta * 0.65;
  });

  const audOffsets = computeAuditoriumStageCutawayOffsets(audSpread);

  const hallRadius = 12.6;
  const wallHeight = 7.6;
  const doors = ROOM_DOORWAY_ROUTES.wing_auditorium;
  const stageReelPositions: number[] = [-2.4, -0.8, 0.8, 2.4];

  return (
    <group>
      {/* Theater warm-amber key + cool projection-booth back rim */}
      <hemisphereLight args={['#EBF0F8', '#332A24', lighting.hemiIntensity * 0.82]} />
      <directionalLight
        position={[0, 8, 6]}
        intensity={lighting.sunLightIntensity * 0.58}
        color="#FFE2B3"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[0, 6.4, -7.5]} intensity={0.42} color="#8EB2F2" />
      <pointLight position={[0, 3.6, -4.4]} intensity={2.85} distance={16} color="#FFDCA0" />

      {/* Honed dark marble auditorium floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[hallRadius + 0.4, 48]} />
        <meshStandardMaterial
          map={marquetryFloorPbr.map}
          normalMap={isSoftwareGl ? undefined : marquetryFloorPbr.normalMap}
          roughnessMap={marquetryFloorPbr.roughnessMap}
          color="#FFFFFF"
          roughness={0.62}
        />
      </mesh>

      {/* Deep central burgundy runner carpet leading down aisle + brass edge fillets */}
      <mesh position={[0, 0.014, 1.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.65, 11.4]} />
        <meshStandardMaterial color="#5A1C24" roughness={0.92} />
      </mesh>
      <mesh position={[-0.84, 0.016, 1.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.05, 11.4]} />
        <meshStandardMaterial color="#C8A25A" metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position={[0.84, 0.016, 1.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.05, 11.4]} />
        <meshStandardMaterial color="#C8A25A" metalness={0.78} roughness={0.32} />
      </mesh>
      {/* Subtle recessed floor aisle markers & stage apron footlight bar */}
      {[-2.2, -0.4, 1.4, 3.2, 5.0].map((zPos, i) => (
        <group key={`aisle-light-${i}`}>
          <mesh position={[-0.98, 0.018, zPos]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.06, 16]} />
            <meshBasicMaterial color="#FFE2B3" />
          </mesh>
          <mesh position={[0.98, 0.018, zPos]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.06, 16]} />
            <meshBasicMaterial color="#FFE2B3" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.05, -3.55]}>
        <boxGeometry args={[4.4, 0.04, 0.08]} />
        <meshStandardMaterial color="#3D6EF2" emissive="#3D6EF2" emissiveIntensity={0.45} roughness={0.3} />
      </mesh>

      {/* Acoustic charcoal-stone octagonal enclosure wall + teak ribs */}
      <mesh position={[0, wallHeight * 0.5, 0]}>
        <cylinderGeometry args={[hallRadius, hallRadius, wallHeight, 12, 1, true]} />
        <meshStandardMaterial
          map={wallStonePbr.map}
          normalMap={isSoftwareGl ? undefined : wallStonePbr.normalMap}
          color="#FFFFFF"
          roughness={0.82}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Overhead timber acoustic ceiling & rafters */}
      <mesh position={[0, wallHeight, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[hallRadius + 0.3, 36]} />
        <meshStandardMaterial color="#1F1B18" roughness={0.86} />
      </mesh>
      {[-4.2, -1.6, 1.0, 3.6, 6.2].map((rz, idx) => (
        <mesh key={`aud-beam-${idx}`} position={[0, wallHeight - 0.32, rz]}>
          <boxGeometry args={[16.5, 0.36, 0.32]} />
          <meshPhysicalMaterial
            map={teakPbr.map}
            color="#D8C2A4"
            roughness={0.5}
            clearcoat={0.22}
          />
        </mesh>
      ))}

      {/* Wall acoustic teak pilasters & warm sconces */}
      {[-8.8, -5.2, 5.2, 8.8].map((wx, idx) => (
        <group key={`aud-wall-sconce-${idx}`}>
          <mesh position={[wx < 0 ? -10.8 : 10.8, 3.4, (idx % 2 === 0 ? -1.8 : 3.2)]}>
            <boxGeometry args={[0.55, 6.8, 0.55]} />
            <meshPhysicalMaterial map={teakPbr.map} color="#C9B294" roughness={0.48} />
          </mesh>
          <MuseumAmberSconce
            position={[wx < 0 ? -10.45 : 10.45, 2.7, idx % 2 === 0 ? -1.8 : 3.2]}
            rotationY={wx < 0 ? Math.PI / 2 : -Math.PI / 2}
            lightIntensity={1.35}
          />
        </group>
      ))}

      {/* Monumental Proscenium Cinema Stage & Glowing Documentary Screen */}
      <group position={[0, 0, -6.2]}>
        {/* Travertine & bluestone raised stage dais */}
        <mesh position={[0, 0.24, 0.8]} receiveShadow>
          <boxGeometry args={[7.8, 0.48, 3.2]} />
          <meshStandardMaterial color="#3A3531" roughness={0.76} />
        </mesh>
        {/* Outer fluted travertine proscenium piers + polished brass inlay & header cornice */}
        <mesh position={[-3.75, 3.15, 0.08]} castShadow={!isSoftwareGl}>
          <boxGeometry args={[0.68, 5.6, 0.68]} />
          <meshStandardMaterial color="#D4CBBB" roughness={0.72} />
        </mesh>
        <mesh position={[3.75, 3.15, 0.08]} castShadow={!isSoftwareGl}>
          <boxGeometry args={[0.68, 5.6, 0.68]} />
          <meshStandardMaterial color="#D4CBBB" roughness={0.72} />
        </mesh>
        <mesh position={[-3.38, 3.15, 0.42]}>
          <boxGeometry args={[0.045, 5.4, 0.032]} />
          <meshPhysicalMaterial color="#C8A054" metalness={0.92} roughness={0.18} clearcoat={0.45} />
        </mesh>
        <mesh position={[3.38, 3.15, 0.42]}>
          <boxGeometry args={[0.045, 5.4, 0.032]} />
          <meshPhysicalMaterial color="#C8A054" metalness={0.92} roughness={0.18} clearcoat={0.45} />
        </mesh>
        <mesh position={[0, 5.82, 0.12]}>
          <boxGeometry args={[8.4, 0.62, 0.82]} />
          <meshStandardMaterial color="#DDD4C5" roughness={0.7} />
        </mesh>
        <mesh position={[0, 5.5, 0.54]}>
          <boxGeometry args={[8.44, 0.04, 0.05]} />
          <meshPhysicalMaterial color="#D1AA5E" metalness={0.92} roughness={0.18} clearcoat={0.45} />
        </mesh>

        {/* Active documentary title frieze seated cleanly below proscenium cornice */}
        {friezePlaqueTex && (
          <mesh position={[0, 5.04, 0.38 + audOffsets.friezeY * 0.45]}>
            <planeGeometry args={[5.8, 0.84]} />
            <meshStandardMaterial map={friezePlaqueTex} roughness={0.35} />
          </mesh>
        )}

        {/* Hidden Rear Acoustic Baffle Chamber & Twin Bronze Projection Horns (revealed on cutaway) */}
        <group position={[0, 2.86, 0.04]}>
          <mesh position={[0, 0, -0.06]}>
            <boxGeometry args={[6.12, 3.12, 0.14]} />
            <meshStandardMaterial color="#181614" roughness={0.9} />
          </mesh>
          {/* Brass perimeter frame surrounding acoustic cavity */}
          <mesh position={[0, 1.54, 0.02]}>
            <boxGeometry args={[6.18, 0.06, 0.08]} />
            <meshPhysicalMaterial color="#C9A769" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0, -1.54, 0.02]}>
            <boxGeometry args={[6.18, 0.06, 0.08]} />
            <meshPhysicalMaterial color="#C9A769" metalness={0.88} roughness={0.22} />
          </mesh>
          {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((bx) => (
            <mesh key={`aud-baffle-${bx}`} position={[bx, 0, 0.04]}>
              <boxGeometry args={[0.14, 2.9, 0.14]} />
              <meshPhysicalMaterial
                map={teakPbr.map}
                color="#A67E44"
                roughness={0.48}
                metalness={0.22}
              />
            </mesh>
          ))}
          {/* Vertical brass acoustic riser conduits anchored cleanly behind each bronze horn */}
          {[-1.4, 1.4].map((wx) => (
            <mesh key={`aud-riser-${wx}`} position={[wx, -0.58, 0.02]}>
              <cylinderGeometry args={[0.042, 0.048, 1.45, 14]} />
              <meshPhysicalMaterial
                color="#DFC48D"
                emissive="#8B6B38"
                emissiveIntensity={0.18 + audOffsets.baffleReveal * 0.4}
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
          ))}
          <mesh position={[0, -0.82, 0.02]}>
            <boxGeometry args={[5.8, 0.05, 0.06]} />
            <meshPhysicalMaterial color="#C9A769" metalness={0.86} roughness={0.25} />
          </mesh>
          {audOffsets.baffleReveal > 0.08 && (
            <pointLight
              position={[1.35, 0.35, 0.42]}
              intensity={audOffsets.baffleReveal * 1.9}
              distance={4.8}
              color="#FFD692"
            />
          )}
          {[-1.4, 1.4].map((hx) => (
            <group key={`aud-horn-${hx}`} position={[hx, 0.25, 0.12]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.52, 0.18, 0.3, 28]} />
                <meshPhysicalMaterial
                  color="#DFC48D"
                  emissive="#8B6B38"
                  emissiveIntensity={0.24 + audOffsets.baffleReveal * 0.58}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0, 0, 0.15]}>
                <torusGeometry args={[0.5, 0.026, 12, 32]} />
                <meshPhysicalMaterial color="#F5D692" metalness={0.92} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0, 0.158]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.17, 0.17, 0.015, 24]} />
                <meshStandardMaterial color="#181512" roughness={0.65} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Recessed mahogany screen surround (slides sideways slightly on cutaway) */}
        <mesh position={[-audOffsets.baffleReveal * 2.25, 2.86, 0.12 + audOffsets.surroundZ * 0.35]}>
          <boxGeometry args={[6.55, 3.5, 0.1]} />
          <meshPhysicalMaterial map={teakPbr.map} color="#9E7E5C" roughness={0.44} />
        </mesh>
        {/* Brushed brass inner bezel */}
        <mesh position={[-audOffsets.baffleReveal * 2.9, 2.86, 0.18 + audOffsets.bezelZ * 0.4]}>
          <boxGeometry args={[6.28, 3.24, 0.08]} />
          <meshPhysicalMaterial color="#B59352" metalness={0.84} roughness={0.28} />
        </mesh>
        {/* Glowing Archival Screening Canvas (slides left on cutaway to expose acoustic horns & baffles) */}
        <mesh
          position={[-audOffsets.baffleReveal * 3.1, 2.86, 0.24 + audOffsets.screenZ * 0.45]}
          onClick={(e) => {
            e.stopPropagation();
            onNavigatePortal?.(`/films?film=${activeFilm.id}`);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverLabel?.(`Open Screening Room · ${activeFilm.title}`);
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
            onHoverLabel?.(null);
          }}
        >
          <planeGeometry args={[6.05, 3.06]} />
          {screenTex ? (
            <meshStandardMaterial
              map={screenTex}
              emissive="#FFF2D8"
              emissiveMap={screenTex}
              emissiveIntensity={0.48}
              roughness={0.38}
            />
          ) : (
            <meshStandardMaterial color="#2C2722" emissive="#4A3E2E" emissiveIntensity={0.3} />
          )}
        </mesh>

        {/* Numbered 3D Brass Hotspot Callout Pins */}
        <ArtefactHotspotPins3D
          hotspots={AUDITORIUM_HALL_HOTSPOTS}
          cutawayActive={cutawayActive}
          activeHotspotId={activeHotspotId}
          baseY={0}
          onSelectHotspot={(h) => onSelectHotspot?.(h.id)}
          onHoverLabel={onHoverLabel}
        />
      </group>

      {/* Subtle volumetric projector beam descending from rear ceiling booth toward screen */}
      <group position={[0, 4.45, -1.2]} rotation={[0.98, 0, 0]} raycast={() => null}>
        <VolumetricLightShaft
          position={[0, 0, 0]}
          topRadius={0.22}
          bottomRadius={2.6}
          height={9.2}
          color="#FFE8C2"
          opacity={0.07}
        />
      </group>

      {/* 4 Interactive Documentary Film Reel Canisters on Teak Stage Plinths */}
      {DOCUMENTARY_FILMS.slice(0, 4).map((film, idx) => {
        const px = stageReelPositions[idx] ?? (idx - 1.5) * 1.6;
        const pz = -3.65;
        const isSelected = film.id === activeFilm.id;
        return (
          <group
            key={film.id}
            position={[px, 0, pz]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectFilm(film.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverLabel?.(`Switch Reel · ${film.title}`);
            }}
            onPointerOut={() => {
              document.body.style.cursor = '';
              onHoverLabel?.(null);
            }}
          >
            {/* Invisible generous hit target */}
            <mesh position={[0, 0.9, 0]}>
              <boxGeometry args={[0.95, 1.8, 0.95]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {/* Dark bluestone pedestal base */}
            <mesh position={[0, 0.42, 0]} castShadow={!isSoftwareGl} receiveShadow>
              <cylinderGeometry args={[0.34, 0.38, 0.84, 24]} />
              <meshStandardMaterial color="#34312E" roughness={0.72} />
            </mesh>
            {/* Teak & brass collar */}
            <mesh position={[0, 0.86, 0]}>
              <cylinderGeometry args={[0.38, 0.35, 0.06, 24]} />
              <meshPhysicalMaterial
                color={isSelected ? '#D8B154' : '#7B6544'}
                metalness={0.82}
                roughness={0.28}
              />
            </mesh>
            {/* Twin archival 35mm cinema reel spool */}
            <group
              ref={isSelected ? activeReelRef : undefined}
              position={[0, 1.15, 0]}
              rotation={[0, 0.25, 0]}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.25, 0.25, 0.1, 24]} />
                <meshPhysicalMaterial
                  color={isSelected ? '#E0B96B' : '#9B8768'}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.22, 0.022, 10, 28]} />
                <meshStandardMaterial color="#231E19" roughness={0.45} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.04, 0.42, 0.12]} />
                <meshStandardMaterial color="#231E19" roughness={0.45} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.42, 0.04, 0.12]} />
                <meshStandardMaterial color="#231E19" roughness={0.45} />
              </mesh>
            </group>
            {/* Glowing selection indicator halo */}
            {isSelected && (
              <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.42, 0.48, 24]} />
                <meshBasicMaterial color="#E0B96B" side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 4 Stepped Mahogany & Burgundy Seating Tiers (Split cleanly across center walking aisle) */}
      {[0, 1, 2, 3].map((tierIdx) => {
        const zRow = -0.75 + tierIdx * 1.65;
        const stepY = tierIdx * 0.24;
        const rowHalfSpan = 3.2 + tierIdx * 0.45;
        return (
          <group key={`aud-tier-${tierIdx}`} position={[0, stepY, zRow]}>
            {([-1, 1] as const).map((side) => {
              const centerX = side * (1.15 + rowHalfSpan * 0.5);
              return (
                <group key={`aud-wing-${tierIdx}-${side}`} position={[centerX, 0, 0]}>
                  {/* Timber riser */}
                  <mesh position={[0, 0.14, 0]} receiveShadow>
                    <boxGeometry args={[rowHalfSpan, 0.28, 1.35]} />
                    <meshPhysicalMaterial
                      map={teakPbr.map}
                      color="#A6825E"
                      roughness={0.56}
                      clearcoat={0.2}
                    />
                  </mesh>
                  {/* Upholstered burgundy bench seat */}
                  <mesh position={[0, 0.42, -0.08]} castShadow={!isSoftwareGl}>
                    <boxGeometry args={[rowHalfSpan - 0.16, 0.22, 0.56]} />
                    <meshStandardMaterial color="#5C1E26" roughness={0.86} />
                  </mesh>
                  {/* Backrest panel */}
                  <mesh position={[0, 0.72, 0.22]} castShadow={!isSoftwareGl}>
                    <boxGeometry args={[rowHalfSpan - 0.16, 0.48, 0.1]} />
                    <meshPhysicalMaterial
                      map={teakPbr.map}
                      color="#8C6846"
                      roughness={0.48}
                      clearcoat={0.26}
                    />
                  </mesh>
                  {/* Brass aisle nosing strip */}
                  <mesh position={[-side * (rowHalfSpan * 0.5 - 0.04), 0.29, -0.05]}>
                    <boxGeometry args={[0.04, 0.03, 1.32]} />
                    <meshPhysicalMaterial color="#C8A25A" metalness={0.82} roughness={0.28} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      })}

      <InteriorAmberMotes count={38} spreadX={12} spreadZ={12} maxHeight={6.2} reducedMotion={reducedMotion} />

      {/* Grounded Return & Cross-Wing Doorways */}
      {doors.map((door) => (
        <MuseumInteractiveDoorway
          key={door.id}
          position={door.position}
          rotationY={door.rotationY}
          eyebrow={door.eyebrow}
          label={door.label}
          subtitle={door.subtitle}
          variant={door.variant ?? 'rotunda'}
          scale={0.96}
          isSoftwareGl={isSoftwareGl}
          onActivate={() => onDoorwayGlide(door.targetMode, door.position, door.rotationY)}
          onHover={onHoverLabel}
        />
      ))}
    </group>
  );
}

/**
 * Wing III: Hall of Remembrance & Testimony
 * Serene charcoal-limestone sanctuary pierced by tall vertical amber light slits,
 * stepped Belgian bluestone witness stele with bronze eternal flame brazier,
 * and framed memorial study plates.
 */
function RemembranceHall3DScene({
  lighting,
  isSoftwareGl,
  reducedMotion,
  paused,
  candlelightFlicker = true,
  smokeDrift = true,
  onDoorwayGlide,
  onNavigatePortal,
  onHoverLabel,
}: {
  lighting: ComputedAtmosphereLighting;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused: boolean;
  candlelightFlicker?: boolean;
  smokeDrift?: boolean;
  onDoorwayGlide: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number,
    onBeforeSwitch?: () => void
  ) => void;
  onNavigatePortal?: (route: string) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const pbrSize = isSoftwareGl ? 96 : 192;

  const stonePbr = useMemo(
    () =>
      createAshlarLimestonePbrMaps({
        stoneHex: '#35383E',
        jointHex: '#1D1F24',
        repeat: [4, 2],
        size: pbrSize,
        seed: 1945,
        maxAnisotropy: maxAniso,
      }),
    [pbrSize, maxAniso]
  );

  const floorPbr = useMemo(
    () =>
      createMarbleFloorPbrMaps({
        baseHex: '#2D3036',
        veinHex: '#4E525A',
        mortarHex: '#1C1E22',
        cols: 3,
        rows: 3,
        bondOffset: 0,
        repeat: [7, 7],
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: 1918,
      }),
    [pbrSize, maxAniso]
  );

  const teakPbr = useMemo(
    () =>
      createTeakWoodPbrMaps({
        repeat: [2, 1],
        size: pbrSize,
        seed: 1939,
        maxAnisotropy: maxAniso,
      }),
    [pbrSize, maxAniso]
  );

  const hallRadius = 12.6;
  const wallHeight = 7.8;
  const doors = ROOM_DOORWAY_ROUTES.wing_remembrance;
  const chamberCandleLightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    if (!chamberCandleLightRef.current) return;
    const enabled = candlelightFlicker && !paused && !reducedMotion;
    chamberCandleLightRef.current.intensity =
      1.45 * sampleChamberCandlelight(clock.getElapsedTime(), enabled, 0.7);
  });

  return (
    <group>
      <ambientLight intensity={lighting.hemiIntensity * 0.54} color="#DFD8CB" />
      <directionalLight
        position={[0, 10, 4]}
        intensity={lighting.sunLightIntensity * 0.46}
        color="#FFE2B8"
        castShadow={!isSoftwareGl}
      />
      <pointLight
        ref={chamberCandleLightRef}
        position={[0, 2.8, -1.6]}
        intensity={1.45}
        distance={14}
        color="#FFC776"
      />

      {/* Honed dark Belgian bluestone floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[hallRadius + 0.4, 48]} />
        <meshStandardMaterial
          map={floorPbr.map}
          normalMap={isSoftwareGl ? undefined : floorPbr.normalMap}
          roughnessMap={floorPbr.roughnessMap}
          color="#FFFFFF"
          roughness={0.72}
        />
      </mesh>

      {/* Charcoal limestone sanctuary wall */}
      <mesh position={[0, wallHeight * 0.5, 0]}>
        <cylinderGeometry args={[hallRadius, hallRadius, wallHeight, 8, 1, true]} />
        <meshStandardMaterial
          map={stonePbr.map}
          normalMap={isSoftwareGl ? undefined : stonePbr.normalMap}
          normalScale={NORMAL_SCALE_STONE}
          color="#FFFFFF"
          roughness={0.85}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Ceiling & central lightwell oculus */}
      <mesh position={[0, wallHeight, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.6, hallRadius + 0.3, 36]} />
        <meshStandardMaterial color="#1B1D22" roughness={0.88} />
      </mesh>
      <mesh position={[0, wallHeight + 0.3, -1.6]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.7, 32]} />
        <meshBasicMaterial color={lighting.skyTopColor} side={THREE.DoubleSide} />
      </mesh>

      {/* Vertical Amber Memorial Light Slits framing the wall-mounted portals */}
      {[-0.95, -0.62, 0.62, 0.95].map((angFrac, idx) => {
        const ang = -Math.PI * 0.5 + angFrac;
        const r = hallRadius - 1.05;
        return (
          <mesh
            key={`remembrance-slit-${idx}`}
            position={[Math.cos(ang) * r, 3.6, Math.sin(ang) * r]}
            rotation={[0, -ang - Math.PI / 2, 0]}
          >
            <planeGeometry args={[0.14, 5.6]} />
            <meshBasicMaterial color="#FFE2B0" />
          </mesh>
        );
      })}

      {/* Central Realistic Carved Limestone Cenotaph & Bronze Eternal Flame Brazier */}
      <RemembranceMonument3D
        position={[0, 0, -1.6]}
        isSoftwareGl={isSoftwareGl}
        reducedMotion={reducedMotion}
        paused={paused}
        candlelightFlicker={candlelightFlicker}
        smokeDrift={smokeDrift}
        maxAnisotropy={maxAniso}
        onActivate={() => onNavigatePortal?.('/timeline')}
        onHoverLabel={onHoverLabel}
      />

      <VolumetricLightShaft
        position={[0, 4.0, -1.6]}
        topRadius={2.0}
        bottomRadius={3.4}
        height={7.2}
        color="#FFE5BA"
        opacity={0.12}
      />

      {/* Framed Memorial Plates */}
      <FramedArchivalPlate
        position={[-9.8, 2.6, 1.1]}
        rotationY={Math.PI * 0.48}
        width={2.65}
        height={1.72}
        imageKey="memorialLightwell"
        eyebrow="Testimony & Loss"
        title="ICRC Tracing Archives"
        hoverLabel="Open Social & Civilian Life Histories"
        onClick={() => onNavigatePortal?.('/life')}
        onHoverLabel={onHoverLabel}
      />
      <FramedArchivalPlate
        position={[9.8, 2.6, 1.1]}
        rotationY={-Math.PI * 0.48}
        width={2.65}
        height={1.72}
        imageKey="homefrontHall"
        eyebrow="Home Front & Displacement"
        title="Civilian Resilience (1914–1945)"
        hoverLabel="Explore Full Historical Timeline"
        onClick={() => onNavigatePortal?.('/timeline')}
        onHoverLabel={onHoverLabel}
      />

      <MuseumTeakBench position={[-3.8, 0.01, 2.4]} rotationY={0.48} teakPbr={teakPbr} isSoftwareGl={isSoftwareGl} />
      <MuseumTeakBench position={[3.8, 0.01, 2.4]} rotationY={-0.48} teakPbr={teakPbr} isSoftwareGl={isSoftwareGl} />
      <InteriorAmberMotes count={50} spreadX={12} spreadZ={12} maxHeight={6.6} reducedMotion={reducedMotion} />

      {doors.map((door) => (
        <MuseumInteractiveDoorway
          key={door.id}
          position={door.position}
          rotationY={door.rotationY}
          eyebrow={door.eyebrow}
          label={door.label}
          subtitle={door.subtitle}
          variant={door.variant ?? 'rotunda'}
          scale={0.96}
          isSoftwareGl={isSoftwareGl}
          onActivate={() => onDoorwayGlide(door.targetMode, door.position, door.rotationY)}
          onHover={onHoverLabel}
        />
      ))}
    </group>
  );
}

function AviationSpecimenPlinth({
  artefactId,
  shortLabel,
  title,
  position,
  rotationY,
  selected,
  cutawayActive,
  activeHotspotId,
  onSelectHotspot,
  maxAniso,
  isSoftwareGl,
  reducedMotion,
  paused,
  stoneTex,
  onSelect,
  onHoverLabel,
}: {
  artefactId: string;
  shortLabel: string;
  title: string;
  position: [number, number, number];
  rotationY: number;
  selected: boolean;
  cutawayActive: boolean;
  activeHotspotId: string | null;
  onSelectHotspot?: (hotspotId: string | null) => void;
  maxAniso: number;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused: boolean;
  stoneTex: THREE.Texture | null;
  onSelect: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { invalidate } = useThree();
  const art = useMemo(
    () => ARTEFACTS.find((a) => a.id === artefactId),
    [artefactId]
  );
  const modelType = art?.model3DType && art.model3DType !== 'none' ? art.model3DType : 'spitfire_wing';
  const specimenGroup = useMemo(
    () => buildCompositeArtefact(modelType, maxAniso),
    [modelType, maxAniso]
  );
  const hotspots = useMemo(() => getArtefactHotspots(modelType), [modelType]);
  const spinRef = useRef<THREE.Group | null>(null);
  const spreadRef = useRef(cutawayActive ? 1 : 0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (isSoftwareGl || reducedMotion) {
      const target = cutawayActive ? 1 : 0;
      spreadRef.current = target;
      applyForensicExplodeSpread(specimenGroup, target);
      invalidate();
    }
  }, [cutawayActive, specimenGroup, isSoftwareGl, reducedMotion, invalidate]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = cutawayActive ? 1 : 0;
    const nextSpread = stepCutawaySpread(spreadRef.current, target, dt);
    if (Math.abs(nextSpread - spreadRef.current) > 0.002) {
      spreadRef.current = nextSpread;
      applyForensicExplodeSpread(specimenGroup, nextSpread);
      invalidate();
    }
    if (!spinRef.current || reducedMotion || paused) return;
    spinRef.current.rotation.y += dt * (selected ? (cutawayActive ? 0.18 : 0.34) : 0.14);
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        onHoverLabel?.(`${title} — Click to Inspect`);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = '';
        onHoverLabel?.(null);
      }}
    >
      {/* Belgian bluestone stepped plinth base */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[0.92, 0.98, 0.16, 24]} />
        <meshStandardMaterial color="#2C3138" roughness={0.76} metalness={0.14} />
      </mesh>
      {/* Polished brass plinth reveal collar */}
      <mesh position={[0, 0.172, 0]}>
        <cylinderGeometry args={[0.78, 0.8, 0.024, 24]} />
        <meshPhysicalMaterial color="#C8A054" metalness={0.92} roughness={0.18} clearcoat={0.45} />
      </mesh>
      {/* Coursed limestone pedestal column */}
      <mesh position={[0, 0.57, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <cylinderGeometry args={[0.68, 0.74, 0.8, 24]} />
        <meshStandardMaterial
          map={stoneTex ?? undefined}
          color={selected ? '#DDD4C3' : '#C9C0AF'}
          roughness={0.68}
        />
      </mesh>
      {/* Polished brass upper bezel ring */}
      <mesh position={[0, 0.99, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.05, 24]} />
        <meshPhysicalMaterial
          color={selected || hovered ? '#D6AE60' : '#7A623B'}
          metalness={0.88}
          roughness={0.22}
          clearcoat={0.45}
        />
      </mesh>

      {/* Low-iron conservation glass vitrine */}
      <MuseumDisplayVitrine
        width={1.06}
        height={1.06}
        depth={1.06}
        yBase={1.015}
        isSoftwareGl={isSoftwareGl}
        highlighted={selected && cutawayActive}
      />

      {(selected || hovered) && (
        <mesh position={[0, 1.022, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[0.58, 0.66, 32]} />
          <meshBasicMaterial color={selected ? '#D4AC5E' : '#9E7E48'} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Interactive 3D Specimen Assembly */}
      <group ref={spinRef} position={[0, 1.24, 0]} scale={[0.88, 0.88, 0.88]}>
        <primitive object={specimenGroup} />
      </group>

      {/* Numbered 3D brass hotspot callout pins on selected specimen */}
      {selected && hotspots.length > 0 && (
        <ArtefactHotspotPins3D
          hotspots={hotspots}
          cutawayActive={cutawayActive}
          activeHotspotId={activeHotspotId}
          baseY={1.34}
          onSelectHotspot={(spot) => onSelectHotspot?.(spot.id)}
          onHoverLabel={onHoverLabel}
        />
      )}

      {/* Crisp engraved museum brass plaque */}
      <PedestalBrassPlaque
        eyebrow={shortLabel}
        label={title.replace(/\s*\(\d{4}[^)]*\)\s*/g, '').trim()}
        position={[0, 0.66, 0.745]}
        rotationX={-0.14}
        width={0.78}
        height={0.18}
      />
    </group>
  );
}

/**
 * Wing IV: Aviation & Maritime Engineering 3D Hall (1938–1945)
 * Skylit limestone and brushed-steel arched bay with steel overhead trusses,
 * a suspended large-scale Supermarine Spitfire Mk I engineering airframe hung from
 * twin cables, 4 interactive engineering specimen plinths, and archival wall plates.
 */
function AviationMaritime3DScene({
  lighting,
  selectedArtefactId,
  cutawayActive = false,
  activeHotspotId = null,
  onSelectHotspot,
  isSoftwareGl,
  reducedMotion,
  paused,
  onSelectSpecimen,
  onDoorwayGlide,
  onHoverLabel,
}: {
  lighting: ComputedAtmosphereLighting;
  selectedArtefactId: string;
  cutawayActive?: boolean;
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspotId: string | null) => void;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused: boolean;
  onSelectSpecimen: (artefactId: string) => void;
  onDoorwayGlide: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number,
    onBeforeSwitch?: () => void
  ) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl, invalidate } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const pbrSize = isSoftwareGl ? 96 : 192;
  const isDark = lighting.preset === 'twilight' || lighting.preset === 'spotlight';

  const ashlarPbr = useMemo(
    () =>
      createAshlarLimestonePbrMaps({
        stoneHex: isDark ? '#4B5059' : '#CFC6B6',
        jointHex: isDark ? '#23262C' : '#403B34',
        repeat: [5, 2],
        size: pbrSize,
        seed: 1940,
        maxAnisotropy: maxAniso,
      }),
    [isDark, pbrSize, maxAniso]
  );

  const floorPbr = useMemo(
    () =>
      createMarbleFloorPbrMaps({
        baseHex: isDark ? '#32373E' : '#DDD6C9',
        veinHex: isDark ? '#4B5563' : '#C3BAAC',
        mortarHex: isDark ? '#22262C' : '#B9B0A2',
        cols: 4,
        rows: 4,
        bondOffset: 0,
        repeat: [5, 5],
        size: pbrSize,
        seed: 1944,
        maxAnisotropy: maxAniso,
      }),
    [isDark, pbrSize, maxAniso]
  );

  const teakPbr = useMemo(
    () =>
      createTeakWoodPbrMaps({
        repeat: [2, 1],
        size: pbrSize,
        seed: 1945,
        maxAnisotropy: maxAniso,
      }),
    [pbrSize, maxAniso]
  );

  const suspendedSpitfire = useMemo(
    () => buildCompositeArtefact('spitfire_wing', maxAniso),
    [maxAniso]
  );
  const aircraftGroupRef = useRef<THREE.Group | null>(null);

  useFrame((state) => {
    if (!aircraftGroupRef.current || reducedMotion || paused) return;
    const t = state.clock.getElapsedTime();
    aircraftGroupRef.current.rotation.z = Math.sin(t * 0.45) * 0.045;
    aircraftGroupRef.current.rotation.y = Math.sin(t * 0.25) * 0.06;
  });

  useEffect(() => {
    invalidate();
    return () => {
      ashlarPbr.dispose();
      floorPbr.dispose();
      teakPbr.dispose();
    };
  }, [ashlarPbr, floorPbr, teakPbr, invalidate]);

  const doors = ROOM_DOORWAY_ROUTES.wing_aviation;
  const hallW = 16.8;
  const hallD = 16.4;
  const wallH = 7.4;

  return (
    <group>
      <color attach="background" args={[isDark ? '#181E26' : '#DCE4EC']} />
      <fog attach="fog" args={[isDark ? '#181E26' : '#DCE4EC', 18, 42]} />

      <hemisphereLight args={[lighting.skyTopColor, '#7E766B', lighting.hemiIntensity * (isDark ? 0.72 : 0.88)]} />
      <directionalLight
        position={[4, 14, 6]}
        intensity={lighting.sunLightIntensity * (isDark ? 0.76 : 0.94)}
        color={lighting.sunColor}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 10, -7]} intensity={0.48} color="#9DB8E8" />
      <pointLight
        position={[0, 4.6, 1.4]}
        color={isDark ? '#FFBD69' : '#FFD99E'}
        intensity={isDark ? 2.4 : 1.65}
        distance={18}
        decay={1.6}
      />

      {/* Terrazzo Limestone Gallery Floor + Central Inlaid Runway Strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[hallW, hallD]} />
        <meshPhysicalMaterial
          map={floorPbr.map}
          normalMap={isSoftwareGl ? undefined : floorPbr.normalMap}
          normalScale={NORMAL_SCALE_STONE}
          roughnessMap={floorPbr.roughnessMap}
          color="#FFFFFF"
          roughness={0.46}
          clearcoat={isSoftwareGl ? 0 : 0.2}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -2.0]} receiveShadow>
        <planeGeometry args={[9.4, 4.6]} />
        <meshStandardMaterial color={isDark ? '#242A32' : '#353C45'} roughness={0.62} metalness={0.14} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, 0.3]}>
        <planeGeometry args={[9.48, 0.08]} />
        <meshPhysicalMaterial color="#C8A054" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, -4.3]}>
        <planeGeometry args={[9.48, 0.08]} />
        <meshPhysicalMaterial color="#C8A054" metalness={0.92} roughness={0.18} />
      </mesh>
      {/* Subtle centerline runway dashes & recessed cobalt guide markers */}
      {[-3.4, -1.7, 0, 1.7, 3.4].map((xPos, i) => (
        <mesh key={`runway-dash-${i}`} position={[xPos, 0.012, -2.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.92, 0.07]} />
          <meshStandardMaterial color="#E5E9F0" roughness={0.48} />
        </mesh>
      ))}
      {[-4.55, 4.55].map((xPos) => (
        <mesh key={`runway-guide-${xPos}`} position={[xPos, 0.013, -2.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.06, 4.55]} />
          <meshStandardMaterial color="#3D6EF2" emissive="#3D6EF2" emissiveIntensity={0.35} roughness={0.35} />
        </mesh>
      ))}
      {/* Suspended architectural track-lighting rail overhead */}
      <mesh position={[0, wallH - 0.55, -2.0]}>
        <boxGeometry args={[9.2, 0.09, 0.14]} />
        <meshStandardMaterial color="#1F242C" metalness={0.62} roughness={0.38} />
      </mesh>
      {[-3.4, -1.1, 1.1, 3.4].map((xPos, i) => (
        <mesh key={`track-spot-${i}`} position={[xPos, wallH - 0.72, -2.0]}>
          <cylinderGeometry args={[0.08, 0.11, 0.24, 12]} />
          <meshStandardMaterial color="#2C333D" metalness={0.55} roughness={0.35} />
        </mesh>
      ))}

      {/* Perimeter Honed Limestone Walls with Belgian Bluestone Plinth Dado & Polished Brass Fillet */}
      {[
        { pos: [0, wallH * 0.5, -hallD * 0.5] as [number, number, number], rotY: 0, w: hallW },
        { pos: [-hallW * 0.5, wallH * 0.5, 0] as [number, number, number], rotY: Math.PI / 2, w: hallD },
        { pos: [hallW * 0.5, wallH * 0.5, 0] as [number, number, number], rotY: -Math.PI / 2, w: hallD },
      ].map((w, idx) => (
        <group key={`aviation-wall-${idx}`} position={w.pos} rotation={[0, w.rotY, 0]}>
          <mesh receiveShadow>
            <boxGeometry args={[w.w, wallH, 0.35]} />
            <meshPhysicalMaterial
              map={ashlarPbr.map}
              normalMap={isSoftwareGl ? undefined : ashlarPbr.normalMap}
              normalScale={NORMAL_SCALE_STONE}
              roughnessMap={ashlarPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.72}
            />
          </mesh>
          <mesh position={[0, -wallH * 0.5 + 0.55, 0.2]}>
            <boxGeometry args={[w.w, 1.1, 0.14]} />
            <meshStandardMaterial color="#2B3036" roughness={0.74} />
          </mesh>
          <mesh position={[0, -wallH * 0.5 + 1.12, 0.22]}>
            <boxGeometry args={[w.w, 0.04, 0.18]} />
            <meshPhysicalMaterial color="#C8A054" metalness={0.92} roughness={0.18} clearcoat={0.45} />
          </mesh>
        </group>
      ))}

      {/* Steel Skylight Lattice Roof Trusses & Frosted Daylight Lantern */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, wallH - 0.1, -1.2]}>
        <planeGeometry args={[14.8, 12.6]} />
        <meshStandardMaterial
          color={isDark ? '#2B3A4C' : '#F4F8FB'}
          emissive={isDark ? '#324864' : '#EBF2F7'}
          emissiveIntensity={isDark ? 0.25 : 0.72}
          roughness={0.22}
          side={THREE.DoubleSide}
        />
      </mesh>
      {[-5.2, -2.2, 0.8, 3.8].map((tz, idx) => (
        <group key={`aviation-truss-${idx}`} position={[0, wallH - 0.45, tz]}>
          <mesh>
            <boxGeometry args={[hallW - 0.4, 0.24, 0.2]} />
            <meshPhysicalMaterial color="#313942" metalness={0.78} roughness={0.34} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <boxGeometry args={[hallW - 0.8, 0.12, 0.14]} />
            <meshPhysicalMaterial color="#46515D" metalness={0.74} roughness={0.36} />
          </mesh>
        </group>
      ))}

      {/* Volumetric Zenith Skylight Shaft & Track Spotlights */}
      <VolumetricLightShaft
        position={[0, 4.1, -2.2]}
        topRadius={3.4}
        bottomRadius={5.4}
        height={6.8}
        color={lighting.oculusBeamColor}
        opacity={isDark ? 0.13 : 0.08}
      />
      <MuseumTrackSpotlight position={[-3.2, 6.4, 0.6]} aimX={-2.4} aimZ={-2.2} />
      <MuseumTrackSpotlight position={[3.2, 6.4, 0.6]} aimX={2.4} aimZ={-2.2} />

      {/* Suspended Large-Scale Supermarine Spitfire Mk I Engineering Airframe */}
      <group position={[0, 3.72, -2.15]}>
        {/* Twin steel suspension cables anchored up to skylight trusses */}
        {[-1.35, 1.35].map((cx, cIdx) => (
          <mesh key={`spitfire-cable-${cIdx}`} position={[cx, 1.65, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 3.3, 8]} />
            <meshStandardMaterial color="#8A96A3" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
        <group
          ref={aircraftGroupRef}
          rotation={[0.16, 0.34, -0.08]}
          scale={[2.85, 2.85, 2.85]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectSpecimen('art-spitfire-study');
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverLabel?.('Suspended Supermarine Spitfire Mk I Airframe');
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
            onHoverLabel?.(null);
          }}
        >
          <primitive object={suspendedSpitfire} />
        </group>
      </group>

      {/* Four Interactive Specimen Plinths (Spitfire Study, Chain Home RDF, Sextant, Higgins LCVP) */}
      {AVIATION_HALL_STATIONS.map((st) => (
        <AviationSpecimenPlinth
          key={st.artefactId}
          artefactId={st.artefactId}
          shortLabel={st.shortLabel}
          title={st.title}
          position={st.plinthPosition}
          rotationY={st.rotationY}
          selected={selectedArtefactId === st.artefactId}
          cutawayActive={selectedArtefactId === st.artefactId && cutawayActive}
          activeHotspotId={activeHotspotId}
          onSelectHotspot={onSelectHotspot}
          maxAniso={maxAniso}
          isSoftwareGl={isSoftwareGl}
          reducedMotion={reducedMotion}
          paused={paused}
          stoneTex={ashlarPbr.map}
          onSelect={() => onSelectSpecimen(st.artefactId)}
          onHoverLabel={onHoverLabel}
        />
      ))}

      {/* Large Framed Architectural & Maritime Exhibition Plates */}
      <FramedArchivalPlate
        position={[-2.9, 3.25, -7.85]}
        rotationY={0}
        width={3.1}
        height={2.05}
        imageKey="museumAviationHall"
        eyebrow="FIGHTER COMMAND · 1940"
        title="Integrated Air Defence"
        hoverLabel="Aviation & Maritime Atrium Study"
        onClick={() => onSelectSpecimen('art-spitfire-study')}
        onHoverLabel={onHoverLabel}
      />
      <FramedArchivalPlate
        position={[2.9, 3.25, -7.85]}
        rotationY={0}
        width={3.1}
        height={2.05}
        imageKey="relicLandingCraft"
        eyebrow="OPERATION OVERLORD · 1944"
        title="Amphibious Craft & Atlantic Supply"
        hoverLabel="Normandy Drop-Ramp & Convoy Plate"
        onClick={() => onSelectSpecimen('art-normandy-lcvp')}
        onHoverLabel={onHoverLabel}
      />

      {/* Oiled Burmese Teak Gallery Seating & Warm Atmospheric Motes */}
      <MuseumTeakBench position={[0, 0, 1.35]} rotationY={0} teakPbr={teakPbr} isSoftwareGl={isSoftwareGl} />
      <InteriorAmberMotes count={45} spreadX={12} spreadZ={12} maxHeight={6.4} reducedMotion={reducedMotion} />

      {/* Bidirectional Architectural Doorways back to Rotunda and Cartographic Atlas */}
      {doors.map((door) => (
        <MuseumInteractiveDoorway
          key={door.id}
          position={door.position}
          rotationY={door.rotationY}
          eyebrow={door.eyebrow}
          label={door.label}
          subtitle={door.subtitle}
          variant={door.variant ?? 'rotunda'}
          scale={0.96}
          isSoftwareGl={isSoftwareGl}
          onActivate={() => onDoorwayGlide(door.targetMode, door.position, door.rotationY)}
          onHover={onHoverLabel}
        />
      ))}
    </group>
  );
}

export interface MuseumWingRooms3DProps {
  wingMode: 'wing_atlas' | 'wing_aviation' | 'wing_auditorium' | 'wing_remembrance';
  lighting: ComputedAtmosphereLighting;
  selectedAtlasYear: number;
  atlasCutawayActive?: boolean;
  activeAtlasHotspotId?: string | null;
  onSelectAtlasHotspot?: (hotspotId: string | null) => void;
  selectedAviationArtefactId?: string;
  aviationCutawayActive?: boolean;
  activeAviationHotspotId?: string | null;
  onSelectAviationHotspot?: (hotspotId: string | null) => void;
  selectedFilmId: string;
  auditoriumCutawayActive?: boolean;
  activeAuditoriumHotspotId?: string | null;
  onSelectAuditoriumHotspot?: (hotspotId: string | null) => void;
  isSoftwareGl: boolean;
  reducedMotion?: boolean;
  paused?: boolean;
  candlelightFlicker?: boolean;
  smokeDrift?: boolean;
  onSelectAtlasYear: (year: number) => void;
  onSelectAviationArtefact?: (artefactId: string) => void;
  onSelectFilm: (filmId: string) => void;
  onDoorwayGlide: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number,
    onBeforeSwitch?: () => void
  ) => void;
  onNavigatePortal?: (route: string) => void;
  onHoverLabel?: (label: string | null) => void;
}

export function MuseumWingRooms3D({
  wingMode,
  lighting,
  selectedAtlasYear,
  atlasCutawayActive = false,
  activeAtlasHotspotId = null,
  onSelectAtlasHotspot,
  selectedAviationArtefactId = 'art-spitfire-study',
  aviationCutawayActive = false,
  activeAviationHotspotId = null,
  onSelectAviationHotspot,
  selectedFilmId,
  auditoriumCutawayActive = false,
  activeAuditoriumHotspotId = null,
  onSelectAuditoriumHotspot,
  isSoftwareGl,
  reducedMotion = false,
  paused = false,
  candlelightFlicker = true,
  smokeDrift = true,
  onSelectAtlasYear,
  onSelectAviationArtefact,
  onSelectFilm,
  onDoorwayGlide,
  onNavigatePortal,
  onHoverLabel,
}: MuseumWingRooms3DProps) {
  if (wingMode === 'wing_atlas') {
    return (
      <CartographicAtlas3DScene
        lighting={lighting}
        selectedAtlasYear={selectedAtlasYear}
        cutawayActive={atlasCutawayActive}
        activeHotspotId={activeAtlasHotspotId}
        onSelectHotspot={onSelectAtlasHotspot}
        isSoftwareGl={isSoftwareGl}
        reducedMotion={reducedMotion}
        paused={paused}
        onSelectAtlasYear={onSelectAtlasYear}
        onDoorwayGlide={onDoorwayGlide}
        onNavigatePortal={onNavigatePortal}
        onHoverLabel={onHoverLabel}
      />
    );
  }

  if (wingMode === 'wing_aviation') {
    return (
      <AviationMaritime3DScene
        lighting={lighting}
        selectedArtefactId={selectedAviationArtefactId}
        cutawayActive={aviationCutawayActive}
        activeHotspotId={activeAviationHotspotId}
        onSelectHotspot={onSelectAviationHotspot}
        isSoftwareGl={isSoftwareGl}
        reducedMotion={reducedMotion}
        paused={paused}
        onSelectSpecimen={(id) => onSelectAviationArtefact?.(id)}
        onDoorwayGlide={onDoorwayGlide}
        onHoverLabel={onHoverLabel}
      />
    );
  }

  if (wingMode === 'wing_auditorium') {
    return (
      <ImperialAuditorium3DScene
        lighting={lighting}
        selectedFilmId={selectedFilmId}
        cutawayActive={auditoriumCutawayActive}
        activeHotspotId={activeAuditoriumHotspotId}
        onSelectHotspot={onSelectAuditoriumHotspot}
        isSoftwareGl={isSoftwareGl}
        reducedMotion={reducedMotion}
        paused={paused}
        onSelectFilm={onSelectFilm}
        onDoorwayGlide={onDoorwayGlide}
        onNavigatePortal={onNavigatePortal}
        onHoverLabel={onHoverLabel}
      />
    );
  }

  return (
    <RemembranceHall3DScene
      lighting={lighting}
      isSoftwareGl={isSoftwareGl}
      reducedMotion={reducedMotion}
      paused={paused}
      candlelightFlicker={candlelightFlicker}
      smokeDrift={smokeDrift}
      onDoorwayGlide={onDoorwayGlide}
      onNavigatePortal={onNavigatePortal}
      onHoverLabel={onHoverLabel}
    />
  );
}
