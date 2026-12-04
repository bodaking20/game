export interface CameraState {
  panX: number;
  panY: number;
  zoom: number;
}

export const MIN_CAMERA_ZOOM = 0.52;
export const MAX_CAMERA_ZOOM = 1.85;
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

export function getCameraPanBounds(
  viewportWidth: number,
  viewportHeight: number,
  tileW: number,
  tileH: number
): { maxPanX: number; maxPanY: number } {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(320, viewportHeight);
  // Allow gliding comfortably across the entire café, sidewalk, street, and neighboring corner shops
  const worldSpanX = tileW * 6.2;
  const worldSpanY = tileH * 7.0;
  const maxPanX = Math.max(150, worldSpanX - safeW * 0.22);
  const maxPanY = Math.max(140, worldSpanY - safeH * 0.2);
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
