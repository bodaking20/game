import React, { useEffect, useMemo, useState } from 'react';
import {
  CAFE_ORIGIN_WORLD_X,
  CAFE_ORIGIN_WORLD_Y,
  getDistrictWorld,
  isWorldBlockUnlocked,
  LANDMARK_SPECS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  worldToCafeIso,
} from '../game/worldMap';
import type { PersistentGameState } from '../game/types';

interface WorldMinimapProps {
  state: PersistentGameState;
  cameraIsoCenter: { ix: number; iy: number };
  cameraZoom: number;
  isMobileLayout: boolean;
  onJumpToIso: (ix: number, iy: number, targetZoom?: number) => void;
  onSelectLockedBlock: (blockId: string) => void;
  onRecenterCafe: () => void;
}

export const WorldMinimap: React.FC<WorldMinimapProps> = ({
  state,
  cameraIsoCenter,
  cameraZoom,
  isMobileLayout,
  onJumpToIso,
  onSelectLockedBlock,
  onRecenterCafe,
}) => {
  const [expanded, setExpanded] = useState(!isMobileLayout);

  useEffect(() => {
    setExpanded(!isMobileLayout);
  }, [isMobileLayout]);

  const world = useMemo(() => getDistrictWorld(state.activeBranch), [state.activeBranch]);
  const unlockedCount = useMemo(
    () =>
      world.blocks.filter((b) => isWorldBlockUnlocked(state, state.activeBranch, b.id)).length,
    [state, world]
  );

  // Convert current camera iso center to world coordinates (0..96, 0..64)
  const camWx = Math.max(0, Math.min(WORLD_WIDTH, cameraIsoCenter.ix + CAFE_ORIGIN_WORLD_X));
  const camWy = Math.max(0, Math.min(WORLD_HEIGHT, cameraIsoCenter.iy + CAFE_ORIGIN_WORLD_Y));

  const mapW = isMobileLayout ? 156 : 196;
  const mapH = Math.round((mapW * WORLD_HEIGHT) / WORLD_WIDTH);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const targetWx = normX * WORLD_WIDTH;
    const targetWy = normY * WORLD_HEIGHT;
    const iso = worldToCafeIso(targetWx, targetWy);
    onJumpToIso(iso.ix, iso.iy);
  };

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className={`pointer-events-auto fixed z-20 flex items-center gap-1.5 rounded-xl border border-amber-500/45 bg-[#1b120c]/95 px-3 py-2 text-xs font-bold text-amber-100 shadow-lg transition hover:border-amber-400 active:scale-95 ${
          isMobileLayout
            ? 'left-2.5 bottom-[calc(14.2rem+env(safe-area-inset-bottom))]'
            : 'bottom-[226px] left-4'
        }`}
        aria-label="فتح خريطة الحي المصغرة"
        data-testid="minimap-toggle-open"
      >
        <span>🗺️</span>
        <span>خريطة الحي</span>
        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
          {unlockedCount}/{world.blocks.length}
        </span>
      </button>
    );
  }

  // Approximate viewport box size in world tiles inversely scaled by zoom
  const viewBoxW = Math.min(WORLD_WIDTH * 0.85, Math.max(12, 22 / Math.max(0.34, cameraZoom)));
  const viewBoxH = Math.min(WORLD_HEIGHT * 0.85, Math.max(10, 16 / Math.max(0.34, cameraZoom)));

  return (
    <div
      dir="rtl"
      data-testid="world-minimap"
      className={`pointer-events-auto fixed z-20 rounded-2xl border border-amber-500/45 bg-[#18100a]/95 p-2.5 text-amber-100 shadow-2xl ${
        isMobileLayout
          ? 'left-2.5 bottom-[calc(14.2rem+env(safe-area-inset-bottom))]'
          : 'bottom-[226px] left-4'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-bold">
        <div className="flex items-center gap-1.5">
          <span>🗺️</span>
          <span className="text-amber-200">{world.theme.nameAr}</span>
          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
            {unlockedCount}/{world.blocks.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRecenterCafe}
            title="رجوع للقهوة"
            className="rounded-md border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-200 hover:bg-amber-500/30"
          >
            ☕
          </button>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            title="تصغير الخريطة"
            aria-label="تصغير الخريطة"
            className="rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-amber-200/80 hover:bg-white/15"
          >
            ✕
          </button>
        </div>
      </div>

      <svg
        width={mapW}
        height={mapH}
        viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
        onClick={handleSvgClick}
        className="block cursor-pointer overflow-hidden rounded-lg border border-amber-500/30 bg-[#2b221b]"
        role="img"
        aria-label={`خريطة ${world.theme.nameAr} المصغرة`}
      >
        {/* Main roads */}
        <rect x={0} y={35} width={WORLD_WIDTH} height={4} fill="#1d1b1a" />
        <rect x={31} y={0} width={4} height={WORLD_HEIGHT} fill="#1d1b1a" />
        <rect x={61} y={0} width={4} height={WORLD_HEIGHT} fill="#1d1b1a" />

        {/* 12 City Blocks */}
        {world.blocks.map((block) => {
          const unlocked = isWorldBlockUnlocked(state, state.activeBranch, block.id);
          const isCenter = block.id === 'block_center';
          const lmSpec =
            block.landmarkType !== 'none' ? LANDMARK_SPECS[block.landmarkType] : null;

          return (
            <g
              key={block.id}
              onClick={(ev) => {
                ev.stopPropagation();
                onJumpToIso(block.centerIx, block.centerIy, unlocked ? 0.65 : 0.56);
                if (!unlocked) {
                  onSelectLockedBlock(block.id);
                }
              }}
            >
              <rect
                x={block.x1 + 0.4}
                y={block.y1 + 0.4}
                width={Math.max(1, block.x2 - block.x1 - 0.8)}
                height={Math.max(1, block.y2 - block.y1 - 0.8)}
                rx={1.4}
                fill={
                  isCenter
                    ? '#b47425'
                    : unlocked
                    ? '#7f5e36'
                    : 'rgba(120, 114, 108, 0.34)'
                }
                stroke={
                  isCenter
                    ? '#fde047'
                    : unlocked
                    ? '#d9a441'
                    : 'rgba(218, 178, 96, 0.35)'
                }
                strokeWidth={isCenter ? 1.1 : 0.6}
                strokeDasharray={unlocked ? undefined : '2 1.5'}
              />
              {isCenter && (
                <circle
                  cx={CAFE_ORIGIN_WORLD_X + 3.5}
                  cy={CAFE_ORIGIN_WORLD_Y + 2.5}
                  r={2.4}
                  fill="#fef08a"
                />
              )}
              {lmSpec && (
                <text
                  x={block.centerWx}
                  y={block.centerWy + 2.4}
                  textAnchor="middle"
                  fontSize="6.8"
                >
                  {lmSpec.icon}
                </text>
              )}
              {!unlocked && !lmSpec && (
                <text
                  x={block.centerWx}
                  y={block.centerWy + 2.2}
                  textAnchor="middle"
                  fontSize="5.5"
                  fill="#e5d6bd"
                >
                  🔒
                </text>
              )}
            </g>
          );
        })}

        {/* Live Camera Viewport Reticle */}
        <rect
          x={Math.max(0.5, Math.min(WORLD_WIDTH - viewBoxW - 0.5, camWx - viewBoxW * 0.5))}
          y={Math.max(0.5, Math.min(WORLD_HEIGHT - viewBoxH - 0.5, camWy - viewBoxH * 0.5))}
          width={viewBoxW}
          height={viewBoxH}
          rx={1.5}
          fill="rgba(250, 204, 21, 0.14)"
          stroke="#fde047"
          strokeWidth={1.1}
        />
      </svg>

      <div className="mt-1.5 flex items-center justify-between text-[10px] text-amber-200/75">
        <span>اضغط للانتقال</span>
        <button
          type="button"
          onClick={() => onJumpToIso(3.5, 3.6, 0.36)}
          className="font-bold text-amber-300 underline-offset-2 hover:underline"
        >
          عرض الحي كله
        </button>
      </div>
    </div>
  );
};
