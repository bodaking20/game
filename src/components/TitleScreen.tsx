import React from 'react';
import { Monitor, Smartphone, Sparkles } from 'lucide-react';
import { DISPLAY_MODE_OPTIONS, type ResolvedDisplayLayout } from '../game/display';
import type { DisplayMode } from '../game/types';
import { PWAInstallButton } from './PwaManager';

interface TitleScreenProps {
  hasSave: boolean;
  displayMode: DisplayMode;
  resolvedLayout: ResolvedDisplayLayout;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  onStart: () => void;
  onResetAndStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  displayMode,
  resolvedLayout,
  onChangeDisplayMode,
  onStart,
  onResetAndStart,
}) => {
  const isMobile = resolvedLayout.isMobile;
  const detectedLabel = resolvedLayout.effectiveLayout === 'mobile' ? 'موبايل' : 'كمبيوتر';

  return (
    <div
      className={`fixed inset-0 z-30 flex pointer-events-none ${
        isMobile
          ? 'items-end justify-center pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]'
          : 'items-center justify-start'
      }`}
      style={{
        background: isMobile
          ? 'linear-gradient(0deg, rgba(18, 11, 7, 0.95) 0%, rgba(22, 14, 9, 0.78) 44%, rgba(22, 14, 9, 0.16) 72%, rgba(22, 14, 9, 0) 100%)'
          : 'linear-gradient(270deg, rgba(18, 11, 7, 0.90) 0%, rgba(22, 14, 9, 0.62) 34%, rgba(22, 14, 9, 0.04) 68%, rgba(22, 14, 9, 0) 100%)',
      }}
    >
      <div
        className={`pointer-events-auto flex flex-col w-full ${
          isMobile
            ? 'items-center text-center px-5 max-w-md gap-4'
            : 'items-start justify-center px-8 md:px-14 max-w-lg gap-5'
        }`}
      >
        {/* Bespoke Traditional Egyptian Ahwa Signboard SVG Emblem */}
        <div className={isMobile ? 'w-full max-w-[290px]' : 'w-full max-w-[380px]'}>
          <svg
            viewBox="0 0 390 172"
            className="w-full h-auto drop-shadow-[0_14px_28px_rgba(0,0,0,0.65)]"
            role="img"
            aria-label="لافتة قهوة المعلم"
          >
            {/* Outer brass frame */}
            <rect
              x="4"
              y="4"
              width="382"
              height="164"
              rx="14"
              fill="#174837"
              stroke="#d9a441"
              strokeWidth="4"
            />
            {/* Inner ornamental gold line */}
            <rect
              x="13"
              y="13"
              width="364"
              height="146"
              rx="9"
              fill="none"
              stroke="#f3cf7a"
              strokeWidth="1.2"
              strokeOpacity="0.65"
            />
            {/* Brass corner rosettes */}
            <circle cx="24" cy="24" r="3.5" fill="#f3cf7a" />
            <circle cx="366" cy="24" r="3.5" fill="#f3cf7a" />
            <circle cx="24" cy="148" r="3.5" fill="#f3cf7a" />
            <circle cx="366" cy="148" r="3.5" fill="#f3cf7a" />

            {/* Stylized steaming teacup crest sitting cleanly above calligraphy */}
            <path
              d="M188 30 C186 25 191 23 190 19 M196 30 C194 25 199 23 198 19 M204 30 C202 25 207 23 206 19"
              stroke="#f3cf7a"
              strokeWidth="1.8"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M182 34 H210 L206 47 H186 Z"
              fill="#d9a441"
              stroke="#122d22"
              strokeWidth="1.2"
            />

            {/* Main Arabic Calligraphy Title */}
            <text
              x="195"
              y="108"
              textAnchor="middle"
              fill="#fde68a"
              style={{
                fontFamily: '"Aref Ruqaa", serif',
                fontSize: '52px',
                fontWeight: 700,
              }}
            >
              قهوة المعلم
            </text>
            <text
              x="195"
              y="144"
              textAnchor="middle"
              fill="#f1e4cb"
              style={{
                fontFamily: 'Cairo, sans-serif',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              من براد شاي في إمبابة لإمبراطورية كافيهات
            </text>
          </svg>
        </div>

        <p
          className={`text-[#e7dac4] leading-relaxed ${
            isMobile ? 'text-sm max-w-sm' : 'text-base max-w-md'
          }`}
        >
          امسك النصبة، ظبّط أسعار الشاي والقهوة، ابعت الصبي يلحق أي غلطة قبل ما الزبون يزعل، واكسب
          أرباح حتى وأنت قافل اللعبة.
        </p>

        <div className={`flex items-center gap-2.5 ${isMobile ? 'flex-col w-full' : 'flex-wrap'}`}>
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className={`${
              isMobile ? 'w-full min-h-[48px]' : 'px-8 py-3.5'
            } rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] active:scale-[0.98] text-[#1a110b] font-extrabold text-lg transition-all shadow-[0_8px_24px_rgba(212,155,56,0.35)] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]`}
          >
            {hasSave ? 'كمل شغلك في القهوة' : 'افتح القهوة'}
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onResetAndStart}
              className={`${
                isMobile ? 'w-full min-h-[44px]' : 'px-5 py-3.5'
              } rounded-lg bg-[#2a1d15] hover:bg-[#3a281d] border border-[#d49b38]/40 text-[#f0e2ca] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]`}
            >
              ابدأ قهوة جديدة
            </button>
          )}

          <PWAInstallButton />
        </div>

        {/* Display Mode Selector (Auto / Mobile / Desktop) */}
        <div
          className={`w-full ${isMobile ? '' : 'max-w-md'} pt-1`}
          role="group"
          aria-label="اختيار مقاس الشاشة"
        >
          <div
            className={`flex items-center justify-between text-[11px] text-[#cbb89d] mb-1.5 ${
              isMobile ? 'px-0.5' : ''
            }`}
          >
            <span className="font-bold">مقاس الشاشة:</span>
            <span className="tabular-nums text-[#e7dac4]">
              {displayMode === 'auto'
                ? `تلقائي (${detectedLabel})`
                : displayMode === 'mobile'
                ? 'وضع التليفون'
                : 'وضع الكمبيوتر'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#1c130d]/95 border border-[#c89b3c]/35">
            {DISPLAY_MODE_OPTIONS.map((opt) => {
              const selected = displayMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-title-display-mode={opt.id}
                  aria-pressed={selected}
                  onClick={() => onChangeDisplayMode(opt.id)}
                  className={`min-h-[42px] px-2 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#fde68a] ${
                    selected
                      ? 'bg-[#d49b38] text-[#1a110b]'
                      : 'bg-transparent hover:bg-[#2c1e16] text-[#e7dac4]'
                  }`}
                >
                  {opt.id === 'auto' && <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  {opt.id === 'mobile' && <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  {opt.id === 'desktop' && <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  <span>{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-[#cbb89d]/85">
          {isMobile
            ? 'اسحب بصباعك عشان تلف في القهوة والشارع · قرّب وابعد بصباعين · المس الغلطة عشان الصبي يلحقها'
            : 'اسحب بالماوس عشان تلف في القهوة والشارع · عجلة الماوس للتقريب · [Enter] للبدء · [P] إيقاف مؤقت · [M] الصوت'}
        </p>
      </div>
    </div>
  );
};
