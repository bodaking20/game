import React from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Coffee,
  Film,
  Gift,
  HelpCircle,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { checkAdAvailability } from '../game/adService';
import {
  CELEBRITY_RARITY_META,
  getCelebrityById,
} from '../game/celebrities';
import { getPrestigeEarningsMultiplier } from '../game/phase2';
import {
  getCelebrityCategoryIconUrl,
  getCelebrityRarityIconUrl,
  SPRITE_URLS,
} from '../game/sprites';
import type { PersistentGameState } from '../game/types';

interface CelebrityVisitModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onServeSpecialDrink: () => void;
  onAnswerQuestion: (choiceIndex: number) => void;
  onTakeSelfie: () => void;
  onCollectReward: () => void;
  onRequestDoubleTipAd: (estimatedBaseTip: number) => void;
}

const ENTRANCE_BADGE_LABELS: Record<string, string> = {
  car: 'دخول بعربية فخمة',
  bodyguards: 'دخول بحراسة خاصة',
  crowd: 'زحمة جمهور حواليه',
  camera_crew: 'كاميرات وتصوير لايف',
};

export const CelebrityVisitModal: React.FC<CelebrityVisitModalProps> = ({
  state,
  onClose,
  onServeSpecialDrink,
  onAnswerQuestion,
  onTakeSelfie,
  onCollectReward,
  onRequestDoubleTipAd,
}) => {
  const visit = state.celebrities?.activeVisit;
  const guest = getCelebrityById(visit?.guestId);

  if (!visit || !guest) {
    return null;
  }

  const rarity = CELEBRITY_RARITY_META[guest.rarity];
  const adAvail = checkAdAvailability(state.adState);
  const mult = getPrestigeEarningsMultiplier(state.prestige);
  const actionBonus =
    (visit.servedSpecialDrink ? 1.15 : 1.0) * (visit.tookSelfie ? 1.1 : 1.0);
  const estimatedTip = Math.round(guest.tipAmount * mult * actionBonus);
  const chosenChoice =
    visit.chosenAnswerIndex !== null
      ? guest.dialogues.weirdChoices[visit.chosenAnswerIndex] ?? null
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`زيارة الضيف المشهور — ${guest.title}`}
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#facc15]/60 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Entrance Scene Header */}
        <div className="px-5 py-4 border-b border-[#c89b3c]/30 bg-gradient-to-l from-[#322014] via-[#22160f] to-[#1a110c] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center p-1.5 shrink-0 border-2 shadow-lg"
              style={{
                backgroundColor: '#17100c',
                borderColor: guest.shirtColor || rarity.border,
              }}
            >
              <img
                src={SPRITE_URLS[guest.spriteKey]}
                alt={guest.title}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-1.5">
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold border"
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
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span>{rarity.label}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2c1e16] text-[11px] font-bold text-[#f3cf7a]">
                  <img
                    src={getCelebrityCategoryIconUrl(guest.category)}
                    alt=""
                    aria-hidden="true"
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span>{guest.categoryLabel}</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#3c2718] text-[11px] font-bold text-[#fde68a]">
                  {ENTRANCE_BADGE_LABELS[guest.entranceScene.type] ?? guest.entranceScene.propLabel}
                </span>
              </div>

              <h2 className="font-display text-2xl font-bold text-[#fde68a] mt-1 leading-tight">
                {guest.title}
              </h2>
              <p className="text-xs text-[#d6c3a5] mt-0.5 leading-relaxed">
                {guest.entranceScene.description}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة زيارة الضيف"
              className="w-10 h-10 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#18100b] border border-[#c89b3c]/35 text-[11px] font-bold text-[#fde68a] tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
              {Math.ceil(visit.remainingSeconds)}ث
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* Greeting quote */}
          <div className="p-3.5 rounded-xl bg-[#2c1e15] border border-[#d49b38]/40 text-sm font-bold text-[#fff4de]">
            «{guest.dialogues.greeting}»
          </div>

          {/* Action 1: Special Drink */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#fde68a]">
                <Coffee className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                <span>١) طلبه المخصوص: {guest.favoriteDrinkLabel}</span>
              </div>
              {visit.servedSpecialDrink && (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#86efac]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  اتقدّم!
                </span>
              )}
            </div>
            <p className="text-xs text-[#cbb799]">«{guest.dialogues.specialOrderLine}»</p>
            {!visit.servedSpecialDrink && (
              <button
                type="button"
                data-testid="celeb-serve-drink"
                onClick={onServeSpecialDrink}
                className="px-4 py-2 rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold cursor-pointer transition-colors"
              >
                قدّمله {guest.favoriteDrinkLabel} (+بقشيش وسمعة و+١٥٪ على البقشيش النهائي)
              </button>
            )}
          </div>

          {/* Action 2: Weird Question */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#fde68a]">
                <HelpCircle className="w-4 h-4 text-[#93c5fd]" aria-hidden="true" />
                <span>٢) سؤال الضيف الغريب</span>
              </div>
              {visit.answeredQuestion && (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#86efac]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  تم الرد (+{visit.answerBonusTip} ج)
                </span>
              )}
            </div>

            <p className="text-xs font-bold text-[#fff4de] leading-relaxed">
              «{guest.dialogues.weirdQuestion}»
            </p>

            {visit.answeredQuestion && chosenChoice ? (
              <div className="p-3 rounded-lg bg-[#173026] border border-[#4ade80]/40 text-xs text-[#dcfce7] font-bold">
                رد {guest.title}: «{chosenChoice.reply}»
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {guest.dialogues.weirdChoices.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`celeb-answer-${idx}`}
                    onClick={() => onAnswerQuestion(idx)}
                    className="text-right px-3.5 py-2.5 rounded-xl bg-[#1f150f] hover:bg-[#362419] border border-[#c89b3c]/40 text-xs font-bold text-[#fde68a] cursor-pointer transition-colors"
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action 3: Selfie with Customers */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-md">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#fde68a]">
                <Camera className="w-4 h-4 text-[#f472b6]" aria-hidden="true" />
                <span>٣) صورة سيلفي مع زباين القهوة</span>
              </div>
              <p className="text-xs text-[#cbb799] mt-1">
                {visit.tookSelfie
                  ? `«${guest.dialogues.selfieLine}» — الزباين فرحانين والسمعة زادت!`
                  : 'سيلفي سريع وسط القهوة يرفع السمعة ويزود البقشيش النهائي +١٠٪.'}
              </p>
            </div>

            {visit.tookSelfie ? (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#86efac]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                أحلى سيلفي!
              </span>
            ) : (
              <button
                type="button"
                data-testid="celeb-take-selfie"
                onClick={onTakeSelfie}
                className="px-4 py-2 rounded-lg bg-[#9d174d] hover:bg-[#be185d] text-white text-xs font-extrabold cursor-pointer transition-colors"
              >
                خد سيلفي مع الزباين (+سمعة)
              </button>
            )}
          </div>

          {/* Final Reward & Autograph Box */}
          <div className="p-4 rounded-xl bg-gradient-to-l from-[#2f2112] to-[#1e140e] border border-[#facc15]/55 space-y-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#fde047]">
                  <Gift className="w-4 h-4" aria-hidden="true" />
                  <span>مكافأة الزيارة والتوقيع التذكاري</span>
                </div>
                <div className="text-lg font-extrabold text-[#fff8e7] mt-0.5 tabular-nums">
                  بقشيش {estimatedTip.toLocaleString('ar-EG')} ج + {guest.specialReward.label}
                </div>
                <p className="text-xs text-[#d6c3a5] mt-0.5">
                  {guest.specialReward.description} · توقيع: «{guest.specialReward.autographTitle}»
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#422006] border border-[#facc15]/45 text-xs font-bold text-[#fde047]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                توقيع للألبوم
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                data-testid="celeb-collect-reward"
                onClick={onCollectReward}
                className="flex-1 min-w-[180px] py-3 px-4 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white text-sm font-extrabold cursor-pointer transition-colors"
              >
                استلم البقشيش والتوقيع ({estimatedTip.toLocaleString('ar-EG')} ج)
              </button>

              <button
                type="button"
                data-testid="celeb-double-tip-ad"
                disabled={!adAvail.allowed}
                onClick={() => onRequestDoubleTipAd(estimatedTip)}
                title={adAvail.reason ?? 'ضاعف البقشيش بموافقتك عبر إعلان قصير'}
                className={`py-3 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  adAvail.allowed
                    ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                    : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                }`}
              >
                <Film className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {adAvail.allowed
                    ? `×٢ بقشيش (${(estimatedTip * 2).toLocaleString('ar-EG')} ج)`
                    : adAvail.cooldownRemainingSeconds > 0
                    ? `×٢ بقشيش (بعد ${adAvail.cooldownRemainingSeconds}ث)`
                    : 'وصلت لحد الإعلانات في الساعة'}
                </span>
              </button>
            </div>
            <div className="text-[11px] text-[#cbb799] flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
              <span>«{guest.dialogues.farewellLine}»</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
