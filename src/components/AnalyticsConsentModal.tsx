import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { resolveAssetUrl } from '../game/assetUrl';

interface AnalyticsConsentModalProps {
  onAccept: () => void;
  onDecline: () => void;
}

export const AnalyticsConsentModal: React.FC<AnalyticsConsentModalProps> = ({
  onAccept,
  onDecline,
}) => {
  const privacyHref = resolveAssetUrl('/privacy.html');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="موافقة الإحصائيات المجهولة"
      data-testid="analytics-consent-modal"
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/70 p-3 sm:p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#221711] border border-[#c89b3c]/60 shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-5 text-right space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#174837] border border-[#d49b38]/50 flex items-center justify-center shrink-0 text-[#fde68a]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-[#fde68a]">
              بنجمع إحصائيات مجهولة لتحسين اللعبة
            </h2>
            <p className="text-xs text-[#e7d6bd] mt-1 leading-relaxed">
              عشان نعرف فين اللعبة بتحتاج توازن ونصلّح أي أعطال، بنسجل بيانات استخدام مجهولة تماماً
              (بدون اسم أو إيميل أو IP). لو رفضت مش هيتبعت أي حاجة، وتقدر تغيّر قرارك أي وقت من
              الإعدادات.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <a
            href={privacyHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="consent-privacy-link"
            className="text-[#f3cf7a] underline underline-offset-4 hover:text-[#fde68a] font-bold"
          >
            اقرأ سياسة الخصوصية بالتفصيل
          </a>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            data-testid="consent-accept-btn"
            onClick={onAccept}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-sm font-extrabold transition-colors cursor-pointer"
          >
            موافق
          </button>
          <button
            type="button"
            data-testid="consent-decline-btn"
            onClick={onDecline}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#2e2018] hover:bg-[#3e2b20] border border-[#c89b3c]/35 text-[#f5ebd8] text-sm font-bold transition-colors cursor-pointer"
          >
            لأ شكراً
          </button>
        </div>
      </div>
    </div>
  );
};
