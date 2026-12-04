import React from 'react';
import {
  AlertTriangle,
  Clock,
  Handshake,
  History,
  Megaphone,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ECONOMIC_EVENTS,
  getEconomicEventById,
  getEconomicMultipliers,
  getNeighborhoodRelationTier,
} from '../game/economicEvents';
import type { PersistentGameState } from '../game/types';

interface EventsLedgerModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onOpenActiveEvent: () => void;
  onTriggerEventNow: () => void;
}

function formatMultiplierPct(mult: number): string {
  const diff = Math.round((mult - 1) * 100);
  if (diff === 0) return 'عادي (٠٪)';
  return diff > 0 ? `+${diff}%` : `${diff}%`;
}

export const EventsLedgerModal: React.FC<EventsLedgerModalProps> = ({
  state,
  onClose,
  onOpenActiveEvent,
  onTriggerEventNow,
}) => {
  const evState = state.economicEvents;
  const relation = evState?.neighborhoodRelation ?? 60;
  const tier = getNeighborhoodRelationTier(relation);
  const mults = getEconomicMultipliers(state);
  const activeEvent = getEconomicEventById(evState?.activeEventId);
  const activeEffects = evState?.activeEffects ?? [];
  const history = evState?.history ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="events-ledger-title"
      data-testid="events-ledger-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/70"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-hidden rounded-2xl bg-[#1f150f] border-2 border-[#c89b3c]/60 shadow-[0_24px_64px_rgba(0,0,0,0.75)] text-[#f5ebd8] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#c89b3c]/25 bg-[#17100b]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#342214] border border-[#d49b38]/60 flex items-center justify-center text-[#facc15]">
              <Megaphone className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="events-ledger-title" className="text-base sm:text-lg font-extrabold text-[#fde68a]">
                أحداث الحي والأزمات الاقتصادية
              </h2>
              <p className="text-xs text-[#cbb799]">
                {ECONOMIC_EVENTS.length} موقف وأزمة متفرعة بتأثر على دخلك وعلاقة الحي
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق أحداث الحي"
            className="w-9 h-9 rounded-lg bg-[#2c1e16] hover:bg-[#3d291e] border border-[#c89b3c]/35 flex items-center justify-center text-[#f5ebd8] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-4">
          {/* Active Event or Check Street Card */}
          {activeEvent ? (
            <div className="p-4 rounded-xl bg-[#431915] border-2 border-[#f87171]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#fecaca] mb-1">
                  <AlertTriangle className="w-4 h-4 text-[#f87171]" aria-hidden="true" />
                  <span>موقف حالي مستني قرارك!</span>
                </div>
                <h3 className="text-base font-extrabold text-[#fef08a]">{activeEvent.title}</h3>
                <p className="text-xs text-[#f5d0c5] line-clamp-2 mt-0.5">{activeEvent.description}</p>
              </div>
              <button
                type="button"
                data-testid="open-active-econ-event"
                onClick={onOpenActiveEvent}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#1a110b] font-extrabold text-sm shrink-0 cursor-pointer"
              >
                خد قرارك دلوقتي
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[#271b13] border border-[#c89b3c]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#fde68a]">
                  <Sparkles className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                  <span>الشارع هادي دلوقتي</span>
                </div>
                <p className="text-xs text-[#cbb799] mt-0.5 tabular-nums">
                  الحدث التلقائي الجاي خلال ~{Math.ceil(evState?.nextEventCooldownSeconds ?? 60)} ثانية
                  {evState?.pendingFollowUpId ? ' · في متابعة لقرارك السابق جاية في السكة!' : ''}
                </p>
              </div>
              <button
                type="button"
                data-testid="trigger-econ-event-now"
                onClick={onTriggerEventNow}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#d49b38] hover:bg-[#e5ae49] text-[#1a110b] font-extrabold text-xs sm:text-sm shrink-0 cursor-pointer transition-colors"
              >
                شوف أخبار الشارع دلوقتي
              </button>
            </div>
          )}

          {/* Neighborhood Relation Standing Card */}
          <div className="p-4 rounded-xl bg-[#261a12] border border-[#c89b3c]/35 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Handshake className="w-5 h-5 text-[#f3cf7a]" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-extrabold text-[#fde68a]">علاقة الحي</h3>
                  <p className="text-xs text-[#cbb799]">{tier.label}</p>
                </div>
              </div>
              <span
                data-testid="events-relation-score"
                className="text-xl font-extrabold text-[#fef08a] tabular-nums"
              >
                {relation} / 100
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-[#150e0a] border border-[#c89b3c]/25 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  relation >= 75
                    ? 'bg-[#4ade80]'
                    : relation >= 50
                    ? 'bg-[#facc15]'
                    : relation >= 25
                    ? 'bg-[#fb923c]'
                    : 'bg-[#f87171]'
                }`}
                style={{ width: `${relation}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-lg bg-[#1c130d] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">الدخل</div>
                <div className="text-xs font-extrabold text-[#fde68a] tabular-nums">
                  {formatMultiplierPct(mults.income)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#1c130d] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">إقبال الزباين</div>
                <div className="text-xs font-extrabold text-[#93c5fd] tabular-nums">
                  {formatMultiplierPct(mults.traffic)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#1c130d] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">البقشيش</div>
                <div className="text-xs font-extrabold text-[#86efac] tabular-nums">
                  {formatMultiplierPct(mults.tip)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#1c130d] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">مود الحي</div>
                <div className="text-xs font-extrabold text-[#f5ebd8] tabular-nums">
                  {mults.moodBonus >= 0 ? `+${mults.moodBonus}` : mults.moodBonus}
                </div>
              </div>
            </div>
          </div>

          {/* Active Timed Effects */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-[#dfcca8] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#d49b38]" aria-hidden="true" />
              <span>التأثيرات الشغالة دلوقتي ({activeEffects.length})</span>
            </h3>
            {activeEffects.length === 0 ? (
              <p className="text-xs text-[#a99478] bg-[#1a110c] border border-[#c89b3c]/20 rounded-xl p-3">
                مفيش تأثيرات اقتصادية مؤقتة شغالة حاليًا. قراراتك في أزمات الحي بتسيب تأثيرات مؤقتة على السوق.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {activeEffects.map((ef) => (
                  <div
                    key={ef.id}
                    className="p-3 rounded-xl bg-[#271b13] border border-[#d49b38]/40 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-[#fde68a]">{ef.label}</div>
                      <div className="flex flex-wrap gap-2 mt-1 text-[11px] text-[#cbb799] tabular-nums">
                        {ef.incomeMultiplier !== 1 && (
                          <span>دخل {formatMultiplierPct(ef.incomeMultiplier)}</span>
                        )}
                        {ef.trafficMultiplier !== 1 && (
                          <span>زباين {formatMultiplierPct(ef.trafficMultiplier)}</span>
                        )}
                        {ef.tipMultiplier !== 1 && (
                          <span>بقشيش {formatMultiplierPct(ef.tipMultiplier)}</span>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#160f0a] text-[#fde047] text-xs font-extrabold tabular-nums shrink-0">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {Math.ceil(ef.remainingSeconds)}ث
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Decision History */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-[#dfcca8] flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#d49b38]" aria-hidden="true" />
              <span>سجل قراراتك الأخيرة ({history.length})</span>
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-[#a99478] bg-[#1a110c] border border-[#c89b3c]/20 rounded-xl p-3">
                لسه مخدتش قرارات في أحداث الحي. اضغط «شوف أخبار الشارع دلوقتي» عشان تبدأ أول موقف!
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {history.slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    data-testid="econ-history-item"
                    className="p-3 rounded-xl bg-[#1a110c] border border-[#c89b3c]/25 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-[#fde68a]">
                        {item.eventTitle}
                      </span>
                      <span className="text-[11px] font-bold text-[#93c5fd] shrink-0">
                        {item.choiceLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#cbb799] leading-relaxed">{item.outcomeText}</p>
                    <div className="flex flex-wrap gap-2 text-[11px] font-bold tabular-nums pt-0.5">
                      {item.moneyDelta !== 0 && (
                        <span className={item.moneyDelta > 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                          {item.moneyDelta > 0 ? '+' : ''}
                          {item.moneyDelta.toLocaleString('ar-EG')} ج
                        </span>
                      )}
                      {item.reputationDelta !== 0 && (
                        <span className={item.reputationDelta > 0 ? 'text-[#fde047]' : 'text-[#fca5a5]'}>
                          {item.reputationDelta > 0 ? '+' : ''}
                          {item.reputationDelta.toFixed(2)}★
                        </span>
                      )}
                      {item.relationDelta !== 0 && (
                        <span className={item.relationDelta > 0 ? 'text-[#93c5fd]' : 'text-[#fca5a5]'}>
                          علاقة {item.relationDelta > 0 ? '+' : ''}
                          {item.relationDelta}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
