import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Crown,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  Tv,
  X,
} from 'lucide-react';
import { checkAdAvailability } from '../game/adService';
import { ahwaAudio } from '../game/audio';
import {
  canStartSecretKitchenRun,
  clearSecretTray,
  createRushHourSession,
  getComboMultiplier,
  getEffectiveRunsToday,
  getNextSecretKitchenMasteryRank,
  getSecretKitchenBonuses,
  MAX_FREE_RUNS_PER_DAY,
  SECRET_CHALLENGES,
  SECRET_CHALLENGES_BY_ID,
  SECRET_INGREDIENTS,
  SECRET_INGREDIENTS_BY_ID,
  SECRET_MASTERY_RANKS,
  tapSecretIngredient,
  tickRushHourSession,
  type RushHourSession,
} from '../game/secretKitchen';
import type {
  PersistentGameState,
  SecretKitchenChallengeId,
  SecretKitchenIngredientId,
} from '../game/types';

interface SecretKitchenModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onCompleteRun: (session: RushHourSession) => void;
  onClaimRewardNormal: () => void;
  onRequestDoubleRewardAd: (estimatedMoney: number, estimatedTokens: number) => void;
}

type KitchenTab = 'challenges' | 'ranks';

function formatSeconds(sec: number): string {
  const safe = Number.isFinite(sec) ? Math.max(0, Math.ceil(sec)) : 0;
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const SecretKitchenModal: React.FC<SecretKitchenModalProps> = ({
  state,
  onClose,
  onCompleteRun,
  onClaimRewardNormal,
  onRequestDoubleRewardAd,
}) => {
  const [activeTab, setActiveTab] = useState<KitchenTab>('challenges');
  const [session, setSession] = useState<RushHourSession | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    text: string;
    tone: 'good' | 'bad' | 'fever';
  } | null>(null);

  const settledRef = useRef<boolean>(false);
  const onCompleteRunRef = useRef(onCompleteRun);
  onCompleteRunRef.current = onCompleteRun;

  const sk = state.secretKitchen;
  const bonuses = getSecretKitchenBonuses(state);
  const currentRank = bonuses.rank;
  const nextRank = getNextSecretKitchenMasteryRank(sk?.totalStars ?? 0);
  const runsToday = getEffectiveRunsToday(state);
  const remainingRuns = Math.max(0, MAX_FREE_RUNS_PER_DAY - runsToday);
  const adAvailability = checkAdAvailability(state.adState, Date.now());
  const pendingSummary = sk?.pendingSummary && !sk.pendingSummary.claimed ? sk.pendingSummary : null;

  // Live 100ms timer during active Rush Hour gameplay
  useEffect(() => {
    if (!session || session.finished) return;
    const id = window.setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.finished) return prev;
        return tickRushHourSession(prev, 0.1, Math.random);
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [session?.finished, Boolean(session)]);

  // Trigger settlement once when session finishes
  useEffect(() => {
    if (session && session.finished && !settledRef.current) {
      settledRef.current = true;
      onCompleteRunRef.current(session);
      setSession(null);
    }
  }, [session]);

  const startChallenge = (challengeId: SecretKitchenChallengeId) => {
    const check = canStartSecretKitchenRun(state, challengeId);
    if (!check.allowed) return;
    ahwaAudio.playUpgrade();
    settledRef.current = false;
    setFeedbackBanner(null);
    setSession(createRushHourSession(challengeId, Math.random));
  };

  const handleTapIngredient = (ingredientId: SecretKitchenIngredientId) => {
    if (!session || session.finished) return;
    const res = tapSecretIngredient(session, ingredientId, Math.random);
    setSession(res.session);

    if (res.outcome === 'served' && res.servedTicket) {
      ahwaAudio.playCoin();
      const extraTime = res.bonusSeconds ? ` +${res.bonusSeconds}ث` : '';
      const isFever = res.session.combo >= 3;
      setFeedbackBanner({
        text: isFever
          ? `🔥 تسلم إيدك! ${res.servedTicket.recipeName} (+${res.scoreGained} نقطة${extraTime})`
          : `✅ تم تقديم ${res.servedTicket.recipeName} (+${res.scoreGained} نقطة)`,
        tone: isFever ? 'fever' : 'good',
      });
    } else if (res.outcome === 'mistake') {
      ahwaAudio.playMistakeAlert();
      setFeedbackBanner({
        text: '❌ خلطة مش مطلوبة دلوقتي — الصينية اتنظفت!',
        tone: 'bad',
      });
    } else {
      ahwaAudio.playClick();
    }
  };

  const handleClearTray = () => {
    if (!session || session.finished) return;
    ahwaAudio.playClick();
    setSession((prev) => (prev ? clearSecretTray(prev) : prev));
  };

  const handleFinishEarly = () => {
    if (!session || session.finished) return;
    ahwaAudio.playClick();
    setSession((prev) => (prev ? { ...prev, remainingSeconds: 0, finished: true } : prev));
  };

  // Helper to check how many of an ingredient are already in the player's tray
  const trayCounts: Record<string, number> = {};
  if (session) {
    for (const ing of session.tray) {
      trayCounts[ing] = (trayCounts[ing] ?? 0) + 1;
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="secret-kitchen-title"
      data-testid="secret-kitchen-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/75"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-2xl bg-[#1f150f] border-2 border-[#f59e0b]/75 shadow-[0_24px_64px_rgba(0,0,0,0.88)] text-[#f5ebd8] flex flex-col">
        {/* Header */}
        <div
          className={`px-3.5 sm:px-5 border-b border-[#f59e0b]/30 bg-gradient-to-l from-[#3c1e0e] via-[#2a170e] to-[#1d120c] flex flex-col gap-2 ${
            session ? 'py-2 sm:py-3' : 'py-3 sm:py-3.5'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`${
                  session ? 'w-8 h-8 sm:w-10 sm:h-10 text-lg sm:text-xl' : 'w-10 h-10 sm:w-11 sm:h-11 text-xl sm:text-2xl'
                } rounded-xl bg-[#32190c] border-2 border-[#fb923c]/80 flex items-center justify-center shrink-0`}
                aria-hidden="true"
              >
                🔥
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2
                    id="secret-kitchen-title"
                    className="text-sm sm:text-lg font-extrabold text-[#fef08a] leading-tight whitespace-nowrap"
                  >
                    المطبخ السري — ساعة الذروة
                  </h2>
                  <span
                    data-testid="kitchen-rank-badge"
                    className="px-2 py-0.5 rounded-md bg-[#1a110b] border border-[#fb923c]/50 text-[10px] sm:text-[10.5px] font-extrabold text-[#fed7aa] whitespace-nowrap"
                  >
                    {currentRank.badge} {currentRank.title}
                  </span>
                </div>
                {!session && (
                  <p className="text-[11px] sm:text-xs text-[#d7c4a5] mt-0.5 leading-snug">
                    ركّب خلطات القهوة السرية بسرعة في ساعة الذروة واجمع نجوم ترفع سرعة وقيمة القهوة للأبد!
                  </p>
                )}
              </div>
            </div>

            {!session && (
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق المطبخ السري"
                className="w-9 h-9 rounded-lg bg-[#2c1e16] hover:bg-[#3d291e] border border-[#c89b3c]/40 flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Summary Strip (Hidden during active play to maximize play area) */}
          {!session && (
            <div className="grid grid-cols-3 gap-2 text-[10.5px] sm:text-[11px] bg-[#160f0a]/80 px-2.5 sm:px-3 py-2 rounded-xl border border-[#f59e0b]/25">
              <div className="flex items-center justify-between gap-1 whitespace-nowrap">
                <span className="text-[#cbb799]">إجمالي النجوم:</span>
                <span data-testid="kitchen-total-stars" className="font-extrabold text-[#fde047] tabular-nums">
                  ★ {sk?.totalStars ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 border-r border-[#c89b3c]/20 pr-2 whitespace-nowrap">
                <span className="text-[#cbb799]">جولات اليوم:</span>
                <span className="font-extrabold text-[#86efac] tabular-nums">
                  {remainingRuns} / {MAX_FREE_RUNS_PER_DAY}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 border-r border-[#c89b3c]/20 pr-2 whitespace-nowrap">
                <span className="text-[#cbb799]">أعلى كومبو:</span>
                <span className="font-extrabold text-[#fdba74] tabular-nums">
                  ×{sk?.highCombo ?? 0}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* MODE A: ACTIVE RUSH HOUR MINI-GAME */}
        {session && (
          <div
            data-testid="rush-live-board"
            className="p-2.5 sm:p-4 overflow-y-auto flex-1 flex flex-col gap-2 sm:gap-3"
          >
            {/* Top Live Stats Bar */}
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2 bg-[#160e09] border border-[#f59e0b]/40 rounded-xl py-1.5 px-2 sm:p-2.5">
              <div className="flex flex-col items-center justify-center">
                <span className="text-[10px] text-[#cbb799] inline-flex items-center gap-1">
                  <Timer className="w-3 h-3 text-[#facc15]" aria-hidden="true" /> الوقت
                </span>
                <span
                  data-testid="rush-timer"
                  className={`text-sm sm:text-base font-extrabold tabular-nums ${
                    session.remainingSeconds <= 10 ? 'text-[#f87171]' : 'text-[#fef08a]'
                  }`}
                >
                  {formatSeconds(session.remainingSeconds)}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center border-r border-[#c89b3c]/20">
                <span className="text-[10px] text-[#cbb799]">مُقدَّم</span>
                <span data-testid="rush-served-count" className="text-sm sm:text-base font-extrabold text-[#4ade80] tabular-nums">
                  {session.servedCount}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center border-r border-[#c89b3c]/20">
                <span className="text-[10px] text-[#cbb799]">النقاط</span>
                <span data-testid="rush-score" className="text-sm sm:text-base font-extrabold text-[#fde047] tabular-nums">
                  {session.score}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center border-r border-[#c89b3c]/20">
                <span className="text-[10px] text-[#cbb799]">كومبو</span>
                <span
                  data-testid="rush-combo"
                  className={`text-sm sm:text-base font-extrabold tabular-nums ${
                    session.combo >= 6
                      ? 'text-[#f472b6]'
                      : session.combo >= 3
                      ? 'text-[#fb923c]'
                      : 'text-[#e8d9c0]'
                  }`}
                >
                  {session.combo} (×{getComboMultiplier(session.combo)})
                </span>
              </div>
            </div>

            {/* Live Order Tickets (3 active patrons) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2.5">
              {session.tickets.map((ticket, idx) => {
                const patiencePct = Math.max(
                  0,
                  Math.min(100, Math.round((ticket.patienceSeconds / Math.max(1, ticket.maxPatienceSeconds)) * 100))
                );
                const urgent = patiencePct <= 32;
                const matchedUsed: Record<string, number> = {};

                return (
                  <div
                    key={ticket.id}
                    data-testid={`rush-ticket-${idx}`}
                    data-ingredients={ticket.ingredients.join(',')}
                    className={`px-2.5 py-2 sm:p-3 rounded-xl border-2 flex flex-col gap-1 sm:gap-1.5 ${
                      ticket.isVip
                        ? 'bg-[#2c1d0f] border-[#facc15]'
                        : urgent
                        ? 'bg-[#2f1613] border-[#f87171]'
                        : 'bg-[#241811] border-[#c89b3c]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-base sm:text-lg shrink-0" aria-hidden="true">
                          {ticket.patronEmoji}
                        </span>
                        <span className="text-[11px] sm:text-xs font-extrabold text-[#f5ebd8] truncate">
                          {ticket.patronName}
                        </span>
                        <span className="text-[11px] text-[#c89b3c]/60 sm:hidden">·</span>
                        <span className="text-[11.5px] font-extrabold text-[#fef08a] truncate sm:hidden">
                          {ticket.recipeEmoji} {ticket.recipeName}
                        </span>
                      </div>
                      {ticket.isVip && (
                        <span className="px-1.5 py-0.5 rounded bg-[#facc15] text-[#1a110b] text-[9.5px] font-extrabold inline-flex items-center gap-0.5 shrink-0">
                          <Crown className="w-2.5 h-2.5" aria-hidden="true" /> VIP ×1.6
                        </span>
                      )}
                    </div>

                    <div className="hidden sm:flex items-center gap-1.5 text-sm font-extrabold text-[#fef08a]">
                      <span aria-hidden="true">{ticket.recipeEmoji}</span>
                      <span className="truncate">{ticket.recipeName}</span>
                    </div>

                    {/* Required Ingredients Chips */}
                    <div className="flex flex-wrap gap-1">
                      {ticket.ingredients.map((ingId, ingIdx) => {
                        const ingCfg = SECRET_INGREDIENTS_BY_ID[ingId];
                        const alreadyMatchedCount = matchedUsed[ingId] ?? 0;
                        const isInTray = (trayCounts[ingId] ?? 0) > alreadyMatchedCount;
                        if (isInTray) {
                          matchedUsed[ingId] = alreadyMatchedCount + 1;
                        }
                        return (
                          <span
                            key={`${ticket.id}_${ingId}_${ingIdx}`}
                            className={`px-1.5 sm:px-2 py-0.5 rounded-md border text-[10px] sm:text-[10.5px] font-bold inline-flex items-center gap-1 ${
                              isInTray
                                ? 'bg-[#14532d] border-[#4ade80] text-[#bbf7d0]'
                                : 'bg-[#160f0a] border-[#c89b3c]/35 text-[#f5ebd8]'
                            }`}
                          >
                            <span aria-hidden="true">{ingCfg?.emoji}</span>
                            <span>{ingCfg?.shortName}</span>
                            {isInTray && <Check className="w-3 h-3 text-[#4ade80]" aria-hidden="true" />}
                          </span>
                        );
                      })}
                    </div>

                    {/* Patience Bar */}
                    <div className="h-1.5 rounded-full bg-[#140d09] overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          urgent
                            ? 'bg-[#ef4444]'
                            : patiencePct <= 60
                            ? 'bg-[#facc15]'
                            : 'bg-[#4ade80]'
                        }`}
                        style={{ width: `${patiencePct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Mixing Tray + Instant Feedback */}
            <div className="px-2.5 py-2 sm:p-3 rounded-xl bg-[#160f0a] border border-[#f59e0b]/35 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span className="text-[11px] sm:text-xs font-extrabold text-[#fde68a] whitespace-nowrap">
                    الصينية:
                  </span>
                  {session.tray.length === 0 ? (
                    <span className="text-[10.5px] sm:text-[11px] text-[#a99375] truncate">
                      اضغط المكوّنات تحت لتركيب أي طلب!
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 flex-wrap" data-testid="rush-tray-items">
                      {session.tray.map((ingId, idx) => {
                        const ingCfg = SECRET_INGREDIENTS_BY_ID[ingId];
                        return (
                          <span
                            key={`${ingId}_${idx}`}
                            className="px-2 py-0.5 sm:py-1 rounded-lg bg-[#2f2014] border border-[#facc15]/60 text-[11px] sm:text-xs font-extrabold text-[#fef08a] inline-flex items-center gap-1"
                          >
                            <span aria-hidden="true">{ingCfg?.emoji}</span>
                            <span>{ingCfg?.shortName}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="rush-clear-tray"
                    onClick={handleClearTray}
                    disabled={session.tray.length === 0}
                    className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg border text-[10.5px] sm:text-[11px] font-extrabold inline-flex items-center gap-1 ${
                      session.tray.length > 0
                        ? 'bg-[#362417] hover:bg-[#49301e] border-[#c89b3c]/50 text-[#fde68a] cursor-pointer'
                        : 'bg-[#1c140e] border-[#c89b3c]/15 text-[#75624c] cursor-not-allowed'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                    <span>مسح</span>
                  </button>
                  <button
                    type="button"
                    data-testid="rush-finish-early"
                    onClick={handleFinishEarly}
                    className="px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg bg-[#2c1914] hover:bg-[#3f221b] border border-[#f87171]/45 text-[10.5px] sm:text-[11px] font-extrabold text-[#fecaca] cursor-pointer whitespace-nowrap"
                  >
                    إنهاء الجولة
                  </button>
                </div>
              </div>

              {feedbackBanner && (
                <div
                  role="status"
                  className={`px-2 py-1 rounded-lg text-[10.5px] sm:text-[11px] font-extrabold text-center ${
                    feedbackBanner.tone === 'fever'
                      ? 'bg-[#451a03] border border-[#fb923c]/70 text-[#fed7aa]'
                      : feedbackBanner.tone === 'good'
                      ? 'bg-[#14532d]/70 border border-[#4ade80]/50 text-[#bbf7d0]'
                      : 'bg-[#450a0a]/80 border border-[#f87171]/60 text-[#fecaca]'
                  }`}
                >
                  {feedbackBanner.text}
                </div>
              )}
            </div>

            {/* 6 Big Tactile Ingredient Buttons */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
              {SECRET_INGREDIENTS.map((ing) => (
                <button
                  key={ing.id}
                  type="button"
                  data-testid={`rush-ingredient-${ing.id}`}
                  onClick={() => handleTapIngredient(ing.id)}
                  className="min-h-[56px] sm:min-h-[76px] p-1.5 sm:p-2 rounded-xl bg-[#2a1c13] hover:bg-[#3a2619] active:scale-95 border-2 border-[#c89b3c]/45 hover:border-[#facc15] flex flex-col items-center justify-center gap-0.5 sm:gap-1 transition-all cursor-pointer shadow-md"
                >
                  <span className="text-xl sm:text-2xl leading-none" aria-hidden="true">
                    {ing.emoji}
                  </span>
                  <span className="text-[10.5px] sm:text-xs font-extrabold text-[#fef08a] leading-tight text-center">
                    {ing.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MODE B: PENDING SUMMARY & REWARD CLAIM */}
        {!session && pendingSummary && (() => {
          const cfg = SECRET_CHALLENGES_BY_ID[pendingSummary.challengeId] ?? SECRET_CHALLENGES[0];
          const hasRewards = pendingSummary.baseMoney > 0 || pendingSummary.baseTokens > 0;
          return (
            <div
              data-testid="rush-summary-screen"
              className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col items-center gap-4 text-center"
            >
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-xs font-extrabold text-[#fdba74]">
                  {cfg.badge} نتيجة جولة «{cfg.title}»
                </span>
                <div className="flex items-center justify-center gap-2 my-1" data-testid="rush-summary-stars">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-10 h-10 sm:w-12 sm:h-12 ${
                        pendingSummary.stars >= s
                          ? 'text-[#facc15] fill-[#facc15] drop-shadow-[0_0_12px_rgba(250,204,21,0.55)]'
                          : 'text-[#4c3a2a]'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#fef08a]">
                  {pendingSummary.stars === 3
                    ? 'أسطورة المطبخ السري! 👑'
                    : pendingSummary.stars === 2
                    ? 'شغل عالي جداً يا معلم! 🔥'
                    : pendingSummary.stars === 1
                    ? 'جولة حلوة — تقدر تكسر الرقم تاني! ☕'
                    : 'تسخينة حلوة — جرّب تاني بسرعة أكبر!'}
                </h3>
              </div>

              <div className="w-full max-w-xl grid grid-cols-3 gap-2 bg-[#160f0a] border border-[#c89b3c]/30 rounded-xl p-3 text-xs">
                <div className="flex flex-col items-center">
                  <span className="text-[#cbb799]">طلبات مُقدَّمة</span>
                  <span className="text-base font-extrabold text-[#4ade80] tabular-nums">
                    {pendingSummary.servedCount}
                  </span>
                </div>
                <div className="flex flex-col items-center border-r border-[#c89b3c]/20">
                  <span className="text-[#cbb799]">أعلى كومبو</span>
                  <span className="text-base font-extrabold text-[#fdba74] tabular-nums">
                    ×{pendingSummary.maxCombo}
                  </span>
                </div>
                <div className="flex flex-col items-center border-r border-[#c89b3c]/20">
                  <span className="text-[#cbb799]">مجموع النقاط</span>
                  <span className="text-base font-extrabold text-[#fde047] tabular-nums">
                    {pendingSummary.score}
                  </span>
                </div>
              </div>

              <div className="w-full max-w-xl p-3.5 rounded-xl bg-[#251a12] border border-[#f59e0b]/45 flex flex-col gap-2">
                <span className="text-xs font-extrabold text-[#fde68a]">مكافآت الجولة:</span>
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold">
                  <span className="px-2.5 py-1 rounded-lg bg-[#160f0a] text-[#fde047] tabular-nums">
                    💰 +{pendingSummary.baseMoney.toLocaleString('ar-EG')} ج
                  </span>
                  {pendingSummary.baseTokens > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#160f0a] text-[#d8b4fe] tabular-nums">
                      ✨ +{pendingSummary.baseTokens} تميّز
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-lg bg-[#160f0a] text-[#93c5fd] tabular-nums">
                    ⭐ +{pendingSummary.baseXp} XP
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#160f0a] text-[#86efac] tabular-nums">
                    🏆 +{pendingSummary.baseSeasonPoints} موسم
                  </span>
                  {pendingSummary.grantsAntiqueOnClaim && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#3b1f0c] border border-[#facc15]/60 text-[#fef08a]">
                      🏺 + تحفة هدية (٣ نجوم!)
                    </span>
                  )}
                </div>
              </div>

              <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="claim-rush-normal"
                  onClick={onClaimRewardNormal}
                  className="py-3 px-4 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] font-extrabold text-sm cursor-pointer transition-colors"
                >
                  استلم المكافأة
                </button>

                {hasRewards && (
                  <button
                    type="button"
                    data-testid="claim-rush-ad"
                    disabled={!adAvailability.allowed}
                    onClick={() =>
                      onRequestDoubleRewardAd(pendingSummary.baseMoney, pendingSummary.baseTokens)
                    }
                    className={`py-3 px-4 rounded-xl border-2 font-extrabold text-sm inline-flex items-center justify-center gap-1.5 transition-colors ${
                      adAvailability.allowed
                        ? 'bg-[#3b1c5a] hover:bg-[#4c2473] border-[#c084fc] text-[#f3e8ff] cursor-pointer'
                        : 'bg-[#1c140e] border-[#c89b3c]/20 text-[#7d6a53] cursor-not-allowed'
                    }`}
                  >
                    <Tv className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>ضاعف المكافأة ×٢ بإعلان</span>
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* MODE C: LOBBY (CHALLENGES + MASTERY RANKS) */}
        {!session && !pendingSummary && (
          <>
            <div
              role="tablist"
              aria-label="أقسام المطبخ السري"
              className="px-3 sm:px-5 pt-2 pb-2 bg-[#1a110c] border-b border-[#c89b3c]/20 grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'challenges'}
                data-testid="kitchen-tab-challenges"
                onClick={() => setActiveTab('challenges')}
                className={`px-2 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'challenges'
                    ? 'bg-[#3c2111] border-[#fb923c] text-[#fef08a]'
                    : 'bg-[#241811] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
                }`}
              >
                <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>تحديات ساعة الذروة</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ranks'}
                data-testid="kitchen-tab-ranks"
                onClick={() => setActiveTab('ranks')}
                className={`px-2 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'ranks'
                    ? 'bg-[#3c2111] border-[#fb923c] text-[#fef08a]'
                    : 'bg-[#241811] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
                }`}
              >
                <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>رتب أسطى المطبخ</span>
              </button>
            </div>

            <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-3">
              {activeTab === 'challenges' && (
                <>
                  {(sk?.cooldownSeconds ?? 0) > 0 && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-[#2a1c12] border border-[#f59e0b]/40 text-xs font-bold text-[#fde68a] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#fb923c]" aria-hidden="true" />
                        السبرتاية بتبرد شوية بين الجولات — الجولة الجاية هتفتح بعد:
                      </span>
                      <span className="font-extrabold tabular-nums text-[#fef08a]">
                        {formatSeconds(sk.cooldownSeconds)}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {SECRET_CHALLENGES.map((cfg) => {
                      const check = canStartSecretKitchenRun(state, cfg.id);
                      const bestStars = sk?.bestStarsByChallenge?.[cfg.id] ?? 0;
                      const bestScore = sk?.bestScoreByChallenge?.[cfg.id] ?? 0;
                      const lockedByStars = (sk?.totalStars ?? 0) < cfg.requiredTotalStars;

                      return (
                        <div
                          key={cfg.id}
                          data-testid={`kitchen-challenge-card-${cfg.id}`}
                          className={`p-3.5 rounded-xl border-2 flex flex-col justify-between gap-3 ${
                            lockedByStars
                              ? 'bg-[#1a130e] border-[#c89b3c]/20 opacity-85'
                              : 'bg-[#261912] border-[#f59e0b]/45'
                          }`}
                        >
                          <div className="flex flex-col gap-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-10 h-10 rounded-lg bg-[#160f0a] border border-[#f59e0b]/40 flex items-center justify-center text-xl shrink-0"
                                  aria-hidden="true"
                                >
                                  {cfg.badge}
                                </span>
                                <div className="min-w-0">
                                  <h3 className="text-sm font-extrabold text-[#fef08a] leading-snug">
                                    {cfg.title}
                                  </h3>
                                  <span className="text-[11px] text-[#cbb799] tabular-nums">
                                    ⏱ {cfg.durationSeconds} ثانية · حتى {cfg.maxTier === 1 ? '٢' : '٣'} مكوّنات
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-0.5 shrink-0">
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-3.5 h-3.5 ${
                                      bestStars >= s
                                        ? 'text-[#facc15] fill-[#facc15]'
                                        : 'text-[#4c3a2a]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                ))}
                              </div>
                            </div>

                            <p className="text-[11.5px] text-[#e8d9c0]/90 leading-relaxed">
                              {cfg.subtitle}
                            </p>

                            <div className="p-2 rounded-lg bg-[#18100b] border border-[#c89b3c]/20 text-[11px] flex flex-col gap-1">
                              <div className="flex items-center justify-between">
                                <span className="text-[#cbb799]">أهداف النجوم:</span>
                                <span className="font-extrabold text-[#fde68a] tabular-nums">
                                  {cfg.starTargets[0]} / {cfg.starTargets[1]} / {cfg.starTargets[2]} طلب
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[#cbb799]">مكافأة ٣ نجوم:</span>
                                <span className="font-extrabold text-[#4ade80] tabular-nums">
                                  +{cfg.moneyByStar[2].toLocaleString('ar-EG')} ج · +{cfg.tokensByStar[2]} تميّز
                                </span>
                              </div>
                              {bestScore > 0 && (
                                <div className="flex items-center justify-between">
                                  <span className="text-[#cbb799]">أعلى رقم قياسي:</span>
                                  <span className="font-extrabold text-[#fdba74] tabular-nums">
                                    {bestScore} نقطة
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            data-testid={`start-rush-${cfg.id}`}
                            disabled={!check.allowed}
                            onClick={() => startChallenge(cfg.id)}
                            className={`w-full py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors ${
                              check.allowed
                                ? 'bg-[#f59e0b] hover:bg-[#d97706] text-[#1a110b] cursor-pointer shadow-md'
                                : 'bg-[#1c140e] border border-[#c89b3c]/20 text-[#8a755c] cursor-not-allowed'
                            }`}
                          >
                            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>
                              {lockedByStars
                                ? `يتفتح عند ${cfg.requiredTotalStars} نجوم`
                                : check.allowed
                                ? 'ابدأ ساعة الذروة!'
                                : check.reason}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-[#cbb799] bg-[#160f0a]/80 px-3 py-2 rounded-xl border border-[#c89b3c]/20 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#facc15] shrink-0" aria-hidden="true" />
                    <span>
                      تلميح: المكوّنات بتتجمّع بأي ترتيب! وصل لـ ٣ طلبات ورا بعض عشان تفعل كومبو ×1.5 و٦ طلبات لكومبو ×2.0!
                    </span>
                  </p>
                </>
              )}

              {activeTab === 'ranks' && (
                <div className="flex flex-col gap-3">
                  <div className="p-3.5 rounded-xl bg-[#271b12] border border-[#fb923c]/50 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-[#cbb799]">رتبتك الحالية في المطبخ السري</span>
                      <div className="text-base font-extrabold text-[#fef08a] mt-0.5">
                        {currentRank.badge} {currentRank.title}
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-extrabold text-[#fde047] tabular-nums">
                        ★ {sk?.totalStars ?? 0} نجمة إجمالية
                      </div>
                      <div className="text-[11px] text-[#cbb799]">
                        {nextRank
                          ? `فاضل ${Math.max(0, nextRank.minStars - (sk?.totalStars ?? 0))} نجوم لـ «${nextRank.title}»`
                          : 'وصلت لأعلى رتبة في المطبخ السري! 👑'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {SECRET_MASTERY_RANKS.map((r) => {
                      const unlocked = (sk?.totalStars ?? 0) >= r.minStars;
                      const isCurrent = currentRank.rank === r.rank;
                      return (
                        <div
                          key={r.rank}
                          className={`p-3 rounded-xl border-2 flex flex-col gap-1.5 ${
                            isCurrent
                              ? 'bg-[#312113] border-[#facc15]'
                              : unlocked
                              ? 'bg-[#1a2c1e] border-[#4ade80]/45'
                              : 'bg-[#1a120d] border-[#c89b3c]/20 opacity-80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-sm font-extrabold text-[#fef08a]">
                              {r.badge} {r.title}
                            </span>
                            {unlocked ? (
                              <Check className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />
                            ) : (
                              <span className="text-[10.5px] font-bold text-[#cbb799] tabular-nums">
                                ★ {r.minStars}
                              </span>
                            )}
                          </div>
                          <ul className="text-[11px] text-[#e8d9c0] flex flex-col gap-0.5">
                            <li>⚡ +{r.prepSpeedBonusPct}% سرعة تحضير القهوة</li>
                            <li>💰 +{r.orderValueBonusPct}% قيمة كل طلب في القهوة</li>
                            <li>✨ +{r.tipBonusPct}% بقشيش دائم من الزباين</li>
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
