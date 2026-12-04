import type { CameraState } from './camera';
import type { DisplayMode } from './types';

export interface ResolvedDisplayLayout {
  mode: DisplayMode;
  effectiveLayout: 'mobile' | 'desktop';
  isMobile: boolean;
  isPortrait: boolean;
  isCompactLandscape: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

export interface IsometricProjectionMetrics {
  tileW: number;
  tileH: number;
  baseTileW: number;
  baseTileH: number;
  originX: number;
  originY: number;
  scale: number;
  baseScale: number;
}

export const DISPLAY_MODE_OPTIONS: {
  id: DisplayMode;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'auto',
    label: 'تلقائي حسب الشاشة',
    shortLabel: 'تلقائي',
    description: 'اللعبة بتتعرف على مقاس التليفون أو الكمبيوتر تلقائياً وتظبّط الكاميرا والأزرار.',
  },
  {
    id: 'mobile',
    label: 'وضع التليفون (موبايل)',
    shortLabel: 'موبايل',
    description: 'شريط سفلي مريح لإيد واحدة وأزرار لمس كبيرة وتكبير مناسب لشاشات التليفون.',
  },
  {
    id: 'desktop',
    label: 'وضع الكمبيوتر والتابلت',
    shortLabel: 'كمبيوتر',
    description: 'شريط علوي كامل ومساحة رؤية واسعة مناسبة للشاشات الكبيرة والتابلت.',
  },
];

export function resolveDisplayLayout(
  mode: DisplayMode,
  viewportWidth: number,
  viewportHeight: number
): ResolvedDisplayLayout {
  const w = Math.max(320, Math.round(viewportWidth || 1024));
  const h = Math.max(320, Math.round(viewportHeight || 768));
  const isPortrait = h > w;
  const isCompactLandscape = !isPortrait && h < 520;

  let effectiveLayout: 'mobile' | 'desktop';
  if (mode === 'mobile') {
    effectiveLayout = 'mobile';
  } else if (mode === 'desktop') {
    effectiveLayout = 'desktop';
  } else {
    // Auto-detect phone screens (portrait phones, small tablets, or short landscape phones)
    effectiveLayout = w < 768 || (isPortrait && w < 900) || isCompactLandscape ? 'mobile' : 'desktop';
  }

  return {
    mode,
    effectiveLayout,
    isMobile: effectiveLayout === 'mobile',
    isPortrait,
    isCompactLandscape,
    viewportWidth: w,
    viewportHeight: h,
  };
}

/**
 * Computes screen-filling 2:1 isometric projection metrics so the Egyptian Ahwa
 * and its surrounding Cairo street fill the entire viewport richly on both phones
 * (390x844) and desktops (1440x900), while supporting smooth touch/mouse pan & zoom.
 */
export function computeIsometricProjection(
  width: number,
  height: number,
  isMobile: boolean,
  camera?: Partial<CameraState>,
  centerYFraction?: number
): IsometricProjectionMetrics {
  const w = Math.max(320, width);
  const h = Math.max(320, height);
  const isPortrait = h > w;

  // Fill the screen richly like a native isometric tycoon game (pan/zoom lets player explore edges)
  let baseScale: number;
  if (isPortrait) {
    // On tall portrait phones, scale generously by viewport height so the café fills the screen richly
    baseScale = Math.max(0.92, Math.min(1.38, Math.max(w / 460, h / 740)));
  } else if (isMobile) {
    // Compact landscape phone
    baseScale = Math.max(0.76, Math.min(1.18, Math.max(w / 820, h / 460)));
  } else {
    // Desktop & wide tablet
    baseScale = Math.max(0.96, Math.min(1.42, Math.min(w / 960, h / 620)));
  }

  const zoom = camera?.zoom ?? 1;
  const panX = camera?.panX ?? 0;
  const panY = camera?.panY ?? 0;

  const baseTileW = 98 * baseScale;
  const baseTileH = 49 * baseScale;
  const scale = baseScale * zoom;
  const tileW = baseTileW * zoom;
  const tileH = baseTileH * zoom;

  // Anchor the bustling heart of the café (ix = 3.5, iy = 3.6) squarely in the visual middle
  const focusIsoX = 3.5;
  const focusIsoY = 3.6;
  const targetScreenX = w * 0.5;
  const targetScreenY = h * (centerYFraction ?? (isPortrait ? 0.51 : 0.5));

  const originX = targetScreenX - (focusIsoX - focusIsoY) * (tileW * 0.5) + panX;
  const originY = targetScreenY - (focusIsoX + focusIsoY) * (tileH * 0.5) + panY;

  return {
    tileW,
    tileH,
    baseTileW,
    baseTileH,
    originX,
    originY,
    scale,
    baseScale,
  };
}
