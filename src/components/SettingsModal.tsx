import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Copy,
  Download,
  Gauge,
  MessageSquarePlus,
  Monitor,
  Music,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AnalyticsConsentStatus } from '../analytics/metrics';
import { resolveAssetUrl } from '../game/assetUrl';
import { MUSIC_TRACK_ORDER, MUSIC_TRACKS } from '../game/audio';
import { DISPLAY_MODE_OPTIONS, type ResolvedDisplayLayout } from '../game/display';
import { exportSaveToText } from '../game/persistence';
import { PWAInstallButton } from './PwaManager';
import type {
  DisplayMode,
  GraphicsQuality,
  MusicTrackId,
  PersistentGameState,
} from '../game/types';

interface SettingsModalProps {
  state: PersistentGameState;
  resolvedLayout: ResolvedDisplayLayout;
  onClose: () => void;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  onChangeGraphicsQuality: (quality: GraphicsQuality) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onSelectTrack: (track: MusicTrackId) => void;
  onImportSaveText: (text: string) => { ok: boolean; message: string };
  onRestartTutorial: () => void;
  onResetGame: () => void;
  analyticsConsent: AnalyticsConsentStatus;
  onChangeAnalyticsConsent: (status: 'accepted' | 'declined') => void;
  onOpenFeedback: () => void;
}

const QUALITY_OPTIONS: { id: GraphicsQuality; label: string; desc: string }[] = [
  { id: 'low', label: 'منخفضة', desc: 'أعلى سلاسة ٦٠ فريم للموبايل المتوسط' },
  { id: 'medium', label: 'متوسطة', desc: 'توازن ممتاز بين الجمال والأداء' },
  { id: 'high', label: 'عالية', desc: 'كل التفاصيل والدخان والزحمة الكاملة' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  resolvedLayout,
  onClose,
  onChangeDisplayMode,
  onChangeGraphicsQuality,
  onToggleMute,
  onToggleMusic,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onSelectTrack,
  onImportSaveText,
  onRestartTutorial,
  onResetGame,
  analyticsConsent,
  onChangeAnalyticsConsent,
  onOpenFeedback,
}) => {
  const [exportedCode, setExportedCode] = useState<string>('');
  const [importInput, setImportInput] = useState<string>('');
  const [saveFeedback, setSaveFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState<boolean>(false);

  const musicPercent = Math.round(state.musicVolume * 100);
  const sfxPercent = Math.round(state.sfxVolume * 100);
  const isMobile = resolvedLayout.isMobile;
  const activeLayoutName = resolvedLayout.effectiveLayout === 'mobile' ? 'موبايل' : 'كمبيوتر';
  const quality = state.graphicsQuality ?? 'high';

  const handleGenerateExport = async () => {
    const code = exportSaveToText(state);
    setExportedCode(code);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(code);
        setSaveFeedback({ ok: true, text: 'تم نسخ كود الحفظ! احتفظ بيه في مكان آمن.' });
        return;
      }
    } catch {
      // Clipboard might be blocked inside iframe — textarea displays the code clearly
    }
    setSaveFeedback({ ok: true, text: 'تم تجهيز كود الحفظ تحت — انسخه واحتفظ بيه.' });
  };

  const handleImportSubmit = () => {
    const res = onImportSaveText(importInput);
    setSaveFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setImportInput('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات اللعبة والصوت"
      data-testid="settings-modal"
      className={`fixed inset-0 z-50 flex justify-center bg-black/65 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg flex flex-col bg-[#221711] border border-[#c89b3c]/55 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden ${
          isMobile
            ? 'rounded-t-2xl rounded-b-none border-b-0 max-h-[88dvh] pb-[env(safe-area-inset-bottom)]'
            : 'rounded-2xl max-h-[84vh]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">إعدادات القهوة</h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              الصوت، جودة الرسم، مقاس الشاشة، وتصدير أو استيراد الحفظ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto ahwa-scroll space-y-5">
          {/* Graphics Quality Section */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-3">
            <div className="flex items-center gap-2.5">
              <Gauge className="w-5 h-5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold text-[#fff4de]">جودة الرسم والأداء</h3>
                <p className="text-xs text-[#cbb799]">
                  قلّل الجودة على الموبايل المتوسط عشان تفضل ٦٠ فريم ناعمة
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {QUALITY_OPTIONS.map((opt) => {
                const selected = quality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`graphics-quality-${opt.id}`}
                    aria-pressed={selected}
                    onClick={() => onChangeGraphicsQuality(opt.id)}
                    className={`p-2.5 rounded-xl border text-right transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#36261a] border-[#d49b38] text-[#fff4de]'
                        : 'bg-[#1d140f] hover:bg-[#2a1d15] border-[#c89b3c]/20 text-[#cbb799]'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#fde68a]">{opt.label}</div>
                    <div className="text-[10px] text-[#cbb799] mt-0.5 leading-snug">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Screen Size & Layout Mode Section */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-3">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                {resolvedLayout.effectiveLayout === 'mobile' ? (
                  <Smartphone className="w-5 h-5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
                ) : (
                  <Monitor className="w-5 h-5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
                )}
                <div>
                  <h3 className="text-sm font-bold text-[#fff4de]">مقاس الشاشة وطريقة العرض</h3>
                  <p className="text-xs text-[#cbb799]">
                    خليها تلقائي حسب جهازك أو اختار وضع التليفون أو الكمبيوتر بنفسك
                  </p>
                </div>
              </div>
              <span
                data-testid="detected-screen-info"
                className="text-[11px] font-bold text-[#fde68a] bg-[#1d140f] border border-[#c89b3c]/25 px-2.5 py-1 rounded-md tabular-nums whitespace-nowrap"
              >
                {activeLayoutName} · {resolvedLayout.viewportWidth}×{resolvedLayout.viewportHeight}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {DISPLAY_MODE_OPTIONS.map((opt) => {
                const selected = (state.displayMode ?? 'auto') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-display-mode={opt.id}
                    aria-pressed={selected}
                    onClick={() => onChangeDisplayMode(opt.id)}
                    className={`min-h-[48px] text-right p-3 rounded-xl border transition-colors cursor-pointer flex items-start gap-2.5 ${
                      selected
                        ? 'bg-[#36261a] border-[#d49b38] text-[#fff4de]'
                        : 'bg-[#1d140f] hover:bg-[#2a1d15] border-[#c89b3c]/20 text-[#cbb799]'
                    }`}
                  >
                    <span className="mt-0.5 text-[#f3cf7a] shrink-0">
                      {opt.id === 'auto' && <Sparkles className="w-4 h-4" aria-hidden="true" />}
                      {opt.id === 'mobile' && <Smartphone className="w-4 h-4" aria-hidden="true" />}
                      {opt.id === 'desktop' && <Monitor className="w-4 h-4" aria-hidden="true" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-bold text-[#fde68a]">{opt.label}</span>
                      <span className="block text-[11px] text-[#cbb799] mt-0.5 leading-snug">
                        {opt.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="pt-1 flex justify-end">
              <PWAInstallButton compact />
            </div>
          </div>

          {/* Background Music Toggle + Track Selection */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Music className="w-5 h-5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-bold text-[#fff4de]">موسيقى الخلفية (تشغيل مستمر)</h3>
                  <p className="text-xs text-[#cbb799]">
                    تشتغل تلقائياً في حلقة مستمرة طول ما القهوة مفتوحة
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={state.musicEnabled && !state.muted}
                aria-label="تشغيل أو إيقاف موسيقى الخلفية"
                onClick={onToggleMusic}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  state.musicEnabled
                    ? 'bg-[#174837] hover:bg-[#1e5c47] border border-[#d49b38]/60 text-[#fde68a]'
                    : 'bg-[#35261d] hover:bg-[#443126] text-[#cbb799]'
                }`}
              >
                {state.musicEnabled ? 'شغالة' : 'مقفولة'}
              </button>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-[#cbb799]">نوع الموسيقى في القهوة</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MUSIC_TRACK_ORDER.map((trackId) => {
                  const track = MUSIC_TRACKS[trackId];
                  const selected = state.musicTrack === trackId;
                  return (
                    <button
                      key={trackId}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelectTrack(trackId)}
                      className={`text-right p-3 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#36261a] border-[#d49b38] text-[#fff4de]'
                          : 'bg-[#1d140f] hover:bg-[#2a1d15] border-[#c89b3c]/20 text-[#cbb799]'
                      }`}
                    >
                      <div className="text-sm font-bold text-[#fde68a]">{track.name}</div>
                      <div className="text-[11px] text-[#cbb799] mt-0.5 leading-snug">
                        {track.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-[#c89b3c]/15 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="music-volume-slider" className="font-bold text-[#e7d6bd]">
                  مستوى صوت الموسيقى
                </label>
                <span
                  data-testid="music-volume-value"
                  className="font-extrabold text-[#fde68a] tabular-nums"
                >
                  {musicPercent}%
                </span>
              </div>
              <input
                id="music-volume-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={musicPercent}
                disabled={!state.musicEnabled}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#d49b38] cursor-pointer disabled:opacity-45"
              />
            </div>
          </div>

          {/* Sound Effects Volume */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sfx-volume-slider" className="font-bold text-[#e7d6bd]">
                مستوى المؤثرات الصوتية (الكوينز، الغلطات، الترقية)
              </label>
              <span
                data-testid="sfx-volume-value"
                className="font-extrabold text-[#fde68a] tabular-nums"
              >
                {sfxPercent}%
              </span>
            </div>
            <input
              id="sfx-volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={sfxPercent}
              onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
              className="w-full accent-[#d49b38] cursor-pointer"
            />
          </div>

          {/* Master Mute Row */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#1d140f] border border-[#c89b3c]/20">
            <div className="flex items-center gap-2 text-xs text-[#e7d6bd] font-bold">
              {state.muted ? (
                <VolumeX className="w-4 h-4 text-[#fca5a5]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#86efac]" aria-hidden="true" />
              )}
              <span>{state.muted ? 'الصوت كله مكتوم حالياً' : 'الصوت شغال عادي'}</span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#2e2018] hover:bg-[#3d2b20] border border-[#c89b3c]/35 text-xs font-bold text-[#fde68a] cursor-pointer whitespace-nowrap"
            >
              {state.muted ? 'فك الكتم' : 'اكتم الكل'}
            </button>
          </div>

          {/* Save Export / Import Section */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-sm font-bold text-[#fff4de]">تصدير واستيراد الحفظ</h3>
                <p className="text-xs text-[#cbb799]">
                  انقل حفظ قهوتك كنص لأي جهاز تاني أو اعمل نسخة احتياطية
                </p>
              </div>
              <button
                type="button"
                data-testid="export-save-btn"
                onClick={handleGenerateExport}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تصدير كود الحفظ</span>
              </button>
            </div>

            {exportedCode && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#cbb799]">
                  <span>كود الحفظ الجاهز للنسخ:</span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText?.(exportedCode)}
                    className="inline-flex items-center gap-1 text-[#fde68a] font-bold cursor-pointer"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    نسخ
                  </button>
                </div>
                <textarea
                  readOnly
                  data-testid="exported-save-textarea"
                  value={exportedCode}
                  rows={2}
                  dir="ltr"
                  className="w-full p-2 rounded-lg bg-[#140d09] border border-[#c89b3c]/30 text-[11px] text-[#fde68a] font-mono break-all"
                />
              </div>
            )}

            <div className="pt-2 border-t border-[#c89b3c]/15 space-y-2">
              <label htmlFor="import-save-input" className="block text-xs font-bold text-[#e7d6bd]">
                استيراد حفظ من نص:
              </label>
              <textarea
                id="import-save-input"
                data-testid="import-save-textarea"
                value={importInput}
                onChange={(e) => setImportInput(e.target.value)}
                placeholder="الصق كود الحفظ هنا (يبدأ بـ QAHWA_SAVE_V1:...)"
                rows={2}
                dir="ltr"
                className="w-full p-2 rounded-lg bg-[#140d09] border border-[#c89b3c]/30 text-xs text-[#fff4de] font-mono placeholder:text-[#8d7a64]"
              />
              <button
                type="button"
                data-testid="import-save-btn"
                onClick={handleImportSubmit}
                className="w-full min-h-[38px] py-2 rounded-lg bg-[#174837] hover:bg-[#1e5c47] border border-[#4ade80]/40 text-xs font-extrabold text-[#ecfdf5] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>استعادة الحفظ</span>
              </button>
            </div>

            {saveFeedback && (
              <div
                role="status"
                data-testid="save-import-feedback"
                className={`p-2.5 rounded-lg text-xs font-bold ${
                  saveFeedback.ok
                    ? 'bg-[#173328] text-[#86efac] border border-[#4ade80]/40'
                    : 'bg-[#451d14] text-[#fecaca] border border-[#f87171]/40'
                }`}
              >
                {saveFeedback.text}
              </div>
            )}
          </div>

          {/* Feedback & Anonymous Privacy Section */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                <MessageSquarePlus className="w-5 h-5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-bold text-[#fff4de]">اقتراح أو شكوى</h3>
                  <p className="text-xs text-[#cbb799]">
                    ابعتلنا رأيك أو أي مشكلة قابلتك في اللعبة (حتى ٥٠٠ حرف)
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="settings-feedback-btn"
                onClick={onOpenFeedback}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                اكتب رسالتك
              </button>
            </div>

            <div className="pt-2.5 border-t border-[#c89b3c]/15 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#86efac] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#fff4de]">
                    إحصائيات مجهولة لتحسين اللعبة
                  </div>
                  <div className="text-[11px] text-[#cbb799]">
                    بدون اسم أو إيميل أو IP ·{' '}
                    <a
                      href={resolveAssetUrl('/privacy.html')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#f3cf7a] underline underline-offset-2"
                    >
                      سياسة الخصوصية
                    </a>
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                data-testid="settings-analytics-toggle"
                aria-checked={analyticsConsent === 'accepted'}
                aria-label="تفعيل أو إيقاف الإحصائيات المجهولة"
                onClick={() =>
                  onChangeAnalyticsConsent(
                    analyticsConsent === 'accepted' ? 'declined' : 'accepted'
                  )
                }
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  analyticsConsent === 'accepted'
                    ? 'bg-[#174837] hover:bg-[#1e5c47] border border-[#d49b38]/60 text-[#fde68a]'
                    : 'bg-[#35261d] hover:bg-[#443126] text-[#cbb799]'
                }`}
              >
                {analyticsConsent === 'accepted' ? 'مفعّلة' : 'مقفولة'}
              </button>
            </div>
          </div>

          {/* Tutorial Replay & Reset Game with Confirmation */}
          <div className="p-4 rounded-xl bg-[#1d140f] border border-[#c89b3c]/25 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold text-[#e7d6bd]">
                <BookOpen className="w-4 h-4 text-[#f3cf7a]" aria-hidden="true" />
                <span>إعادة تشغيل دليل المعلم (التوتوريال)</span>
              </div>
              <button
                type="button"
                data-testid="restart-tutorial-btn"
                onClick={() => {
                  onRestartTutorial();
                  onClose();
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#2e2018] hover:bg-[#3d2b20] border border-[#c89b3c]/35 text-xs font-bold text-[#fde68a] cursor-pointer"
              >
                إعادة الدليل
              </button>
            </div>

            <div className="pt-2.5 border-t border-[#c89b3c]/15">
              {!confirmResetStep ? (
                <button
                  type="button"
                  data-testid="settings-reset-btn"
                  onClick={() => setConfirmResetStep(true)}
                  className="w-full min-h-[40px] py-2 rounded-lg bg-[#421c18] hover:bg-[#57241f] border border-[#f87171]/40 text-xs font-extrabold text-[#fecaca] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تصفير الحفظ والبدء من الصفر</span>
                </button>
              ) : (
                <div
                  data-testid="settings-reset-confirm-box"
                  className="p-3 rounded-xl bg-[#471c16] border border-[#f87171]/70 space-y-2.5"
                >
                  <div className="flex items-start gap-2 text-xs font-bold text-[#fee2e2]">
                    <AlertTriangle className="w-4 h-4 text-[#fca5a5] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      متأكد يا معلم؟ التصفير هيمسح كل الفلوس والفروع والتصميمات ويرجّعك لأول يوم!
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="settings-reset-confirm-yes"
                      onClick={() => {
                        setConfirmResetStep(false);
                        onResetGame();
                      }}
                      className="flex-1 py-2 rounded-lg bg-[#dc2626] hover:bg-[#ef4444] text-white text-xs font-extrabold cursor-pointer"
                    >
                      نعم، صفّر الحفظ
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetStep(false)}
                      className="px-4 py-2 rounded-lg bg-[#2b1e16] hover:bg-[#3b291e] text-[#f5ebd8] text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
