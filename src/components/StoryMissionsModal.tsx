import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Coins,
  Film,
  Flame,
  Gift,
  Lock,
  RotateCcw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  evaluatePrestigeEligibility,
  getPrestigeEarningsMultiplier,
  getPrestigeSpeedMultiplier,
  getPrestigeTitle,
} from '../game/phase2';
import {
  ACHIEVEMENTS,
  DAILY_MISSION_POOL,
  evaluateStoryChapterProgress,
  getEmergencyDef,
  getMissionMetricValue,
  getStoryChapter,
  STORY_CHAPTERS,
  STORY_DEBT_CHUNK,
  STORY_DEBT_TOTAL,
  STORY_QUESTS,
  WEEKLY_MISSIONS,
  type StoryChapterData,
} from '../game/storyMissions';
import type { PersistentGameState, StoryEndingChoice } from '../game/types';

interface StoryMissionsModalProps {
  state: PersistentGameState;
  initialTab?: 'story' | 'missions' | 'achievements' | 'prestige';
  onClose: () => void;
  onPayDebt: (amount: number) => void;
  onCompleteChapter: () => void;
  onChooseEnding: (choice: Exclude<StoryEndingChoice, null>) => void;
  onWatchChapterIntro: (chapter: StoryChapterData) => void;
  onHelpGrocerRecharge: () => void;
  onClaimReward: (
    kind: 'daily' | 'weekly' | 'story' | 'achievement' | 'emergency',
    id: string
  ) => void;
  onPerformPrestige: () => void;
  onOpenStoryboardGallery: () => void;
}

export const StoryMissionsModal: React.FC<StoryMissionsModalProps> = ({
  state,
  initialTab = 'story',
  onClose,
  onPayDebt,
  onCompleteChapter,
  onChooseEnding,
  onWatchChapterIntro,
  onHelpGrocerRecharge,
  onClaimReward,
  onPerformPrestige,
  onOpenStoryboardGallery,
}) => {
  const [tab, setTab] = useState<'story' | 'missions' | 'achievements' | 'prestige'>(initialTab);
  const [confirmPrestige, setConfirmPrestige] = useState(false);

  const prestigeEval = evaluatePrestigeEligibility(state);
  const prestigeLevel = state.prestige?.level ?? 0;
  const currentPrestigeTitle = getPrestigeTitle(prestigeLevel);
  const nextPrestigeTitle = getPrestigeTitle(prestigeLevel + 1);
  const currentEarningsBonusPct = Math.round(
    (getPrestigeEarningsMultiplier(state.prestige) - 1) * 100
  );
  const currentSpeedBonusPct = Math.round(
    (getPrestigeSpeedMultiplier(state.prestige) - 1) * 100
  );

  const currentChapter = getStoryChapter(state.story.currentChapter);
  const currentEval = currentChapter
    ? evaluateStoryChapterProgress(state, currentChapter.id)
    : null;
  const activeEmergency = state.missions.activeEmergency;
  const emergencyDef = activeEmergency ? getEmergencyDef(activeEmergency.id) : null;

  const dailyDefs = state.missions.dailyMissionIds
    .map((id) => DAILY_MISSION_POOL.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const visibleStoryQuests = STORY_QUESTS.filter(
    (q) => (q.chapterId ?? 1) <= Math.max(1, state.story.currentChapter)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="القصة والمهمات والإنجازات"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_55px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-2xl font-bold text-[#fde68a]">
                حكاية القهوة والمهمات
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#342317] border border-[#d49b38]/40 text-xs font-extrabold text-[#fde68a] tabular-nums">
                <Sparkles className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
                {state.rareTokens ?? 0} تميّز
              </span>
            </div>
            <p className="text-xs text-[#cbb799] mt-0.5">
              تابع فصول ورث الحاج عبد الحميد، خلّص المهمات اليومية والطارئة، واجمع الشارات
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="open-storyboard-gallery"
              onClick={onOpenStoryboardGallery}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-[#342317] hover:bg-[#47301f] border border-[#d49b38]/60 text-xs font-extrabold text-[#fde68a] flex items-center gap-1.5 cursor-pointer"
            >
              <Film className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
              <span className="hidden sm:inline">معرض الستوري بورد</span>
              <span className="sm:hidden">المعرض</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق القصة والمهمات"
              className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div
          role="tablist"
          aria-label="أقسام القصة والمهمات"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-5 py-3 bg-[#1c130e] border-b border-[#c89b3c]/20"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'story'}
            onClick={() => setTab('story')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'story'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#2c1e16] hover:bg-[#3a281d] text-[#f5ebd8]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>القصة ({Math.min(5, state.story.currentChapter)}/5)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'missions'}
            onClick={() => setTab('missions')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'missions'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#2c1e16] hover:bg-[#3a281d] text-[#f5ebd8]'
            }`}
          >
            <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>المهمات</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'achievements'}
            onClick={() => setTab('achievements')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'achievements'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#2c1e16] hover:bg-[#3a281d] text-[#f5ebd8]'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الإنجازات</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'prestige'}
            onClick={() => {
              setTab('prestige');
              setConfirmPrestige(false);
            }}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'prestige'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#2c1e16] hover:bg-[#3a281d] text-[#f5ebd8]'
            }`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الافتتاح الجديد</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* ===================== TAB 1: STORY ===================== */}
          {tab === 'story' && (
            <>
              {currentChapter ? (
                <div className="p-4 sm:p-5 rounded-xl bg-[#2b1e16] border border-[#d49b38]/55 space-y-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#3d291c] text-[#fde68a] text-[11px] font-extrabold mb-1.5">
                        الفصل الحالي
                      </span>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#fde68a]">
                        {currentChapter.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#d4a348] mt-0.5">
                        {currentChapter.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onWatchChapterIntro(currentChapter)}
                      className="px-3 py-2 rounded-lg bg-[#38261b] hover:bg-[#4a3223] border border-[#c89b3c]/40 text-xs font-bold text-[#f7ebd4] cursor-pointer"
                    >
                      شاهد حوار الفصل
                    </button>
                  </div>

                  <p className="text-sm text-[#f3e5cc] leading-relaxed bg-[#1d140f] p-3.5 rounded-xl border border-[#c89b3c]/15">
                    {currentChapter.summary}
                  </p>

                  {/* Chapter 1 Inheritance Debt Repayment Box */}
                  {currentChapter.id === 1 && state.story.debtRemaining > 0 && (
                    <div className="p-3.5 rounded-xl bg-[#381d17] border border-[#f87171]/45 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
                        <span className="text-[#fecaca]">دين قهوة الحاج عبد الحميد المتبقي</span>
                        <span className="text-[#fde68a] tabular-nums">
                          {state.story.debtRemaining.toLocaleString('ar-EG')} /{' '}
                          {STORY_DEBT_TOTAL.toLocaleString('ar-EG')} ج
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#1f100d] overflow-hidden">
                        <div
                          className="h-full bg-[#eab308] transition-all"
                          style={{
                            width: `${Math.round(
                              ((STORY_DEBT_TOTAL - state.story.debtRemaining) / STORY_DEBT_TOTAL) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={state.money < Math.min(STORY_DEBT_CHUNK, state.story.debtRemaining)}
                          onClick={() => onPayDebt(STORY_DEBT_CHUNK)}
                          className="px-3.5 py-2 rounded-lg bg-[#d49b38] hover:bg-[#e5ae49] disabled:opacity-45 disabled:cursor-not-allowed text-[#1a110b] text-xs font-extrabold cursor-pointer"
                        >
                          سدّ قسط ({Math.min(STORY_DEBT_CHUNK, state.story.debtRemaining)} ج)
                        </button>
                        {state.story.debtRemaining > STORY_DEBT_CHUNK && (
                          <button
                            type="button"
                            disabled={state.money < state.story.debtRemaining}
                            onClick={() => onPayDebt(state.story.debtRemaining)}
                            className="px-3.5 py-2 rounded-lg bg-[#174837] hover:bg-[#1f5d47] disabled:opacity-45 disabled:cursor-not-allowed border border-[#4ade80]/40 text-[#ecfdf5] text-xs font-extrabold cursor-pointer"
                          >
                            سدّ الدين كله ({state.story.debtRemaining} ج)
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Chapter 5 Finale Choice */}
                  {currentChapter.id === 5 &&
                    currentChapter.endingChoices &&
                    state.story.endingChoice === null && (
                      <div className="space-y-2.5">
                        <h4 className="text-sm font-extrabold text-[#fde68a]">
                          قرار الإمبراطورية الكبير: هتختار أي طريق؟
                        </h4>
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          {currentChapter.endingChoices.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onChooseEnding(opt.id)}
                              className="text-right p-3.5 rounded-xl bg-[#1f150f] hover:bg-[#332319] border border-[#d49b38]/45 transition-colors cursor-pointer space-y-1.5"
                            >
                              <div className="text-sm font-extrabold text-[#fde68a]">
                                {opt.title}
                              </div>
                              <p className="text-xs text-[#d6c5a9]">{opt.subtitle}</p>
                              <div className="text-[11px] font-bold text-[#86efac]">
                                {opt.bonusSummary}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Requirements Checklist */}
                  {currentEval && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-[#cbb799]">شروط ختم الفصل:</h4>
                      {currentEval.checks.map((chk, idx) => {
                        const pct = Math.min(100, Math.round((chk.current / Math.max(1, chk.target)) * 100));
                        return (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg bg-[#1d140f] border border-[#c89b3c]/20 space-y-1.5"
                          >
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className={chk.done ? 'text-[#86efac]' : 'text-[#f5ebd8]'}>
                                {chk.done ? '✓ ' : '• '}
                                {chk.label}
                              </span>
                              <span className="text-[#fde68a] tabular-nums">
                                {chk.current} / {chk.target}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#2f2118] overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  chk.done ? 'bg-[#4ade80]' : 'bg-[#d49b38]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Chapter Reward Footer */}
                  <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-[#c89b3c]/20">
                    <div className="flex items-center gap-3 text-xs font-bold text-[#fde68a] flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <Gift className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                        مكافأة الفصل:
                      </span>
                      <span>+{currentChapter.reward.money.toLocaleString('ar-EG')} ج</span>
                      <span>+{currentChapter.reward.reputation}★</span>
                      <span>+{currentChapter.reward.tokens} تميّز</span>
                    </div>

                    <button
                      type="button"
                      disabled={!currentEval?.ready}
                      onClick={onCompleteChapter}
                      className="px-4 py-2.5 rounded-xl bg-[#d49b38] hover:bg-[#e5ae49] disabled:opacity-40 disabled:cursor-not-allowed text-[#1a110b] text-xs sm:text-sm font-extrabold cursor-pointer shadow-md"
                    >
                      {currentEval?.ready ? 'اختم الفصل واستلم المكافأة!' : 'كمّل الشروط لختم الفصل'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-xl bg-[#18382c] border border-[#4ade80]/50 text-center space-y-2">
                  <div className="text-2xl">👑</div>
                  <h3 className="font-display text-2xl font-bold text-[#fde68a]">
                    أتممت قصة «قهوة المعلم» بالكامل!
                  </h3>
                  <p className="text-sm text-[#dcfce7]">
                    {state.story.endingChoice === 'authentic'
                      ? 'اخترت الأصالة والتراث — وبقيت «شيخ القهوجية» في القاهرة كلها (+١٠٪ بقشيش دائم)!'
                      : 'اخترت التجديد العصري — وبقيت «رائد الكافيهات» في مصر (+١٠٪ سرعة زباين دائمة)!'}
                  </p>
                </div>
              )}

              {/* 5-Chapter Roadmap */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-[#cbb799]">فصول القصة الخمسة</h4>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {STORY_CHAPTERS.map((ch) => {
                    const done = state.story.completedChapters.includes(ch.id);
                    const active = state.story.currentChapter === ch.id;
                    return (
                      <div
                        key={ch.id}
                        className={`p-3 rounded-xl border ${
                          done
                            ? 'bg-[#173026]/80 border-[#4ade80]/40'
                            : active
                            ? 'bg-[#312217] border-[#d49b38]/70'
                            : 'bg-[#1a120d]/70 border-[#c89b3c]/15 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#fde68a]">
                            {ch.title}
                          </span>
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" />
                          ) : active ? (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-[#d49b38] text-[#1a110b] font-extrabold">
                              شغال
                            </span>
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#a69278] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#cbb799] mt-1">{ch.subtitle}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* ===================== TAB 2: MISSIONS ===================== */}
          {tab === 'missions' && (
            <>
              {/* Active Timed Emergency Mission */}
              {activeEmergency && emergencyDef && (
                <div className="p-4 rounded-xl bg-[#471c16] border-2 border-[#facc15]/75 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Flame className="w-5 h-5 text-[#facc15] shrink-0" aria-hidden="true" />
                      <h3 className="text-sm sm:text-base font-extrabold text-[#fef08a]">
                        مهمة طارئة: {emergencyDef.title}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#260e0b] text-xs font-extrabold text-[#fde68a] tabular-nums">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {activeEmergency.completed
                        ? 'تمت بنجاح!'
                        : `${Math.ceil(activeEmergency.remainingSeconds)} ثانية`}
                    </span>
                  </div>
                  <p className="text-xs text-[#fee2e2]">{emergencyDef.description}</p>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex-1 space-y-1">
                      <div className="flex justify-between text-[11px] font-bold text-[#fde68a] tabular-nums">
                        <span>التقدم</span>
                        <span>
                          {activeEmergency.progress} / {activeEmergency.target}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#240e0b] overflow-hidden">
                        <div
                          className="h-full bg-[#facc15] transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round((activeEmergency.progress / activeEmergency.target) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                    {activeEmergency.completed && (
                      <button
                        type="button"
                        onClick={() => onClaimReward('emergency', activeEmergency.id)}
                        className="px-3.5 py-2 rounded-lg bg-[#4ade80] hover:bg-[#22c55e] text-[#0f1d14] text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        استلم +{emergencyDef.rewardMoney} ج
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Daily Missions (3 per day) */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#fde68a]">
                    مهمات اليوم ({state.dayNumber}) — ٣ مهمات يومية
                  </h3>
                  <span className="text-[11px] text-[#cbb799]">بتتجدد تلقائي كل يوم جديد</span>
                </div>
                <div className="space-y-2">
                  {dailyDefs.map((m) => {
                    const val = getMissionMetricValue(state, m.metric);
                    const done = val >= m.target;
                    const claimed = state.missions.claimedDailyIds.includes(m.id);
                    const pct = Math.min(100, Math.round((val / Math.max(1, m.target)) * 100));
                    return (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#fff4de]">{m.title}</span>
                            <span className="text-xs font-bold text-[#fde68a] tabular-nums">
                              {Math.min(val, m.target)} / {m.target}
                            </span>
                          </div>
                          <p className="text-xs text-[#cbb799]">{m.description}</p>
                          <div className="h-1.5 rounded-full bg-[#1a110c] overflow-hidden">
                            <div
                              className={`h-full transition-all ${done ? 'bg-[#4ade80]' : 'bg-[#d49b38]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!done || claimed}
                          onClick={() => onClaimReward('daily', m.id)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-extrabold shrink-0 cursor-pointer transition-colors ${
                            claimed
                              ? 'bg-[#173328] text-[#86efac] cursor-default'
                              : done
                              ? 'bg-[#d49b38] hover:bg-[#e5ae49] text-[#1a110b]'
                              : 'bg-[#1d140f] text-[#9b8870] cursor-not-allowed'
                          }`}
                        >
                          {claimed
                            ? 'تم الاستلام ✓'
                            : `+${m.rewardMoney} ج · +${m.rewardTokens} تميّز`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Story & Neighbor Quests */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-extrabold text-[#fde68a]">مهمات القصة وأهل الحي</h3>
                <div className="space-y-2">
                  {visibleStoryQuests.map((q) => {
                    const val = getMissionMetricValue(state, q.metric);
                    const done = val >= q.target;
                    const claimed = state.missions.claimedStoryQuestIds.includes(q.id);
                    const isGrocerQuest =
                      q.id === 'story_grocer_recharge' && !state.missions.storyFlags.grocerRechargeHelped;
                    return (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-xl bg-[#271b13] border border-[#d49b38]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] px-2 py-0.5 rounded bg-[#3b291c] text-[#fde68a] font-bold">
                              فصل {q.chapterId}
                            </span>
                            <span className="text-sm font-bold text-[#fff4de]">{q.title}</span>
                          </div>
                          <p className="text-xs text-[#cbb799]">{q.description}</p>
                        </div>

                        {isGrocerQuest ? (
                          <button
                            type="button"
                            disabled={state.money < (q.costMoney ?? 200)}
                            onClick={onHelpGrocerRecharge}
                            className="px-3.5 py-2 rounded-lg bg-[#174837] hover:bg-[#1f5d47] disabled:opacity-45 disabled:cursor-not-allowed border border-[#4ade80]/45 text-[#ecfdf5] text-xs font-extrabold shrink-0 cursor-pointer"
                          >
                            ساعد عم سعيد ({q.costMoney ?? 200} ج)
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!done || claimed}
                            onClick={() => onClaimReward('story', q.id)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold shrink-0 cursor-pointer ${
                              claimed
                                ? 'bg-[#173328] text-[#86efac] cursor-default'
                                : done
                                ? 'bg-[#d49b38] hover:bg-[#e5ae49] text-[#1a110b]'
                                : 'bg-[#1d140f] text-[#9b8870] cursor-not-allowed'
                            }`}
                          >
                            {claimed
                              ? 'مكتملة ✓'
                              : done
                              ? `استلم +${q.rewardMoney} ج`
                              : `${Math.min(val, q.target)} / ${q.target}`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Weekly Missions */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#fde68a]">
                    مهمات الأسبوع ({state.missions.weeklyWeekNumber})
                  </h3>
                  <span className="text-[11px] text-[#cbb799]">مكافآت كبيرة كل ٧ أيام</span>
                </div>
                <div className="space-y-2">
                  {WEEKLY_MISSIONS.map((w) => {
                    const val = getMissionMetricValue(state, w.metric);
                    const done = val >= w.target;
                    const claimed = state.missions.claimedWeeklyIds.includes(w.id);
                    const pct = Math.min(100, Math.round((val / Math.max(1, w.target)) * 100));
                    return (
                      <div
                        key={w.id}
                        className="p-3.5 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#fff4de]">{w.title}</span>
                            <span className="text-xs font-bold text-[#fde68a] tabular-nums">
                              {Math.min(val, w.target)} / {w.target}
                            </span>
                          </div>
                          <p className="text-xs text-[#cbb799]">{w.description}</p>
                          <div className="h-1.5 rounded-full bg-[#1a110c] overflow-hidden">
                            <div
                              className={`h-full transition-all ${done ? 'bg-[#4ade80]' : 'bg-[#d49b38]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!done || claimed}
                          onClick={() => onClaimReward('weekly', w.id)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-extrabold shrink-0 cursor-pointer ${
                            claimed
                              ? 'bg-[#173328] text-[#86efac] cursor-default'
                              : done
                              ? 'bg-[#d49b38] hover:bg-[#e5ae49] text-[#1a110b]'
                              : 'bg-[#1d140f] text-[#9b8870] cursor-not-allowed'
                          }`}
                        >
                          {claimed
                            ? 'تم الاستلام ✓'
                            : `+${w.rewardMoney} ج · +${w.rewardTokens} تميّز`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* ===================== TAB 3: ACHIEVEMENTS ===================== */}
          {tab === 'achievements' && (
            <div className="grid sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const val = getMissionMetricValue(state, ach.metric);
                const done = val >= ach.target;
                const claimed = state.missions.claimedAchievementIds.includes(ach.id);
                const pct = Math.min(100, Math.round((val / Math.max(1, ach.target)) * 100));

                return (
                  <div
                    key={ach.id}
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      claimed
                        ? 'bg-[#173026]/85 border-[#4ade80]/45'
                        : done
                        ? 'bg-[#332415] border-[#facc15]/75'
                        : 'bg-[#261a13] border-[#c89b3c]/25'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-11 h-11 rounded-xl bg-[#1a110c] border border-[#c89b3c]/35 flex items-center justify-center text-2xl shrink-0"
                        aria-hidden="true"
                      >
                        {ach.badge}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-extrabold text-[#fde68a]">{ach.title}</h3>
                        <p className="text-xs text-[#cbb799] mt-0.5">{ach.description}</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold text-[#f3e5cc] tabular-nums">
                        <span>التقدم</span>
                        <span>
                          {Math.min(val, ach.target).toLocaleString('ar-EG')} /{' '}
                          {ach.target.toLocaleString('ar-EG')}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#17100b] overflow-hidden">
                        <div
                          className={`h-full transition-all ${done ? 'bg-[#4ade80]' : 'bg-[#d49b38]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#fde68a]">
                        <Coins className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
                        +{ach.rewardMoney.toLocaleString('ar-EG')} ج · +{ach.rewardTokens} تميّز
                      </span>
                      <button
                        type="button"
                        disabled={!done || claimed}
                        onClick={() => onClaimReward('achievement', ach.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                          claimed
                            ? 'bg-[#193b2d] text-[#86efac] cursor-default'
                            : done
                            ? 'bg-[#d49b38] hover:bg-[#e5ae49] text-[#1a110b]'
                            : 'bg-[#1a110c] text-[#8d7b64] cursor-not-allowed'
                        }`}
                      >
                        {claimed ? 'شارة مفتوحة ✓' : done ? 'استلم الشارة' : 'لسه شوية'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ===================== TAB 4: PRESTIGE (افتتاح جديد) ===================== */}
          {tab === 'prestige' && (
            <div className="space-y-4">
              {/* Current Prestige Rank & Active Permanent Bonuses */}
              <div className="p-4 sm:p-5 rounded-xl bg-[#2b1e16] border border-[#d49b38]/60 space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#3d291c] text-[#fde68a] text-[11px] font-extrabold mb-1">
                      مستوى الافتتاح الجديد: {prestigeLevel}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-[#fde68a]">
                      لقبك الحالي: «{currentPrestigeTitle}»
                    </h3>
                    <p className="text-xs text-[#cbb799] mt-0.5">
                      الافتتاح الجديد بيصفّر الفلوس والفروع والفرش ويرجّعك من إمبابة، لكن بيدّيك بونص دائم في الأرباح والسرعة وبيحافظ على شاراتك وقصتك وعملات التميّز!
                    </p>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#1a110c] border border-[#c89b3c]/35 text-left sm:text-right">
                    <div className="text-[11px] text-[#cbb799]">إجمالي أرباحك عبر كل الجولات</div>
                    <div className="text-sm font-extrabold text-[#fde68a] tabular-nums">
                      {(
                        (state.prestige?.lifetimeAllTimeEarned ?? 0) + Math.round(state.totalEarned)
                      ).toLocaleString('ar-EG')}{' '}
                      ج
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#1d140f] border border-[#c89b3c]/25">
                    <div className="text-[11px] text-[#cbb799]">بونص الأرباح الدائم</div>
                    <div className="text-base font-extrabold text-[#86efac] tabular-nums mt-0.5">
                      +{currentEarningsBonusPct}%
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#1d140f] border border-[#c89b3c]/25">
                    <div className="text-[11px] text-[#cbb799]">بونص سرعة الطاقم</div>
                    <div className="text-base font-extrabold text-[#93c5fd] tabular-nums mt-0.5">
                      +{currentSpeedBonusPct}%
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#1d140f] border border-[#c89b3c]/25 col-span-2 sm:col-span-1">
                    <div className="text-[11px] text-[#cbb799]">عدد الافتتاحات</div>
                    <div className="text-base font-extrabold text-[#fde68a] tabular-nums mt-0.5">
                      {state.prestige?.totalPrestiges ?? 0} مرة
                    </div>
                  </div>
                </div>
              </div>

              {/* Next Prestige Tier Requirements & Reward Preview */}
              <div className="p-4 sm:p-5 rounded-xl bg-[#241812] border border-[#c89b3c]/40 space-y-3.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-sm sm:text-base font-extrabold text-[#fde68a]">
                    الخطوة الجاية: لقب «{nextPrestigeTitle}»
                  </h4>
                  <span className="px-2.5 py-1 rounded-lg bg-[#352417] text-xs font-extrabold text-[#facc15]">
                    +{prestigeEval.rewardTokens} عملة تميّز فورية
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#f3e5cc] tabular-nums">
                    <span>
                      أرباح الجولة الحالية (أو ختم {Math.max(2, prestigeEval.chaptersRequired + prestigeLevel)} فصول)
                    </span>
                    <span className="text-[#fde68a]">
                      {prestigeEval.earnedCurrent.toLocaleString('ar-EG')} /{' '}
                      {prestigeEval.earnedRequired.toLocaleString('ar-EG')} ج
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#150e0a] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        prestigeEval.ready ? 'bg-[#4ade80]' : 'bg-[#d49b38]'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (prestigeEval.earnedCurrent / Math.max(1, prestigeEval.earnedRequired)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-[#cbb799]">
                    الفصول المكتملة: {prestigeEval.chaptersDone} · المكسب الدائم بعد الافتتاح الجديد:{' '}
                    <span className="text-[#86efac] font-bold">
                      +{prestigeEval.nextEarningsBonusPct}% أرباح
                    </span>{' '}
                    و{' '}
                    <span className="text-[#93c5fd] font-bold">
                      +{prestigeEval.nextSpeedBonusPct}% سرعة
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#1a110c] border border-[#c89b3c]/20 text-xs text-[#d6c5a9] space-y-1">
                  <div>
                    <strong className="text-[#86efac]">بيفضل معاك:</strong> القصة والفصول، الإنجازات والشارات، عملات التميّز، وبونص الافتتاح الجديد الدائم.
                  </div>
                  <div>
                    <strong className="text-[#fca5a5]">بيتصفّر للجولة الجديدة:</strong> الخزنة، الطربيزات، رخصة السطح والرصيف، المنيو، الموظفين، الفروع، والعربيات.
                  </div>
                </div>

                {!confirmPrestige ? (
                  <button
                    type="button"
                    disabled={!prestigeEval.ready}
                    onClick={() => setConfirmPrestige(true)}
                    className="w-full py-3 rounded-xl bg-[#d49b38] hover:bg-[#e5ae49] disabled:opacity-40 disabled:cursor-not-allowed text-[#1a110b] text-sm font-extrabold cursor-pointer transition-colors"
                  >
                    {prestigeEval.ready
                      ? 'ابدأ افتتاح جديد!'
                      : `لسه شوية — اجمع ${prestigeEval.earnedRequired.toLocaleString('ar-EG')} ج في الجولة`}
                  </button>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#471c16] border border-[#f87171]/60 space-y-2.5">
                    <p className="text-xs sm:text-sm font-bold text-[#fee2e2]">
                      متأكد يا معلم؟ هنفتح من جديد في إمبابة ببونص دائم +{prestigeEval.nextEarningsBonusPct}% أرباح و+{prestigeEval.rewardTokens} تميّز!
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmPrestige(false);
                          onPerformPrestige();
                        }}
                        className="flex-1 py-2.5 rounded-lg bg-[#dc2626] hover:bg-[#ef4444] text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                      >
                        أيوة، افتح من جديد!
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmPrestige(false)}
                        className="px-4 py-2.5 rounded-lg bg-[#2b1e16] hover:bg-[#3b291e] text-[#f5ebd8] text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        رجوع
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
