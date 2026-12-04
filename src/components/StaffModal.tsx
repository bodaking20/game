import React from 'react';
import { AlertTriangle, Coffee, Sparkles, X } from 'lucide-react';
import { STAFF_CONFIG } from '../game/config';
import { getNextStaffTier, getStaffTier, getTotalDailyWages } from '../game/economy';
import {
  BONUS_BOOST_COST,
  getStaffDailyWageWithBonus,
  getStaffProfile,
  getStrikingStaffRoles,
  STAFF_TRAITS,
  TEA_BREAK_COST,
  WAGE_BONUS_TIERS,
} from '../game/phase2';
import { getStaffSpriteUrl } from '../game/sprites';
import type { PersistentGameState, StaffRole } from '../game/types';

interface StaffModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onUpgradeStaff: (role: StaffRole) => void;
  onPayWages: () => void;
  onGiveTeaBreak: (role: StaffRole) => void;
  onGiveBonusBoost: (role: StaffRole) => void;
  onSetWageBonusLevel: (role: StaffRole, level: number) => void;
}

const ROLE_ORDER: StaffRole[] = ['barista', 'sabi', 'floor_keeper', 'shisha_master'];

export const StaffModal: React.FC<StaffModalProps> = ({
  state,
  onClose,
  onUpgradeStaff,
  onPayWages,
  onGiveTeaBreak,
  onGiveBonusBoost,
  onSetWageBonusLevel,
}) => {
  const dailyTotal = getTotalDailyWages(state.staffLevels, state.staffProfiles);
  const canPayWages = state.unpaidWages > 0 && state.money >= state.unpaidWages;
  const strikingRoles = getStrikingStaffRoles(state);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الموظفين واليوميات"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88dvh] sm:max-h-[84vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">طاقم القهوة واليوميات</h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              إجمالي اليومية الحالية: {dailyTotal.toLocaleString('ar-EG')} ج / يوم · تابع طاقة ومزاج وسمة كل موظف
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الموظفين"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* Strike Warning Banner */}
          {strikingRoles.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#541914] border border-[#f87171]/70 flex items-start gap-2.5 text-xs text-[#fee2e2]">
              <AlertTriangle className="w-4 h-4 text-[#fca5a5] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-[#fef08a]">في إضراب في القهوة!</strong>
                <p className="mt-0.5">
                  تأخر اليومية خلى {strikingRoles.length} من الطاقم يشتغلوا بنص سرعتهم ويزودوا الغلطات. اصرف اليومية أو ادّيهم حافز فوري عشان يرجعوا نار!
                </p>
              </div>
            </div>
          )}

          {/* Daily Wage Payout Banner */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/35 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#fde68a]">صرف يومية الموظفين</h3>
              <p className="text-xs text-[#d6c5ab] mt-0.5">
                {state.unpaidWages > 0
                  ? `عليك يوميات متراكمة بقيمة ${state.unpaidWages.toLocaleString('ar-EG')} ج (${state.daysSinceLastWagePaid} يوم) — لو اتأخرت يومين بيبدأوا إضراب.`
                  : 'كل الموظفين قابضين يوميتهم ومبسوطين وشغالين زي الفل!'}
              </p>
            </div>
            <button
              type="button"
              disabled={!canPayWages}
              onClick={onPayWages}
              className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                canPayWages
                  ? 'bg-[#15803d] hover:bg-[#16a34a] text-white cursor-pointer'
                  : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
              }`}
            >
              {state.unpaidWages > 0
                ? `اصرف اليومية (${state.unpaidWages.toLocaleString('ar-EG')} ج)`
                : 'خالص يا معلم'}
            </button>
          </div>

          {ROLE_ORDER.map((role) => {
            const cfg = STAFF_CONFIG[role];
            const level = state.staffLevels[role];
            const current = getStaffTier(role, level);
            const next = getNextStaffTier(role, level);
            const canAfford = next ? state.money >= next.upgradeCost : false;
            const profile = getStaffProfile(state, role);
            const trait = STAFF_TRAITS[profile.trait] ?? STAFF_TRAITS.loyal;
            const effectiveDailyWage = current
              ? getStaffDailyWageWithBonus(current.dailyWage, profile.wageBonusLevel)
              : 0;

            return (
              <div
                key={role}
                className={`p-4 rounded-xl border space-y-3 ${
                  profile.onStrike && current
                    ? 'bg-[#3a1915] border-[#f87171]/60'
                    : 'bg-[#2b1e16] border-[#c89b3c]/25'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-16 rounded-xl bg-[#1a120d] border border-[#c89b3c]/35 flex items-center justify-center shrink-0 p-1">
                      <img
                        src={getStaffSpriteUrl(role)}
                        alt={cfg.label}
                        className={`w-full h-full object-contain ${current ? '' : 'opacity-50 grayscale-[40%]'}`}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap text-xs text-[#cbb799]">
                        <span className="font-bold text-[#fde68a]">{cfg.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{current ? `المستوى ${current.level}` : 'غير معيّن بعد'}</span>
                        {current && (
                          <span className="px-2 py-0.5 rounded bg-[#3a281d] border border-[#d49b38]/35 text-[11px] font-bold text-[#fef3c7]">
                            {trait.badge} {trait.label}
                          </span>
                        )}
                        {current && profile.onStrike && (
                          <span className="px-2 py-0.5 rounded bg-[#991b1b] text-[11px] font-extrabold text-[#fef2f2]">
                            مضرب عن الشغل!
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#fff4de] mt-0.5">
                        {current ? `${current.name} — ${current.title}` : 'محتاج تعيّن معلم للركن ده'}
                      </h3>
                      <p className="text-xs text-[#cbb799] mt-0.5">
                        {current ? `${current.description} · ${trait.description}` : cfg.summary}
                      </p>
                    </div>
                  </div>

                  {current && (
                    <div className="text-left text-xs text-[#e7d6bd] tabular-nums shrink-0">
                      <div>اليومية: {effectiveDailyWage} ج</div>
                      <div>السرعة: ×{current.speedMultiplier.toFixed(2)}</div>
                      {current.mistakeReduction > 0 && (
                        <div>تقليل الغلطات: {Math.round(current.mistakeReduction * 100)}%</div>
                      )}
                      {current.moodBonus > 0 && <div>رفع المود: +{current.moodBonus}%</div>}
                    </div>
                  )}
                </div>

                {/* Phase 2: Energy & Mood Vitality Bars + Care Actions + Wage Bonus Tiers */}
                {current && (
                  <div className="p-3 rounded-xl bg-[#1d140f] border border-[#c89b3c]/15 space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-bold">
                          <span className="text-[#cbb799]">الطاقة</span>
                          <span className="text-[#fde68a] tabular-nums">{Math.round(profile.energy)}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#2f2118] overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              profile.energy >= 50
                                ? 'bg-[#4ade80]'
                                : profile.energy >= 30
                                ? 'bg-[#facc15]'
                                : 'bg-[#f87171]'
                            }`}
                            style={{ width: `${Math.max(4, Math.min(100, Math.round(profile.energy)))}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-bold">
                          <span className="text-[#cbb799]">المزاج</span>
                          <span className="text-[#fde68a] tabular-nums">{Math.round(profile.mood)}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#2f2118] overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              profile.mood >= 60
                                ? 'bg-[#38bdf8]'
                                : profile.mood >= 35
                                ? 'bg-[#facc15]'
                                : 'bg-[#f87171]'
                            }`}
                            style={{ width: `${Math.max(4, Math.min(100, Math.round(profile.mood)))}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={state.money < TEA_BREAK_COST}
                          onClick={() => onGiveTeaBreak(role)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#342419] hover:bg-[#463122] disabled:opacity-40 disabled:cursor-not-allowed border border-[#c89b3c]/35 text-[11px] font-bold text-[#fef3c7] cursor-pointer"
                        >
                          <Coffee className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
                          بريك شاي ({TEA_BREAK_COST} ج)
                        </button>
                        <button
                          type="button"
                          disabled={state.money < BONUS_BOOST_COST}
                          onClick={() => onGiveBonusBoost(role)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#174837] hover:bg-[#1f5d47] disabled:opacity-40 disabled:cursor-not-allowed border border-[#4ade80]/40 text-[11px] font-bold text-[#ecfdf5] cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                          {profile.onStrike
                            ? `فكّ الإضراب بحافز (${BONUS_BOOST_COST} ج)`
                            : `حافز فوري (${BONUS_BOOST_COST} ج)`}
                        </button>
                      </div>

                      {/* 3-Tier Daily Wage Bonus Selector */}
                      <div className="flex items-center gap-1" role="group" aria-label={`مستوى يومية ${cfg.label}`}>
                        <span className="text-[11px] text-[#cbb799] ml-1">بونص اليومية:</span>
                        {WAGE_BONUS_TIERS.map((tier) => {
                          const active = profile.wageBonusLevel === tier.level;
                          return (
                            <button
                              key={tier.level}
                              type="button"
                              aria-pressed={active}
                              onClick={() => onSetWageBonusLevel(role, tier.level)}
                              className={`px-2 py-1 rounded-md text-[11px] font-extrabold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#d49b38] text-[#1a110b]'
                                  : 'bg-[#2c1e16] hover:bg-[#3a281d] text-[#d6c5ab]'
                              }`}
                            >
                              {tier.level === 0 ? 'أساسي' : tier.level === 1 ? '+٢٥٪' : '+٥٠٪'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {next ? (
                  <div className="pt-3 border-t border-[#c89b3c]/15 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#d6c5ab]">
                      <span className="font-bold text-[#f3cf7a]">
                        {current ? 'الترقية الجاية:' : 'التعيين:'} {next.name} ({next.title})
                      </span>
                      <span className="mx-1.5 text-[#cbb799]/50" aria-hidden="true">·</span>
                      <span>يومية {next.dailyWage} ج</span>
                      <span className="mx-1.5 text-[#cbb799]/50" aria-hidden="true">·</span>
                      <span>سرعة ×{next.speedMultiplier.toFixed(2)}</span>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgradeStaff(role)}
                      className={`px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                        canAfford
                          ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                          : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                      }`}
                    >
                      {current ? 'ارفع اليومية ورقّي' : 'عيّن الآن'} ({next.upgradeCost.toLocaleString('ar-EG')} ج)
                    </button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-[#c89b3c]/15 text-xs font-bold text-[#86efac]">
                    وصلت لأعلى مستوى احتراف في الشغلانة دي!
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
