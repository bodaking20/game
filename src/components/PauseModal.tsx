import React from 'react';
import type { PersistentGameState } from '../game/types';

interface PauseModalProps {
  state: PersistentGameState;
  onResume: () => void;
  onOpenSettings: () => void;
  onOpenReports: () => void;
  onOpenStoryboardGallery: () => void;
  onReturnToTitle: () => void;
  onResetGame: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  state,
  onResume,
  onOpenSettings,
  onOpenReports,
  onOpenStoryboardGallery,
  onReturnToTitle,
  onResetGame,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="اللعبة متوقفة مؤقتاً"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#221711] border border-[#c89b3c]/55 shadow-[0_24px_60px_rgba(0,0,0,0.8)] p-6 space-y-5 text-center">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#fde68a]">استراحة قصيرة</h2>
          <p className="text-xs text-[#cbb799] mt-1">تقدمك محفوظ تلقائياً على جهازك</p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-xl bg-[#1a110c] border border-[#c89b3c]/20">
            <div className="text-[11px] text-[#cbb799]">اليوم</div>
            <div className="text-base font-extrabold text-[#fff4de] tabular-nums">{state.dayNumber}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#1a110c] border border-[#c89b3c]/20">
            <div className="text-[11px] text-[#cbb799]">إجمالي الزباين</div>
            <div className="text-base font-extrabold text-[#86efac] tabular-nums">{state.totalServed}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#1a110c] border border-[#c89b3c]/20">
            <div className="text-[11px] text-[#cbb799]">التقييم</div>
            <div className="text-base font-extrabold text-[#fde68a] tabular-nums">
              {state.reputation.toFixed(1)}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] font-extrabold text-sm cursor-pointer transition-colors"
          >
            كمّل اللعب
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-2.5 rounded-xl bg-[#174837] hover:bg-[#1e5c47] border border-[#d49b38]/45 text-[#fde68a] font-bold text-sm cursor-pointer transition-colors"
          >
            الإعدادات والحفظ والجودة
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenReports}
              className="py-2.5 rounded-xl bg-[#2b1e16] hover:bg-[#3a281d] border border-[#c89b3c]/35 text-[#fde68a] font-bold text-xs cursor-pointer transition-colors"
            >
              التقارير المالية
            </button>
            <button
              type="button"
              onClick={onOpenStoryboardGallery}
              className="py-2.5 rounded-xl bg-[#2b1e16] hover:bg-[#3a281d] border border-[#c89b3c]/35 text-[#fde68a] font-bold text-xs cursor-pointer transition-colors"
            >
              معرض الستوري بورد
            </button>
          </div>
          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full py-2.5 rounded-xl bg-[#2d2018] hover:bg-[#3c2b20] border border-[#c89b3c]/30 text-[#f5ebd8] font-bold text-sm cursor-pointer transition-colors"
          >
            الشاشة الرئيسية
          </button>
          <button
            type="button"
            onClick={onResetGame}
            className="w-full py-2.5 rounded-xl bg-[#421c18] hover:bg-[#57241f] border border-[#f87171]/35 text-[#fecaca] font-bold text-xs cursor-pointer transition-colors"
          >
            مسح الحفظ والبدء من جديد
          </button>
        </div>
      </div>
    </div>
  );
};
