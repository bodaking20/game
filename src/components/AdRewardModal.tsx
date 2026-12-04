import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Film, ShieldCheck, X } from 'lucide-react';
import {
  AD_CONFIG,
  checkAdAvailability,
  getAdPlacementConfig,
} from '../game/adService';
import type { AdPlacementId, AdServiceState } from '../game/types';

interface AdRewardModalProps {
  placement: AdPlacementId;
  adState: AdServiceState;
  customRewardDetail?: string;
  remoteAdsEnabled?: boolean;
  dailyCap?: number;
  dailyWatchedToday?: number;
  onComplete: () => void;
  onCancel: () => void;
}

export const AdRewardModal: React.FC<AdRewardModalProps> = ({
  placement,
  adState,
  customRewardDetail,
  remoteAdsEnabled = true,
  dailyCap,
  dailyWatchedToday = 0,
  onComplete,
  onCancel,
}) => {
  const cfg = getAdPlacementConfig(placement);
  const availability = checkAdAvailability(adState);
  const hasDailyCap = typeof dailyCap === 'number';
  const remainingToday = hasDailyCap ? Math.max(0, dailyCap - dailyWatchedToday) : availability.remainingThisHour;
  const effectiveAllowed =
    remoteAdsEnabled && availability.allowed && (!hasDailyCap || remainingToday > 0);
  const effectiveReason = !remoteAdsEnabled
    ? 'الإعلانات مقفولة حالياً من إعدادات اللعبة.'
    : hasDailyCap && remainingToday <= 0
      ? `وصلت للحد اليومي (${dailyCap} إعلانات في اليوم) — نكمل بكرة يا معلم!`
      : availability.reason;
  const [phase, setPhase] = useState<'prompt' | 'watching' | 'done'>('prompt');
  const [remaining, setRemaining] = useState<number>(AD_CONFIG.previewDurationSeconds);

  useEffect(() => {
    if (phase !== 'watching') return;
    const startedAt = Date.now();
    const totalMs = AD_CONFIG.previewDurationSeconds * 1000;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const left = Math.max(0, (totalMs - elapsed) / 1000);
      setRemaining(left);
      if (left <= 0) {
        window.clearInterval(timer);
        setPhase('done');
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [phase]);

  const progressPct =
    phase === 'done'
      ? 100
      : phase === 'watching'
      ? Math.min(100, Math.round(((AD_CONFIG.previewDurationSeconds - remaining) / AD_CONFIG.previewDurationSeconds) * 100))
      : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`إعلان اختياري — ${cfg.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={phase === 'watching' ? undefined : onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#221711] border border-[#d49b38]/65 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#c89b3c]/25 bg-[#1a110c]">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5 text-[#facc15]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#fde68a]">مكافأة إعلان اختياري</h2>
          </div>
          {phase !== 'watching' && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="إغلاق نافذة الإعلان"
              className="w-10 h-10 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#d49b38]/35">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-extrabold text-[#fff4de]">{cfg.title}</span>
              <span className="px-2.5 py-1 rounded-lg bg-[#14532d] border border-[#4ade80]/50 text-xs font-extrabold text-[#bbf7d0] whitespace-nowrap">
                {cfg.rewardLabel}
              </span>
            </div>
            <p className="text-xs text-[#cbb799] mt-1.5 leading-relaxed">{cfg.description}</p>
            {customRewardDetail && (
              <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#1b120d] border border-[#c89b3c]/25 text-xs font-bold text-[#fde68a]">
                {customRewardDetail}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-[#cbb799] px-1">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />
              <span>بموافقتك بس — مفيش إعلانات إجبارية</span>
            </span>
            <span className="tabular-nums font-bold text-[#f3cf7a]">
              {hasDailyCap
                ? `متاح اليوم: ${remainingToday}/${dailyCap}`
                : `متاح: ${availability.remainingThisHour}/${availability.maxPerHour} في الساعة`}
            </span>
          </div>

          {phase === 'prompt' && (
            <>
              {!effectiveAllowed && effectiveReason && (
                <div className="p-3 rounded-xl bg-[#451a14] border border-[#f87171]/50 text-xs font-bold text-[#fecaca] flex items-center gap-2">
                  <Clock className="w-4 h-4 shrink-0 text-[#fca5a5]" aria-hidden="true" />
                  <span>{effectiveReason}</span>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="ad-start-watch"
                  disabled={!effectiveAllowed}
                  onClick={() => {
                    setRemaining(AD_CONFIG.previewDurationSeconds);
                    setPhase('watching');
                  }}
                  className={`flex-1 py-3 px-4 rounded-xl text-sm font-extrabold transition-colors ${
                    effectiveAllowed
                      ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                      : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                  }`}
                >
                  شاهد الإعلان بموافقتي ({AD_CONFIG.previewDurationSeconds}ث)
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-3 rounded-xl bg-[#2e2018] hover:bg-[#3d2a1f] text-xs font-bold text-[#e5d5bc] cursor-pointer"
                >
                  لأ شكراً
                </button>
              </div>
            </>
          )}

          {phase === 'watching' && (
            <div className="p-4 rounded-xl bg-[#18100b] border border-[#d49b38]/40 space-y-3 text-center">
              <div className="text-sm font-extrabold text-[#fde68a]">
                جاري عرض إعلان قهوة المعلم...
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#2e2018] overflow-hidden">
                <div
                  className="h-full bg-[#facc15] transition-all duration-75"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="text-xs font-bold text-[#cbb799] tabular-nums">
                فاضل {Math.ceil(remaining)} ثانية لاستلام المكافأة
              </div>
            </div>
          )}

          {phase === 'done' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#143322] border border-[#4ade80]/50 flex items-center gap-2.5 text-sm font-extrabold text-[#bbf7d0]">
                <CheckCircle2 className="w-5 h-5 text-[#4ade80] shrink-0" aria-hidden="true" />
                <span>المكافأة جاهزة! تسلم يا معلم!</span>
              </div>
              <button
                type="button"
                data-testid="ad-claim-reward"
                onClick={onComplete}
                className="w-full py-3 px-4 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white text-sm font-extrabold cursor-pointer transition-colors"
              >
                استلم المكافأة دلوقتي
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
