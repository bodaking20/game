export interface CameraState {
  panX: number;
  panY: number;
  zoom: number;
}

export const MIN_CAMERA_ZOOM = 0.34;
export const MAX_CAMERA_ZOOM = 1.95;
export const DRAG_THRESHOLD_PX = 7;

export function createDefaultCamera(): CameraState {
  return {
    panX: 0,
    panY: 0,
    zoom: 1,
  };
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, zoom));
}

/**
 * Computes comfortable isometric pan limits spanning the expanded 96x64 district world
 * (half-width ~48 tiles, half-height ~32 tiles) while keeping the map smoothly framed.
 */
export function getCameraPanBounds(
  viewportWidth: number,
  viewportHeight: number,
  tileW: number,
  tileH: number
): { maxPanX: number; maxPanY: number } {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(320, viewportHeight);
  // 96x64 iso diamond spans ~80 tiles horizontally and ~80 tiles vertically in 2:1 projection
  const worldSpanX = tileW * 42;
  const worldSpanY = tileH * 42;
  const maxPanX = Math.max(360, worldSpanX - safeW * 0.16);
  const maxPanY = Math.max(320, worldSpanY - safeH * 0.16);
  return { maxPanX, maxPanY };
}

export function clampCamera(
  cam: CameraState,
  viewportWidth: number,
  viewportHeight: number,
  tileW: number,
  tileH: number
): CameraState {
  const zoom = clampZoom(cam.zoom);
  const { maxPanX, maxPanY } = getCameraPanBounds(viewportWidth, viewportHeight, tileW, tileH);
  return {
    zoom,
    panX: Math.max(-maxPanX, Math.min(maxPanX, Number.isFinite(cam.panX) ? cam.panX : 0)),
    panY: Math.max(-maxPanY, Math.min(maxPanY, Number.isFinite(cam.panY) ? cam.panY : 0)),
  };
}

export function panCamera(
  cam: CameraState,
  dx: number,
  dy: number,
  viewportWidth: number,
  viewportHeight: number,
  tileW: number,
  tileH: number
): CameraState {
  return clampCamera(
    {
      ...cam,
      panX: cam.panX + dx,
      panY: cam.panY + dy,
    },
    viewportWidth,
    viewportHeight,
    tileW,
    tileH
  );
}

/**
 * Centers the camera directly on a target café-local isometric tile `(targetIx, targetIy)`
 * (used by the interactive World Minimap and landmark quick-jump).
 */
export function focusCameraOnIso(
  targetIx: number,
  targetIy: number,
  zoom: number,
  viewportWidth: number,
  viewportHeight: number,
  baseTileW: number,
  baseTileH: number
): CameraState {
  const clampedZoom = clampZoom(zoom);
  const tileW = baseTileW * clampedZoom;
  const tileH = baseTileH * clampedZoom;
  // Matches computeIsometricProjection default anchor (ix = 3.5, iy = 3.6)
  const focusIsoX = 3.5;
  const focusIsoY = 3.6;
  const dxIso = targetIx - focusIsoX;
  const dyIso = targetIy - focusIsoY;
  const panX = -(dxIso - dyIso) * (tileW * 0.5) || 0;
  const panY = -(dxIso + dyIso) * (tileH * 0.5) || 0;
  return clampCamera({ panX, panY, zoom: clampedZoom }, viewportWidth, viewportHeight, tileW, tileH);
}

/**
 * Zooms smoothly around a specific screen-space focal point (mouse cursor or pinch midpoint)
 * so the spot under the user's fingers stays anchored while zooming in or out.
 */
export function zoomCameraAtPoint(
  cam: CameraState,
  zoomFactor: number,
  focalX: number,
  focalY: number,
  viewportWidth: number,
  viewportHeight: number,
  baseTileW: number,
  baseTileH: number
): CameraState {
  const prevZoom = clampZoom(cam.zoom);
  const nextZoom = clampZoom(prevZoom * zoomFactor);
  if (Math.abs(nextZoom - prevZoom) < 0.0001) {
    return cam;
  }

  const ratio = nextZoom / prevZoom;
  const centerX = viewportWidth * 0.5;
  const centerY = viewportHeight * 0.5;
  const relX = focalX - centerX;
  const relY = focalY - centerY;

  const nextPanX = relX - (relX - cam.panX) * ratio;
  const nextPanY = relY - (relY - cam.panY) * ratio;

  return clampCamera(
    {
      zoom: nextZoom,
      panX: nextPanX,
      panY: nextPanY,
    },
    viewportWidth,
    viewportHeight,
    baseTileW * nextZoom,
    baseTileH * nextZoom
  );
}

export function stepCameraInertia(
  cam: CameraState,
  vx: number,
  vy: number,
  dt: number,
  viewportWidth: number,
  viewportHeight: number,
  tileW: number,
  tileH: number
): { camera: CameraState; vx: number; vy: number } {
  const speed = Math.hypot(vx, vy);
  if (speed < 8 || dt <= 0) {
    return { camera: cam, vx: 0, vy: 0 };
  }

  const nextCam = panCamera(cam, vx * dt, vy * dt, viewportWidth, viewportHeight, tileW, tileH);
  const damping = Math.exp(-7.5 * dt);
  return {
    camera: nextCam,
    vx: vx * damping,
    vy: vy * damping,
  };
}
