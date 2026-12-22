import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  HELICAL_RAMP_BASE_Y,
  HELICAL_RAMP_CENTER_RADIUS,
  HELICAL_RAMP_RISE_Y,
  HELICAL_RAMP_START_ANGLE,
  HELICAL_RAMP_TOTAL_SWEEP,
  HELICAL_RAMP_WIDTH,
  WING_OVERVIEW_MARKERS,
  type FloorplanOverviewStation,
  type SpatialViewMode,
  type WingOverviewMarker,
} from '../../utils/museumNavigation';
import { R3FErrorBoundary, detectSoftwareWebGL } from './R3FRotundaScene';

export type MaquetteCameraPreset = 'axonometric' | 'top';

interface FloorplanMaquette3DProps {
  stations: FloorplanOverviewStation[];
  activeGalleryId: string;
  hoveredGalleryId: string | null;
  hoveredWingMode: WingOverviewMarker['mode'] | null;
  cameraPreset: MaquetteCameraPreset;
  autoRotate: boolean;
  onHoverGallery: (galleryId: string | null) => void;
  onSelectGallery: (galleryId: string) => void;
  onHoverWing: (wingMode: WingOverviewMarker['mode'] | null) => void;
  onSelectWing: (wingMode: WingOverviewMarker['mode'], route: string) => void;
  onWebGLError?: () => void;
}

function createBadgeTexture(
  label: string,
  bgHex: string,
  textHex: string,
  borderHex: string,
  width = 128,
  height = 64
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, width - 4, height - 4);
    ctx.fillStyle = textHex;
    ctx.font = `700 ${width > 160 ? 22 : 28}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width / 2, height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildRampRibbonGeometry(
  startAngle: number,
  totalSweep: number,
  centerRadius: number,
  width: number,
  baseY: number,
  riseY: number,
  segments = 96
): THREE.BufferGeometry {
  const innerR = centerRadius - width * 0.46;
  const outerR = centerRadius + width * 0.46;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = startAngle + t * totalSweep;
    const y = baseY + t * riseY;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    positions.push(cosA * innerR, y, sinA * innerR);
    positions.push(cosA * outerR, y, sinA * outerR);

    if (i < segments) {
      const row = i * 2;
      indices.push(row, row + 1, row + 2);
      indices.push(row + 1, row + 3, row + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildCurvedTubeRail(
  startAngle: number,
  totalSweep: number,
  radius: number,
  baseY: number,
  riseY: number,
  yOffset: number,
  tubeRadius: number
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const segs = 72;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = startAngle + t * totalSweep;
    const y = baseY + t * riseY + yOffset;
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 72, tubeRadius, 6, false);
}

function MaquetteCameraRig({
  cameraPreset,
  autoRotate,
  isSoftwareGl,
  invalidatorKey,
}: {
  cameraPreset: MaquetteCameraPreset;
  autoRotate: boolean;
  isSoftwareGl: boolean;
  invalidatorKey: string;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const animatingRef = useRef(false);

  useEffect(() => {
    if (cameraPreset === 'top') {
      desiredPos.set(0.01, 29.5, 4.8);
      desiredTarget.set(0, 1.2, -0.6);
    } else {
      desiredPos.set(16.8, 14.8, 18.6);
      desiredTarget.set(0, 2.7, -0.5);
    }
    if (isSoftwareGl) {
      camera.position.copy(desiredPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget);
        controlsRef.current.update();
      }
      animatingRef.current = false;
      invalidate();
    } else {
      animatingRef.current = true;
    }
  }, [cameraPreset, camera, desiredPos, desiredTarget, isSoftwareGl, invalidate]);

  useEffect(() => {
    invalidate();
  }, [invalidatorKey, invalidate]);

  useFrame((_, delta) => {
    if (!animatingRef.current || isSoftwareGl) return;
    const alpha = 1 - Math.exp(-6 * Math.min(delta, 0.1));
    camera.position.lerp(desiredPos, alpha);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget, alpha);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos) < 0.05) {
      camera.position.copy(desiredPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget);
        controlsRef.current.update();
      }
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.07}
      enablePan={false}
      autoRotate={autoRotate && !isSoftwareGl}
      autoRotateSpeed={0.55}
      minDistance={12}
      maxDistance={40}
      minPolarAngle={0.14}
      maxPolarAngle={Math.PI * 0.44}
      target={[0, 2.7, -0.5]}
    />
  );
}

function ArchitecturalMaquetteContent({
  stations,
  activeGalleryId,
  hoveredGalleryId,
  hoveredWingMode,
  cameraPreset,
  autoRotate,
  isSoftwareGl,
  onHoverGallery,
  onSelectGallery,
  onHoverWing,
  onSelectWing,
}: FloorplanMaquette3DProps & { isSoftwareGl: boolean }) {
  const activeRingRef = useRef<THREE.Mesh>(null);

  const rampGeometry = useMemo(
    () =>
      buildRampRibbonGeometry(
        HELICAL_RAMP_START_ANGLE,
        HELICAL_RAMP_TOTAL_SWEEP,
        HELICAL_RAMP_CENTER_RADIUS,
        HELICAL_RAMP_WIDTH,
        HELICAL_RAMP_BASE_Y,
        HELICAL_RAMP_RISE_Y
      ),
    []
  );

  const innerRailGeometry = useMemo(
    () =>
      buildCurvedTubeRail(
        HELICAL_RAMP_START_ANGLE,
        HELICAL_RAMP_TOTAL_SWEEP,
        HELICAL_RAMP_CENTER_RADIUS - HELICAL_RAMP_WIDTH * 0.44,
        HELICAL_RAMP_BASE_Y,
        HELICAL_RAMP_RISE_Y,
        0.34,
        0.06
      ),
    []
  );

  const outerCurbGeometry = useMemo(
    () =>
      buildCurvedTubeRail(
        HELICAL_RAMP_START_ANGLE,
        HELICAL_RAMP_TOTAL_SWEEP,
        HELICAL_RAMP_CENTER_RADIUS + HELICAL_RAMP_WIDTH * 0.46,
        HELICAL_RAMP_BASE_Y,
        HELICAL_RAMP_RISE_Y,
        0.05,
        0.09
      ),
    []
  );

  const badgeTextures = useMemo(() => {
    const map = new Map<string, THREE.CanvasTexture>();
    for (const st of stations) {
      map.set(
        `st-idle-${st.galleryId}`,
        createBadgeTexture(st.number, '#FFFFFF', '#0B0B0B', '#0B0B0B', 96, 64)
      );
      map.set(
        `st-active-${st.galleryId}`,
        createBadgeTexture(st.number, '#3D6EF2', '#FFFFFF', '#0B0B0B', 96, 64)
      );
    }
    for (const wing of WING_OVERVIEW_MARKERS) {
      map.set(
        `wing-idle-${wing.mode}`,
        createBadgeTexture(wing.shortLabel.toUpperCase(), '#FFFFFF', '#0B0B0B', '#0B0B0B', 224, 56)
      );
      map.set(
        `wing-active-${wing.mode}`,
        createBadgeTexture(wing.shortLabel.toUpperCase(), '#3D6EF2', '#FFFFFF', '#0B0B0B', 224, 56)
      );
    }
    map.set(
      'south-entry',
      createBadgeTexture('SOUTH ENTRY', '#0B0B0B', '#FFFFFF', '#3D6EF2', 200, 52)
    );
    return map;
  }, [stations]);

  const canopyRibAngles = useMemo(() => {
    const angles: number[] = [];
    const count = 18;
    for (let i = 0; i < count; i++) {
      angles.push((i / count) * Math.PI * 2);
    }
    return angles;
  }, []);

  useEffect(() => {
    return () => {
      rampGeometry.dispose();
      innerRailGeometry.dispose();
      outerCurbGeometry.dispose();
      badgeTextures.forEach((tex) => tex.dispose());
      document.body.style.cursor = 'auto';
    };
  }, [rampGeometry, innerRailGeometry, outerCurbGeometry, badgeTextures]);

  useFrame(({ clock }) => {
    if (!activeRingRef.current || isSoftwareGl) return;
    const pulse = 1 + Math.sin(clock.getElapsedTime() * 2.4) * 0.08;
    activeRingRef.current.scale.set(pulse, 1, pulse);
  });

  const invalidatorKey = `${activeGalleryId}|${hoveredGalleryId ?? ''}|${hoveredWingMode ?? ''}|${cameraPreset}`;

  return (
    <>
      <color attach="background" args={['#F3F5F8']} />
      <fog attach="fog" args={['#F3F5F8', 42, 84]} />

      <hemisphereLight args={['#FFFFFF', '#CBD5E1', 1.25]} />
      <directionalLight position={[14, 24, 16]} intensity={1.7} color="#FFFBF2" />
      <directionalLight position={[-14, 12, -12]} intensity={0.68} color="#9FB8E6" />
      <pointLight position={[0, 9.2, 0]} intensity={1.05} distance={26} color="#DDE8FF" />

      <MaquetteCameraRig
        cameraPreset={cameraPreset}
        autoRotate={autoRotate}
        isSoftwareGl={isSoftwareGl}
        invalidatorKey={invalidatorKey}
      />

      {/* Base Architectural Stone Plinth & Reflecting Water Basin */}
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[16.8, 17.2, 0.5, 48]} />
        <meshStandardMaterial color="#D8DFE8" roughness={0.84} metalness={0.05} />
      </mesh>
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[14.4, 14.6, 0.14, 48]} />
        <meshStandardMaterial color="#203539" roughness={0.28} metalness={0.18} />
      </mesh>

      {/* Main Rotunda Cream Marble Slab */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[10.55, 10.65, 0.22, 48]} />
        <meshStandardMaterial color="#EEDAD6" roughness={0.76} metalness={0.04} />
      </mesh>

      {/* Stepped Central Amphitheatre Tiers */}
      {[
        { r: 5.8, y: 0.19, c: '#F2E0DC' },
        { r: 4.5, y: 0.31, c: '#F7ECE8' },
        { r: 3.2, y: 0.43, c: '#FCF7F3' },
      ].map((tier, idx) => (
        <mesh key={idx} position={[0, tier.y, 0]}>
          <cylinderGeometry args={[tier.r, tier.r + 0.12, 0.12, 36]} />
          <meshStandardMaterial color={tier.c} roughness={0.72} metalness={0.05} />
        </mesh>
      ))}

      {/* South Entrance Causeway Portal Bridge */}
      <mesh position={[0, 0.06, 12.8]}>
        <boxGeometry args={[3.2, 0.18, 5.2]} />
        <meshStandardMaterial color="#DFD4C1" roughness={0.78} metalness={0.05} />
      </mesh>
      <mesh position={[-1.4, 0.55, 14.9]}>
        <boxGeometry args={[0.25, 1.0, 0.25]} />
        <meshStandardMaterial color="#3D6EF2" roughness={0.35} metalness={0.2} />
      </mesh>
      <mesh position={[1.4, 0.55, 14.9]}>
        <boxGeometry args={[0.25, 1.0, 0.25]} />
        <meshStandardMaterial color="#3D6EF2" roughness={0.35} metalness={0.2} />
      </mesh>
      <sprite position={[0, 1.45, 15.6]} scale={[3.0, 0.78, 1]}>
        <spriteMaterial map={badgeTextures.get('south-entry')} transparent depthTest={false} />
      </sprite>

      {/* Central Sculptural Baobab Oculus Core */}
      <group>
        <mesh position={[0, 4.2, 0]}>
          <cylinderGeometry args={[0.72, 1.35, 8.2, 12]} />
          <meshStandardMaterial color="#5E4532" roughness={0.9} metalness={0.05} />
        </mesh>
        <mesh position={[0, 8.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.55, 0.16, 10, 32]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.38} metalness={0.35} />
        </mesh>
      </group>

      {/* Translucent Woven Kere Dome Silhouette Colonnade Fins */}
      <group>
        {canopyRibAngles.map((ang, idx) => {
          const x = Math.cos(ang) * 10.25;
          const z = Math.sin(ang) * 10.25;
          return (
            <mesh key={idx} position={[x, 4.4, z]}>
              <cylinderGeometry args={[0.07, 0.09, 8.6, 6]} />
              <meshStandardMaterial
                color="#94A3B8"
                roughness={0.6}
                metalness={0.2}
                transparent
                opacity={0.38}
              />
            </mesh>
          );
        })}
        <mesh position={[0, 8.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[10.25, 0.12, 8, 48]} />
          <meshStandardMaterial
            color="#3D6EF2"
            roughness={0.42}
            metalness={0.25}
            transparent
            opacity={0.45}
          />
        </mesh>
      </group>

      {/* Continuous Ascending Helical Exhibition Ramp + Rose-Bronze Inner/Outer Curbs */}
      <mesh geometry={rampGeometry}>
        <meshStandardMaterial
          color="#FCF6F2"
          roughness={0.58}
          metalness={0.12}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={innerRailGeometry}>
        <meshStandardMaterial color="#DDAEA6" roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh geometry={outerCurbGeometry}>
        <meshStandardMaterial color="#6A4D48" roughness={0.55} metalness={0.25} />
      </mesh>

      {/* 5 Adjoining Architectural Wing & Battle Vestibule Portals (outer perimeter r=13.9) */}
      {WING_OVERVIEW_MARKERS.map((wing) => {
        const isWingHovered = hoveredWingMode === wing.mode;
        const isBattleVestibule = wing.mode === 'vestibule_ww1' || wing.mode === 'vestibule_ww2';
        const wingR = 13.9;
        const wx = Math.cos(wing.angleRad) * wingR;
        const wz = Math.sin(wing.angleRad) * wingR;
        const innerX = Math.cos(wing.angleRad) * 10.6;
        const innerZ = Math.sin(wing.angleRad) * 10.6;
        const midX = (innerX + wx) * 0.5;
        const midZ = (innerZ + wz) * 0.5;
        const texKey = isWingHovered ? `wing-active-${wing.mode}` : `wing-idle-${wing.mode}`;

        return (
          <group key={wing.mode}>
            {/* Corridor connector bridge */}
            <mesh position={[midX, 0.28, midZ]} rotation={[0, -wing.angleRad, 0]}>
              <boxGeometry args={[3.1, 0.35, 1.45]} />
              <meshStandardMaterial
                color={isWingHovered ? '#F4DAD4' : isBattleVestibule ? '#DFB3AC' : '#B99F99'}
                roughness={0.62}
                metalness={0.16}
              />
            </mesh>

            {/* Wing chamber pavilion block */}
            <group
              position={[wx, 0.6, wz]}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverWing(wing.mode);
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'auto';
                onHoverWing(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectWing(wing.mode, wing.route);
              }}
            >
              <mesh position={[0, -0.15, 0]}>
                <boxGeometry args={[2.3, 0.9, 2.0]} />
                <meshStandardMaterial
                  color={isWingHovered ? '#F4DAD4' : isBattleVestibule ? '#E5C0B9' : '#D5BFBA'}
                  roughness={0.55}
                  metalness={0.2}
                />
              </mesh>
              <mesh position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.3, 0.38, 0.3, 12]} />
                <meshStandardMaterial
                  color={isBattleVestibule ? '#F2D5CF' : '#FAF0EC'}
                  emissive={isBattleVestibule ? '#D49E95' : '#C99B92'}
                  emissiveIntensity={isWingHovered ? 0.85 : 0.32}
                />
              </mesh>
              <sprite position={[0, 1.45, 0]} scale={[3.4, 0.85, 1]}>
                <spriteMaterial map={badgeTextures.get(texKey)} transparent depthTest={false} />
              </sprite>
            </group>
          </group>
        );
      })}

      {/* 11 Interactive Gallery Pedestals along the Helical Ascent */}
      {stations.map((st) => {
        const isActive = st.galleryId === activeGalleryId;
        const isHovered = st.galleryId === hoveredGalleryId;
        const highlighted = isActive || isHovered;
        const texKey = highlighted ? `st-active-${st.galleryId}` : `st-idle-${st.galleryId}`;

        return (
          <group
            key={st.galleryId}
            position={st.position3D}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverGallery(st.galleryId);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverGallery(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectGallery(st.galleryId);
            }}
          >
            {/* Invisible generous hit-collider for forgiving pointer picking */}
            <mesh position={[0, 0.65, 0]}>
              <sphereGeometry args={[0.98, 10, 10]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>

            {/* Pedestal Column */}
            <mesh position={[0, 0.32, 0]}>
              <cylinderGeometry args={[0.24, 0.32, 0.64, 14]} />
              <meshStandardMaterial
                color={highlighted ? '#3D6EF2' : '#64748B'}
                roughness={0.42}
                metalness={0.25}
              />
            </mesh>

            {/* Beacon Medallion Cap */}
            <mesh position={[0, 0.72, 0]}>
              <cylinderGeometry args={[0.4, 0.4, 0.14, 16]} />
              <meshStandardMaterial
                color={isActive ? '#FFFFFF' : isHovered ? '#3D6EF2' : '#0B0B0B'}
                emissive={highlighted ? '#3D6EF2' : '#000000'}
                emissiveIntensity={isActive ? 0.65 : isHovered ? 0.45 : 0}
                roughness={0.3}
                metalness={0.35}
              />
            </mesh>

            {/* Active / Hovered Halo Ring */}
            {highlighted && (
              <mesh
                ref={isActive ? activeRingRef : undefined}
                position={[0, 0.12, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[0.56, 0.78, 24]} />
                <meshBasicMaterial
                  color={isActive ? '#3D6EF2' : '#FFFFFF'}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            {/* Pure WebGL Billboard Number Badge (no DOM portal overhead) */}
            <sprite
              position={[0, highlighted ? 1.62 : 1.32, 0]}
              scale={highlighted ? [1.45, 0.96, 1] : [1.18, 0.78, 1]}
            >
              <spriteMaterial map={badgeTextures.get(texKey)} transparent depthTest={false} />
            </sprite>
          </group>
        );
      })}
    </>
  );
}

export function FloorplanMaquette3D(props: FloorplanMaquette3DProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  return (
    <div
      className="relative w-full h-[360px] sm:h-[430px] bg-[#F3F5F8] border border-[#0B0B0B] overflow-hidden"
      data-testid="floorplan-3d-maquette"
    >
      <R3FErrorBoundary
        onError={props.onWebGLError}
        fallback={
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#0B0B0B] font-journal-sans text-xs gap-2 bg-[#FFFFFF]">
            <span>3D Maquette WebGL preview unavailable on this device.</span>
            <span className="text-[#3D6EF2] font-medium">Use 2D Blueprint mode for interactive navigation.</span>
          </div>
        }
      >
        <Canvas
          frameloop={isSoftwareGl ? 'demand' : 'always'}
          shadows={false}
          dpr={isSoftwareGl ? 0.75 : [1, 2]}
          camera={{
            fov: 40,
            position: [16.8, 14.8, 18.6],
            near: 0.2,
            far: 120,
          }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
          }}
        >
          <ArchitecturalMaquetteContent {...props} isSoftwareGl={isSoftwareGl} />
        </Canvas>
      </R3FErrorBoundary>
    </div>
  );
}

export type FloorplanWingJumpMode = Extract<
  SpatialViewMode,
  | 'wing_atlas'
  | 'wing_aviation'
  | 'wing_remembrance'
  | 'wing_auditorium'
  | 'vestibule_ww1'
  | 'vestibule_ww2'
>;
