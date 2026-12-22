import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  getBattleTacticalCrossSection,
  seededSketchOffset,
  type CrossSectionFeature,
  type CrossSectionHatchStyle,
  type TacticalCrossSectionDef,
} from '../../utils/battleTacticalCrossSections';

function drawSketchLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number,
  wobble = 0.9
) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.min(20, Math.round(dist / 18)));
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const jx = i === steps ? 0 : seededSketchOffset(seed, i * 2, wobble);
    const jy = i === steps ? 0 : seededSketchOffset(seed, i * 2 + 1, wobble);
    ctx.lineTo(x1 + (x2 - x1) * t + jx, y1 + (y2 - y1) * t + jy);
  }
  ctx.stroke();
}

function drawStratumHatch(
  ctx: CanvasRenderingContext2D,
  style: CrossSectionHatchStyle,
  inkHex: string,
  left: number,
  top: number,
  width: number,
  height: number,
  seed: number
) {
  ctx.save();
  ctx.strokeStyle = inkHex;
  ctx.fillStyle = inkHex;
  ctx.globalAlpha = style === 'water' ? 0.34 : 0.28;
  ctx.lineWidth = 1;

  if (style === 'chalk') {
    for (let x = left - height; x < left + width + height; x += 14) {
      drawSketchLine(ctx, x, top, x - height * 0.55, top + height, seed + x * 0.1, 0.7);
    }
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 65; i++) {
      const rx = left + ((seededSketchOffset(seed + 5, i, 0.5) + 0.5) * width);
      const ry = top + ((seededSketchOffset(seed + 19, i, 0.5) + 0.5) * height);
      ctx.fillRect(rx, ry, 2, 1.5);
    }
  } else if (style === 'clay') {
    for (let y = top + 7; y < top + height; y += 11) {
      for (let x = left + 4; x < left + width - 10; x += 26) {
        const dx = seededSketchOffset(seed + y, x, 3.2);
        drawSketchLine(ctx, x + dx, y, x + dx + 13, y + 0.5, seed + x + y, 0.5);
      }
    }
  } else if (style === 'concrete') {
    for (let x = left - height; x < left + width; x += 12) {
      drawSketchLine(ctx, x, top, x + height * 0.7, top + height, seed + x * 0.2, 0.5);
    }
    ctx.globalAlpha = 0.36;
    for (let i = 0; i < 90; i++) {
      const rx = left + ((seededSketchOffset(seed + 3, i, 0.5) + 0.5) * width);
      const ry = top + ((seededSketchOffset(seed + 11, i, 0.5) + 0.5) * height);
      ctx.beginPath();
      ctx.arc(rx, ry, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'water') {
    for (let y = top + 8; y < top + height; y += 12) {
      const offset = seededSketchOffset(seed, y, 8);
      drawSketchLine(ctx, left + offset, y, left + width, y, seed + y, 0.8);
    }
  } else if (style === 'sand') {
    ctx.globalAlpha = 0.32;
    for (let i = 0; i < 160; i++) {
      const rx = left + ((seededSketchOffset(seed + 23, i, 0.5) + 0.5) * width);
      const ry = top + ((seededSketchOffset(seed + 31, i, 0.5) + 0.5) * height);
      ctx.fillRect(rx, ry, 1.6, 1.6);
    }
  } else {
    for (let x = left - height; x < left + width + height; x += 10) {
      drawSketchLine(ctx, x, top, x + height, top + height, seed + x * 0.3, 0.4);
    }
  }
  ctx.restore();
}

function drawFeature(
  ctx: CanvasRenderingContext2D,
  f: CrossSectionFeature,
  plotL: number,
  plotT: number,
  plotW: number,
  plotH: number,
  seed: number
) {
  const cx = plotL + f.nx * plotW;
  const cy = plotT + f.ny * plotH;
  const fw = f.width * plotW;
  const fh = f.height * plotH;

  ctx.save();
  if (f.kind === 'waterline') {
    ctx.fillStyle = 'rgba(72, 114, 140, 0.28)';
    ctx.fillRect(cx - fw / 2, cy, fw, plotT + plotH - cy);
    ctx.strokeStyle = '#2B4A5E';
    ctx.lineWidth = 1.6;
    for (let y = cy + 8; y < plotT + plotH - 8; y += 12) {
      drawSketchLine(ctx, cx - fw / 2 + 4, y, cx + fw / 2 - 4, y, seed + y, 1.0);
    }
  } else if (f.kind === 'radar_cone') {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, fw * 0.8);
    grad.addColorStop(0, 'rgba(182, 128, 42, 0.34)');
    grad.addColorStop(1, 'rgba(182, 128, 42, 0.04)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - fw * 0.88, cy - fh * 0.85);
    ctx.quadraticCurveTo(cx - fw * 0.48, cy - fh * 1.08, cx - fw * 0.06, cy - fh * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8F6320';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.setLineDash([]);
    // Mast vertical truss
    ctx.strokeStyle = '#2A2520';
    ctx.lineWidth = 2;
    drawSketchLine(ctx, cx, cy + 28, cx, cy - fh * 0.32, seed + 2, 0.4);
  } else if (f.kind === 'fire_arc') {
    ctx.strokeStyle = '#8C2D23';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - fw * 0.5, cy + fh * 0.4);
    ctx.quadraticCurveTo(cx, cy - fh * 0.65, cx + fw * 0.5, cy + fh * 0.35);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (f.kind === 'fort_vault' || f.kind === 'bunker') {
    ctx.fillStyle = f.kind === 'fort_vault' ? '#ECE4D2' : '#B7B1A4';
    ctx.fillRect(cx - fw / 2, cy - fh / 2, fw, fh);
    ctx.strokeStyle = '#241F1A';
    ctx.lineWidth = 2.2;
    drawSketchLine(ctx, cx - fw / 2, cy - fh / 2, cx + fw / 2, cy - fh / 2, seed + 3, 0.6);
    drawSketchLine(ctx, cx + fw / 2, cy - fh / 2, cx + fw / 2, cy + fh / 2, seed + 4, 0.6);
    drawSketchLine(ctx, cx + fw / 2, cy + fh / 2, cx - fw / 2, cy + fh / 2, seed + 5, 0.6);
    drawSketchLine(ctx, cx - fw / 2, cy + fh / 2, cx - fw / 2, cy - fh / 2, seed + 6, 0.6);
    if (f.kind === 'fort_vault') {
      ctx.strokeStyle = '#4B4135';
      ctx.lineWidth = 1.1;
      for (let rx = cx - fw / 2 + 12; rx < cx + fw / 2 - 6; rx += 18) {
        drawSketchLine(ctx, rx, cy - fh / 2 + 4, rx, cy + fh / 2 - 4, seed + rx, 0.4);
      }
    }
  } else if (f.kind === 'trench') {
    ctx.strokeStyle = '#4C3620';
    ctx.lineWidth = 2.4;
    drawSketchLine(ctx, cx - fw / 2, cy - fh * 0.4, cx - fw * 0.36, cy + fh * 0.4, seed + 9, 0.5);
    drawSketchLine(ctx, cx - fw * 0.36, cy + fh * 0.4, cx + fw * 0.36, cy + fh * 0.4, seed + 10, 0.5);
    drawSketchLine(ctx, cx + fw * 0.36, cy + fh * 0.4, cx + fw / 2, cy - fh * 0.4, seed + 11, 0.5);
  } else if (f.kind === 'duckboard') {
    ctx.fillStyle = '#755333';
    ctx.fillRect(cx - fw / 2, cy - fh / 2, fw, Math.max(5, fh));
    ctx.strokeStyle = '#2A1D12';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - fw / 2, cy - fh / 2, fw, Math.max(5, fh));
  } else if (f.kind === 'seawall') {
    ctx.fillStyle = '#A8A396';
    ctx.fillRect(cx - fw / 2, cy - fh / 2, fw, fh);
    ctx.strokeStyle = '#26231F';
    ctx.lineWidth = 2.1;
    ctx.strokeRect(cx - fw / 2, cy - fh / 2, fw, fh);
  } else if (f.kind === 'minefield') {
    ctx.strokeStyle = '#6D2C22';
    ctx.lineWidth = 1.6;
    for (let x = cx - fw / 2 + 8; x < cx + fw / 2; x += 20) {
      drawSketchLine(ctx, x - 6, cy + 6, x + 6, cy - 6, seed + x, 0.4);
      drawSketchLine(ctx, x + 6, cy + 6, x - 6, cy - 6, seed + x + 1, 0.4);
    }
  } else if (f.kind === 'hull') {
    ctx.fillStyle = '#8F8D88';
    ctx.beginPath();
    ctx.moveTo(cx - fw / 2, cy - fh * 0.38);
    ctx.lineTo(cx + fw / 2, cy - fh * 0.38);
    ctx.lineTo(cx + fw * 0.38, cy + fh * 0.48);
    ctx.lineTo(cx - fw * 0.38, cy + fh * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#211F1C';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = '#DFD6C3';
    ctx.fillRect(cx - fw * 0.28, cy - fh * 0.14, fw * 0.56, fh * 0.42);
    ctx.strokeStyle = '#332C24';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - fw * 0.28, cy - fh * 0.14, fw * 0.56, fh * 0.42);
  }

  if (f.label) {
    ctx.font = '700 11px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = '#2C251D';
    ctx.textAlign = 'center';
    ctx.fillText(f.label, cx, cy - fh * 0.58 - 6);
  }
  ctx.restore();
}

export function renderTacticalCrossSectionToCanvas(
  canvas: HTMLCanvasElement,
  def: TacticalCrossSectionDef,
  activeHotspotNum?: number | null
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const seed = def.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 100);

  // Aged rag parchment background with subtle warm edge vignette
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.1, w * 0.5, h * 0.5, w * 0.72);
  bgGrad.addColorStop(0, '#F7F0E0');
  bgGrad.addColorStop(0.75, '#EDE2C9');
  bgGrad.addColorStop(1, '#DED0B0');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Fine drafting grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(116, 98, 68, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < w - 32; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 90);
    ctx.lineTo(gx, h - 54);
    ctx.stroke();
  }
  for (let gy = 90; gy < h - 54; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(48, gy);
    ctx.lineTo(w - 32, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Outer cartographic ink border
  ctx.strokeStyle = '#332B21';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(16, 16, w - 32, h - 32);
  ctx.strokeStyle = '#8F7143';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(23, 23, w - 46, h - 46);

  // Header block
  ctx.fillStyle = '#7A5B2C';
  ctx.font = '700 13px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(def.code, 42, 48);

  ctx.fillStyle = '#1E1914';
  ctx.font = '700 24px Georgia, "Times New Roman", serif';
  ctx.fillText(def.title, 42, 76, w - 260);

  ctx.fillStyle = '#4B4135';
  ctx.font = '600 12px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(def.scaleLabel, w - 42, 48);
  ctx.fillText(def.datumLabel, w - 42, 68);

  // Plot area
  const plotL = 46;
  const plotT = 96;
  const plotW = w - 92;
  const plotH = h - 160;

  const sampleProfileY = (nx: number) => {
    const pts = def.profile;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      if (nx >= x1 && nx <= x2) {
        const t = x2 === x1 ? 0 : (nx - x1) / (x2 - x1);
        return y1 + (y2 - y1) * t;
      }
    }
    return pts[pts.length - 1][1];
  };

  // Clip terrain interior to draw hand-hatched strata
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(plotL, plotT + plotH);
  for (let i = 0; i < def.profile.length; i++) {
    const [nx, ny] = def.profile[i];
    ctx.lineTo(plotL + nx * plotW, plotT + ny * plotH);
  }
  ctx.lineTo(plotL + plotW, plotT + plotH);
  ctx.closePath();
  ctx.clip();

  def.strata.forEach((s, idx) => {
    const bandTop = plotT + plotH * 0.25 + s.depthRatioTop * plotH * 0.75;
    const bandBot = plotT + plotH * 0.25 + s.depthRatioBottom * plotH * 0.75;
    ctx.fillStyle = s.fillHex;
    ctx.fillRect(plotL, bandTop, plotW, bandBot - bandTop + 4);
    drawStratumHatch(ctx, s.hatchStyle, s.inkHex, plotL, bandTop, plotW, bandBot - bandTop, seed + idx * 41);

    // Subtle ink seam between strata
    ctx.strokeStyle = '#3B3126';
    ctx.lineWidth = 1.2;
    drawSketchLine(ctx, plotL, bandTop, plotL + plotW, bandTop, seed + idx * 77, 1.4);

    // Stratum caption pinned softly to lower left of band
    if (bandBot - bandTop >= 28) {
      ctx.font = '700 10px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(34, 28, 22, 0.76)';
      ctx.textAlign = 'left';
      const labelY = Math.min(plotT + plotH - 12, Math.max(bandTop + 18, bandTop + (bandBot - bandTop) * 0.54));
      if (labelY >= sampleProfileY(0.1) * plotH + plotT + 14) {
        ctx.fillText(s.label, plotL + 12, labelY);
      }
    }
  });
  ctx.restore();

  // Hand-inked topographic profile ridge stroke
  ctx.strokeStyle = '#201A14';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  def.profile.forEach(([nx, ny], idx) => {
    const px = plotL + nx * plotW;
    const py = plotT + ny * plotH + seededSketchOffset(seed, idx + 20, 0.9);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Tactical structural features
  def.features.forEach((f, idx) => drawFeature(ctx, f, plotL, plotT, plotW, plotH, seed + idx * 29));

  // Elevation margin scale ruler
  ctx.fillStyle = '#4A3F32';
  ctx.font = '600 10px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(def.elevationMax, plotL - 36, plotT + 20);
  ctx.fillText(def.elevationMin, plotL - 36, plotT + plotH - 6);

  // Numbered brass/ink callout badges
  def.callouts.forEach((c) => {
    const cx = plotL + c.nx * plotW;
    const cy = plotT + c.ny * plotH;
    const isActive = activeHotspotNum === c.number;

    ctx.beginPath();
    ctx.arc(cx, cy, isActive ? 16 : 13, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? '#1B1D21' : '#C9A25B';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = isActive ? '#F5D692' : '#2A2218';
    ctx.stroke();

    ctx.fillStyle = isActive ? '#F5D692' : '#181410';
    ctx.font = '700 14px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(c.number), cx, cy + 0.5);
  });

  // Footer legend strip
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#332B21';
  ctx.font = '500 11.5px Georgia, "Times New Roman", serif';
  ctx.fillText(def.subtitle, 42, h - 30);
}

export function useTacticalCrossSectionTexture(
  battleId: string,
  period: 'ww1' | 'ww2',
  activeHotspotNum?: number | null
): THREE.CanvasTexture | null {
  const def = useMemo(() => getBattleTacticalCrossSection(battleId, period), [battleId, period]);

  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 576;
    renderTacticalCrossSectionToCanvas(canvas, def, activeHotspotNum);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }, [def, activeHotspotNum]);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  return tex;
}

export function TacticalCrossSectionCard({
  battleId,
  period,
  activeHotspotNum,
  onSelectCallout,
}: {
  battleId: string;
  period: 'ww1' | 'ww2';
  activeHotspotNum?: number | null;
  onSelectCallout?: (num: 1 | 2 | 3) => void;
}) {
  const def = useMemo(() => getBattleTacticalCrossSection(battleId, period), [battleId, period]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    renderTacticalCrossSectionToCanvas(canvasRef.current, def, activeHotspotNum);
  }, [def, activeHotspotNum]);

  return (
    <div className="w-full rounded-none border border-[#0B0B0B] bg-[#FFFFFF] overflow-hidden">
      <canvas
        ref={canvasRef}
        width={1024}
        height={576}
        className="w-full h-auto block"
        aria-label={`Hand-drawn tactical cross-section: ${def.title}`}
      />
      <div className="border-t border-[#0B0B0B] bg-[#FFFFFF] px-3 py-2 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold">
            Section Callouts
          </span>
          <div className="inline-flex items-center gap-1">
            {def.callouts.map((c) => {
              const isActive = activeHotspotNum === c.number;
              return (
                <button
                  key={c.number}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => onSelectCallout?.(c.number)}
                  title={`${c.number}. ${c.label}`}
                  className={`w-5 h-5 rounded-none font-mono text-[10px] font-bold border transition-colors cursor-pointer flex items-center justify-center ${
                    isActive
                      ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border-[#0B0B0B] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2]'
                  }`}
                >
                  {c.number}
                </button>
              );
            })}
          </div>
        </div>
        {(() => {
          const active =
            def.callouts.find((c) => c.number === activeHotspotNum) ?? def.callouts[0];
          if (!active) return null;
          return (
            <p className="text-[10.5px] leading-snug text-[#333333]">
              <strong className="font-mono font-semibold text-[#0B0B0B]">
                {active.number}. {active.label}:
              </strong>{' '}
              {active.note}
            </p>
          );
        })()}
      </div>
    </div>
  );
}
