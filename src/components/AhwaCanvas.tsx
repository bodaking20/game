import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { ahwaAudio } from '../game/audio';
import {
  createDefaultCamera,
  DRAG_THRESHOLD_PX,
  focusCameraOnIso,
  panCamera,
  stepCameraInertia,
  zoomCameraAtPoint,
  type CameraState,
} from '../game/camera';
import { IsometricAhwaRenderer } from '../game/isometricRenderer';
import { dispatchSabiToFixMistake, tickSimulation, type SimRuntime } from '../game/simulation';
import type { FurnitureKind, GameScreenState, GraphicsQuality, NpcId, PersistentGameState } from '../game/types';
import { WorldMinimap } from './WorldMinimap';

interface AhwaCanvasProps {
  stateRef: React.MutableRefObject<PersistentGameState>;
  runtimeRef: React.MutableRefObject<SimRuntime>;
  screenStateRef: React.MutableRefObject<GameScreenState>;
  screenState: GameScreenState;
  isMobileLayout: boolean;
  isOverlayOpen?: boolean;
  graphicsQuality?: GraphicsQuality;
  buildModeActive?: boolean;
  selectedFurnitureId?: string | null;
  placingFurnitureKind?: FurnitureKind | null;
  onBuildCanvasTap?: (tap: { hitItemId: string | null; ix: number; iy: number }) => void;
  onHudSync: () => void;
  onNpcClick: (npcId: NpcId) => void;
  onPetClick?: (pet: 'cat' | 'birds') => void;
  onCelebrityClick?: (guestId: string) => void;
  onLockedBlockClick?: (blockId: string) => void;
}

interface PointerPoint {
  x: number;
  y: number;
}

export const AhwaCanvas: React.FC<AhwaCanvasProps> = ({
  stateRef,
  runtimeRef,
  screenStateRef,
  screenState,
  isMobileLayout,
  isOverlayOpen = false,
  graphicsQuality = 'high',
  buildModeActive = false,
  selectedFurnitureId = null,
  placingFurnitureKind = null,
  onBuildCanvasTap,
  onHudSync,
  onNpcClick,
  onPetClick,
  onCelebrityClick,
  onLockedBlockClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<IsometricAhwaRenderer | null>(null);
  const isMobileLayoutRef = useRef(isMobileLayout);
  const isOverlayOpenRef = useRef(isOverlayOpen);
  const graphicsQualityRef = useRef<GraphicsQuality>(graphicsQuality);
  const buildModeActiveRef = useRef(buildModeActive);
  const selectedFurnitureIdRef = useRef(selectedFurnitureId);
  const placingFurnitureKindRef = useRef(placingFurnitureKind);
  const onBuildCanvasTapRef = useRef(onBuildCanvasTap);
  const onHudSyncRef = useRef(onHudSync);
  const onNpcClickRef = useRef(onNpcClick);
  const onPetClickRef = useRef(onPetClick);
  const onCelebrityClickRef = useRef(onCelebrityClick);
  const onLockedBlockClickRef = useRef(onLockedBlockClick);

  const cameraRef = useRef<CameraState>(createDefaultCamera());
  const inertiaRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const viewportSizeRef = useRef<{ w: number; h: number }>({ w: 1024, h: 768 });

  // Active pointers for unified 1-finger/mouse drag pan & 2-finger pinch zoom
  const pointersRef = useRef<Map<number, PointerPoint>>(new Map());
  const dragMetaRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    didDrag: boolean;
    pinchDist: number;
    pinchMidX: number;
    pinchMidY: number;
  }>({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    didDrag: false,
    pinchDist: 0,
    pinchMidX: 0,
    pinchMidY: 0,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [minimapCam, setMinimapCam] = useState<{ ix: number; iy: number; zoom: number }>({
    ix: 3.5,
    iy: 3.6,
    zoom: 1,
  });
  const lastMinimapSyncMsRef = useRef(0);

  isMobileLayoutRef.current = isMobileLayout;
  isOverlayOpenRef.current = isOverlayOpen;
  graphicsQualityRef.current = graphicsQuality;
  buildModeActiveRef.current = buildModeActive;
  selectedFurnitureIdRef.current = selectedFurnitureId;
  placingFurnitureKindRef.current = placingFurnitureKind;
  onBuildCanvasTapRef.current = onBuildCanvasTap;
  onHudSyncRef.current = onHudSync;
  onNpcClickRef.current = onNpcClick;
  onPetClickRef.current = onPetClick;
  onCelebrityClickRef.current = onCelebrityClick;
  onLockedBlockClickRef.current = onLockedBlockClick;

  // Reset camera smoothly to café center whenever returning to title screen
  useEffect(() => {
    if (screenState === 'title') {
      cameraRef.current = createDefaultCamera();
      inertiaRef.current = { vx: 0, vy: 0 };
    }
  }, [screenState]);

  const syncCameraDataset = useCallback((forceMinimap: boolean = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.dataset.cameraPanX = String(Math.round(cameraRef.current.panX));
    canvas.dataset.cameraPanY = String(Math.round(cameraRef.current.panY));
    canvas.dataset.cameraZoom = cameraRef.current.zoom.toFixed(2);

    const now = performance.now();
    if (forceMinimap || now - lastMinimapSyncMsRef.current > 110) {
      lastMinimapSyncMsRef.current = now;
      const renderer = rendererRef.current;
      const { w, h } = viewportSizeRef.current;
      if (renderer) {
        const centerIso = renderer.screenToIso(w * 0.5, h * 0.5);
        setMinimapCam({
          ix: centerIso.ix,
          iy: centerIso.iy,
          zoom: cameraRef.current.zoom,
        });
      }
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = new IsometricAhwaRenderer();
    rendererRef.current = renderer;

    let cssW = container.clientWidth || window.innerWidth;
    let cssH = container.clientHeight || window.innerHeight;
    viewportSizeRef.current = { w: cssW, h: cssH };

    let appliedDpr = 1;
    const resize = () => {
      cssW = container.clientWidth || window.innerWidth;
      cssH = container.clientHeight || window.innerHeight;
      viewportSizeRef.current = { w: cssW, h: cssH };
      const q = graphicsQualityRef.current;
      const dprCap = q === 'low' ? 1 : q === 'medium' ? 1.25 : 1.5;
      const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      appliedDpr = dpr;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Non-passive mouse wheel zoom centered around cursor
    const handleWheel = (e: WheelEvent) => {
      if (screenStateRef.current !== 'playing') return;
      e.preventDefault();
      inertiaRef.current = { vx: 0, vy: 0 };
      const rect = canvas.getBoundingClientRect();
      const metrics = renderer.getProjectionMetrics();
      const factor = e.deltaY < 0 ? 1.11 : 0.9;
      cameraRef.current = zoomCameraAtPoint(
        cameraRef.current,
        factor,
        e.clientX - rect.left,
        e.clientY - rect.top,
        cssW,
        cssH,
        metrics.baseTileW,
        metrics.baseTileH
      );
      syncCameraDataset();
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let hudSyncAcc = 0;

    const scheduleNext = (renderMs: number, paused: boolean) => {
      if (disposed) return;
      const waitMs =
        paused || isOverlayOpenRef.current
          ? 200
          : Math.max(48, Math.min(140, Math.round(renderMs * 2.5 + 40)));
      timeoutId = window.setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(frame);
      }, waitMs);
    };

    const frame = (now: number) => {
      if (disposed) return;
      const startMs = performance.now();
      const rawDt = Math.max(0, (now - lastTs) / 1000);
      lastTs = now;
      const dt = Math.min(0.05, rawDt);
      const mode = screenStateRef.current;

      // Apply smooth inertial glide after touch/mouse swipe release
      if (
        mode === 'playing' &&
        pointersRef.current.size === 0 &&
        (inertiaRef.current.vx !== 0 || inertiaRef.current.vy !== 0)
      ) {
        const metrics = renderer.getProjectionMetrics();
        const stepped = stepCameraInertia(
          cameraRef.current,
          inertiaRef.current.vx,
          inertiaRef.current.vy,
          dt,
          cssW,
          cssH,
          metrics.tileW,
          metrics.tileH
        );
        cameraRef.current = stepped.camera;
        inertiaRef.current = { vx: stepped.vx, vy: stepped.vy };
        syncCameraDataset();
      }

      if (mode !== 'paused') {
        const result = tickSimulation(stateRef.current, runtimeRef.current, dt, {
          ambientOnly: mode === 'title',
        });

        // Audio cues for discrete simulation events
        if (mode === 'playing') {
          for (const ev of runtimeRef.current.events) {
            if (ev.type === 'coin') ahwaAudio.playCoin();
            else if (ev.type === 'mistake') ahwaAudio.playMistakeAlert();
          }
        }

        hudSyncAcc += dt;
        if (result.stateChanged || runtimeRef.current.events.length > 0 || hudSyncAcc >= 0.35) {
          hudSyncAcc = 0;
          onHudSyncRef.current();
        }
      }

      // On portrait title screen, lift café heart gently into upper half above the signboard
      const centerYFraction =
        mode === 'title' && cssH > cssW ? 0.3 : cssH > cssW ? 0.5 : 0.5;

      // Re-apply DPR smoothly if user changed Graphics Quality in Settings
      const q = graphicsQualityRef.current;
      const desiredDpr = Math.min(
        q === 'low' ? 1 : q === 'medium' ? 1.25 : 1.5,
        window.devicePixelRatio || 1
      );
      if (Math.abs(desiredDpr - appliedDpr) > 0.05) {
        resize();
      }

      if (!isOverlayOpenRef.current || runtimeRef.current.elapsedSimTime < 0.25) {
        renderer.render(
          ctx,
          cssW,
          cssH,
          stateRef.current,
          runtimeRef.current,
          mode === 'paused' ? 0 : dt,
          mode === 'playing' && !buildModeActiveRef.current,
          isMobileLayoutRef.current,
          cameraRef.current,
          centerYFraction,
          buildModeActiveRef.current
            ? {
                active: true,
                selectedItemId: selectedFurnitureIdRef.current,
                placingKind: placingFurnitureKindRef.current,
              }
            : undefined
        );
      }
      scheduleNext(performance.now() - startMs, mode === 'paused');
    };

    syncCameraDataset();
    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      canvas.removeEventListener('wheel', handleWheel);
      ro.disconnect();
    };
  }, [screenStateRef, stateRef, runtimeRef, syncCameraDataset]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screenStateRef.current !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events without active pointer
    }

    inertiaRef.current = { vx: 0, vy: 0 };
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragMetaRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        lastTime: performance.now(),
        didDrag: false,
        pinchDist: 0,
        pinchMidX: 0,
        pinchMidY: 0,
      };
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values()) as PointerPoint[];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      dragMetaRef.current.didDrag = true;
      dragMetaRef.current.pinchDist = Math.max(1, dist);
      dragMetaRef.current.pinchMidX = (pts[0].x + pts[1].x) * 0.5;
      dragMetaRef.current.pinchMidY = (pts[0].y + pts[1].y) * 0.5;
      setIsDragging(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screenStateRef.current !== 'playing') return;
    if (!pointersRef.current.has(e.pointerId)) return;

    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const { w, h } = viewportSizeRef.current;
    const metrics = renderer.getProjectionMetrics();

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values()) as PointerPoint[];
      const dist = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const rect = canvas.getBoundingClientRect();

      const factor = dist / Math.max(1, dragMetaRef.current.pinchDist);
      let nextCam = zoomCameraAtPoint(
        cameraRef.current,
        factor,
        midX - rect.left,
        midY - rect.top,
        w,
        h,
        metrics.baseTileW,
        metrics.baseTileH
      );
      nextCam = panCamera(
        nextCam,
        midX - dragMetaRef.current.pinchMidX,
        midY - dragMetaRef.current.pinchMidY,
        w,
        h,
        metrics.baseTileW * nextCam.zoom,
        metrics.baseTileH * nextCam.zoom
      );
      cameraRef.current = nextCam;
      dragMetaRef.current.pinchDist = dist;
      dragMetaRef.current.pinchMidX = midX;
      dragMetaRef.current.pinchMidY = midY;
      syncCameraDataset();
      return;
    }

    if (pointersRef.current.size === 1) {
      const meta = dragMetaRef.current;
      const totalMoved = Math.hypot(e.clientX - meta.startX, e.clientY - meta.startY);
      if (!meta.didDrag && totalMoved >= DRAG_THRESHOLD_PX) {
        meta.didDrag = true;
        setIsDragging(true);
      }

      if (meta.didDrag) {
        const dx = e.clientX - meta.lastX;
        const dy = e.clientY - meta.lastY;
        const now = performance.now();
        const dtSec = Math.max(0.008, (now - meta.lastTime) / 1000);
        cameraRef.current = panCamera(
          cameraRef.current,
          dx,
          dy,
          w,
          h,
          metrics.tileW,
          metrics.tileH
        );
        // Smooth velocity estimate for gentle swipe inertia
        const instVx = Math.max(-1400, Math.min(1400, dx / dtSec));
        const instVy = Math.max(-1400, Math.min(1400, dy / dtSec));
        inertiaRef.current = {
          vx: inertiaRef.current.vx * 0.45 + instVx * 0.55,
          vy: inertiaRef.current.vy * 0.45 + instVy * 0.55,
        };
        meta.lastX = e.clientX;
        meta.lastY = e.clientY;
        meta.lastTime = now;
        syncCameraDataset();
      }
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    const wasTracked = pointersRef.current.has(e.pointerId);
    const wasSingle = pointersRef.current.size === 1;
    const wasTap = wasTracked && wasSingle && !dragMetaRef.current.didDrag;

    pointersRef.current.delete(e.pointerId);

    if (pointersRef.current.size === 1) {
      // Transition cleanly back to 1-finger pan after lifting one pinch finger
      const remaining = Array.from(pointersRef.current.values())[0] as PointerPoint;
      dragMetaRef.current.lastX = remaining.x;
      dragMetaRef.current.lastY = remaining.y;
      dragMetaRef.current.lastTime = performance.now();
    } else if (pointersRef.current.size === 0) {
      setIsDragging(false);
    }

    if (wasTap && screenStateRef.current === 'playing' && canvas && renderer) {
      const rect = canvas.getBoundingClientRect();
      const hit = renderer.hitTest(e.clientX, e.clientY, rect);

      if (buildModeActiveRef.current) {
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const iso = renderer.screenToIso(px, py);
        onBuildCanvasTapRef.current?.({
          hitItemId: hit?.kind === 'furniture' ? hit.id : null,
          ix: iso.ix,
          iy: iso.iy,
        });
        return;
      }

      if (!hit) return;

      if (hit.kind === 'mistake_customer') {
        const fixed = dispatchSabiToFixMistake(runtimeRef.current, hit.id, stateRef.current);
        if (fixed) {
          ahwaAudio.playFixChime();
          onHudSyncRef.current();
        }
      } else if (hit.kind === 'npc') {
        ahwaAudio.playClick();
        onNpcClickRef.current(hit.id as NpcId);
      } else if (hit.kind === 'pet_cat' || hit.kind === 'pet_birds') {
        ahwaAudio.playCoin();
        onPetClickRef.current?.(hit.kind === 'pet_cat' ? 'cat' : 'birds');
      } else if (hit.kind === 'celebrity') {
        ahwaAudio.playClick();
        onCelebrityClickRef.current?.(hit.id);
      } else if (hit.kind === 'locked_block') {
        ahwaAudio.playClick();
        onLockedBlockClickRef.current?.(hit.id);
      }
    }
  };

  const handleStepZoom = useCallback(
    (factor: number) => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      ahwaAudio.playClick();
      inertiaRef.current = { vx: 0, vy: 0 };
      const { w, h } = viewportSizeRef.current;
      const metrics = renderer.getProjectionMetrics();
      cameraRef.current = zoomCameraAtPoint(
        cameraRef.current,
        factor,
        w * 0.5,
        h * 0.5,
        w,
        h,
        metrics.baseTileW,
        metrics.baseTileH
      );
      syncCameraDataset(true);
    },
    [syncCameraDataset]
  );

  const handleRecenter = useCallback(() => {
    ahwaAudio.playClick();
    inertiaRef.current = { vx: 0, vy: 0 };
    cameraRef.current = createDefaultCamera();
    syncCameraDataset(true);
  }, [syncCameraDataset]);

  const handleJumpToIso = useCallback(
    (ix: number, iy: number, targetZoom?: number) => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      ahwaAudio.playClick();
      inertiaRef.current = { vx: 0, vy: 0 };
      const { w, h } = viewportSizeRef.current;
      const metrics = renderer.getProjectionMetrics();
      cameraRef.current = focusCameraOnIso(
        ix,
        iy,
        targetZoom ?? cameraRef.current.zoom,
        w,
        h,
        metrics.baseTileW,
        metrics.baseTileH
      );
      setMinimapCam({ ix, iy, zoom: cameraRef.current.zoom });
      syncCameraDataset(true);
    },
    [syncCameraDataset]
  );

  const btnSizeClass = isMobileLayout ? 'w-11 h-11' : 'w-10 h-10';

  return (
    <div ref={containerRef} className="fixed inset-0 z-0 select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        data-testid="ahwa-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`block w-full h-full touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      />

      {/* Compact Camera Zoom & Recenter Controls during gameplay */}
      {screenState === 'playing' && (
        <div
          aria-label="التحكم في تقريب وتوسيط الكاميرا"
          className={`fixed left-2.5 sm:left-4 z-20 flex flex-col gap-1.5 ${
            isMobileLayout
              ? 'bottom-[calc(4.25rem+env(safe-area-inset-bottom))]'
              : 'bottom-20'
          }`}
        >
          <button
            type="button"
            data-testid="camera-zoom-in"
            onClick={() => handleStepZoom(1.18)}
            aria-label="تكبير القهوة"
            className={`${btnSizeClass} rounded-xl bg-[#211610]/95 hover:bg-[#322219] active:scale-95 border border-[#c89b3c]/45 flex items-center justify-center text-[#f3cf7a] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]`}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="camera-zoom-out"
            onClick={() => handleStepZoom(0.84)}
            aria-label="تصغير القهوة"
            className={`${btnSizeClass} rounded-xl bg-[#211610]/95 hover:bg-[#322219] active:scale-95 border border-[#c89b3c]/45 flex items-center justify-center text-[#f3cf7a] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]`}
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="camera-recenter"
            onClick={handleRecenter}
            aria-label="رجوع لنص القهوة"
            className={`${btnSizeClass} rounded-xl bg-[#211610]/95 hover:bg-[#322219] active:scale-95 border border-[#c89b3c]/45 flex items-center justify-center text-[#f3cf7a] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]`}
          >
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Interactive District Minimap (12 city blocks + landmarks + live camera reticle) */}
      {screenState === 'playing' && !buildModeActive && !isOverlayOpen && (
        <WorldMinimap
          state={stateRef.current}
          cameraIsoCenter={{ ix: minimapCam.ix, iy: minimapCam.iy }}
          cameraZoom={minimapCam.zoom}
          isMobileLayout={isMobileLayout}
          onJumpToIso={handleJumpToIso}
          onSelectLockedBlock={(blockId) => onLockedBlockClickRef.current?.(blockId)}
          onRecenterCafe={handleRecenter}
        />
      )}
    </div>
  );
};
