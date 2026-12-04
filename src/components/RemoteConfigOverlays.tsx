import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Megaphone,
  RefreshCw,
  Wrench,
  X,
} from 'lucide-react';
import type { EvaluatedRemoteConfig } from '../analytics/remoteConfig';
import { APP_VERSION } from '../firebaseConfig';

interface RemoteConfigOverlaysProps {
  evaluated: EvaluatedRemoteConfig;
  optionalUpdateDismissed: boolean;
  onDismissOptionalUpdate: () => void;
  onDismissAnnouncement: (id: string) => void;
  onExportSaveText: () => string;
  onRetryCheck: () => Promise<void>;
}

const SaveExportBlock: React.FC<{ onExportSaveText: () => string }> = ({ onExportSaveText }) => {
  const [exportedText, setExportedText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleExport = async () => {
    const code = onExportSaveText();
    setExportedText(code);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Clipboard fallback: textarea is displayed so player can copy manually
    }
  };

  return (
    <div className="space-y-2 pt-1">
      <button
        type="button"
        data-testid="remote-overlay-export-save"
        onClick={() => void handleExport()}
        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#2a1d15] hover:bg-[#38271c] border border-[#c89b3c]/45 text-xs font-extrabold text-[#fde68a] flex items-center justify-center gap-2 cursor-pointer transition-colors"
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />
            <span>تم نسخ كود حفظك بنجاح!</span>
          </>
        ) : (
          <>
            <Copy className="w-4 h-4" aria-hidden="true" />
            <span>تصدير ونسخ كود الحفظ (عشان تقدمك ما يضيعش)</span>
          </>
        )}
      </button>

      {exportedText && (
        <div className="space-y-1">
          <p className="text-[11px] text-[#cbb799]">
            احتفظ بالكود ده في الملاحظات وتقدر تستورده من الإعدادات في أي وقت:
          </p>
          <textarea
            readOnly
            dir="ltr"
            value={exportedText}
            onFocus={(e) => e.currentTarget.select()}
            rows={3}
            aria-label="كود حفظ اللعبة"
            className="w-full p-2.5 rounded-xl bg-[#120c08] border border-[#c89b3c]/35 text-[11px] text-[#f5ebd8] font-mono select-all"
          />
        </div>
      )}
    </div>
  );
};

export const RemoteConfigOverlays: React.FC<RemoteConfigOverlaysProps> = ({
  evaluated,
  optionalUpdateDismissed,
  onDismissOptionalUpdate,
  onDismissAnnouncement,
  onExportSaveText,
  onRetryCheck,
}) => {
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await onRetryCheck();
    } finally {
      setRetrying(false);
    }
  };

  // 1. Maintenance Mode (highest priority — blocks gameplay, allows save export)
  if (evaluated.maintenanceActive) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="اللعبة في وضع الصيانة"
        data-testid="remote-maintenance-overlay"
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#120b07]/95 backdrop-blur-sm"
      >
        <div className="w-full max-w-md rounded-2xl bg-[#221711] border-2 border-[#d49b38] shadow-[0_24px_60px_rgba(0,0,0,0.9)] p-6 space-y-4 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#342316] border border-[#d49b38]/50 flex items-center justify-center">
            <Wrench className="w-7 h-7 text-[#fde68a]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">
              القهوة في صيانة سريعة
            </h2>
            <p className="text-sm text-[#f5ebd8] leading-relaxed">
              {evaluated.maintenanceMessage}
            </p>
          </div>

          <button
            type="button"
            disabled={retrying}
            onClick={() => void handleRetry()}
            className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] disabled:opacity-60 text-[#1a110b] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{retrying ? 'جاري التحقق...' : 'جرّب تاني دلوقتي'}</span>
          </button>

          <SaveExportBlock onExportSaveText={onExportSaveText} />
        </div>
      </div>
    );
  }

  // 2. Force Update (APP_VERSION < minVersion — blocks gameplay, allows save export)
  if (evaluated.forceUpdate) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تحديث إجباري مطلوب"
        data-testid="remote-force-update-overlay"
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#120b07]/95 backdrop-blur-sm"
      >
        <div className="w-full max-w-md rounded-2xl bg-[#221711] border-2 border-[#d49b38] shadow-[0_24px_60px_rgba(0,0,0,0.9)] p-6 space-y-4 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#342316] border border-[#d49b38]/50 flex items-center justify-center">
            <Download className="w-7 h-7 text-[#fde68a]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">
              لازم تحدّث قهوة المعلم
            </h2>
            <p className="text-xs text-[#cbb799] tabular-nums">
              نسختك الحالية v{APP_VERSION} · الحد الأدنى المطلوب v{evaluated.minVersion}
            </p>
            <p className="text-sm text-[#f5ebd8] leading-relaxed pt-1">
              {evaluated.updateMessage}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            {evaluated.safeUpdateUrl ? (
              <a
                href={evaluated.safeUpdateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>تحديث اللعبة دلوقتي (v{evaluated.latestVersion})</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>إعادة تحميل للتحديث</span>
              </button>
            )}
          </div>

          <SaveExportBlock onExportSaveText={onExportSaveText} />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* 3. Optional Update Notice (non-blocking, dismissible) */}
      {evaluated.optionalUpdate && !optionalUpdateDismissed && (
        <div
          role="region"
          aria-label="إشعار تحديث جديد متاح"
          data-testid="remote-optional-update-banner"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-lg rounded-xl bg-[#251912]/95 border border-[#d49b38]/75 shadow-[0_12px_32px_rgba(0,0,0,0.75)] px-3.5 py-2.5 flex items-center justify-between gap-2.5"
        >
          <div className="min-w-0 flex items-start gap-2">
            <Download className="w-4 h-4 text-[#fde68a] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs leading-snug">
              <div className="font-extrabold text-[#fde68a]">
                تحديث جديد متاح (v{evaluated.latestVersion})
              </div>
              <p className="text-[#e7d6bd] line-clamp-2">{evaluated.updateMessage}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {evaluated.safeUpdateUrl && (
              <a
                href={evaluated.safeUpdateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold flex items-center gap-1 whitespace-nowrap"
              >
                <span>تحديث</span>
              </a>
            )}
            <button
              type="button"
              onClick={onDismissOptionalUpdate}
              aria-label="إغلاق تنبيه التحديث"
              className="w-9 h-9 rounded-lg bg-[#32231a] hover:bg-[#412e22] text-[#e7d6bd] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 4. One-Time Announcement Modal (shown once per unique id) */}
      {evaluated.activeAnnouncement && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={evaluated.activeAnnouncement.title || 'إعلان من قهوة المعلم'}
          data-testid="remote-announcement-modal"
          className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/70"
          onClick={() => onDismissAnnouncement(evaluated.activeAnnouncement!.id)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#221711] border-2 border-[#d49b38] shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
              <div className="flex items-center gap-2 min-w-0">
                <Megaphone className="w-5 h-5 text-[#fde68a] shrink-0" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-[#fde68a] truncate">
                  {evaluated.activeAnnouncement.title || 'خبر من قهوة المعلم'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onDismissAnnouncement(evaluated.activeAnnouncement!.id)}
                aria-label="إغلاق الإعلان"
                className="w-10 h-10 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] text-[#f5ebd8] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-[#fff4de] leading-relaxed whitespace-pre-line">
                {evaluated.activeAnnouncement.body}
              </p>
              <button
                type="button"
                data-testid="remote-announcement-dismiss-btn"
                onClick={() => onDismissAnnouncement(evaluated.activeAnnouncement!.id)}
                className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-sm font-extrabold cursor-pointer transition-colors"
              >
                تمام يا معلم
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
