import React from 'react';
import {
  evaluateBlockUnlock,
  getDistrictWorld,
  LANDMARK_SPECS,
} from '../game/worldMap';
import type { PersistentGameState } from '../game/types';

interface BlockUnlockModalProps {
  state: PersistentGameState;
  blockId: string;
  onUnlock: (blockId: string, method: 'progression' | 'license') => void;
  onClose: () => void;
}

export const BlockUnlockModal: React.FC<BlockUnlockModalProps> = ({
  state,
  blockId,
  onUnlock,
  onClose,
}) => {
  const world = getDistrictWorld(state.activeBranch);
  const evalRes = evaluateBlockUnlock(state, state.activeBranch, blockId);
  const block = evalRes.block;
  if (!block) return null;

  const lmSpec = block.landmarkType !== 'none' ? LANDMARK_SPECS[block.landmarkType] : null;
  const currentChapter = state.story?.currentChapter ?? 1;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      data-testid="block-unlock-modal"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-amber-500/45 bg-gradient-to-b from-[#26180f] to-[#170f0a] p-5 text-amber-50 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-amber-500/20 pb-3">
          <div>
            <div className="text-xs font-semibold text-amber-300/80">{world.theme.nameAr}</div>
            <h2 className="mt-0.5 text-lg font-extrabold text-amber-100">
              🔒 {block.nameAr}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-sm font-bold text-amber-200 hover:bg-white/15"
          >
            ✕
          </button>
        </div>

        {/* Landmark Bonus Spotlight */}
        {lmSpec ? (
          <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-950/35 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-200">
              <span className="text-xl">{lmSpec.icon}</span>
              <span>معلم المنطقة: {block.landmarkNameAr ?? lmSpec.titleAr}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/85">
              {lmSpec.descriptionAr}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-bold">
              {lmSpec.trafficBonus > 0 && (
                <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-emerald-200">
                  +{Math.round(lmSpec.trafficBonus * 100)}% إقبال زباين
                </span>
              )}
              {lmSpec.tipBonus > 0 && (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-amber-200">
                  +{Math.round(lmSpec.tipBonus * 100)}% بقشيش
                </span>
              )}
              {lmSpec.moodBonus > 0 && (
                <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-sky-200">
                  +{lmSpec.moodBonus} مود للقهوة
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-950/25 p-3.5 text-xs leading-relaxed text-amber-100/85">
            افتح البلوك عشان تزيل الضباب وتوسّع سيطرتك في {world.theme.nameAr} وتجهّز الأراضي
            المتاحة للمشاريع والمحلات الجديدة.
          </div>
        )}

        {evalRes.alreadyUnlocked ? (
          <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-900/30 p-3 text-center text-sm font-bold text-emerald-200">
            ✅ المنطقة مفتوحة بالفعل يا معلم!
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {/* Pathway 1: Free Unlock by Progression (Chapter + Reputation) */}
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between text-xs font-bold text-amber-200">
                <span>فتح بالتقدم (مجاني)</span>
                <span className={evalRes.canUnlockByProgression ? 'text-emerald-300' : 'text-amber-300/70'}>
                  {evalRes.canUnlockByProgression ? 'جاهز للفتح!' : 'لم يكتمل بعد'}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                <span
                  className={`rounded-md px-2 py-0.5 ${
                    evalRes.meetsChapter
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-red-500/15 text-red-200'
                  }`}
                >
                  {evalRes.meetsChapter ? '✓' : '•'} الفصل {evalRes.minChapter} (الحالي: {currentChapter})
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 ${
                    evalRes.meetsReputation
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-red-500/15 text-red-200'
                  }`}
                >
                  {evalRes.meetsReputation ? '✓' : '•'} سمعة {evalRes.minReputation.toFixed(1)}★ (الحالية:{' '}
                  {state.reputation.toFixed(1)}★)
                </span>
              </div>
              <button
                type="button"
                disabled={!evalRes.canUnlockByProgression}
                onClick={() => onUnlock(block.id, 'progression')}
                className="mt-2.5 w-full rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
              >
                فتح المنطقة مجاناً بالتقدم
              </button>
            </div>

            {/* Pathway 2: Instant District License */}
            <div className="rounded-xl border border-amber-500/35 bg-amber-950/30 p-3">
              <div className="flex items-center justify-between text-xs font-bold text-amber-200">
                <span>رخصة منطقة فورية</span>
                <span className="text-amber-300">
                  {evalRes.licenseCost.toLocaleString('ar-EG')} ج
                </span>
              </div>
              <p className="mt-1 text-[11px] text-amber-100/75">
                ادفع رسوم رخصة الحي وافتح البلوك فوراً من غير انتظار.
              </p>
              <button
                type="button"
                disabled={!evalRes.canUnlockByLicense}
                onClick={() => onUnlock(block.id, 'license')}
                className="mt-2.5 w-full rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-[#1e1208] transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
              >
                {evalRes.canUnlockByLicense
                  ? `شراء رخصة المنطقة (${evalRes.licenseCost.toLocaleString('ar-EG')} ج)`
                  : `تحتاج ${evalRes.licenseCost.toLocaleString('ar-EG')} ج (معاك ${Math.floor(state.money).toLocaleString('ar-EG')} ج)`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
