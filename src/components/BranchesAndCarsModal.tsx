import React, { useState } from 'react';
import { CheckCircle2, Clock, Compass, Map, X } from 'lucide-react';
import { BRANCH_CONFIG, BRANCH_ORDER, CAR_CONFIG, CAR_ORDER } from '../game/config';
import {
  BRANCH_SPECIALIZATIONS,
  canSwitchBranchSpecialization,
  getBranchSpecializationEntry,
  SPECIALIZATION_COOLDOWN_SECONDS,
  SPECIALIZATION_ORDER,
} from '../game/specializations';
import { getCarSpriteUrl } from '../game/sprites';
import type {
  BranchId,
  BranchSpecializationId,
  CarId,
  PersistentGameState,
} from '../game/types';

interface BranchesAndCarsModalProps {
  state: PersistentGameState;
  initialTab?: 'branches' | 'specializations' | 'cars';
  onClose: () => void;
  onOpenMap: () => void;
  onSelectOrUnlockBranch: (branchId: BranchId) => void;
  onSwitchSpecialization: (branchId: BranchId, specId: BranchSpecializationId) => void;
  onBuyOrEquipCar: (carId: CarId) => void;
}

export const BranchesAndCarsModal: React.FC<BranchesAndCarsModalProps> = ({
  state,
  initialTab = 'branches',
  onClose,
  onOpenMap,
  onSelectOrUnlockBranch,
  onSwitchSpecialization,
  onBuyOrEquipCar,
}) => {
  const [tab, setTab] = useState<'branches' | 'specializations' | 'cars'>(initialTab);
  const [specBranchId, setSpecBranchId] = useState<BranchId>(state.activeBranch);

  const unlockedBranches = BRANCH_ORDER.filter((bId) => state.branches[bId]?.unlocked);
  const selectedSpecBranch = state.branches[specBranchId]?.unlocked
    ? specBranchId
    : state.activeBranch;
  const specEntry = getBranchSpecializationEntry(state, selectedSpecBranch);
  const activeSpecCfg = BRANCH_SPECIALIZATIONS[specEntry.specializationId];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الفروع والعربيات"
      data-testid="branches-modal"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88dvh] sm:max-h-[84vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">
              إمبراطورية المعلم — الفروع والتخصصات
            </h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              افتح فروع جديدة، حدّد تخصص كل فرع (رياضة / مثقفين / سياحية)، واركن عربيتك قدام القهوة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الفروع والعربيات"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs + Quick Map Shortcut */}
        <div className="px-5 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#18100b] border border-[#c89b3c]/20">
            <button
              type="button"
              data-testid="tab-branches"
              onClick={() => setTab('branches')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'branches'
                  ? 'bg-[#d49b38] text-[#1a110b]'
                  : 'text-[#cbb799] hover:text-[#fff4de]'
              }`}
            >
              فروع الأحياء
            </button>
            <button
              type="button"
              data-testid="tab-specializations"
              onClick={() => setTab('specializations')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                tab === 'specializations'
                  ? 'bg-[#d49b38] text-[#1a110b]'
                  : 'text-[#cbb799] hover:text-[#fff4de]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تخصص الفروع</span>
            </button>
            <button
              type="button"
              data-testid="tab-cars"
              onClick={() => setTab('cars')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'cars'
                  ? 'bg-[#d49b38] text-[#1a110b]'
                  : 'text-[#cbb799] hover:text-[#fff4de]'
              }`}
            >
              العربيات
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenMap}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#174837] hover:bg-[#1f5e48] border border-[#d8ac4a]/65 text-[#fde68a] text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors"
          >
            <Map className="w-4 h-4" aria-hidden="true" />
            <span>خريطة وسط البلد</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto ahwa-scroll space-y-3.5">
          {tab === 'branches' &&
            BRANCH_ORDER.map((branchId) => {
              const cfg = BRANCH_CONFIG[branchId];
              const prog = state.branches[branchId];
              const isCurrent = state.activeBranch === branchId;
              const canUnlock = !prog.unlocked && state.money >= cfg.unlockCost;
              const bSpec =
                BRANCH_SPECIALIZATIONS[getBranchSpecializationEntry(state, branchId).specializationId];

              return (
                <div
                  key={branchId}
                  className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                    isCurrent
                      ? 'bg-[#2f2318] border-[#d49b38]'
                      : 'bg-[#261a13] border-[#c89b3c]/25'
                  }`}
                >
                  <div className="max-w-md">
                    <div className="flex items-center gap-2 text-xs text-[#cbb799] flex-wrap">
                      <span>أسعار الزباين ×{cfg.priceToleranceMultiplier.toFixed(2)}</span>
                      <span aria-hidden="true">·</span>
                      <span>زحمة الشارع ×{cfg.trafficMultiplier.toFixed(2)}</span>
                      {prog.unlocked && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: bSpec.accentColor }} className="font-bold">
                            {bSpec.icon} {bSpec.shortLabel}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#fff4de] mt-0.5">{cfg.name}</h3>
                    <p className="text-xs text-[#cbb799] mt-0.5">{cfg.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {prog.unlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          setSpecBranchId(branchId);
                          setTab('specializations');
                        }}
                        className="px-3 py-2 rounded-lg bg-[#1c130e] hover:bg-[#312219] border border-[#c89b3c]/35 text-[#fde68a] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        تغيير التخصص
                      </button>
                    )}

                    {isCurrent ? (
                      <span className="text-xs font-extrabold text-[#86efac] whitespace-nowrap">
                        الفرع المفتوح حالياً
                      </span>
                    ) : prog.unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectOrUnlockBranch(branchId)}
                        className="px-4 py-2 rounded-lg bg-[#174837] hover:bg-[#1f5e48] border border-[#d49b38]/50 text-[#fde68a] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        روح للفرع ده
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canUnlock}
                        onClick={() => onSelectOrUnlockBranch(branchId)}
                        className={`px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                          canUnlock
                            ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                            : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                        }`}
                      >
                        افتح الفرع ({cfg.unlockCost.toLocaleString('ar-EG')} ج)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {tab === 'specializations' && (
            <div className="space-y-3.5" data-testid="specializations-panel">
              {/* Branch Switcher for Unlocked Branches */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#1a120d] border border-[#c89b3c]/30">
                <div className="flex flex-wrap items-center gap-1.5">
                  {unlockedBranches.map((bId) => {
                    const isSel = selectedSpecBranch === bId;
                    return (
                      <button
                        key={bId}
                        type="button"
                        onClick={() => setSpecBranchId(bId)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          isSel
                            ? 'bg-[#d49b38] text-[#1a110b]'
                            : 'bg-[#2a1d15] text-[#cbb799] hover:text-[#fff4de]'
                        }`}
                      >
                        {BRANCH_CONFIG[bId].name}
                      </button>
                    );
                  })}
                </div>
                <div className="text-xs text-[#cbb799]">
                  الخزنة:{' '}
                  <strong className="text-[#fde68a] tabular-nums">
                    {Math.round(state.money).toLocaleString('ar-EG')} ج
                  </strong>
                </div>
              </div>

              {/* Current Specialization & Cooldown Status */}
              <div className="p-3.5 rounded-xl bg-[#271b13] border border-[#d49b38]/45 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[#cbb799]">
                    تخصص {BRANCH_CONFIG[selectedSpecBranch].name} الحالي
                  </div>
                  <div
                    data-testid="active-specialization-name"
                    className="text-base font-extrabold text-[#fff4de] mt-0.5"
                  >
                    {activeSpecCfg.icon} {activeSpecCfg.name}
                  </div>
                </div>

                {specEntry.cooldownRemainingSeconds > 0 ? (
                  <div
                    data-testid="specialization-cooldown-badge"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3b1e14] border border-[#fbbf24]/60 text-xs font-extrabold text-[#fde047] tabular-nums"
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>فترة انتظار: {Math.ceil(specEntry.cooldownRemainingSeconds)} ث</span>
                  </div>
                ) : (
                  <div className="text-[11px] text-[#86efac] font-bold">
                    جاهز للتغيير (فترة الانتظار بعد التغيير {SPECIALIZATION_COOLDOWN_SECONDS} ث)
                  </div>
                )}
              </div>

              {/* Specialization Options */}
              <div className="space-y-3">
                {SPECIALIZATION_ORDER.map((specId) => {
                  const cfg = BRANCH_SPECIALIZATIONS[specId];
                  const isCurrent = specEntry.specializationId === specId;
                  const check = canSwitchBranchSpecialization(state, selectedSpecBranch, specId);

                  return (
                    <div
                      key={specId}
                      data-testid={`spec-card-${specId}`}
                      className={`p-4 rounded-xl border space-y-2.5 ${
                        isCurrent
                          ? 'bg-[#2c2116] border-[#d49b38]'
                          : 'bg-[#1f150f] border-[#c89b3c]/25'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex-1 min-w-[200px]">
                          <div className="flex items-center gap-2">
                            <span className="text-xl" aria-hidden="true">{cfg.icon}</span>
                            <h4 className="text-base font-extrabold text-[#fff4de]">{cfg.name}</h4>
                          </div>
                          <p
                            className="text-xs font-bold mt-0.5"
                            style={{ color: cfg.accentColor }}
                          >
                            {cfg.tagline}
                          </p>
                          <p className="text-xs text-[#cbb799] mt-1 leading-relaxed">
                            {cfg.description}
                          </p>
                        </div>

                        <div className="shrink-0">
                          {isCurrent ? (
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#86efac] whitespace-nowrap">
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              التخصص النشط
                            </span>
                          ) : (
                            <button
                              type="button"
                              data-testid={`select-spec-${specId}`}
                              disabled={!check.allowed}
                              onClick={() => onSwitchSpecialization(selectedSpecBranch, specId)}
                              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                                check.allowed
                                  ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                                  : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                              }`}
                            >
                              {check.cooldownSeconds > 0
                                ? `انتظر ${check.cooldownSeconds}ث`
                                : `فعّل (${check.cost.toLocaleString('ar-EG')} ج)`}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#c89b3c]/15 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-[#e7d6bd]">
                        {cfg.boostHighlights.map((line, i) => (
                          <span key={i}>• {line}</span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'cars' &&
            CAR_ORDER.map((carId) => {
              const cfg = CAR_CONFIG[carId];
              const owned = state.ownedCars.includes(carId);
              const equipped = state.activeCar === carId;
              const canBuy = !owned && state.money >= cfg.cost;

              return (
                <div
                  key={carId}
                  className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                    equipped
                      ? 'bg-[#2f2318] border-[#d49b38]'
                      : 'bg-[#261a13] border-[#c89b3c]/25'
                  }`}
                >
                  <div className="flex items-center gap-3.5 max-w-md">
                    {/* Hand-Painted Isometric Car Sprite */}
                    <div className="w-16 h-14 rounded-xl bg-[#1a120d] border border-[#c89b3c]/40 flex items-center justify-center shrink-0 p-1">
                      {getCarSpriteUrl(carId) && (
                        <img
                          src={getCarSpriteUrl(carId)!}
                          alt={cfg.name}
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                    <div>
                      <div className="text-xs text-[#cbb799]">
                        {cfg.nickname} · هيبة +{Math.round(cfg.prestigeBonus * 100)}% جذب زباين
                      </div>
                      <h3 className="text-base font-bold text-[#fff4de]">{cfg.name}</h3>
                      <p className="text-xs text-[#cbb799] mt-0.5">{cfg.description}</p>
                    </div>
                  </div>

                  {equipped ? (
                    <span className="text-xs font-extrabold text-[#86efac] whitespace-nowrap">
                      راكنة قدام القهوة
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onBuyOrEquipCar(carId)}
                      className="px-4 py-2 rounded-lg bg-[#174837] hover:bg-[#1f5e48] border border-[#d49b38]/50 text-[#fde68a] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      اركنها قدام المحل
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyOrEquipCar(carId)}
                      className={`px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                        canBuy
                          ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                          : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                      }`}
                    >
                      اشترِ العربية ({cfg.cost.toLocaleString('ar-EG')} ج)
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
