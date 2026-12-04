import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  History,
  Megaphone,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  computeConfigDiffSummary,
  FEATURE_FLAG_LABELS,
  isSafeUpdateUrl,
  type ConfigChangelogEntry,
  type RemoteAppConfig,
  type RemoteFeatureFlags,
} from '../analytics/remoteConfig';
import { toDateKey } from '../analytics/metrics';

interface AdminControlTabProps {
  config: RemoteAppConfig;
  changelog: ConfigChangelogEntry[];
  isDemo: boolean;
  onSaveConfig: (nextConfig: RemoteAppConfig) => Promise<void>;
}

const SEMVER_REGEX = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;

export const AdminControlTab: React.FC<AdminControlTabProps> = ({
  config,
  changelog,
  isDemo,
  onSaveConfig,
}) => {
  const [draft, setDraft] = useState<RemoteAppConfig>(config);
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Sync draft when remote config refreshes from Firestore
  useEffect(() => {
    setDraft(config);
  }, [config]);

  const diffItems = useMemo(() => computeConfigDiffSummary(config, draft), [config, draft]);

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSaveSuccessMsg(null);

    if (!SEMVER_REGEX.test(draft.latestVersion.trim())) {
      setValidationError('صيغة «آخر نسخة» لازم تكون مثل 1.0.0 أو 1.2.5.');
      return;
    }
    if (!SEMVER_REGEX.test(draft.minVersion.trim())) {
      setValidationError('صيغة «الحد الأدنى للنسخة» لازم تكون مثل 1.0.0.');
      return;
    }
    if (!isSafeUpdateUrl(draft.updateUrl)) {
      setValidationError('رابط التحديث لازم يبدأ بـ https:// أو يتساب فاضي.');
      return;
    }
    if (draft.ads.dailyCap < 0 || draft.ads.dailyCap > 30) {
      setValidationError('الحد اليومي للإعلانات لازم يكون بين 0 و 30.');
      return;
    }

    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    if (saving) return;
    setSaving(true);
    setValidationError(null);
    try {
      await onSaveConfig({
        ...draft,
        latestVersion: draft.latestVersion.trim(),
        minVersion: draft.minVersion.trim(),
        updateMessage: draft.updateMessage.trim(),
        updateUrl: draft.updateUrl.trim(),
        maintenance: {
          enabled: draft.maintenance.enabled,
          message: draft.maintenance.message.trim(),
        },
        announcement: {
          id: draft.announcement.id.trim(),
          title: draft.announcement.title.trim(),
          body: draft.announcement.body.trim(),
          expiresAt: draft.announcement.expiresAt.trim(),
        },
        ads: {
          enabled: draft.ads.enabled,
          dailyCap: Math.max(0, Math.min(30, Math.floor(draft.ads.dailyCap))),
        },
      });
      setConfirmOpen(false);
      setSaveSuccessMsg(
        isDemo
          ? 'تم تحديث الإعدادات وتسجيلها في سجل التغييرات (معاينة تجريبية).'
          : 'تم حفظ ونشر إعدادات التحكم عن بعد وتسجيلها في سجل التغييرات بنجاح!'
      );
    } catch {
      setValidationError('فشل حفظ الإعدادات — تأكد من نشر Firestore Rules الجديدة وصلاحية الأدمن.');
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAnnouncementId = () => {
    const id = `ann_${toDateKey().replace(/-/g, '')}_${Math.floor(100 + Math.random() * 900)}`;
    setDraft((prev) => ({
      ...prev,
      announcement: { ...prev.announcement, id },
    }));
  };

  const handleClearAnnouncement = () => {
    setDraft((prev) => ({
      ...prev,
      announcement: { id: '', title: '', body: '', expiresAt: '' },
    }));
  };

  return (
    <div className="space-y-5" data-testid="admin-tab-panel-control">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-[#fff4de] flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#d49b38]" aria-hidden="true" />
            <span>التحكم عن بعد في اللعبة (config/app)</span>
          </h2>
          <p className="text-xs text-[#cbb799] mt-0.5">
            اللعبة بتقرأ الإعدادات دي عند الفتح وكل ١٠ دقايق تلقائياً — أي تغيير بيطلب تأكيد وبيتسجل في السجل.
          </p>
        </div>
        {diffItems.length > 0 && (
          <span className="px-2.5 py-1 rounded-lg bg-[#342514] border border-[#d49b38]/50 text-xs font-bold text-[#fde68a]">
            {diffItems.length} تعديل غير محفوظ
          </span>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          data-testid="control-validation-error"
          className="p-3.5 rounded-xl bg-[#3f1a16] border border-[#f87171]/45 text-xs font-bold text-[#fecaca]"
        >
          {validationError}
        </div>
      )}

      {saveSuccessMsg && (
        <div
          role="status"
          data-testid="control-save-success"
          className="p-3.5 rounded-xl bg-[#153324] border border-[#4ade80]/45 text-xs font-bold text-[#bbf7d0] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" aria-hidden="true" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      <form onSubmit={handleOpenConfirm} className="space-y-4">
        {/* 1. Maintenance Mode */}
        <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="text-sm font-extrabold text-[#fff4de] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#fbbf24]" aria-hidden="true" />
                <span>وضع الصيانة (Maintenance Mode)</span>
              </h3>
              <p className="text-xs text-[#a9957a]">
                لما يتفعّل بيوقف اللعب مؤقتاً ويعرض رسالة الصيانة مع إتاحة تصدير كود الحفظ للاعب.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.maintenance.enabled}
              aria-label="تفعيل أو إيقاف وضع الصيانة"
              data-testid="control-maintenance-toggle"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  maintenance: { ...prev.maintenance, enabled: !prev.maintenance.enabled },
                }))
              }
              className={`min-h-[38px] px-3 rounded-lg border text-xs font-extrabold flex items-center gap-2 cursor-pointer shrink-0 transition-colors ${
                draft.maintenance.enabled
                  ? 'bg-[#3f1a16] border-[#f87171]/60 text-[#fecaca]'
                  : 'bg-[#172b20] border-[#4ade80]/40 text-[#86efac]'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  draft.maintenance.enabled ? 'bg-[#f87171]' : 'bg-[#4ade80]'
                }`}
                aria-hidden="true"
              />
              <span>{draft.maintenance.enabled ? 'مفعّل' : 'متوقف'}</span>
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="ctrl-maint-msg" className="block text-xs font-bold text-[#cbb799]">
              رسالة الصيانة للاعبين
            </label>
            <textarea
              id="ctrl-maint-msg"
              rows={2}
              maxLength={400}
              value={draft.maintenance.message}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  maintenance: { ...prev.maintenance, message: e.target.value },
                }))
              }
              className="w-full p-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
            />
          </div>
        </section>

        {/* 2. Version Control */}
        <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
          <h3 className="text-sm font-extrabold text-[#fff4de]">
            التحكم في النسخ والتحديثات (إجباري / اختياري)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="ctrl-latest-ver" className="block text-xs font-bold text-[#cbb799]">
                آخر نسخة متاحة (latestVersion — إشعار تحديث اختياري)
              </label>
              <input
                id="ctrl-latest-ver"
                data-testid="control-latest-version"
                type="text"
                dir="ltr"
                value={draft.latestVersion}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, latestVersion: e.target.value }))
                }
                placeholder="1.0.0"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ctrl-min-ver" className="block text-xs font-bold text-[#cbb799]">
                الحد الأدنى للنسخة (minVersion — تحديث إجباري)
              </label>
              <input
                id="ctrl-min-ver"
                data-testid="control-min-version"
                type="text"
                dir="ltr"
                value={draft.minVersion}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, minVersion: e.target.value }))
                }
                placeholder="1.0.0"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="ctrl-update-msg" className="block text-xs font-bold text-[#cbb799]">
                رسالة التحديث
              </label>
              <input
                id="ctrl-update-msg"
                type="text"
                maxLength={300}
                value={draft.updateMessage}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, updateMessage: e.target.value }))
                }
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ctrl-update-url" className="block text-xs font-bold text-[#cbb799]">
                رابط التحديث (HTTPS فقط)
              </label>
              <input
                id="ctrl-update-url"
                type="url"
                dir="ltr"
                maxLength={300}
                value={draft.updateUrl}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, updateUrl: e.target.value }))
                }
                placeholder="https://bodaking20.github.io/game/"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
              />
            </div>
          </div>
        </section>

        {/* 3. One-Time Announcement */}
        <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#fff4de] flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
                <span>إعلان داخلي للاعبين (مرة واحدة لكل معرّف)</span>
              </h3>
              <p className="text-xs text-[#a9957a]">
                غيّر المعرّف (ID) لما تنشر خبر جديد عشان يظهر لكل اللاعبين مرة واحدة بس.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleGenerateAnnouncementId}
                className="min-h-[36px] px-3 rounded-lg bg-[#27201b] hover:bg-[#342a23] border border-white/10 text-xs font-bold text-[#fde68a] cursor-pointer"
              >
                معرّف جديد
              </button>
              <button
                type="button"
                onClick={handleClearAnnouncement}
                className="min-h-[36px] px-3 rounded-lg bg-[#2a1917] hover:bg-[#3a221f] border border-[#f87171]/30 text-xs font-bold text-[#fecaca] cursor-pointer"
              >
                مسح الإعلان
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="ctrl-ann-id" className="block text-xs font-bold text-[#cbb799]">
                معرّف الإعلان (ID)
              </label>
              <input
                id="ctrl-ann-id"
                data-testid="control-announcement-id"
                type="text"
                dir="ltr"
                maxLength={64}
                value={draft.announcement.id}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, id: e.target.value },
                  }))
                }
                placeholder="event_ramadan_1"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ctrl-ann-exp" className="block text-xs font-bold text-[#cbb799]">
                تاريخ الانتهاء (اختياري)
              </label>
              <input
                id="ctrl-ann-exp"
                type="date"
                dir="ltr"
                value={draft.announcement.expiresAt.slice(0, 10)}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, expiresAt: e.target.value },
                  }))
                }
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="ctrl-ann-title" className="block text-xs font-bold text-[#cbb799]">
              عنوان الإعلان
            </label>
            <input
              id="ctrl-ann-title"
              type="text"
              maxLength={120}
              value={draft.announcement.title}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  announcement: { ...prev.announcement, title: e.target.value },
                }))
              }
              placeholder="مثال: تحديث رمضان وصل يا معلم!"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctrl-ann-body" className="block text-xs font-bold text-[#cbb799]">
              نص الإعلان
            </label>
            <textarea
              id="ctrl-ann-body"
              rows={2}
              maxLength={500}
              value={draft.announcement.body}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  announcement: { ...prev.announcement, body: e.target.value },
                }))
              }
              placeholder="اكتب رسالتك للاعبين هنا..."
              className="w-full p-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] focus:outline-none focus:border-[#d49b38]"
            />
          </div>
        </section>

        {/* 4. Rewarded Ads Control + Feature Flags */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#fff4de] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />
                  <span>الإعلانات الاختيارية (Rewarded Ads)</span>
                </h3>
                <p className="text-xs text-[#a9957a] mt-0.5">
                  مقفولة افتراضياً — لما تتفعّل بتظهر فقط بموافقة اللاعب في ٣ أماكن (أوفلاين، تموين، أبحاث).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.ads.enabled}
                aria-label="تفعيل أو إيقاف الإعلانات الاختيارية"
                data-testid="control-ads-toggle"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    ads: { ...prev.ads, enabled: !prev.ads.enabled },
                  }))
                }
                className={`min-h-[38px] px-3 rounded-lg border text-xs font-extrabold flex items-center gap-2 cursor-pointer shrink-0 transition-colors ${
                  draft.ads.enabled
                    ? 'bg-[#172b20] border-[#4ade80]/55 text-[#86efac]'
                    : 'bg-[#251f1b] border-white/15 text-[#cbb799]'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    draft.ads.enabled ? 'bg-[#4ade80]' : 'bg-[#7c6d5c]'
                  }`}
                  aria-hidden="true"
                />
                <span>{draft.ads.enabled ? 'مفعّلة' : 'مقفولة'}</span>
              </button>
            </div>

            <div className="space-y-1">
              <label htmlFor="ctrl-ads-cap" className="block text-xs font-bold text-[#cbb799]">
                الحد الأقصى اليومي للاعب (Daily Cap)
              </label>
              <input
                id="ctrl-ads-cap"
                data-testid="control-ads-daily-cap"
                type="number"
                min={0}
                max={30}
                value={draft.ads.dailyCap}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    ads: { ...prev.ads, dailyCap: Number(e.target.value) || 0 },
                  }))
                }
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] tabular-nums focus:outline-none focus:border-[#d49b38]"
              />
            </div>
          </section>

          <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-2.5">
            <h3 className="text-sm font-extrabold text-[#fff4de]">
              مفاتيح المزايا (Feature Flags)
            </h3>
            <div className="divide-y divide-white/5">
              {(Object.keys(FEATURE_FLAG_LABELS) as (keyof RemoteFeatureFlags)[]).map((flagKey) => (
                <label
                  key={flagKey}
                  className="py-2 flex items-center justify-between gap-2 cursor-pointer text-xs"
                >
                  <span className="font-semibold text-[#e7d6bd]">
                    {FEATURE_FLAG_LABELS[flagKey]}
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.featureFlags[flagKey]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        featureFlags: {
                          ...prev.featureFlags,
                          [flagKey]: e.target.checked,
                        },
                      }))
                    }
                    className="w-4 h-4 accent-[#d49b38] cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Save Bar */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setDraft(config);
              setValidationError(null);
              setSaveSuccessMsg(null);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#27201b] hover:bg-[#342a23] border border-white/10 text-xs font-bold text-[#cbb799] cursor-pointer"
          >
            تراجع عن التعديلات
          </button>
          <button
            type="submit"
            data-testid="control-review-save-btn"
            className="min-h-[44px] px-5 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] text-[#17100b] text-sm font-extrabold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>مراجعة وحفظ التغييرات</span>
          </button>
        </div>
      </form>

      {/* Change Log */}
      <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#fde68a] flex items-center gap-2">
            <History className="w-4 h-4" aria-hidden="true" />
            <span>سجل التغييرات ({changelog.length})</span>
          </h3>
          <span className="text-xs text-[#a9957a]">سجل دائم غير قابل للتعديل</span>
        </div>

        {changelog.length === 0 ? (
          <p className="text-xs text-[#a9957a]">لم يتم تسجيل أي تغييرات على التحكم عن بعد حتى الآن.</p>
        ) : (
          <div className="space-y-2.5" data-testid="control-changelog-list">
            {changelog.map((entry) => (
              <article
                key={entry.id}
                className="p-3.5 rounded-xl bg-[#14110f] border border-white/10 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbb799] tabular-nums">
                  <span className="font-bold text-[#fde68a]" dir="ltr">
                    {entry.adminEmail}
                  </span>
                  <span>
                    {entry.createdDate} ·{' '}
                    {new Date(entry.createdAtMs).toLocaleTimeString('ar-EG', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {entry.changes.length > 0 ? (
                  <ul className="list-disc list-inside text-xs text-[#f5ebd8] space-y-0.5">
                    {entry.changes.map((c, idx) => (
                      <li key={`${entry.id}_${idx}`}>{c}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#f5ebd8]">{entry.summary}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Explicit Confirmation Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حفظ إعدادات التحكم عن بعد"
          data-testid="control-confirm-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          onClick={() => !saving && setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#1c1714] border-2 border-[#d49b38] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#16120f]">
              <div className="flex items-center gap-2 text-[#fde68a]">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                <h3 className="text-base font-extrabold">تأكيد نشر التغييرات</h3>
              </div>
              {!saving && (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  aria-label="إغلاق نافذة التأكيد"
                  className="w-9 h-9 rounded-lg bg-[#27201b] text-[#f5ebd8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="p-5 space-y-4">
              {draft.maintenance.enabled && (
                <div className="p-3 rounded-xl bg-[#3f1a16] border border-[#f87171]/45 text-xs font-bold text-[#fecaca] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#fca5a5]" aria-hidden="true" />
                  <span>تنبيه: وضع الصيانة مفعّل — اللاعبين مش هيقدروا يلعبوا لحد ما تقفله تاني!</span>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#cbb799]">
                  ملخص التغييرات اللي هتتنشر على كل أجهزة اللاعبين:
                </p>
                {diffItems.length > 0 ? (
                  <ul className="list-disc list-inside p-3 rounded-xl bg-[#120e0c] border border-white/10 text-xs text-[#fff4de] space-y-1">
                    {diffItems.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-3 rounded-xl bg-[#120e0c] border border-white/10 text-xs text-[#cbb799]">
                    مفيش اختلافات جديدة — هيتم تأكيد وحفظ الإعدادات الحالية في config/app.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  data-testid="control-confirm-publish-btn"
                  disabled={saving}
                  onClick={() => void handleConfirmSave()}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] disabled:opacity-50 text-[#17100b] text-sm font-extrabold cursor-pointer transition-colors"
                >
                  {saving ? 'جاري النشر...' : 'تأكيد ونشر الآن'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#27201b] hover:bg-[#332a23] text-xs font-bold text-[#e7d6bd] cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
