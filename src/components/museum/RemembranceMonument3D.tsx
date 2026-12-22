import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  MONUMENT_ELEVATIONS as EL,
  buildBrazierLatheProfile,
  buildDaisLatheProfile,
  buildFlameShellProfile,
  buildSmokeSeeds,
  sampleFlameFlicker,
  sampleLanternFlicker,
  sampleSmokeParticle,
} from '../../utils/remembranceMonument';

// Pre-allocated colors reused inside useFrame (zero per-frame allocations)
const FLAME_COLOR_DEEP = new THREE.Color('#FF9124');
const FLAME_COLOR_BRIGHT = new THREE.Color('#FFD27A');

/** Seeded pseudo-random generator for deterministic stone/bronze/coal grain. */
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates honed veined Portland limestone / alabaster PBR maps for the cenotaph shaft.
 * Warm sedimentary veins, fine fossil pores, subtle chiseled face edge AO.
 */
function createCenotaphStoneMaps(size: number, maxAnisotropy: number) {
  const rng = makeRng(19201111);
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base warm travertine / Portland stone gradient (slightly warmer/darker near ground)
  const baseGrad = cCtx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#DFD7C8');
  baseGrad.addColorStop(0.55, '#D7CEBD');
  baseGrad.addColorStop(1, '#C5BBA8');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#A8A8A8';
  rCtx.fillRect(0, 0, size, size);

  // Subtle horizontal sedimentary stratification bands
  for (let i = 0; i < 42; i++) {
    const y = rng() * size;
    const h = 2 + rng() * (size * 0.032);
    const tone = rng() > 0.45 ? 'rgba(130, 118, 98, 0.09)' : 'rgba(244, 238, 226, 0.12)';
    cCtx.fillStyle = tone;
    cCtx.fillRect(0, y, size, h);
    bCtx.fillStyle = rng() > 0.5 ? 'rgba(155,155,155,0.14)' : 'rgba(98,98,98,0.14)';
    bCtx.fillRect(0, y, size, h);
    rCtx.fillStyle = rng() > 0.5 ? 'rgba(195,195,195,0.16)' : 'rgba(140,140,140,0.16)';
    rCtx.fillRect(0, y, size, h);
  }

  // Organic mineral veins
  for (let v = 0; v < 16; v++) {
    let x = rng() * size;
    let y = rng() * size;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    const steps = 10 + Math.floor(rng() * 14);
    for (let k = 0; k < steps; k++) {
      x += (rng() - 0.12) * (size * 0.11);
      y += (rng() - 0.48) * (size * 0.075);
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.strokeStyle = rng() > 0.35 ? 'rgba(128, 116, 98, 0.14)' : 'rgba(248, 244, 234, 0.16)';
    cCtx.lineWidth = 0.8 + rng() * 2.1;
    cCtx.stroke();
    bCtx.strokeStyle = 'rgba(70, 70, 70, 0.22)';
    bCtx.lineWidth = 1.1;
    bCtx.stroke();
  }

  // Subtle carved ashlar horizontal course seams
  for (const frac of [0.33, 0.67]) {
    const sy = Math.round(size * frac);
    cCtx.fillStyle = 'rgba(74, 66, 54, 0.22)';
    cCtx.fillRect(0, sy, size, Math.max(1, Math.round(size * 0.005)));
    cCtx.fillStyle = 'rgba(250, 245, 236, 0.24)';
    cCtx.fillRect(0, sy + Math.max(1, Math.round(size * 0.005)), size, 1);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, sy, size, Math.max(1, Math.round(size * 0.006)));
  }

  // Fine mineral pitting / travertine grain
  const poreCount = Math.round(size * size * 0.018);
  for (let p = 0; p < poreCount; p++) {
    const px = rng() * size;
    const py = rng() * size;
    const dark = rng() > 0.45;
    cCtx.fillStyle = dark ? 'rgba(92, 82, 68, 0.11)' : 'rgba(252, 248, 240, 0.12)';
    cCtx.fillRect(px, py, 1.3, 1.0);
    bCtx.fillStyle = dark ? 'rgba(62,62,62,0.28)' : 'rgba(178,178,178,0.2)';
    bCtx.fillRect(px, py, 1.3, 1.0);
  }

  // Gentle edge AO framing for architectural block solidity
  const edgeW = size * 0.08;
  const leftAO = cCtx.createLinearGradient(0, 0, edgeW, 0);
  leftAO.addColorStop(0, 'rgba(65, 58, 48, 0.18)');
  leftAO.addColorStop(1, 'rgba(65, 58, 48, 0)');
  cCtx.fillStyle = leftAO;
  cCtx.fillRect(0, 0, edgeW, size);

  const rightAO = cCtx.createLinearGradient(size, 0, size - edgeW, 0);
  rightAO.addColorStop(0, 'rgba(65, 58, 48, 0.18)');
  rightAO.addColorStop(1, 'rgba(65, 58, 48, 0)');
  cCtx.fillStyle = rightAO;
  cCtx.fillRect(size - edgeW, 0, edgeW, size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  for (const t of [map, bumpMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = maxAnisotropy;
    t.needsUpdate = true;
  }
  return { map, bumpMap, roughnessMap };
}

/**
 * Generates dark honed Belgian bluestone PBR maps for the stepped dais and base molding.
 */
function createBluestonePbrMaps(size: number, maxAnisotropy: number) {
  const rng = makeRng(19141111);
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#2B2F35';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle calcite micro-flecks and honed directional sheen
  for (let i = 0; i < Math.round(size * 6); i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.6 + rng() * 1.6;
    cCtx.fillStyle = rng() > 0.35 ? 'rgba(92, 98, 108, 0.16)' : 'rgba(22, 25, 29, 0.22)';
    cCtx.fillRect(x, y, r, r * 0.8);
    bCtx.fillStyle = rng() > 0.5 ? 'rgba(155,155,155,0.18)' : 'rgba(90,90,90,0.18)';
    bCtx.fillRect(x, y, r, r * 0.8);
  }
  for (let v = 0; v < 10; v++) {
    cCtx.beginPath();
    cCtx.moveTo(rng() * size, rng() * size);
    cCtx.lineTo(rng() * size, rng() * size);
    cCtx.strokeStyle = 'rgba(128, 134, 144, 0.14)';
    cCtx.lineWidth = 0.7 + rng() * 1.1;
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  for (const t of [map, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    t.anisotropy = maxAnisotropy;
    t.needsUpdate = true;
  }
  return { map, bumpMap };
}

/**
 * Generates dark oxidized cast-bronze patina maps with subtle vertical soot/heat weathering
 * and fine foundry grain for the brazier bowl.
 */
function createCastBronzeMaps(size: number, maxAnisotropy: number) {
  const rng = makeRng(19391945);
  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = roughCanvas.height = bumpCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Rich foundry patina gradient: dark umber-bronze with faint verdigris undertones
  const grad = cCtx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#5A462B');
  grad.addColorStop(0.24, '#6E532E');
  grad.addColorStop(0.65, '#4A3821');
  grad.addColorStop(1, '#312516');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#5F5F5F';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle oxidized verdigris streaks and brushed horizontal lathe turning lines
  for (let i = 0; i < 90; i++) {
    const y = rng() * size;
    cCtx.fillStyle = rng() > 0.5 ? 'rgba(182, 146, 86, 0.08)' : 'rgba(28, 22, 14, 0.12)';
    cCtx.fillRect(0, y, size, 1 + rng() * 1.4);
    rCtx.fillStyle = rng() > 0.5 ? 'rgba(65,65,65,0.2)' : 'rgba(145,145,145,0.2)';
    rCtx.fillRect(0, y, size, 1);
  }
  for (let s = 0; s < 24; s++) {
    const x = rng() * size;
    const h = size * (0.25 + rng() * 0.45);
    cCtx.fillStyle = rng() > 0.65 ? 'rgba(64, 96, 82, 0.11)' : 'rgba(20, 16, 12, 0.15)';
    cCtx.fillRect(x, rng() * size * 0.4, 2 + rng() * 4, h);
  }
  // Foundry sand-casting micro-grain
  for (let p = 0; p < Math.round(size * 14); p++) {
    const x = rng() * size;
    const y = rng() * size;
    bCtx.fillStyle = rng() > 0.5 ? 'rgba(165,165,165,0.24)' : 'rgba(85,85,85,0.24)';
    bCtx.fillRect(x, y, 1.2, 1.2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  for (const t of [map, roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = maxAnisotropy;
    t.needsUpdate = true;
  }
  return { map, roughnessMap, bumpMap };
}

/**
 * Generates a high-contrast engraved bronze memorial inscription tablet.
 */
function createInscriptionTabletTexture(
  variant: 'front' | 'back',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark patinated bronze recessed background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#2A231B');
  bg.addColorStop(0.48, '#201B15');
  bg.addColorStop(1, '#191510');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle metallic brushed horizontal texture
  const rng = makeRng(variant === 'front' ? 1918 : 1945);
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(218, 184, 118, 0.025)' : 'rgba(0, 0, 0, 0.04)';
    ctx.fillRect(0, y, w, 1);
  }

  // Double engraved antique-brass inner border rule
  ctx.strokeStyle = '#C9A769';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, w - 52, h - 52);
  ctx.strokeStyle = 'rgba(223, 196, 141, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(38, 38, w - 76, h - 76);

  // Corner rosette dots
  for (const [cx, cy] of [
    [52, 52],
    [w - 52, 52],
    [52, h - 52],
    [w - 52, h - 52],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#DFC48D';
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (variant === 'front') {
    ctx.fillStyle = '#DFC48D';
    ctx.font = '600 22px Georgia, "Times New Roman", serif';
    ctx.fillText('IN MEMORIAM', w / 2, 134);

    // Thin brass rule with diamond
    ctx.strokeStyle = 'rgba(201, 167, 105, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(118, 174);
    ctx.lineTo(w / 2 - 14, 174);
    ctx.moveTo(w / 2 + 14, 174);
    ctx.lineTo(w - 118, 174);
    ctx.stroke();
    ctx.fillStyle = '#DFC48D';
    ctx.beginPath();
    ctx.moveTo(w / 2, 166);
    ctx.lineTo(w / 2 + 7, 174);
    ctx.lineTo(w / 2, 182);
    ctx.lineTo(w / 2 - 7, 174);
    ctx.closePath();
    ctx.fill();

    // Engraved classical epitaph
    ctx.fillStyle = '#E8CFA0';
    ctx.font = '600 32px Georgia, "Times New Roman", serif';
    ctx.fillText('THEIR NAME', w / 2, 248);
    ctx.fillText('LIVETH', w / 2, 294);
    ctx.fillText('FOR EVERMORE', w / 2, 340);

    // Dates
    ctx.fillStyle = '#C9A769';
    ctx.font = '500 23px Georgia, "Times New Roman", serif';
    ctx.fillText('1914 — 1918', w / 2, 422);
    ctx.fillText('1939 — 1945', w / 2, 456);

    // Subtle bottom dedication
    ctx.fillStyle = 'rgba(223, 196, 141, 0.76)';
    ctx.font = 'italic 18px Georgia, "Times New Roman", serif';
    ctx.fillText('Hall of Remembrance & Testimony', w / 2, 536);
    ctx.font = '500 13px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(201, 167, 105, 0.65)';
    ctx.fillText('FLAME OF REMEMBRANCE · ARCHIVE STELE', w / 2, 568);
  } else {
    ctx.fillStyle = '#DFC48D';
    ctx.font = '600 24px Georgia, "Times New Roman", serif';
    ctx.fillText('TESTIMONY & WITNESS', w / 2, 200);
    ctx.fillStyle = '#C9A769';
    ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
    ctx.fillText('“Lest we forget the quiet', w / 2, 286);
    ctx.fillText('cost borne across generations.”', w / 2, 322);
    ctx.fillStyle = 'rgba(223, 196, 141, 0.78)';
    ctx.font = '500 18px Georgia, "Times New Roman", serif';
    ctx.fillText('ICRC & CIVILIAN ARCHIVES', w / 2, 424);
    ctx.fillText('1914 — 1945', w / 2, 462);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an inlaid concentric brass compass/date floor ring texture for the upper dais.
 */
function createInlaidDaisRingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  const c = s / 2;

  ctx.strokeStyle = '#C9A769';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(201, 167, 105, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 214, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle engraved radial ticks
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const major = i % 12 === 0;
    const r0 = major ? 202 : 210;
    const r1 = 230;
    ctx.strokeStyle = major ? '#DFC48D' : 'rgba(201, 167, 105, 0.5)';
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a silky warm amber-gold radial halo texture for atmospheric flame bloom.
 */
function createFlameHaloTexture(): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255, 220, 128, 0.86)');
  grad.addColorStop(0.22, 'rgba(255, 162, 42, 0.56)');
  grad.addColorStop(0.48, 'rgba(235, 98, 12, 0.24)');
  grad.addColorStop(0.74, 'rgba(182, 54, 4, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tight incandescent white-gold core bloom texture seated over the gas nozzle.
 */
function createFlameCoreGlowTexture(): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255, 248, 214, 0.95)');
  grad.addColorStop(0.26, 'rgba(255, 206, 88, 0.65)');
  grad.addColorStop(0.58, 'rgba(255, 124, 18, 0.18)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft circular glowing ember texture so sparks never render as sharp squares.
 */
function createEmberSparkTexture(): THREE.CanvasTexture {
  const s = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 0.5, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255, 248, 206, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 188, 66, 0.85)');
  grad.addColorStop(0.62, 'rgba(242, 92, 10, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft feathered billowing smoke wisp texture for rising brazier fumes.
 */
function createSmokeWispTexture(): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  const puffs = [
    { x: 0.5, y: 0.5, r: 0.44, a: 0.68 },
    { x: 0.41, y: 0.44, r: 0.28, a: 0.42 },
    { x: 0.6, y: 0.48, r: 0.26, a: 0.36 },
    { x: 0.48, y: 0.61, r: 0.24, a: 0.3 },
  ];
  for (const p of puffs) {
    const cx = p.x * s;
    const cy = p.y * s;
    const cr = p.r * s;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, cr);
    grad.addColorStop(0, `rgba(238, 228, 214, ${p.a})`);
    grad.addColorStop(0.38, `rgba(198, 188, 176, ${p.a * 0.56})`);
    grad.addColorStop(0.72, `rgba(148, 140, 134, ${p.a * 0.2})`);
    grad.addColorStop(1, 'rgba(116, 110, 108, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an incandescent charcoal/lava coal-bed texture for inside the bronze brazier.
 */
function createCoalBedMaps(size: number) {
  const rng = makeRng(2026);
  const col = document.createElement('canvas');
  const emi = document.createElement('canvas');
  col.width = emi.width = size;
  col.height = emi.height = size;
  const cCtx = col.getContext('2d')!;
  const eCtx = emi.getContext('2d')!;

  cCtx.fillStyle = '#181412';
  cCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#110400';
  eCtx.fillRect(0, 0, size, size);

  // Glowing ember fissures under dark cracked coals
  const centerGrad = eCtx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size * 0.48);
  centerGrad.addColorStop(0, '#FFAE38');
  centerGrad.addColorStop(0.38, '#D94308');
  centerGrad.addColorStop(0.75, '#4A0F02');
  centerGrad.addColorStop(1, '#000000');
  eCtx.fillStyle = centerGrad;
  eCtx.fillRect(0, 0, size, size);

  // Dark matte char lumps obscuring parts of the glowing bed
  for (let i = 0; i < 65; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = size * (0.04 + rng() * 0.065);
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fillStyle = rng() > 0.3 ? '#1F1A17' : '#2C2520';
    cCtx.fill();

    // Coals further from center block more glow
    const dist = Math.hypot(x - size / 2, y - size / 2) / (size * 0.5);
    eCtx.beginPath();
    eCtx.arc(x, y, r * 0.88, 0, Math.PI * 2);
    eCtx.fillStyle = `rgba(12, 4, 2, ${Math.min(0.95, 0.42 + dist * 0.55)})`;
    eCtx.fill();
  }

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(emi);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

const FLAME_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uLeanX;
  uniform float uLeanZ;
  varying vec2 vUv;
  varying float vHeight;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    float h = clamp(uv.y, 0.0, 1.0);
    vHeight = h;

    vec3 pos = position;
    // Organic upward turbulent sway — anchored firmly at the gas nozzle (h = 0)
    float swayAmp = pow(h, 1.38);
    float t = uTime * uSpeed;
    float swayX =
      sin(t * 3.4 + h * 5.4) * 0.052 +
      sin(t * 7.1 - h * 9.1) * 0.024 +
      cos(t * 11.3 + h * 12.6) * 0.01;
    float swayZ =
      cos(t * 2.9 + h * 4.8) * 0.044 +
      cos(t * 6.3 - h * 8.0) * 0.02;

    // Gentle radial billowing breath along the middle belly of the flame
    float billow = 1.0 + sin(t * 5.2 - h * 6.8) * 0.075 * sin(h * 3.14159);
    pos.x *= billow;
    pos.z *= billow;

    pos.x += (swayX + uLeanX) * swayAmp;
    pos.z += (swayZ + uLeanZ) * swayAmp;

    // Lively vertical licking stretch
    float breath = 1.0 + (sin(t * 4.9 + pos.x * 9.0) * 0.065 + cos(t * 8.3 - h * 4.0) * 0.028) * h;
    pos.y *= breath;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uCoreBoost;
  uniform float uAlpha;
  varying vec2 vUv;
  varying float vHeight;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.08 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float h = vHeight;
    float t = uTime * uSpeed;

    // Seamless rising noise coordinates across cylindrical UV
    float angle = vUv.x * 6.2831853;
    vec2 nCoord = vec2(sin(angle) * 1.65 + cos(angle) * 0.72, h * 3.6 - t * 2.85);
    float n1 = fbm(nCoord);
    float n2 = fbm(nCoord * 1.95 + vec2(4.2, -t * 2.15));
    float turb = mix(n1, n2, 0.48);

    // View-angle softness so flame edges glow volumetrically without hard silhouettes
    vec3 viewDir = normalize(vViewPos);
    float ndv = abs(dot(normalize(vNormalView), viewDir));
    float edgeFade = pow(clamp(ndv, 0.0, 1.0), 0.78);

    // Realistic turbulent tongue carving with curling wispy upper tips
    float carve = (turb - 0.5) * 0.62;
    float lickMask = smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.24, 0.99, h + carve));
    float alpha = lickMask * (0.45 + 0.55 * edgeFade) * uAlpha;
    if (alpha < 0.015) discard;

    // Vivid incandescent blackbody fire ramp (warm gold -> tangerine -> deep amber, zero rosy pink)
    vec3 blueBase = vec3(0.18, 0.42, 1.0);
    vec3 hotWhite = vec3(1.0, 0.96, 0.74);
    vec3 goldMid = vec3(1.0, 0.64, 0.09);
    vec3 tangerine = vec3(1.0, 0.3, 0.018);
    vec3 emberTip = vec3(0.66, 0.095, 0.006);

    float heat = clamp((1.0 - h) * 0.92 + (turb - 0.44) * 0.5 + ndv * 0.24 + uCoreBoost, 0.0, 1.28);
    vec3 col = mix(emberTip, tangerine, smoothstep(0.05, 0.32, heat));
    col = mix(col, goldMid, smoothstep(0.32, 0.66, heat));
    col = mix(col, hotWhite, smoothstep(0.7, 1.12, heat));

    // Crisp faint cyan-blue oxygen-rich combustion rim right above the gas nozzle
    float blueZone = (1.0 - smoothstep(0.0, 0.16, h)) * (0.5 + 0.5 * (1.0 - ndv));
    col = mix(col, blueBase, blueZone * 0.62);

    float radiance = 1.08 + 0.28 * max(0.0, uCoreBoost) + 0.18 * (1.0 - h);
    gl_FragColor = vec4(col * radiance, alpha);
  }
`;

export interface RemembranceMonument3DProps {
  position?: [number, number, number];
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  paused: boolean;
  candlelightFlicker?: boolean;
  smokeDrift?: boolean;
  maxAnisotropy: number;
  onActivate?: () => void;
  onHoverLabel?: (label: string | null) => void;
}

/**
 * Museum-grade architectural Remembrance Cenotaph & Eternal Flame Brazier.
 * Replaces the primitive box/cylinder/cone placeholder with:
 * - Stepped honed Belgian bluestone dais with brass riser inlays & engraved floor compass ring
 * - Beveled fluted limestone cenotaph shaft with cornice crown & recessed bronze epitaph tablets
 * - Sculpted cast-bronze chalice brazier with lathe profile, rolled rim, 12 radial ribs & 4 scroll feet
 * - Incandescent ember coal bed with concentric brass gas burner ring
 * - Multi-layered volumetric GLSL eternal flame with drifting spark motes & soft glow halo
 */
export function RemembranceMonument3D({
  position = [0, 0, -1.6],
  isSoftwareGl,
  reducedMotion,
  paused,
  candlelightFlicker = true,
  smokeDrift = true,
  maxAnisotropy,
  onActivate,
  onHoverLabel,
}: RemembranceMonument3DProps) {
  const texSize = isSoftwareGl ? 256 : 512;

  // Procedural PBR texture sets
  const assets = useMemo(() => {
    const stone = createCenotaphStoneMaps(texSize, maxAnisotropy);
    const bluestone = createBluestonePbrMaps(isSoftwareGl ? 128 : 256, maxAnisotropy);
    const bronze = createCastBronzeMaps(isSoftwareGl ? 128 : 256, maxAnisotropy);
    const plaqueFront = createInscriptionTabletTexture('front', maxAnisotropy);
    const plaqueBack = createInscriptionTabletTexture('back', maxAnisotropy);
    const daisRing = createInlaidDaisRingTexture(maxAnisotropy);
    const haloTex = createFlameHaloTexture();
    const coreGlowTex = createFlameCoreGlowTexture();
    const emberTex = createEmberSparkTexture();
    const smokeTex = createSmokeWispTexture();
    const coal = createCoalBedMaps(isSoftwareGl ? 128 : 256);

    const lowerDaisGeo = new THREE.LatheGeometry(
      buildDaisLatheProfile(2.26, EL.lowerDaisTop, 0.036).map((p) => new THREE.Vector2(p.x, p.y)),
      48
    );
    const upperDaisGeo = new THREE.LatheGeometry(
      buildDaisLatheProfile(1.68, EL.upperDaisTop - EL.upperDaisBottom, 0.032).map(
        (p) => new THREE.Vector2(p.x, p.y)
      ),
      48
    );
    const brazierGeo = new THREE.LatheGeometry(
      buildBrazierLatheProfile().map((p) => new THREE.Vector2(p.x, p.y)),
      48
    );
    brazierGeo.computeVertexNormals();

    // Sculpted scroll bracket curve connecting brazier base collar to bowl shoulder
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.27, 0.03, 0),
      new THREE.Vector3(0.35, 0.06, 0),
      new THREE.Vector3(0.33, 0.14, 0),
      new THREE.Vector3(0.27, 0.19, 0),
      new THREE.Vector3(0.37, 0.255, 0),
    ]);
    const scrollGeo = new THREE.TubeGeometry(scrollCurve, 18, 0.024, 8, false);

    // Gadrooned vertical rib hugging the chalice outer wall
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.205, 0.165, 0),
      new THREE.Vector3(0.305, 0.208, 0),
      new THREE.Vector3(0.382, 0.26, 0),
      new THREE.Vector3(0.428, 0.315, 0),
      new THREE.Vector3(0.452, 0.356, 0),
    ]);
    const ribGeo = new THREE.TubeGeometry(ribCurve, 14, 0.014, 6, false);

    // Flame carrier shells (4 layered asymmetric organic teardrops for volumetric depth from 360°)
    const wispFlameGeo = new THREE.LatheGeometry(
      buildFlameShellProfile(0.158, 0.84, 24).map((p) => new THREE.Vector2(p.x, p.y)),
      28
    );
    const outerFlameGeo = new THREE.LatheGeometry(
      buildFlameShellProfile(0.145, 0.74, 22).map((p) => new THREE.Vector2(p.x, p.y)),
      28
    );
    const midFlameGeo = new THREE.LatheGeometry(
      buildFlameShellProfile(0.104, 0.56, 20).map((p) => new THREE.Vector2(p.x, p.y)),
      24
    );
    const coreFlameGeo = new THREE.LatheGeometry(
      buildFlameShellProfile(0.058, 0.36, 16).map((p) => new THREE.Vector2(p.x, p.y)),
      20
    );

    // Sculpted bronze laurel leaf geometry (flattened pointed olive/laurel blade)
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, -0.024);
    leafShape.quadraticCurveTo(0.014, 0, 0, 0.028);
    leafShape.quadraticCurveTo(-0.014, 0, 0, -0.024);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.0015,
      bevelSegments: 2,
    });
    leafGeo.center();

    // Subtle slender stem arcs under the overlapping sculpted leaves
    const leftLaurel = new THREE.CatmullRomCurve3(
      Array.from({ length: 9 }, (_, i) => {
        const a = -Math.PI * 0.58 - (i / 8) * Math.PI * 0.72;
        return new THREE.Vector3(Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0);
      })
    );
    const rightLaurel = new THREE.CatmullRomCurve3(
      Array.from({ length: 9 }, (_, i) => {
        const a = -Math.PI * 0.42 + (i / 8) * Math.PI * 0.72;
        return new THREE.Vector3(Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0);
      })
    );
    const leftLaurelGeo = new THREE.TubeGeometry(leftLaurel, 18, 0.007, 6, false);
    const rightLaurelGeo = new THREE.TubeGeometry(rightLaurel, 18, 0.007, 6, false);

    return {
      stone,
      bluestone,
      bronze,
      plaqueFront,
      plaqueBack,
      daisRing,
      haloTex,
      coreGlowTex,
      emberTex,
      smokeTex,
      coal,
      lowerDaisGeo,
      upperDaisGeo,
      brazierGeo,
      scrollGeo,
      ribGeo,
      wispFlameGeo,
      outerFlameGeo,
      midFlameGeo,
      coreFlameGeo,
      leafGeo,
      leftLaurelGeo,
      rightLaurelGeo,
    };
  }, [texSize, maxAnisotropy, isSoftwareGl]);

  // Precomputed laurel leaf transforms along both sides of the memorial wreath
  const laurelLeaves = useMemo(() => {
    const leaves: { pos: [number, number, number]; rot: [number, number, number]; scale: number }[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const baseAngle = side < 0 ? -Math.PI * 0.62 - t * Math.PI * 0.68 : -Math.PI * 0.38 + t * Math.PI * 0.68;
        const r = 0.145;
        const tangentAngle = baseAngle + side * Math.PI * 0.5;
        const scale = 0.85 + Math.sin(t * Math.PI) * 0.32;
        // Inner & outer paired leaves along each stem
        for (const splay of [-0.46, 0.46]) {
          const rOff = splay * 0.022 * side;
          leaves.push({
            pos: [
              Math.cos(baseAngle) * (r + rOff),
              Math.sin(baseAngle) * (r + rOff),
              0.008 + (splay > 0 ? 0.003 : 0),
            ],
            rot: [0.16, 0.12 * side, tangentAngle - Math.PI * 0.5 + splay],
            scale,
          });
        }
      }
    }
    return leaves;
  }, []);

  // Flame shader materials (seeded at staggered phases so static frames show lively asymmetry)
  const flameMaterials = useMemo(() => {
    const wisp = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 4.55 },
        uSpeed: { value: 0.92 },
        uLeanX: { value: -0.042 },
        uLeanZ: { value: 0.022 },
        uCoreBoost: { value: -0.34 },
        uAlpha: { value: 0.58 },
      },
      vertexShader: FLAME_VERTEX_SHADER,
      fragmentShader: FLAME_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const outer = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 1.73 },
        uSpeed: { value: 1.05 },
        uLeanX: { value: 0.036 },
        uLeanZ: { value: -0.018 },
        uCoreBoost: { value: -0.14 },
        uAlpha: { value: 0.8 },
      },
      vertexShader: FLAME_VERTEX_SHADER,
      fragmentShader: FLAME_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mid = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 3.11 },
        uSpeed: { value: 1.24 },
        uLeanX: { value: -0.028 },
        uLeanZ: { value: 0.02 },
        uCoreBoost: { value: 0.08 },
        uAlpha: { value: 0.74 },
      },
      vertexShader: FLAME_VERTEX_SHADER,
      fragmentShader: FLAME_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const core = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0.89 },
        uSpeed: { value: 1.44 },
        uLeanX: { value: 0.012 },
        uLeanZ: { value: 0.008 },
        uCoreBoost: { value: 0.34 },
        uAlpha: { value: 0.68 },
      },
      vertexShader: FLAME_VERTEX_SHADER,
      fragmentShader: FLAME_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    return { wisp, outer, mid, core };
  }, []);

  // Ember spark particle geometry (rising soft-glowing incandescent motes above the flame)
  const sparkData = useMemo(() => {
    const count = 36;
    const rng = makeRng(191804);
    const positions = new Float32Array(count * 3);
    const seeds = Array.from({ length: count }, () => ({
      phase: rng(),
      speed: 0.19 + rng() * 0.28,
      radius: 0.045 + rng() * 0.16,
      angOffset: rng() * Math.PI * 2,
      driftFreq: 1.8 + rng() * 2.4,
      maxHeight: 0.95 + rng() * 0.55,
    }));
    for (let i = 0; i < count; i++) {
      const sd = seeds[i];
      const h = sd.phase;
      const r = sd.radius * (0.4 + h * 1.25);
      positions[i * 3] = Math.cos(sd.angOffset + h * 4.2) * r;
      positions[i * 3 + 1] = h * sd.maxHeight;
      positions[i * 3 + 2] = Math.sin(sd.angOffset + h * 4.2) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geo, seeds, count };
  }, []);

  // Drifting smoke plume particle geometry rising gently above the eternal flame
  const smokeData = useMemo(() => {
    const seeds = buildSmokeSeeds(22);
    const positions = new Float32Array(seeds.length * 3);
    for (let i = 0; i < seeds.length; i++) {
      const p = sampleSmokeParticle(seeds[i], 1.2);
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geo, seeds, count: seeds.length };
  }, []);

  // Dispose procedural GPU resources cleanly on unmount
  useEffect(() => {
    return () => {
      assets.stone.map.dispose();
      assets.stone.bumpMap.dispose();
      assets.stone.roughnessMap.dispose();
      assets.bluestone.map.dispose();
      assets.bluestone.bumpMap.dispose();
      assets.bronze.map.dispose();
      assets.bronze.roughnessMap.dispose();
      assets.bronze.bumpMap.dispose();
      assets.plaqueFront.dispose();
      assets.plaqueBack.dispose();
      assets.daisRing.dispose();
      assets.haloTex.dispose();
      assets.coreGlowTex.dispose();
      assets.emberTex.dispose();
      assets.smokeTex.dispose();
      assets.coal.map.dispose();
      assets.coal.emissiveMap.dispose();
      assets.lowerDaisGeo.dispose();
      assets.upperDaisGeo.dispose();
      assets.brazierGeo.dispose();
      assets.scrollGeo.dispose();
      assets.ribGeo.dispose();
      assets.wispFlameGeo.dispose();
      assets.outerFlameGeo.dispose();
      assets.midFlameGeo.dispose();
      assets.coreFlameGeo.dispose();
      assets.leafGeo.dispose();
      assets.leftLaurelGeo.dispose();
      assets.rightLaurelGeo.dispose();
      flameMaterials.wisp.dispose();
      flameMaterials.outer.dispose();
      flameMaterials.mid.dispose();
      flameMaterials.core.dispose();
      sparkData.geo.dispose();
      smokeData.geo.dispose();
    };
  }, [assets, flameMaterials, sparkData, smokeData]);

  // Coal chunks seated randomly around the burner bed
  const coalChunks = useMemo(() => {
    const rng = makeRng(7711);
    return Array.from({ length: 16 }, (_, i) => {
      const ang = (i / 16) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const rad = 0.08 + rng() * 0.19;
      return {
        pos: [Math.cos(ang) * rad, 0.012 + rng() * 0.018, Math.sin(ang) * rad] as [
          number,
          number,
          number,
        ],
        rot: [rng() * Math.PI, rng() * Math.PI, rng() * Math.PI] as [number, number, number],
        scale: [0.045 + rng() * 0.032, 0.026 + rng() * 0.018, 0.042 + rng() * 0.028] as [
          number,
          number,
          number,
        ],
        emberGlow: rad < 0.2 ? 0.35 + rng() * 0.4 : 0.08,
      };
    });
  }, []);

  const flameGroupRef = useRef<THREE.Group | null>(null);
  const flameLightRef = useRef<THREE.PointLight | null>(null);
  const wallLightRef = useRef<THREE.PointLight | null>(null);
  const coalMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const burnerMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const coreGlowRef = useRef<THREE.Sprite | null>(null);
  const haloRef = useRef<THREE.Sprite | null>(null);
  const wallGlowRef = useRef<THREE.Sprite | null>(null);
  const sparksRef = useRef<THREE.Points | null>(null);
  const sparkMatRef = useRef<THREE.PointsMaterial | null>(null);
  const smokeRef = useRef<THREE.Points | null>(null);
  const lanternFlameRefs = useRef<(THREE.Group | null)[]>([null, null]);
  const lanternHaloRefs = useRef<(THREE.Sprite | null)[]>([null, null]);

  useFrame((state) => {
    if (reducedMotion || paused) return;
    const t = state.clock.getElapsedTime();
    const fl = sampleFlameFlicker(t, candlelightFlicker);

    flameMaterials.wisp.uniforms.uTime.value = t + 4.55;
    flameMaterials.outer.uniforms.uTime.value = t + 1.73;
    flameMaterials.mid.uniforms.uTime.value = t + 3.11;
    flameMaterials.core.uniforms.uTime.value = t + 0.89;

    if (flameGroupRef.current) {
      flameGroupRef.current.scale.set(fl.scaleX, fl.scaleY, fl.scaleX);
      flameGroupRef.current.rotation.set(fl.tiltX, 0, fl.tiltZ);
    }
    if (flameLightRef.current) {
      flameLightRef.current.intensity = fl.lightIntensity;
      flameLightRef.current.position.set(fl.lightOffsetX, EL.flameLightY + (fl.scaleY - 1) * 0.12, 0.18 + fl.lightOffsetZ);
      flameLightRef.current.color.lerpColors(FLAME_COLOR_DEEP, FLAME_COLOR_BRIGHT, fl.colorMix);
    }
    if (wallLightRef.current) {
      wallLightRef.current.intensity = fl.wallLightIntensity;
      wallLightRef.current.position.set(fl.lightOffsetX * 2.2, EL.flameLightY + 0.42, -3.4);
    }
    if (coalMatRef.current) {
      coalMatRef.current.emissiveIntensity = fl.coalIntensity;
    }
    if (burnerMatRef.current) {
      burnerMatRef.current.emissiveIntensity = fl.burnerIntensity;
    }
    if (coreGlowRef.current) {
      const cs = 0.74 * fl.haloScale;
      coreGlowRef.current.scale.set(cs * 1.12, cs * 0.9, 1);
      (coreGlowRef.current.material as THREE.SpriteMaterial).opacity = Math.min(0.95, 0.78 * fl.haloOpacity);
    }
    if (haloRef.current) {
      const hs = 1.62 * fl.haloScale;
      haloRef.current.scale.set(hs, hs * 1.18, 1);
      (haloRef.current.material as THREE.SpriteMaterial).opacity = Math.min(0.88, 0.66 * fl.haloOpacity);
    }
    if (wallGlowRef.current) {
      const ws = 3.75 * (0.94 + fl.haloScale * 0.08);
      wallGlowRef.current.scale.set(ws, ws * 0.86, 1);
      (wallGlowRef.current.material as THREE.SpriteMaterial).opacity = Math.min(0.58, 0.42 * fl.haloOpacity);
    }
    if (sparksRef.current) {
      const attr = sparkData.geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sparkData.count; i++) {
        const sd = sparkData.seeds[i];
        const h = (sd.phase + t * sd.speed) % 1;
        const r = sd.radius * (0.38 + h * 1.38);
        const ang = sd.angOffset + t * 1.05 + h * 4.8;
        attr.setXYZ(
          i,
          Math.cos(ang) * r + Math.sin(t * sd.driftFreq + i) * 0.028,
          h * sd.maxHeight,
          Math.sin(ang) * r + Math.cos(t * sd.driftFreq * 0.8 + i) * 0.022
        );
      }
      attr.needsUpdate = true;
    }
    if (sparkMatRef.current) {
      sparkMatRef.current.opacity = Math.min(1, 0.84 * (0.9 + fl.colorMix * 0.2));
    }

    if (smokeDrift && smokeRef.current) {
      const sAttr = smokeData.geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < smokeData.count; i++) {
        const sp = sampleSmokeParticle(smokeData.seeds[i], t);
        sAttr.setXYZ(i, sp.x, sp.y, sp.z);
      }
      sAttr.needsUpdate = true;
    }

    // Independent gentle candle flicker on both flanking hurricane lanterns
    for (let i = 0; i < 2; i++) {
      const lf = sampleLanternFlicker(t, i * 2.17, candlelightFlicker);
      const grp = lanternFlameRefs.current[i];
      if (grp) {
        grp.scale.set(lf.scaleX, lf.scaleY, lf.scaleX);
        grp.rotation.z = lf.tiltZ;
      }
      const halo = lanternHaloRefs.current[i];
      if (halo) {
        const s = 0.24 * lf.glowScale;
        halo.scale.set(s, s * 1.15, 1);
        (halo.material as THREE.SpriteMaterial).opacity = lf.glowOpacity;
      }
    }
  });

  const shaftH = EL.shaftTop - EL.shaftBottom;
  const shaftMidY = EL.shaftBottom + shaftH * 0.5;

  const ribAngles = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), []);
  const scrollAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  const uplightAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  return (
    <group position={position}>
      {/* ================================================================= */}
      {/* 1. STEPPED BELGIAN BLUESTONE DAIS WITH BRASS INLAYS               */}
      {/* ================================================================= */}
      <mesh geometry={assets.lowerDaisGeo} position={[0, EL.lowerDaisBottom, 0]} receiveShadow>
        <meshStandardMaterial
          map={assets.bluestone.map}
          bumpMap={assets.bluestone.bumpMap}
          bumpScale={0.012}
          color="#FFFFFF"
          roughness={0.72}
          metalness={0.06}
        />
      </mesh>
      {/* Brass riser trim inlaid flush around lower dais lip */}
      <mesh position={[0, EL.lowerDaisTop - 0.024, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.248, 0.012, 10, 64]} />
        <meshPhysicalMaterial color="#C8A562" metalness={0.92} roughness={0.22} clearcoat={0.25} />
      </mesh>

      <mesh geometry={assets.upperDaisGeo} position={[0, EL.upperDaisBottom, 0]} receiveShadow>
        <meshStandardMaterial
          map={assets.bluestone.map}
          bumpMap={assets.bluestone.bumpMap}
          bumpScale={0.01}
          color="#E5E8EE"
          roughness={0.68}
          metalness={0.08}
        />
      </mesh>
      {/* Brass riser trim inlaid flush around upper dais lip */}
      <mesh position={[0, EL.upperDaisTop - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.668, 0.011, 10, 56]} />
        <meshPhysicalMaterial color="#D1AF6D" metalness={0.92} roughness={0.2} clearcoat={0.28} />
      </mesh>

      {/* Engraved brass compass/date ring flush on upper dais deck */}
      <mesh
        position={[0, EL.upperDaisTop + 0.004, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[3.16, 3.16]} />
        <meshStandardMaterial
          map={assets.daisRing}
          transparent
          metalness={0.85}
          roughness={0.28}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Soft dark grounding AO skirt directly around the stele base */}
      <mesh position={[0, EL.upperDaisTop + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 1.02, 32]} />
        <meshBasicMaterial color="#0A0B0E" transparent opacity={0.34} depthWrite={false} />
      </mesh>

      {/* 4 low recessed architectural brass uplight fixtures flanking the dais */}
      {uplightAngles.map((ang, idx) => {
        const r = 1.44;
        return (
          <group
            key={`memorial-uplight-${idx}`}
            position={[Math.cos(ang) * r, EL.upperDaisTop, Math.sin(ang) * r]}
            rotation={[0, -ang + Math.PI * 0.5, 0]}
          >
            <mesh position={[0, 0.022, 0]}>
              <cylinderGeometry args={[0.072, 0.088, 0.044, 18]} />
              <meshStandardMaterial color="#3A3126" metalness={0.84} roughness={0.34} />
            </mesh>
            <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.052, 16]} />
              <meshBasicMaterial color="#FFE3A8" />
            </mesh>
          </group>
        );
      })}

      {/* 2 subtle dark-bronze remembrance candle lanterns flanking the front-corners of the dais */}
      {[-1.58, 1.58].map((lx, idx) => (
        <group key={`memorial-lantern-${idx}`} position={[lx, EL.lowerDaisTop, 1.08]}>
          {/* Heavy stepped bronze plinth foot */}
          <mesh position={[0, 0.025, 0]} castShadow={!isSoftwareGl}>
            <cylinderGeometry args={[0.11, 0.135, 0.05, 16]} />
            <meshStandardMaterial color="#3D3122" metalness={0.84} roughness={0.36} />
          </mesh>
          {/* Slender fluted vertical bronze standard */}
          <mesh position={[0, 0.34, 0]} castShadow={!isSoftwareGl}>
            <cylinderGeometry args={[0.024, 0.032, 0.58, 12]} />
            <meshStandardMaterial color="#4D3D27" metalness={0.86} roughness={0.3} />
          </mesh>
          {/* Brass collar & glass hurricane cup */}
          <mesh position={[0, 0.64, 0]}>
            <cylinderGeometry args={[0.082, 0.055, 0.045, 16]} />
            <meshPhysicalMaterial color="#C8A562" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.072, 0.072, 0.14, 16, 1, true]} />
            <meshStandardMaterial
              color="#FFE9C2"
              transparent
              opacity={0.26}
              roughness={0.12}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Animated teardrop votive flame inside lantern */}
          <group
            ref={(el) => {
              lanternFlameRefs.current[idx] = el;
            }}
            position={[0, 0.684, 0]}
          >
            <mesh position={[0, 0.026, 0]}>
              <coneGeometry args={[0.015, 0.058, 10]} />
              <meshBasicMaterial color="#FFB03A" toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.012, 0]}>
              <sphereGeometry args={[0.015, 10, 10]} />
              <meshBasicMaterial color="#FFF3C0" toneMapped={false} />
            </mesh>
          </group>
          {/* Soft warm additive glow halo inside the hurricane glass cup */}
          <sprite
            ref={(el) => {
              lanternHaloRefs.current[idx] = el;
            }}
            position={[0, 0.715, 0]}
            scale={[0.24, 0.28, 1]}
            renderOrder={4}
          >
            <spriteMaterial
              map={assets.haloTex}
              transparent
              opacity={0.54}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </sprite>
          {/* Brass top rim & four delicate vertical lantern struts */}
          <mesh position={[0, 0.79, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.072, 0.009, 8, 24]} />
            <meshPhysicalMaterial color="#C8A562" metalness={0.92} roughness={0.2} />
          </mesh>
          {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((a, sIdx) => (
            <mesh
              key={`strut-${sIdx}`}
              position={[Math.cos(a) * 0.072, 0.72, Math.sin(a) * 0.072]}
            >
              <cylinderGeometry args={[0.0035, 0.0035, 0.145, 6]} />
              <meshStandardMaterial color="#6D5632" metalness={0.88} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ================================================================= */}
      {/* 2. CLASSICAL CARVED LIMESTONE CENOTAPH STELE (MULTI-PART)         */}
      {/* ================================================================= */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onActivate?.();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverLabel?.('Hall of Remembrance Stele · Open 1914–1945 Timeline & Lives');
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
          onHoverLabel?.(null);
        }}
      >
        {/* Stepped dark bluestone base shoe */}
        <mesh position={[0, EL.steleBaseBottom + 0.07, 0]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[1.64, 0.14, 0.96]} />
          <meshStandardMaterial
            map={assets.bluestone.map}
            bumpMap={assets.bluestone.bumpMap}
            bumpScale={0.01}
            color="#D0D4DC"
            roughness={0.72}
          />
        </mesh>
        {/* Recessed brass shadow-reveal collar */}
        <mesh position={[0, EL.steleBaseBottom + 0.155, 0]}>
          <boxGeometry args={[1.48, 0.03, 0.84]} />
          <meshPhysicalMaterial color="#B89352" metalness={0.9} roughness={0.26} />
        </mesh>
        {/* Molded limestone dado base block */}
        <mesh position={[0, EL.steleBaseBottom + 0.225, 0]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[1.42, 0.11, 0.8]} />
          <meshStandardMaterial
            map={assets.stone.map}
            bumpMap={assets.stone.bumpMap}
            bumpScale={0.015}
            roughnessMap={assets.stone.roughnessMap}
            color="#FFFFFF"
            roughness={0.72}
          />
        </mesh>

        {/* Main honed Portland limestone shaft */}
        <mesh position={[0, shaftMidY, 0]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[1.26, shaftH, 0.66]} />
          <meshStandardMaterial
            map={assets.stone.map}
            bumpMap={assets.stone.bumpMap}
            bumpScale={0.018}
            roughnessMap={assets.stone.roughnessMap}
            color="#FFFFFF"
            roughness={0.68}
          />
        </mesh>

        {/* Four corner architectural chamfered pilasters framing the shaft */}
        {[-0.6, 0.6].map((px) =>
          [-0.315, 0.315].map((pz) => (
            <mesh
              key={`stele-pilaster-${px}-${pz}`}
              position={[px, shaftMidY, pz]}
              castShadow={!isSoftwareGl}
              receiveShadow
            >
              <boxGeometry args={[0.14, shaftH - 0.02, 0.1]} />
              <meshStandardMaterial
                map={assets.stone.map}
                bumpMap={assets.stone.bumpMap}
                bumpScale={0.016}
                color="#F2ECE0"
                roughness={0.64}
              />
            </mesh>
          ))
        )}

        {/* Recessed vertical decorative bronze side-flutes on left & right faces */}
        {[-0.635, 0.635].map((sx, idx) => (
          <group key={`stele-flank-${idx}`} position={[sx, shaftMidY + 0.06, 0]}>
            {[-0.14, 0, 0.14].map((fz, j) => (
              <mesh key={`flute-${j}`} position={[0, 0, fz]}>
                <boxGeometry args={[0.018, shaftH - 0.38, 0.024]} />
                <meshStandardMaterial color="#8F7344" metalness={0.86} roughness={0.32} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Front engraved bronze epitaph plaque in beveled bronze frame */}
        <group position={[0, shaftMidY + 0.12, 0.335]}>
          {/* Outer bronze molded bezel */}
          <mesh>
            <boxGeometry args={[0.88, 1.06, 0.036]} />
            <meshPhysicalMaterial
              color="#7D6238"
              metalness={0.88}
              roughness={0.28}
              clearcoat={0.22}
            />
          </mesh>
          {/* Engraved dark-bronze inscription face */}
          <mesh position={[0, 0, 0.021]}>
            <planeGeometry args={[0.8, 0.98]} />
            <meshStandardMaterial
              map={assets.plaqueFront}
              color="#FFFFFF"
              metalness={0.58}
              roughness={0.38}
            />
          </mesh>
          {/* Four corner cast-bronze rivet bosses */}
          {[-0.36, 0.36].map((rx) =>
            [-0.44, 0.44].map((ry) => (
              <mesh key={`rivet-f-${rx}-${ry}`} position={[rx, ry, 0.026]}>
                <sphereGeometry args={[0.012, 8, 8]} />
                <meshPhysicalMaterial color="#DFC48D" metalness={0.94} roughness={0.18} />
              </mesh>
            ))
          )}
        </group>

        {/* Rear engraved bronze witness plaque (museum quality from 360°) */}
        <group position={[0, shaftMidY + 0.12, -0.335]} rotation={[0, Math.PI, 0]}>
          <mesh>
            <boxGeometry args={[0.86, 1.04, 0.034]} />
            <meshPhysicalMaterial color="#7D6238" metalness={0.88} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, 0.019]}>
            <planeGeometry args={[0.78, 0.96]} />
            <meshStandardMaterial
              map={assets.plaqueBack}
              color="#FFFFFF"
              metalness={0.58}
              roughness={0.38}
            />
          </mesh>
        </group>

        {/* Sculpted cast-bronze memorial laurel wreath with overlapping leaves & poppy clasp */}
        <group position={[0, EL.shaftBottom + 0.21, 0.342]} scale={[0.92, 0.92, 0.92]}>
          <mesh geometry={assets.leftLaurelGeo}>
            <meshPhysicalMaterial color="#8A6C3B" metalness={0.9} roughness={0.3} />
          </mesh>
          <mesh geometry={assets.rightLaurelGeo}>
            <meshPhysicalMaterial color="#8A6C3B" metalness={0.9} roughness={0.3} />
          </mesh>
          {laurelLeaves.map((leaf, idx) => (
            <mesh
              key={`laurel-leaf-${idx}`}
              geometry={assets.leafGeo}
              position={leaf.pos}
              rotation={leaf.rot}
              scale={leaf.scale}
            >
              <meshPhysicalMaterial
                color={idx % 2 === 0 ? '#B99450' : '#9F7D40'}
                metalness={0.9}
                roughness={0.24}
              />
            </mesh>
          ))}
          {/* Sculpted 4-petal crimson remembrance poppy clasp at wreath base */}
          <group position={[0, -0.142, 0.016]}>
            {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((pa, pIdx) => (
              <mesh
                key={`poppy-petal-${pIdx}`}
                position={[Math.cos(pa) * 0.02, Math.sin(pa) * 0.02, 0]}
                rotation={[Math.PI * 0.5, 0, pa]}
              >
                <cylinderGeometry args={[0.021, 0.016, 0.009, 12]} />
                <meshStandardMaterial color="#8E1F1A" roughness={0.58} metalness={0.08} />
              </mesh>
            ))}
            <mesh position={[0, 0, 0.006]} rotation={[Math.PI * 0.5, 0, 0]}>
              <cylinderGeometry args={[0.011, 0.011, 0.009, 10]} />
              <meshStandardMaterial color="#181412" roughness={0.76} />
            </mesh>
          </group>
        </group>

        {/* Necking band & bronze fillet beneath cornice */}
        <mesh position={[0, EL.corniceBottom - 0.028, 0]}>
          <boxGeometry args={[1.32, 0.036, 0.72]} />
          <meshPhysicalMaterial color="#B69150" metalness={0.9} roughness={0.24} />
        </mesh>

        {/* Stepped neoclassical projecting cornice crown */}
        <mesh position={[0, EL.corniceBottom + 0.045, 0]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[1.42, 0.09, 0.8]} />
          <meshStandardMaterial
            map={assets.stone.map}
            bumpMap={assets.stone.bumpMap}
            bumpScale={0.014}
            color="#EFE8DB"
            roughness={0.62}
          />
        </mesh>
        <mesh position={[0, EL.corniceBottom + 0.145, 0]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[1.56, 0.11, 0.92]} />
          <meshStandardMaterial
            map={assets.stone.map}
            bumpMap={assets.stone.bumpMap}
            bumpScale={0.014}
            color="#F5EFE3"
            roughness={0.58}
          />
        </mesh>

        {/* Dark cast-bronze heat-shield apron seated atop the limestone cornice */}
        <mesh position={[0, EL.corniceTop + 0.015, 0]} receiveShadow>
          <boxGeometry args={[1.18, 0.03, 0.72]} />
          <meshStandardMaterial
            map={assets.bronze.map}
            bumpMap={assets.bronze.bumpMap}
            bumpScale={0.008}
            color="#FFFFFF"
            metalness={0.82}
            roughness={0.38}
          />
        </mesh>

        {/* Four corner cast-bronze finial studs pinning the heat-shield apron */}
        {[-0.51, 0.51].map((fx) =>
          [-0.29, 0.29].map((fz) => (
            <mesh key={`apron-bolt-${fx}-${fz}`} position={[fx, EL.apronTop + 0.014, fz]}>
              <cylinderGeometry args={[0.022, 0.028, 0.028, 12]} />
              <meshPhysicalMaterial color="#C8A562" metalness={0.92} roughness={0.22} />
            </mesh>
          ))
        )}
      </group>

      {/* ================================================================= */}
      {/* 3. SCULPTED CAST-BRONZE ETERNAL FLAME BRAZIER                     */}
      {/* ================================================================= */}
      <group position={[0, EL.brazierFootY, 0]}>
        {/* Main lathe-turned gadrooned chalice body */}
        <mesh geometry={assets.brazierGeo} castShadow={!isSoftwareGl} receiveShadow>
          <meshPhysicalMaterial
            map={assets.bronze.map}
            roughnessMap={assets.bronze.roughnessMap}
            bumpMap={assets.bronze.bumpMap}
            bumpScale={0.012}
            color="#FFFFFF"
            metalness={0.88}
            roughness={0.32}
            clearcoat={0.24}
            clearcoatRoughness={0.35}
          />
        </mesh>

        {/* Burnished antique-brass waist collar ring */}
        <mesh position={[0, 0.106, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.252, 0.012, 10, 40]} />
          <meshPhysicalMaterial color="#D6B572" metalness={0.94} roughness={0.18} clearcoat={0.35} />
        </mesh>

        {/* Burnished antique-brass top rolled rim highlight */}
        <mesh position={[0, 0.396, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.456, 0.016, 12, 56]} />
          <meshPhysicalMaterial color="#D8B673" metalness={0.94} roughness={0.17} clearcoat={0.4} />
        </mesh>

        {/* 12 radial sculpted gadroon ribs hugging the bowl belly */}
        {ribAngles.map((ang, idx) => (
          <mesh
            key={`brazier-rib-${idx}`}
            geometry={assets.ribGeo}
            rotation={[0, ang, 0]}
          >
            <meshPhysicalMaterial color="#9E7C44" metalness={0.9} roughness={0.24} />
          </mesh>
        ))}

        {/* 4 forged scroll-bronze buttress feet stabilizing the bowl */}
        {scrollAngles.map((ang, idx) => (
          <mesh
            key={`brazier-scroll-${idx}`}
            geometry={assets.scrollGeo}
            rotation={[0, ang, 0]}
            castShadow={!isSoftwareGl}
          >
            <meshPhysicalMaterial color="#876939" metalness={0.88} roughness={0.28} />
          </mesh>
        ))}

        {/* Recessed glowing charcoal & ember ash pan inside the brazier */}
        <mesh position={[0, EL.coalBedY - EL.brazierFootY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.315, 28]} />
          <meshStandardMaterial
            ref={coalMatRef}
            map={assets.coal.map}
            emissiveMap={assets.coal.emissiveMap}
            emissive="#FF6A14"
            emissiveIntensity={1.98}
            color="#FFFFFF"
            roughness={0.92}
            metalness={0.05}
            toneMapped={false}
          />
        </mesh>

        {/* Jagged dark charcoal chunks resting around the burner ring */}
        {coalChunks.map((c, idx) => (
          <mesh
            key={`coal-chunk-${idx}`}
            position={[c.pos[0], EL.coalBedY - EL.brazierFootY + c.pos[1], c.pos[2]]}
            rotation={c.rot}
            scale={c.scale}
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#1A1513"
              emissive="#F04E06"
              emissiveIntensity={c.emberGlow * 1.25}
              roughness={0.94}
              metalness={0.04}
            />
          </mesh>
        ))}

        {/* Concentric brass gas-ring burner nozzle inside the coals */}
        <mesh position={[0, EL.nozzleY - EL.brazierFootY, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.105, 0.016, 10, 28]} />
          <meshPhysicalMaterial
            ref={burnerMatRef}
            color="#C9A258"
            metalness={0.92}
            roughness={0.24}
            emissive="#FF680A"
            emissiveIntensity={0.66}
          />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 4. REALISTIC MULTI-LAYERED VOLUMETRIC GLSL ETERNAL FLAME          */}
      {/* ================================================================= */}
      <group ref={flameGroupRef} position={[0, EL.flameBaseY, 0]}>
        {/* Tall wispy outer licking tongue */}
        <mesh
          geometry={assets.wispFlameGeo}
          material={flameMaterials.wisp}
          position={[-0.022, 0.01, -0.014]}
          rotation={[-0.04, 2.3, 0.08]}
          renderOrder={3}
        />
        {/* Outer turbulent amber-tangerine envelope */}
        <mesh geometry={assets.outerFlameGeo} material={flameMaterials.outer} renderOrder={4} />
        {/* Secondary licking side tongue for authentic asymmetry */}
        <mesh
          geometry={assets.midFlameGeo}
          material={flameMaterials.mid}
          position={[0.048, 0.016, 0.014]}
          rotation={[0.06, 1.1, -0.15]}
          scale={[0.92, 0.9, 0.92]}
          renderOrder={5}
        />
        {/* Hot incandescent pale-gold inner flame core */}
        <mesh
          geometry={assets.coreFlameGeo}
          material={flameMaterials.core}
          position={[-0.012, 0.008, 0]}
          renderOrder={6}
        />
      </group>

      {/* Multi-tier additive atmospheric fire glow */}
      {/* 1. Tight incandescent white-gold core bloom above the gas nozzle */}
      <sprite
        ref={coreGlowRef}
        position={[0, EL.flameBaseY + 0.18, 0.02]}
        scale={[0.82, 0.66, 1]}
        renderOrder={4}
      >
        <spriteMaterial
          map={assets.coreGlowTex}
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      {/* 2. Tall golden-amber aura hugging the flame body & rim */}
      <sprite
        ref={haloRef}
        position={[0, EL.flameBaseY + 0.36, -0.04]}
        scale={[1.62, 1.92, 1]}
        renderOrder={2}
      >
        <spriteMaterial
          map={assets.haloTex}
          transparent
          opacity={0.66}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      {/* 3. Wide warm amber atmospheric bloom radiating behind the chalice */}
      <sprite
        ref={wallGlowRef}
        position={[0, EL.flameBaseY + 0.48, -0.26]}
        scale={[3.75, 3.22, 1]}
        renderOrder={1}
      >
        <spriteMaterial
          map={assets.haloTex}
          transparent
          opacity={0.42}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      {/* Soft round rising incandescent ember sparks */}
      <points
        ref={sparksRef}
        geometry={sparkData.geo}
        position={[0, EL.flameBaseY + 0.16, 0]}
        renderOrder={7}
      >
        <pointsMaterial
          ref={sparkMatRef}
          map={assets.emberTex}
          color="#FFBC48"
          size={0.095}
          sizeAttenuation
          transparent
          opacity={0.94}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      {/* Interactive drifting translucent smoke plume rising above the brazier */}
      {smokeDrift && (
        <points
          ref={smokeRef}
          geometry={smokeData.geo}
          position={[0, EL.flameBaseY + 0.38, -0.02]}
          renderOrder={3}
        >
          <pointsMaterial
            map={assets.smokeTex}
            color="#E8DFD1"
            size={1.25}
            sizeAttenuation
            transparent
            opacity={0.46}
            depthWrite={false}
          />
        </points>
      )}

      {/* Warm dynamic firelight raking the bronze rim, scroll feet, cornice & inscription */}
      <pointLight
        ref={flameLightRef}
        position={[0, EL.flameLightY, 0.18]}
        intensity={6.2}
        distance={14}
        decay={1.5}
        color="#FFB550"
      />
      {/* Warm flickering wall-bounce light illuminating the dark charcoal sanctuary wall behind */}
      <pointLight
        ref={wallLightRef}
        position={[0, EL.flameLightY + 0.42, -3.4]}
        intensity={10.5}
        distance={18}
        decay={1.2}
        color="#FF8A22"
      />
      {/* Gentle lower grazing bounce light to keep front bronze tablet legible */}
      <pointLight
        position={[0, 1.25, 1.35]}
        intensity={0.95}
        distance={4.2}
        decay={2}
        color="#FFE2B2"
      />
    </group>
  );
}
