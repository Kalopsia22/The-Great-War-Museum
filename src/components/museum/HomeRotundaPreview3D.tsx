import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ArrowRight, Box, RotateCcw } from 'lucide-react';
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

const PREVIEW_IDS = ['art-brodie-helmet', 'art-enigma-m3', 'art-spitfire-study'] as const;

function HomePreviewRig({
  activeArtefact,
  isSoftwareGl,
  resetTick,
  onSelectArtefact,
}: {
  activeArtefact: ArtefactRecord;
  isSoftwareGl: boolean;
  resetTick: number;
  onSelectArtefact: (art: ArtefactRecord) => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate } = useThree();

  useMemo(() => {
    if (resetTick > 0) {
      camera.position.set(2.15, 1.72, 2.55);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 1.05, 0);
        controlsRef.current.update();
      }
      invalidate();
    }
  }, [resetTick, camera, invalidate]);

  const clockPreset = useMemo(() => resolveAtmosphereFromClock(new Date()).preset, []);

  return (
    <>
      <ProceduralStudioEnvironment />
      <RotundaArchitecture isSoftwareGl={isSoftwareGl} lightingPreset={clockPreset} />
      <ArtefactPlinth
        key={activeArtefact.id}
        artefact={activeArtefact}
        position={[0, 0, 0]}
        rotationY={0.35}
        scaleFactor={1.12}
        isHighlighted
        wireframe={false}
        isSoftwareGl={isSoftwareGl}
        onSelect={() => onSelectArtefact(activeArtefact)}
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, 1.05, 0]}
        enableDamping={!isSoftwareGl}
        enablePan={false}
        minDistance={1.5}
        maxDistance={5.2}
        maxPolarAngle={Math.PI / 2 - 0.05}
        onChange={() => invalidate()}
      />
    </>
  );
}

export function HomeRotundaPreview3D({
  onOpenMuseum,
}: {
  onOpenMuseum: (artefactId?: string) => void;
}) {
  const previewArtefacts = useMemo(
    () => ARTEFACTS.filter((a) => (PREVIEW_IDS as readonly string[]).includes(a.id)),
    []
  );
  const [selectedId, setSelectedId] = useState<string>(previewArtefacts[0]?.id ?? 'art-brodie-helmet');
  const [resetTick, setResetTick] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const activeArtefact =
    previewArtefacts.find((a) => a.id === selectedId) ?? previewArtefacts[0];

  return (
    <div
      className="bg-[#FAF6EC] border border-[#B5892E]/40 shadow-sm overflow-hidden flex flex-col"
      data-testid="home-r3f-3d-preview"
    >
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-[#B5892E]/25 flex flex-wrap items-center justify-between gap-2 bg-[#F1EADC]">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8C671B]">
            Interactive React Three Fiber · Royal Rotunda Vitrine
          </p>
          <p className="font-serif text-xl font-semibold text-[#0F1B2E] mt-0.5">{activeArtefact.name}</p>
        </div>
        <button
          type="button"
          onClick={() => setResetTick((t) => t + 1)}
          aria-label="Reset 3D preview camera"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] text-[#0F1B2E] hover:text-[#6B1828] border border-[#0F1B2E]/20 bg-[#FAF6EC] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Orbit</span>
        </button>
      </div>

      {/* Interactive R3F Canvas Viewport */}
      <div className="relative w-full h-[340px] sm:h-[380px] bg-[#0D1B2E]">
        {!webglFailed ? (
          <R3FErrorBoundary
            onError={() => setWebglFailed(true)}
            fallback={
              <div className="w-full h-full flex items-center justify-center p-6 text-center font-mono text-xs text-[#FAF6EC]">
                3D Preview ready inside the 11-Gallery Virtual Museum
              </div>
            }
          >
            <Canvas
              frameloop="demand"
              shadows={!isSoftwareGl ? 'percentage' : false}
              dpr={isSoftwareGl ? 1 : [1, 2]}
              camera={{ fov: 44, position: [2.15, 1.72, 2.55], near: 0.1, far: 160 }}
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
              <HomePreviewRig
                activeArtefact={activeArtefact}
                isSoftwareGl={isSoftwareGl}
                resetTick={resetTick}
                onSelectArtefact={(art) => setSelectedId(art.id)}
              />
            </Canvas>
          </R3FErrorBoundary>
        ) : (
          <div className="w-full h-full flex items-center justify-center p-6 font-mono text-xs text-[#FAF6EC]">
            WebGL unavailable — open 2D Gallery Mode
          </div>
        )}

        <div className="pointer-events-none absolute bottom-3 left-3 bg-[#0D1B2E]/92 border border-[#D8B154]/45 px-3 py-1.5 font-mono text-[10px] text-[#FAF6EC]">
          Drag to orbit 360° · Scroll to zoom · {activeArtefact.yearLabel}
        </div>
      </div>

      {/* Artefact Switcher & Full Rotunda CTA */}
      <div className="p-4 border-t border-[#B5892E]/25 flex flex-wrap items-center justify-between gap-3 bg-[#F1EADC]">
        <div className="flex flex-wrap items-center gap-1.5">
          {previewArtefacts.map((art) => {
            const active = art.id === activeArtefact.id;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedId(art.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0D1B2E] text-[#FAF6EC] border-[#0D1B2E] font-semibold'
                    : 'bg-[#FAF6EC] border-[#B5892E]/35 text-[#0F1B2E] hover:border-[#0D1B2E]'
                }`}
              >
                <Box className="w-3 h-3" aria-hidden="true" />
                <span>{art.name.split('(')[0].split('—')[0].trim()}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onOpenMuseum(activeArtefact.id)}
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-[#6B1828] hover:text-[#0F1B2E] font-medium cursor-pointer"
        >
          <span>Walk 11 Galleries in 3D</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
