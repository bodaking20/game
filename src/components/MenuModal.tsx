import React from 'react';
import { AlertTriangle, CheckCircle2, Lock, Sparkles, X } from 'lucide-react';
import { MENU_CONFIG, MENU_ORDER } from '../game/config';
import { evaluateMenuPrice, getOptimalPrice } from '../game/economy';
import { getMenuItemStockStatus, RAW_MATERIALS } from '../game/inventory';
import { getSeasonConfig, getShishaUnlockCheck, SHISHA_STAGES } from '../game/phase2';
import { getActiveBranchSpecialization } from '../game/specializations';
import { getMenuSpriteUrl } from '../game/sprites';
import type { MenuItemId, PersistentGameState } from '../game/types';

interface MenuModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onChangePrice: (itemId: MenuItemId, price: number) => void;
  onUnlockItem: (itemId: MenuItemId) => void;
  onOpenInventory?: () => void;
}

export const MenuModal: React.FC<MenuModalProps> = ({
  state,
  onClose,
  onChangePrice,
  onUnlockItem,
  onOpenInventory,
}) => {
  const seasonCfg = getSeasonConfig(state.season);
  const activeSpec = getActiveBranchSpecialization(state);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="المنيو والتسعير"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88dvh] sm:max-h-[84vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">المنيو والتسعير</h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              حدد سعر كل مشروب بنفسك — السعر بيأثر مباشرة على رضا الزباين وسرعة دخولهم
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المنيو"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* 3-Stage Shisha Evolution Bar */}
          <div className="p-3.5 rounded-xl bg-[#281b13] border border-[#d49b38]/35 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-[#fde68a]">
                مسار تطور الشيشة (عادية ← فواكه ← VIP)
              </span>
              <span className="text-[11px] text-[#cbb799]">
                سمعتك الحالية: <strong className="text-[#fde68a]">{state.reputation.toFixed(1)}★</strong>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SHISHA_STAGES.map((stage) => {
                const isOpen = state.unlockedMenuItems[stage.itemId];
                const chk = getShishaUnlockCheck(state, stage.itemId);
                return (
                  <div
                    key={stage.itemId}
                    className={`p-2 rounded-lg border text-center ${
                      isOpen
                        ? 'bg-[#173328] border-[#4ade80]/50 text-[#bbf7d0]'
                        : chk.allowed
                        ? 'bg-[#332418] border-[#d49b38]/60 text-[#fde68a]'
                        : 'bg-[#1a120d] border-[#c89b3c]/15 text-[#9a866f]'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-[11px] font-extrabold">
                      {isOpen && <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80]" aria-hidden="true" />}
                      <span>{stage.label}</span>
                    </div>
                    <div className="text-[10px] mt-0.5 opacity-85">
                      {isOpen ? 'مفتوحة ✓' : chk.reason ?? 'جاهزة للفتح'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {MENU_ORDER.map((itemId) => {
            const cfg = MENU_CONFIG[itemId];
            const unlocked = state.unlockedMenuItems[itemId];
            const shishaCheck = getShishaUnlockCheck(state, itemId);
            const currentPrice = state.menuPrices[itemId];
            const optimal = getOptimalPrice(itemId, state.activeBranch, activeSpec.id);
            const evaluation = evaluateMenuPrice(itemId, currentPrice, state.activeBranch, activeSpec.id);
            const stockStatus = getMenuItemStockStatus(state, itemId);
            const canAfford = state.money >= cfg.unlockCost;
            const isSeasonalHit =
              seasonCfg.id !== 'ordinary' && seasonCfg.preferredItems.includes(itemId);

            const toneColor =
              evaluation.tone === 'great'
                ? 'text-[#86efac]'
                : evaluation.tone === 'fair'
                ? 'text-[#fde68a]'
                : evaluation.tone === 'high'
                ? 'text-[#fdba74]'
                : 'text-[#fca5a5]';

            return (
              <div
                key={itemId}
                className={`p-4 rounded-xl border transition-colors ${
                  unlocked
                    ? 'bg-[#2b1e16] border-[#c89b3c]/30'
                    : 'bg-[#1c130e] border-[#c89b3c]/15'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-14 rounded-xl bg-[#1a120d] border border-[#c89b3c]/35 flex items-center justify-center shrink-0 p-1.5">
                      <img
                        src={getMenuSpriteUrl(itemId)}
                        alt={cfg.name}
                        className={`w-full h-full object-contain ${unlocked ? '' : 'opacity-55 grayscale-[35%]'}`}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-[#fff4de]">{cfg.name}</h3>
                        {isSeasonalHit && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#3c2716] border border-[#facc15]/45 text-[10px] font-extrabold text-[#fef08a]">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            مطلوب في {seasonCfg.shortLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#cbb799] mt-0.5">{cfg.description}</p>
                      <p className="text-xs text-[#a99375] mt-1">
                        الأنواع: {cfg.variants.join(' · ')}
                      </p>
                    </div>
                  </div>

                  {unlocked ? (
                    <div className="text-left shrink-0">
                      <div className="text-lg font-extrabold text-[#fde68a] tabular-nums">
                        {currentPrice} ج
                      </div>
                      <div className="text-[11px] text-[#cbb799] tabular-nums">
                        السعر المثالي هنا ~{optimal} ج
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford || !shishaCheck.allowed}
                      onClick={() => onUnlockItem(itemId)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        canAfford && shishaCheck.allowed
                          ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                          : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      {!shishaCheck.allowed
                        ? shishaCheck.reason
                        : `افتح الصنف (${cfg.unlockCost.toLocaleString('ar-EG')} ج)`}
                    </button>
                  )}
                </div>

                {unlocked && !stockStatus.inStock && (
                  <div
                    data-testid={`menu-shortage-${itemId}`}
                    className="mt-3 p-2.5 rounded-lg bg-[#451512] border border-[#f87171]/60 flex flex-wrap items-center justify-between gap-2 text-xs text-[#fee2e2]"
                  >
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#fde047] shrink-0" aria-hidden="true" />
                      مقفول مؤقتاً لنقص:{' '}
                      {stockStatus.missingMaterials.map((m) => RAW_MATERIALS[m].name).join('، ')}
                    </span>
                    {onOpenInventory && (
                      <button
                        type="button"
                        onClick={onOpenInventory}
                        className="px-2.5 py-1 rounded bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-[11px] font-extrabold cursor-pointer"
                      >
                        اطلب من المخزون
                      </button>
                    )}
                  </div>
                )}

                {unlocked && (
                  <div className="mt-3 pt-3 border-t border-[#c89b3c]/15 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor={`price-${itemId}`} className="text-[#e7d6bd] font-semibold">
                        تعديل السعر ({cfg.minPrice} - {cfg.maxPrice} ج)
                      </label>
                      <span className={`font-bold ${toneColor}`}>{evaluation.verdictLabel}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        aria-label={`تقليل سعر ${cfg.name}`}
                        onClick={() => onChangePrice(itemId, Math.max(cfg.minPrice, currentPrice - 1))}
                        className="w-9 h-9 rounded-lg bg-[#1d140f] hover:bg-[#3a281d] border border-[#c89b3c]/30 font-bold text-[#fde68a] cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        id={`price-${itemId}`}
                        type="range"
                        min={cfg.minPrice}
                        max={cfg.maxPrice}
                        value={currentPrice}
                        onChange={(e) => onChangePrice(itemId, Number(e.target.value))}
                        className="flex-1 accent-[#d49b38] cursor-pointer"
                      />
                      <button
                        type="button"
                        aria-label={`زيادة سعر ${cfg.name}`}
                        onClick={() => onChangePrice(itemId, Math.min(cfg.maxPrice, currentPrice + 1))}
                        className="w-9 h-9 rounded-lg bg-[#1d140f] hover:bg-[#3a281d] border border-[#c89b3c]/30 font-bold text-[#fde68a] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
