import React, { useEffect, useRef } from 'react';
import { Film } from 'lucide-react';
import { formatElapsedArabic } from '../game/offline';
import type { OfflineReport } from '../game/types';

interface OfflineSummaryModalProps {
  report: OfflineReport;
  onCollect: () => void;
  adsEnabled?: boolean;
  dailyAdRemaining?: number;
  onRequestDoubleOfflineAd?: () => void;
  onAdOpportunityShown?: () => void;
}

export const OfflineSummaryModal: React.FC<OfflineSummaryModalProps> = ({
  report,
  onCollect,
  adsEnabled = false,
  dailyAdRemaining = 0,
  onRequestDoubleOfflineAd,
  onAdOpportunityShown,
}) => {
  const loggedRef = useRef(false);

  useEffect(() => {
    if (!loggedRef.current && report.earnedMoney > 0) {
      loggedRef.current = true;
      onAdOpportunityShown?.();
    }
  }, [onAdOpportunityShown, report.earnedMoney]);

  const showRewardedOption =
    adsEnabled &&
    dailyAdRemaining > 0 &&
    report.earnedMoney > 0 &&
    Boolean(onRequestDoubleOfflineAd);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تقرير أرباح الأوفلاين"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#221711] border-2 border-[#d49b38] shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-6 space-y-5">
        <div className="text-center space-y-1">
          <p className="text-xs font-bold text-[#cbb799]">
            غبت عن القهوة {formatElapsedArabic(report.elapsedSeconds)}
          </p>
          <h2 className="font-display text-3xl font-bold text-[#fde68a]">حمد الله ع السلامة يا معلم!</h2>
          <p className="text-xs text-[#d6c5ab]">القهوة فضلت شغالة وأنت مش موجود وده تقرير اليوم:</p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-[#1a110c] border border-[#c89b3c]/25">
            <div className="text-[11px] text-[#cbb799]">أرباح الغياب</div>
            <div className="text-lg font-extrabold text-[#fde68a] tabular-nums mt-0.5">
              +{report.earnedMoney.toLocaleString('ar-EG')} ج
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#1a110c] border border-[#c89b3c]/25">
            <div className="text-[11px] text-[#cbb799]">زباين اتبسطوا</div>
            <div className="text-lg font-extrabold text-[#86efac] tabular-nums mt-0.5">
              {report.servedCustomers}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#1a110c] border border-[#c89b3c]/25">
            <div className="text-[11px] text-[#cbb799]">اتضايقوا</div>
            <div className="text-lg font-extrabold text-[#fca5a5] tabular-nums mt-0.5">
              {report.unhappyCustomers}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {report.generatedNotifications.map((n) => (
            <div
              key={n.id}
              className="p-3 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/25 text-xs text-[#fff4de] leading-relaxed"
            >
              {n.message}
            </div>
          ))}
        </div>

        <div className="space-y-2">
          {showRewardedOption && (
            <button
              type="button"
              data-testid="offline-double-ad-btn"
              onClick={onRequestDoubleOfflineAd}
              className="w-full py-3 px-4 rounded-xl bg-[#174837] hover:bg-[#1f5e48] border border-[#4ade80]/60 text-[#dcfce7] font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Film className="w-4 h-4 text-[#fde047]" aria-hidden="true" />
              <span>
                ضاعف الأرباح ×٢ (+{report.earnedMoney.toLocaleString('ar-EG')} ج إضافي · إعلان اختياري)
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onCollect}
            className="w-full py-3.5 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] font-extrabold text-base transition-colors cursor-pointer"
          >
            تمام، كمّل الشغل
          </button>
        </div>
      </div>
    </div>
  );
};
