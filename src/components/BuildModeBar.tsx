import React, { useState } from 'react';
import {
  Check,
  Hammer,
  Move,
  Palette,
  RotateCw,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  DECOR_CATALOG_ORDER,
  FLOOR_THEMES,
  FURNITURE_CATALOG,
  getActiveBranchLayout,
  WALL_THEMES,
} from '../game/buildMode';
import { BRANCH_CONFIG } from '../game/config';
import type { FurnitureKind, PersistentGameState } from '../game/types';

interface BuildModeBarProps {
  state: PersistentGameState;
  isMobileLayout: boolean;
  selectedItemId: string | null;
  placingKind: FurnitureKind | null;
  undoCount: number;
  errorHint: string | null;
  onSelectItem: (itemId: string | null) => void;
  onStartPlacingKind: (kind: FurnitureKind | null) => void;
  onRotateSelected: () => void;
  onSellSelected: () => void;
  onNudgeSelected: (dx: number, dy: number) => void;
  onSelectFloorTheme: (themeId: string) => void;
  onSelectWallTheme: (themeId: string) => void;
  onUndo: () => void;
  onExit: () => void;
}

export const BuildModeBar: React.FC<BuildModeBarProps> = ({
  state,
  isMobileLayout,
  selectedItemId,
  placingKind,
  undoCount,
  errorHint,
  onSelectItem,
  onStartPlacingKind,
  onRotateSelected,
  onSellSelected,
  onNudgeSelected,
  onSelectFloorTheme,
  onSelectWallTheme,
  onUndo,
  onExit,
}) => {
  const [tab, setTab] = useState<'arrange' | 'decor' | 'colors'>('arrange');
  const layout = getActiveBranchLayout(state);
  const branchCfg = BRANCH_CONFIG[state.activeBranch];
  const selectedItem = layout.items.find((it) => it.id === selectedItemId) ?? null;
  const selectedCatalog = selectedItem ? FURNITURE_CATALOG[selectedItem.kind] : null;

  return (
    <div
      data-testid="build-mode-overlay"
      className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between"
    >
      {/* Top Build Mode Header Strip */}
      <div className="pointer-events-auto px-3 pt-[max(0.65rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#211610]/95 border border-[#d49b38]/75 shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
          <Hammer className="w-4 h-4 text-[#facc15] shrink-0" aria-hidden="true" />
          <div className="leading-tight">
            <div className="text-xs sm:text-sm font-extrabold text-[#fde68a]">
              وضع البناء — {branchCfg.name}
            </div>
            <div className="text-[10.5px] text-[#cbb799]">
              {placingKind
                ? `دوس على أي بلاطة فاضية لوضع «${FURNITURE_CATALOG[placingKind].name}»`
                : selectedItem
                ? 'دوس على أي بلاطة لنقل القطعة، أو لفّها / بيعها من تحت'
                : 'دوس على أي طربيزة أو ديكور على الأرضية عشان تحركه'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="build-undo-btn"
            disabled={undoCount === 0}
            onClick={onUndo}
            aria-label="تراجع عن آخر تعديل"
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#2b1e16]/95 hover:bg-[#3a281d] disabled:opacity-40 disabled:cursor-not-allowed border border-[#c89b3c]/45 text-xs font-extrabold text-[#fde68a] flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" />
            <span>تراجع</span>
            {undoCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#1a110b] text-[10px] tabular-nums">
                {undoCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="build-exit-btn"
            onClick={onExit}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#15803d] hover:bg-[#16a34a] border border-[#86efac]/60 text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>حفظ وخروج</span>
          </button>
        </div>
      </div>

      {/* Reachability / Collision Warning Pill */}
      {errorHint && (
        <div
          role="alert"
          data-testid="build-error-banner"
          className="pointer-events-none mx-auto px-4 py-2 rounded-xl bg-[#7f1d1d]/95 border border-[#fca5a5] text-xs sm:text-sm font-extrabold text-[#fef2f2] shadow-lg max-w-[92vw] text-center"
        >
          ⚠️ {errorHint}
        </div>
      )}

      {/* Bottom Build Mode Toolbox */}
      <div
        className={`pointer-events-auto w-full max-w-3xl mx-auto bg-[#1f150f]/95 border-t sm:border border-[#c89b3c]/55 sm:rounded-2xl sm:mb-3 shadow-[0_-12px_36px_rgba(0,0,0,0.75)] pb-[max(0.5rem,env(safe-area-inset-bottom))] overflow-hidden`}
      >
        {/* Sub-Tabs */}
        <div
          role="tablist"
          aria-label="أدوات وضع البناء"
          className="grid grid-cols-3 gap-1 p-1.5 bg-[#170f0b] border-b border-[#c89b3c]/25"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'arrange'}
            onClick={() => {
              setTab('arrange');
              onStartPlacingKind(null);
            }}
            className={`py-2 px-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'arrange'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#281c14] text-[#f5ebd8] hover:bg-[#35251a]'
            }`}
          >
            <Move className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>نقل وتدوير</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'decor'}
            onClick={() => {
              setTab('decor');
              onSelectItem(null);
            }}
            className={`py-2 px-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'decor'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#281c14] text-[#f5ebd8] hover:bg-[#35251a]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ديكور إضافي</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'colors'}
            onClick={() => {
              setTab('colors');
              onStartPlacingKind(null);
            }}
            className={`py-2 px-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'colors'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#281c14] text-[#f5ebd8] hover:bg-[#35251a]'
            }`}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>الأرضية والحيطان</span>
          </button>
        </div>

        <div className="p-2.5 sm:p-3 space-y-2.5 max-h-[34dvh] overflow-y-auto ahwa-scroll">
          {/* TAB 1: ARRANGE / ROTATE / SELL */}
          {tab === 'arrange' && (
            <div className="space-y-2.5">
              {/* Quick item selector strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {layout.items.map((item, idx) => {
                  const cfg = FURNITURE_CATALOG[item.kind];
                  const isSel = item.id === selectedItemId;
                  const label = cfg.isTable
                    ? `طربيزة ${(item.tableSlotIndex ?? idx) + 1}`
                    : cfg.name;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectItem(isSel ? null : item.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-[#3b2918] border-[#facc15] text-[#fef08a]'
                          : 'bg-[#2a1d15] border-[#c89b3c]/25 text-[#e6d5bc] hover:bg-[#35251a]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {selectedItem && selectedCatalog ? (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#2a1d15] border border-[#d49b38]/50">
                  <div className="text-xs">
                    <div className="font-extrabold text-[#fde68a]">
                      {selectedCatalog.name}{' '}
                      <span className="text-[#cbb799] font-normal tabular-nums">
                        ({selectedItem.ix.toFixed(1)}, {selectedItem.iy.toFixed(1)} · زاوية{' '}
                        {selectedItem.rotation}°)
                      </span>
                    </div>
                    <div className="text-[11px] text-[#cbb799] mt-0.5">
                      دوس على أي مكان في الشبكة لنقلها أو حرّكها بالأسهم
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Precision grid nudge buttons */}
                    <div className="flex items-center gap-1 bg-[#1b120d] p-1 rounded-lg border border-[#c89b3c]/25">
                      <button
                        type="button"
                        aria-label="تحريك لليمين"
                        onClick={() => onNudgeSelected(0.5, 0)}
                        className="w-8 h-8 rounded bg-[#2d2018] hover:bg-[#3e2b20] text-[#fde68a] text-xs font-extrabold cursor-pointer"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        aria-label="تحريك لليسار"
                        onClick={() => onNudgeSelected(-0.5, 0)}
                        className="w-8 h-8 rounded bg-[#2d2018] hover:bg-[#3e2b20] text-[#fde68a] text-xs font-extrabold cursor-pointer"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        aria-label="تحريك للأمام"
                        onClick={() => onNudgeSelected(0, 0.5)}
                        className="w-8 h-8 rounded bg-[#2d2018] hover:bg-[#3e2b20] text-[#fde68a] text-xs font-extrabold cursor-pointer"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        aria-label="تحريك للخلف"
                        onClick={() => onNudgeSelected(0, -0.5)}
                        className="w-8 h-8 rounded bg-[#2d2018] hover:bg-[#3e2b20] text-[#fde68a] text-xs font-extrabold cursor-pointer"
                      >
                        ↑
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid="build-rotate-btn"
                      onClick={onRotateSelected}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>تدوير</span>
                    </button>

                    <button
                      type="button"
                      data-testid="build-sell-btn"
                      onClick={onSellSelected}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#5c1d18] hover:bg-[#7f1d1d] border border-[#f87171]/50 text-[#fee2e2] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>بيع (+{selectedCatalog.sellRefund} ج)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#cbb799] text-center py-1">
                  اختار أي قطعة فرش من الشريط فوق أو دوس عليها مباشرة في القهوة لتعديلها.
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BUY & PLACE EXTRA DECOR */}
          {tab === 'decor' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DECOR_CATALOG_ORDER.map((kind) => {
                const cfg = FURNITURE_CATALOG[kind];
                const isPlacing = placingKind === kind;
                const canAfford = state.money >= cfg.cost;
                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={!canAfford && !isPlacing}
                    onClick={() => onStartPlacingKind(isPlacing ? null : kind)}
                    className={`text-right p-2.5 rounded-xl border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      isPlacing
                        ? 'bg-[#3b2918] border-[#facc15] text-[#fef08a]'
                        : 'bg-[#2a1d15] hover:bg-[#36261b] border-[#c89b3c]/30 text-[#f5ebd8]'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#fde68a]">{cfg.name}</div>
                    <div className="text-[10.5px] text-[#cbb799] mt-0.5 line-clamp-1">
                      {cfg.description}
                    </div>
                    <div className="flex items-center justify-between mt-1.5 text-[11px] font-bold">
                      <span className="text-[#86efac]">+{cfg.moodBonus} مود</span>
                      <span className="text-[#fde68a] tabular-nums">{cfg.cost} ج</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* TAB 3: FLOOR & WALL COLOR THEMES */}
          {tab === 'colors' && (
            <div className={`grid gap-3 ${isMobileLayout ? 'grid-cols-1' : 'grid-cols-2'}`}>
              <div className="space-y-1.5">
                <div className="text-[11px] font-extrabold text-[#fde68a]">ألوان الأرضية والبلاط</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {FLOOR_THEMES.map((theme) => {
                    const active = layout.floorThemeId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        data-testid={`floor-theme-${theme.id}`}
                        aria-pressed={active}
                        onClick={() => onSelectFloorTheme(theme.id)}
                        className={`p-2 rounded-lg border text-right flex items-center gap-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#3b2918] border-[#facc15] text-[#fef08a]'
                            : 'bg-[#2a1d15] border-[#c89b3c]/25 text-[#e6d5bc] hover:bg-[#35251a]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-sm border border-white/30 shrink-0"
                          style={{ backgroundColor: theme.swatch }}
                          aria-hidden="true"
                        />
                        <span className="text-[10.5px] font-bold truncate">{theme.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-extrabold text-[#fde68a]">ألوان الحيطان</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {WALL_THEMES.map((theme) => {
                    const active = layout.wallThemeId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        data-testid={`wall-theme-${theme.id}`}
                        aria-pressed={active}
                        onClick={() => onSelectWallTheme(theme.id)}
                        className={`p-2 rounded-lg border text-right flex items-center gap-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#3b2918] border-[#facc15] text-[#fef08a]'
                            : 'bg-[#2a1d15] border-[#c89b3c]/25 text-[#e6d5bc] hover:bg-[#35251a]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-sm border border-white/30 shrink-0"
                          style={{ backgroundColor: theme.swatch }}
                          aria-hidden="true"
                        />
                        <span className="text-[10.5px] font-bold truncate">{theme.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
