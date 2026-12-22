export type NavDragMode = 'rotate' | 'pan';

export const LOUPE_ZOOM_LEVELS = [1.8, 2.4, 3.2] as const;
export type LoupeZoomLevel = (typeof LOUPE_ZOOM_LEVELS)[number];

export const LOUPE_DIAMETER_PX = 188;

export interface PanBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export const DEFAULT_PAN_BOUNDS: PanBounds = {
  minX: -1.65,
  maxX: 1.65,
  minY: 0.05,
  maxY: 1.85,
  minZ: -1.65,
  maxZ: 1.65,
};

/**
 * Clamps the 3D inspection target inside safe bounds around the plinth so
 * panning cannot lose the artifact off-screen.
 */
export function clampPanTarget(
  x: number,
  y: number,
  z: number,
  bounds: PanBounds = DEFAULT_PAN_BOUNDS
): { x: number; y: number; z: number } {
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, y)),
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, z)),
  };
}

/**
 * Cycles through curated optical loupe magnification steps.
 */
export function cycleLoupeZoom(current: LoupeZoomLevel): LoupeZoomLevel {
  const idx = LOUPE_ZOOM_LEVELS.indexOf(current);
  return LOUPE_ZOOM_LEVELS[(idx + 1) % LOUPE_ZOOM_LEVELS.length];
}

export interface TextLoupeTransform {
  clampedX: number;
  clampedY: number;
  lensLeft: number;
  lensTop: number;
  contentTranslateX: number;
  contentTranslateY: number;
}

/**
 * Computes CSS positioning for the circular brass magnifying glass and its
 * inner scaled vector-text clone so the exact pixel beneath the cursor sits
 * dead-center inside the lens, accounting for container scroll offset.
 */
export function computeTextLoupeTransform(
  cursorX: number,
  cursorY: number,
  containerWidth: number,
  containerHeight: number,
  scrollTop: number,
  zoom: number,
  lensDiameter: number = LOUPE_DIAMETER_PX
): TextLoupeTransform {
  const safeW = Math.max(1, containerWidth);
  const safeH = Math.max(1, containerHeight);
  const safeZoom = Math.max(1, zoom);
  const r = lensDiameter * 0.5;

  const clampedX = Math.max(0, Math.min(safeW, cursorX));
  const clampedY = Math.max(0, Math.min(safeH, cursorY));

  const lensLeft = clampedX - r;
  const lensTop = clampedY - r;

  // Content point under cursor in unscaled scrollable coordinates:
  // (clampedX, clampedY + scrollTop). After scaling by `zoom` from origin (0,0),
  // we shift it so it lands precisely at (r, r) inside the lens.
  const contentTranslateX = r - clampedX * safeZoom;
  const contentTranslateY = r - (clampedY + scrollTop) * safeZoom;

  return {
    clampedX,
    clampedY,
    lensLeft,
    lensTop,
    contentTranslateX,
    contentTranslateY,
  };
}

export interface CanvasLoupeCrop {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Computes the source crop rectangle on a WebGL or 2D canvas buffer matching
 * the display coordinate beneath the magnifying glass center.
 */
export function computeCanvasLoupeCrop(
  cursorX: number,
  cursorY: number,
  displayWidth: number,
  displayHeight: number,
  bufferWidth: number,
  bufferHeight: number,
  zoom: number,
  lensDiameter: number = LOUPE_DIAMETER_PX
): CanvasLoupeCrop {
  const safeDW = Math.max(1, displayWidth);
  const safeDH = Math.max(1, displayHeight);
  const safeBW = Math.max(1, bufferWidth);
  const safeBH = Math.max(1, bufferHeight);
  const safeZoom = Math.max(1, zoom);

  const scaleX = safeBW / safeDW;
  const scaleY = safeBH / safeDH;

  const sw = Math.min(safeBW, (lensDiameter / safeZoom) * scaleX);
  const sh = Math.min(safeBH, (lensDiameter / safeZoom) * scaleY);

  const cx = Math.max(0, Math.min(safeDW, cursorX)) * scaleX;
  const cy = Math.max(0, Math.min(safeDH, cursorY)) * scaleY;

  const sx = Math.max(0, Math.min(safeBW - sw, cx - sw * 0.5));
  const sy = Math.max(0, Math.min(safeBH - sh, cy - sh * 0.5));

  return { sx, sy, sw, sh };
}

/**
 * Returns the concise top-left interaction hint for the active 3D drag mode.
 */
export function formatNavHint(navMode: NavDragMode, loupeActive: boolean): string {
  const dragHint =
    navMode === 'pan'
      ? 'Drag to pan · Right/Shift+drag to rotate · Scroll to zoom'
      : 'Drag to rotate · Right/Shift+drag to pan · Scroll to zoom';
  return loupeActive ? `${dragHint} · Lens active` : dragHint;
}
