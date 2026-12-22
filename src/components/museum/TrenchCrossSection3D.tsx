import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  Shield,
} from 'lucide-react';
import {
  TRENCH_CAMERA_PRESETS,
  TRENCH_GEAR_ANNOTATIONS,
  TRENCH_STRATA,
  type TrenchCameraPreset,
  type TrenchGearAnnotation,
  type TrenchStratumId,
} from '../../data/trenchCrossSection';
import {
  computeGearFocusFraming,
  computeTrenchLayerOffsets,
} from '../../utils/trenchAndRadioLogic';
import { detectSoftwareWebGL } from './R3FRotundaScene';

interface TrenchCrossSection3DProps {
  onInspectArtefactIn3D?: (artefactId: string) => void;
}

// Pre-allocated scratch math helpers outside render loop (zero per-frame GC)
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _projVec = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m.dispose());
    }
  });
}

function createStratifiedSoilTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;

  // Gradient geological stratigraphy from dark topsoil -> yellow Flanders clay -> pale Cretaceous chalk
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#4E3B2B');
  grad.addColorStop(0.16, '#5E4634');
  grad.addColorStop(0.24, '#8A6F4E');
  grad.addColorStop(0.52, '#7D6748');
  grad.addColorStop(0.60, '#ACA089');
  grad.addColorStop(0.84, '#CEC7B4');
  grad.addColorStop(1.0, '#DFD9C9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle wavy geological strata lines & flint pebbles
  for (let band = 0; band < 18; band++) {
    const baseY = (band / 18) * 512;
    ctx.beginPath();
    bctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const y = baseY + Math.sin(x * 0.03 + band) * 5 + Math.cos(x * 0.08 - band * 2) * 2.5;
      if (x === 0) {
        ctx.moveTo(x, y);
        bctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
        bctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = band > 10 ? 'rgba(130, 120, 102, 0.25)' : 'rgba(54, 38, 26, 0.28)';
    ctx.lineWidth = band === 4 || band === 10 ? 3 : 1.5;
    ctx.stroke();

    bctx.strokeStyle = 'rgba(220, 220, 220, 0.35)';
    bctx.lineWidth = 2;
    bctx.stroke();
  }

  // Natural soil mottling & chalk nodules
  for (let i = 0; i < 900; i++) {
    const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const ry = (Math.sin(i * 78.233) * 19341.123) % 1;
    const px = Math.abs(rx) * 512;
    const py = Math.abs(ry) * 512;
    const r = 1.2 + (i % 5) * 0.7;
    const isChalk = py > 290;
    ctx.fillStyle = isChalk
      ? i % 3 === 0
        ? 'rgba(85, 78, 70, 0.22)'
        : 'rgba(245, 242, 232, 0.24)'
      : i % 2 === 0
      ? 'rgba(42, 30, 20, 0.2)'
      : 'rgba(165, 134, 96, 0.16)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = i % 2 === 0 ? 'rgba(50,50,50,0.28)' : 'rgba(215,215,215,0.28)';
    bctx.beginPath();
    bctx.arc(px, py, r, 0, Math.PI * 2);
    bctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createTimberPlankTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7C6248';
  ctx.fillRect(0, 0, 256, 256);

  for (let p = 0; p < 6; p++) {
    const y0 = (p * 256) / 6;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(95,72,50,0.35)' : 'rgba(138,110,80,0.22)';
    ctx.fillRect(0, y0, 256, 256 / 6 - 2);
    ctx.fillStyle = 'rgba(40,28,18,0.55)';
    ctx.fillRect(0, y0 + 256 / 6 - 2, 256, 2);
  }
  for (let i = 0; i < 70; i++) {
    const y = (i / 70) * 256;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(46,32,20,0.22)' : 'rgba(176,148,114,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 3, 170, y - Math.cos(i) * 3, 256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBurlapSandbagTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#B8A27F';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(84, 66, 44, 0.24)';
  ctx.lineWidth = 1.2;
  for (let x = 0; x < 256; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y < 256; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCorrugatedIronTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 256;
  const bCtx = bCanvas.getContext('2d')!;

  for (let x = 0; x < 256; x++) {
    const wave = 0.5 + 0.5 * Math.sin((x / 256) * Math.PI * 24);
    const shade = Math.round(92 + wave * 42);
    ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 4})`;
    ctx.fillRect(x, 0, 1, 256);

    const bVal = Math.round(60 + wave * 180);
    bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.fillRect(x, 0, 1, 256);
  }

  // Weathering rust drips near ground edge
  const rust = ctx.createLinearGradient(0, 0, 0, 256);
  rust.addColorStop(0, 'rgba(110, 62, 34, 0.14)');
  rust.addColorStop(0.7, 'rgba(95, 52, 28, 0.08)');
  rust.addColorStop(1, 'rgba(95, 48, 24, 0.42)');
  ctx.fillStyle = rust;
  ctx.fillRect(0, 0, 256, 256);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createSoftShadowDiscTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(32, 24, 18, 0.52)');
  grad.addColorStop(0.55, 'rgba(32, 24, 18, 0.22)');
  grad.addColorStop(1, 'rgba(32, 24, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds composite 3-12 part procedural 3D models for each historical soldier gear / equipment item.
 */
function buildGearSpecimenMesh(gear: TrenchGearAnnotation): {
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  hitProxy: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = gear.id;

  const oliveSteel = new THREE.MeshStandardMaterial({
    color: 0x5c5b43,
    roughness: 0.78,
    metalness: 0.28,
  });
  const bluedSteel = new THREE.MeshStandardMaterial({
    color: 0x2a2f36,
    roughness: 0.34,
    metalness: 0.85,
  });
  const warmWalnut = new THREE.MeshStandardMaterial({
    color: 0x5c3621,
    roughness: 0.62,
    metalness: 0.06,
  });
  const weatheredBrass = new THREE.MeshStandardMaterial({
    color: 0xc2973e,
    roughness: 0.26,
    metalness: 0.88,
  });
  const khakiCanvas = new THREE.MeshStandardMaterial({
    color: 0x9b8962,
    roughness: 0.9,
    metalness: 0.04,
  });
  const darkIron = new THREE.MeshStandardMaterial({
    color: 0x3b3d3a,
    roughness: 0.65,
    metalness: 0.6,
  });
  const oakWood = new THREE.MeshStandardMaterial({
    color: 0x7b5c3e,
    roughness: 0.8,
    metalness: 0.05,
  });

  if (gear.id === 'gear-brodie-helmet') {
    // 4-part Brodie helmet (Lathe dome + rolled steel brim + liner ring + strap)
    const pts = [
      new THREE.Vector2(0.0, 0.14),
      new THREE.Vector2(0.08, 0.135),
      new THREE.Vector2(0.16, 0.105),
      new THREE.Vector2(0.20, 0.03),
      new THREE.Vector2(0.28, 0.008),
      new THREE.Vector2(0.29, 0.0),
    ];
    const shellGeo = new THREE.LatheGeometry(pts, 24);
    const shell = new THREE.Mesh(shellGeo, oliveSteel);
    shell.castShadow = true;
    shell.receiveShadow = true;

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.282, 0.011, 8, 28), bluedSteel);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.008;

    const chinStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.009, 6, 18, Math.PI),
      warmWalnut
    );
    chinStrap.position.set(0, 0.015, 0);
    chinStrap.rotation.x = Math.PI * 0.42;

    const crownRivet = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.012, 10), weatheredBrass);
    crownRivet.position.y = 0.142;

    group.add(shell, rim, chinStrap, crownRivet);
  } else if (gear.id === 'gear-smle-rifle') {
    // 6-part SMLE rifle + Armoured steel loophole plate
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.035), darkIron);
    plate.position.set(0, 0.14, 0);
    plate.rotation.y = Math.PI * 0.5;
    plate.castShadow = true;

    const plateRivetGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.048, 8);
    plateRivetGeo.rotateZ(Math.PI / 2);
    const rivetL = new THREE.Mesh(plateRivetGeo, weatheredBrass);
    rivetL.position.set(0, 0.25, -0.14);
    const rivetR = new THREE.Mesh(plateRivetGeo, weatheredBrass);
    rivetR.position.set(0, 0.25, 0.14);

    const rifleAssembly = new THREE.Group();
    rifleAssembly.position.set(0.08, 0.13, 0);
    rifleAssembly.rotation.y = Math.PI * 0.02;
    rifleAssembly.rotation.z = -0.06;

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.068, 0.042), warmWalnut);
    const butt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.105, 0.042), warmWalnut);
    butt.position.set(0.45, -0.025, 0);
    butt.rotation.z = -0.12;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.96, 12), bluedSteel);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(-0.18, 0.036, 0);
    const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.078, 0.032), bluedSteel);
    magazine.position.set(0.05, -0.045, 0);
    const brassButtplate = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.108, 0.044), weatheredBrass);
    brassButtplate.position.set(0.59, -0.04, 0);

    rifleAssembly.add(stock, butt, barrel, magazine, brassButtplate);
    group.add(plate, rivetL, rivetR, rifleAssembly);
  } else if (gear.id === 'gear-periscope') {
    // 5-part No. 9 Folding Brass Box Periscope lashed to timber post
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.92, 0.095), weatheredBrass);
    shaft.position.y = 0.46;
    shaft.castShadow = true;

    const topHood = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.13, 0.105), darkIron);
    topHood.position.set(-0.025, 0.89, 0);

    const topMirror = new THREE.Mesh(
      new THREE.PlaneGeometry(0.08, 0.095),
      new THREE.MeshStandardMaterial({ color: 0xe4eef4, roughness: 0.08, metalness: 0.96 })
    );
    topMirror.position.set(-0.08, 0.89, 0);
    topMirror.rotation.y = -Math.PI / 2;

    const bottomViewer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.105), darkIron);
    bottomViewer.position.set(0.025, 0.09, 0);

    const oakStake = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.78, 8), oakWood);
    oakStake.position.set(0.075, 0.38, 0.04);

    group.add(shaft, topHood, topMirror, bottomViewer, oakStake);
  } else if (gear.id === 'gear-gas-respirator') {
    // 5-part Small Box Respirator canvas satchel + canister + pleated tube + facepiece
    const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.12), khakiCanvas);
    satchel.position.y = 0.125;
    satchel.castShadow = true;

    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.11, 0.128), oliveSteel);
    flap.position.y = 0.195;

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.018), weatheredBrass);
    buckle.position.set(0, 0.145, 0.068);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 0.24, 0.02),
      new THREE.Vector3(0.16, 0.34, 0.11),
      new THREE.Vector3(0.18, 0.22, 0.19),
    ]);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 14, 0.024, 8, false), darkIron);

    const eyepieces = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), khakiCanvas);
    eyepieces.rotation.x = Math.PI / 2;
    eyepieces.position.set(0.18, 0.19, 0.21);

    group.add(satchel, flap, buckle, hose, eyepieces);
  } else if (gear.id === 'gear-munitions-niche') {
    // 6-part timber wall recess + Mills No. 5 fragmentation bombs + brass gas rattle
    const boxFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.28), oakWood);
    boxFrame.position.y = 0.17;
    boxFrame.castShadow = true;

    const innerShelf = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.03, 0.24), warmWalnut);
    innerShelf.position.set(0, 0.14, 0.02);

    const bomb1 = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), darkIron);
    bomb1.scale.set(0.86, 1.18, 0.86);
    bomb1.position.set(-0.14, 0.22, 0.06);

    const bomb2 = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), darkIron);
    bomb2.scale.set(0.86, 1.18, 0.86);
    bomb2.position.set(0.0, 0.22, 0.06);

    const flareTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.19, 12), weatheredBrass);
    flareTube.rotation.z = Math.PI / 2;
    flareTube.position.set(0.14, 0.21, 0.05);

    const rattleHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8), warmWalnut);
    rattleHandle.rotation.z = Math.PI / 3;
    rattleHandle.position.set(-0.08, 0.07, 0.07);

    group.add(boxFrame, innerShelf, bomb1, bomb2, flareTube, rattleHandle);
  } else if (gear.id === 'gear-field-telephone') {
    // 6-part Mk I D.III Buzzer Field Telephone + copper wire drum
    const mahoganyCase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.22), warmWalnut);
    mahoganyCase.position.y = 0.12;
    mahoganyCase.castShadow = true;

    const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.026, 0.23), weatheredBrass);
    lidTrim.position.y = 0.24;

    const dialFace = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 16), weatheredBrass);
    dialFace.rotation.x = Math.PI / 2;
    dialFace.position.set(-0.07, 0.13, 0.115);

    const handset = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.042, 0.055), bluedSteel);
    handset.position.set(0, 0.285, 0);

    const earpiece = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.04, 12), bluedSteel);
    earpiece.position.set(-0.095, 0.265, 0);

    const wireReel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 18), weatheredBrass);
    wireReel.rotation.x = Math.PI / 2;
    wireReel.position.set(0.26, 0.024, 0.05);

    group.add(mahoganyCase, lidTrim, dialFace, handset, earpiece, wireReel);
  } else {
    // 4-part A-Frame Timber & Duckboard Sump marker specimen
    const sumpBasin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.42), bluedSteel);
    sumpBasin.position.y = 0.045;
    const drainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 12), darkIron);
    drainPipe.position.set(0.18, 0.28, -0.05);
    drainPipe.rotation.z = -0.18;
    const valveCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 12), weatheredBrass);
    valveCap.position.set(0.23, 0.55, -0.05);
    const oakCleat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.12), oakWood);
    oakCleat.position.set(0, 0.11, 0.08);
    group.add(sumpBasin, drainPipe, valveCap, oakCleat);
  }

  // Subtle brass plinth indicator ring directly beneath specimen (bottom-center flush)
  const ringGeo = new THREE.RingGeometry(0.24, 0.30, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xb5892e,
    emissive: 0xb5892e,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.8,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.018;
  group.add(ringMesh);

  // Invisible hit-proxy bounding box on dedicated Raycast Layer 1 for crisp zero-miss picking
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.62, 0.62),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.24;
  hitProxy.layers.set(1);
  hitProxy.userData.gearId = gear.id;
  group.add(hitProxy);

  return { group, ringMesh, hitProxy };
}

export function TrenchCrossSection3D({ onInspectArtefactIn3D }: TrenchCrossSection3DProps) {
  const [selectedGearId, setSelectedGearId] = useState<string>(TRENCH_GEAR_ANNOTATIONS[0].id);
  const [hoveredGearId, setHoveredGearId] = useState<string | null>(null);
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [activePresetId, setActivePresetId] = useState<TrenchCameraPreset['id']>('isometric');
  const [visibleStrata, setVisibleStrata] = useState<Record<TrenchStratumId, boolean>>({
    parapet: true,
    revetment: true,
    subsoil: true,
  });
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const pinElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const selectedGear = useMemo(
    () => TRENCH_GEAR_ANNOTATIONS.find((g) => g.id === selectedGearId) ?? TRENCH_GEAR_ANNOTATIONS[0],
    [selectedGearId]
  );

  // Refs synced to the imperative Three.js runtime so state changes NEVER tear down WebGL
  const explodeTargetRef = useRef<number>(explodeFactor);
  explodeTargetRef.current = explodeFactor;
  const visibleStrataRef = useRef(visibleStrata);
  visibleStrataRef.current = visibleStrata;
  const selectedGearIdRef = useRef(selectedGearId);
  selectedGearIdRef.current = selectedGearId;
  const hoveredGearIdRef = useRef(hoveredGearId);
  hoveredGearIdRef.current = hoveredGearId;

  const sceneDriverRef = useRef<{
    requestRender: () => void;
    focusCamera: (pos: [number, number, number], target: [number, number, number]) => void;
  } | null>(null);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser context. Inspect the archival equipment guide alongside this panel.');
      return;
    }

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const initW = Math.max(container.clientWidth || 880, 320);
    const initH = Math.max(container.clientHeight || 540, 360);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context paused by system memory management.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    // Warm cream-stone horizon backdrop matching the museum aesthetic
    scene.background = new THREE.Color('#EDE4DC');
    scene.fog = new THREE.Fog('#EDE4DC', 14, 30);

    // Mandatory studio environment map via RoomEnvironment on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 80);
    const defaultPreset = TRENCH_CAMERA_PRESETS[0];
    camera.position.set(...defaultPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...defaultPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.14;
    controls.enablePan = true;

    // 3-point warm/cool balanced studio lighting (key shadow caster + cool hemisphere fill + rose-gold rim)
    const hemiLight = new THREE.HemisphereLight(0xdce8f4, 0x6b5343, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.set(7.5, 11.5, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xeed4cc, 0.72);
    rimLight.position.set(-7, 4.5, -6);
    scene.add(rimLight);

    // Procedural Textures
    const soilTex = createStratifiedSoilTexture(maxAniso);
    const timberTex = createTimberPlankTexture(maxAniso);
    const burlapTex = createBurlapSandbagTexture(maxAniso);
    const ironTex = createCorrugatedIronTexture(maxAniso);
    const shadowDiscTex = createSoftShadowDiscTexture();

    // Shared PBR Materials
    const museumPlinthMat = new THREE.MeshStandardMaterial({
      color: 0xe6d8d2,
      roughness: 0.48,
      metalness: 0.05,
    });
    const soilMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: soilTex.map,
      bumpMap: soilTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.92,
      metalness: 0.02,
    });
    const chalkFloorMat = new THREE.MeshStandardMaterial({
      color: 0xcdc4b2,
      roughness: 0.94,
      metalness: 0.01,
    });
    const timberMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: timberTex,
      roughness: 0.84,
      metalness: 0.04,
    });
    const burlapMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: burlapTex,
      roughness: 0.92,
      metalness: 0.03,
    });
    const corrugatedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ironTex.map,
      bumpMap: ironTex.bumpMap,
      bumpScale: 0.05,
      roughness: 0.56,
      metalness: 0.58,
    });
    const barbedWireMat = new THREE.MeshStandardMaterial({
      color: 0x4b423c,
      roughness: 0.52,
      metalness: 0.78,
    });
    const dugoutShadowMat = new THREE.MeshStandardMaterial({
      color: 0x352922,
      roughness: 0.9,
      metalness: 0.04,
    });

    // Ground Exhibition Pedestal & Contact Shadow Disc
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.24, 5.4), museumPlinthMat);
    plinth.position.set(0, -1.78, 0);
    plinth.receiveShadow = true;
    scene.add(plinth);

    const plinthTrim = new THREE.Mesh(
      new THREE.BoxGeometry(7.22, 0.05, 5.52),
      new THREE.MeshStandardMaterial({ color: 0xb5892e, roughness: 0.32, metalness: 0.78 })
    );
    plinthTrim.position.set(0, -1.89, 0);
    scene.add(plinthTrim);

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 7.6),
      new THREE.MeshBasicMaterial({
        map: shadowDiscTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, -1.915, 0);
    scene.add(contactShadow);

    // =========================================================================
    // LAYER GROUPS (3 Stratified Cutaway Tiers)
    // =========================================================================
    const stratumGroups: Record<TrenchStratumId, THREE.Group> = {
      subsoil: new THREE.Group(),
      revetment: new THREE.Group(),
      parapet: new THREE.Group(),
    };
    scene.add(stratumGroups.subsoil, stratumGroups.revetment, stratumGroups.parapet);

    // -------------------------------------------------------------------------
    // STRATUM III: GEOLOGICAL SUBSOIL, SUMP DRAIN & DUGOUT
    // -------------------------------------------------------------------------
    // Left forward earthen bank (under parapet)
    const leftBank = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.05, 4.4), soilMat);
    leftBank.position.set(-1.95, -0.58, 0);
    leftBank.castShadow = true;
    leftBank.receiveShadow = true;
    stratumGroups.subsoil.add(leftBank);

    // Right rear parados bank carved as an open architectural cross-section exposing the dugout interior
    const rearBankNorth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.05, 1.95), soilMat);
    rearBankNorth.position.set(1.9, -0.58, -1.22);
    rearBankNorth.castShadow = true;
    rearBankNorth.receiveShadow = true;

    // Low stepped south foreground sill so the dugout floor & Field Telephone stay 100% visible from isometric/focus views
    const rearBankSouthCutaway = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.95), soilMat);
    rearBankSouthCutaway.position.set(1.9, -1.25, 1.72);
    rearBankSouthCutaway.castShadow = true;
    rearBankSouthCutaway.receiveShadow = true;

    const dugoutBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.05, 1.85), dugoutShadowMat);
    dugoutBackWall.position.set(2.77, -0.58, -0.18);
    const dugoutFloor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 2.25), chalkFloorMat);
    dugoutFloor.position.set(1.68, -1.28, 0.15);
    stratumGroups.subsoil.add(
      rearBankNorth,
      rearBankSouthCutaway,
      dugoutBackWall,
      dugoutFloor
    );

    // Dugout interior bunk bench (supporting Field Telephone, cleanly angled toward open cutaway face)
    const dugoutBench = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 1.25), timberMat);
    dugoutBench.position.set(1.52, -0.71, 0.45);
    dugoutBench.castShadow = true;
    stratumGroups.subsoil.add(dugoutBench);

    // Subterranean bedrock base flanks beneath sump channel
    const sumpLeftBed = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 4.4), chalkFloorMat);
    sumpLeftBed.position.set(-0.56, -1.18, 0);
    const sumpRightBed = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 4.4), chalkFloorMat);
    sumpRightBed.position.set(0.56, -1.18, 0);
    const sumpBottom = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.35, 4.4), chalkFloorMat);
    sumpBottom.position.set(0, -1.43, 0);
    stratumGroups.subsoil.add(sumpLeftBed, sumpRightBed, sumpBottom);

    // Instanced Duckboard Slats running along central drainage corridor (24 slats)
    const slatGeo = new THREE.BoxGeometry(0.98, 0.045, 0.13);
    const slatCount = 24;
    const duckboardInstanced = new THREE.InstancedMesh(slatGeo, timberMat, slatCount);
    duckboardInstanced.castShadow = true;
    duckboardInstanced.receiveShadow = true;
    for (let i = 0; i < slatCount; i++) {
      _dummyObj.position.set(0, -0.68, -2.0 + i * 0.175);
      _dummyObj.rotation.set(0, ((i % 3) - 1) * 0.008, 0);
      _dummyObj.scale.set(1, 1, 1);
      _dummyObj.updateMatrix();
      duckboardInstanced.setMatrixAt(i, _dummyObj.matrix);
    }
    duckboardInstanced.computeBoundingSphere();
    stratumGroups.subsoil.add(duckboardInstanced);

    // Longitudinal duckboard stringers
    const stringerL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 4.25), timberMat);
    stringerL.position.set(-0.34, -0.73, 0);
    const stringerR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 4.25), timberMat);
    stringerR.position.set(0.34, -0.73, 0);
    stratumGroups.subsoil.add(stringerL, stringerR);

    // -------------------------------------------------------------------------
    // STRATUM II: CORRUGATED REVETMENT, A-FRAMES & WOODEN FIRE-STEP
    // -------------------------------------------------------------------------
    const revetLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 4.3), corrugatedMat);
    revetLeftWall.position.set(-0.88, 0.25, 0);
    revetLeftWall.castShadow = true;
    revetLeftWall.receiveShadow = true;
    stratumGroups.revetment.add(revetLeftWall);

    const revetRightNorth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 1.85), corrugatedMat);
    revetRightNorth.position.set(0.84, 0.25, -1.22);
    // Half-section dugout roof joists cleanly inside revetment tier (leaving +Z cutaway front open to studio light)
    const dugoutRoofBeam = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 1.35), timberMat);
    dugoutRoofBeam.position.set(1.72, 0.44, -0.45);
    dugoutRoofBeam.castShadow = true;
    stratumGroups.revetment.add(revetRightNorth, dugoutRoofBeam);

    // Elevated Firing Step bench along left parapet interior
    const fireStepTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 4.25), timberMat);
    fireStepTop.position.set(-0.64, -0.25, 0);
    fireStepTop.castShadow = true;
    const fireStepFront = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 4.25), timberMat);
    fireStepFront.position.set(-0.45, -0.49, 0);
    stratumGroups.revetment.add(fireStepTop, fireStepFront);

    // Timber Upright Pit Props & Overhead Strut Beams (5 bays)
    for (let b = 0; b < 5; b++) {
      const z = -1.75 + b * 0.88;
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.72, 0.11), timberMat);
      postL.position.set(-0.81, 0.08, z);
      postL.castShadow = true;
      stratumGroups.revetment.add(postL);

      if (z < -0.55 || z > 1.35) {
        const postR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.72, 0.11), timberMat);
        postR.position.set(0.77, 0.08, z);
        postR.castShadow = true;
        stratumGroups.revetment.add(postR);
      }
    }

    // -------------------------------------------------------------------------
    // STRATUM I: PARAPET, SANDBAGS & BARBED WIRE ENTANGLEMENTS
    // -------------------------------------------------------------------------
    // Top earthen berm crust on parapet side
    const topSoilCrust = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.26, 4.4), soilMat);
    topSoilCrust.position.set(-1.95, 0.57, 0);
    topSoilCrust.receiveShadow = true;
    stratumGroups.parapet.add(topSoilCrust);

    // Rear parados overburden sliced over the -Z back half only so the dugout section stays cut open
    const rearTopSoil = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.26, 2.05), soilMat);
    rearTopSoil.position.set(1.88, 0.57, -1.16);
    rearTopSoil.receiveShadow = true;
    stratumGroups.parapet.add(rearTopSoil);

    // Instanced Burlap Sandbags stacked in staggered firing parapet courses
    const bagGeo = new THREE.BoxGeometry(0.38, 0.145, 0.24);
    const bagCount = 60;
    const sandbagsMesh = new THREE.InstancedMesh(bagGeo, burlapMat, bagCount);
    sandbagsMesh.castShadow = true;
    sandbagsMesh.receiveShadow = true;
    let bagIdx = 0;
    for (let row = 0; row < 4; row++) {
      const cols = 15;
      for (let c = 0; c < cols; c++) {
        if (bagIdx >= bagCount) break;
        const z = -1.98 + c * 0.28 + (row % 2) * 0.11;
        const y = 0.77 + row * 0.148;
        const x = -1.08 - row * 0.12;
        // Leave firing loophole notch around z = 0.85 on rows 2-3
        const skipForLoophole = row >= 2 && Math.abs(z - 0.85) < 0.28;
        _dummyObj.position.set(skipForLoophole ? x - 0.35 : x, y, z);
        _dummyObj.rotation.set(0, ((c + row) % 3 - 1) * 0.05, 0);
        _dummyObj.scale.set(1, 1, 1);
        _dummyObj.updateMatrix();
        sandbagsMesh.setMatrixAt(bagIdx, _dummyObj.matrix);
        bagIdx++;
      }
    }
    sandbagsMesh.computeBoundingSphere();
    stratumGroups.parapet.add(sandbagsMesh);

    // Corkscrew Iron Pickets + Barbed Wire Coils along forward No-Man's-Land berm
    for (let p = 0; p < 4; p++) {
      const pz = -1.65 + p * 1.1;
      const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 8), barbedWireMat);
      picket.position.set(-2.55, 1.06, pz);
      picket.rotation.z = 0.14;
      stratumGroups.parapet.add(picket);
    }
    const coilPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 72; i++) {
      const t = i / 72;
      const angle = t * Math.PI * 10;
      coilPts.push(
        new THREE.Vector3(
          -2.55 + Math.cos(angle) * 0.26,
          1.14 + Math.sin(angle) * 0.24,
          -1.85 + t * 3.7
        )
      );
    }
    const wireCurve = new THREE.CatmullRomCurve3(coilPts);
    const wireTube = new THREE.Mesh(
      new THREE.TubeGeometry(wireCurve, 96, 0.015, 6, false),
      barbedWireMat
    );
    stratumGroups.parapet.add(wireTube);

    // =========================================================================
    // CLICKABLE GEAR SPECIMENS ON DEDICATED RAYCAST LAYER 1
    // =========================================================================
    const gearMap = new Map<
      string,
      {
        spec: TrenchGearAnnotation;
        group: THREE.Group;
        ringMesh: THREE.Mesh;
        hitProxy: THREE.Mesh;
      }
    >();
    const interactables: THREE.Object3D[] = [];

    for (const gear of TRENCH_GEAR_ANNOTATIONS) {
      const built = buildGearSpecimenMesh(gear);
      built.group.position.set(gear.anchorPos[0], gear.anchorPos[1], gear.anchorPos[2]);
      stratumGroups[gear.stratumId].add(built.group);
      gearMap.set(gear.id, { spec: gear, ...built });
      interactables.push(built.hitProxy);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // =========================================================================
    // ON-DEMAND RENDERING, SMOOTH EXPONENTIAL DAMPING & CAMERA TRANSITIONS
    // =========================================================================
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const currentExplode = { value: explodeTargetRef.current };
    let cameraAnimating = false;

    const projectAnnotationPins = () => {
      const w = container.clientWidth || initW;
      const h = container.clientHeight || initH;
      const offsets = computeTrenchLayerOffsets(currentExplode.value);

      for (const gear of TRENCH_GEAR_ANNOTATIONS) {
        const btn = pinElsRef.current[gear.id];
        if (!btn) continue;
        if (!visibleStrataRef.current[gear.stratumId]) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          continue;
        }
        _projVec.set(
          gear.anchorPos[0],
          gear.anchorPos[1] + offsets[gear.stratumId] + 0.32,
          gear.anchorPos[2]
        );
        _projVec.project(camera);

        if (_projVec.z > 1 || _projVec.z < -1) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          continue;
        }
        const px = (_projVec.x * 0.5 + 0.5) * w;
        const py = (-_projVec.y * 0.5 + 0.5) * h;
        const clampedX = Math.max(24, Math.min(w - 24, px));
        const clampedY = Math.max(24, Math.min(h - 24, py));
        btn.style.opacity = '1';
        btn.style.pointerEvents = 'auto';
        btn.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -50%)`;
      }
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const rawDt = (now - lastTime) / 1000;
        lastTime = now;
        const dt = Math.min(0.08, Math.max(0.001, rawDt));

        // 1. Apply visibility toggles
        stratumGroups.parapet.visible = visibleStrataRef.current.parapet;
        stratumGroups.revetment.visible = visibleStrataRef.current.revetment;
        stratumGroups.subsoil.visible = visibleStrataRef.current.subsoil;

        // 2. Smoothly damp exploded strata Y separation
        const targetExplode = explodeTargetRef.current;
        let stillSettling = false;
        if (Math.abs(currentExplode.value - targetExplode) > 0.002) {
          currentExplode.value = THREE.MathUtils.damp(
            currentExplode.value,
            targetExplode,
            8.5,
            dt
          );
          stillSettling = true;
        } else {
          currentExplode.value = targetExplode;
        }
        const layerOffsets = computeTrenchLayerOffsets(currentExplode.value);
        stratumGroups.parapet.position.y = layerOffsets.parapet;
        stratumGroups.revetment.position.y = layerOffsets.revetment;
        stratumGroups.subsoil.position.y = layerOffsets.subsoil;

        // 3. Highlight selected/hovered specimen brass markers
        gearMap.forEach((entry, id) => {
          const mat = entry.ringMesh.material as THREE.MeshStandardMaterial;
          const isSel = id === selectedGearIdRef.current;
          const isHov = id === hoveredGearIdRef.current;
          mat.emissiveIntensity = isSel ? 1.15 : isHov ? 0.85 : 0.2;
          mat.color.setHex(isSel ? 0xdfc48d : isHov ? 0xe5b865 : 0x8c671b);
          const s = isSel ? 1.24 : isHov ? 1.12 : 1.0;
          entry.ringMesh.scale.set(s, s, s);
        });

        // 4. Smoothly damp scripted camera transition unless user grabs OrbitControls
        if (cameraAnimating) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 6.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 6.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 6.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 6.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 6.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 6.5, dt);

          if (
            camera.position.distanceTo(_camGoalPos) < 0.03 &&
            controls.target.distanceTo(_camGoalTarget) < 0.03
          ) {
            camera.position.copy(_camGoalPos);
            controls.target.copy(_camGoalTarget);
            cameraAnimating = false;
          } else {
            stillSettling = true;
          }
        }

        const controlsChanged = controls.update();
        if (controlsChanged) stillSettling = true;

        renderer.render(scene, camera);
        projectAnnotationPins();

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillSettling) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    sceneDriverRef.current = {
      requestRender,
      focusCamera: (pos, target) => {
        _camGoalPos.set(pos[0], pos[1], pos[2]);
        _camGoalTarget.set(target[0], target[1], target[2]);
        if (isSoftwareGl) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_camGoalTarget);
          cameraAnimating = false;
        } else {
          cameraAnimating = true;
        }
        requestRender();
      },
    };

    controls.addEventListener('start', () => {
      cameraAnimating = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    // Pointer picking (layer 1 hit proxies) with throttled hover
    _raycaster.layers.set(1);
    let lastHoverCheck = 0;
    let pointerDownXY = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moveDist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      if (moveDist > 6) return; // ignore orbit drags
      updatePointer(e);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.gearId as string | undefined;
        if (hitId) {
          setSelectedGearId(hitId);
          const found = TRENCH_GEAR_ANNOTATIONS.find((g) => g.id === hitId);
          if (found) {
            const offsets = computeTrenchLayerOffsets(explodeTargetRef.current);
            const framing = computeGearFocusFraming(found.anchorPos, offsets, found.stratumId);
            sceneDriverRef.current?.focusCamera(framing.cameraPos, framing.lookTarget);
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;
      updatePointer(e);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(interactables, false);
      const hitId = (hits[0]?.object.userData.gearId as string | undefined) ?? null;
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      if (hitId !== hoveredGearIdRef.current) {
        setHoveredGearId(hitId);
        requestRender();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    let lastW = initW;
    let lastH = initH;
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth || 880, 320);
      const h = Math.max(container.clientHeight || 620, 460);
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    // Keyboard shortcut H to collapse/expand bottom control dock
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        setControlsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // Initial render
    handleResize();
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      envTarget.dispose();
      soilTex.map.dispose();
      soilTex.bumpMap.dispose();
      timberTex.dispose();
      burlapTex.dispose();
      ironTex.map.dispose();
      ironTex.bumpMap.dispose();
      shadowDiscTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      sceneDriverRef.current = null;
    };
  }, []);

  // Re-trigger render when React UI controls change
  useEffect(() => {
    sceneDriverRef.current?.requestRender();
  }, [explodeFactor, visibleStrata, selectedGearId]);

  const handleSelectGear = useCallback(
    (gear: TrenchGearAnnotation) => {
      setSelectedGearId(gear.id);
      if (!visibleStrata[gear.stratumId]) {
        setVisibleStrata((prev) => ({ ...prev, [gear.stratumId]: true }));
      }
      const offsets = computeTrenchLayerOffsets(explodeFactor);
      const framing = computeGearFocusFraming(gear.anchorPos, offsets, gear.stratumId);
      sceneDriverRef.current?.focusCamera(framing.cameraPos, framing.lookTarget);
    },
    [explodeFactor, visibleStrata]
  );

  const handleSelectPreset = (preset: TrenchCameraPreset) => {
    setActivePresetId(preset.id);
    sceneDriverRef.current?.focusCamera(preset.position, preset.target);
  };

  const handleResetView = () => {
    setExplodeFactor(0);
    setVisibleStrata({ parapet: true, revetment: true, subsoil: true });
    const iso = TRENCH_CAMERA_PRESETS[0];
    setActivePresetId(iso.id);
    sceneDriverRef.current?.focusCamera(iso.position, iso.target);
  };

  const activeStratum = useMemo(
    () => TRENCH_STRATA.find((s) => s.id === selectedGear.stratumId) ?? TRENCH_STRATA[0],
    [selectedGear.stratumId]
  );

  return (
    <section
      id="trench-cutaway"
      aria-labelledby="trench-cutaway-heading"
      className="scroll-mt-24 bg-[#FAF9F7] border-t border-b border-[#0B0B0B] text-[#0B0B0B]"
      data-testid="trench-cross-section-viewer"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-14 space-y-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#0B0B0B]">
          <div className="max-w-3xl">
            <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
              Spatial Civil Engineering Diorama · Western Front 1916–1917
            </p>
            <h2
              id="trench-cutaway-heading"
              className="font-journal-display text-3xl sm:text-5xl text-[#0B0B0B] mt-2 leading-[1.04]"
            >
              Layered Trench Cross-Section &amp; Soldier Gear Study
            </h2>
            <p className="font-archival-serif text-[18px] text-[#3F3F3F] mt-2.5 leading-relaxed">
              Orbit across a 3D geological and timber cutaway of a forward fire trench. Separate the
              three stratigraphic tiers or click any numbered specimen marker inside the scene to
              inspect soldier equipment in position.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-journal-sans text-[11px] uppercase tracking-[0.14em] text-[#555555] tabular-nums">
            <span>3 Stratified Tiers</span>
            <span aria-hidden="true">·</span>
            <span>{TRENCH_GEAR_ANNOTATIONS.length} Field Equipment Specimens</span>
            <span aria-hidden="true">·</span>
            <span>Drag to Orbit</span>
          </div>
        </div>

        {/* Interactive 3D Viewport + Unobstructed Collapsible Bottom Control Dock */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 relative bg-[#EAE6DE] border border-[#0B0B0B] overflow-hidden h-[500px] sm:h-[660px]">
            {webglError ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#FFFFFF]">
                <Shield className="w-8 h-8 text-[#3D6EF2] mb-3" aria-hidden="true" />
                <p className="font-journal-display text-2xl text-[#0B0B0B]">Archival Specimen Mode Active</p>
                <p className="font-archival-serif text-[16px] text-[#444444] max-w-md mt-2">{webglError}</p>
              </div>
            ) : (
              <>
                <div
                  ref={canvasMountRef}
                  data-testid="trench-3d-canvas-container"
                  className="w-full h-full"
                />

                {/* Screen-projected clickable 3D specimen pins (positioned directly via GPU-friendly transform) */}
                <div
                  aria-label="3D equipment annotation markers"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  {TRENCH_GEAR_ANNOTATIONS.map((gear, index) => {
                    const isSelected = gear.id === selectedGearId;
                    const isHovered = gear.id === hoveredGearId;
                    return (
                      <button
                        key={gear.id}
                        ref={(el) => {
                          pinElsRef.current[gear.id] = el;
                        }}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => handleSelectGear(gear)}
                        aria-label={`Inspect ${gear.name} (${gear.code})`}
                        aria-pressed={isSelected}
                        data-gear-id={gear.id}
                        className={`pointer-events-auto absolute top-0 left-0 w-7 h-7 rounded-none flex items-center justify-center font-journal-sans text-[11px] font-semibold tabular-nums border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#0B0B0B] shadow-md z-20'
                            : isHovered
                            ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] shadow-sm z-10'
                            : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF]'
                        }`}
                      >
                        {index + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Top-Left Minimal Pure White Spec Header */}
                <div className="pointer-events-none absolute top-3.5 left-3.5 max-w-xs sm:max-w-sm bg-[#FFFFFF] text-[#0B0B0B] px-3.5 py-2.5 border border-[#0B0B0B] rounded-none shadow-[0_8px_24px_rgba(11,11,11,0.12)]">
                  <p className="font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    Sector Cutaway · {activeStratum.code}
                  </p>
                  <p className="font-journal-display text-lg sm:text-xl leading-snug mt-0.5 text-[#0B0B0B]">
                    {selectedGear.name}
                  </p>
                </div>

                {/* Collapsible Bottom Control Dock (pure white paper panel with obsidian hairlines) */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(94%,780px)] z-20 flex flex-col items-center">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setControlsCollapsed((prev) => !prev)}
                    aria-expanded={!controlsCollapsed}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] border-b-0 font-journal-sans text-[10px] uppercase tracking-[0.14em] font-semibold cursor-pointer hover:bg-[#FAF9F7] transition-colors"
                  >
                    {controlsCollapsed ? (
                      <>
                        <ChevronUp className="w-3 h-3 text-[#3D6EF2]" aria-hidden="true" />
                        <span>Show Trench Controls</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3 h-3 text-[#3D6EF2]" aria-hidden="true" />
                        <span>Hide Controls (H)</span>
                      </>
                    )}
                  </button>

                  {!controlsCollapsed && (
                    <div className="w-full bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-3 sm:p-3.5 space-y-2.5 shadow-[0_14px_34px_rgba(11,11,11,0.16)] rounded-none">
                      {/* Row 1: Camera Presets + Reset */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Trench camera angles">
                          {TRENCH_CAMERA_PRESETS.map((preset) => {
                            const active = preset.id === activePresetId;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() => handleSelectPreset(preset)}
                                className={`px-2.5 py-1 rounded-none font-journal-sans text-[10.5px] uppercase tracking-[0.1em] border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] font-semibold'
                                    : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/30 hover:border-[#0B0B0B]'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={handleResetView}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10.5px] uppercase tracking-[0.1em] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                      </div>

                      {/* Row 2: Exploded Strata Slider & Layer Visibility Toggles */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#0B0B0B]/15">
                        <label className="flex items-center gap-3 flex-1 min-w-[200px]">
                          <span className="inline-flex items-center gap-1.5 font-journal-sans text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold whitespace-nowrap">
                            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                            Exploded Strata
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={Math.round(explodeFactor * 100)}
                            onChange={(e) => setExplodeFactor(Number(e.target.value) / 100)}
                            aria-label="Separate trench geological strata"
                            className="flex-1 accent-[#3D6EF2] cursor-pointer"
                          />
                          <span className="font-journal-sans text-[11px] font-semibold tabular-nums w-10 text-right text-[#0B0B0B]">
                            {Math.round(explodeFactor * 100)}%
                          </span>
                        </label>

                        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Toggle trench layers">
                          {TRENCH_STRATA.map((st) => {
                            const visible = visibleStrata[st.id];
                            return (
                              <button
                                key={st.id}
                                type="button"
                                data-uiverse-raw="true"
                                onClick={() =>
                                  setVisibleStrata((prev) => ({ ...prev, [st.id]: !prev[st.id] }))
                                }
                                aria-pressed={visible}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.1em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                  visible
                                    ? 'bg-[#F6F8FC] text-[#0B0B0B] border-[#3D6EF2] font-medium'
                                    : 'bg-[#FFFFFF] text-[#777777] border-[#0B0B0B]/20 line-through'
                                }`}
                              >
                                {visible ? (
                                  <Eye className="w-3 h-3 text-[#3D6EF2]" aria-hidden="true" />
                                ) : (
                                  <EyeOff className="w-3 h-3" aria-hidden="true" />
                                )}
                                <span>
                                  {st.id === 'parapet'
                                    ? 'Parapet'
                                    : st.id === 'revetment'
                                    ? 'Revetment'
                                    : 'Subsoil'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Synchronized Side Archival Lectern (Pure White Paper Panel) */}
          <aside className="xl:col-span-4 xl:h-[660px] bg-[#FFFFFF] border border-[#0B0B0B] flex flex-col justify-between">
            <div className="flex-1 min-h-0 overflow-y-auto journal-scrollbar">
              {/* Specimen Selector Index */}
              <div className="p-4 border-b border-[#0B0B0B] bg-[#FAF9F7]">
                <p className="font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                  Clickable Equipment Index
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-1.5 mt-2.5">
                  {TRENCH_GEAR_ANNOTATIONS.map((gear, index) => {
                    const active = gear.id === selectedGearId;
                    return (
                      <button
                        key={gear.id}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => handleSelectGear(gear)}
                        className={`text-left px-3 py-2 rounded-none border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                          active
                            ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                            : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/20 hover:border-[#0B0B0B]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`font-journal-sans text-[11px] tabular-nums font-semibold shrink-0 ${
                              active ? 'text-[#8CB0FF]' : 'text-[#3D6EF2]'
                            }`}
                          >
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="font-journal-sans text-[12px] font-medium truncate">{gear.name}</span>
                        </span>
                        <span
                          className={`font-journal-sans text-[10.5px] tabular-nums shrink-0 ${
                            active ? 'text-[#FFFFFF]/75' : 'text-[#666666]'
                          }`}
                        >
                          {gear.year}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Specimen Curatorial Reading */}
              <div className="p-5 space-y-4">
                <div>
                  <p className="font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                    {selectedGear.code} · {selectedGear.category} · {selectedGear.year}
                  </p>
                  <h3 className="font-journal-display text-2xl sm:text-[26px] text-[#0B0B0B] mt-1 leading-[1.14]">
                    {selectedGear.name}
                  </h3>
                  <p className="font-journal-sans text-[11px] text-[#555555] mt-1">
                    Assigned Position: {selectedGear.soldierRole}
                  </p>
                </div>

                <p className="font-archival-serif text-[15.5px] text-[#222222] leading-[1.64]">
                  {selectedGear.summary}
                </p>

                <dl className="border-t border-b border-[#0B0B0B] divide-y divide-[#0B0B0B]/15 text-[11.5px] font-journal-sans">
                  <div className="py-2 flex justify-between gap-3">
                    <dt className="uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold text-[10px]">Stratum</dt>
                    <dd className="text-right text-[#0B0B0B] font-medium">{activeStratum.title}</dd>
                  </div>
                  <div className="py-2 flex justify-between gap-3">
                    <dt className="uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold text-[10px]">Materials</dt>
                    <dd className="text-right text-[#0B0B0B]">{selectedGear.materials}</dd>
                  </div>
                  <div className="py-2 flex justify-between gap-3">
                    <dt className="uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold text-[10px]">Dimensions</dt>
                    <dd className="text-right text-[#0B0B0B] tabular-nums">{selectedGear.dimensions}</dd>
                  </div>
                  <div className="py-2 flex justify-between gap-3">
                    <dt className="uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold text-[10px]">Mass</dt>
                    <dd className="text-right text-[#0B0B0B] tabular-nums">{selectedGear.weight}</dd>
                  </div>
                </dl>

                <div className="space-y-2.5 font-archival-serif text-[14.5px] text-[#333333] leading-relaxed">
                  <p>
                    <strong className="font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#0B0B0B]">Tactical Function:</strong>{' '}
                    {selectedGear.tacticalNote}
                  </p>
                  <p>
                    <strong className="font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#0B0B0B]">Engineering &amp; Preservation:</strong>{' '}
                    {selectedGear.conservationNote}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#0B0B0B] bg-[#FAF9F7] flex items-center justify-between gap-2">
              <span className="font-journal-sans text-[10px] text-[#555555] truncate tabular-nums">
                {selectedGear.archivalReference}
              </span>
              {selectedGear.linkedArtefactId && onInspectArtefactIn3D && (
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => onInspectArtefactIn3D(selectedGear.linkedArtefactId!)}
                  className="inline-flex items-center gap-1 font-journal-sans text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#3D6EF2] hover:text-[#0B0B0B] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <span>Inspect 360° Relic</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </aside>
        </div>

        {/* Three-Tier Stratigraphy Architectural Key Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-t border-l border-[#0B0B0B]">
          {TRENCH_STRATA.map((stratum) => {
            const visible = visibleStrata[stratum.id];
            const isSelectedStratum = selectedGear.stratumId === stratum.id;
            return (
              <article
                key={stratum.id}
                className={`p-5 border-r border-b border-[#0B0B0B] transition-colors ${
                  isSelectedStratum
                    ? 'bg-[#F6F8FC] text-[#0B0B0B]'
                    : 'bg-[#FFFFFF] text-[#0B0B0B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                    {stratum.code}
                  </span>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() =>
                      setVisibleStrata((prev) => ({ ...prev, [stratum.id]: !prev[stratum.id] }))
                    }
                    className="font-journal-sans text-[10px] uppercase tracking-[0.12em] underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 text-[#0B0B0B] hover:text-[#3D6EF2]"
                  >
                    {visible ? 'Hide Tier' : 'Show Tier'}
                  </button>
                </div>
                <h3 className="font-journal-display text-2xl mt-1.5 text-[#0B0B0B]">{stratum.title}</h3>
                <p className="font-journal-sans text-[11px] mt-1 tabular-nums text-[#3D6EF2] font-medium">
                  {stratum.depthRange}
                </p>
                <p className="font-archival-serif text-[14.5px] leading-relaxed mt-2.5 text-[#333333]">
                  {stratum.engineeringRole}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
