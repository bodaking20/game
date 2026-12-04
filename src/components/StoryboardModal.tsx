import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Gauge,
  Lock,
  Pause,
  Play,
  SkipForward,
  X,
} from 'lucide-react';
import { ahwaAudio } from '../game/audio';
import {
  getAllStoryboardSequences,
  getPanelDurationMs,
  isStoryboardSequenceUnlocked,
  STORYBOARD_SPEED_MULTIPLIERS,
  STORYBOARD_SPEED_ORDER,
  type StoryboardSequence,
} from '../game/storyboard';
import type { PersistentGameState, StoryboardSpeed } from '../game/types';

interface StoryboardModalProps {
  sequence: StoryboardSequence;
  readingSpeed: StoryboardSpeed;
  autoAdvance: boolean;
  onChangeSpeed: (speed: StoryboardSpeed) => void;
  onToggleAutoAdvance: () => void;
  onFinish: () => void;
}

export const StoryboardModal: React.FC<StoryboardModalProps> = ({
  sequence,
  readingSpeed,
  autoAdvance,
  onChangeSpeed,
  onToggleAutoAdvance,
  onFinish,
}) => {
  const [panelIdx, setPanelIdx] = useState(0);
  const panels = sequence.panels;
  const panel = panels[panelIdx] ?? panels[0];
  const isLast = panelIdx >= panels.length - 1;

  // Subtle entrance chime when switching storyboard sequence
  useEffect(() => {
    ahwaAudio.playClick();
  }, [sequence.id]);

  // Auto-advance timer honoring reading speed
  useEffect(() => {
    if (!autoAdvance || !panel) return;
    const ms = getPanelDurationMs(panel, readingSpeed);
    const timer = window.setTimeout(() => {
      if (panelIdx < panels.length - 1) {
        setPanelIdx((i) => i + 1);
      } else {
        onFinish();
      }
    }, ms);
    return () => window.clearTimeout(timer);
  }, [autoAdvance, panel, panelIdx, panels.length, readingSpeed, onFinish]);

  if (!panel) return null;

  const kbClass =
    panel.kenBurns === 'zoom-out'
      ? 'ken-burns-zoom-out'
      : panel.kenBurns === 'pan-left'
      ? 'ken-burns-pan-left'
      : panel.kenBurns === 'pan-right'
      ? 'ken-burns-pan-right'
      : 'ken-burns-zoom-in';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={sequence.title}
      data-testid="storyboard-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/85"
    >
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#1a110c] border-2 border-[#d49b38]/70 shadow-[0_28px_70px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Top Bar: Title + Reading Speed + Auto + Skip */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#140d09] border-b border-[#c89b3c]/25 flex-wrap">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#fde68a] truncate">
              {sequence.title}
            </h2>
            <p className="text-[11px] text-[#cbb799] truncate">{sequence.subtitle}</p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Speed Selector */}
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#241811] border border-[#c89b3c]/30"
              aria-label="سرعة القراءة"
            >
              <Gauge className="w-3.5 h-3.5 text-[#f3cf7a] mx-1" aria-hidden="true" />
              {STORYBOARD_SPEED_ORDER.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  data-testid={`storyboard-speed-${spd}`}
                  aria-pressed={readingSpeed === spd}
                  onClick={() => onChangeSpeed(spd)}
                  className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                    readingSpeed === spd
                      ? 'bg-[#d49b38] text-[#1a110b]'
                      : 'text-[#cbb799] hover:text-[#fff4de]'
                  }`}
                >
                  {STORYBOARD_SPEED_MULTIPLIERS[spd].label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleAutoAdvance}
              aria-label={autoAdvance ? 'إيقاف التشغيل التلقائي' : 'تشغيل تلقائي'}
              className="px-2.5 py-1.5 rounded-lg bg-[#241811] hover:bg-[#332218] border border-[#c89b3c]/30 text-[11px] font-bold text-[#fde68a] flex items-center gap-1 cursor-pointer"
            >
              {autoAdvance ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{autoAdvance ? 'تلقائي' : 'يدوي'}</span>
            </button>

            <button
              type="button"
              data-testid="storyboard-skip-btn"
              onClick={onFinish}
              className="px-3 py-1.5 rounded-lg bg-[#352319] hover:bg-[#493022] border border-[#c89b3c]/40 text-xs font-extrabold text-[#fde68a] flex items-center gap-1 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تخطي</span>
            </button>
          </div>
        </div>

        {/* Cinematic Ken Burns Artwork Stage */}
        <div className="relative w-full aspect-[16/9] max-h-[48dvh] bg-[#120b07] overflow-hidden">
          <img
            key={panel.id}
            src={panel.imageUrl}
            alt={panel.speakerTitle}
            className={`w-full h-full object-cover will-change-transform ${kbClass}`}
          />
          {/* Warm vignette gradient into dialogue area */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, rgba(26,17,12,0.96) 0%, rgba(26,17,12,0.28) 38%, rgba(20,13,9,0.22) 100%)',
            }}
          />

          {/* Panel Counter Badge */}
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#140d09]/85 border border-[#c89b3c]/45 text-[11px] font-extrabold text-[#fde68a] tabular-nums">
            لوحة {panelIdx + 1} / {panels.length}
          </div>

          {/* Speaker Badge anchored over lower artwork */}
          <div className="absolute bottom-3 right-4 flex items-center gap-2">
            <span className="px-3 py-1 rounded-lg bg-[#d49b38] text-[#1a110b] text-xs font-extrabold shadow">
              {panel.speaker}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#1a110c]/85 border border-[#c89b3c]/35 text-[11px] font-bold text-[#f3e5cc]">
              {panel.speakerTitle}
            </span>
          </div>
        </div>

        {/* Dialogue Caption + Controls */}
        <div className="p-4 sm:p-5 bg-[#1a110c] space-y-4">
          <p
            data-testid="storyboard-dialogue"
            className="text-sm sm:text-base text-[#fff4de] leading-relaxed font-semibold min-h-[3.25rem]"
          >
            «{panel.dialogue}»
          </p>

          <div className="flex items-center justify-between gap-3">
            {/* Progress Dots */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {panels.map((p, idx) => (
                <span
                  key={p.id}
                  className={`h-2 rounded-full transition-all ${
                    idx === panelIdx
                      ? 'w-6 bg-[#facc15]'
                      : idx < panelIdx
                      ? 'w-2 bg-[#d49b38]'
                      : 'w-2 bg-[#3d2b1f]'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {panelIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setPanelIdx((i) => Math.max(0, i - 1))}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#2a1d15] hover:bg-[#3a281d] border border-[#c89b3c]/30 text-xs font-bold text-[#f5ebd8] flex items-center gap-1 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  <span>السابق</span>
                </button>
              )}

              <button
                type="button"
                data-testid="storyboard-next-btn"
                onClick={() => {
                  if (isLast) {
                    onFinish();
                  } else {
                    setPanelIdx((i) => i + 1);
                  }
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs sm:text-sm font-extrabold flex items-center gap-1 cursor-pointer shadow-md"
              >
                <span>{isLast ? 'ابدأ المشوار' : 'اللوحة الجاية'}</span>
                {!isLast && <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StoryboardGalleryModalProps {
  state: PersistentGameState;
  onSelectSequence: (sequence: StoryboardSequence) => void;
  onClose: () => void;
}

export const StoryboardGalleryModal: React.FC<StoryboardGalleryModalProps> = ({
  state,
  onSelectSequence,
  onClose,
}) => {
  const sequences = getAllStoryboardSequences();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="معرض الستوري بورد"
      data-testid="storyboard-gallery-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div className="flex items-center gap-2.5">
            <Film className="w-5 h-5 text-[#facc15] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#fde68a]">
                معرض الستوري بورد
              </h2>
              <p className="text-xs text-[#cbb799]">
                اتفرج تاني على افتتاحية القصة وكل لوحات الفصول اللي فتحتها
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق معرض الستوري بورد"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto ahwa-scroll grid sm:grid-cols-2 gap-3">
          {sequences.map((seq) => {
            const unlocked = isStoryboardSequenceUnlocked(state, seq);
            const cover = seq.panels[0]?.imageUrl;
            return (
              <div
                key={seq.id}
                className={`rounded-xl border overflow-hidden flex flex-col ${
                  unlocked
                    ? 'bg-[#2b1e16] border-[#d49b38]/45'
                    : 'bg-[#1a120d] border-[#c89b3c]/15 opacity-70'
                }`}
              >
                <div className="relative h-28 bg-[#120b07] overflow-hidden">
                  {cover && (
                    <img
                      src={cover}
                      alt={seq.title}
                      className={`w-full h-full object-cover ${unlocked ? '' : 'grayscale blur-[2px] opacity-40'}`}
                    />
                  )}
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#140d09]/85 text-[10.5px] font-bold text-[#fde68a] tabular-nums">
                    {seq.panels.length} لوحات
                  </div>
                  {!unlocked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                      <Lock className="w-6 h-6 text-[#cbb799]" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#fde68a]">{seq.title}</h3>
                    <p className="text-[11px] text-[#cbb799] mt-0.5">{seq.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    data-testid={`play-storyboard-${seq.id}`}
                    disabled={!unlocked}
                    onClick={() => onSelectSequence(seq)}
                    className={`w-full py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                      unlocked
                        ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b]'
                        : 'bg-[#241913] text-[#8d7a64] cursor-not-allowed'
                    }`}
                  >
                    {unlocked ? 'شاهد اللوحات' : `يُفتح مع الفصل ${seq.chapterId ?? ''}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
