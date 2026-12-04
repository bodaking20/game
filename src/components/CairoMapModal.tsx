import React, { useCallback, useEffect, useRef, useState } from 'react';
import { resolveAssetUrl } from '../game/assetUrl';
import {
  Compass,
  Eye,
  EyeOff,
  LocateFixed,
  Lock,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ADJACENT_DISTRICTS,
  CAIRO_MAP_ARTWORK_URL,
  CAIRO_MAP_LANDMARKS,
  clampMapTransform,
  getDefaultLandmarkForBranch,
  getSortedCairoMapProps,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  type CairoMapLandmark,
  type MapViewTransform,
} from '../game/cairoMap';
import { BRANCH_CONFIG, BRANCH_ORDER } from '../game/config';
import type { BranchId, PersistentGameState } from '../game/types';

interface CairoMapModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onSelectOrUnlockBranch: (branchId: BranchId) => void;
}

export const CairoMapModal: React.FC<CairoMapModalProps> = ({
  state,
  onClose,
  onSelectOrUnlockBranch,
}) => {
  const [selectedLandmark, setSelectedLandmark] = useState<CairoMapLandmark>(() =>
    getDefaultLandmarkForBranch(state.activeBranch)
  );
  const [showLabels, setShowLabels] = useState(true);
  const [view, setView] = useState<MapViewTransform>({ zoom: 1, panX: 0, panY: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const getViewportSize = useCallback(() => {
    const el = viewportRef.current;
    return {
      w: el?.clientWidth || 960,
      h: el?.clientHeight || 540,
    };
  }, []);

  const applyZoom = useCallback(
    (delta: number) => {
      const { w, h } = getViewportSize();
      setView((prev) => clampMapTransform(prev.zoom + delta, prev.panX, prev.panY, w, h));
    },
    [getViewportSize]
  );

  const resetView = useCallback(() => {
    setView({ zoom: 1, panX: 0, panY: 0 });
  }, []);

  // Mouse wheel zoom inside map viewport
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { w, h } = getViewportSize();
      const step = e.deltaY < 0 ? 0.22 : -0.22;
      setView((prev) => clampMapTransform(prev.zoom + step, prev.panX, prev.panY, w, h));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [getViewportSize]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow direct taps on landmark buttons without hijacking clicks
    if ((e.target as HTMLElement).closest('button')) return;
    if (view.zoom <= 1.01) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: view.panX,
      origPanY: view.panY,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const { w, h } = getViewportSize();
    setView((prev) =>
      clampMapTransform(
        prev.zoom,
        dragRef.current.origPanX + dx,
        dragRef.current.origPanY + dy,
        w,
        h
      )
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      setIsDragging(false);
    }
  };

  const linkedBranch = BRANCH_CONFIG[selectedLandmark.linkedBranchId];
  const linkedProg = state.branches[selectedLandmark.linkedBranchId];
  const isCurrentBranch = state.activeBranch === selectedLandmark.linkedBranchId;
  const canUnlockBranch = !linkedProg.unlocked && state.money >= linkedBranch.unlockCost;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="خريطة وسط البلد - القاهرة"
      data-testid="cairo-map-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[94dvh] flex flex-col rounded-2xl bg-[#221711] border-2 border-[#c89b3c]/70 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-[#c89b3c]/30 bg-[#1a110c]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#174837] border border-[#d8ac4a]/70 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-[#fde68a]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-bold text-[#fde68a] leading-tight truncate">
                خريطة وسط البلد — القاهرة
              </h2>
              <p className="text-[11px] sm:text-xs text-[#cbb799] truncate">
                اضغط على أي ميدان أو شارع لاستكشاف أحياء القاهرة والانتقال بين فروعك
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#2a1d15] border border-[#c89b3c]/35">
              <button
                type="button"
                onClick={() => applyZoom(0.35)}
                disabled={view.zoom >= MAP_MAX_ZOOM}
                aria-label="تكبير الخريطة"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-md hover:bg-[#3a281d] disabled:opacity-35 text-[#fde68a] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={() => applyZoom(-0.35)}
                disabled={view.zoom <= MAP_MIN_ZOOM}
                aria-label="تصغير الخريطة"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-md hover:bg-[#3a281d] disabled:opacity-35 text-[#fde68a] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={resetView}
                disabled={view.zoom === 1 && view.panX === 0 && view.panY === 0}
                aria-label="إعادة ضبط الخريطة"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-md hover:bg-[#3a281d] disabled:opacity-35 text-[#f5ebd8] flex items-center justify-center cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowLabels((prev) => !prev)}
              aria-label={showLabels ? 'إخفاء أسماء الشوارع' : 'إظهار أسماء الشوارع'}
              className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#2c1e16] hover:bg-[#3a281d] border border-[#c89b3c]/40 text-[#f5ebd8] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {showLabels ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-[#f3cf7a]" aria-hidden="true" />
                  <span className="hidden sm:inline">إخفاء الأسماء</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-[#f3cf7a]" aria-hidden="true" />
                  <span className="hidden sm:inline">إظهار الأسماء</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق خريطة القاهرة"
              className="w-9 h-9 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] border border-[#c89b3c]/30 flex items-center justify-center text-[#f5ebd8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interactive Isometric Map Stage (exact parchment frame matching user reference) */}
        <div className="relative bg-[#150e0a] p-2 sm:p-3 flex-1 min-h-0 flex items-center justify-center">
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative w-full max-w-[min(100%,calc(54dvh*1.7787))] sm:max-w-[min(100%,calc(58vh*1.7787))] aspect-[1672/940] mx-auto rounded-xl bg-[#f5ede0] border-[3px] border-[#261810] shadow-[inset_0_0_0_2px_rgba(200,155,60,0.45),0_12px_30px_rgba(0,0,0,0.55)] overflow-hidden select-none touch-none ${
              view.zoom > 1.01 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
          >
            {/* Transformable Map Layer (dir="ltr" so xPct/yPct coordinates match exact image pixels) */}
            <div
              dir="ltr"
              className="relative w-full h-full origin-center transition-transform duration-150 ease-out"
              style={{
                transform: `translate(${view.panX}px, ${view.panY}px) scale(${view.zoom})`,
                transitionDuration: isDragging ? '0ms' : '150ms',
              }}
            >
              {/* Clean Isometric Downtown Cairo Illustration */}
              <img
                src={CAIRO_MAP_ARTWORK_URL}
                alt="خريطة وسط البلد القاهرة الأيزومترية"
                draggable={false}
                className="w-full h-full object-cover pointer-events-none select-none"
              />

              {/* Coordinated Isometric Urban Expansion Ground Layer (Abdeen, Bab El-Louq, Azbakeya & Corniche) */}
              <svg
                viewBox="0 0 1672 940"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none select-none z-[1]"
              >
                <defs>
                  <linearGradient id="cairoSandstone" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#efd8b3" />
                    <stop offset="100%" stopColor="#dfbe8a" />
                  </linearGradient>
                  <linearGradient id="cairoAsphalt" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#46423f" />
                    <stop offset="50%" stopColor="#524d49" />
                    <stop offset="100%" stopColor="#433f3c" />
                  </linearGradient>
                  <linearGradient id="cairoGarden" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#cde0ae" />
                    <stop offset="100%" stopColor="#b5cf8e" />
                  </linearGradient>
                </defs>

                {/* 1. Azbakeya North Promenade Strip (tucked cleanly behind northern Downtown edge) */}
                <g opacity="0.92">
                  <polygon
                    points="742,166 1120,62 1104,24 726,126"
                    fill="url(#cairoSandstone)"
                    stroke="#b99058"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="754,154 1102,58 1094,38 746,134"
                    fill="url(#cairoGarden)"
                    opacity="0.72"
                  />
                </g>

                {/* 2. Ataba Northeast Corner Terrace (cleanly tucked into pure parchment corner, clear of Ataba Arch) */}
                <g opacity="0.9">
                  <polygon
                    points="1510,82 1594,54 1646,162 1626,238 1564,218 1546,144"
                    fill="url(#cairoSandstone)"
                    stroke="#c29a62"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="1564,218 1626,238 1626,248 1564,228"
                    fill="#c39860"
                  />
                </g>

                {/* 3. Nile Corniche Bottom-Left Garden Pocket */}
                <g opacity="0.94">
                  <polygon
                    points="30,728 118,778 242,918 46,918 30,900"
                    fill="url(#cairoSandstone)"
                    stroke="#c29a62"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="30,900 46,918 242,918 242,928 44,928 30,912"
                    fill="#c39860"
                  />
                  <polygon
                    points="48,760 112,798 202,898 54,898"
                    fill="url(#cairoGarden)"
                    opacity="0.72"
                  />
                </g>

                {/* 4. Parallel Abdeen / Bab El-Louq Cairo Boulevard + Coordinated Neighborhood Block */}
                <g>
                  {/* Full South-East Sandstone Base Plate */}
                  <polygon
                    points="360,926 1544,520 1638,452 1648,476 1648,912 360,926"
                    fill="url(#cairoSandstone)"
                    stroke="#c29a62"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  {/* Extruded 3D Sandstone Diorama Edge Thickness */}
                  <polygon
                    points="360,926 1648,912 1648,926 360,936"
                    fill="#c09359"
                  />

                  {/* Parallel Asphalt Boulevard ("شارع عابدين / باب اللوق") */}
                  <polygon
                    points="374,922 1546,526 1640,462 1644,548 602,922"
                    fill="url(#cairoAsphalt)"
                    stroke="#d9b682"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  {/* Subtle Dashed Boulevard Lane Divider */}
                  <line
                    x1="484"
                    y1="916"
                    x2="1628"
                    y2="512"
                    stroke="#f3e6cf"
                    strokeWidth="3"
                    strokeDasharray="16 14"
                    opacity="0.65"
                  />
                  {/* Crosswalk Stripes at Boulevard Entrance & East End */}
                  <g stroke="#f3e6cf" strokeWidth="4" opacity="0.55">
                    <line x1="654" y1="844" x2="672" y2="870" />
                    <line x1="668" y1="839" x2="686" y2="865" />
                    <line x1="682" y1="834" x2="700" y2="860" />
                    <line x1="1450" y1="572" x2="1468" y2="598" />
                    <line x1="1464" y1="567" x2="1482" y2="593" />
                    <line x1="1478" y1="562" x2="1496" y2="588" />
                  </g>

                  {/* Raised Abdeen / Bab El-Louq Neighborhood Block Curb */}
                  <polygon
                    points="622,920 1642,566 1642,908 622,920"
                    fill="#ebd5b1"
                    stroke="#bc925b"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {/* Sunlit Outdoor Ahwa Courtyard Mosaic Paving */}
                  <polygon
                    points="1164,894 1466,784 1554,856 1294,908"
                    fill="#e2c391"
                    stroke="#c69b5f"
                    strokeWidth="2"
                  />
                  {/* Subtle Garden Planter Border along East Plaza Edge */}
                  <polygon
                    points="1512,764 1628,720 1628,874 1552,894"
                    fill="url(#cairoGarden)"
                    opacity="0.68"
                    stroke="#9eb878"
                    strokeWidth="1.5"
                  />
                </g>
              </svg>

              {/* Depth-Sorted Cairo City Buildings, Shops, Vehicles, Trees, Outdoor Ahwa & Street Life */}
              <div
                data-testid="cairo-map-props-layer"
                className="absolute inset-0 pointer-events-none select-none z-[2]"
              >
                {getSortedCairoMapProps().map((prop) => (
                  <img
                    key={prop.id}
                    src={resolveAssetUrl(`/assets/sprites/${prop.sprite}.png`)}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    style={{
                      left: `${prop.xPct}%`,
                      top: `${prop.yPct}%`,
                      width: `${prop.widthPct}%`,
                      transform: prop.flipX
                        ? 'translate(-50%, -100%) scaleX(-1)'
                        : 'translate(-50%, -100%)',
                    }}
                    className="absolute h-auto pointer-events-none select-none drop-shadow-[0_2px_2.5px_rgba(44,26,12,0.34)]"
                  />
                ))}
              </div>

              {/* Parchment Title Cartouche in Top-Left Open Sky (matching reference layout) */}
              {showLabels && (
                <div
                  dir="rtl"
                  className="absolute top-[5%] sm:top-[7%] left-[3%] sm:left-[3.8%] z-20 pointer-events-none text-right max-w-[38%] sm:max-w-[42%]"
                >
                  <div className="font-display font-extrabold text-[#24160e] text-[clamp(11px,2.7vw,34px)] leading-none drop-shadow-[0_1px_0_rgba(255,250,240,0.9)]">
                    وسط البلد - القاهرة
                  </div>
                  <div className="mt-0.5 sm:mt-1 text-[#634832] font-bold text-[clamp(6.5px,1.05vw,13px)] leading-snug">
                    أحياء مجاورة: {ADJACENT_DISTRICTS.join(' - ')}
                  </div>
                </div>
              )}

              {/* Interactive Landmark & Street Plaques */}
              {showLabels &&
                CAIRO_MAP_LANDMARKS.map((lm) => {
                  const isSelected = selectedLandmark.id === lm.id;
                  const isBranchHere = state.activeBranch === lm.linkedBranchId;
                  const isUnlocked = state.branches[lm.linkedBranchId].unlocked;
                  const isSquare = lm.kind === 'square';

                  return (
                    <button
                      key={lm.id}
                      type="button"
                      dir="rtl"
                      data-testid={`map-pin-${lm.id}`}
                      aria-pressed={isSelected}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLandmark(lm);
                      }}
                      style={{
                        left: `${lm.xPct}%`,
                        top: `${lm.yPct}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-1.5 sm:px-3 py-[1.5px] sm:py-1 rounded-[4px] sm:rounded-[7px] font-extrabold text-[7.5px] sm:text-[13px] md:text-[14px] leading-tight whitespace-nowrap cursor-pointer transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#facc15] ${
                        isSquare
                          ? 'bg-[#19543e] text-[#fff8e7] border border-[#e0b857] sm:border-2 shadow-[0_2px_8px_rgba(20,12,8,0.45),inset_0_0_0_1px_rgba(255,244,210,0.22)] hover:bg-[#1f674c]'
                          : 'bg-[#fbf4e4] text-[#24160e] border border-[#3c2618] sm:border-2 shadow-[0_2px_6px_rgba(20,12,8,0.32),inset_0_0_0_1px_rgba(216,172,74,0.65)] hover:bg-[#fffaf0]'
                      } ${
                        isSelected
                          ? 'z-40 scale-110 ring-2 sm:ring-[3px] ring-[#facc15] shadow-[0_6px_18px_rgba(0,0,0,0.55)]'
                          : 'z-30 hover:scale-105'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {isBranchHere && (
                          <span
                            className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#4ade80] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>{lm.name}</span>
                        {!isUnlocked && (
                          <Lock
                            className={`hidden sm:inline-block w-3 h-3 shrink-0 opacity-75 ${
                              isSquare ? 'text-[#fde68a]' : 'text-[#7c5c3e]'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Bottom Landmark Details + Direct Branch Travel/Unlock Bar */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#1b120d] border-t border-[#c89b3c]/30 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-extrabold ${
                    selectedLandmark.kind === 'square'
                      ? 'bg-[#19543e] text-[#fde68a] border border-[#d8ac4a]/60'
                      : 'bg-[#35261d] text-[#f5ebd8] border border-[#c89b3c]/40'
                  }`}
                >
                  <MapPin className="w-3 h-3" aria-hidden="true" />
                  {selectedLandmark.kind === 'square' ? 'ميدان رئيسي' : 'شارع ومعلم'}
                </span>
                <h3
                  data-testid="map-selected-title"
                  className="text-base sm:text-lg font-extrabold text-[#fff4de]"
                >
                  {selectedLandmark.name}
                </h3>
                <span className="text-xs text-[#d49b38] font-bold">
                  · {selectedLandmark.areaSubtitle}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#dfd0b8] leading-relaxed">
                {selectedLandmark.description}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-[#cbb799]">
                <span className="inline-flex items-center gap-1 text-[#fde68a]/90 font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
                  نصيحة المعلم: {selectedLandmark.specialtyTip}
                </span>
              </div>
            </div>

            {/* Direct Action for Linked Cairo Branch */}
            <div className="flex flex-col items-stretch sm:items-end gap-1.5 shrink-0">
              <div className="text-[11px] text-[#cbb799] font-semibold">
                الفرع المرتبط: <span className="text-[#fff4de] font-bold">{linkedBranch.name}</span>
              </div>

              {isCurrentBranch ? (
                <div className="px-4 py-2 rounded-xl bg-[#174837]/80 border border-[#4ade80]/50 text-[#86efac] text-xs font-extrabold text-center whitespace-nowrap">
                  أنت شغال في الفرع ده حالياً
                </div>
              ) : linkedProg.unlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelectOrUnlockBranch(selectedLandmark.linkedBranchId);
                    onClose();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#174837] hover:bg-[#1f5e48] border border-[#d8ac4a] text-[#fde68a] text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap transition-colors"
                >
                  روح لـ {linkedBranch.name}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canUnlockBranch}
                  onClick={() => {
                    onSelectOrUnlockBranch(selectedLandmark.linkedBranchId);
                    onClose();
                  }}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-colors ${
                    canUnlockBranch
                      ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                      : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                  }`}
                >
                  افتح {linkedBranch.name} ({linkedBranch.unlockCost.toLocaleString('ar-EG')} ج)
                </button>
              )}
            </div>
          </div>

          {/* Quick Cairo Branches Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 ahwa-scroll">
            {BRANCH_ORDER.map((branchId) => {
              const cfg = BRANCH_CONFIG[branchId];
              const prog = state.branches[branchId];
              const active = state.activeBranch === branchId;
              const selected = selectedLandmark.linkedBranchId === branchId;

              return (
                <button
                  key={branchId}
                  type="button"
                  onClick={() => setSelectedLandmark(getDefaultLandmarkForBranch(branchId))}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer flex items-center gap-1.5 ${
                    selected
                      ? 'bg-[#2f2318] border-[#d49b38] text-[#fde68a]'
                      : 'bg-[#251a13] border-[#c89b3c]/20 text-[#cbb799] hover:text-[#fff4de]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      active ? 'bg-[#4ade80]' : prog.unlocked ? 'bg-[#facc15]' : 'bg-[#6b5a4b]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{cfg.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
