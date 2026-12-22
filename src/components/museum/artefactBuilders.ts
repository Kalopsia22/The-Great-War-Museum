import * as THREE from 'three';
import type { Model3DType } from '../../data/types';
import { computeForensicExplodeOffset } from '../../utils/museumProceduralGeometry';

let cachedSurfaceBumpTex: THREE.CanvasTexture | null = null;
const cachedMapTextures = new Map<number, THREE.CanvasTexture>();

function getSharedSurfaceBumpTexture(): THREE.CanvasTexture {
  if (cachedSurfaceBumpTex) return cachedSurfaceBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    let s = 4219;
    // Fine brushed metal & mineral micro-grain instead of blocky 2x2 noise
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x += 2) {
        s = (s * 16807) % 2147483647;
        const streak = 128 + ((s % 20) - 10);
        ctx.fillStyle = `rgb(${streak},${streak},${streak})`;
        ctx.fillRect(x, y, 2, 1);
      }
    }
    for (let i = 0; i < 650; i++) {
      s = (s * 16807) % 2147483647;
      const px = s % 256;
      s = (s * 16807) % 2147483647;
      const py = s % 256;
      const v = 120 + (s % 17);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(px, py, 8, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.userData.sharedCachedTexture = true;
  cachedSurfaceBumpTex = tex;
  return tex;
}

function createMapTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const key = Math.min(8, Math.max(1, maxAnisotropy));
  const existing = cachedMapTextures.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e4d8bf';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(72, 62, 46, 0.22)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(113, 60, 59, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, 190);
    ctx.bezierCurveTo(95, 140, 150, 110, 224, 64);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(86, 104, 117, 0.55)';
    ctx.lineWidth = 1.5;
    for (let r = 24; r <= 96; r += 24) {
      ctx.beginPath();
      ctx.ellipse(128, 128, r * 1.15, r * 0.72, 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = key;
  tex.userData.sharedCachedTexture = true;
  cachedMapTextures.set(key, tex);
  return tex;
}

export function createStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Luminous cream white honed marble plaster base
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#FCF9F5');
    grad.addColorStop(0.5, '#F8F2EC');
    grad.addColorStop(1, '#F3EAE4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic pearl & rose-quartz veining clouds
    let s = 1914;
    for (let i = 0; i < 65; i++) {
      s = (s * 48271) % 2147483647;
      const x = s % 512;
      s = (s * 48271) % 2147483647;
      const y = s % 512;
      const rad = 36 + (s % 72);
      const rg = ctx.createRadialGradient(x, y, 2, x, y, rad);
      const light = i % 2 === 0;
      rg.addColorStop(0, light ? 'rgba(255, 253, 250, 0.16)' : 'rgba(222, 188, 182, 0.10)');
      rg.addColorStop(1, 'rgba(248, 242, 236, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate pale blush marble mineral veins
    ctx.strokeStyle = 'rgba(205, 162, 156, 0.16)';
    ctx.lineWidth = 1.4;
    for (let v = 0; v < 6; v++) {
      ctx.beginPath();
      ctx.moveTo(0, v * 86 + 22);
      ctx.bezierCurveTo(160, v * 86 + 52, 340, v * 86 - 14, 512, v * 86 + 30);
      ctx.stroke();
    }

    for (let i = 0; i < 1200; i++) {
      s = (s * 48271) % 2147483647;
      const x = s % 512;
      s = (s * 48271) % 2147483647;
      const y = s % 512;
      const tone = 236 + (s % 16);
      ctx.fillStyle = `rgba(${tone}, ${tone - 5}, ${tone - 8}, 0.14)`;
      ctx.fillRect(x, y, 2, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPinkMarbleTexture(
  baseHex: string,
  veinHex: string,
  blushAccentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#FCF8F5');
    grad.addColorStop(0.45, baseHex);
    grad.addColorStop(1, blushAccentHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    let s = 2026;
    for (let i = 0; i < 55; i++) {
      s = (s * 48271) % 2147483647;
      const x = s % 512;
      s = (s * 48271) % 2147483647;
      const y = s % 512;
      const rad = 40 + (s % 80);
      const rg = ctx.createRadialGradient(x, y, 4, x, y, rad);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(255, 250, 248, 0.18)' : 'rgba(224, 178, 172, 0.13)');
      rg.addColorStop(1, 'rgba(244, 224, 220, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Organic diagonal rose-quartz marble veining
    ctx.strokeStyle = veinHex;
    ctx.lineWidth = 1.6;
    for (let v = 0; v < 9; v++) {
      ctx.beginPath();
      const y0 = v * 58 + 10;
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(140, y0 + ((v % 2 === 0 ? 1 : -1) * 38), 320, y0 + ((v % 3 === 0 ? -1 : 1) * 26), 512, y0 + 18);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 252, 249, 0.35)';
    ctx.lineWidth = 1.0;
    for (let v = 0; v < 6; v++) {
      ctx.beginPath();
      const y0 = v * 84 + 34;
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(180, y0 - 24, 360, y0 + 30, 512, y0 - 8);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDarkMarbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#152236';
    ctx.fillRect(0, 0, 256, 256);
    let s = 1945;
    for (let i = 0; i < 650; i++) {
      s = (s * 48271) % 2147483647;
      const x = s % 256;
      s = (s * 48271) % 2147483647;
      const y = s % 256;
      const tone = 24 + (s % 22);
      ctx.fillStyle = `rgba(${tone}, ${tone + 10}, ${tone + 26}, 0.45)`;
      ctx.fillRect(x, y, 5, 3);
    }
    ctx.strokeStyle = 'rgba(216, 177, 84, 0.22)';
    ctx.lineWidth = 1.1;
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      ctx.moveTo(0, v * 52 + 12);
      ctx.bezierCurveTo(85, v * 52 + 34, 175, v * 52 - 12, 256, v * 52 + 24);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTerracottaEarthTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createPinkMarbleTexture('#EED8D4', 'rgba(192, 138, 132, 0.28)', '#E3C3BD', maxAnisotropy);
}

export function createBaobabBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#91634A';
    ctx.fillRect(0, 0, 256, 512);
    let s = 1789;
    for (let i = 0; i < 160; i++) {
      s = (s * 48271) % 2147483647;
      const x = s % 256;
      const w = 2 + (s % 6);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(62, 35, 22, 0.28)' : 'rgba(218, 178, 146, 0.18)';
      ctx.fillRect(x, 0, w, 512);
    }
    for (let y = 0; y < 512; y += 8) {
      s = (s * 48271) % 2147483647;
      ctx.fillStyle = 'rgba(48, 26, 16, 0.14)';
      ctx.fillRect(s % 180, y, 40 + (s % 80), 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createArchitecturalBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    let s = 31415;
    for (let y = 0; y < 256; y += 4) {
      s = (s * 48271) % 2147483647;
      const shade = 116 + (s % 24);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 2);
    }
    for (let i = 0; i < 2400; i++) {
      s = (s * 48271) % 2147483647;
      const x = s % 256;
      s = (s * 48271) % 2147483647;
      const y = s % 256;
      const v = 90 + (s % 76);
      ctx.fillStyle = `rgba(${v},${v},${v},0.42)`;
      ctx.fillRect(x, y, 3, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  // Keep linear color space (NoColorSpace) for bump relief maps
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

import type { ForensicEvidenceTier, ForensicLayerFilter } from '../../data/featuredExhibition';

function tagEvidence<T extends THREE.Object3D>(
  obj: T,
  tier: ForensicEvidenceTier
): T {
  obj.traverse((node) => {
    node.userData.evidenceTier = tier;
    if (node instanceof THREE.Mesh && node.material && !Array.isArray(node.material)) {
      const m = node.material as THREE.MeshStandardMaterial;
      node.userData.baseColorHex = m.color ? m.color.getHex() : 0xffffff;
      node.userData.baseOpacity = m.opacity ?? 1;
      node.userData.baseTransparent = Boolean(m.transparent);
      node.userData.baseWireframe = Boolean(m.wireframe);
      node.userData.baseEmissiveHex = m.emissive ? m.emissive.getHex() : 0x000000;
      node.userData.baseEmissiveIntensity = m.emissiveIntensity ?? 0;
    }
  });
  return obj;
}

export function applyForensicEvidenceFilter(
  group: THREE.Group,
  mode: ForensicLayerFilter,
  globalWireframe: boolean,
  explodeSpread = 0
): void {
  group.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const tier = (node.userData.evidenceTier as ForensicEvidenceTier | undefined) ?? 'original';
    const revealExplodedGhost = mode === 'all' && !globalWireframe && tier === 'cgi' && explodeSpread > 0.05;
    node.visible = !(mode === 'all' && !globalWireframe && tier === 'cgi' && !revealExplodedGhost);
    if (!node.visible) return;

    const mats = Array.isArray(node.material) ? node.material : [node.material];

    mats.forEach((raw) => {
      const m = raw as THREE.MeshStandardMaterial;
      if (!m || !('color' in m)) return;

      const baseColor = (node.userData.baseColorHex as number | undefined) ?? m.color.getHex();
      const baseOpacity = (node.userData.baseOpacity as number | undefined) ?? 1;
      const baseTransparent = (node.userData.baseTransparent as boolean | undefined) ?? false;
      const baseEmissive = (node.userData.baseEmissiveHex as number | undefined) ?? 0x000000;
      const baseEmissiveInt = (node.userData.baseEmissiveIntensity as number | undefined) ?? 0;

      if (globalWireframe) {
        m.wireframe = true;
        m.transparent = tier === 'cgi';
        m.opacity = tier === 'cgi' ? 0.55 : 1;
        m.needsUpdate = true;
        return;
      }

      if (revealExplodedGhost) {
        m.color.setHex(0x70c7ff);
        m.emissive?.setHex(0x46aef5);
        m.emissiveIntensity = 0.55;
        m.wireframe = true;
        m.transparent = true;
        m.opacity = Math.min(0.42, 0.12 + explodeSpread * 0.3);
        m.depthWrite = false;
      } else if (mode === 'all') {
        m.color.setHex(baseColor);
        m.emissive?.setHex(baseEmissive);
        m.emissiveIntensity = baseEmissiveInt;
        m.wireframe = false;
        m.transparent = baseTransparent;
        m.opacity = baseOpacity;
        m.depthWrite = !baseTransparent;
      } else if (mode === 'original') {
        if (tier === 'original') {
          m.color.setHex(baseColor);
          m.emissive?.setHex(0xd8b154);
          m.emissiveIntensity = 0.14;
          m.wireframe = false;
          m.transparent = false;
          m.opacity = 1;
          m.depthWrite = true;
        } else {
          m.color.setHex(baseColor);
          m.emissive?.setHex(0x000000);
          m.emissiveIntensity = 0;
          m.wireframe = true;
          m.transparent = true;
          m.opacity = 0.08;
          m.depthWrite = false;
        }
      } else if (mode === 'restored') {
        if (tier === 'restored') {
          m.color.setHex(0x4cb89d);
          m.emissive?.setHex(0x2f9b80);
          m.emissiveIntensity = 0.35;
          m.wireframe = false;
          m.transparent = false;
          m.opacity = 1;
          m.depthWrite = true;
        } else {
          m.color.setHex(baseColor);
          m.emissive?.setHex(0x000000);
          m.emissiveIntensity = 0;
          m.wireframe = tier === 'cgi';
          m.transparent = true;
          m.opacity = 0.15;
          m.depthWrite = false;
        }
      } else {
        // mode === 'cgi' (highlight unknown / illustrative hypotheses)
        if (tier === 'cgi') {
          m.color.setHex(0x70c7ff);
          m.emissive?.setHex(0x46aef5);
          m.emissiveIntensity = 0.75;
          m.wireframe = true;
          m.transparent = true;
          m.opacity = 0.85;
          m.depthWrite = false;
        } else {
          m.color.setHex(baseColor);
          m.emissive?.setHex(0x000000);
          m.emissiveIntensity = 0;
          m.wireframe = false;
          m.transparent = true;
          m.opacity = 0.16;
          m.depthWrite = false;
        }
      }
      m.needsUpdate = true;
    });
  });
}

export function buildCompositeArtefact(
  type: Model3DType,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();
  const bumpTex = getSharedSurfaceBumpTexture();

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb59862,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.28,
    clearcoatRoughness: 0.22,
    bumpMap: bumpTex,
    bumpScale: 0.003,
  });
  const darkSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b3f3c,
    metalness: 0.82,
    roughness: 0.34,
    clearcoat: 0.16,
    bumpMap: bumpTex,
    bumpScale: 0.009,
  });
  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2744d,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.24,
    bumpMap: bumpTex,
    bumpScale: 0.004,
  });
  const oliveMat = new THREE.MeshStandardMaterial({
    color: 0x5c644e,
    metalness: 0.1,
    roughness: 0.86,
    bumpMap: bumpTex,
    bumpScale: 0.024,
  });
  const oliveSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x545d48,
    metalness: 0.58,
    roughness: 0.42,
    clearcoat: 0.18,
    clearcoatRoughness: 0.36,
    bumpMap: bumpTex,
    bumpScale: 0.014,
  });
  const woodMat = new THREE.MeshPhysicalMaterial({
    color: 0x543c29,
    metalness: 0.04,
    roughness: 0.58,
    clearcoat: 0.32,
    clearcoatRoughness: 0.28,
    bumpMap: bumpTex,
    bumpScale: 0.016,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x4b3527,
    metalness: 0.04,
    roughness: 0.68,
    bumpMap: bumpTex,
    bumpScale: 0.012,
  });
  const mirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8e0e6,
    metalness: 0.96,
    roughness: 0.06,
    clearcoat: 0.6,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4eaf0,
    metalness: 0.12,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.72,
    ior: 1.5,
  });
  const creamDiscMat = new THREE.MeshStandardMaterial({
    color: 0xf7efe4,
    metalness: 0.04,
    roughness: 0.34,
  });
  const makeCgiMat = () =>
    new THREE.MeshStandardMaterial({
      color: 0x6ec3f8,
      emissive: 0x469fe0,
      emissiveIntensity: 0.42,
      wireframe: true,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });

  if (type === 'brodie_helmet') {
    const points = [
      new THREE.Vector2(0.0, 0.36),
      new THREE.Vector2(0.16, 0.35),
      new THREE.Vector2(0.32, 0.28),
      new THREE.Vector2(0.41, 0.14),
      new THREE.Vector2(0.45, 0.07),
      new THREE.Vector2(0.62, 0.03),
      new THREE.Vector2(0.64, 0.015),
      new THREE.Vector2(0.61, 0.0),
      new THREE.Vector2(0.42, 0.05),
      new THREE.Vector2(0.36, 0.16),
      new THREE.Vector2(0.18, 0.31),
      new THREE.Vector2(0.0, 0.32),
    ];
    const shell = tagEvidence(new THREE.Mesh(new THREE.LatheGeometry(points, 40), oliveMat.clone()), 'original');
    shell.position.y = 0.06;
    group.add(shell);

    const rim = tagEvidence(
      new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.014, 10, 48), darkSteelMat.clone()),
      'original'
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.075;
    group.add(rim);

    const crownRivet = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.016, 16), brassMat.clone()),
      'original'
    );
    crownRivet.position.y = 0.422;
    group.add(crownRivet);

    // Restored liner & chinstrap
    const linerBand = tagEvidence(
      new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 10, 32), leatherMat.clone()),
      'restored'
    );
    linerBand.rotation.x = Math.PI / 2;
    linerBand.position.y = 0.07;
    group.add(linerBand);

    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.37, 0.08, 0),
      new THREE.Vector3(-0.22, 0.02, 0.25),
      new THREE.Vector3(0, 0.012, 0.34),
      new THREE.Vector3(0.22, 0.02, 0.25),
      new THREE.Vector3(0.37, 0.08, 0),
    ]);
    const strap = tagEvidence(
      new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 24, 0.015, 8, false), leatherMat.clone()),
      'restored'
    );
    group.add(strap);

    const stand = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.05, 28), brassMat.clone()),
      'restored'
    );
    stand.position.y = 0.025;
    group.add(stand);

    // Unknown / Illustrative CGI: Lost Hessian burlap cover & unit flash badge outline
    const ghostShroud = tagEvidence(
      new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44), makeCgiMat()),
      'cgi'
    );
    ghostShroud.position.y = 0.07;
    group.add(ghostShroud);

    const ghostFlash = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.012), makeCgiMat()),
      'cgi'
    );
    ghostFlash.position.set(0, 0.27, 0.36);
    ghostFlash.rotation.x = -0.5;
    group.add(ghostFlash);
  } else if (type === 'enigma_cipher') {
    const body = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.74), woodMat.clone()), 'original');
    body.position.y = 0.12;
    group.add(body);

    const cornerGeo = new THREE.BoxGeometry(0.06, 0.25, 0.06);
    for (const sx of [-0.45, 0.45]) {
      for (const sz of [-0.36, 0.36]) {
        const corner = tagEvidence(new THREE.Mesh(cornerGeo, brassMat.clone()), 'original');
        corner.position.set(sx, 0.125, sz);
        group.add(corner);
      }
    }

    const deck = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.03, 0.64), darkSteelMat.clone()), 'original');
    deck.position.y = 0.245;
    group.add(deck);

    const rotorGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.045, 24);
    for (let i = 0; i < 3; i++) {
      const rotor = tagEvidence(new THREE.Mesh(rotorGeo, brassMat.clone()), 'original');
      rotor.rotation.z = Math.PI / 2;
      rotor.position.set(-0.18 + i * 0.14, 0.29, -0.17);
      group.add(rotor);

      const core = tagEvidence(
        new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.052, 16), darkSteelMat.clone()),
        'restored'
      );
      core.rotation.z = Math.PI / 2;
      core.position.set(-0.18 + i * 0.14, 0.29, -0.17);
      group.add(core);
    }

    const keyGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.035, 12);
    const keyInst = tagEvidence(new THREE.InstancedMesh(keyGeo, brassMat.clone(), 26), 'original');
    const lampGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xe7decb,
      emissive: 0xa18a5c,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    const lampInst = tagEvidence(new THREE.InstancedMesh(lampGeo, lampMat, 26), 'restored');
    const dummy = new THREE.Object3D();
    let idx = 0;
    const rows = [9, 8, 9];
    rows.forEach((count, r) => {
      for (let c = 0; c < count; c++) {
        const x = (c - (count - 1) / 2) * 0.075;
        dummy.position.set(x, 0.275, 0.14 + r * 0.07);
        dummy.updateMatrix();
        keyInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, 0.264, -0.02 + r * 0.048);
        dummy.updateMatrix();
        lampInst.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    });
    keyInst.computeBoundingSphere();
    lampInst.computeBoundingSphere();
    group.add(keyInst, lampInst);

    const plugBar = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.03), darkSteelMat.clone()),
      'original'
    );
    plugBar.position.set(0, 0.09, 0.375);
    group.add(plugBar);

    // Illustrative CGI: Hypothetical U-boat gimbal cradle & external naval 4th rotor shroud
    const ghostFourthRotor = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 18), makeCgiMat()),
      'cgi'
    );
    ghostFourthRotor.rotation.z = Math.PI / 2;
    ghostFourthRotor.position.set(0.24, 0.29, -0.17);
    group.add(ghostFourthRotor);

    const ghostCradle = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.26, 0.84), makeCgiMat()),
      'cgi'
    );
    ghostCradle.position.y = 0.12;
    group.add(ghostCradle);
  } else if (type === 'trench_periscope') {
    const base = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.04, 24), darkSteelMat.clone()),
      'restored'
    );
    base.position.y = 0.02;
    group.add(base);

    const handlePts = [
      new THREE.Vector2(0.0, 0.04),
      new THREE.Vector2(0.042, 0.06),
      new THREE.Vector2(0.052, 0.16),
      new THREE.Vector2(0.038, 0.28),
      new THREE.Vector2(0.044, 0.32),
    ];
    const handle = tagEvidence(new THREE.Mesh(new THREE.LatheGeometry(handlePts, 20), woodMat.clone()), 'restored');
    group.add(handle);

    const shaft = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.86, 0.11), darkSteelMat.clone()), 'original');
    shaft.position.y = 0.74;
    group.add(shaft);

    for (const cy of [0.36, 0.74, 1.1]) {
      const collar = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.13), brassMat.clone()), 'original');
      collar.position.y = cy;
      group.add(collar);
    }

    const upperHood = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.18), oliveMat.clone()), 'original');
    upperHood.position.set(0, 1.18, 0.03);
    group.add(upperHood);

    const upperMirror = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.012), mirrorMat.clone()), 'original');
    upperMirror.position.set(0, 1.17, 0.02);
    upperMirror.rotation.x = Math.PI / 4;
    group.add(upperMirror);

    const lowerHood = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.16), oliveMat.clone()), 'original');
    lowerHood.position.set(0, 0.36, -0.025);
    group.add(lowerHood);

    const eyepiece = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 20), brassMat.clone()),
      'original'
    );
    eyepiece.rotation.x = Math.PI / 2;
    eyepiece.position.set(0, 0.36, -0.11);
    group.add(eyepiece);

    // Illustrative CGI: Lost upper glare baffle & clamp pin
    const ghostBaffle = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.24), makeCgiMat()),
      'cgi'
    );
    ghostBaffle.position.set(0, 1.24, 0.14);
    group.add(ghostBaffle);
  } else if (type === 'mark_iv_tank') {
    const shape = new THREE.Shape();
    shape.moveTo(-0.56, 0.04);
    shape.lineTo(0.44, 0.04);
    shape.lineTo(0.64, 0.22);
    shape.lineTo(0.56, 0.38);
    shape.lineTo(0.15, 0.44);
    shape.lineTo(-0.46, 0.34);
    shape.lineTo(-0.62, 0.18);
    shape.closePath();

    const hullGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.46,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    hullGeo.translate(0, 0, -0.23);
    const hull = tagEvidence(new THREE.Mesh(hullGeo, oliveMat.clone()), 'original');
    group.add(hull);

    const trackGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    for (const tz of [-0.34, 0.22]) {
      const track = tagEvidence(new THREE.Mesh(trackGeo, darkSteelMat.clone()), 'original');
      track.position.z = tz;
      group.add(track);
    }

    for (const side of [-1, 1]) {
      const sponson = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.16), oliveMat.clone()), 'original');
      sponson.position.set(0.08, 0.23, side * 0.38);
      group.add(sponson);

      const barrel = tagEvidence(
        new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.36, 12), brassMat.clone()),
        'original'
      );
      barrel.rotation.z = -Math.PI / 2;
      barrel.position.set(0.34, 0.24, side * 0.4);
      group.add(barrel);
    }

    const cupola = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.28), darkSteelMat.clone()),
      'original'
    );
    cupola.position.set(0.18, 0.46, 0);
    group.add(cupola);

    const beam = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.68), woodMat.clone()), 'restored');
    beam.position.set(-0.34, 0.39, 0);
    group.add(beam);

    // Illustrative CGI: Lost brushwood fascine bundle & rear steering carriage
    const ghostFascine = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.68, 12), makeCgiMat()),
      'cgi'
    );
    ghostFascine.rotation.x = Math.PI / 2;
    ghostFascine.position.set(0.38, 0.48, 0);
    group.add(ghostFascine);
  } else if (type === 'spitfire_wing') {
    const base = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.04, 28), darkSteelMat.clone()),
      'restored'
    );
    base.position.y = 0.02;
    group.add(base);
    const stem = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.34, 16), brassMat.clone()),
      'restored'
    );
    stem.position.y = 0.19;
    group.add(stem);

    const airframe = new THREE.Group();
    airframe.position.y = 0.38;
    airframe.rotation.x = -0.1;

    const fusePts = [
      new THREE.Vector2(0.0, 0.56),
      new THREE.Vector2(0.055, 0.48),
      new THREE.Vector2(0.082, 0.26),
      new THREE.Vector2(0.085, 0.0),
      new THREE.Vector2(0.068, -0.28),
      new THREE.Vector2(0.032, -0.58),
      new THREE.Vector2(0.0, -0.62),
    ];
    const aluMat = new THREE.MeshStandardMaterial({
      color: 0x8f9694,
      metalness: 0.72,
      roughness: 0.3,
    });
    const fuselage = tagEvidence(new THREE.Mesh(new THREE.LatheGeometry(fusePts, 24), aluMat.clone()), 'original');
    fuselage.rotation.x = Math.PI / 2;
    airframe.add(fuselage);

    const wingShape = new THREE.Shape();
    wingShape.absellipse(0, 0, 0.72, 0.19, 0, Math.PI * 2, false, 0);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    wingGeo.rotateX(Math.PI / 2);
    const wing = tagEvidence(new THREE.Mesh(wingGeo, oliveMat.clone()), 'original');
    wing.position.set(0, -0.01, 0.09);
    airframe.add(wing);

    const tailShape = new THREE.Shape();
    tailShape.absellipse(0, 0, 0.24, 0.075, 0, Math.PI * 2, false, 0);
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.014, bevelEnabled: false });
    tailGeo.rotateX(Math.PI / 2);
    const tail = tagEvidence(new THREE.Mesh(tailGeo, aluMat.clone()), 'original');
    tail.position.set(0, 0.02, -0.5);
    airframe.add(tail);

    const fin = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.14), oliveMat.clone()), 'original');
    fin.position.set(0, 0.1, -0.52);
    airframe.add(fin);

    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x2a3942,
      metalness: 0.25,
      roughness: 0.1,
    });
    const canopy = tagEvidence(new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), canopyMat), 'restored');
    canopy.scale.set(0.82, 0.75, 1.9);
    canopy.position.set(0, 0.075, -0.05);
    airframe.add(canopy);

    for (let b = 0; b < 3; b++) {
      const blade = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.18, 0.008), darkSteelMat.clone()), 'original');
      const angle = (b * Math.PI * 2) / 3;
      blade.position.set(Math.sin(angle) * 0.09, Math.cos(angle) * 0.09, 0.56);
      blade.rotation.z = -angle;
      airframe.add(blade);
    }

    // Illustrative CGI: Prop-wash disk & aerodynamic vortex arc
    const ghostPropDisk = tagEvidence(
      new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.008, 8, 28), makeCgiMat()),
      'cgi'
    );
    ghostPropDisk.position.set(0, 0, 0.56);
    airframe.add(ghostPropDisk);

    group.add(airframe);
  } else if (type === 'naval_sextant') {
    const base = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.04, 24), darkSteelMat.clone()),
      'restored'
    );
    base.position.y = 0.02;
    group.add(base);

    const sextant = new THREE.Group();
    sextant.position.y = 0.44;

    const arc = tagEvidence(
      new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 12, 36, Math.PI / 2.6), brassMat.clone()),
      'original'
    );
    arc.rotation.z = -Math.PI * 0.7;
    sextant.add(arc);

    for (const a of [-0.65, 0.0, 0.65]) {
      const strut = tagEvidence(
        new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.44, 0.022), darkSteelMat.clone()),
        'original'
      );
      strut.position.set(Math.sin(a) * 0.2, -Math.cos(a) * 0.2, 0);
      strut.rotation.z = a;
      sextant.add(strut);
    }

    const indexArm = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.48, 0.018), brassMat.clone()),
      'original'
    );
    indexArm.position.set(0.06, -0.18, 0.022);
    indexArm.rotation.z = 0.24;
    sextant.add(indexArm);

    const indexMirror = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.014), mirrorMat.clone()),
      'original'
    );
    indexMirror.position.set(0, 0.03, 0.038);
    sextant.add(indexMirror);

    const scope = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.34, 18), brassMat.clone()),
      'original'
    );
    scope.rotation.z = Math.PI / 2.2;
    scope.position.set(-0.14, -0.12, 0.055);
    sextant.add(scope);

    const grip = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.22, 16), woodMat.clone()),
      'restored'
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.14, -0.22, -0.1);
    sextant.add(grip);

    // Illustrative CGI: Lost quick-release gimbal mount
    const ghostGimbal = tagEvidence(
      new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.014, 8, 28), makeCgiMat()),
      'cgi'
    );
    ghostGimbal.position.set(0, -0.16, 0);
    sextant.add(ghostGimbal);

    group.add(sextant);
  } else if (type === 'field_howitzer_shell') {
    const casingPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.20, 0.045),
      new THREE.Vector2(0.165, 0.055),
      new THREE.Vector2(0.152, 0.56),
      new THREE.Vector2(0.132, 0.68),
      new THREE.Vector2(0.0, 0.68),
    ];
    const casing = tagEvidence(new THREE.Mesh(new THREE.LatheGeometry(casingPts, 28), brassMat.clone()), 'original');
    group.add(casing);

    const drivingBand = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.06, 26), copperMat.clone()),
      'original'
    );
    drivingBand.position.y = 0.72;
    group.add(drivingBand);

    const projectilePts = [
      new THREE.Vector2(0.0, 0.68),
      new THREE.Vector2(0.156, 0.68),
      new THREE.Vector2(0.156, 0.92),
      new THREE.Vector2(0.115, 1.12),
      new THREE.Vector2(0.055, 1.24),
      new THREE.Vector2(0.0, 1.26),
    ];
    const projectile = tagEvidence(
      new THREE.Mesh(new THREE.LatheGeometry(projectilePts, 26), darkSteelMat.clone()),
      'original'
    );
    group.add(projectile);

    const fuzeRing = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.09, 20), brassMat.clone()),
      'restored'
    );
    fuzeRing.position.y = 1.21;
    group.add(fuzeRing);

    const ghostCap = tagEvidence(
      new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.17, 16), makeCgiMat()),
      'cgi'
    );
    ghostCap.position.y = 1.33;
    group.add(ghostCap);
  } else if (type === 'gallipoli_signal_heliograph') {
    const crown = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.08, 18), woodMat.clone()),
      'restored'
    );
    crown.position.y = 0.08;
    group.add(crown);

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const leg = tagEvidence(
        new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.34, 10), woodMat.clone()),
        'restored'
      );
      leg.position.set(Math.cos(a) * 0.14, 0.02, Math.sin(a) * 0.14);
      leg.rotation.z = Math.cos(a) * 0.42;
      leg.rotation.x = -Math.sin(a) * 0.42;
      group.add(leg);
    }

    const crossbar = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.048, 0.065), brassMat.clone()),
      'original'
    );
    crossbar.position.y = 0.24;
    group.add(crossbar);

    const yoke = tagEvidence(
      new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 10, 24, Math.PI), brassMat.clone()),
      'original'
    );
    yoke.position.set(-0.14, 0.52, 0);
    yoke.rotation.z = Math.PI;
    group.add(yoke);

    const mirrorHousing = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.036, 26), brassMat.clone()),
      'original'
    );
    mirrorHousing.position.set(-0.14, 0.56, 0);
    mirrorHousing.rotation.x = Math.PI / 2 - 0.18;
    group.add(mirrorHousing);

    const mirrorFace = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.04, 24), mirrorMat.clone()),
      'restored'
    );
    mirrorFace.position.set(-0.14, 0.56, 0.004);
    mirrorFace.rotation.x = Math.PI / 2 - 0.18;
    group.add(mirrorFace);

    const duplexMirror = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), mirrorMat.clone()),
      'restored'
    );
    duplexMirror.position.set(0.24, 0.46, 0.08);
    duplexMirror.rotation.set(Math.PI / 2, 0, -0.35);
    group.add(duplexMirror);

    const ghostVane = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.025), makeCgiMat()),
      'cgi'
    );
    ghostVane.position.set(0.24, 0.66, 0.24);
    group.add(ghostVane);
  } else if (type === 'chain_home_radar') {
    const rack = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.42), darkSteelMat.clone()),
      'original'
    );
    rack.position.y = 0.34;
    group.add(rack);

    const crtMat = new THREE.MeshStandardMaterial({
      color: 0x3b6e58,
      emissive: 0x2c6e50,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.12,
    });
    for (const xPos of [-0.17, 0.17]) {
      const bezel = tagEvidence(
        new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 10, 22), brassMat.clone()),
        'original'
      );
      bezel.position.set(xPos, 0.44, 0.215);
      group.add(bezel);

      const crt = tagEvidence(
        new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.025, 20), crtMat.clone()),
        'restored'
      );
      crt.rotation.x = Math.PI / 2;
      crt.position.set(xPos, 0.44, 0.21);
      group.add(crt);
    }

    for (let k = 0; k < 3; k++) {
      const dial = tagEvidence(
        new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.03, 14), brassMat.clone()),
        'restored'
      );
      dial.rotation.x = Math.PI / 2;
      dial.position.set(-0.18 + k * 0.18, 0.18, 0.22);
      group.add(dial);
    }

    const mast = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.56, 12), darkSteelMat.clone()),
      'original'
    );
    mast.position.set(0, 0.92, -0.06);
    group.add(mast);

    for (const yBar of [0.88, 1.08]) {
      const dipole = tagEvidence(
        new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.022, 0.022), copperMat.clone()),
        'original'
      );
      dipole.position.set(0, yBar, -0.06);
      group.add(dipole);
    }

    const ghostLattice = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.58, 6, 1, true), makeCgiMat()),
      'cgi'
    );
    ghostLattice.position.set(0, 0.94, -0.06);
    group.add(ghostLattice);
  } else if (type === 'stalingrad_field_mortar') {
    const baseplate = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.06, 8), darkSteelMat.clone()),
      'original'
    );
    baseplate.position.set(0, 0.03, -0.18);
    group.add(baseplate);

    const barrel = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.96, 20), oliveSteelMat.clone()),
      'original'
    );
    barrel.position.set(0, 0.48, 0.05);
    barrel.rotation.x = 0.52;
    group.add(barrel);

    const collar = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.08, 16), brassMat.clone()),
      'restored'
    );
    collar.position.set(0, 0.52, 0.075);
    collar.rotation.x = 0.52;
    group.add(collar);

    for (const side of [-1, 1]) {
      const leg = tagEvidence(
        new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.56, 10), darkSteelMat.clone()),
        'original'
      );
      leg.position.set(side * 0.16, 0.28, 0.2);
      leg.rotation.z = side * 0.38;
      group.add(leg);
    }

    const clinometer = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.06), brassMat.clone()),
      'restored'
    );
    clinometer.position.set(0.11, 0.56, 0.12);
    group.add(clinometer);

    const ghostSight = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 12), makeCgiMat()),
      'cgi'
    );
    ghostSight.position.set(0.15, 0.64, 0.14);
    ghostSight.rotation.x = 0.52;
    group.add(ghostSight);
  } else if (type === 'normandy_landing_craft') {
    const hull = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 1.04), woodMat.clone()),
      'original'
    );
    hull.position.set(0, 0.16, 0);
    group.add(hull);

    for (const side of [-1, 1]) {
      const gunwale = tagEvidence(
        new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.11, 1.06), oliveSteelMat.clone()),
        'original'
      );
      gunwale.position.set(side * 0.23, 0.32, 0);
      group.add(gunwale);
    }

    const sternDeck = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.32), oliveSteelMat.clone()),
      'original'
    );
    sternDeck.position.set(0, 0.34, -0.35);
    group.add(sternDeck);

    const bowRamp = tagEvidence(
      new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.045), darkSteelMat.clone()),
      'restored'
    );
    bowRamp.position.set(0, 0.19, 0.58);
    bowRamp.rotation.x = 0.92;
    group.add(bowRamp);

    const helmWheel = tagEvidence(
      new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 16), brassMat.clone()),
      'original'
    );
    helmWheel.position.set(0, 0.48, -0.22);
    group.add(helmWheel);

    const prop = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), brassMat.clone()),
      'restored'
    );
    prop.rotation.x = Math.PI / 2;
    prop.position.set(0, 0.08, -0.54);
    group.add(prop);

    const ghostHedgehog = tagEvidence(
      new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), makeCgiMat()),
      'cgi'
    );
    ghostHedgehog.position.set(0.28, 0.14, 0.64);
    group.add(ghostHedgehog);
  } else if (type === 'field_telephone') {
    const caseBox = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.4), woodMat.clone()), 'original');
    caseBox.position.set(0, 0.2, 0);
    group.add(caseBox);

    const panel = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.34), darkSteelMat.clone()), 'original');
    panel.position.set(0, 0.4, 0);
    group.add(panel);

    for (const bx of [-0.17, 0, 0.17]) {
      const post = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.06, 12), brassMat.clone()), 'restored');
      post.position.set(bx, 0.44, -0.11);
      group.add(post);
    }

    const bell = tagEvidence(new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), brassMat.clone()), 'original');
    bell.position.set(-0.14, 0.42, 0.06);
    group.add(bell);

    const cradle = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 10), darkSteelMat.clone()), 'original');
    cradle.rotation.z = Math.PI / 2;
    cradle.position.set(0.04, 0.5, 0.05);
    group.add(cradle);

    for (const side of [-1, 1]) {
      const ear = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.06, 16), brassMat.clone()), 'restored');
      ear.rotation.z = side * (Math.PI / 2);
      ear.position.set(0.04 + side * 0.22, 0.5, 0.05);
      group.add(ear);
    }

    const crank = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), brassMat.clone()), 'original');
    crank.position.set(0.31, 0.24, 0);
    group.add(crank);

    const ghostWire = tagEvidence(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 22, Math.PI * 1.4), makeCgiMat()), 'cgi');
    ghostWire.position.set(0, 0.44, 0.26);
    ghostWire.rotation.x = Math.PI / 2;
    group.add(ghostWire);
  } else if (type === 'naval_rangefinder') {
    const pedestal = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.38, 16), darkSteelMat.clone()), 'original');
    pedestal.position.set(0, 0.2, 0);
    group.add(pedestal);

    const yoke = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.18), brassMat.clone()), 'original');
    yoke.position.set(0, 0.44, 0);
    group.add(yoke);

    const tube = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 1.06, 20), oliveSteelMat.clone()), 'original');
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0, 0.54, 0);
    group.add(tube);

    for (const side of [-1, 1]) {
      const prismHead = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.19), darkSteelMat.clone()), 'original');
      prismHead.position.set(side * 0.52, 0.54, 0);
      group.add(prismHead);

      const lens = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), glassMat.clone()), 'restored');
      lens.rotation.x = Math.PI / 2;
      lens.position.set(side * 0.52, 0.54, 0.1);
      group.add(lens);
    }

    const drum = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 18), brassMat.clone()), 'restored');
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.54, 0);
    group.add(drum);

    const ghostRay = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.12, 0.5, 12, 1, true), makeCgiMat()), 'cgi');
    ghostRay.rotation.x = Math.PI / 2;
    ghostRay.position.set(0, 0.54, 0.34);
    group.add(ghostRay);
  } else if (type === 'desert_sun_compass') {
    const plinthPlate = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.64), woodMat.clone()), 'original');
    plinthPlate.position.set(0, 0.03, 0);
    group.add(plinthPlate);

    const baseRing = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.07, 28), brassMat.clone()), 'original');
    baseRing.position.set(0, 0.1, 0);
    group.add(baseRing);

    const dialFace = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 28), creamDiscMat.clone()), 'restored');
    dialFace.position.set(0, 0.145, 0);
    group.add(dialFace);

    const bezel = tagEvidence(new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.024, 10, 28), brassMat.clone()), 'original');
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(0, 0.16, 0);
    group.add(bezel);

    const gnomon = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.018, 0.34, 12), darkSteelMat.clone()), 'original');
    gnomon.position.set(0, 0.32, 0);
    group.add(gnomon);

    const vane = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.09), brassMat.clone()), 'restored');
    vane.position.set(0.18, 0.23, 0);
    group.add(vane);

    const ghostArc = tagEvidence(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.01, 8, 24, Math.PI), makeCgiMat()), 'cgi');
    ghostArc.position.set(0, 0.24, 0);
    group.add(ghostArc);
  } else if (type === 'tank_periscope_sight') {
    const armourBase = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 18), oliveSteelMat.clone()), 'original');
    armourBase.position.set(0, 0.07, 0);
    group.add(armourBase);

    const body = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.24), oliveSteelMat.clone()), 'original');
    body.position.set(0, 0.42, 0);
    group.add(body);

    const hood = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.3), darkSteelMat.clone()), 'original');
    hood.position.set(0, 0.72, 0.04);
    group.add(hood);

    const visorGlass = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.05), glassMat.clone()), 'restored');
    visorGlass.position.set(0, 0.72, 0.19);
    group.add(visorGlass);

    const dial = tagEvidence(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), brassMat.clone()), 'restored');
    dial.rotation.z = Math.PI / 2;
    dial.position.set(0.16, 0.36, 0);
    group.add(dial);

    const ghostSightLine = tagEvidence(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 12, 1, true), makeCgiMat()), 'cgi');
    ghostSightLine.rotation.x = Math.PI / 2;
    ghostSightLine.position.set(0, 0.72, 0.42);
    group.add(ghostSightLine);
  } else {
    const folio = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.72), leatherMat.clone()), 'original');
    folio.position.y = 0.045;
    group.add(folio);

    const claspGeo = new THREE.BoxGeometry(0.06, 0.098, 0.06);
    for (const sx of [-0.45, 0.45]) {
      for (const sz of [-0.34, 0.34]) {
        const clasp = tagEvidence(new THREE.Mesh(claspGeo, brassMat.clone()), 'original');
        clasp.position.set(sx, 0.049, sz);
        group.add(clasp);
      }
    }

    const mapTex = createMapTexture(maxAnisotropy);
    const mapMat = new THREE.MeshStandardMaterial({
      map: mapTex,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02,
    });
    const mapSheet = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.015, 0.56), mapMat), 'restored');
    mapSheet.position.set(-0.02, 0.1, 0.0);
    mapSheet.rotation.y = 0.06;
    group.add(mapSheet);

    const ruler = tagEvidence(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.055), brassMat.clone()), 'original');
    ruler.position.set(0.04, 0.12, 0.2);
    ruler.rotation.y = -0.08;
    group.add(ruler);

    for (const angle of [-0.22, 0.22]) {
      const leg = tagEvidence(
        new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.003, 0.32, 10), brassMat.clone()),
        'original'
      );
      leg.rotation.z = Math.PI / 2;
      leg.rotation.y = angle;
      leg.position.set(-0.18, 0.125, -0.14 + angle * 0.22);
      group.add(leg);
    }
    const hinge = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 14), brassMat.clone()),
      'original'
    );
    hinge.position.set(-0.33, 0.125, -0.14);
    group.add(hinge);

    // Illustrative CGI: Lost diplomatic wax seal & hovering margin cipher folio
    const ghostSeal = tagEvidence(
      new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.068, 0.022, 16), makeCgiMat()),
      'cgi'
    );
    ghostSeal.position.set(0.26, 0.135, -0.12);
    group.add(ghostSeal);
  }

  let partTotal = 0;
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      partTotal += 1;
    }
  });

  let partIdx = 0;
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.basePosition = [obj.position.x, obj.position.y, obj.position.z];
      obj.userData.partIndex = partIdx++;
      obj.userData.totalParts = partTotal;
    }
  });

  return group;
}

export function applyForensicExplodeSpread(group: THREE.Group, spread: number): void {
  const s = Math.max(0, Math.min(1, Number.isFinite(spread) ? spread : 0));
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const basePos = obj.userData.basePosition as [number, number, number] | undefined;
    if (!basePos) return;
    if (s <= 0.001) {
      obj.position.set(basePos[0], basePos[1], basePos[2]);
      return;
    }
    const tier = (obj.userData.evidenceTier as ForensicEvidenceTier | undefined) ?? 'original';
    const partIndex = (obj.userData.partIndex as number | undefined) ?? 0;
    const totalParts = (obj.userData.totalParts as number | undefined) ?? 1;
    const [dx, dy, dz] = computeForensicExplodeOffset({
      partIndex,
      totalParts,
      tier,
      spread: s,
      basePosition: basePos,
    });
    obj.position.set(basePos[0] + dx, basePos[1] + dy, basePos[2] + dz);
  });
}

