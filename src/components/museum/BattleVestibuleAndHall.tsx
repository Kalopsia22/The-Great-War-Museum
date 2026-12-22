import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { BATTLES } from '../../data/battles';
import { ARTEFACTS } from '../../data/museumAndArchive';
import { CURATORIAL_MEDIA } from '../../data/media';
import type { ArtefactRecord, BattleRecord } from '../../data/types';
import type { ComputedAtmosphereLighting } from '../../utils/museumAtmosphere';
import {
  BATTLE_VESTIBULE_CONFIG,
  computeBattleHallStations,
  type BattleHallStation,
  type SpatialViewMode,
} from '../../utils/museumNavigation';
import {
  computeBattleTerrainMapHeight,
  computeBattleTerrainPins,
} from '../../utils/museumProceduralGeometry';
import type { ForensicLayerFilter } from '../../data/featuredExhibition';
import {
  applyForensicEvidenceFilter,
  applyForensicExplodeSpread,
  buildCompositeArtefact,
} from './artefactBuilders';
import {
  getArtefactHotspots,
  getHotspotWorldOffset,
  getMapTablePlaqueCopy,
  stepCutawaySpread,
  type ArtefactHotspot,
} from '../../utils/battleHallExhibits';
import { useTacticalCrossSectionTexture } from './TacticalCrossSectionCanvas';
import {
  ArchitecturalCeramicMedallion,
  ArchitecturalCeramicUrn,
  InteriorAmberMotes,
  MuseumAmberSconce,
  MuseumDisplayVitrine,
  MuseumInteractiveDoorway,
  MuseumTeakBench,
  MuseumTrackSpotlight,
  VolumetricLightShaft,
  createAshlarLimestonePbrMaps,
  createCeramicTilePbrMaps,
  createMarbleFloorPbrMaps,
  createPbrArchitecturalSurfaceMaps,
  createTeakWoodPbrMaps,
} from './museumMaterials';

const MEDIA_CACHE = new Map<string, THREE.Texture>();
const MEDIA_PENDING = new Map<string, Promise<THREE.Texture | null>>();
const NORMAL_SCALE_PLASTER = new THREE.Vector2(0.55, 0.55);
const NORMAL_SCALE_MONOLITH = new THREE.Vector2(0.66, 0.66);

function useLocalCuratorialTexture(imageKey: string): THREE.Texture | null {
  const { gl, invalidate } = useThree();
  const src = CURATORIAL_MEDIA[imageKey]?.src;
  const [tex, setTex] = useState<THREE.Texture | null>(() =>
    src ? MEDIA_CACHE.get(src) ?? null : null
  );

  useEffect(() => {
    if (!src) {
      setTex(null);
      return;
    }
    const existing = MEDIA_CACHE.get(src);
    if (existing) {
      setTex(existing);
      invalidate();
      return;
    }
    let cancelled = false;
    let pending = MEDIA_PENDING.get(src);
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
            MEDIA_CACHE.set(src, loaded);
            MEDIA_PENDING.delete(src);
            resolve(loaded);
          },
          undefined,
          () => {
            MEDIA_PENDING.delete(src);
            resolve(null);
          }
        );
      });
      MEDIA_PENDING.set(src, pending);
    }

    pending.then((loaded) => {
      if (cancelled) return;
      setTex(loaded);
      if (loaded) invalidate();
    });

    return () => {
      cancelled = true;
    };
  }, [src, gl, invalidate]);

  return tex;
}

function usePortalLintelSignTexture(
  eyebrow: string,
  title: string,
  accentHex: string
): THREE.CanvasTexture | null {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 144;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#1B1D21';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.strokeStyle = 'rgba(250, 248, 244, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accentHex;
    ctx.font = '600 20px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(eyebrow.toUpperCase(), canvas.width / 2, 46);

    ctx.fillStyle = '#FAF8F4';
    ctx.font = '600 32px Georgia, "Times New Roman", serif';
    ctx.fillText(title, canvas.width / 2, 94);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }, [eyebrow, title, accentHex]);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  return tex;
}

/**
 * Generates crisp museum brass pedestal plaque textures (battle title + exhibit subtitle).
 */
export function usePedestalBrassPlaqueTexture(
  eyebrow: string,
  label: string,
  wide = false
): THREE.CanvasTexture | null {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = wide ? 1024 : 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#181512';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#C9A25B';
    ctx.lineWidth = wide ? 5 : 4;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    const maxTextWidth = canvas.width - 56;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#D4B06C';
    ctx.font = wide
      ? '600 22px "IBM Plex Mono", ui-monospace, monospace'
      : '600 18px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(eyebrow.toUpperCase(), canvas.width / 2, 42, maxTextWidth);

    ctx.fillStyle = '#F7F1E5';
    ctx.font = wide
      ? '600 34px Georgia, "Times New Roman", serif'
      : '600 30px Georgia, "Times New Roman", serif';
    ctx.fillText(label, canvas.width / 2, 86, maxTextWidth);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }, [eyebrow, label, wide]);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  return tex;
}

export function PedestalBrassPlaque({
  eyebrow,
  label,
  position,
  rotationX = -0.18,
  width = 0.64,
  height = 0.16,
}: {
  eyebrow: string;
  label: string;
  position: [number, number, number];
  rotationX?: number;
  width?: number;
  height?: number;
}) {
  const tex = usePedestalBrassPlaqueTexture(eyebrow, label);
  return (
    <group position={position} rotation={[rotationX, 0, 0]} raycast={() => null}>
      <mesh position={[0, 0, -0.008]}>
        <boxGeometry args={[width + 0.036, height + 0.032, 0.018]} />
        <meshPhysicalMaterial color="#A38047" metalness={0.86} roughness={0.26} />
      </mesh>
      {tex && (
        <mesh position={[0, 0, 0.004]}>
          <planeGeometry args={[width, height]} />
          <meshStandardMaterial map={tex} roughness={0.34} metalness={0.14} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Generates crisp numbered disc textures for interactive 3D brass hotspot pins.
 */
function useHotspotBadgeTexture(num: 1 | 2 | 3 | 4, active: boolean): THREE.CanvasTexture | null {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = active ? '#D9AE57' : '#1E1A15';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = active ? '#FFF5DE' : '#D2AA61';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = active ? '#1A1612' : '#FAF3E3';
    ctx.font = '700 66px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 64, 68);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, [num, active]);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  return tex;
}

function HotspotPinBadge({
  hotspot,
  position,
  isActive,
  onSelect,
  onHoverLabel,
}: {
  hotspot: ArtefactHotspot;
  position: [number, number, number];
  isActive: boolean;
  onSelect: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const badgeTex = useHotspotBadgeTexture(hotspot.number, isActive);
  const badgeRef = useRef<THREE.Group | null>(null);
  const { camera } = useThree();

  useFrame(() => {
    if (!badgeRef.current) return;
    badgeRef.current.lookAt(camera.position);
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHoverLabel?.(`${hotspot.number} · ${hotspot.title}`);
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
        onHoverLabel?.(null);
      }}
    >
      {/* Generous hit target so small brass pins click effortlessly */}
      <mesh>
        <sphereGeometry args={[0.11, 10, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* Subtle brass anchor ring & hairline pin stem */}
      <mesh position={[0, -0.055, 0]}>
        <cylinderGeometry args={[0.005, 0.007, 0.08, 6]} />
        <meshPhysicalMaterial color="#C9A25B" metalness={0.86} roughness={0.24} />
      </mesh>
      <group ref={badgeRef} scale={isActive ? 1.18 : 1}>
        <mesh>
          <circleGeometry args={[0.068, 20]} />
          {badgeTex ? (
            <meshBasicMaterial map={badgeTex} transparent />
          ) : (
            <meshBasicMaterial color={isActive ? '#D9AE57' : '#241F1A'} />
          )}
        </mesh>
      </group>
    </group>
  );
}

export function ArtefactHotspotPins3D({
  hotspots,
  cutawayActive,
  activeHotspotId,
  baseY,
  onSelectHotspot,
  onHoverLabel,
}: {
  hotspots: readonly ArtefactHotspot[];
  cutawayActive: boolean;
  activeHotspotId: string | null;
  baseY: number;
  onSelectHotspot?: (hotspot: ArtefactHotspot) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const spreadRef = useRef(cutawayActive ? 1 : 0);
  const [renderSpread, setRenderSpread] = useState(cutawayActive ? 1 : 0);

  useFrame((_, delta) => {
    const target = cutawayActive ? 1 : 0;
    const next = stepCutawaySpread(spreadRef.current, target, delta);
    if (Math.abs(next - spreadRef.current) > 0.005) {
      spreadRef.current = next;
      setRenderSpread(next);
    }
  });

  return (
    <group position={[0, baseY, 0]}>
      {hotspots.map((hotspot) => {
        const pos = getHotspotWorldOffset(hotspot, renderSpread);
        return (
          <HotspotPinBadge
            key={hotspot.id}
            hotspot={hotspot}
            position={pos}
            isActive={activeHotspotId === hotspot.id}
            onSelect={() => onSelectHotspot?.(hotspot)}
            onHoverLabel={onHoverLabel}
          />
        );
      })}
    </group>
  );
}

function VestibulePortalArchway({
  variant,
  position,
  rotationY,
  eyebrow,
  title,
  hoverLabel,
  creamLimestonePbr,
  ashlarPbr,
  flutedCeramicPbr,
  teakWoodPbr,
  skyBackdropColor,
  isSoftwareGl,
  onClick,
  onHoverLabel,
}: {
  variant: 'exit_gateway' | 'enter_hall';
  position: [number, number, number];
  rotationY: number;
  eyebrow: string;
  title: string;
  hoverLabel: string;
  creamLimestonePbr: ReturnType<typeof createPbrArchitecturalSurfaceMaps>;
  ashlarPbr?: ReturnType<typeof createAshlarLimestonePbrMaps>;
  flutedCeramicPbr: ReturnType<typeof createCeramicTilePbrMaps>;
  teakWoodPbr: ReturnType<typeof createTeakWoodPbrMaps>;
  skyBackdropColor: string;
  isSoftwareGl: boolean;
  onClick: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const isExit = variant === 'exit_gateway';
  const accentHex = isExit ? '#DFC48D' : '#C9A769';
  const plaqueTex = usePortalLintelSignTexture(eyebrow, title, accentHex);
  const activeNormal = (pbr: ReturnType<typeof createPbrArchitecturalSurfaceMaps> | ReturnType<typeof createCeramicTilePbrMaps>) =>
    isSoftwareGl ? undefined : pbr.normalMap;

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        document.body.style.cursor = '';
        onHoverLabel?.(null);
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHoverLabel?.(hoverLabel);
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
        onHoverLabel?.(null);
      }}
    >
      {/* Generous invisible doorway click surface */}
      <mesh position={[0, 2.25, 0.32]}>
        <planeGeometry args={[3.4, 4.5]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Solid Wall-Embedded Ashlar Limestone Surround, Side Cheeks & Entablature */}
      <group raycast={() => null}>
        {/* Left & right solid limestone masonry piers extending deep into the curved wall */}
        {[-1.68, 1.68].map((sx, sIdx) => (
          <mesh key={`${variant}-wing-pier-${sIdx}`} position={[sx, 2.22, -0.46]} castShadow={!isSoftwareGl} receiveShadow>
            <boxGeometry args={[0.92, 4.44, 1.44]} />
            <meshStandardMaterial
              map={ashlarPbr?.map ?? creamLimestonePbr.map}
              normalMap={ashlarPbr && !isSoftwareGl ? ashlarPbr.normalMap : undefined}
              color="#D8CFC0"
              roughness={0.76}
            />
          </mesh>
        ))}
        {/* Solid masonry spandrel / upper frieze bridging smoothly above the arch crown */}
        <mesh position={[0, 3.98, -0.46]} receiveShadow>
          <boxGeometry args={[4.28, 0.94, 1.44]} />
          <meshStandardMaterial
            map={ashlarPbr?.map ?? creamLimestonePbr.map}
            normalMap={ashlarPbr && !isSoftwareGl ? ashlarPbr.normalMap : undefined}
            color="#D2C8B6"
            roughness={0.74}
          />
        </mesh>
        {/* Solid rear masonry wall cap closing the entire back of the portal */}
        <mesh position={[0, 2.22, -1.16]} receiveShadow>
          <boxGeometry args={[4.3, 4.44, 0.16]} />
          <meshStandardMaterial
            map={ashlarPbr?.map ?? creamLimestonePbr.map}
            color="#C9BFA9"
            roughness={0.82}
          />
        </mesh>
        {/* Dark bronze crowning entablature cornice ABOVE the frieze plaque (zero clipping) */}
        <mesh position={[0, 4.56, -0.38]}>
          <boxGeometry args={[4.52, 0.22, 1.66]} />
          <meshPhysicalMaterial color="#2C251E" metalness={0.78} roughness={0.32} />
        </mesh>
        {/* Subtle brass lip molding under the dark bronze cornice */}
        <mesh position={[0, 4.43, 0.29]}>
          <boxGeometry args={[4.36, 0.045, 0.08]} />
          <meshPhysicalMaterial color="#A8864D" metalness={0.88} roughness={0.26} />
        </mesh>

        {/* Single crisp carved limestone jamb pair + molded semicircular arch surround */}
        {[-1.2, 1.2].map((px, sideIdx) => (
          <group key={`${variant}-jamb-cer-${sideIdx}`} position={[px, 0, 0.14]}>
            <mesh position={[0, 1.21, 0]}>
              <boxGeometry args={[0.26, 2.42, 0.28]} />
              <meshStandardMaterial map={creamLimestonePbr.map} color="#ECE6D9" roughness={0.66} />
            </mesh>
            <mesh position={[0, 0.12, 0.02]}>
              <boxGeometry args={[0.34, 0.24, 0.34]} />
              <meshStandardMaterial color="#4A4D50" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.78, 0.02]}>
              <boxGeometry args={[0.3, 1.08, 0.3]} />
              <meshPhysicalMaterial
                map={flutedCeramicPbr.map}
                normalMap={activeNormal(flutedCeramicPbr)}
                roughnessMap={flutedCeramicPbr.roughnessMap}
                color="#FFFFFF"
                roughness={0.32}
                clearcoat={0.56}
              />
            </mesh>
            <mesh position={[0, 1.34, 0.02]}>
              <boxGeometry args={[0.34, 0.06, 0.34]} />
              <meshPhysicalMaterial map={teakWoodPbr.map} color="#FFFFFF" roughness={0.42} clearcoat={0.38} />
            </mesh>
            <mesh position={[0, 2.4, 0.02]}>
              <boxGeometry args={[0.34, 0.1, 0.34]} />
              <meshStandardMaterial color="#EFEAE0" roughness={0.52} />
            </mesh>
          </group>
        ))}
        {/* Flush carved arch molding & subtle antique brass archivolt trim */}
        <mesh position={[0, 2.4, 0.14]}>
          <torusGeometry args={[1.19, 0.13, 12, 32, Math.PI]} />
          <meshStandardMaterial map={creamLimestonePbr.map} color="#ECE6D9" roughness={0.64} />
        </mesh>
        <mesh position={[0, 2.4, 0.24]}>
          <torusGeometry args={[1.29, 0.032, 10, 32, Math.PI]} />
          <meshPhysicalMaterial color="#9E7E4C" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, 3.6, 0.22]}>
          <boxGeometry args={[0.26, 0.24, 0.16]} />
          <meshStandardMaterial color="#EFEAE0" roughness={0.52} />
        </mesh>
      </group>

      {/* Readable Bronze-Rimmed Lintel Wayfinding Plaque Mounted Flush on Frieze Below Cornice */}
      <group position={[0, 4.02, 0.28]}>
        <mesh position={[0, 0, -0.025]}>
          <boxGeometry args={[2.56, 0.64, 0.06]} />
          <meshPhysicalMaterial color="#8F734B" metalness={0.78} roughness={0.28} />
        </mesh>
        {plaqueTex && (
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[2.44, 0.54]} />
            <meshBasicMaterial map={plaqueTex} />
          </mesh>
        )}
      </group>

      <ArchitecturalCeramicUrn
        position={[-1.78, 0, 0.42]}
        scale={0.88}
        glazeColor="#E5DFD2"
        accentBandColor="#8A6E4D"
        isSoftwareGl={isSoftwareGl}
      />
      <ArchitecturalCeramicUrn
        position={[1.78, 0, 0.42]}
        scale={0.88}
        glazeColor="#E5DFD2"
        accentBandColor="#8A6E4D"
        isSoftwareGl={isSoftwareGl}
      />

      {/* Recessed Interior Passageway (Clean Indirect Stone Depth, Zero Exposed Back) */}
      <group raycast={() => null}>
        <mesh position={[0, 1.78, -0.92]}>
          <planeGeometry args={[2.24, 3.56]} />
          <meshStandardMaterial
            color={isExit ? '#B8A88D' : '#6A5844'}
            emissive={isExit ? '#B99F78' : '#8A5E2E'}
            emissiveIntensity={isExit ? 0.26 : 0.2}
            roughness={0.72}
          />
        </mesh>
        {isExit &&
          [-0.62, 0, 0.62].map((cx, idx) => (
            <mesh key={`exit-courtyard-col-${idx}`} position={[cx, 1.7, -0.82]}>
              <boxGeometry args={[0.14, 2.8, 0.08]} />
              <meshStandardMaterial color="#D4CBB8" emissive="#B99F78" emissiveIntensity={0.14} roughness={0.78} />
            </mesh>
          ))}
        {[-1.1, 1.1].map((wx, idx) => (
          <mesh key={`enter-corridor-wall-${idx}`} position={[wx, 1.76, -0.45]}>
            <boxGeometry args={[0.12, 3.52, 1.05]} />
            <meshStandardMaterial
              map={ashlarPbr?.map ?? creamLimestonePbr.map}
              color="#7D6C5A"
              roughness={0.78}
            />
          </mesh>
        ))}
        <mesh position={[0, 0.04, -0.45]}>
          <boxGeometry args={[2.24, 0.06, 1.12]} />
          <meshStandardMaterial color="#4A443C" roughness={0.62} />
        </mesh>
        <mesh position={[0, 3.05, -0.52]}>
          <boxGeometry args={[1.92, 0.05, 0.12]} />
          <meshStandardMaterial
            color="#FFF6DF"
            emissive="#FFD490"
            emissiveIntensity={0.72}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Clean Radial Bronze Fanlight Transom + Partly Open Glazed Bronze Double Doors */}
      <group position={[0, 0, 0.02]} raycast={() => null}>
        {/* Horizontal bronze transom bar cleanly separating doors from fanlight */}
        <mesh position={[0, 2.38, 0]}>
          <boxGeometry args={[2.22, 0.085, 0.1]} />
          <meshPhysicalMaterial color="#2A231C" metalness={0.78} roughness={0.3} />
        </mesh>
        {/* Outer semicircular fanlight bronze frame */}
        <mesh position={[0, 2.38, 0.01]}>
          <torusGeometry args={[1.06, 0.038, 8, 28, Math.PI]} />
          <meshPhysicalMaterial color="#2A231C" metalness={0.78} roughness={0.3} />
        </mesh>
        {/* Radial bronze fanlight spokes (cleanly terminating inside arch) */}
        {[-0.58, 0, 0.58].map((ang, sIdx) => (
          <mesh
            key={`${variant}-fan-${sIdx}`}
            position={[Math.sin(ang) * 0.51, 2.38 + Math.cos(ang) * 0.51, 0.01]}
            rotation={[0, 0, -ang]}
          >
            <boxGeometry args={[0.034, 1.0, 0.06]} />
            <meshPhysicalMaterial color="#2A231C" metalness={0.78} roughness={0.3} />
          </mesh>
        ))}
        {/* Hinged glazed dark-bronze double doors */}
        {[-0.58, 0.58].map((doorX, dIdx) => {
          const swing = isExit ? (dIdx === 0 ? 0.58 : -0.58) : dIdx === 0 ? 0.42 : -0.42;
          return (
            <group
              key={`${variant}-door-leaf-${dIdx}`}
              position={[doorX, 1.18, -0.06]}
              rotation={[0, swing, 0]}
            >
              <mesh>
                <boxGeometry args={[0.64, 2.32, 0.06]} />
                <meshPhysicalMaterial color="#3A3229" metalness={0.78} roughness={0.34} />
              </mesh>
              <mesh position={[0, 0.1, 0.035]}>
                <planeGeometry args={[0.42, 1.62]} />
                <meshPhysicalMaterial
                  color={isExit ? '#F6F1E5' : '#EBD9B8'}
                  emissive={isExit ? '#FFF3D6' : '#D4A460'}
                  emissiveIntensity={isExit ? 0.36 : 0.2}
                  transparent
                  opacity={isExit ? 0.32 : 0.42}
                  roughness={0.14}
                />
              </mesh>
              {/* Subtle brass vertical pull handle */}
              <mesh position={[dIdx === 0 ? 0.22 : -0.22, -0.05, 0.048]}>
                <boxGeometry args={[0.025, 0.36, 0.025]} />
                <meshPhysicalMaterial color="#C8A256" metalness={0.9} roughness={0.22} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Teak & Honed Stone Threshold Platform Slab */}
      <mesh position={[0, 0.04, 0.65]}>
        <boxGeometry args={[2.46, 0.08, 1.15]} />
        <meshPhysicalMaterial
          map={teakWoodPbr.map}
          roughnessMap={teakWoodPbr.roughnessMap}
          color="#FFFFFF"
          roughness={0.42}
          clearcoat={0.38}
        />
      </mesh>
      <mesh position={[0, 0.082, 0.65]}>
        <boxGeometry args={[2.18, 0.015, 0.92]} />
        <meshStandardMaterial color="#EFEAE0" roughness={0.38} />
      </mesh>
    </group>
  );
}

/**
 * Grounded Classical Limestone Rotunda Foyer Wall Bay Ring with Bluestone Skirting,
 * Burmese Teak Wainscot Panelling, Pilasters & Clerestory Daylight Windows.
 */
function EnclosedVestibuleArchitecture({
  wallHex,
  plinthHex,
  ceilingHex,
  isDarkMode,
  limestonePbr,
  teakWoodPbr,
  isSoftwareGl,
}: {
  wallHex: string;
  plinthHex: string;
  ceilingHex: string;
  isDarkMode: boolean;
  limestonePbr: ReturnType<typeof createPbrArchitecturalSurfaceMaps>;
  teakWoodPbr: ReturnType<typeof createTeakWoodPbrMaps>;
  isSoftwareGl: boolean;
}) {
  const activeNormal = isSoftwareGl ? undefined : limestonePbr.normalMap;
  const bayAngles = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => (idx / 12) * Math.PI * 2),
    []
  );
  const clerestoryGlass = isDarkMode ? '#33465D' : '#8BA4B8';
  const clerestoryGlow = isDarkMode ? '#223142' : '#9CB2C4';

  return (
    <group raycast={() => null}>
      {/* Continuous Cylindrical Ashlar Limestone Foyer Drum (radius = 14.5m, enclosed to height 7.4m) */}
      <mesh position={[0, 3.7, -0.5]} receiveShadow>
        <cylinderGeometry args={[14.5, 14.5, 7.4, 48, 1, true]} />
        <meshStandardMaterial
          map={limestonePbr.map}
          normalMap={activeNormal}
          normalScale={NORMAL_SCALE_PLASTER}
          color={isDarkMode ? '#52565E' : '#CFC6B6'}
          roughness={0.82}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Belgian Bluestone Base Plinth Ring & Teak Wainscot Band */}
      <mesh position={[0, 0.16, -0.5]}>
        <cylinderGeometry args={[14.28, 14.28, 0.32, 48, 1, true]} />
        <meshStandardMaterial color="#4A4D50" roughness={0.78} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 0.86, -0.5]}>
        <cylinderGeometry args={[14.3, 14.3, 1.06, 48, 1, true]} />
        <meshPhysicalMaterial
          map={teakWoodPbr.map}
          roughnessMap={teakWoodPbr.roughnessMap}
          color="#FFFFFF"
          roughness={0.44}
          clearcoat={0.34}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Coffered Limestone Ceiling Canopy & Radial Teak Joists */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 7.35, -0.5]}>
        <circleGeometry args={[14.8, 48]} />
        <meshStandardMaterial color={ceilingHex} roughness={0.88} />
      </mesh>
      <mesh position={[0, 7.22, -0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[14.2, 0.18, 10, 48]} />
        <meshStandardMaterial color={plinthHex} roughness={0.72} />
      </mesh>
      {[0, 1, 2, 3].map((rIdx) => (
        <mesh
          key={`vest-ceiling-joist-${rIdx}`}
          position={[0, 7.18, -0.5]}
          rotation={[0, (rIdx * Math.PI) / 4, 0]}
        >
          <boxGeometry args={[28.4, 0.24, 0.28]} />
          <meshPhysicalMaterial
            map={teakWoodPbr.map}
            roughnessMap={teakWoodPbr.roughnessMap}
            color="#FFFFFF"
            roughness={0.44}
            clearcoat={0.28}
          />
        </mesh>
      ))}

      {/* Circular Overhead Bronze Track Lighting Ring + Spotlights */}
      <mesh position={[0, 6.95, -0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[6.2, 0.045, 8, 48]} />
        <meshPhysicalMaterial color="#2D2823" metalness={0.78} roughness={0.34} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((sIdx) => {
        const ang = (sIdx / 6) * Math.PI * 2;
        return (
          <MuseumTrackSpotlight
            key={`vest-spot-${sIdx}`}
            position={[Math.cos(ang) * 6.2, 6.92, -0.5 + Math.sin(ang) * 6.2]}
            aimX={-Math.cos(ang) * 0.28}
            aimZ={-Math.sin(ang) * 0.28}
            bulbColor="#FFF4DC"
          />
        );
      })}

      {/* 12 Structural Pilasters (omitting bays occupied by flush doorways) + Clerestory Windows */}
      {bayAngles.map((ang, idx) => {
        const r = 14.22;
        const px = Math.cos(ang) * r;
        const pz = -0.5 + Math.sin(ang) * r;
        const winAng = ang + Math.PI / 12;
        const wx = Math.cos(winAng) * 14.32;
        const wz = -0.5 + Math.sin(winAng) * 14.32;
        // Skip pilasters inside the three flush doorway bays (west alcove, left sanctuary, right hall portal)
        const doorwayAngles = [3.631, 4.327, 5.097];
        const overlapsDoorway = doorwayAngles.some((dAng) => {
          const diff = Math.abs(Math.atan2(Math.sin(ang - dAng), Math.cos(ang - dAng)));
          return diff < 0.24;
        });

        return (
          <group key={`vest-bay-${idx}`}>
            {!overlapsDoorway && (
              <mesh
                position={[px, 3.65, pz]}
                rotation={[0, -ang + Math.PI / 2, 0]}
                castShadow={!isSoftwareGl}
                receiveShadow
              >
                <boxGeometry args={[0.56, 7.1, 0.36]} />
                <meshStandardMaterial color={plinthHex} roughness={0.74} />
              </mesh>
            )}
            {idx % 2 === 0 && (
              <group position={[wx, 5.45, wz]} rotation={[0, -winAng - Math.PI / 2, 0]}>
                <mesh>
                  <boxGeometry args={[3.1, 1.85, 0.14]} />
                  <meshPhysicalMaterial color="#3A342D" metalness={0.74} roughness={0.34} />
                </mesh>
                <mesh position={[0, 0, 0.08]}>
                  <planeGeometry args={[2.86, 1.62]} />
                  <meshStandardMaterial
                    color={clerestoryGlass}
                    emissive={clerestoryGlow}
                    emissiveIntensity={isDarkMode ? 0.3 : 0.48}
                    roughness={0.22}
                  />
                </mesh>
                {[-0.72, 0, 0.72].map((mx, mIdx) => (
                  <mesh key={`vest-win-mul-${mIdx}`} position={[mx, 0, 0.095]}>
                    <boxGeometry args={[0.04, 1.64, 0.04]} />
                    <meshPhysicalMaterial color="#3A342D" metalness={0.76} roughness={0.34} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

/**
 * Floating 3D war artefact seated cleanly over a brass conservation ring on a museum pedestal.
 */
function FloatingSpecimenModel({
  artefact,
  position,
  rotationY = 0,
  scale = 0.72,
  isHighlighted = false,
  cutawayActive = false,
  wireframe = false,
  evidenceLayerMode = 'all',
  isSoftwareGl,
  reducedMotion,
  paused,
  hoverLabel,
  onSelect,
  onHoverLabel,
}: {
  artefact: ArtefactRecord;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  isHighlighted?: boolean;
  cutawayActive?: boolean;
  wireframe?: boolean;
  evidenceLayerMode?: ForensicLayerFilter;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused: boolean;
  hoverLabel: string;
  onSelect: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl, invalidate } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const meshRef = useRef<THREE.Group | null>(null);
  const spreadRef = useRef(0);

  const group = useMemo(() => {
    const built = buildCompositeArtefact(artefact.model3DType, maxAniso);
    built.scale.setScalar(scale);
    return built;
  }, [artefact.model3DType, maxAniso, scale]);

  useEffect(() => {
    applyForensicEvidenceFilter(group, evidenceLayerMode, wireframe);
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = !isSoftwareGl;
      }
    });
  }, [group, evidenceLayerMode, wireframe, isSoftwareGl]);

  useEffect(() => {
    if (isSoftwareGl) {
      const target = cutawayActive ? 1 : 0;
      spreadRef.current = target;
      applyForensicExplodeSpread(group, target);
      invalidate();
    }
  }, [cutawayActive, group, isSoftwareGl, invalidate]);

  useEffect(() => {
    return () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
    };
  }, [group]);

  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(0.08, delta);
    const targetSpread = cutawayActive ? 1 : 0;
    const nextSpread = stepCutawaySpread(spreadRef.current, targetSpread, dt);
    if (Math.abs(nextSpread - spreadRef.current) > 0.001) {
      spreadRef.current = nextSpread;
      applyForensicExplodeSpread(group, nextSpread);
    }

    if (reducedMotion || paused || !meshRef.current) return;
    elapsedRef.current += dt;
    meshRef.current.rotation.y += dt * (isHighlighted ? (cutawayActive ? 0.22 : 0.36) : 0.16);
    meshRef.current.position.y =
      position[1] + 0.012 + Math.sin(elapsedRef.current * 1.15 + position[0]) * 0.01;
  });

  return (
    <group
      ref={meshRef}
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHoverLabel?.(hoverLabel);
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
        onHoverLabel?.(null);
      }}
    >
      {/* Invisible raycast hit-collider so slender 3D specimens never miss clicks */}
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[1.1, 1.1, 1.1]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <primitive object={group} />
    </group>
  );
}

/**
 * Framed archival campaign photograph mounted on an angled brass & marble easel stand
 * with mitered gilt molding, recessed archival mat, and museum glass specular sheen.
 */
function FramedPhotoStand({
  artefact,
  position,
  isHighlighted = false,
  reducedMotion,
  paused,
  hoverLabel,
  onSelect,
  onHoverLabel,
}: {
  artefact: ArtefactRecord;
  position: [number, number, number];
  isHighlighted?: boolean;
  reducedMotion: boolean;
  paused: boolean;
  hoverLabel: string;
  onSelect: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const tex = useLocalCuratorialTexture(artefact.imageKey ?? 'ww1WesternFront');
  const standRef = useRef<THREE.Group | null>(null);
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    if (reducedMotion || paused || !standRef.current) return;
    elapsedRef.current += Math.min(0.08, delta);
    standRef.current.position.y =
      position[1] + Math.sin(elapsedRef.current * 0.95 + position[0]) * 0.012;
  });

  return (
    <group
      ref={standRef}
      position={position}
      rotation={[-0.14, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHoverLabel?.(hoverLabel);
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
        onHoverLabel?.(null);
      }}
    >
      <mesh position={[0, 0.32, 0]}>
        <boxGeometry args={[1.25, 1.05, 0.45]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Rear brass easel support strut */}
      <mesh position={[0, 0.16, -0.16]} rotation={[0.38, 0, 0]}>
        <boxGeometry args={[0.065, 0.56, 0.04]} />
        <meshPhysicalMaterial color="#A38353" roughness={0.28} metalness={0.78} clearcoat={0.25} />
      </mesh>

      {/* Outer oiled Burmese teak hardwood frame */}
      <mesh position={[0, 0.34, 0]}>
        <boxGeometry args={[1.12, 0.86, 0.068]} />
        <meshPhysicalMaterial
          color={isHighlighted ? '#8F5934' : '#6A3F23'}
          roughness={0.36}
          metalness={0.08}
          clearcoat={0.42}
          clearcoatRoughness={0.22}
        />
      </mesh>

      {/* Inner warm gilt bronze fillet step */}
      <mesh position={[0, 0.34, 0.024]}>
        <boxGeometry args={[1.0, 0.74, 0.022]} />
        <meshStandardMaterial color="#B89356" roughness={0.32} metalness={0.74} />
      </mesh>

      {/* Cream ivory archival museum mat */}
      <mesh position={[0, 0.34, 0.032]}>
        <boxGeometry args={[0.94, 0.68, 0.014]} />
        <meshStandardMaterial color="#FCF7F1" roughness={0.82} />
      </mesh>

      {/* Archival photograph plate */}
      <mesh position={[0, 0.34, 0.042]}>
        <planeGeometry args={[0.82, 0.56]} />
        {tex ? (
          <meshStandardMaterial
            key="photo-mapped"
            map={tex}
            emissive="#FFFFFF"
            emissiveMap={tex}
            emissiveIntensity={0.22}
            color="#FFFFFF"
            roughness={0.48}
            metalness={0.02}
          />
        ) : (
          <meshStandardMaterial key="photo-fallback" color="#EAD8D3" roughness={0.75} />
        )}
      </mesh>
    </group>
  );
}

/**
 * Framed living archival campaign study mounted onto a dappled stucco monolith wall.
 */
function FramedCampaignPlate({
  imageKey,
  width,
  height,
  position,
  rotationY = 0,
  frameColor = '#8E6D43',
  label,
  onClick,
  onHoverLabel,
}: {
  imageKey: string;
  width: number;
  height: number;
  position: [number, number, number];
  rotationY?: number;
  frameColor?: string;
  label: string;
  onClick?: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const tex = useLocalCuratorialTexture(imageKey);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
      onPointerOver={
        onClick
          ? (e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverLabel?.(label);
            }
          : undefined
      }
      onPointerOut={
        onClick
          ? () => {
              document.body.style.cursor = '';
              onHoverLabel?.(null);
            }
          : undefined
      }
    >
      {onClick && (
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[width + 0.24, height + 0.24, 0.16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {/* Outer beveled Burmese teak hardwood frame */}
      <mesh position={[0, 0, -0.025]}>
        <boxGeometry args={[width + 0.22, height + 0.22, 0.065]} />
        <meshPhysicalMaterial
          color={frameColor === '#8E6D43' || frameColor === '#8F6E43' ? '#6D4225' : frameColor}
          roughness={0.38}
          metalness={0.08}
          clearcoat={0.42}
          clearcoatRoughness={0.22}
        />
      </mesh>
      {/* Inner recessed antique brass shadow bevel */}
      <mesh position={[0, 0, 0.006]}>
        <boxGeometry args={[width + 0.12, height + 0.12, 0.022]} />
        <meshStandardMaterial color="#B89254" roughness={0.32} metalness={0.72} />
      </mesh>
      {/* Cream museum mat */}
      <mesh position={[0, 0, 0.012]}>
        <boxGeometry args={[width + 0.06, height + 0.06, 0.012]} />
        <meshStandardMaterial color="#FAF7F0" roughness={0.82} />
      </mesh>
      {/* Photographic study */}
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[width, height]} />
        {tex ? (
          <meshStandardMaterial
            key="plate-mapped"
            map={tex}
            emissive="#FFFFFF"
            emissiveMap={tex}
            emissiveIntensity={0.22}
            color="#FFFFFF"
            roughness={0.48}
            metalness={0.02}
          />
        ) : (
          <meshStandardMaterial key="plate-fallback" color="#E5DFD2" roughness={0.8} />
        )}
      </mesh>
    </group>
  );
}

/**
 * Realistic Honed French Limestone, Carrara Marble & Burmese Teak Vestibule leading into WWI / WWII Battle Rooms.
 */
export function BattleVestibuleScene({
  vestibuleMode,
  lighting,
  wireframe,
  evidenceLayerMode,
  isSoftwareGl,
  reducedMotion,
  paused = false,
  onEnterBattleRoom,
  onReturnToRotunda,
  onExitToGateway,
  onDoorwayGlide,
  onInspectArtefact,
  onHoverLabel,
}: {
  vestibuleMode: 'vestibule_ww1' | 'vestibule_ww2';
  lighting: ComputedAtmosphereLighting;
  wireframe: boolean;
  evidenceLayerMode: ForensicLayerFilter;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused?: boolean;
  onEnterBattleRoom: () => void;
  onReturnToRotunda?: () => void;
  onExitToGateway?: () => void;
  onDoorwayGlide?: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number,
    onBeforeSwitch?: () => void
  ) => void;
  onInspectArtefact: (art: ArtefactRecord, battle?: BattleRecord) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl, scene, invalidate } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const cfg = BATTLE_VESTIBULE_CONFIG[vestibuleMode];
  const pbrSize = isSoftwareGl ? 96 : 192;

  const limestoneDarkPbr = useMemo(
    () =>
      createPbrArchitecturalSurfaceMaps({
        baseHex: cfg.slabColorHex,
        secondaryHex: '#DCD4C5',
        veinRgba: 'rgba(130, 122, 108, 0.2)',
        dappledShadow: false,
        veinStrength: 0.9,
        normalStrength: 2.1,
        baseRoughness: 0.72,
        roughnessVariance: 0.14,
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: vestibuleMode === 'vestibule_ww1' ? 1914 : 1939,
      }),
    [cfg.slabColorHex, maxAniso, vestibuleMode, pbrSize]
  );

  const creamLimestonePbr = useMemo(
    () =>
      createPbrArchitecturalSurfaceMaps({
        baseHex: '#EFEBE1',
        secondaryHex: '#E2DACB',
        veinRgba: 'rgba(138, 130, 118, 0.18)',
        dappledShadow: false,
        veinStrength: 0.85,
        normalStrength: 2.0,
        baseRoughness: 0.68,
        roughnessVariance: 0.14,
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: 2018,
      }),
    [maxAniso, pbrSize]
  );

  const warmTravertinePbr = useMemo(
    () =>
      createPbrArchitecturalSurfaceMaps({
        baseHex: '#DFD6C5',
        secondaryHex: '#EFEAE0',
        veinRgba: 'rgba(130, 118, 100, 0.22)',
        dappledShadow: false,
        veinStrength: 1.0,
        normalStrength: 2.1,
        baseRoughness: 0.64,
        roughnessVariance: 0.14,
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: 2045,
      }),
    [maxAniso, pbrSize]
  );

  const marbleFloorPbr = useMemo(
    () =>
      createMarbleFloorPbrMaps({
        baseHex: '#EFECE3',
        veinHex: '#A0988C',
        mortarHex: '#BCB5A8',
        cols: 3,
        rows: 3,
        bondOffset: 0,
        repeat: [5, 5],
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: vestibuleMode === 'vestibule_ww1' ? 1933 : 1943,
      }),
    [maxAniso, vestibuleMode, pbrSize]
  );

  const warmMarbleFloorPbr = useMemo(
    () =>
      createMarbleFloorPbrMaps({
        baseHex: '#E4DDD0',
        veinHex: '#928879',
        mortarHex: '#AEA698',
        cols: 3,
        rows: 3,
        bondOffset: 0.5,
        repeat: [4, 4],
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: vestibuleMode === 'vestibule_ww1' ? 1935 : 1945,
      }),
    [maxAniso, vestibuleMode, pbrSize]
  );

  const teakWoodPbr = useMemo(
    () =>
      createTeakWoodPbrMaps({
        repeat: [2, 1],
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: vestibuleMode === 'vestibule_ww1' ? 1927 : 1949,
      }),
    [maxAniso, vestibuleMode, pbrSize]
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
        glazeRoughness: 0.26,
        repeat: [2, 1],
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: vestibuleMode === 'vestibule_ww1' ? 1928 : 1948,
      }),
    [maxAniso, vestibuleMode, pbrSize]
  );

  const ashlarPbr = useMemo(
    () =>
      createAshlarLimestonePbrMaps({
        stoneHex: '#CFC6B6',
        jointHex: '#403B34',
        cols: 4,
        rows: 5,
        bondOffset: 0.5,
        repeat: [2, 2],
        size: pbrSize,
        maxAnisotropy: maxAniso,
        seed: vestibuleMode === 'vestibule_ww1' ? 1916 : 1942,
      }),
    [maxAniso, vestibuleMode, pbrSize]
  );

  useEffect(() => {
    return () => {
      limestoneDarkPbr.dispose();
      creamLimestonePbr.dispose();
      warmTravertinePbr.dispose();
      marbleFloorPbr.dispose();
      warmMarbleFloorPbr.dispose();
      teakWoodPbr.dispose();
      flutedCeramicPbr.dispose();
      ashlarPbr.dispose();
    };
  }, [
    limestoneDarkPbr,
    creamLimestonePbr,
    warmTravertinePbr,
    marbleFloorPbr,
    warmMarbleFloorPbr,
    teakWoodPbr,
    flutedCeramicPbr,
    ashlarPbr,
  ]);

  const flankArtefacts = useMemo(() => {
    const map = new Map(ARTEFACTS.map((a) => [a.id, a]));
    return cfg.flankArtefactIds
      .map((id) => map.get(id))
      .filter((a): a is ArtefactRecord => Boolean(a));
  }, [cfg.flankArtefactIds]);

  const isDarkMode = lighting.preset === 'twilight' || lighting.preset === 'spotlight';
  const domeBg = lighting.galleryWallColor;

  useEffect(() => {
    scene.background = new THREE.Color(domeBg);
    scene.fog = new THREE.FogExp2(lighting.fogColor, 0.009);
    invalidate();
    return () => {
      scene.background = null;
      scene.fog = null;
    };
  }, [scene, domeBg, lighting.fogColor, invalidate]);

  const findBattleForArtefact = (art: ArtefactRecord): BattleRecord | undefined =>
    BATTLES.find((b) => art.relatedBattleIds.includes(b.id));

  const activeNormal = (pbr: typeof limestoneDarkPbr) => (isSoftwareGl ? undefined : pbr.normalMap);

  const amberLightRef = useRef<THREE.PointLight | null>(null);
  const rimAmberRef = useRef<THREE.PointLight | null>(null);
  const baseAmberIntensity = isDarkMode ? 2.85 : 2.15;

  useFrame((state) => {
    if (reducedMotion || paused || isSoftwareGl) return;
    const t = state.clock.getElapsedTime();
    if (amberLightRef.current) {
      amberLightRef.current.intensity = baseAmberIntensity + Math.sin(t * 0.85) * 0.28;
    }
    if (rimAmberRef.current) {
      rimAmberRef.current.intensity = (isDarkMode ? 1.85 : 1.15) + Math.cos(t * 0.62) * 0.18;
    }
  });

  return (
    <>
      <hemisphereLight args={[lighting.hemiSkyColor, lighting.hemiGroundColor, lighting.hemiIntensity * (isDarkMode ? 0.62 : 0.74)]} />
      <directionalLight
        position={[9, 13, 7]}
        color={lighting.sunColor}
        intensity={lighting.sunLightIntensity * (isDarkMode ? 0.66 : 0.78)}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-7, 8, 4]} color={lighting.fillRimColor} intensity={isDarkMode ? 0.52 : 0.42} />
      <pointLight
        ref={amberLightRef}
        position={[0, 4.75, 2.75]}
        color={isDarkMode ? '#FFBE6B' : '#FFD492'}
        intensity={baseAmberIntensity}
        distance={18}
        decay={1.6}
      />
      <pointLight
        ref={rimAmberRef}
        position={[-0.2, 2.2, -3.1]}
        color="#FFB85C"
        intensity={isDarkMode ? 1.85 : 1.15}
        distance={12}
        decay={1.8}
      />

      {/* Grounded Enclosed Architectural Limestone Rotunda Foyer + Ceiling & Clerestory Windows */}
      <EnclosedVestibuleArchitecture
        wallHex={lighting.galleryWallColor}
        plinthHex={isDarkMode ? '#484C52' : '#B9B0A0'}
        ceilingHex={lighting.galleryCeilingColor}
        isDarkMode={isDarkMode}
        limestonePbr={ashlarPbr}
        teakWoodPbr={teakWoodPbr}
        isSoftwareGl={isSoftwareGl}
      />

      {/* Concentric Book-Matched Honed Marble Medallion Floor Discs + Teak & Brass Inlay Borders */}
      <group>
        {[14.5, 10.6, 6.8].map((r, idx) => {
          const activeFloorPbr = idx % 2 === 0 ? warmMarbleFloorPbr : marbleFloorPbr;
          return (
            <mesh
              key={`floor-ring-${idx}`}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.01 + idx * 0.008, -0.5]}
              receiveShadow
            >
              <circleGeometry args={[r, 64]} />
              <meshPhysicalMaterial
                map={activeFloorPbr.map}
                normalMap={activeNormal(activeFloorPbr)}
                normalScale={NORMAL_SCALE_PLASTER}
                roughnessMap={activeFloorPbr.roughnessMap}
                color={lighting.galleryPlinthColor}
                roughness={0.28}
                clearcoat={0.58}
                clearcoatRoughness={0.14}
              />
            </mesh>
          );
        })}
        {[10.64, 6.84].map((ringR, idx) => (
          <group key={`teak-inlay-${idx}`} position={[0, 0.02 + idx * 0.008, -0.5]} raycast={() => null}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[ringR - 0.14, ringR + 0.14, 64]} />
              <meshPhysicalMaterial
                map={teakWoodPbr.map}
                roughnessMap={teakWoodPbr.roughnessMap}
                color="#FFFFFF"
                roughness={0.4}
                clearcoat={0.42}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
              <ringGeometry args={[ringR + 0.14, ringR + 0.19, 64]} />
              <meshPhysicalMaterial color="#B58E4F" metalness={0.8} roughness={0.26} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Curated Slatted Burmese Teak Gallery Benches */}
      <MuseumTeakBench
        position={[-4.2, 0, 2.35]}
        rotationY={0.62}
        teakPbr={teakWoodPbr}
        isSoftwareGl={isSoftwareGl}
      />
      <MuseumTeakBench
        position={[3.8, 0, 2.75]}
        rotationY={-0.78}
        teakPbr={teakWoodPbr}
        isSoftwareGl={isSoftwareGl}
      />

      {/* Soft Architectural Sunlight Shafts + Subtle Dust Motes */}
      {[-1.6, 0.7, 2.9].map((bx, idx) => (
        <VolumetricLightShaft
          key={`vest-beam-${idx}`}
          position={[bx, 3.85, -0.55]}
          rotation={[0.1, 0, -0.32]}
          topRadius={0.42}
          bottomRadius={1.55}
          height={8.2}
          color={lighting.oculusBeamColor}
          opacity={isDarkMode ? 0.08 : 0.11}
        />
      ))}
      <InteriorAmberMotes
        count={68}
        spreadX={12}
        spreadZ={12}
        maxHeight={5.6}
        reducedMotion={reducedMotion}
        paused={paused}
      />

      {/* CENTRAL STAGGERED PEDESTAL CLUSTER (Honed Limestone, Fluted Ceramic, Burmese Teak & Glass Vitrines) */}
      <group position={[0, 0, -0.35]}>
        {/* 1. Back Center Tall Limestone Feature Monolith Slab + Fluted Ceramic Dado + Teak Trim + Sconces */}
        <mesh position={[0.25, 2.55, -1.65]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[2.6, 5.2, 0.74]} />
          <meshStandardMaterial
            map={limestoneDarkPbr.map}
            normalMap={activeNormal(limestoneDarkPbr)}
            normalScale={NORMAL_SCALE_MONOLITH}
            roughnessMap={limestoneDarkPbr.roughnessMap}
            color={lighting.galleryPlinthColor}
            roughness={0.76}
          />
        </mesh>
        <group raycast={() => null}>
          <mesh position={[0.25, 0.08, -1.65]} receiveShadow>
            <boxGeometry args={[2.76, 0.16, 0.9]} />
            <meshStandardMaterial color="#4A4D50" roughness={0.8} />
          </mesh>
          <mesh position={[0.25, 0.74, -1.65]} receiveShadow>
            <boxGeometry args={[2.66, 1.18, 0.8]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr.map}
              normalMap={activeNormal(flutedCeramicPbr)}
              normalScale={NORMAL_SCALE_MONOLITH}
              roughnessMap={flutedCeramicPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.32}
              clearcoat={0.56}
              clearcoatRoughness={0.14}
            />
          </mesh>
          <mesh position={[0.25, 1.38, -1.65]}>
            <boxGeometry args={[2.76, 0.09, 0.88]} />
            <meshPhysicalMaterial
              map={teakWoodPbr.map}
              roughnessMap={teakWoodPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.42}
              clearcoat={0.38}
            />
          </mesh>
          {/* Polished brass plinth reveal fillets & upper cornice bead */}
          <mesh position={[0.25, 0.168, -1.65]}>
            <boxGeometry args={[2.74, 0.022, 0.88]} />
            <meshPhysicalMaterial color="#C89F54" metalness={0.92} roughness={0.18} clearcoat={0.45} />
          </mesh>
          <mesh position={[0.25, 1.432, -1.65]}>
            <boxGeometry args={[2.78, 0.022, 0.9]} />
            <meshPhysicalMaterial color="#D1AA5E" metalness={0.92} roughness={0.16} clearcoat={0.5} />
          </mesh>
          {[-1.08, 1.58].map((lx, idx) => (
            <group key={`monolith-teak-strip-${idx}`}>
              <mesh position={[lx, 3.22, -1.65]}>
                <boxGeometry args={[0.1, 3.6, 0.78]} />
                <meshPhysicalMaterial
                  map={teakWoodPbr.map}
                  roughnessMap={teakWoodPbr.roughnessMap}
                  color="#FFFFFF"
                  roughness={0.44}
                  clearcoat={0.36}
                />
              </mesh>
              <mesh position={[lx, 3.22, -1.25]}>
                <boxGeometry args={[0.024, 3.6, 0.022]} />
                <meshPhysicalMaterial color="#CAA35A" metalness={0.94} roughness={0.18} clearcoat={0.5} />
              </mesh>
            </group>
          ))}
          <mesh position={[0.25, 5.15, -1.65]}>
            <boxGeometry args={[2.78, 0.12, 0.9]} />
            <meshStandardMaterial color="#EFEAE0" roughness={0.52} />
          </mesh>
          <mesh position={[0.25, 5.085, -1.22]}>
            <boxGeometry args={[2.8, 0.032, 0.06]} />
            <meshPhysicalMaterial color="#D4AE60" metalness={0.94} roughness={0.17} clearcoat={0.5} />
          </mesh>
          <ArchitecturalCeramicMedallion position={[0.25, 4.35, -1.26]} scale={1.15} />
          <MuseumAmberSconce position={[-0.88, 3.12, -1.26]} lightIntensity={isDarkMode ? 2.1 : 1.65} />
          <MuseumAmberSconce position={[1.38, 3.12, -1.26]} lightIntensity={isDarkMode ? 2.1 : 1.65} />
        </group>
        <FramedCampaignPlate
          imageKey={cfg.centerpieceImageKey}
          width={1.76}
          height={1.16}
          position={[0.25, 3.05, -1.24]}
          frameColor="#6D4225"
          label={`${cfg.centerpieceTitle} — Click to enter ${cfg.roomTitle}`}
          onClick={onEnterBattleRoom}
          onHoverLabel={onHoverLabel}
        />

        {/* 2. Tall Cream Limestone Left Prism + Ceramic Dado, Vitrine & Clickable Artefact #1 */}
        <mesh
          position={[-1.45, 1.92, -0.78]}
          castShadow={!isSoftwareGl}
          receiveShadow
          onClick={(e) => {
            e.stopPropagation();
            if (flankArtefacts[0]) {
              onInspectArtefact(flankArtefacts[0], findBattleForArtefact(flankArtefacts[0]));
            }
          }}
          onPointerOver={(e) => {
            if (!flankArtefacts[0]) return;
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverLabel?.(`${flankArtefacts[0].name} — Click for information`);
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
            onHoverLabel?.(null);
          }}
        >
          <boxGeometry args={[1.04, 3.9, 0.94]} />
          <meshStandardMaterial
            map={creamLimestonePbr.map}
            normalMap={activeNormal(creamLimestonePbr)}
            normalScale={NORMAL_SCALE_MONOLITH}
            roughnessMap={creamLimestonePbr.roughnessMap}
            color={lighting.galleryPlinthColor}
            roughness={0.74}
          />
        </mesh>
        <group raycast={() => null}>
          <mesh position={[-1.45, 0.08, -0.78]}>
            <boxGeometry args={[1.14, 0.16, 1.04]} />
            <meshStandardMaterial color="#4A4D50" roughness={0.8} />
          </mesh>
          <mesh position={[-1.45, 0.62, -0.78]}>
            <boxGeometry args={[1.08, 0.92, 0.98]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr.map}
              normalMap={activeNormal(flutedCeramicPbr)}
              roughnessMap={flutedCeramicPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.32}
              clearcoat={0.56}
              clearcoatRoughness={0.14}
            />
          </mesh>
          <mesh position={[-1.45, 1.1, -0.78]}>
            <boxGeometry args={[1.12, 0.07, 1.02]} />
            <meshStandardMaterial color="#EFEAE0" roughness={0.52} />
          </mesh>
          <mesh position={[-1.45, 3.85, -0.78]}>
            <boxGeometry args={[1.14, 0.1, 1.04]} />
            <meshStandardMaterial color="#EFEAE0" roughness={0.48} />
          </mesh>
          <mesh position={[-1.45, 3.975, -0.78]}>
            <boxGeometry args={[0.64, 0.15, 0.6]} />
            <meshStandardMaterial color="#DFD6C5" roughness={0.62} />
          </mesh>
          <mesh position={[-1.45, 4.062, -0.78]}>
            <cylinderGeometry args={[0.31, 0.34, 0.024, 24]} />
            <meshPhysicalMaterial color="#9E7E53" metalness={0.76} roughness={0.3} clearcoat={0.22} />
          </mesh>
          <MuseumDisplayVitrine
            position={[-1.45, 0, -0.78]}
            width={0.96}
            height={1.06}
            depth={0.9}
            yBase={3.9}
            isSoftwareGl={isSoftwareGl}
          />
        </group>
        {flankArtefacts[0] && (
          <FloatingSpecimenModel
            artefact={flankArtefacts[0]}
            position={[-1.45, 4.085, -0.78]}
            scale={0.7}
            wireframe={wireframe}
            evidenceLayerMode={evidenceLayerMode}
            isSoftwareGl={isSoftwareGl}
            reducedMotion={reducedMotion}
            paused={paused}
            hoverLabel={`${flankArtefacts[0].name} — Click for details`}
            onSelect={() => onInspectArtefact(flankArtefacts[0], findBattleForArtefact(flankArtefacts[0]))}
            onHoverLabel={onHoverLabel}
          />
        )}

        {/* 3. Foreground Travertine Hexagonal Plinth + Ceramic Collars, Vitrine & Clickable Artefact #2 */}
        <mesh
          position={[-0.58, 1.15, 0.18]}
          castShadow={!isSoftwareGl}
          receiveShadow
          onClick={(e) => {
            e.stopPropagation();
            if (flankArtefacts[1]) {
              onInspectArtefact(flankArtefacts[1], findBattleForArtefact(flankArtefacts[1]));
            }
          }}
          onPointerOver={(e) => {
            if (!flankArtefacts[1]) return;
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverLabel?.(`${flankArtefacts[1].name} — Click for information`);
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
            onHoverLabel?.(null);
          }}
        >
          <cylinderGeometry args={[0.49, 0.51, 2.32, 6]} />
          <meshStandardMaterial
            map={warmTravertinePbr.map}
            normalMap={activeNormal(warmTravertinePbr)}
            normalScale={NORMAL_SCALE_MONOLITH}
            roughnessMap={warmTravertinePbr.roughnessMap}
            color={lighting.galleryPlinthColor}
            roughness={0.7}
          />
        </mesh>
        <group raycast={() => null}>
          <mesh position={[-0.58, 0.08, 0.18]}>
            <cylinderGeometry args={[0.54, 0.57, 0.16, 6]} />
            <meshStandardMaterial color="#4A4D50" roughness={0.8} />
          </mesh>
          <mesh position={[-0.58, 0.5, 0.18]}>
            <cylinderGeometry args={[0.52, 0.53, 0.68, 6]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr.map}
              normalMap={activeNormal(flutedCeramicPbr)}
              roughnessMap={flutedCeramicPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.32}
              clearcoat={0.56}
            />
          </mesh>
          <mesh position={[-0.58, 2.29, 0.18]}>
            <cylinderGeometry args={[0.54, 0.51, 0.1, 6]} />
            <meshStandardMaterial color="#EFEAE0" roughness={0.48} />
          </mesh>
          <mesh position={[-0.58, 2.352, 0.18]}>
            <cylinderGeometry args={[0.31, 0.34, 0.024, 24]} />
            <meshPhysicalMaterial color="#9E7E53" metalness={0.76} roughness={0.3} clearcoat={0.22} />
          </mesh>
          <MuseumDisplayVitrine
            position={[-0.58, 0, 0.18]}
            width={0.88}
            height={0.92}
            depth={0.88}
            yBase={2.34}
            isSoftwareGl={isSoftwareGl}
          />
        </group>
        {flankArtefacts[1] && (
          <FloatingSpecimenModel
            artefact={flankArtefacts[1]}
            position={[-0.58, 2.38, 0.18]}
            scale={0.66}
            wireframe={wireframe}
            evidenceLayerMode={evidenceLayerMode}
            isSoftwareGl={isSoftwareGl}
            reducedMotion={reducedMotion}
            paused={paused}
            hoverLabel={`${flankArtefacts[1].name} — Click for details`}
            onSelect={() => onInspectArtefact(flankArtefacts[1], findBattleForArtefact(flankArtefacts[1]))}
            onHoverLabel={onHoverLabel}
          />
        )}

        {/* 4. Low Center-Right Limestone Square Plinth + Ceramic Trim, Vitrine & Clickable Artefact #3 */}
        <mesh
          position={[0.58, 0.72, 0.34]}
          castShadow={!isSoftwareGl}
          receiveShadow
          onClick={(e) => {
            e.stopPropagation();
            if (flankArtefacts[2]) {
              onInspectArtefact(flankArtefacts[2], findBattleForArtefact(flankArtefacts[2]));
            }
          }}
          onPointerOver={(e) => {
            if (!flankArtefacts[2]) return;
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverLabel?.(`${flankArtefacts[2].name} — Click for information`);
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
            onHoverLabel?.(null);
          }}
        >
          <boxGeometry args={[1.0, 1.48, 0.98]} />
          <meshStandardMaterial
            map={limestoneDarkPbr.map}
            normalMap={activeNormal(limestoneDarkPbr)}
            normalScale={NORMAL_SCALE_MONOLITH}
            roughnessMap={limestoneDarkPbr.roughnessMap}
            color={lighting.galleryPlinthColor}
            roughness={0.74}
          />
        </mesh>
        <group raycast={() => null}>
          <mesh position={[0.58, 0.08, 0.34]}>
            <boxGeometry args={[1.1, 0.16, 1.08]} />
            <meshStandardMaterial color="#4A4D50" roughness={0.8} />
          </mesh>
          <mesh position={[0.58, 0.44, 0.34]}>
            <boxGeometry args={[1.04, 0.56, 1.02]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr.map}
              normalMap={activeNormal(flutedCeramicPbr)}
              roughnessMap={flutedCeramicPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.32}
              clearcoat={0.56}
            />
          </mesh>
          <mesh position={[0.58, 1.44, 0.34]}>
            <boxGeometry args={[1.1, 0.1, 1.08]} />
            <meshStandardMaterial color="#EFEAE0" roughness={0.48} />
          </mesh>
          <mesh position={[0.58, 1.502, 0.34]}>
            <cylinderGeometry args={[0.31, 0.34, 0.024, 24]} />
            <meshPhysicalMaterial color="#9E7E53" metalness={0.76} roughness={0.3} clearcoat={0.22} />
          </mesh>
          <MuseumDisplayVitrine
            position={[0.58, 0, 0.34]}
            width={0.94}
            height={0.95}
            depth={0.94}
            yBase={1.49}
            isSoftwareGl={isSoftwareGl}
          />
        </group>
        {flankArtefacts[2] && (
          <FloatingSpecimenModel
            artefact={flankArtefacts[2]}
            position={[0.58, 1.53, 0.34]}
            scale={0.72}
            wireframe={wireframe}
            evidenceLayerMode={evidenceLayerMode}
            isSoftwareGl={isSoftwareGl}
            reducedMotion={reducedMotion}
            paused={paused}
            hoverLabel={`${flankArtefacts[2].name} — Click for details`}
            onSelect={() => onInspectArtefact(flankArtefacts[2], findBattleForArtefact(flankArtefacts[2]))}
            onHoverLabel={onHoverLabel}
          />
        )}

        {/* 5. Tall Right Cream Limestone Cylindrical Plinth + Ceramic Collars, Vitrine & Clickable Artefact #4 */}
        <mesh
          position={[1.76, 1.52, -0.32]}
          castShadow={!isSoftwareGl}
          receiveShadow
          onClick={(e) => {
            e.stopPropagation();
            if (flankArtefacts[3]) {
              onInspectArtefact(flankArtefacts[3], findBattleForArtefact(flankArtefacts[3]));
            }
          }}
          onPointerOver={(e) => {
            if (!flankArtefacts[3]) return;
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverLabel?.(`${flankArtefacts[3].name} — Click for information`);
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
            onHoverLabel?.(null);
          }}
        >
          <cylinderGeometry args={[0.54, 0.56, 3.08, 30]} />
          <meshStandardMaterial
            map={creamLimestonePbr.map}
            normalMap={activeNormal(creamLimestonePbr)}
            normalScale={NORMAL_SCALE_PLASTER}
            roughnessMap={creamLimestonePbr.roughnessMap}
            color={lighting.galleryPlinthColor}
            roughness={0.72}
          />
        </mesh>
        <group raycast={() => null}>
          <mesh position={[1.76, 0.08, -0.32]}>
            <cylinderGeometry args={[0.59, 0.62, 0.16, 30]} />
            <meshStandardMaterial color="#4A4D50" roughness={0.8} />
          </mesh>
          <mesh position={[1.76, 0.6, -0.32]}>
            <cylinderGeometry args={[0.57, 0.58, 0.88, 30]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr.map}
              normalMap={activeNormal(flutedCeramicPbr)}
              roughnessMap={flutedCeramicPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.32}
              clearcoat={0.56}
            />
          </mesh>
          <mesh position={[1.76, 3.04, -0.32]}>
            <cylinderGeometry args={[0.6, 0.56, 0.1, 30]} />
            <meshStandardMaterial color="#EFEAE0" roughness={0.48} />
          </mesh>
          <mesh position={[1.76, 3.102, -0.32]}>
            <cylinderGeometry args={[0.31, 0.34, 0.024, 24]} />
            <meshPhysicalMaterial color="#9E7E53" metalness={0.76} roughness={0.3} clearcoat={0.22} />
          </mesh>
          <MuseumDisplayVitrine
            position={[1.76, 0, -0.32]}
            width={0.94}
            height={0.95}
            depth={0.94}
            yBase={3.09}
            isSoftwareGl={isSoftwareGl}
          />
        </group>
        {flankArtefacts[3] && (
          <FloatingSpecimenModel
            artefact={flankArtefacts[3]}
            position={[1.76, 3.13, -0.32]}
            scale={0.72}
            wireframe={wireframe}
            evidenceLayerMode={evidenceLayerMode}
            isSoftwareGl={isSoftwareGl}
            reducedMotion={reducedMotion}
            paused={paused}
            hoverLabel={`${flankArtefacts[3].name} — Click for details`}
            onSelect={() => onInspectArtefact(flankArtefacts[3], findBattleForArtefact(flankArtefacts[3]))}
            onHoverLabel={onHoverLabel}
          />
        )}
      </group>

      {/* LEFT SANCTUARY ARCHWAY: MOUNTED FLUSH TO CURVED VESTIBULE DRUM WALL */}
      <VestibulePortalArchway
        variant="exit_gateway"
        position={[-5.32, 0, -13.64]}
        rotationY={0.382}
        eyebrow="Sanctuary Return"
        title="MAIN ROTUNDA"
        hoverLabel="Step Through Archway → Main Rotunda Courtyard"
        creamLimestonePbr={creamLimestonePbr}
        ashlarPbr={ashlarPbr}
        flutedCeramicPbr={flutedCeramicPbr}
        teakWoodPbr={teakWoodPbr}
        skyBackdropColor={lighting.skyHorizonColor}
        isSoftwareGl={isSoftwareGl}
        onClick={() =>
          onDoorwayGlide
            ? onDoorwayGlide('rotunda', [-5.32, 0.02, -13.64], 0.382)
            : onReturnToRotunda?.()
        }
        onHoverLabel={onHoverLabel}
      />

      {/* WEST ALCOVE PASSAGE DOOR: MOUNTED FLUSH TO CURVED VESTIBULE DRUM WALL */}
      <MuseumInteractiveDoorway
        position={[-12.5, 0.02, -7.15]}
        rotationY={1.082}
        eyebrow="Sibling Campaign Foyer"
        label={vestibuleMode === 'vestibule_ww1' ? 'Cross to WWII Vestibule' : 'Cross to WWI Vestibule'}
        subtitle={
          vestibuleMode === 'vestibule_ww1'
            ? '1939–1945 Memorial Archway'
            : '1914–1918 Memorial Archway'
        }
        variant="vestibule"
        scale={0.96}
        isSoftwareGl={isSoftwareGl}
        onActivate={() =>
          onDoorwayGlide
            ? onDoorwayGlide(
                vestibuleMode === 'vestibule_ww1' ? 'vestibule_ww2' : 'vestibule_ww1',
                [-12.5, 0.02, -7.15],
                1.082
              )
            : onExitToGateway?.()
        }
        onHover={onHoverLabel}
      />

      {/* RIGHT PORTAL ARCHWAY DOORWAY: MOUNTED FLUSH TO CURVED VESTIBULE DRUM WALL */}
      <VestibulePortalArchway
        variant="enter_hall"
        position={[5.32, 0, -13.64]}
        rotationY={-0.382}
        eyebrow="Hall Entrance"
        title={vestibuleMode === 'vestibule_ww1' ? 'ROOM I · WWI BATTLES' : 'ROOM II · WWII BATTLES'}
        hoverLabel={`Step Through Portal → ${cfg.roomTitle}`}
        creamLimestonePbr={creamLimestonePbr}
        ashlarPbr={ashlarPbr}
        flutedCeramicPbr={flutedCeramicPbr}
        teakWoodPbr={teakWoodPbr}
        skyBackdropColor={lighting.skyHorizonColor}
        isSoftwareGl={isSoftwareGl}
        onClick={() =>
          onDoorwayGlide
            ? onDoorwayGlide(cfg.roomMode, [5.32, 0.02, -13.64], -0.382, onEnterBattleRoom)
            : onEnterBattleRoom()
        }
        onHoverLabel={onHoverLabel}
      />
    </>
  );
}

/**
 * Tactile sculpted limestone & bronze campaign relief table seated cleanly in front of the
 * battle pedestals, with clickable brass beacon pins for every campaign of the conflict.
 */
function BattleTerrainMapTable({
  period,
  stations,
  selectedBattleId,
  limestonePbr,
  isDarkMode,
  isSoftwareGl,
  onSelectBattleStation,
  onHoverLabel,
}: {
  period: 'ww1' | 'ww2';
  stations: BattleHallStation[];
  selectedBattleId: string | null;
  limestonePbr: ReturnType<typeof createPbrArchitecturalSurfaceMaps>;
  isDarkMode: boolean;
  isSoftwareGl: boolean;
  onSelectBattleStation: (station: BattleHallStation) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const mapWidth = 2.94;
  const mapDepth = 1.6;
  const tableBaseY = 0.826;
  const reliefScale = 1.65;
  const plaqueCopy = getMapTablePlaqueCopy(period);
  const mapPlaqueTex = usePedestalBrassPlaqueTexture(plaqueCopy.eyebrow, plaqueCopy.title, true);

  const { terrainGeo, skirtGeo } = useMemo(() => {
    const segX = isSoftwareGl ? 28 : 48;
    const segZ = isSoftwareGl ? 16 : 28;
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
      const h = computeBattleTerrainMapHeight(nx, nz, period);
      pos.setY(i, h * reliefScale);

      // Richer museum relief palette: deep Prussian sea basins, olive-ochre lowlands, warm travertine ridges
      const t = Math.max(0, Math.min(1, (h - 0.012) / 0.21));
      const contour = Math.abs(((h * 44) % 1) - 0.5) < 0.075 ? 0.68 : 1.0;
      let r: number;
      let g: number;
      let b: number;
      if (h < 0.048) {
        r = 0.04 + t * 0.14;
        g = 0.095 + t * 0.18;
        b = 0.155 + t * 0.18;
      } else if (t < 0.42) {
        const lt = t / 0.42;
        r = 0.16 + lt * 0.12;
        g = 0.18 + lt * 0.11;
        b = 0.1 + lt * 0.08;
      } else {
        const ht = (t - 0.42) / 0.58;
        r = 0.28 + ht * 0.28;
        g = 0.27 + ht * 0.22;
        b = 0.18 + ht * 0.18;
      }
      colors[i * 3 + 0] = Math.min(1, r * contour * (isDarkMode ? 0.8 : 1));
      colors[i * 3 + 1] = Math.min(1, g * contour * (isDarkMode ? 0.8 : 1));
      colors[i * 3 + 2] = Math.min(1, b * contour * (isDarkMode ? 0.8 : 1));
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    // Solid vertical perimeter skirt sealing all 4 edges down into the table bezel (zero floating edge gap)
    const sPos: number[] = [];
    const sIdx: number[] = [];
    const addEdge = (points: Array<[number, number, number]>) => {
      const base = sPos.length / 3;
      for (let k = 0; k < points.length; k++) {
        const [ex, ey, ez] = points[k];
        sPos.push(ex, ey, ez);
        sPos.push(ex, -0.02, ez);
      }
      for (let k = 0; k < points.length - 1; k++) {
        const a = base + k * 2;
        sIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    };
    const southEdge: Array<[number, number, number]> = [];
    const northEdge: Array<[number, number, number]> = [];
    for (let ix = 0; ix <= segX; ix++) {
      const vx = -halfW + (ix / segX) * mapWidth;
      southEdge.push([vx, computeBattleTerrainMapHeight(vx / halfW, 1, period) * reliefScale, halfD]);
      northEdge.push([vx, computeBattleTerrainMapHeight(vx / halfW, -1, period) * reliefScale, -halfD]);
    }
    const eastEdge: Array<[number, number, number]> = [];
    const westEdge: Array<[number, number, number]> = [];
    for (let iz = 0; iz <= segZ; iz++) {
      const vz = -halfD + (iz / segZ) * mapDepth;
      eastEdge.push([halfW, computeBattleTerrainMapHeight(1, vz / halfD, period) * reliefScale, vz]);
      westEdge.push([-halfW, computeBattleTerrainMapHeight(-1, vz / halfD, period) * reliefScale, vz]);
    }
    addEdge(southEdge);
    addEdge(northEdge.reverse());
    addEdge(eastEdge.reverse());
    addEdge(westEdge);

    const skGeo = new THREE.BufferGeometry();
    skGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    skGeo.setIndex(sIdx);
    skGeo.computeVertexNormals();

    return { terrainGeo: geo, skirtGeo: skGeo };
  }, [period, isSoftwareGl, isDarkMode]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      skirtGeo.dispose();
    };
  }, [terrainGeo, skirtGeo]);

  const pinEntries = useMemo(() => {
    const specs = computeBattleTerrainPins(
      period,
      stations.map((s) => s.battle.id)
    );
    return stations.map((station, idx) => {
      const spec = specs[idx];
      const px = spec.nx * (mapWidth * 0.5);
      const pz = spec.nz * (mapDepth * 0.5);
      return { station, spec, px, pz };
    });
  }, [period, stations]);

  return (
    <group position={[0.15, 0, 2.45]}>
      {/* Stepped Belgian bluestone base */}
      <mesh position={[0, 0.07, 0]} receiveShadow>
        <boxGeometry args={[3.28, 0.14, 1.92]} />
        <meshStandardMaterial color="#34373B" roughness={0.78} metalness={0.08} />
      </mesh>
      {/* Fluted limestone table pedestal */}
      <mesh position={[0, 0.44, 0]} castShadow={!isSoftwareGl} receiveShadow>
        <boxGeometry args={[2.92, 0.62, 1.54]} />
        <meshStandardMaterial
          map={limestonePbr.map}
          normalMap={isSoftwareGl ? undefined : limestonePbr.normalMap}
          color={isDarkMode ? '#524E48' : '#CFC6B6'}
          roughness={0.78}
        />
      </mesh>
      {/* Honed stone table rim slab + inlaid antique bronze bezel */}
      <mesh position={[0, 0.775, 0]} receiveShadow>
        <boxGeometry args={[3.24, 0.07, 1.88]} />
        <meshStandardMaterial color={isDarkMode ? '#3E3C38' : '#B9B0A0'} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.818, 0]}>
        <boxGeometry args={[3.04, 0.022, 1.7]} />
        <meshPhysicalMaterial color="#5A4831" metalness={0.78} roughness={0.32} />
      </mesh>
      {/* Solid recessed mineral datum skirt under terrain edges so no edge seam shows */}
      <mesh position={[0, 0.822, 0]}>
        <boxGeometry args={[2.94, 0.024, 1.6]} />
        <meshStandardMaterial color="#2E373D" roughness={0.85} />
      </mesh>
      {/* Front angled archival bronze plaque strip with crisp 8:1 canvas title */}
      <group position={[0, 0.755, 0.958]} rotation={[-0.22, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.64, 0.22, 0.024]} />
          <meshPhysicalMaterial color="#9E7C48" metalness={0.82} roughness={0.28} />
        </mesh>
        {mapPlaqueTex ? (
          <mesh position={[0, 0, 0.014]}>
            <planeGeometry args={[1.56, 0.195]} />
            <meshStandardMaterial map={mapPlaqueTex} roughness={0.34} metalness={0.14} />
          </mesh>
        ) : (
          <mesh position={[0, 0, 0.008]}>
            <boxGeometry args={[1.56, 0.18, 0.016]} />
            <meshStandardMaterial color="#1F1D1A" roughness={0.55} />
          </mesh>
        )}
      </group>

      {/* Sculpted 3D Relief Topographic Terrain Mesh + Sealed Solid Perimeter Skirt */}
      <mesh
        geometry={terrainGeo}
        position={[0, tableBaseY, 0]}
        receiveShadow
        castShadow={!isSoftwareGl}
      >
        <meshStandardMaterial
          vertexColors
          roughness={0.82}
          metalness={0.06}
        />
      </mesh>
      <mesh geometry={skirtGeo} position={[0, tableBaseY, 0]}>
        <meshStandardMaterial color="#3A352E" roughness={0.82} side={THREE.DoubleSide} />
      </mesh>

      {/* Clickable Campaign Sector Beacon Pins */}
      {pinEntries.map(({ station, spec, px, pz }) => {
        const isSelected = selectedBattleId === station.battle.id;
        const pinBaseY = tableBaseY + spec.elevation * reliefScale;
        return (
          <group
            key={`terrain-pin-${station.battle.id}`}
            position={[px, pinBaseY, pz]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectBattleStation(station);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverLabel?.(`${spec.sectorLabel} · ${station.battle.title}`);
            }}
            onPointerOut={() => {
              document.body.style.cursor = '';
              onHoverLabel?.(null);
            }}
          >
            {/* Invisible generous hit target for easy pin selection */}
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.28, 10]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {/* Ground sector ring */}
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[isSelected ? 0.055 : 0.036, isSelected ? 0.082 : 0.054, 18]} />
              <meshBasicMaterial color={isSelected ? '#E0B96B' : '#9E7E53'} side={THREE.DoubleSide} />
            </mesh>
            {/* Brass campaign pin stem */}
            <mesh position={[0, isSelected ? 0.11 : 0.075, 0]}>
              <cylinderGeometry args={[0.01, 0.014, isSelected ? 0.22 : 0.15, 10]} />
              <meshPhysicalMaterial
                color={isSelected ? '#D8B154' : '#7A6342'}
                metalness={0.82}
                roughness={0.28}
              />
            </mesh>
            {/* Beacon finial sphere */}
            <mesh position={[0, isSelected ? 0.23 : 0.16, 0]}>
              <sphereGeometry args={[isSelected ? 0.044 : 0.03, 14, 12]} />
              <meshStandardMaterial
                color={isSelected ? '#F5D68A' : '#CFC3AB'}
                emissive={isSelected ? '#E8B856' : '#856B3D'}
                emissiveIntensity={isSelected ? 0.95 : 0.25}
                roughness={0.25}
                metalness={0.45}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function TacticalDraftingEasel3D({
  battleId,
  period,
  activeHotspotNum,
  position,
  rotationY = -0.34,
  onClick,
  onHoverLabel,
}: {
  battleId: string;
  period: 'ww1' | 'ww2';
  activeHotspotNum?: number | null;
  position: [number, number, number];
  rotationY?: number;
  onClick?: () => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const plateTex = useTacticalCrossSectionTexture(battleId, period, activeHotspotNum);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHoverLabel?.('Inspect Hand-Drawn Tactical Cross-Section Plate');
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
        onHoverLabel?.(null);
      }}
    >
      {/* Weighted Belgian bluestone floor base */}
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <boxGeometry args={[1.48, 0.09, 0.68]} />
        <meshStandardMaterial color="#2D3136" roughness={0.76} />
      </mesh>
      {/* Twin polished brass easel uprights */}
      {[-0.54, 0.54].map((ux, idx) => (
        <mesh key={`easel-leg-${idx}`} position={[ux, 0.58, 0]}>
          <cylinderGeometry args={[0.022, 0.028, 1.05, 12]} />
          <meshPhysicalMaterial color="#C8A054" metalness={0.9} roughness={0.2} clearcoat={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.016, 0.016, 1.12, 10]} />
        <meshPhysicalMaterial color="#9E7C48" metalness={0.88} roughness={0.24} />
      </mesh>
      {/* Angled teak & brass drawing board */}
      <group position={[0, 1.12, 0.04]} rotation={[-0.42, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.62, 0.96, 0.045]} />
          <meshPhysicalMaterial color="#5C3B22" roughness={0.42} clearcoat={0.35} />
        </mesh>
        {/* Polished brass cornered bezel */}
        <mesh position={[0, 0, 0.022]}>
          <boxGeometry args={[1.54, 0.88, 0.016]} />
          <meshPhysicalMaterial color="#C9A25B" metalness={0.92} roughness={0.2} clearcoat={0.45} />
        </mesh>
        {/* Hand-drawn rag parchment cross-section canvas */}
        {plateTex ? (
          <mesh position={[0, 0, 0.032]}>
            <planeGeometry args={[1.48, 0.83]} />
            <meshStandardMaterial
              map={plateTex}
              emissive="#FFF5DF"
              emissiveMap={plateTex}
              emissiveIntensity={0.14}
              roughness={0.62}
            />
          </mesh>
        ) : (
          <mesh position={[0, 0, 0.032]}>
            <planeGeometry args={[1.48, 0.83]} />
            <meshStandardMaterial color="#EDE2C9" roughness={0.8} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/**
 * Mist-Lit Cream White & Pale Pinkish Marble Pillared Exhibition Hall (im15 / im16):
 * Features dappled Venetian plaster slabs, Fresnel volumetric ceiling oculus sunbeams,
 * soft ground mist dissolving pedestal bases, framed archival studies, and drifting leaves.
 */
export function BattleCampaignHallScene({
  period,
  selectedBattleId,
  cutawayActive = false,
  activeHotspotId = null,
  lighting,
  wireframe,
  evidenceLayerMode,
  isSoftwareGl,
  reducedMotion,
  paused = false,
  onSelectBattleStation,
  onInspectArtefact,
  onSelectHotspot,
  onReturnToVestibule,
  onReturnToRotunda,
  onDoorwayGlide,
  onHoverLabel,
}: {
  period: 'ww1' | 'ww2';
  selectedBattleId: string | null;
  cutawayActive?: boolean;
  activeHotspotId?: string | null;
  lighting: ComputedAtmosphereLighting;
  wireframe: boolean;
  evidenceLayerMode: ForensicLayerFilter;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused?: boolean;
  onSelectBattleStation: (station: BattleHallStation) => void;
  onInspectArtefact: (art: ArtefactRecord, battle?: BattleRecord) => void;
  onSelectHotspot?: (hotspot: ArtefactHotspot) => void;
  onReturnToVestibule?: () => void;
  onReturnToRotunda?: () => void;
  onDoorwayGlide?: (
    targetMode: SpatialViewMode,
    doorPos: [number, number, number],
    doorRotY: number,
    onBeforeSwitch?: () => void
  ) => void;
  onHoverLabel?: (label: string | null) => void;
}) {
  const { gl, scene, invalidate } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  const stations = useMemo(
    () => computeBattleHallStations(period, BATTLES, ARTEFACTS),
    [period]
  );

  const wallPhotoExhibits = useMemo(() => {
    const byId = new Map(ARTEFACTS.map((a) => [a.id, a]));
    const leftId = period === 'ww1' ? 'art-passchendaele-duckboard' : 'art-bulge-photoframe';
    const rightId = period === 'ww1' ? 'art-caporetto-photoframe' : 'art-normandy-lcvp';
    const leftArt = byId.get(leftId) ?? stations[0]?.artefact;
    const rightArt = byId.get(rightId) ?? stations[1]?.artefact;
    return {
      leftArt,
      leftBattle: leftArt ? BATTLES.find((b) => leftArt.relatedBattleIds.includes(b.id)) : undefined,
      rightArt,
      rightBattle: rightArt ? BATTLES.find((b) => rightArt.relatedBattleIds.includes(b.id)) : undefined,
    };
  }, [period, stations]);

  const isDarkMode = lighting.preset === 'twilight' || lighting.preset === 'spotlight';
  const hallWallHex = lighting.galleryWallColor;
  const ceilingHex = lighting.galleryCeilingColor;
  const fogHex = lighting.fogColor;
  const monolithHex = lighting.galleryPlinthColor;
  const hallPbrSize = isSoftwareGl ? 96 : 192;

  const limestoneMainPbr = useMemo(
    () =>
      createPbrArchitecturalSurfaceMaps({
        baseHex: monolithHex,
        secondaryHex: isDarkMode ? '#3A3D43' : '#DCD5C6',
        veinRgba: isDarkMode ? 'rgba(218,210,196,0.14)' : 'rgba(130,122,108,0.2)',
        dappledShadow: false,
        veinStrength: 0.9,
        normalStrength: 2.1,
        baseRoughness: 0.72,
        roughnessVariance: 0.14,
        size: hallPbrSize,
        maxAnisotropy: maxAniso,
        seed: period === 'ww1' ? 1916 : 1944,
      }),
    [monolithHex, isDarkMode, maxAniso, period, hallPbrSize]
  );

  const creamPlinthPbr = useMemo(
    () =>
      createPbrArchitecturalSurfaceMaps({
        baseHex: isDarkMode ? '#4A4D52' : '#EFEBE1',
        secondaryHex: isDarkMode ? '#383B40' : '#E0D9CA',
        veinRgba: 'rgba(138,130,118,0.18)',
        dappledShadow: false,
        veinStrength: 0.85,
        normalStrength: 2.0,
        baseRoughness: 0.7,
        roughnessVariance: 0.14,
        size: hallPbrSize,
        maxAnisotropy: maxAniso,
        seed: 1941,
      }),
    [isDarkMode, maxAniso, hallPbrSize]
  );

  const marbleFloorPbr = useMemo(
    () =>
      createMarbleFloorPbrMaps({
        baseHex: isDarkMode ? '#484B50' : '#EFECE3',
        veinHex: isDarkMode ? '#676B72' : '#A0988C',
        mortarHex: isDarkMode ? '#303236' : '#BCB5A8',
        cols: 3,
        rows: 3,
        bondOffset: 0,
        repeat: [10, 9],
        size: hallPbrSize,
        maxAnisotropy: maxAniso,
        seed: period === 'ww1' ? 1938 : 1947,
      }),
    [isDarkMode, maxAniso, period, hallPbrSize]
  );

  const teakWoodPbr = useMemo(
    () =>
      createTeakWoodPbrMaps({
        repeat: [2, 1],
        size: hallPbrSize,
        maxAnisotropy: maxAniso,
        seed: period === 'ww1' ? 1927 : 1945,
      }),
    [maxAniso, period, hallPbrSize]
  );

  const flutedCeramicPbr = useMemo(
    () =>
      createCeramicTilePbrMaps({
        tileHex: isDarkMode ? '#52565E' : '#E5DDD0',
        mortarHex: isDarkMode ? '#3D4148' : '#CFC7B8',
        glazeAccentHex: isDarkMode ? '#6C707A' : '#F3EFE6',
        cols: 12,
        rows: 1,
        bondOffset: 0,
        fluteCount: 8,
        mortarWidth: 0.012,
        bevelWidth: 0.06,
        normalStrength: 3.1,
        glazeRoughness: 0.26,
        repeat: [2, 1],
        size: hallPbrSize,
        maxAnisotropy: maxAniso,
        seed: period === 'ww1' ? 1919 : 1946,
      }),
    [isDarkMode, maxAniso, period, hallPbrSize]
  );

  useEffect(() => {
    scene.background = new THREE.Color(hallWallHex);
    scene.fog = new THREE.FogExp2(fogHex, 0.009);
    invalidate();
    return () => {
      scene.background = null;
      scene.fog = null;
    };
  }, [scene, hallWallHex, fogHex, invalidate]);

  const ashlarHallPbr = useMemo(
    () =>
      createAshlarLimestonePbrMaps({
        stoneHex: isDarkMode ? '#4A4E56' : '#CCC3B2',
        jointHex: isDarkMode ? '#21242A' : '#403B34',
        cols: 6,
        rows: 5,
        bondOffset: 0.5,
        repeat: [3, 2],
        size: hallPbrSize,
        maxAnisotropy: maxAniso,
        seed: period === 'ww1' ? 1917 : 1943,
      }),
    [isDarkMode, maxAniso, period, hallPbrSize]
  );

  useEffect(() => {
    return () => {
      limestoneMainPbr.dispose();
      creamPlinthPbr.dispose();
      marbleFloorPbr.dispose();
      teakWoodPbr.dispose();
      flutedCeramicPbr.dispose();
      ashlarHallPbr.dispose();
    };
  }, [limestoneMainPbr, creamPlinthPbr, marbleFloorPbr, teakWoodPbr, flutedCeramicPbr, ashlarHallPbr]);

  const trackSpots = useMemo(
    () => [
      { pos: [-7.2, 6.52, -2.5] as [number, number, number], aimX: 0.16, aimZ: 0.1 },
      { pos: [-3.6, 6.52, -2.5] as [number, number, number], aimX: 0.06, aimZ: 0.1 },
      { pos: [0.0, 6.52, -2.5] as [number, number, number], aimX: 0, aimZ: 0.1 },
      { pos: [3.6, 6.52, -2.5] as [number, number, number], aimX: -0.06, aimZ: 0.1 },
      { pos: [7.2, 6.52, -2.5] as [number, number, number], aimX: -0.16, aimZ: 0.1 },
      { pos: [-5.4, 6.52, 1.4] as [number, number, number], aimX: 0.12, aimZ: -0.1 },
      { pos: [-1.2, 6.52, 1.4] as [number, number, number], aimX: 0, aimZ: -0.1 },
      { pos: [3.0, 6.52, 1.4] as [number, number, number], aimX: -0.12, aimZ: -0.1 },
    ],
    []
  );

  const clerestoryBays = useMemo(() => [-9.2, -3.2, 3.2, 9.2], []);
  const activeNormal = (pbr: typeof limestoneMainPbr | typeof ashlarHallPbr) =>
    isSoftwareGl ? undefined : pbr.normalMap;
  const glassPaneColor = isDarkMode ? '#2B3A4E' : '#738CA2';
  const glassPaneEmissive = isDarkMode ? '#1F2C3D' : '#8AA1B5';

  return (
    <>
      <hemisphereLight args={[lighting.hemiSkyColor, lighting.hemiGroundColor, lighting.hemiIntensity * 0.72]} />
      <directionalLight
        position={[9, 14, 7]}
        color={lighting.sunColor}
        intensity={lighting.sunLightIntensity * 0.76}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-8, 9, -5]} color={lighting.fillRimColor} intensity={0.38} />
      <pointLight position={[0, 4.9, 1.8]} color="#FFDDA6" intensity={1.7} distance={20} decay={1.7} />

      {/* Grounded Continuous Ashlar Museum Walls (Rear + Left + Right Perimeter With Pilasters, Teak Wainscots & Tinted Clerestory Bays) */}
      <group raycast={() => null}>
        {/* Back Rear Perimeter Wall (z = -12.6) */}
        <mesh position={[0, 3.4, -12.6]} receiveShadow>
          <boxGeometry args={[32, 6.8, 0.4]} />
          <meshStandardMaterial
            map={ashlarHallPbr.map}
            normalMap={activeNormal(ashlarHallPbr)}
            normalScale={NORMAL_SCALE_PLASTER}
            color={isDarkMode ? '#525760' : '#CBC2B2'}
            roughness={0.8}
          />
        </mesh>
        <mesh position={[0, 0.14, -12.34]} receiveShadow>
          <boxGeometry args={[31.8, 0.28, 0.14]} />
          <meshStandardMaterial color="#2F3236" roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.78, -12.35]} receiveShadow>
          <boxGeometry args={[31.8, 1.0, 0.1]} />
          <meshPhysicalMaterial
            map={teakWoodPbr.map}
            roughnessMap={teakWoodPbr.roughnessMap}
            color="#FFFFFF"
            roughness={0.44}
            clearcoat={0.34}
          />
        </mesh>
        <mesh position={[0, 1.32, -12.32]}>
          <boxGeometry args={[31.8, 0.08, 0.16]} />
          <meshPhysicalMaterial map={teakWoodPbr.map} color="#FFFFFF" roughness={0.42} />
        </mesh>
        <mesh position={[0, 6.66, -12.3]}>
          <boxGeometry args={[31.8, 0.28, 0.22]} />
          <meshStandardMaterial color={ceilingHex} roughness={0.74} />
        </mesh>

        {/* Left & Right Exhibition Hall Enclosure Walls */}
        <mesh position={[-15.6, 3.4, -1.5]} receiveShadow>
          <boxGeometry args={[0.4, 6.8, 24]} />
          <meshStandardMaterial
            map={ashlarHallPbr.map}
            normalMap={activeNormal(ashlarHallPbr)}
            normalScale={NORMAL_SCALE_PLASTER}
            color={isDarkMode ? '#525760' : '#CBC2B2'}
            roughness={0.8}
          />
        </mesh>
        <mesh position={[-15.34, 0.14, -1.5]} receiveShadow>
          <boxGeometry args={[0.12, 0.28, 23.8]} />
          <meshStandardMaterial color="#2F3236" roughness={0.76} />
        </mesh>
        <mesh position={[-15.36, 0.78, -1.5]} receiveShadow>
          <boxGeometry args={[0.1, 1.0, 23.8]} />
          <meshPhysicalMaterial
            map={teakWoodPbr.map}
            roughnessMap={teakWoodPbr.roughnessMap}
            color="#FFFFFF"
            roughness={0.44}
            clearcoat={0.34}
          />
        </mesh>

        <mesh position={[15.6, 3.4, -1.5]} receiveShadow>
          <boxGeometry args={[0.4, 6.8, 24]} />
          <meshStandardMaterial
            map={ashlarHallPbr.map}
            normalMap={activeNormal(ashlarHallPbr)}
            normalScale={NORMAL_SCALE_PLASTER}
            color={isDarkMode ? '#525760' : '#CBC2B2'}
            roughness={0.8}
          />
        </mesh>
        <mesh position={[15.34, 0.14, -1.5]} receiveShadow>
          <boxGeometry args={[0.12, 0.28, 23.8]} />
          <meshStandardMaterial color="#2F3236" roughness={0.76} />
        </mesh>
        <mesh position={[15.36, 0.78, -1.5]} receiveShadow>
          <boxGeometry args={[0.1, 1.0, 23.8]} />
          <meshPhysicalMaterial
            map={teakWoodPbr.map}
            roughnessMap={teakWoodPbr.roughnessMap}
            color="#FFFFFF"
            roughness={0.44}
            clearcoat={0.34}
          />
        </mesh>

        {/* Structural Limestone Wall Pilasters Dividing Exhibition Bays */}
        {[-12.2, -6.2, 0, 6.2, 12.2].map((px, pIdx) => (
          <mesh key={`hall-pilaster-${pIdx}`} position={[px, 3.4, -12.28]} castShadow={!isSoftwareGl} receiveShadow>
            <boxGeometry args={[0.52, 6.5, 0.26]} />
            <meshStandardMaterial color={monolithHex} roughness={0.76} />
          </mesh>
        ))}

        {/* Clerestory Daylight Windows Set High Into Back Perimeter Wall */}
        {clerestoryBays.map((wx, idx) => (
          <group key={`hall-clerestory-${idx}`} position={[wx, 4.95, -12.34]}>
            <mesh>
              <boxGeometry args={[3.6, 1.95, 0.14]} />
              <meshPhysicalMaterial color="#3A342D" metalness={0.74} roughness={0.34} />
            </mesh>
            <mesh position={[0, 0, 0.08]}>
              <planeGeometry args={[3.34, 1.7]} />
              <meshStandardMaterial
                color={glassPaneColor}
                emissive={glassPaneEmissive}
                emissiveIntensity={isDarkMode ? 0.3 : 0.48}
                roughness={0.22}
              />
            </mesh>
            {[-0.84, 0, 0.84].map((mx, mIdx) => (
              <mesh key={`hall-win-mul-${mIdx}`} position={[mx, 0, 0.095]}>
                <boxGeometry args={[0.045, 1.72, 0.04]} />
                <meshPhysicalMaterial color="#3A342D" metalness={0.76} roughness={0.34} />
              </mesh>
            ))}
            <mesh position={[0, 0, 0.095]}>
              <boxGeometry args={[3.36, 0.045, 0.04]} />
              <meshPhysicalMaterial color="#3A342D" metalness={0.76} roughness={0.34} />
            </mesh>
            {idx % 2 === 1 && (
              <VolumetricLightShaft
                position={[0, -1.65, 2.2]}
                rotation={[-0.45, 0, 0]}
                topRadius={0.68}
                bottomRadius={1.55}
                height={5.6}
                color={lighting.oculusBeamColor}
                opacity={isDarkMode ? 0.06 : 0.085}
              />
            )}
          </group>
        ))}
      </group>

      {/* Limestone Ceiling Canopy + Coffered Burmese Teak Structural Joists + Bronze Track Lighting Rails */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 6.84, -2]} raycast={() => null}>
        <planeGeometry args={[34, 26]} />
        <meshStandardMaterial color={ceilingHex} roughness={0.88} />
      </mesh>
      {[-11.5, -6.2, -1.2, 3.8, 9.2].map((bx, idx) => (
        <mesh key={`hall-teak-beam-${idx}`} position={[bx, 6.66, -2]} raycast={() => null}>
          <boxGeometry args={[0.28, 0.24, 24]} />
          <meshPhysicalMaterial
            map={teakWoodPbr.map}
            roughnessMap={teakWoodPbr.roughnessMap}
            color="#FFFFFF"
            roughness={0.44}
            clearcoat={0.28}
          />
        </mesh>
      ))}
      {[-2.5, 1.4].map((zRail, idx) => (
        <mesh key={`hall-track-rail-${idx}`} position={[0, 6.54, zRail]} raycast={() => null}>
          <boxGeometry args={[18.5, 0.05, 0.06]} />
          <meshPhysicalMaterial color="#2D2823" metalness={0.78} roughness={0.34} />
        </mesh>
      ))}
      {trackSpots.map((spot, idx) => (
        <MuseumTrackSpotlight
          key={`hall-track-spot-${idx}`}
          position={spot.pos}
          aimX={spot.aimX}
          aimZ={spot.aimZ}
          bulbColor={lighting.activeSpotlightColor}
        />
      ))}

      {/* Continuous Honed Book-Matched Carrara Marble Flooring + Burmese Teak Parquetry Gallery Border Runners */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[34, 25]} />
        <meshPhysicalMaterial
          map={marbleFloorPbr.map}
          normalMap={activeNormal(marbleFloorPbr)}
          normalScale={NORMAL_SCALE_PLASTER}
          roughnessMap={marbleFloorPbr.roughnessMap}
          color={monolithHex}
          roughness={0.28}
          clearcoat={0.58}
          clearcoatRoughness={0.14}
        />
      </mesh>
      {[-5.35, 5.35].map((rx, idx) => (
        <group key={`hall-teak-runner-${idx}`} raycast={() => null}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[rx, 0.009, -2.5]} receiveShadow>
            <planeGeometry args={[0.38, 20]} />
            <meshPhysicalMaterial
              map={teakWoodPbr.map}
              roughnessMap={teakWoodPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.42}
              clearcoat={0.38}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[rx + (idx === 0 ? 0.21 : -0.21), 0.011, -2.5]}>
            <planeGeometry args={[0.045, 20]} />
            <meshPhysicalMaterial color="#B58E4F" metalness={0.78} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Curated Slatted Burmese Teak Gallery Benches */}
      <MuseumTeakBench
        position={[-4.5, 0, 2.2]}
        rotationY={0.42}
        teakPbr={teakWoodPbr}
        isSoftwareGl={isSoftwareGl}
      />
      <MuseumTeakBench
        position={[4.6, 0, 2.0]}
        rotationY={-0.46}
        teakPbr={teakWoodPbr}
        isSoftwareGl={isSoftwareGl}
      />

      <InteriorAmberMotes
        count={76}
        spreadX={16}
        spreadZ={15}
        maxHeight={6.0}
        reducedMotion={reducedMotion}
        paused={paused}
      />

      {/* Tall Honed Limestone Feature Walls with Fluted Ceramic Wainscoting, Teak Pilasters & Amber Sconces */}
      <group position={[-4.05, 2.65, -4.65]} rotation={[0, 0.12, 0]}>
        <mesh castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[2.55, 5.4, 0.85]} />
          <meshStandardMaterial
            map={limestoneMainPbr.map}
            normalMap={activeNormal(limestoneMainPbr)}
            normalScale={NORMAL_SCALE_MONOLITH}
            roughnessMap={limestoneMainPbr.roughnessMap}
            color="#FFFFFF"
            roughness={0.76}
          />
        </mesh>
        <group raycast={() => null}>
          <mesh position={[0, -2.56, 0]}>
            <boxGeometry args={[2.7, 0.24, 0.98]} />
            <meshStandardMaterial color="#4A4D50" roughness={0.8} />
          </mesh>
          <mesh position={[0, -1.9, 0]}>
            <boxGeometry args={[2.62, 1.1, 0.9]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr.map}
              normalMap={activeNormal(flutedCeramicPbr)}
              normalScale={NORMAL_SCALE_MONOLITH}
              roughnessMap={flutedCeramicPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.32}
              clearcoat={0.56}
            />
          </mesh>
          <mesh position={[0, -1.32, 0]}>
            <boxGeometry args={[2.72, 0.09, 0.98]} />
            <meshPhysicalMaterial
              map={teakWoodPbr.map}
              roughnessMap={teakWoodPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.42}
              clearcoat={0.38}
            />
          </mesh>
          {[-1.31, 1.31].map((px, idx) => (
            <mesh key={`left-mono-teak-${idx}`} position={[px, 0.66, 0]}>
              <boxGeometry args={[0.1, 3.85, 0.89]} />
              <meshPhysicalMaterial
                map={teakWoodPbr.map}
                roughnessMap={teakWoodPbr.roughnessMap}
                color="#FFFFFF"
                roughness={0.44}
                clearcoat={0.36}
              />
            </mesh>
          ))}
          <mesh position={[0, 2.68, 0]}>
            <boxGeometry args={[2.72, 0.14, 0.98]} />
            <meshStandardMaterial color="#EFEAE0" roughness={0.52} />
          </mesh>
          <ArchitecturalCeramicMedallion position={[0, 1.82, 0.44]} scale={1.1} />
          <MuseumAmberSconce position={[-0.98, 0.58, 0.44]} lightIntensity={1.45} />
          <MuseumAmberSconce position={[0.98, 0.58, 0.44]} lightIntensity={1.45} />
        </group>
        {wallPhotoExhibits.leftArt && (
          <FramedCampaignPlate
            imageKey={wallPhotoExhibits.leftArt.imageKey ?? 'ww1WesternFront'}
            width={1.48}
            height={1.12}
            position={[0, 0.55, 0.45]}
            frameColor="#6D4225"
            label={`${wallPhotoExhibits.leftArt.name} — Click framed study for details`}
            onClick={() => onInspectArtefact(wallPhotoExhibits.leftArt!, wallPhotoExhibits.leftBattle)}
            onHoverLabel={onHoverLabel}
          />
        )}
      </group>

      <group position={[4.15, 2.5, -5.05]} rotation={[0, -0.1, 0]}>
        <mesh castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[2.35, 5.1, 0.82]} />
          <meshStandardMaterial
            map={creamPlinthPbr.map}
            normalMap={activeNormal(creamPlinthPbr)}
            normalScale={NORMAL_SCALE_MONOLITH}
            roughnessMap={creamPlinthPbr.roughnessMap}
            color="#FFFFFF"
            roughness={0.74}
          />
        </mesh>
        <group raycast={() => null}>
          <mesh position={[0, -2.42, 0]}>
            <boxGeometry args={[2.5, 0.24, 0.94]} />
            <meshStandardMaterial color="#4A4D50" roughness={0.8} />
          </mesh>
          <mesh position={[0, -1.78, 0]}>
            <boxGeometry args={[2.42, 1.06, 0.87]} />
            <meshPhysicalMaterial
              map={flutedCeramicPbr.map}
              normalMap={activeNormal(flutedCeramicPbr)}
              normalScale={NORMAL_SCALE_MONOLITH}
              roughnessMap={flutedCeramicPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.32}
              clearcoat={0.56}
            />
          </mesh>
          <mesh position={[0, -1.22, 0]}>
            <boxGeometry args={[2.52, 0.09, 0.95]} />
            <meshPhysicalMaterial
              map={teakWoodPbr.map}
              roughnessMap={teakWoodPbr.roughnessMap}
              color="#FFFFFF"
              roughness={0.42}
              clearcoat={0.38}
            />
          </mesh>
          {[-1.21, 1.21].map((px, idx) => (
            <mesh key={`right-mono-teak-${idx}`} position={[px, 0.62, 0]}>
              <boxGeometry args={[0.1, 3.6, 0.86]} />
              <meshPhysicalMaterial
                map={teakWoodPbr.map}
                roughnessMap={teakWoodPbr.roughnessMap}
                color="#FFFFFF"
                roughness={0.44}
                clearcoat={0.36}
              />
            </mesh>
          ))}
          <mesh position={[0, 2.53, 0]}>
            <boxGeometry args={[2.52, 0.14, 0.94]} />
            <meshStandardMaterial color="#EFEAE0" roughness={0.52} />
          </mesh>
          <ArchitecturalCeramicMedallion position={[0, 1.72, 0.42]} scale={1.05} />
          <MuseumAmberSconce position={[-0.9, 0.5, 0.42]} lightIntensity={1.45} />
          <MuseumAmberSconce position={[0.9, 0.5, 0.42]} lightIntensity={1.45} />
        </group>
        {wallPhotoExhibits.rightArt && (
          <FramedCampaignPlate
            imageKey={wallPhotoExhibits.rightArt.imageKey ?? 'museumVitrineWWI'}
            width={1.42}
            height={1.06}
            position={[0, 0.48, 0.43]}
            frameColor="#6D4225"
            label={`${wallPhotoExhibits.rightArt.name} — Click framed study for details`}
            onClick={() => onInspectArtefact(wallPhotoExhibits.rightArt!, wallPhotoExhibits.rightBattle)}
            onHoverLabel={onHoverLabel}
          />
        )}
      </group>

      {/* EVERY BATTLE OF THE PERIOD ON ITS OWN HONED LIMESTONE / BLUESTONE PLINTH + PROTECTIVE GLASS VITRINE */}
      {stations.map((station) => {
        const isSelected = selectedBattleId === station.battle.id;
        const plinthHeight = station.index % 3 === 0 ? 1.55 : station.index % 3 === 1 ? 1.28 : 1.72;
        const [px, , pz] = station.plinthPosition;
        const useCream = station.index % 2 === 1;
        const activePbr = useCream ? creamPlinthPbr : limestoneMainPbr;

        return (
          <group
            key={station.battle.id}
            position={[px, 0, pz]}
            rotation={[0, station.rotationY, 0]}
          >
            <mesh
              position={[0, plinthHeight * 0.5, 0]}
              castShadow={!isSoftwareGl}
              receiveShadow
              onClick={(e) => {
                e.stopPropagation();
                onSelectBattleStation(station);
                onInspectArtefact(station.artefact, station.battle);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverLabel?.(`${station.battle.title} · ${station.artefact.name} — Click for info`);
              }}
              onPointerOut={() => {
                document.body.style.cursor = '';
                onHoverLabel?.(null);
              }}
            >
              {station.plinthVariant === 'hexagon' ? (
                <cylinderGeometry args={[0.56, 0.58, plinthHeight, 6]} />
              ) : station.plinthVariant === 'cylinder' ? (
                <cylinderGeometry args={[0.52, 0.54, plinthHeight, 30]} />
              ) : (
                <boxGeometry args={[0.96, plinthHeight, 0.96]} />
              )}
              <meshStandardMaterial
                map={activePbr.map}
                normalMap={activeNormal(activePbr)}
                normalScale={NORMAL_SCALE_PLASTER}
                roughnessMap={activePbr.roughnessMap}
                color={isSelected ? '#F7F3EA' : '#FFFFFF'}
                roughness={0.72}
              />
            </mesh>

            {/* Belgian Bluestone Plinth Shoe, Fluted Glazed Skirt, Limestone Cap & Protective Vitrine */}
            <group raycast={() => null}>
              {station.plinthVariant === 'hexagon' ? (
                <>
                  <mesh position={[0, 0.08, 0]}>
                    <cylinderGeometry args={[0.61, 0.63, 0.16, 6]} />
                    <meshStandardMaterial color="#4A4D50" roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.42, 0]}>
                    <cylinderGeometry args={[0.585, 0.595, 0.52, 6]} />
                    <meshPhysicalMaterial
                      map={flutedCeramicPbr.map}
                      normalMap={activeNormal(flutedCeramicPbr)}
                      roughnessMap={flutedCeramicPbr.roughnessMap}
                      color="#FFFFFF"
                      roughness={0.32}
                      clearcoat={0.56}
                    />
                  </mesh>
                  <mesh position={[0, plinthHeight - 0.02, 0]}>
                    <cylinderGeometry args={[0.61, 0.57, 0.09, 6]} />
                    <meshStandardMaterial color="#EFEAE0" roughness={0.48} />
                  </mesh>
                </>
              ) : station.plinthVariant === 'cylinder' ? (
                <>
                  <mesh position={[0, 0.08, 0]}>
                    <cylinderGeometry args={[0.57, 0.59, 0.16, 30]} />
                    <meshStandardMaterial color="#4A4D50" roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.42, 0]}>
                    <cylinderGeometry args={[0.545, 0.555, 0.52, 30]} />
                    <meshPhysicalMaterial
                      map={flutedCeramicPbr.map}
                      normalMap={activeNormal(flutedCeramicPbr)}
                      roughnessMap={flutedCeramicPbr.roughnessMap}
                      color="#FFFFFF"
                      roughness={0.32}
                      clearcoat={0.56}
                    />
                  </mesh>
                  <mesh position={[0, plinthHeight - 0.02, 0]}>
                    <cylinderGeometry args={[0.57, 0.53, 0.09, 30]} />
                    <meshStandardMaterial color="#EFEAE0" roughness={0.48} />
                  </mesh>
                </>
              ) : (
                <>
                  <mesh position={[0, 0.08, 0]}>
                    <boxGeometry args={[1.06, 0.16, 1.06]} />
                    <meshStandardMaterial color="#4A4D50" roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.42, 0]}>
                    <boxGeometry args={[1.0, 0.52, 1.0]} />
                    <meshPhysicalMaterial
                      map={flutedCeramicPbr.map}
                      normalMap={activeNormal(flutedCeramicPbr)}
                      roughnessMap={flutedCeramicPbr.roughnessMap}
                      color="#FFFFFF"
                      roughness={0.32}
                      clearcoat={0.56}
                    />
                  </mesh>
                  <mesh position={[0, plinthHeight - 0.02, 0]}>
                    <boxGeometry args={[1.06, 0.09, 1.06]} />
                    <meshStandardMaterial color="#EFEAE0" roughness={0.48} />
                  </mesh>
                </>
              )}

              {station.displayKind !== 'photoframe' && (
                <>
                  <mesh position={[0, plinthHeight + 0.035, 0]}>
                    <cylinderGeometry args={[0.31, 0.34, 0.022, 24]} />
                    <meshPhysicalMaterial color="#9E7E53" metalness={0.76} roughness={0.3} clearcoat={0.22} />
                  </mesh>
                  <MuseumDisplayVitrine
                    width={0.96}
                    height={0.96}
                    depth={0.96}
                    yBase={plinthHeight + 0.025}
                    isSoftwareGl={isSoftwareGl}
                    highlighted={isSelected && cutawayActive}
                  />
                </>
              )}
              {/* Crisp brass campaign nameplate on every pedestal front */}
              <PedestalBrassPlaque
                eyebrow={station.battle.dateRange}
                label={station.battle.title
                  .replace(/^(the\s+)?battle\s+of\s+(the\s+)?/i, '')
                  .replace(/\s*\([^)]*\)\s*/g, '')
                  .trim()}
                position={[
                  0,
                  plinthHeight - 0.34,
                  station.plinthVariant === 'slab'
                    ? 0.515
                    : station.plinthVariant === 'cylinder'
                    ? 0.562
                    : 0.595,
                ]}
                rotationX={-0.06}
                width={0.62}
                height={0.15}
              />
            </group>

            {/* Antique Brass Highlight Ring on Selected Battle Pedestal Top */}
            {isSelected && (
              <mesh position={[0, plinthHeight + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.42, 0.5, 24]} />
                <meshBasicMaterial color="#C9A25B" side={THREE.DoubleSide} />
              </mesh>
            )}

            {/* 3D Historical Artefact OR Framed Gallery Photoframe Easel */}
            {station.displayKind === 'photoframe' ? (
              <FramedPhotoStand
                artefact={station.artefact}
                position={[0, plinthHeight + 0.04, 0]}
                isHighlighted={isSelected}
                reducedMotion={reducedMotion}
                paused={paused}
                hoverLabel={`${station.battle.title} · ${station.artefact.name} (Archival Photoframe — Click for info)`}
                onSelect={() => {
                  onSelectBattleStation(station);
                  onInspectArtefact(station.artefact, station.battle);
                }}
                onHoverLabel={onHoverLabel}
              />
            ) : (
              <>
                <FloatingSpecimenModel
                  artefact={station.artefact}
                  position={[0, plinthHeight + 0.06, 0]}
                  scale={0.7}
                  isHighlighted={isSelected}
                  cutawayActive={isSelected && cutawayActive}
                  wireframe={wireframe}
                  evidenceLayerMode={evidenceLayerMode}
                  isSoftwareGl={isSoftwareGl}
                  reducedMotion={reducedMotion}
                  paused={paused}
                  hoverLabel={`${station.battle.title} · ${station.artefact.name} — Click for info`}
                  onSelect={() => {
                    onSelectBattleStation(station);
                    onInspectArtefact(station.artefact, station.battle);
                  }}
                  onHoverLabel={onHoverLabel}
                />
                {isSelected && (
                  <ArtefactHotspotPins3D
                    hotspots={getArtefactHotspots(station.artefact.model3DType)}
                    cutawayActive={cutawayActive}
                    activeHotspotId={activeHotspotId}
                    baseY={plinthHeight + 0.08}
                    onSelectHotspot={onSelectHotspot}
                    onHoverLabel={onHoverLabel}
                  />
                )}
              </>
            )}
          </group>
        );
      })}

      {/* Central Interactive 3D Topographic Campaign Relief Table */}
      <BattleTerrainMapTable
        period={period}
        stations={stations}
        selectedBattleId={selectedBattleId}
        limestonePbr={creamPlinthPbr}
        isDarkMode={isDarkMode}
        isSoftwareGl={isSoftwareGl}
        onSelectBattleStation={onSelectBattleStation}
        onHoverLabel={onHoverLabel}
      />

      {/* Hand-Drawn Tactical Cross-Section Drafting Easel Synced to Selected Battle */}
      <TacticalDraftingEasel3D
        battleId={selectedBattleId ?? stations[0]?.battle.id ?? 'battle-verdun'}
        period={period}
        activeHotspotNum={
          activeHotspotId
            ? getArtefactHotspots(
                (stations.find((s) => s.battle.id === selectedBattleId) ?? stations[0])?.artefact
                  .model3DType ?? 'none'
              ).find((h) => h.id === activeHotspotId)?.number ?? null
            : null
        }
        position={[2.95, 0, 2.55]}
        rotationY={-0.34}
        onClick={() => {
          const active = stations.find((s) => s.battle.id === selectedBattleId) ?? stations[0];
          if (active) onSelectBattleStation(active);
        }}
        onHoverLabel={onHoverLabel}
      />

      {/* Grounded West & East Architectural Return Doorways Mounted Flat Against Rear Wall */}
      <MuseumInteractiveDoorway
        position={[-9.75, 0.02, -12.22]}
        rotationY={0}
        eyebrow={period === 'ww1' ? 'Room I Return Door' : 'Room II Return Door'}
        label={period === 'ww1' ? 'Back to WWI Vestibule' : 'Back to WWII Vestibule'}
        subtitle={period === 'ww1' ? '1914–1918 Entry Foyer' : '1939–1945 Entry Foyer'}
        variant="vestibule"
        scale={1.04}
        isSoftwareGl={isSoftwareGl}
        onActivate={() =>
          onDoorwayGlide
            ? onDoorwayGlide(
                period === 'ww1' ? 'vestibule_ww1' : 'vestibule_ww2',
                [-9.75, 0.02, -12.22],
                0
              )
            : onReturnToVestibule?.()
        }
        onHover={onHoverLabel}
      />
      <MuseumInteractiveDoorway
        position={[9.75, 0.02, -12.22]}
        rotationY={0}
        eyebrow="Sanctuary Corridor"
        label="Return to Main Rotunda"
        subtitle="Central Courtyard & All Wings"
        variant="rotunda"
        scale={1.04}
        isSoftwareGl={isSoftwareGl}
        onActivate={() =>
          onDoorwayGlide
            ? onDoorwayGlide('rotunda', [9.75, 0.02, -12.22], 0)
            : onReturnToRotunda?.()
        }
        onHover={onHoverLabel}
      />
    </>
  );
}

