import React, { useState } from 'react';
import { BellRing, Moon, X } from 'lucide-react';
import type { PersistentGameState } from '../game/types';

interface NotificationsModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onMarkAllRead: () => void;
  onSimulateOfflineBreak: (seconds: number) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  state,
  onClose,
  onMarkAllRead,
  onSimulateOfflineBreak,
}) => {
  const [browserPerm, setBrowserPerm] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setBrowserPerm(res);
    } catch {
      // ignore inside restricted iframe
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الإشعارات وأرباح الأوفلاين"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88dvh] sm:max-h-[84vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">إشعارات القهوة والأوفلاين</h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              القهوة بتكمل شغل وأنت قافل اللعبة وتجمعلك أرباح وتبعتلك أخبار الزباين
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإشعارات"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* Rest / Offline Return Action Card */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/35 flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-xs">
              <h3 className="text-sm font-bold text-[#fde68a] flex items-center gap-1.5">
                <Moon className="w-4 h-4" aria-hidden="true" />
                استراحة المعلم (أرباح أوفلاين)
              </h3>
              <p className="text-xs text-[#cbb799] mt-0.5">
                خد قيلولة ساعتين وسيب الطاقم يشتغل وارجع شوف أرباحك وتقرير الزباين واليوميات.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSimulateOfflineBreak(7200)}
              className="px-4 py-2.5 rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              نام ساعتين واحسب الأرباح
            </button>
          </div>

          {browserPerm === 'default' && (
            <div className="p-3.5 rounded-xl bg-[#1d140f] border border-[#c89b3c]/20 flex items-center justify-between gap-3">
              <span className="text-xs text-[#d6c5ab]">
                فعّل إشعارات المتصفح عشان نبلغك بأرباح القهوة لما ترجع.
              </span>
              <button
                type="button"
                onClick={requestBrowserPermission}
                className="px-3 py-1.5 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] text-[#fde68a] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                تفعيل
              </button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#cbb799]">آخر الإشعارات</h3>
            {state.notifications.some((n) => !n.read) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-xs font-bold text-[#fde68a] hover:underline cursor-pointer"
              >
                تحديد الكل كمقروء
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {state.notifications.length === 0 ? (
              <p className="text-sm text-[#a99375] text-center py-6">
                مفيش إشعارات جديدة دلوقتي يا معلم.
              </p>
            ) : (
              state.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-xl border ${
                    n.read
                      ? 'bg-[#1d140f] border-[#c89b3c]/15 text-[#cbb799]'
                      : 'bg-[#2e2118] border-[#d49b38]/50 text-[#fff4de]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#fde68a]">{n.title}</span>
                    <span className="text-[11px] text-[#a99375] tabular-nums">
                      {new Date(n.timestamp).toLocaleTimeString('ar-EG', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-sm mt-1 leading-snug">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
