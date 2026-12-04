import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  Film,
  Package,
  RefreshCw,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { MENU_CONFIG } from '../game/config';
import {
  getInventoryAlerts,
  getInventoryQualityBonuses,
  getLockedMenuItemsByShortage,
  getMaterialCapacity,
  getMaterialMarketPrice,
  getStorageUpgradeCost,
  LOW_STOCK_RATIO_THRESHOLD,
  MAX_STORAGE_UPGRADE_LEVEL,
  RAW_MATERIAL_ORDER,
  RAW_MATERIALS,
  STORAGE_CAPACITY_PER_LEVEL,
  SUPPLIER_ORDER,
  SUPPLIERS,
} from '../game/inventory';
import type {
  PersistentGameState,
  RawMaterialId,
  SupplierTierId,
} from '../game/types';

interface InventoryModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onSelectSupplier: (supplierId: SupplierTierId) => void;
  onBuyMaterial: (materialId: RawMaterialId, mode: 'batch' | 'fill') => void;
  onRestockAllLow: () => void;
  onUpgradeStorage: () => void;
  adsEnabled?: boolean;
  dailyAdRemaining?: number;
  onRequestInstantRestockAd?: () => void;
  onAdOpportunityShown?: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  state,
  onClose,
  onSelectSupplier,
  onBuyMaterial,
  onRestockAllLow,
  onUpgradeStorage,
  adsEnabled = false,
  dailyAdRemaining = 0,
  onRequestInstantRestockAd,
  onAdOpportunityShown,
}) => {
  const inv = state.inventory;
  const activeSupplier = inv?.activeSupplier ?? 'standard';
  const qualityBonuses = getInventoryQualityBonuses(state);
  const alerts = getInventoryAlerts(state);
  const lockedItems = getLockedMenuItemsByShortage(state);
  const storageLevel = inv?.storageUpgradeLevel ?? 0;
  const storageCost = getStorageUpgradeCost(storageLevel);
  const canUpgradeStorage =
    storageLevel < MAX_STORAGE_UPGRADE_LEVEL && state.money >= storageCost;
  const hasRestockNeed = alerts.empty.length > 0 || alerts.low.length > 0;
  const loggedOpportunityRef = useRef(false);

  useEffect(() => {
    if (hasRestockNeed && !loggedOpportunityRef.current) {
      loggedOpportunityRef.current = true;
      onAdOpportunityShown?.();
    }
  }, [hasRestockNeed, onAdOpportunityShown]);

  const activeCrises = RAW_MATERIAL_ORDER.map((mId) => ({
    mat: RAW_MATERIALS[mId],
    info: getMaterialMarketPrice(state, mId, activeSupplier),
  })).filter((x) => x.info.crisisLabel !== null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="المخزون والموردين"
      data-testid="inventory-modal"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold text-[#fde68a] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#f59e0b] shrink-0" aria-hidden="true" />
              <span>مخزن القهوة والموردين</span>
            </h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              راقب البن والسكر والشاي والنعناع والفحم والمية — النقص بيقفل الأصناف، وجودة المورد بترفع البقشيش
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المخزون والموردين"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* Top Summary Strip + Quick Restock */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#1a120d] border border-[#c89b3c]/30">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div>
                <span className="text-[#cbb799]">الخزنة: </span>
                <strong className="text-[#fde68a] tabular-nums">
                  {Math.round(state.money).toLocaleString('ar-EG')} ج
                </strong>
              </div>
              <span className="text-[#c89b3c]/30" aria-hidden="true">·</span>
              <div>
                <span className="text-[#cbb799]">تأثير جودة الخامات على البقشيش: </span>
                <strong
                  data-testid="inventory-quality-tip-mult"
                  className={
                    qualityBonuses.tipMultiplier >= 1.1
                      ? 'text-[#4ade80] tabular-nums'
                      : qualityBonuses.tipMultiplier < 0.95
                      ? 'text-[#fbbf24] tabular-nums'
                      : 'text-[#93c5fd] tabular-nums'
                  }
                >
                  ×{qualityBonuses.tipMultiplier.toFixed(2)}
                </strong>
              </div>
              <span className="text-[#c89b3c]/30" aria-hidden="true">·</span>
              <div>
                <span className="text-[#cbb799]">توسيع المخزن: </span>
                <strong className="text-[#fff4de] tabular-nums">
                  مستوى {storageLevel}/{MAX_STORAGE_UPGRADE_LEVEL}
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {adsEnabled && dailyAdRemaining > 0 && hasRestockNeed && onRequestInstantRestockAd && (
                <button
                  type="button"
                  data-testid="inventory-instant-restock-ad-btn"
                  onClick={onRequestInstantRestockAd}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#174837] hover:bg-[#1f5e48] border border-[#4ade80]/60 text-[#dcfce7] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Film className="w-3.5 h-3.5 text-[#fde047]" aria-hidden="true" />
                  <span>تموين فوري مجاني (إعلان)</span>
                </button>
              )}
              <button
                type="button"
                data-testid="inventory-restock-all-btn"
                onClick={onRestockAllLow}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>توريد سريع للنواقص</span>
              </button>
            </div>
          </div>

          {/* Shortage / Locked Menu Warning */}
          {(lockedItems.length > 0 || alerts.low.length > 0) && (
            <div
              data-testid="inventory-shortage-banner"
              className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                lockedItems.length > 0
                  ? 'bg-[#451512]/90 border-[#f87171]/70 text-[#fee2e2]'
                  : 'bg-[#3d2810]/90 border-[#fbbf24]/65 text-[#fef3c7]'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#fde047]" aria-hidden="true" />
              <div className="space-y-1">
                {lockedItems.length > 0 && (
                  <p className="font-extrabold">
                    أصناف مقفولة حالياً بسبب نفاد الخامات:{' '}
                    {lockedItems.map((id) => MENU_CONFIG[id].name).join('، ')}
                  </p>
                )}
                {alerts.low.length > 0 && (
                  <p>
                    خامات قربت تخلص:{' '}
                    {alerts.low.map((m) => RAW_MATERIALS[m].name).join('، ')} — اطلب توريد قبل ما الزباين تتعطل.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Active Market Price Crises Strip */}
          {activeCrises.length > 0 && (
            <div className="p-3 rounded-xl bg-[#2a1a12] border border-[#f59e0b]/50 text-xs text-[#fde68a] flex flex-wrap items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#fbbf24] shrink-0" aria-hidden="true" />
              <span className="font-bold">حركة السوق الآن:</span>
              {activeCrises.map(({ mat, info }) => (
                <span key={mat.id} className="text-[#f5ebd8]">
                  {mat.icon} {info.crisisLabel}
                </span>
              ))}
            </div>
          )}

          {/* 3 Suppliers Selector */}
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-[#fde68a]">اختار المورد (السعر مقابل جودة البقشيش)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SUPPLIER_ORDER.map((supId) => {
                const sup = SUPPLIERS[supId];
                const isSelected = activeSupplier === supId;
                return (
                  <button
                    key={supId}
                    type="button"
                    data-testid={`supplier-${supId}`}
                    onClick={() => onSelectSupplier(supId)}
                    className={`p-3 rounded-xl border text-right transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-[#2f2318] border-[#d49b38] shadow-[0_0_0_1px_rgba(212,155,56,0.45)]'
                        : 'bg-[#1c130e] hover:bg-[#271b14] border-[#c89b3c]/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#fff4de]">{sup.name}</span>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <div
                      className="text-[11px] font-extrabold"
                      style={{ color: sup.accentColor }}
                    >
                      {sup.badge}
                    </div>
                    <p className="text-[11px] text-[#cbb799] leading-snug">{sup.tagline}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6 Raw Materials Grid */}
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-[#fde68a]">خامات المخزن (٦ أصناف أساسية)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {RAW_MATERIAL_ORDER.map((matId) => {
                const cfg = RAW_MATERIALS[matId];
                const stock = inv?.stock?.[matId] ?? 0;
                const cap = getMaterialCapacity(state, matId);
                const pct = Math.max(0, Math.min(100, Math.round((stock / Math.max(1, cap)) * 100)));
                const isEmpty = stock <= 0;
                const isLow = !isEmpty && stock <= Math.ceil(cap * LOW_STOCK_RATIO_THRESHOLD);
                const market = getMaterialMarketPrice(state, matId, activeSupplier);
                const room = Math.max(0, cap - stock);
                const batchUnits = Math.min(room, market.batchSize);
                const batchCost = Math.max(1, Math.round(batchUnits * market.unitPrice));
                const fillCost = Math.max(1, Math.round(room * market.unitPrice));
                const stockedQuality = SUPPLIERS[inv?.qualityByMaterial?.[matId] ?? 'standard'];

                return (
                  <div
                    key={matId}
                    data-testid={`material-card-${matId}`}
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      isEmpty
                        ? 'bg-[#361513] border-[#f87171]/70'
                        : isLow
                        ? 'bg-[#312212] border-[#fbbf24]/60'
                        : 'bg-[#261a13] border-[#c89b3c]/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="text-2xl leading-none mt-0.5 shrink-0" aria-hidden="true">
                          {cfg.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-[#fff4de]">{cfg.name}</div>
                          <div className="text-[11px] text-[#cbb799] mt-0.5">
                            جودة المخزون: <strong style={{ color: stockedQuality.accentColor }}>{stockedQuality.name}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="text-left shrink-0 tabular-nums">
                        <div
                          data-testid={`material-stock-${matId}`}
                          className={`text-sm font-extrabold ${
                            isEmpty ? 'text-[#fca5a5]' : isLow ? 'text-[#fde047]' : 'text-[#86efac]'
                          }`}
                        >
                          {stock} / {cap}
                        </div>
                        <div className="text-[10.5px] text-[#cbb799]">{cfg.unitLabel}</div>
                      </div>
                    </div>

                    {/* Capacity Bar */}
                    <div className="h-2 rounded-full bg-[#140e0a] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isEmpty
                            ? 'bg-[#ef4444]'
                            : isLow
                            ? 'bg-[#f59e0b]'
                            : 'bg-[#4ade80]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Price & Crisis Indicator */}
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#cbb799] tabular-nums">
                        سعر الوحدة: <strong className="text-[#fde68a]">{market.unitPrice.toFixed(1)} ج</strong>
                      </span>
                      {market.crisisLabel ? (
                        <span
                          className={`inline-flex items-center gap-1 font-extrabold ${
                            market.trend === 'surge' ? 'text-[#fca5a5]' : 'text-[#86efac]'
                          }`}
                        >
                          {market.trend === 'surge' ? (
                            <TrendingUp className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <TrendingDown className="w-3 h-3" aria-hidden="true" />
                          )}
                          {market.crisisLabel}
                        </span>
                      ) : (
                        <span className="text-[#9e8b71]">سعر السوق مستقر</span>
                      )}
                    </div>

                    {/* Buy Actions */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        data-testid={`buy-material-${matId}`}
                        disabled={room <= 0 || state.money < batchCost}
                        onClick={() => onBuyMaterial(matId, 'batch')}
                        className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                          room > 0 && state.money >= batchCost
                            ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                            : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                        }`}
                      >
                        <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {room <= 0
                            ? 'المخزن مليان'
                            : `+${batchUnits} (${batchCost.toLocaleString('ar-EG')} ج)`}
                        </span>
                      </button>

                      {room > batchUnits && (
                        <button
                          type="button"
                          data-testid={`fill-material-${matId}`}
                          disabled={state.money < fillCost}
                          onClick={() => onBuyMaterial(matId, 'fill')}
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                            state.money >= fillCost
                              ? 'bg-[#174837] hover:bg-[#1f5e48] border border-[#4ade80]/50 text-[#dcfce7] cursor-pointer'
                              : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                          }`}
                        >
                          املا ({fillCost.toLocaleString('ar-EG')} ج)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Storage Expansion Card */}
          <div className="p-4 rounded-xl bg-[#1b130e] border border-[#c89b3c]/35 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-[#fde68a] flex items-center gap-1.5">
                <ArrowUpCircle className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />
                <span>توسيع سعة المخزن (مستوى {storageLevel}/{MAX_STORAGE_UPGRADE_LEVEL})</span>
              </h4>
              <p className="text-xs text-[#cbb799] mt-0.5">
                كل ترقية بتزود سعة كل خامة بـ +{STORAGE_CAPACITY_PER_LEVEL} وحدة عشان تخزّن وقت الرخص وتتفادى أزمات الأسعار.
              </p>
            </div>
            {storageLevel >= MAX_STORAGE_UPGRADE_LEVEL ? (
              <span className="text-xs font-extrabold text-[#86efac]">أقصى سعة مفتوحة ✓</span>
            ) : (
              <button
                type="button"
                data-testid="upgrade-storage-btn"
                disabled={!canUpgradeStorage}
                onClick={onUpgradeStorage}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                  canUpgradeStorage
                    ? 'bg-[#174837] hover:bg-[#1f5e48] border border-[#4ade80]/60 text-[#fde68a] cursor-pointer'
                    : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                }`}
              >
                وسّع المخزن ({storageCost.toLocaleString('ar-EG')} ج)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
