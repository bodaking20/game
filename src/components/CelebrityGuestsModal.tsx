import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Film,
  Lock,
  Sparkles,
  Star,
  Trophy,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { checkAdAvailability } from '../game/adService';
import {
  canBuyBranchTv,
  CELEBRITY_GUESTS,
  CELEBRITY_RARITY_META,
  DERBY_MATCH_CONFIG,
  getCelebrityById,
  getDiscoveredCelebrityCount,
  TV_UPGRADE_CONFIG,
} from '../game/celebrities';
import {
  getCelebrityCategoryIconUrl,
  getCelebrityRarityIconUrl,
  SPRITE_URLS,
} from '../game/sprites';
import type { CelebrityCategory, PersistentGameState } from '../game/types';

interface CelebrityGuestsModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onOpenActiveVisit: () => void;
  onRequestSummonRareAd: () => void;
  onBuyTv: () => void;
  onStartDerbyMatch: () => void;
  onClaimDerbyReward: () => void;
}

const CATEGORY_TABS: { id: 'all' | CelebrityCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'football', label: 'نجوم الكورة' },
  { id: 'actors', label: 'الممثلين' },
  { id: 'singers', label: 'المطربين' },
  { id: 'others', label: 'شخصيات أخرى' },
];

export const CelebrityGuestsModal: React.FC<CelebrityGuestsModalProps> = ({
  state,
  onClose,
  onOpenActiveVisit,
  onRequestSummonRareAd,
  onBuyTv,
  onStartDerbyMatch,
  onClaimDerbyReward,
}) => {
  const [viewMode, setViewMode] = useState<'guests' | 'autographs'>('guests');
  const [category, setCategory] = useState<'all' | CelebrityCategory>('all');

  const branch = state.branches[state.activeBranch];
  const visitsById = state.celebrities?.visitsById ?? {};
  const autographs = state.celebrities?.autographs ?? [];
  const activeVisit = state.celebrities?.activeVisit ?? null;
  const activeGuest = getCelebrityById(activeVisit?.guestId);
  const activeBoost = state.celebrities?.activeBoost ?? null;
  const derby = state.derbyMatch;
  const tvCheck = canBuyBranchTv(state);
  const adAvail = checkAdAvailability(state.adState);

  const discoveredCount = getDiscoveredCelebrityCount(state);
  const totalVisits = useMemo(
    () => Object.values(visitsById).reduce((sum, n) => sum + (n || 0), 0),
    [visitsById]
  );

  const filteredGuests = useMemo(() => {
    if (category === 'all') return CELEBRITY_GUESTS;
    return CELEBRITY_GUESTS.filter((g) => g.category === category);
  }, [category]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ضيوف القهوة المشاهير"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-[#facc15] fill-[#facc15]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#fde68a]">ضيوف القهوة</h2>
            </div>
            <p className="text-xs text-[#cbb799] mt-0.5">
              نجوم خياليون من الكورة والفن والطرب بيشرفوا قهوة المعلم ويسيبوا بقشيش ضخم وتوقيعات نادرة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق ضيوف القهوة"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary & Controls */}
        <div className="px-5 py-3 bg-[#1e140e] border-b border-[#c89b3c]/20 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center flex-wrap gap-2 text-xs font-bold">
            <span
              data-testid="celebrities-discovered-count"
              className="px-2.5 py-1 rounded-lg bg-[#2b1e16] border border-[#c89b3c]/35 text-[#fde68a] tabular-nums"
            >
              المفتوح: {discoveredCount} / {CELEBRITY_GUESTS.length}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#2b1e16] border border-[#c89b3c]/35 text-[#f5ebd8] tabular-nums">
              إجمالي الزيارات: {totalVisits}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#2b1e16] border border-[#c89b3c]/35 text-[#93c5fd] tabular-nums">
              التوقيعات: {autographs.length} / {CELEBRITY_GUESTS.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('guests')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                viewMode === 'guests'
                  ? 'bg-[#d49b38] text-[#1a110b]'
                  : 'bg-[#2b1e16] text-[#f0e2ca] hover:bg-[#3a281d]'
              }`}
            >
              قائمة الضيوف ({CELEBRITY_GUESTS.length})
            </button>
            <button
              type="button"
              data-testid="celebrities-autographs-tab"
              onClick={() => setViewMode('autographs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                viewMode === 'autographs'
                  ? 'bg-[#d49b38] text-[#1a110b]'
                  : 'bg-[#2b1e16] text-[#f0e2ca] hover:bg-[#3a281d]'
              }`}
            >
              ألبوم التوقيعات ({autographs.length})
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* Active Celebrity Boost Banner */}
          {activeBoost && activeBoost.remainingSeconds > 0 && (
            <div className="p-3 rounded-xl bg-[#173026] border border-[#4ade80]/55 flex items-center justify-between gap-2 text-xs font-extrabold text-[#bbf7d0]">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />
                بوست نشط: {activeBoost.label}
              </span>
              <span className="tabular-nums">باقي {Math.ceil(activeBoost.remainingSeconds)}ث</span>
            </div>
          )}

          {/* Active Celebrity Visit OR Opt-in Summon Card */}
          {activeVisit && activeGuest ? (
            <div className="p-4 rounded-xl bg-gradient-to-l from-[#3c2712] to-[#261910] border-2 border-[#facc15]/75 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-[#17100c] border border-[#facc15]/60 p-1 shrink-0">
                  <img
                    src={SPRITE_URLS[activeGuest.spriteKey]}
                    alt={activeGuest.title}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#fde047]">
                    ⭐ ضيف مشهور قاعد في القهوة دلوقتي!
                  </div>
                  <div className="text-base font-extrabold text-[#fff8e7] truncate">
                    {activeGuest.title} — {activeGuest.entranceScene.propLabel}
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="open-active-celebrity-visit"
                onClick={onOpenActiveVisit}
                className="px-4 py-2.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#1a110b] text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                رحّب بالضيف واستلم البقشيش ({Math.ceil(activeVisit.remainingSeconds)}ث)
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#d49b38]/40 flex flex-wrap items-center justify-between gap-3">
              <div className="max-w-lg">
                <div className="text-sm font-extrabold text-[#fde68a]">
                  عايز ضيف نادر أو أسطوري يشرفك بدري؟
                </div>
                <p className="text-xs text-[#cbb799] mt-0.5">
                  تقدر تشوف إعلان قصير بموافقتك عشان تستدعي ضيف نادر للقهوة فوراً ({adAvail.remainingThisHour}/{adAvail.maxPerHour} متاح في الساعة).
                </p>
              </div>
              <button
                type="button"
                data-testid="summon-rare-celebrity-btn"
                disabled={!adAvail.allowed}
                onClick={onRequestSummonRareAd}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  adAvail.allowed
                    ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                    : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                }`}
              >
                <Film className="w-4 h-4" aria-hidden="true" />
                <span>{adAvail.allowed ? 'استدعي ضيف نادر (إعلان اختياري)' : adAvail.reason}</span>
              </button>
            </div>
          )}

          {/* Derby Match & Café TV Card */}
          <div className="p-4 rounded-xl bg-[#1f1510] border border-[#c89b3c]/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3 max-w-xl">
                <div className="w-11 h-11 rounded-xl bg-[#2c1e16] border border-[#d49b38]/45 flex items-center justify-center shrink-0">
                  <Tv className="w-5 h-5 text-[#facc15]" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-[#fff4de]">
                      ماتش القمة وتلفزيون القهوة
                    </h3>
                    {derby?.active && (
                      <span className="px-2 py-0.5 rounded bg-[#991b1b] text-white text-[10px] font-extrabold animate-pulse">
                        مباشر الآن · {Math.ceil(derby.remainingSeconds)}ث
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#cbb799] mt-0.5">
                    {branch.hasTv
                      ? 'الزباين بينقسموا لترابيزة الحمرا وترابيزة البيضا بروح رياضية حلوة، وفرصة ظهور المحلل الثرثار والمشجع الألتراس بتتضاعف!'
                      : TV_UPGRADE_CONFIG.description}
                  </p>
                </div>
              </div>

              {!branch.hasTv ? (
                <button
                  type="button"
                  data-testid="buy-tv-from-celebrities"
                  disabled={!tvCheck.canBuy}
                  onClick={onBuyTv}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors ${
                    tvCheck.canBuy
                      ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                      : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                  }`}
                >
                  {tvCheck.canBuy
                    ? `ركّب تلفزيون (${TV_UPGRADE_CONFIG.cost.toLocaleString('ar-EG')} ج)`
                    : tvCheck.reason}
                </button>
              ) : derby?.active ? (
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <span className="px-3 py-1.5 rounded-lg bg-[#7f1d1d] border border-[#f87171]/60 text-[#fee2e2] tabular-nums">
                    {DERBY_MATCH_CONFIG.redTableLabel}: {derby.redOrders}
                  </span>
                  <span className="text-[#fde68a]">VS</span>
                  <span className="px-3 py-1.5 rounded-lg bg-[#334155] border border-[#e2e8f0]/60 text-[#f8fafc] tabular-nums">
                    {DERBY_MATCH_CONFIG.whiteTableLabel}: {derby.whiteOrders}
                  </span>
                </div>
              ) : derby && !derby.rewardClaimed ? (
                <button
                  type="button"
                  data-testid="claim-derby-reward-btn"
                  onClick={onClaimDerbyReward}
                  className="px-4 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                  <span>استلم مكافأة ماتش القمة!</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="start-derby-match-btn"
                  onClick={onStartDerbyMatch}
                  className="px-4 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#16a34a] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  شغّل ماتش القمة دلوقتي! ⚽
                </button>
              )}
            </div>
          </div>

          {viewMode === 'guests' ? (
            <>
              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="تصنيف ضيوف القهوة">
                {CATEGORY_TABS.map((tab) => {
                  const active = category === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategory(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#d49b38] text-[#1a110b]'
                          : 'bg-[#2b1e16] text-[#f0e2ca] hover:bg-[#3a281d]'
                      }`}
                    >
                      {tab.id !== 'all' && (
                        <img
                          src={getCelebrityCategoryIconUrl(tab.id)}
                          alt=""
                          aria-hidden="true"
                          className="w-5 h-5 object-contain shrink-0"
                        />
                      )}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Guests Grid */}
              <div
                data-testid="celebrities-grid"
                className="grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                {filteredGuests.map((guest) => {
                  const visits = visitsById[guest.id] ?? 0;
                  const unlocked = visits > 0;
                  const rarity = CELEBRITY_RARITY_META[guest.rarity];
                  const isHereNow = activeVisit?.guestId === guest.id;

                  return (
                    <div
                      key={guest.id}
                      className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                        isHereNow
                          ? 'bg-[#352312] border-[#facc15]'
                          : unlocked
                          ? 'bg-[#2b1e16] border-[#c89b3c]/40'
                          : 'bg-[#1c140f] border-[#c89b3c]/18'
                      }`}
                    >
                      {/* Portrait */}
                      <div
                        className="relative w-14 h-14 rounded-xl flex items-center justify-center p-1 shrink-0 border-2 overflow-hidden"
                        style={{
                          backgroundColor: '#150e0a',
                          borderColor: unlocked ? guest.shirtColor : '#443326',
                        }}
                      >
                        <img
                          src={SPRITE_URLS[guest.spriteKey]}
                          alt={guest.title}
                          className={`w-full h-full object-contain ${
                            unlocked ? '' : 'opacity-35 grayscale brightness-50'
                          }`}
                        />
                        {!unlocked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                            <Lock className="w-4 h-4 text-[#cbb799]" aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-extrabold text-[#fff4de] truncate">
                            {guest.title}
                          </h4>
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold border shrink-0"
                            style={{
                              color: rarity.color,
                              backgroundColor: rarity.bg,
                              borderColor: rarity.border,
                            }}
                          >
                            <img
                              src={getCelebrityRarityIconUrl(guest.rarity)}
                              alt=""
                              aria-hidden="true"
                              className="w-3.5 h-3.5 object-contain shrink-0"
                            />
                            <span>{rarity.label}</span>
                          </span>
                        </div>

                        <div className="text-[11px] text-[#cbb799] mt-0.5 flex items-center gap-2 flex-wrap">
                          <span>{guest.categoryLabel}</span>
                          <span>·</span>
                          {unlocked ? (
                            <span className="text-[#86efac] font-bold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              زارك {visits} {visits === 1 ? 'مرة' : 'مرات'}
                            </span>
                          ) : (
                            <span className="text-[#f3cf7a] font-bold">مقفول</span>
                          )}
                        </div>

                        {unlocked ? (
                          <div className="mt-1.5 space-y-1 text-[11px]">
                            <div className="text-[#e7d6bc]">
                              طلبه: <strong className="text-[#fde68a]">{guest.favoriteDrinkLabel}</strong>
                            </div>
                            <div className="text-[#86efac] font-bold">
                              بقشيش أساسي {guest.tipAmount.toLocaleString('ar-EG')} ج · {guest.specialReward.label}
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#cbb799] mt-1.5 leading-relaxed">
                            شرط الظهور: {guest.conditionHint}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* Autographs Album View */
            <div data-testid="autographs-list" className="space-y-3">
              {autographs.length === 0 ? (
                <div className="p-8 rounded-xl bg-[#1b120d] border border-[#c89b3c]/25 text-center space-y-2">
                  <Award className="w-8 h-8 text-[#c89b3c] mx-auto" aria-hidden="true" />
                  <div className="text-sm font-extrabold text-[#fde68a]">
                    ألبوم التوقيعات لسه فاضي يا معلم!
                  </div>
                  <p className="text-xs text-[#cbb799]">
                    أول ما ضيف مشهور يزور القهوة وتستقبله هيسيبلك توقيعه التذكاري هنا في الألبوم.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {autographs.map((auto) => {
                    const rarity = CELEBRITY_RARITY_META[auto.rarity];
                    return (
                      <div
                        key={auto.guestId}
                        className="p-4 rounded-xl bg-[#2b1e16] border border-[#d49b38]/45 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-[#fde68a]">
                            ✍️ {auto.title}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-extrabold border"
                            style={{
                              color: rarity.color,
                              backgroundColor: rarity.bg,
                              borderColor: rarity.border,
                            }}
                          >
                            {rarity.label}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#f3cf7a]">{auto.guestTitle}</div>
                        <p className="text-xs text-[#d6c3a5] leading-relaxed">{auto.story}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="text-[11px] text-[#cbb799] flex items-center gap-1.5 pt-1">
                <Users className="w-3.5 h-3.5 text-[#d49b38]" aria-hidden="true" />
                <span>كل الشخصيات خيالية مستوحاة بروح مصرية خفيفة بدون أسماء أو شعارات حقيقية.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
