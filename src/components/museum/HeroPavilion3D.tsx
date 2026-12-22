import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ARTEFACTS } from '../../data/museumAndArchive';
import {
  ArtefactPlinth,
  ProceduralStudioEnvironment,
  R3FErrorBoundary,
  RotundaArchitecture,
  detectSoftwareWebGL,
} from './R3FRotundaScene';
import type { ArtefactRecord } from '../../data/types';
import { resolveAtmosphereFromClock } from '../../utils/museumAtmosphere';

function HeroPavilionRig({
  isSoftwareGl,
  onNavigate,
}: {
  isSoftwareGl: boolean;
  onNavigate: (route: string) => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { invalidate } = useThree();

  const leadArtefacts = useMemo(
    () =>
      ARTEFACTS.filter((a) =>
        ['art-enigma-m3', 'art-brodie-helmet', 'art-spitfire-study'].includes(a.id)
      ),
    []
  );

  const clockPreset = useMemo(() => resolveAtmosphereFromClock(new Date()).preset, []);

  return (
    <>
      <ProceduralStudioEnvironment />
      <RotundaArchitecture
        isSoftwareGl={isSoftwareGl}
        lightingPreset={clockPreset}
        onNavigatePortal={onNavigate}
      />

      {leadArtefacts.map((art: ArtefactRecord, idx: number) => {
        const angle = -Math.PI / 2 + (idx - 1) * 0.55;
        const radius = idx === 1 ? 0 : 3.2;
        const x = idx === 1 ? 0 : Math.cos(angle) * radius;
        const z = idx === 1 ? 0 : Math.sin(angle) * radius;
        return (
          <ArtefactPlinth
            key={art.id}
            artefact={art}
            position={[x, 0, z]}
            rotationY={-angle + Math.PI / 2}
            scaleFactor={idx === 1 ? 1.15 : 0.78}
            isHighlighted={idx === 1}
            wireframe={false}
            isSoftwareGl={isSoftwareGl}
            onSelect={() => onNavigate(`/museum?artefact=${art.id}`)}
          />
        );
      })}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, 1.35, -0.4]}
        enableZoom={false}
        enablePan={false}
        maxPolarAngle={Math.PI / 2 - 0.06}
        minPolarAngle={Math.PI / 4}
        enableDamping={!isSoftwareGl}
        onChange={() => invalidate()}
      />
    </>
  );
}

export function HeroPavilion3D({
  onNavigate,
}: {
  onNavigate: (route: string) => void;
}) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0D1B2E] via-[#132640] to-[#3B1824]" />
    );
  }

  return (
    <div className="w-full h-full bg-[#0D1B2E]" data-testid="hero-unesco-pavilion-3d">
      <R3FErrorBoundary
        onError={() => setFailed(true)}
        fallback={<div className="w-full h-full bg-[#0D1B2E]" />}
      >
        <Canvas
          frameloop="demand"
          shadows={!isSoftwareGl ? 'percentage' : false}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{ fov: 44, position: [0.4, 2.55, 6.2], near: 0.1, far: 160 }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.2,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
          }}
        >
          <HeroPavilionRig isSoftwareGl={isSoftwareGl} onNavigate={onNavigate} />
        </Canvas>
      </R3FErrorBoundary>
    </div>
  );
}
