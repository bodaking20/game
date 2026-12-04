import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Handshake,
  RotateCcw,
  Scale,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { checkAdAvailability } from '../game/adService';
import {
  getEconomicEventById,
  getNeighborhoodRelationTier,
} from '../game/economicEvents';
import { getDialogueCharacterSpriteUrl } from '../game/sprites';
import type { EconomicEventSeverity, PersistentGameState } from '../game/types';

interface EconomicEventModalProps {
  state: PersistentGameState;
  onChooseOption: (choiceId: string) => void;
  onRequestRetryDecisionAd: () => void;
  onFinishOutcome: () => void;
  onClose: () => void;
}

const SEVERITY_META: Record<
  EconomicEventSeverity,
  { badge: string; border: string; bg: string; text: string; icon: React.ReactNode }
> = {
  crisis: {
    badge: 'أزمة عاجلة',
    border: 'border-[#f87171]/80',
    bg: 'bg-[#451412]',
    text: 'text-[#fecaca]',
    icon: <AlertTriangle className="w-4 h-4 text-[#f87171]" aria-hidden="true" />,
  },
  dilemma: {
    badge: 'قرار حاسم',
    border: 'border-[#f59e0b]/80',
    bg: 'bg-[#3d2511]',
    text: 'text-[#fde68a]',
    icon: <Scale className="w-4 h-4 text-[#fbbf24]" aria-hidden="true" />,
  },
  opportunity: {
    badge: 'فرصة ذهبية',
    border: 'border-[#4ade80]/80',
    bg: 'bg-[#133524]',
    text: 'text-[#bbf7d0]',
    icon: <Sparkles className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />,
  },
};

function formatSignedNumber(n: number, suffix = ''): string {
  if (n > 0) return `+${n.toLocaleString('ar-EG')}${suffix}`;
  return `${n.toLocaleString('ar-EG')}${suffix}`;
}

export const EconomicEventModal: React.FC<EconomicEventModalProps> = ({
  state,
  onChooseOption,
  onRequestRetryDecisionAd,
  onFinishOutcome,
  onClose,
}) => {
  const evState = state.economicEvents;
  const activeEvent = getEconomicEventById(evState?.activeEventId);
  const lastDecision = evState?.lastDecision ?? null;
  const resolvedEvent = !activeEvent && lastDecision ? getEconomicEventById(lastDecision.eventId) : null;
  const displayEvent = activeEvent ?? resolvedEvent;

  if (!displayEvent) return null;

  const sev = SEVERITY_META[displayEvent.severity];
  const relation = evState?.neighborhoodRelation ?? 60;
  const relationTier = getNeighborhoodRelationTier(relation);
  const speakerPortrait = getDialogueCharacterSpriteUrl(displayEvent.speakerId);
  const adAvail = checkAdAvailability(state.adState);
  const isOutcomeMode = !activeEvent && Boolean(lastDecision);
  const canRetry = Boolean(isOutcomeMode && lastDecision && !lastDecision.retried && adAvail.allowed);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="economic-event-modal-title"
      data-testid="economic-event-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75"
    >
      <div
        className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#1f150f] border-2 ${sev.border} shadow-[0_24px_64px_rgba(0,0,0,0.8)] text-[#f5ebd8] flex flex-col`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#c89b3c]/25 bg-[#18100b]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-[#2a1c13] border border-[#c89b3c]/45 flex items-center justify-center shrink-0 overflow-hidden p-1">
              <img
                src={speakerPortrait}
                alt={displayEvent.title}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold ${sev.bg} ${sev.text} border ${sev.border}`}
                >
                  {sev.icon}
                  {sev.badge}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#2c1e15] border border-[#c89b3c]/30 text-[11px] font-bold text-[#dfcca8]">
                  {displayEvent.categoryLabel}
                </span>
              </div>
              <h2
                id="economic-event-modal-title"
                className="text-base sm:text-lg font-extrabold text-[#fde68a] leading-snug"
              >
                {displayEvent.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={isOutcomeMode ? onFinishOutcome : onClose}
            aria-label="إغلاق نافذة الحدث"
            className="w-9 h-9 rounded-lg bg-[#2c1e16] hover:bg-[#3d291e] border border-[#c89b3c]/35 flex items-center justify-center text-[#f5ebd8] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Neighborhood Standing Strip */}
        <div className="px-4 sm:px-5 py-2 bg-[#160e0a] border-b border-[#c89b3c]/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[#dfcca8]">
            <Handshake className="w-3.5 h-3.5 text-[#d49b38]" aria-hidden="true" />
            <span>علاقة الحي:</span>
            <span className="text-[#fde68a] font-extrabold tabular-nums">
              {relation}/100 ({relationTier.label})
            </span>
          </div>
          <div className="text-[#cbb799] font-bold tabular-nums">
            خزنتك: {Math.round(state.money).toLocaleString('ar-EG')} ج
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 flex flex-col gap-4">
          {!isOutcomeMode && activeEvent ? (
            <>
              {lastDecision?.retried && lastDecision.eventId === activeEvent.id && (
                <div className="px-3.5 py-2 rounded-xl bg-[#173626] border border-[#4ade80]/60 text-xs font-extrabold text-[#bbf7d0]">
                  ✨ فرصة تانية مفعّلة! رجّعنا وضعك قبل القرار — اختار طريق جديد دلوقتي يا معلم.
                </div>
              )}

              <p className="text-sm sm:text-base leading-relaxed text-[#f7ebd4] bg-[#281b13] border border-[#c89b3c]/25 rounded-xl p-3.5">
                {activeEvent.description}
              </p>

              <div className="flex flex-col gap-2.5">
                <h3 className="text-xs font-extrabold text-[#cbb799]">
                  اختار قرارك يا معلم ({activeEvent.choices.length} اختيارات):
                </h3>
                {activeEvent.choices.map((choice, idx) => {
                  const cannotAfford =
                    choice.moneyDelta < 0 && state.money < Math.abs(choice.moneyDelta);
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      data-testid={`econ-choice-${idx}`}
                      onClick={() => onChooseOption(choice.id)}
                      className="w-full text-right p-3.5 rounded-xl bg-[#2a1d14] hover:bg-[#38271b] active:scale-[0.99] border border-[#c89b3c]/45 hover:border-[#facc15] transition-all cursor-pointer flex flex-col gap-2 focus-visible:outline-2 focus-visible:outline-[#fde68a]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm sm:text-base font-extrabold text-[#fef08a]">
                          {idx + 1}. {choice.label}
                        </span>
                        {cannotAfford && (
                          <span className="px-2 py-0.5 rounded bg-[#4c1d1b] text-[#fca5a5] text-[10px] font-bold shrink-0">
                            هيسحب اللي في الخزنة
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#dfcca8] leading-relaxed">{choice.hint}</p>

                      {/* Preview tags */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] font-bold">
                        {choice.moneyDelta !== 0 && (
                          <span
                            className={`px-2 py-0.5 rounded ${
                              choice.moneyDelta > 0
                                ? 'bg-[#163925] text-[#86efac]'
                                : 'bg-[#451717] text-[#fca5a5]'
                            } tabular-nums`}
                          >
                            {formatSignedNumber(choice.moneyDelta, ' ج')}
                          </span>
                        )}
                        {choice.reputationDelta !== 0 && (
                          <span
                            className={`px-2 py-0.5 rounded ${
                              choice.reputationDelta > 0
                                ? 'bg-[#3b2c12] text-[#fde047]'
                                : 'bg-[#451717] text-[#fca5a5]'
                            } tabular-nums`}
                          >
                            سمعة {choice.reputationDelta > 0 ? '+' : ''}
                            {choice.reputationDelta.toFixed(2)}★
                          </span>
                        )}
                        {choice.relationDelta !== 0 && (
                          <span
                            className={`px-2 py-0.5 rounded ${
                              choice.relationDelta > 0
                                ? 'bg-[#173042] text-[#93c5fd]'
                                : 'bg-[#451717] text-[#fca5a5]'
                            } tabular-nums`}
                          >
                            علاقة الحي {formatSignedNumber(choice.relationDelta)}
                          </span>
                        )}
                        {choice.activeEffect && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2f2318] border border-[#c89b3c]/35 text-[#fde68a] tabular-nums">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {choice.activeEffect.label} ({choice.activeEffect.durationSeconds}ث)
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : lastDecision ? (
            <>
              <div
                data-testid="econ-outcome-card"
                className="p-4 rounded-xl bg-[#271b13] border border-[#d49b38]/60 flex flex-col gap-3"
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#4ade80]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>نتيجة قرارك يا معلم:</span>
                </div>

                <p className="text-sm sm:text-base leading-relaxed text-[#fff8e7]">
                  {lastDecision.outcomeText}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-extrabold">
                  {lastDecision.moneyDelta !== 0 && (
                    <span
                      className={`px-2.5 py-1 rounded-lg tabular-nums ${
                        lastDecision.moneyDelta > 0
                          ? 'bg-[#143925] text-[#86efac]'
                          : 'bg-[#4b1717] text-[#fca5a5]'
                      }`}
                    >
                      الخزنة: {formatSignedNumber(lastDecision.moneyDelta, ' ج')}
                    </span>
                  )}
                  {lastDecision.reputationDelta !== 0 && (
                    <span
                      className={`px-2.5 py-1 rounded-lg tabular-nums ${
                        lastDecision.reputationDelta > 0
                          ? 'bg-[#3b2c12] text-[#fde047]'
                          : 'bg-[#4b1717] text-[#fca5a5]'
                      }`}
                    >
                      السمعة: {lastDecision.reputationDelta > 0 ? '+' : ''}
                      {lastDecision.reputationDelta.toFixed(2)}★
                    </span>
                  )}
                  {lastDecision.relationDelta !== 0 && (
                    <span
                      className={`px-2.5 py-1 rounded-lg tabular-nums ${
                        lastDecision.relationDelta > 0
                          ? 'bg-[#173042] text-[#93c5fd]'
                          : 'bg-[#4b1717] text-[#fca5a5]'
                      }`}
                    >
                      علاقة الحي: {formatSignedNumber(lastDecision.relationDelta)}
                    </span>
                  )}
                  {lastDecision.effectLabel && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#352414] border border-[#d49b38]/40 text-[#fde68a]">
                      تأثير مؤقت: {lastDecision.effectLabel}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="econ-outcome-done"
                  onClick={onFinishOutcome}
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#d49b38] hover:bg-[#e5ae49] text-[#1a110b] font-extrabold text-sm cursor-pointer transition-colors"
                >
                  تمام يا معلم — كمّل الشغل
                </button>

                {!lastDecision.retried && (
                  <button
                    type="button"
                    data-testid="econ-retry-ad"
                    disabled={!canRetry}
                    onClick={onRequestRetryDecisionAd}
                    title={adAvail.reason ?? 'إعادة محاولة القرار عبر إعلان اختياري'}
                    className={`min-h-[46px] px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 border transition-colors ${
                      canRetry
                        ? 'bg-[#2a1d14] hover:bg-[#3a281b] border-[#facc15]/70 text-[#fef08a] cursor-pointer'
                        : 'bg-[#1d140e] border-[#c89b3c]/20 text-[#8f7d67] cursor-not-allowed'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <Tv className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {adAvail.allowed
                        ? 'إعادة القرار (إعلان اختياري)'
                        : adAvail.cooldownRemainingSeconds > 0
                        ? `انتظر ${adAvail.cooldownRemainingSeconds}ث`
                        : 'الحد الساعي للإعلانات'}
                    </span>
                  </button>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
