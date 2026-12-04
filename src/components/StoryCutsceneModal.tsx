import React, { useState } from 'react';
import { ChevronLeft, Sparkles, X } from 'lucide-react';
import type { StoryDialogueLine } from '../game/storyMissions';
import { getDialogueCharacterSpriteUrl } from '../game/sprites';

export interface ActiveCutscene {
  chapterTitle: string;
  subtitle: string;
  lines: StoryDialogueLine[];
  rewardBanner?: string;
}

interface StoryCutsceneModalProps {
  cutscene: ActiveCutscene;
  onFinish: () => void;
}

export const StoryCutsceneModal: React.FC<StoryCutsceneModalProps> = ({ cutscene, onFinish }) => {
  const [step, setStep] = useState(0);
  const currentLine = cutscene.lines[step] ?? cutscene.lines[0];
  const isLast = step >= cutscene.lines.length - 1;

  if (!currentLine) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={cutscene.chapterTitle}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/75"
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#211610] border-2 border-[#d49b38] shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Top Ribbon */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#170f0b] border-b border-[#c89b3c]/30">
          <div>
            <h2 className="font-display text-xl font-bold text-[#fde68a]">
              {cutscene.chapterTitle}
            </h2>
            <p className="text-[11px] text-[#cbb799]">{cutscene.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onFinish}
            aria-label="تخطي الحوار"
            className="w-9 h-9 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dialogue Content */}
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-xl bg-[#18100c] border border-[#d49b38]/60 flex items-center justify-center shrink-0 p-1 overflow-hidden">
              <img
                src={getDialogueCharacterSpriteUrl(currentLine.speakerId)}
                alt={currentLine.speakerName}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="text-base font-extrabold text-[#fde68a]">
                {currentLine.speakerName}
              </div>
              <div className="text-xs text-[#cbb799]">{currentLine.speakerRole}</div>
            </div>
          </div>

          <p className="text-sm sm:text-base leading-relaxed text-[#fff6e5] bg-[#18100c] p-4 rounded-xl border border-[#c89b3c]/25 min-h-[82px]">
            «{currentLine.text}»
          </p>

          {isLast && cutscene.rewardBanner && (
            <div className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#17382b] border border-[#4ade80]/50 text-xs sm:text-sm font-extrabold text-[#bbf7d0]">
              <Sparkles className="w-4 h-4 text-[#facc15] shrink-0" aria-hidden="true" />
              <span>{cutscene.rewardBanner}</span>
            </div>
          )}

          {/* Progress Dots + Action Button */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5">
              {cutscene.lines.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2 rounded-full transition-all ${
                    idx === step ? 'w-6 bg-[#d49b38]' : 'w-2 bg-[#4a3728]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onFinish();
                } else {
                  setStep((s) => s + 1);
                }
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#d49b38] hover:bg-[#e5ae49] text-[#1a110b] text-sm font-extrabold cursor-pointer shadow-md"
            >
              <span>{isLast ? 'يلا بينا!' : 'التالي'}</span>
              {!isLast && <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
