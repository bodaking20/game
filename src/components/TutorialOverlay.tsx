import React from 'react';
import { ChevronLeft, Lightbulb, Sparkles, X } from 'lucide-react';
import { SPRITE_URLS } from '../game/sprites';
import {
  TUTORIAL_STEPS,
  type FeatureHintDef,
  type TutorialStep,
} from '../game/tutorial';

interface TutorialOverlayProps {
  step: TutorialStep;
  stepIndex: number;
  isMobileLayout: boolean;
  onNext: () => void;
  onSkip: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  step,
  stepIndex,
  isMobileLayout,
  onNext,
  onSkip,
}) => {
  const isLast = stepIndex >= TUTORIAL_STEPS.length - 1;

  return (
    <div
      role="region"
      aria-label="دليل المعلم التفاعلي"
      data-testid="tutorial-overlay"
      className={`fixed z-30 pointer-events-auto left-1/2 -translate-x-1/2 w-[calc(100%-1.25rem)] max-w-md rounded-2xl bg-[#221711]/95 border-2 border-[#d49b38] shadow-[0_18px_45px_rgba(0,0,0,0.8)] p-3.5 sm:p-4 space-y-2.5 ${
        isMobileLayout
          ? 'bottom-[calc(4.6rem+env(safe-area-inset-bottom))]'
          : 'bottom-24'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl bg-[#18100b] border border-[#d49b38]/60 flex items-center justify-center shrink-0 overflow-hidden p-1">
          <img
            src={SPRITE_URLS.moallem_desk}
            alt="المعلم"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#3a2717] text-[10.5px] font-extrabold text-[#fde68a]">
              <Sparkles className="w-3 h-3 text-[#facc15]" aria-hidden="true" />
              {step.focusLabel}
            </span>
            <button
              type="button"
              data-testid="tutorial-skip-btn"
              onClick={onSkip}
              className="text-[11px] font-bold text-[#cbb799] hover:text-[#fde68a] cursor-pointer"
            >
              تخطي الدليل
            </button>
          </div>
          <h3 className="text-sm sm:text-base font-extrabold text-[#fde68a] mt-1">
            {step.title}
          </h3>
          <p className="text-xs text-[#f5ebd8] leading-relaxed mt-1">{step.message}</p>
        </div>
      </div>

      <div className="px-3 py-2 rounded-xl bg-[#18100b] border border-[#c89b3c]/25 text-[11px] text-[#e7d6bd] leading-snug">
        💡 {step.tip}
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1" aria-hidden="true">
          {TUTORIAL_STEPS.map((s, idx) => (
            <span
              key={s.id}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-5 bg-[#facc15]'
                  : idx < stepIndex
                  ? 'w-2 bg-[#4ade80]'
                  : 'w-1.5 bg-[#3d2b1f]'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          data-testid="tutorial-next-btn"
          onClick={onNext}
          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold flex items-center gap-1 cursor-pointer shadow"
        >
          <span>{isLast ? 'فهمت، يلا نشتغل!' : 'الخطوة الجاية'}</span>
          {!isLast && <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
};

interface FeatureHintToastProps {
  hint: FeatureHintDef;
  placement?: 'top' | 'bottom';
  onDismiss: () => void;
}

export const FeatureHintToast: React.FC<FeatureHintToastProps> = ({
  hint,
  placement = 'top',
  onDismiss,
}) => {
  return (
    <div
      role="status"
      data-testid="feature-hint-banner"
      className={`fixed left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-md rounded-xl bg-[#193529]/95 border border-[#4ade80]/70 shadow-[0_14px_36px_rgba(0,0,0,0.7)] px-3.5 py-3 flex items-start gap-2.5 ${
        placement === 'bottom'
          ? 'bottom-4 sm:bottom-5'
          : 'top-[108px] sm:top-24'
      }`}
    >
      <Lightbulb className="w-5 h-5 text-[#fde047] shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <div className="text-xs font-extrabold text-[#fef08a]">{hint.title}</div>
        <p className="text-[11.5px] text-[#ecfdf5] leading-snug mt-0.5">{hint.message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="إغلاق التلميحة"
        className="w-8 h-8 rounded-lg bg-[#11261d] hover:bg-[#1e4233] flex items-center justify-center text-[#d1fae5] cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
