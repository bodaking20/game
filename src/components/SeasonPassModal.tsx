import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Crown,
  Gift,
  Lock,
  Sparkles,
  Star,
  Target,
  Trophy,
  Tv,
  X,
  Zap,
} from 'lucide-react';
import { checkAdAvailability } from '../game/adService';
import {
  canClaimSeasonTierReward,
  canUnlockSeasonPremium,
  getSeasonPassCurrentDayIndex,
  getSeasonPassDaysRemaining,
  getSeasonPassPointsInCurrentTier,
  getSeasonPassTier,
  getSeasonQuestProgress,
  getSeasonTheme,
  isSeasonQuestClaimable,
  SEASON_DAILY_QUESTS,
  SEASON_PASS_DURATION_DAYS,
  SEASON_PASS_MAX_TIER,
  SEASON_PASS_POINTS_PER_TIER,
  SEASON_PASS_PREMIUM_COST_TOKENS,
  SEASON_THEMES,
  SEASON_TIERS,
  SEASON_WEEKLY_QUESTS,
  type SeasonPassQuestDef,
} from '../game/seasonPass';
import { SPRITE_URLS } from '../game/sprites';
import type { PersistentGameState, SeasonPassThemeId } from '../game/types';

interface SeasonPassModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onUnlockPremium: () => void;
  onClaimTierReward: (tier: number, track: 'free' | 'premium') => void;
  onClaimQuest: (kind: 'daily' | 'weekly', questId: string) => void;
  onRequestDoubleQuestAd: (kind: 'daily' | 'weekly', questId: string, basePoints: number) => void;
  onRequestDoubleBoostAd: () => void;
  onEquipDecor: (decorId: string | null) => void;
  onInviteExclusiveGuest: (guestId: string) => void;
  onStartNextSeason: (themeId?: SeasonPassThemeId) => void;
}

type SeasonTab = 'track' | 'quests' | 'exclusives';

export const SeasonPassModal: React.FC<SeasonPassModalProps> = ({
  state,
  onClose,
  onUnlockPremium,
  onClaimTierReward,
  onClaimQuest,
  onRequestDoubleQuestAd,
  onRequestDoubleBoostAd,
  onEquipDecor,
  onInviteExclusiveGuest,
  onStartNextSeason,
}) => {
  const [activeTab, setActiveTab] = useState<SeasonTab>('track');
  const [confirmSwitchOpen, setConfirmSwitchOpen] = useState<boolean>(false);

  const sp = state.seasonPass;
  const theme = getSeasonTheme(sp?.themeId);
  const currentTier = getSeasonPassTier(sp?.points ?? 0);
  const pointsInTier = getSeasonPassPointsInCurrentTier(sp?.points ?? 0);
  const tierProgressPct = Math.min(
    100,
    Math.round((pointsInTier / SEASON_PASS_POINTS_PER_TIER) * 100)
  );
  const currentDayIndex = getSeasonPassCurrentDayIndex(state);
  const daysRemaining = getSeasonPassDaysRemaining(state);
  const premiumCheck = canUnlockSeasonPremium(state);
  const adAvailability = checkAdAvailability(state.adState, Date.now());
  const isDoubleActive = (sp?.doublePointsRemainingSeconds ?? 0) > 0;
  const doubleMinutesLeft = Math.ceil((sp?.doublePointsRemainingSeconds ?? 0) / 60);

  const readyQuestCount = useMemo(() => {
    let n = 0;
    for (const q of SEASON_DAILY_QUESTS) {
      if (isSeasonQuestClaimable(state, 'daily', q)) n += 1;
    }
    for (const q of SEASON_WEEKLY_QUESTS) {
      if (isSeasonQuestClaimable(state, 'weekly', q)) n += 1;
    }
    return n;
  }, [state]);

  const readyRewardCount = useMemo(() => {
    let n = 0;
    for (const t of SEASON_TIERS) {
      if (canClaimSeasonTierReward(state, t.tier, 'free')) n += 1;
      if (canClaimSeasonTierReward(state, t.tier, 'premium')) n += 1;
    }
    return n;
  }, [state]);

  const renderQuestCard = (kind: 'daily' | 'weekly', quest: SeasonPassQuestDef) => {
    const progress = getSeasonQuestProgress(state, quest);
    const pct = Math.min(100, Math.round((progress / Math.max(1, quest.target)) * 100));
    const claimedList = kind === 'daily' ? sp.claimedDailyQuestIds : sp.claimedWeeklyQuestIds;
    const isClaimed = claimedList.includes(quest.id);
    const isReady = !isClaimed && progress >= quest.target;
    const effectivePoints = isDoubleActive ? quest.points * 2 : quest.points;

    return (
      <div
        key={quest.id}
        data-testid={`season-quest-${quest.id}`}
        className={`p-3 rounded-xl border flex flex-col gap-2 ${
          isReady
            ? 'bg-[#223523] border-[#4ade80]/70'
            : isClaimed
            ? 'bg-[#1a130e] border-[#c89b3c]/20 opacity-75'
            : 'bg-[#251912] border-[#c89b3c]/30'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-extrabold text-[#fef08a] leading-snug">
              {quest.title}
            </h4>
            <p className="text-[11px] text-[#cbb799] mt-0.5">{quest.description}</p>
          </div>
          <span className="px-2 py-1 rounded-lg bg-[#3c2712] border border-[#facc15]/50 text-[11px] font-extrabold text-[#fde047] tabular-nums whitespace-nowrap shrink-0">
            +{effectivePoints} نقطة
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 rounded-full bg-[#140d09] overflow-hidden">
            <div
              className={`h-full transition-all ${
                isClaimed || isReady ? 'bg-[#4ade80]' : 'bg-[#facc15]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-[#e8d9c0] tabular-nums shrink-0">
            {Math.min(progress, quest.target).toLocaleString('ar-EG')} /{' '}
            {quest.target.toLocaleString('ar-EG')}
          </span>
        </div>

        {isClaimed ? (
          <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#86efac]">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تم استلام النقاط</span>
          </div>
        ) : isReady ? (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              data-testid={`claim-quest-${quest.id}`}
              onClick={() => onClaimQuest(kind, quest.id)}
              className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#4ade80] hover:bg-[#86efac] text-[#0e1f14] text-xs font-extrabold cursor-pointer transition-colors"
            >
              استلم +{effectivePoints} نقطة
            </button>
            {!isDoubleActive && (
              <button
                type="button"
                data-testid={`double-quest-ad-${quest.id}`}
                disabled={!adAvailability.allowed}
                onClick={() => onRequestDoubleQuestAd(kind, quest.id, quest.points)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-colors ${
                  adAvailability.allowed
                    ? 'bg-[#311f47] hover:bg-[#432a60] border-[#c084fc]/70 text-[#f3e8ff] cursor-pointer'
                    : 'bg-[#1a120d] border-[#c89b3c]/20 text-[#7c6a58] cursor-not-allowed'
                }`}
              >
                <Tv className="w-3.5 h-3.5" aria-hidden="true" />
                <span>×٢ بإعلان (+{quest.points * 2})</span>
              </button>
            )}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="season-pass-title"
      data-testid="season-pass-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/75"
    >
      <div className="w-full max-w-4xl max-h-[91vh] overflow-hidden rounded-2xl bg-[#1f150f] border-2 border-[#c89b3c]/70 shadow-[0_24px_64px_rgba(0,0,0,0.85)] text-[#f5ebd8] flex flex-col">
        {/* Themed Header Banner */}
        <div
          className={`px-4 sm:px-5 py-3.5 border-b border-[#c89b3c]/30 bg-gradient-to-l ${theme.bannerBgClass} flex flex-col gap-2.5`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-11 h-11 rounded-xl bg-[#2c1e14] border-2 flex items-center justify-center text-2xl shrink-0"
                style={{ borderColor: theme.accentHex }}
                aria-hidden="true"
              >
                {theme.badge}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2
                    id="season-pass-title"
                    data-testid="season-pass-theme-name"
                    className="text-base sm:text-lg font-extrabold text-[#fef08a] leading-tight"
                  >
                    {theme.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded-md bg-[#1a110b]/90 border border-[#c89b3c]/40 text-[10px] font-extrabold text-[#fde68a] inline-flex items-center gap-1 tabular-nums">
                    <Calendar className="w-3 h-3 text-[#facc15]" aria-hidden="true" />
                    اليوم {currentDayIndex}/{SEASON_PASS_DURATION_DAYS} · باقي {daysRemaining} يوم
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#d7c4a5] mt-0.5 line-clamp-1">
                  {theme.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="px-2.5 py-1.5 rounded-lg bg-[#281b12] border border-[#c084fc]/55 text-xs font-extrabold text-[#e9d5ff] inline-flex items-center gap-1 tabular-nums">
                <Sparkles className="w-3.5 h-3.5 text-[#c084fc]" aria-hidden="true" />
                <span data-testid="season-rare-tokens">{state.rareTokens ?? 0} تميّز</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق بطاقة الموسم"
                className="w-9 h-9 rounded-lg bg-[#2c1e16] hover:bg-[#3d291e] border border-[#c89b3c]/40 flex items-center justify-center text-[#f5ebd8] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Tier Progress Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#160f0a]/80 px-3 py-2 rounded-xl border border-[#c89b3c]/25">
            <div className="flex items-center gap-2">
              <span
                data-testid="season-current-tier"
                className="px-2.5 py-1 rounded-lg bg-[#3f2a0d] border border-[#facc15]/65 text-xs font-extrabold text-[#fde047] tabular-nums"
              >
                المستوى {currentTier} / {SEASON_PASS_MAX_TIER}
              </span>
              <span
                data-testid="season-total-points"
                className="text-xs font-bold text-[#e8d9c0] tabular-nums"
              >
                {currentTier >= SEASON_PASS_MAX_TIER
                  ? 'أكملت كل مستويات الموسم!'
                  : `${pointsInTier} / ${SEASON_PASS_POINTS_PER_TIER} نقطة للمستوى الجاي`}
              </span>
            </div>

            <div className="w-full sm:w-52 h-2.5 rounded-full bg-[#2b1e15] overflow-hidden">
              <div
                className="h-full transition-all"
                style={{
                  width: `${currentTier >= SEASON_PASS_MAX_TIER ? 100 : tierProgressPct}%`,
                  backgroundColor: theme.accentHex,
                }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="أقسام بطاقة الموسم"
          className="px-3 sm:px-5 pt-2.5 pb-2 bg-[#1a110c] border-b border-[#c89b3c]/20 grid grid-cols-3 gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'track'}
            data-testid="season-tab-track"
            onClick={() => setActiveTab('track')}
            className={`px-2 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'track'
                ? 'bg-[#362417] border-[#facc15] text-[#fef08a]'
                : 'bg-[#241811] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>المسار</span>
            {readyRewardCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#22c55e] text-[#052e16] text-[10px] font-extrabold tabular-nums">
                {readyRewardCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quests'}
            data-testid="season-tab-quests"
            onClick={() => setActiveTab('quests')}
            className={`px-2 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'quests'
                ? 'bg-[#362417] border-[#facc15] text-[#fef08a]'
                : 'bg-[#241811] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
            }`}
          >
            <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>المهمات</span>
            {readyQuestCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#22c55e] text-[#052e16] text-[10px] font-extrabold tabular-nums">
                {readyQuestCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'exclusives'}
            data-testid="season-tab-exclusives"
            onClick={() => setActiveTab('exclusives')}
            className={`px-2 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'exclusives'
                ? 'bg-[#362417] border-[#facc15] text-[#fef08a]'
                : 'bg-[#241811] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
            }`}
          >
            <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>الحصريات</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-3.5">
          {activeTab === 'track' && (
            <>
              {/* Premium Unlock + Finale Spotlight Card */}
              <div className="p-3.5 rounded-xl bg-[#271911] border border-[#facc15]/45 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={SPRITE_URLS[theme.exclusiveGuest.spriteKey]}
                    alt={theme.exclusiveGuest.title}
                    className="w-12 h-12 rounded-xl bg-[#18100b] border border-[#facc15]/60 object-contain p-0.5 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#fde047]">
                      جوائز المستوى ١٥ الحصرية ({theme.shortName})
                    </div>
                    <p className="text-[11px] text-[#e8d9c0] leading-relaxed">
                      مجاني: {theme.exclusiveDecor.badge} <strong>{theme.exclusiveDecor.name}</strong> ({theme.exclusiveDecor.bonusLabel})
                    </p>
                    <p className="text-[11px] text-[#e9d5ff] leading-relaxed">
                      مميز: ⭐ <strong>{theme.exclusiveGuest.title}</strong> + ١٠ تميّز
                    </p>
                  </div>
                </div>

                {sp.premiumUnlocked ? (
                  <div
                    data-testid="season-premium-active-badge"
                    className="px-3.5 py-2 rounded-xl bg-[#3c2359] border border-[#c084fc] text-[#f3e8ff] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Crown className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                    <span>المسار المميز مفعّل</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-stretch sm:items-end gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid="unlock-season-premium-btn"
                      disabled={!premiumCheck.allowed}
                      onClick={onUnlockPremium}
                      className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        premiumCheck.allowed
                          ? 'bg-[#a855f7] hover:bg-[#c084fc] text-white cursor-pointer shadow-lg'
                          : 'bg-[#1a120d] text-[#8d7b67] border border-[#c89b3c]/25 cursor-not-allowed'
                      }`}
                    >
                      <Crown className="w-4 h-4 text-[#fde047]" aria-hidden="true" />
                      <span>افتح المميز ({SEASON_PASS_PREMIUM_COST_TOKENS} تميّز)</span>
                    </button>
                    <span className="text-[10px] text-[#cbb799] text-center sm:text-left">
                      بجواهر التميّز داخل اللعبة فقط · يفتح كل الجوائز المميزة فوراً
                    </span>
                  </div>
                )}
              </div>

              {/* Dual-Track Column Labels */}
              <div className="grid grid-cols-[52px_1fr_1fr] gap-2 px-1 text-[11px] font-extrabold text-[#cbb799]">
                <span className="text-center">المستوى</span>
                <span className="text-[#86efac]">🎁 المسار المجاني</span>
                <span className="text-[#e9d5ff]">👑 المسار المميز (تميّز)</span>
              </div>

              {/* 15 Tiers List */}
              <div className="flex flex-col gap-2">
                {SEASON_TIERS.map((tierDef) => {
                  const reached = currentTier >= tierDef.tier;
                  const freeClaimed = sp.claimedFreeTiers.includes(tierDef.tier);
                  const premClaimed = sp.claimedPremiumTiers.includes(tierDef.tier);
                  const freeReady = canClaimSeasonTierReward(state, tierDef.tier, 'free');
                  const premReady = canClaimSeasonTierReward(state, tierDef.tier, 'premium');
                  const isFinale = tierDef.tier === SEASON_PASS_MAX_TIER;

                  const freeLabel =
                    tierDef.free.type === 'exclusive_decor'
                      ? `${theme.exclusiveDecor.badge} ${theme.exclusiveDecor.name}`
                      : tierDef.free.label;
                  const premLabel =
                    tierDef.premium.type === 'exclusive_guest'
                      ? `⭐ ${theme.exclusiveGuest.title} + ١٠ تميّز`
                      : tierDef.premium.label;

                  return (
                    <div
                      key={tierDef.tier}
                      data-testid={`season-tier-row-${tierDef.tier}`}
                      className={`grid grid-cols-[52px_1fr_1fr] gap-2 items-stretch p-2 rounded-xl border ${
                        isFinale
                          ? 'bg-[#2c1e11] border-[#facc15]/75'
                          : reached
                          ? 'bg-[#241912] border-[#c89b3c]/45'
                          : 'bg-[#19110c] border-[#c89b3c]/20'
                      }`}
                    >
                      {/* Tier Number Badge */}
                      <div
                        className={`rounded-lg flex flex-col items-center justify-center text-center border ${
                          reached
                            ? 'bg-[#3f2a0d] border-[#facc15]/60 text-[#fde047]'
                            : 'bg-[#150e0a] border-[#c89b3c]/20 text-[#9c8972]'
                        }`}
                      >
                        <span className="text-[9px] font-bold">مستوى</span>
                        <span className="text-sm font-extrabold tabular-nums">{tierDef.tier}</span>
                      </div>

                      {/* Free Track Cell */}
                      <div
                        className={`p-2 rounded-lg border flex flex-col justify-between gap-1.5 ${
                          freeClaimed
                            ? 'bg-[#152418] border-[#4ade80]/35'
                            : freeReady
                            ? 'bg-[#1a3320] border-[#4ade80]'
                            : 'bg-[#1e150f] border-[#c89b3c]/20'
                        }`}
                      >
                        <span className="text-[11px] sm:text-xs font-extrabold text-[#f5ebd8] leading-snug">
                          {freeLabel}
                        </span>
                        {freeClaimed ? (
                          <span className="text-[10px] font-extrabold text-[#86efac] inline-flex items-center gap-1">
                            <Check className="w-3 h-3" aria-hidden="true" /> تم الاستلام
                          </span>
                        ) : freeReady ? (
                          <button
                            type="button"
                            data-testid={`claim-tier-${tierDef.tier}-free`}
                            onClick={() => onClaimTierReward(tierDef.tier, 'free')}
                            className="w-full py-1 px-2 rounded-lg bg-[#4ade80] hover:bg-[#86efac] text-[#0e1f14] text-[11px] font-extrabold cursor-pointer transition-colors"
                          >
                            استلم
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#9c8972] inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" aria-hidden="true" /> عند مستوى {tierDef.tier}
                          </span>
                        )}
                      </div>

                      {/* Premium Track Cell */}
                      <div
                        className={`p-2 rounded-lg border flex flex-col justify-between gap-1.5 ${
                          premClaimed
                            ? 'bg-[#231533] border-[#c084fc]/45'
                            : premReady
                            ? 'bg-[#361b52] border-[#c084fc]'
                            : 'bg-[#1c131d] border-[#a855f7]/25'
                        }`}
                      >
                        <span className="text-[11px] sm:text-xs font-extrabold text-[#f3e8ff] leading-snug">
                          {premLabel}
                        </span>
                        {premClaimed ? (
                          <span className="text-[10px] font-extrabold text-[#d8b4fe] inline-flex items-center gap-1">
                            <Check className="w-3 h-3" aria-hidden="true" /> تم الاستلام
                          </span>
                        ) : premReady ? (
                          <button
                            type="button"
                            data-testid={`claim-tier-${tierDef.tier}-premium`}
                            onClick={() => onClaimTierReward(tierDef.tier, 'premium')}
                            className="w-full py-1 px-2 rounded-lg bg-[#c084fc] hover:bg-[#d8b4fe] text-[#1a0b29] text-[11px] font-extrabold cursor-pointer transition-colors"
                          >
                            استلم المميز
                          </button>
                        ) : !sp.premiumUnlocked ? (
                          <span className="text-[10px] text-[#b794d4] inline-flex items-center gap-1">
                            <Crown className="w-3 h-3" aria-hidden="true" /> يتطلب المميز
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#9c8972] inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" aria-hidden="true" /> عند مستوى {tierDef.tier}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'quests' && (
            <>
              {/* Opt-in AdService Double Season Points Boost */}
              <div className="p-3.5 rounded-xl bg-[#271835] border border-[#c084fc]/55 flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold text-[#f3e8ff] inline-flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                    <span>مضاعفة نقاط الموسم ×٢</span>
                  </div>
                  <p className="text-[11px] text-[#d8b4fe] mt-0.5">
                    {isDoubleActive
                      ? `مفعّل دلوقتي! كل نقاط الموسم مضاعفة ×٢ لمدة ${doubleMinutesLeft} دقيقة كمان.`
                      : 'بموافقتك فقط: شوف إعلان قصير وضاعف كل نقاط الموسم اللي بتكسبها لمدة ١٥ دقيقة!'}
                  </p>
                </div>

                {isDoubleActive ? (
                  <span
                    data-testid="season-double-boost-active"
                    className="px-3 py-1.5 rounded-xl bg-[#16a34a] text-white text-xs font-extrabold tabular-nums"
                  >
                    ⚡ ×٢ شغّال ({doubleMinutesLeft} د)
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid="season-double-boost-ad-btn"
                    disabled={!adAvailability.allowed}
                    onClick={onRequestDoubleBoostAd}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                      adAvailability.allowed
                        ? 'bg-[#a855f7] hover:bg-[#c084fc] text-white cursor-pointer'
                        : 'bg-[#1a120d] text-[#8d7b67] border border-[#c89b3c]/20 cursor-not-allowed'
                    }`}
                  >
                    <Tv className="w-4 h-4" aria-hidden="true" />
                    <span>فعّل ×٢ بإعلان</span>
                  </button>
                )}
              </div>

              {/* Daily Season Quests */}
              <div className="flex flex-col gap-2">
                <h3 className="text-xs sm:text-sm font-extrabold text-[#fde68a]">
                  ☀️ مهمات الموسم اليومية (تتجدد كل يوم لعبة)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {SEASON_DAILY_QUESTS.map((q) => renderQuestCard('daily', q))}
                </div>
              </div>

              {/* Weekly Season Quests */}
              <div className="flex flex-col gap-2">
                <h3 className="text-xs sm:text-sm font-extrabold text-[#fde68a]">
                  🗓️ مهمات الموسم الأسبوعية (تتجدد كل ٧ أيام)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {SEASON_WEEKLY_QUESTS.map((q) => renderQuestCard('weekly', q))}
                </div>
              </div>

              <p className="text-[11px] text-[#a9967e] bg-[#18100b] p-2.5 rounded-lg border border-[#c89b3c]/20">
                💡 كمان كل ما تستلم مهمة من «المهمات اليومية والأسبوعية» أو تختم فصل قصة، بتكسب نقاط موسم إضافية تلقائياً!
              </p>
            </>
          )}

          {activeTab === 'exclusives' && (
            <>
              {/* Exclusive Seasonal Decors */}
              <div className="flex flex-col gap-2">
                <h3 className="text-xs sm:text-sm font-extrabold text-[#fde68a]">
                  🏮 ديكورات المواسم الحصرية (بونص دايم بمجرد الفتح)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {SEASON_THEMES.map((s) => {
                    const decor = s.exclusiveDecor;
                    const unlocked = sp.unlockedDecorIds.includes(decor.id);
                    const equipped = sp.equippedDecorId === decor.id;
                    return (
                      <div
                        key={decor.id}
                        data-testid={`season-decor-${decor.id}`}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                          unlocked
                            ? 'bg-[#261b12] border-[#facc15]/60'
                            : 'bg-[#19110c] border-[#c89b3c]/20 opacity-80'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xl" aria-hidden="true">
                              {decor.badge}
                            </span>
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#140d09] text-[#fde68a]">
                              {s.shortName}
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-extrabold text-[#fef08a] mt-1">
                            {decor.name}
                          </h4>
                          <p className="text-[11px] text-[#cbb799] mt-0.5 leading-relaxed">
                            {decor.description}
                          </p>
                          <div className="mt-1.5 text-[11px] font-extrabold text-[#86efac]">
                            ✨ {decor.bonusLabel}
                          </div>
                        </div>

                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => onEquipDecor(equipped ? null : decor.id)}
                            className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                              equipped
                                ? 'bg-[#14532d] border border-[#4ade80] text-[#bbf7d0]'
                                : 'bg-[#facc15] hover:bg-[#fde047] text-[#1a110b]'
                            }`}
                          >
                            {equipped ? '✅ معروض في القهوة' : 'اعرضه في القهوة'}
                          </button>
                        ) : (
                          <div className="text-[10.5px] text-[#9c8972] inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>يُفتح عند المستوى ١٥ المجاني</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Exclusive Seasonal Legendary Guests */}
              <div className="flex flex-col gap-2">
                <h3 className="text-xs sm:text-sm font-extrabold text-[#fde68a]">
                  ⭐ ضيوف المواسم الحصريين (أسطوريين)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {SEASON_THEMES.map((s) => {
                    const guest = s.exclusiveGuest;
                    const unlocked = sp.unlockedExclusiveGuestIds.includes(guest.id);
                    const hasActiveVisit = Boolean(state.celebrities?.activeVisit);
                    return (
                      <div
                        key={guest.id}
                        data-testid={`season-guest-${guest.id}`}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                          unlocked
                            ? 'bg-[#291b2e] border-[#c084fc]/65'
                            : 'bg-[#19110c] border-[#c89b3c]/20 opacity-80'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2.5">
                            <img
                              src={SPRITE_URLS[guest.spriteKey]}
                              alt={guest.title}
                              className={`w-12 h-12 rounded-xl bg-[#140d09] border border-[#c89b3c]/35 object-contain p-0.5 shrink-0 ${
                                unlocked ? '' : 'grayscale opacity-65'
                              }`}
                            />
                            <div className="min-w-0">
                              <span className="text-[10px] font-extrabold text-[#fde047]">
                                {s.badge} {s.shortName}
                              </span>
                              <h4 className="text-xs sm:text-sm font-extrabold text-[#fef08a] leading-tight">
                                {guest.title}
                              </h4>
                              <span className="text-[10.5px] text-[#86efac] font-bold">
                                بقشيش {guest.tipAmount.toLocaleString('ar-EG')} ج
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-[#d7c4a5] mt-1.5 leading-relaxed">
                            {guest.specialReward.description}
                          </p>
                        </div>

                        {unlocked ? (
                          <button
                            type="button"
                            data-testid={`invite-season-guest-${guest.id}`}
                            disabled={hasActiveVisit}
                            onClick={() => onInviteExclusiveGuest(guest.id)}
                            className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-colors ${
                              hasActiveVisit
                                ? 'bg-[#1a120d] text-[#8d7b67] cursor-not-allowed'
                                : 'bg-[#facc15] hover:bg-[#fde047] text-[#1a110b] cursor-pointer'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{hasActiveVisit ? 'فيه ضيف مشهور حالياً' : 'ادعوه للقهوة دلوقتي'}</span>
                          </button>
                        ) : (
                          <div className="text-[10.5px] text-[#b794d4] inline-flex items-center gap-1">
                            <Crown className="w-3 h-3" aria-hidden="true" />
                            <span>يُفتح عند المستوى ١٥ المميز</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Season Themes Rotation Card */}
              <div className="p-3.5 rounded-xl bg-[#1a120d] border border-[#c89b3c]/30 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-[#fde68a] inline-flex items-center gap-1.5">
                      <Gift className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                      <span>دورة المواسم (٣٠ يوم لكل موسم)</span>
                    </h4>
                    <p className="text-[11px] text-[#cbb799] mt-0.5">
                      الموسم بيتغيّر تلقائياً بعد ٣٠ يوم لعبة، وكل الديكورات والضيوف اللي فتحتها بتفضل معاك للأبد!
                    </p>
                  </div>
                  {(currentTier >= SEASON_PASS_MAX_TIER || daysRemaining <= 0) && (
                    <button
                      type="button"
                      data-testid="start-next-season-btn"
                      onClick={() => setConfirmSwitchOpen((v) => !v)}
                      className="px-3 py-1.5 rounded-xl bg-[#4ade80] hover:bg-[#86efac] text-[#0e1f14] text-xs font-extrabold cursor-pointer"
                    >
                      ابدأ الموسم الجديد ⏭️
                    </button>
                  )}
                </div>

                {confirmSwitchOpen && (
                  <div className="p-2.5 rounded-lg bg-[#281b12] border border-[#facc15]/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#fef08a] font-bold">
                      اختار ثيمة الموسم الجديد (كل ديكوراتك وضيوفك الحصريين محفوظين):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {SEASON_THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            onStartNextSeason(t.id);
                            setConfirmSwitchOpen(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#3a2618] hover:bg-[#4e3421] border border-[#facc15]/50 text-[#fde68a] font-extrabold cursor-pointer"
                        >
                          {t.badge} {t.shortName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
