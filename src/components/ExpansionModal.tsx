import React from 'react';
import { Hammer, Sparkles, Tv, X } from 'lucide-react';
import { canBuyBranchTv, TV_UPGRADE_CONFIG } from '../game/celebrities';
import { BRANCH_CONFIG, ECONOMY_CONFIG } from '../game/config';
import { getNasbaUpgradeCost, getTableCost, isEncroachingSidewalk } from '../game/economy';
import { getTalentBonuses } from '../game/talents';
import {
  canUnlockRooftopLounge,
  getMaxTablesForBranch,
  ROOFTOP_CONFIG,
} from '../game/phase2';
import { SPRITE_URLS } from '../game/sprites';
import type { PersistentGameState } from '../game/types';

interface ExpansionModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onBuyTable: () => void;
  onUpgradeNasba: () => void;
  onBuySidewalkPermit: () => void;
  onUnlockRooftop: () => void;
  onBuyTv: () => void;
  onOpenBuildMode: () => void;
}

export const ExpansionModal: React.FC<ExpansionModalProps> = ({
  state,
  onClose,
  onBuyTable,
  onUpgradeNasba,
  onBuySidewalkPermit,
  onUnlockRooftop,
  onBuyTv,
  onOpenBuildMode,
}) => {
  const branchCfg = BRANCH_CONFIG[state.activeBranch];
  const branch = state.branches[state.activeBranch];
  const discountMult = getTalentBonuses(state).upgradeCostMultiplier;
  const tableCost = getTableCost(branch.tablesOwned, discountMult);
  const nasbaCost = getNasbaUpgradeCost(branch.nasbaUpgradeLevel, discountMult);
  const maxTables = getMaxTablesForBranch(branch);
  const maxTablesReached = branch.tablesOwned >= maxTables;
  const maxNasbaReached = branch.nasbaUpgradeLevel >= ECONOMY_CONFIG.maxNasbaLevel;
  const encroaching = isEncroachingSidewalk(state);
  const nextIsOutdoor = branch.tablesOwned >= ECONOMY_CONFIG.maxIndoorTablesWithoutPermit;
  const rooftopCheck = canUnlockRooftopLounge(state);
  const tvCheck = canBuyBranchTv(state);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="التوسع والفرش"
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
              التوسع والفرش — {branchCfg.name}
            </h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              زود طربيزات النحاس وكراسي البامبو، طوّر النصبة، وافتح جلسة السطح عشان تستقبل زباين أكتر
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التوسع والفرش"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* Wave 1: Build Mode Entry Banner */}
          <div className="p-4 rounded-xl bg-gradient-to-l from-[#1a3a2f] to-[#242c1d] border border-[#4ade80]/50 flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-md">
              <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#86efac]">
                <Hammer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تصميم القهوة الحر</span>
              </div>
              <h3 className="text-base font-bold text-[#fff4de] mt-0.5">
                وضع البناء — رتّب الطربيزات والديكور والألوان
              </h3>
              <p className="text-xs text-[#d6e9de] mt-0.5">
                انقل ولف الطربيزات، ركّب زينة وفوانيس، وغيّر ألوان الأرضية والحيطان لكل فرع لوحده!
              </p>
            </div>
            <button
              type="button"
              data-testid="open-build-mode-from-expansion"
              onClick={onOpenBuildMode}
              className="px-4 py-2.5 rounded-xl bg-[#4ade80] hover:bg-[#86efac] text-[#052e16] text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 shadow-md"
            >
              <Hammer className="w-4 h-4" aria-hidden="true" />
              <span>افتح وضع البناء</span>
            </button>
          </div>

          {/* Tables & Bamboo Chairs */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-md">
              <div className="text-xs text-[#cbb799]">
                الطربيزات الحالية: <strong className="text-[#fde68a] tabular-nums">{branch.tablesOwned}</strong> /{' '}
                {maxTables}
              </div>
              <h3 className="text-base font-bold text-[#fff4de] mt-0.5">
                طربيزة نحاس وكراسي بامبو إضافية
              </h3>
              <p className="text-xs text-[#cbb799] mt-1">
                {branch.tablesOwned >= ECONOMY_CONFIG.maxTotalTablesPerBranch && branch.hasRooftopLounge
                  ? 'الطربيزة دي هتتفرش فوق في جلسة السطح تحت الزينة وعشة الحمام!'
                  : nextIsOutdoor && !branch.hasSidewalkPermit
                  ? 'خلي بالك: الطربيزة الجاية هتتفرش بره حدود المحل على الرصيف، وموظف الحي ممكن يضايقك لحد ما تطلع الرخصة!'
                  : 'كل طربيزة جديدة بتستقبل زبون زيادة في نفس الوقت وبتزود دخل القهوة.'}
              </p>
            </div>

            {maxTablesReached ? (
              <span className="text-xs font-bold text-[#86efac]">المحل مفروش على آخره!</span>
            ) : (
              <button
                type="button"
                disabled={state.money < tableCost}
                onClick={onBuyTable}
                className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  state.money >= tableCost
                    ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                    : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                }`}
              >
                اشترِ طربيزة ({tableCost.toLocaleString('ar-EG')} ج)
              </button>
            )}
          </div>

          {/* Nasba Brewing Speed Upgrade */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-md">
              <div className="text-xs text-[#cbb799]">
                مستوى النصبة: <strong className="text-[#fde68a] tabular-nums">{branch.nasbaUpgradeLevel}</strong> /{' '}
                {ECONOMY_CONFIG.maxNasbaLevel} · سرعة تحضير +{branch.nasbaUpgradeLevel * 14}%
              </div>
              <h3 className="text-base font-bold text-[#fff4de] mt-0.5">
                تطوير النصبة والسماور والكنك النحاس
              </h3>
              <p className="text-xs text-[#cbb799] mt-1">
                تجهيز النصبة بيسرّع تحضير الشاي والقهوة والسحلب بنسبة 14% في كل ترقية.
              </p>
            </div>

            {maxNasbaReached ? (
              <span className="text-xs font-bold text-[#86efac]">أحدث نصبة في مصر!</span>
            ) : (
              <button
                type="button"
                disabled={state.money < nasbaCost}
                onClick={onUpgradeNasba}
                className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  state.money >= nasbaCost
                    ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                    : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                }`}
              >
                طوّر النصبة ({nasbaCost.toLocaleString('ar-EG')} ج)
              </button>
            )}
          </div>

          {/* Official Sidewalk Permit (El-Hay Expansion) */}
          <div
            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
              encroaching
                ? 'bg-[#451d14] border-[#f87171]/60'
                : 'bg-[#2b1e16] border-[#c89b3c]/30'
            }`}
          >
            <div className="max-w-md">
              <div className="text-xs text-[#cbb799]">
                حالة الرصيف:{' '}
                <strong className={branch.hasSidewalkPermit ? 'text-[#86efac]' : encroaching ? 'text-[#fca5a5]' : 'text-[#fde68a]'}>
                  {branch.hasSidewalkPermit
                    ? 'مرخّص رسمي (إشغال طريق سليم)'
                    : encroaching
                    ? 'مخالفة فرش بره الحدود!'
                    : 'داخل حدود المحل فقط (حد أقصى 5 طربيزات)'}
                </strong>
              </div>
              <h3 className="text-base font-bold text-[#fff4de] mt-0.5">
                رخصة إشغال طريق وتأجير مساحة الرصيف
              </h3>
              <p className="text-xs text-[#cbb799] mt-1">
                بتسمحلك تفرش لحد 8 طربيزات براحتك من غير ما الأستاذ عبد الفتاح موظف الحي يرخم عليك.
              </p>
            </div>

            {branch.hasSidewalkPermit ? (
              <span className="text-xs font-bold text-[#86efac]">معاك الرخصة الرسمية</span>
            ) : (
              <button
                type="button"
                disabled={state.money < ECONOMY_CONFIG.sidewalkPermitCost}
                onClick={onBuySidewalkPermit}
                className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  state.money >= ECONOMY_CONFIG.sidewalkPermitCost
                    ? 'bg-[#15803d] hover:bg-[#16a34a] text-white cursor-pointer'
                    : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                }`}
              >
                طلّع الرخصة ({ECONOMY_CONFIG.sidewalkPermitCost.toLocaleString('ar-EG')} ج)
              </button>
            )}
          </div>

          {/* Phase 2: Rooftop Lounge Expansion (جلسة السطح) */}
          <div
            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
              branch.hasRooftopLounge
                ? 'bg-[#173026] border-[#4ade80]/50'
                : 'bg-[#2b1e16] border-[#d49b38]/40'
            }`}
          >
            <div className="flex items-start gap-3 max-w-md">
              <div className="w-14 h-14 rounded-xl bg-[#1a120d] border border-[#c89b3c]/35 flex items-center justify-center shrink-0 p-1">
                <img
                  src={SPRITE_URLS.rooftop_pigeons}
                  alt={ROOFTOP_CONFIG.title}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#fde68a]">
                  <Sparkles className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
                  <span>توسعة الدور العلوي</span>
                </div>
                <h3 className="text-base font-bold text-[#fff4de] mt-0.5">{ROOFTOP_CONFIG.title}</h3>
                <p className="text-xs text-[#cbb799] mt-1">{ROOFTOP_CONFIG.description}</p>
                <div className="text-[11px] font-bold text-[#86efac] mt-1.5">
                  +{ROOFTOP_CONFIG.extraTableSlots} طربيزات سطح · +{ROOFTOP_CONFIG.moodBonus}% مود · +١٨٪ بقشيش بالليل
                </div>
              </div>
            </div>

            {branch.hasRooftopLounge ? (
              <span className="text-xs font-extrabold text-[#86efac]">جلسة السطح منورة! ✓</span>
            ) : (
              <button
                type="button"
                disabled={!rooftopCheck.canUnlock}
                onClick={onUnlockRooftop}
                className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  rooftopCheck.canUnlock
                    ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                    : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                }`}
              >
                {rooftopCheck.canUnlock
                  ? `افتح جلسة السطح (${ROOFTOP_CONFIG.unlockCost.toLocaleString('ar-EG')} ج)`
                  : rooftopCheck.reason}
              </button>
            )}
          </div>

          {/* Stage 1: Café 55-inch TV for Derby Matches & Football Celebrities */}
          <div
            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
              branch.hasTv
                ? 'bg-[#173026] border-[#4ade80]/50'
                : 'bg-[#2b1e16] border-[#d49b38]/40'
            }`}
          >
            <div className="flex items-start gap-3 max-w-md">
              <div className="w-12 h-12 rounded-xl bg-[#1a120d] border border-[#c89b3c]/35 flex items-center justify-center shrink-0">
                <Tv className="w-6 h-6 text-[#facc15]" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-[#fde68a]">ماتشات القمة والضيوف</div>
                <h3 className="text-base font-bold text-[#fff4de] mt-0.5">
                  {TV_UPGRADE_CONFIG.title}
                </h3>
                <p className="text-xs text-[#cbb799] mt-1">{TV_UPGRADE_CONFIG.description}</p>
                <div className="text-[11px] font-bold text-[#86efac] mt-1.5">
                  +{TV_UPGRADE_CONFIG.moodBonus}% مود · يفتح ماتش القمة ونجوم الكورة
                </div>
              </div>
            </div>

            {branch.hasTv ? (
              <span className="text-xs font-extrabold text-[#86efac]">التلفزيون شغال! ✓</span>
            ) : (
              <button
                type="button"
                data-testid="buy-tv-from-expansion"
                disabled={!tvCheck.canBuy}
                onClick={onBuyTv}
                className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  tvCheck.canBuy
                    ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                    : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                }`}
              >
                {tvCheck.canBuy
                  ? `ركّب التلفزيون (${TV_UPGRADE_CONFIG.cost.toLocaleString('ar-EG')} ج)`
                  : tvCheck.reason}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
