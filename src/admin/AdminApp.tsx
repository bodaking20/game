import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  Film,
  Filter,
  GitBranch,
  LogOut,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Users,
} from 'lucide-react';
import {
  addDaysToDateKey,
  computeFunnelMetrics,
  computeOverviewMetrics,
  computePlayerBreakdown,
  computeQuotaEstimate,
  filterFeedbackByRange,
  formatDurationAr,
  groupErrorsByHash,
  PLATFORM_LABELS,
  toDateKey,
  type DateRangeFilter,
  type FeedbackCategory,
} from '../analytics/metrics';
import {
  computeConfigDiffSummary,
  type ConfigChangelogEntry,
  type RemoteAppConfig,
} from '../analytics/remoteConfig';
import { isFirebaseConfigured } from '../firebaseConfig';
import { AdminAdsTab } from './AdminAdsTab';
import { ActivityTrendChart, BreakdownDoughnutChart, FunnelBarChart } from './AdminCharts';
import { AdminControlTab } from './AdminControlTab';
import {
  createDemoAdminSnapshot,
  fetchAdminSnapshot,
  loadCachedAdminSnapshot,
  resolveErrorDocsRemote,
  resolveFeedbackDocRemote,
  saveCachedAdminSnapshot,
  saveRemoteConfigRemote,
  signInAdmin,
  signOutAdmin,
  subscribeAdminAuth,
  verifyAdminRecord,
  type AdminDataSnapshot,
} from './adminDataService';

type AdminTabId = 'overview' | 'players' | 'funnel' | 'health' | 'control' | 'ads';
type DatePresetId = '7d' | '30d' | '60d' | 'all' | 'custom';

const TABS: {
  id: AdminTabId;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'نظرة عامة', mobileLabel: 'عامة', icon: BarChart3 },
  { id: 'players', label: 'اللاعبين', mobileLabel: 'اللاعبين', icon: Users },
  { id: 'funnel', label: 'الـ Funnel', mobileLabel: 'Funnel', icon: GitBranch },
  { id: 'health', label: 'الصحة', mobileLabel: 'الصحة', icon: Activity },
  { id: 'control', label: 'التحكم', mobileLabel: 'التحكم', icon: Sliders },
  { id: 'ads', label: 'الإعلانات', mobileLabel: 'الإعلانات', icon: Film },
];

const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  suggestion: 'اقتراح',
  bug: 'مشكلة',
  other: 'عام',
};

function getRangeForPreset(preset: DatePresetId, todayKey: string): DateRangeFilter {
  if (preset === '7d') return { fromDate: addDaysToDateKey(todayKey, -6), toDate: todayKey };
  if (preset === '30d') return { fromDate: addDaysToDateKey(todayKey, -29), toDate: todayKey };
  if (preset === '60d') return { fromDate: addDaysToDateKey(todayKey, -59), toDate: todayKey };
  return { fromDate: '', toDate: '' };
}

export const AdminApp: React.FC = () => {
  const configured = isFirebaseConfigured();
  const todayKey = useMemo(() => toDateKey(), []);

  const [authReady, setAuthReady] = useState<boolean>(!configured);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(false);

  // Login state
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState<boolean>(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const handleSelectTab = useCallback((tab: AdminTabId) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);
  const [preset, setPreset] = useState<DatePresetId>('30d');
  const [customRange, setCustomRange] = useState<DateRangeFilter>(() =>
    getRangeForPreset('30d', todayKey)
  );
  const [snapshot, setSnapshot] = useState<AdminDataSnapshot | null>(() =>
    loadCachedAdminSnapshot()
  );
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [showResolvedHealth, setShowResolvedHealth] = useState<boolean>(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [scrollBounds, setScrollBounds] = useState<{ canUp: boolean; canDown: boolean }>({
    canUp: false,
    canDown: true,
  });

  const updateScrollBounds = useCallback(() => {
    if (typeof window === 'undefined') return;
    const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const viewportH = window.innerHeight || 0;
    const docH = Math.max(
      document.documentElement.scrollHeight,
      document.body ? document.body.scrollHeight : 0
    );
    setScrollBounds({
      canUp: scrollY > 16,
      canDown: scrollY + viewportH < docH - 16,
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    updateScrollBounds();
    const onScrollOrResize = () => updateScrollBounds();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    const t = window.setTimeout(updateScrollBounds, 250);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [activeTab, snapshot, demoMode, adminUser, updateScrollBounds]);

  const handleScrollStep = useCallback((direction: 'up' | 'down') => {
    if (typeof window === 'undefined') return;
    const step = Math.max(260, Math.round(window.innerHeight * 0.72));
    window.scrollBy({
      top: direction === 'down' ? step : -step,
      behavior: 'smooth',
    });
  }, []);

  const activeRange = useMemo<DateRangeFilter>(
    () => (preset === 'custom' ? customRange : getRangeForPreset(preset, todayKey)),
    [customRange, preset, todayKey]
  );

  const loadLiveData = useCallback(async (forceRefresh: boolean = false) => {
    if (!forceRefresh) {
      const cached = loadCachedAdminSnapshot();
      if (cached && !cached.isDemo) {
        setSnapshot(cached);
        return;
      }
    }
    setLoadingData(true);
    setDataError(null);
    try {
      const fresh = await fetchAdminSnapshot();
      setSnapshot(fresh);
    } catch {
      setDataError('تعذّر جلب البيانات من Firestore — تأكد من نشر Firestore Rules ووجود وثيقة admins/{uid}.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!configured) {
      setAuthReady(true);
      return;
    }
    const unsub = subscribeAdminAuth(async (user) => {
      if (!user || user.isAnonymous) {
        setAdminUser(null);
        setAuthReady(true);
        return;
      }
      const isAdmin = await verifyAdminRecord(user.uid);
      if (!isAdmin) {
        await signOutAdmin();
        setAdminUser(null);
        setAuthError(
          `الحساب (${user.email ?? user.uid}) مش متسجل في admins/${user.uid}.`
        );
      } else {
        setAdminUser(user);
        setAuthError(null);
        void loadLiveData(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [configured, loadLiveData]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signingIn) return;
    if (!email.trim() || !password) {
      setAuthError('اكتب الإيميل وكلمة المرور الأول.');
      return;
    }
    setSigningIn(true);
    setAuthError(null);
    const res = await signInAdmin(email, password);
    setSigningIn(false);
    if (!res.ok) {
      setAuthError(res.error ?? 'فشل تسجيل الدخول.');
      return;
    }
    if (res.user) {
      setAdminUser(res.user);
      void loadLiveData(true);
    }
  };

  const handleEnterDemoPreview = () => {
    if (configured) return;
    const demo = createDemoAdminSnapshot();
    setDemoMode(true);
    setSnapshot(demo);
  };

  const handleLogout = async () => {
    if (demoMode) {
      setDemoMode(false);
      setSnapshot(null);
      return;
    }
    await signOutAdmin();
    setAdminUser(null);
    setSnapshot(null);
  };

  const handleRefresh = () => {
    if (demoMode) {
      setSnapshot(createDemoAdminSnapshot());
      return;
    }
    void loadLiveData(true);
  };

  const handleMarkErrorResolved = async (hash: string, docIds: string[], nextResolved: boolean) => {
    if (!snapshot) return;
    setBusyActionId(hash);
    try {
      if (!snapshot.isDemo) {
        await resolveErrorDocsRemote(docIds, nextResolved);
      }
      const idSet = new Set(docIds);
      setSnapshot((prev) => {
        if (!prev) return prev;
        const updated: AdminDataSnapshot = {
          ...prev,
          errors: prev.errors.map((err) =>
            idSet.has(err.id) ? { ...err, resolved: nextResolved } : err
          ),
        };
        if (!updated.isDemo) saveCachedAdminSnapshot(updated);
        return updated;
      });
    } catch {
      setDataError('فشل تحديث حالة الخطأ — تأكد من الاتصال وصلاحيات الأدمن.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleMarkFeedbackResolved = async (docId: string, nextResolved: boolean) => {
    if (!snapshot) return;
    setBusyActionId(docId);
    try {
      if (!snapshot.isDemo) {
        await resolveFeedbackDocRemote(docId, nextResolved);
      }
      setSnapshot((prev) => {
        if (!prev) return prev;
        const updated: AdminDataSnapshot = {
          ...prev,
          feedback: prev.feedback.map((item) =>
            item.id === docId ? { ...item, resolved: nextResolved } : item
          ),
        };
        if (!updated.isDemo) saveCachedAdminSnapshot(updated);
        return updated;
      });
    } catch {
      setDataError('فشل تحديث حالة الاقتراح — تأكد من الاتصال.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSaveRemoteConfig = async (nextConfig: RemoteAppConfig) => {
    if (!snapshot) return;
    if (snapshot.isDemo) {
      const changes = computeConfigDiffSummary(snapshot.remoteConfig, nextConfig);
      const effectiveChanges = changes.length > 0 ? changes : ['تأكيد وحفظ إعدادات التحكم الحالية'];
      const demoEntry: ConfigChangelogEntry = {
        id: `demo_log_${Date.now()}`,
        adminUid: 'demo_admin',
        adminEmail: 'admin@demo.local',
        summary: effectiveChanges.join(' · '),
        changes: effectiveChanges,
        createdDate: todayKey,
        createdAtMs: Date.now(),
      };
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              remoteConfig: { ...nextConfig, updatedAtMs: Date.now(), updatedBy: 'admin@demo.local' },
              changelog: [demoEntry, ...prev.changelog],
            }
          : prev
      );
      return;
    }

    const logEntry = await saveRemoteConfigRemote(
      nextConfig,
      snapshot.remoteConfig,
      adminUser?.uid ?? 'admin',
      adminUser?.email ?? 'admin'
    );
    setSnapshot((prev) => {
      if (!prev) return prev;
      const updated: AdminDataSnapshot = {
        ...prev,
        remoteConfig: {
          ...nextConfig,
          updatedAtMs: logEntry.createdAtMs,
          updatedBy: logEntry.adminEmail,
        },
        changelog: [logEntry, ...prev.changelog],
      };
      saveCachedAdminSnapshot(updated);
      return updated;
    });
  };

  const overview = useMemo(
    () =>
      snapshot
        ? computeOverviewMetrics(
            snapshot.users,
            activeRange,
            todayKey,
            snapshot.totalPlayersCount
          )
        : null,
    [snapshot, activeRange, todayKey]
  );

  const breakdown = useMemo(
    () => (snapshot ? computePlayerBreakdown(snapshot.users, activeRange) : null),
    [snapshot, activeRange]
  );

  const funnel = useMemo(
    () => (snapshot ? computeFunnelMetrics(snapshot.users, activeRange) : null),
    [snapshot, activeRange]
  );

  const groupedErrors = useMemo(() => {
    if (!snapshot) return [];
    const grouped = groupErrorsByHash(snapshot.errors, activeRange);
    return showResolvedHealth ? grouped : grouped.filter((g) => !g.resolved);
  }, [snapshot, activeRange, showResolvedHealth]);

  const filteredFeedback = useMemo(() => {
    if (!snapshot) return [];
    const items = filterFeedbackByRange(snapshot.feedback, activeRange);
    return showResolvedHealth ? items : items.filter((item) => !item.resolved);
  }, [snapshot, activeRange, showResolvedHealth]);

  const quota = useMemo(
    () =>
      snapshot
        ? computeQuotaEstimate(
            snapshot.sessionReads,
            snapshot.users.length +
              snapshot.errors.length +
              snapshot.feedback.length +
              snapshot.changelog.length +
              snapshot.adEvents.length +
              1
          )
        : null,
    [snapshot]
  );

  const openHealthCount = useMemo(() => {
    if (!snapshot) return 0;
    const openErrs = groupErrorsByHash(snapshot.errors, activeRange).filter((g) => !g.resolved).length;
    const openFb = filterFeedbackByRange(snapshot.feedback, activeRange).filter((f) => !f.resolved).length;
    return openErrs + openFb;
  }, [snapshot, activeRange]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#14110f] text-[#f5ebd8] flex items-center justify-center p-6">
        <p className="text-sm text-[#cbb799]">جاري التحقق من جلسة الأدمن...</p>
      </div>
    );
  }

  // ---------- Login View ----------
  if (!adminUser && !demoMode) {
    return (
      <main className="min-h-screen bg-[#14110f] text-[#f5ebd8] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#1c1714] border border-white/10 p-6 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#fde68a]">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              <span className="text-xs font-bold text-[#cbb799]">لوحة خاصة بالمطوّر</span>
            </div>
            <h1 className="text-xl font-extrabold text-[#fff4de]">لوحة إدارة قهوة المعلم</h1>
            <p className="text-xs text-[#cbb799] leading-relaxed">
              سجّل دخولك بحساب الأدمن المضاف في <code className="text-[#fde68a]">admins/{'{uid}'}</code>.
              الجلسة تفضل مفتوحة على جهازك لحد ما تضغط خروج.
            </p>
          </div>

          {!configured && (
            <div
              data-testid="firebase-unconfigured-notice"
              className="p-3.5 rounded-xl bg-[#2a1d13] border border-[#d49b38]/40 text-xs text-[#fde68a] space-y-2 leading-relaxed"
            >
              <p className="font-bold">إعدادات Firebase لسه فاضية في src/firebaseConfig.ts</p>
              <p className="text-[#e7d6bd]">
                الصق إعدادات مشروعك من Firebase Console عشان تشتغل بالبيانات الحقيقية. وتقدر دلوقتي
                تجرّب شكل اللوحة بالمعاينة التجريبية تحت.
              </p>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="admin-email" className="block text-xs font-bold text-[#e7d6bd]">
                البريد الإلكتروني
              </label>
              <input
                id="admin-email"
                type="email"
                dir="ltr"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                disabled={!configured || signingIn}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] placeholder:text-[#7c6d5c] focus:outline-none focus:border-[#d49b38] disabled:opacity-50"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="admin-password" className="block text-xs font-bold text-[#e7d6bd]">
                كلمة المرور
              </label>
              <input
                id="admin-password"
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={!configured || signingIn}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#120e0c] border border-white/15 text-sm text-[#fff4de] placeholder:text-[#7c6d5c] focus:outline-none focus:border-[#d49b38] disabled:opacity-50"
              />
            </div>

            {authError && (
              <div
                role="alert"
                data-testid="admin-auth-error"
                className="p-3 rounded-xl bg-[#3f1a16] border border-[#f87171]/40 text-xs font-bold text-[#fecaca]"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              data-testid="admin-login-btn"
              disabled={!configured || signingIn}
              className="w-full min-h-[46px] rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] disabled:opacity-45 text-[#17100b] text-sm font-extrabold transition-colors cursor-pointer"
            >
              {signingIn ? 'جاري الدخول...' : 'دخول لوحة الإدارة'}
            </button>
          </form>

          {!configured && (
            <button
              type="button"
              data-testid="admin-demo-preview-btn"
              onClick={handleEnterDemoPreview}
              className="w-full min-h-[44px] rounded-xl bg-[#27201b] hover:bg-[#332a23] border border-white/15 text-[#fde68a] text-xs font-bold transition-colors cursor-pointer"
            >
              معاينة تجريبية للوحة (قبل ربط Firebase)
            </button>
          )}

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#a9957a]">
            <a href="./" className="hover:text-[#fde68a] underline underline-offset-4">
              الرجوع للعبة
            </a>
            <a href="./privacy.html" className="hover:text-[#fde68a] underline underline-offset-4">
              سياسة الخصوصية
            </a>
          </div>
        </div>
      </main>
    );
  }

  // ---------- Authenticated / Preview Dashboard ----------
  const lastUpdatedLabel = snapshot
    ? new Date(snapshot.fetchedAtMs).toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  return (
    <div className="min-h-screen bg-[#14110f] text-[#f5ebd8] [color-scheme:dark] pb-24 md:pb-10">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 bg-[#181411]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center">
            <h1 className="text-base sm:text-lg font-extrabold text-[#fde68a] whitespace-nowrap">
              لوحة قهوة المعلم
            </h1>
          </div>

          <nav
            aria-label="أقسام لوحة الإدارة"
            className="hidden md:flex items-center gap-1"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`desktop-tab-${tab.id}`}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#d49b38] text-[#17100b]'
                      : 'text-[#cbb799] hover:text-[#fff4de] hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'health' && openHealthCount > 0 ? ` (${openHealthCount})` : ''}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="admin-refresh-btn"
              disabled={loadingData}
              onClick={handleRefresh}
              aria-label="تحديث البيانات يدوياً"
              className="min-h-[40px] px-3 rounded-lg bg-[#27201b] hover:bg-[#332a23] border border-white/10 text-xs font-bold text-[#fde68a] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>تحديث</span>
            </button>
            <button
              type="button"
              data-testid="admin-logout-btn"
              onClick={() => void handleLogout()}
              aria-label="تسجيل الخروج"
              className="min-h-[40px] px-3 rounded-lg bg-[#2a1917] hover:bg-[#3a221f] border border-[#f87171]/30 text-xs font-bold text-[#fecaca] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-5">
        {demoMode && (
          <div className="rounded-xl bg-[#2a1d13] border border-[#d49b38]/40 px-4 py-2.5 text-xs text-[#fde68a] flex items-center justify-between gap-2 flex-wrap">
            <span>
              <strong>وضع المعاينة التجريبية:</strong> دي بيانات افتراضية لتجربة اللوحة قبل لصق
              إعدادات Firebase في <code dir="ltr">src/firebaseConfig.ts</code>.
            </span>
          </div>
        )}

        {/* Date Filter & Cache Info Strip */}
        <section
          aria-label="فلتر التواريخ"
          className="rounded-xl bg-[#1c1714] border border-white/10 p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-[#cbb799] ml-1 inline-flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" aria-hidden="true" />
              الفترة:
            </span>
            {(
              [
                { id: '7d', label: '٧ أيام' },
                { id: '30d', label: '٣٠ يوم' },
                { id: '60d', label: '٦٠ يوم' },
                { id: 'all', label: 'الكل' },
                { id: 'custom', label: 'مخصص' },
              ] as { id: DatePresetId; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`date-preset-${item.id}`}
                onClick={() => {
                  setPreset(item.id);
                  if (item.id !== 'custom') {
                    setCustomRange(getRangeForPreset(item.id, todayKey));
                  }
                }}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  preset === item.id
                    ? 'bg-[#d49b38] text-[#17100b]'
                    : 'bg-[#14110f] text-[#cbb799] hover:text-[#fff4de] border border-white/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#cbb799]">
            {preset === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5">
                  <span>من</span>
                  <input
                    type="date"
                    dir="ltr"
                    value={customRange.fromDate}
                    onChange={(e) =>
                      setCustomRange((prev) => ({ ...prev, fromDate: e.target.value }))
                    }
                    className="min-h-[36px] px-2 rounded-lg bg-[#120e0c] border border-white/15 text-xs text-[#fff4de]"
                  />
                </label>
                <label className="flex items-center gap-1.5">
                  <span>إلى</span>
                  <input
                    type="date"
                    dir="ltr"
                    value={customRange.toDate}
                    onChange={(e) =>
                      setCustomRange((prev) => ({ ...prev, toDate: e.target.value }))
                    }
                    className="min-h-[36px] px-2 rounded-lg bg-[#120e0c] border border-white/15 text-xs text-[#fff4de]"
                  />
                </label>
              </div>
            )}
            <span className="tabular-nums">
              آخر تحديث: {lastUpdatedLabel} · كاش الجلسة نشط
            </span>
          </div>
        </section>

        {dataError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#3f1a16] border border-[#f87171]/40 text-xs font-bold text-[#fecaca]"
          >
            {dataError}
          </div>
        )}

        {loadingData && !snapshot && (
          <div className="rounded-xl bg-[#1c1714] border border-white/10 p-8 text-center text-sm text-[#cbb799]">
            جاري تحميل إحصائيات اللاعبين من Firestore...
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && overview && quota && (
          <div className="space-y-5" data-testid="admin-tab-panel-overview">
            <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <KpiTile label="إجمالي اللاعبين" value={overview.totalPlayers.toLocaleString('ar-EG')} sub="عبر count()" />
              <KpiTile label="نشط اليوم (DAU)" value={overview.dau.toLocaleString('ar-EG')} accent="text-[#4ade80]" />
              <KpiTile label="نشط ٧ أيام (WAU)" value={overview.wau.toLocaleString('ar-EG')} />
              <KpiTile label="نشط ٣٠ يوم (MAU)" value={overview.mau.toLocaleString('ar-EG')} />
              <div className="col-span-2 sm:col-span-1">
                <KpiTile label="لاعبين جدد (الفترة)" value={overview.newPlayers.toLocaleString('ar-EG')} accent="text-[#fde68a]" />
              </div>
            </section>

            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiTile
                label="Retention يوم ١"
                value={`${overview.retentionDay1.rate}%`}
                sub={`${overview.retentionDay1.retained} من ${overview.retentionDay1.eligible} مؤهلين`}
                accent="text-[#38bdf8]"
              />
              <KpiTile
                label="Retention يوم ٧"
                value={`${overview.retentionDay7.rate}%`}
                sub={`${overview.retentionDay7.retained} من ${overview.retentionDay7.eligible} مؤهلين`}
                accent="text-[#38bdf8]"
              />
              <KpiTile
                label="متوسط الجلسة"
                value={formatDurationAr(overview.avgSessionSeconds)}
                sub="لكل جلسة لعب"
              />
              <KpiTile
                label="إجمالي وقت اللعب"
                value={formatDurationAr(overview.totalPlaySeconds)}
                sub="في الفترة المحددة"
              />
            </section>

            <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#fff4de]">
                  النشاط اليومي واللاعبين الجدد
                </h2>
                <span className="text-xs text-[#a9957a] tabular-nums">
                  {overview.dailySeries.length} يوم
                </span>
              </div>
              <ActivityTrendChart series={overview.dailySeries} />
            </section>

            {/* Free-tier Spark Quota Estimator */}
            <section
              data-testid="quota-estimator-card"
              className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-sm font-extrabold text-[#fde68a]">
                  تقدير استهلاك الحصة المجانية (Firebase Spark)
                </h2>
                <span className="text-xs text-[#cbb799] tabular-nums">
                  قراءات الجلسة: {quota.sessionReads.toLocaleString('ar-EG')} /{' '}
                  {quota.dailyReadLimit.toLocaleString('ar-EG')} يومياً ({quota.readPercentOfDailyLimit}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#120e0c] overflow-hidden">
                <div
                  className="h-full bg-[#4ade80] transition-all"
                  style={{ width: `${Math.max(1, Math.min(100, quota.readPercentOfDailyLimit))}%` }}
                />
              </div>
              <p className="text-xs text-[#a9957a] leading-relaxed">
                التنقل بين التابات وتغيير الفلاتر لا يستهلك أي قراءة إضافية (كاش الجلسة). كل ضغطة
                «تحديث» تستهلك تقريباً{' '}
                <strong className="text-[#f5ebd8] tabular-nums">
                  {quota.estimatedRefreshReads.toLocaleString('ar-EG')}
                </strong>{' '}
                قراءة فقط (الحد المجاني ٥٠,٠٠٠ قراءة و٢٠,٠٠٠ كتابة يومياً).
              </p>
            </section>
          </div>
        )}

        {/* TAB 2: PLAYERS BREAKDOWN */}
        {activeTab === 'players' && breakdown && (
          <div className="space-y-4" data-testid="admin-tab-panel-players">
            <div className="text-xs text-[#cbb799] tabular-nums">
              توزيع اللاعبين النشطين في الفترة المختارة ({breakdown.total.toLocaleString('ar-EG')} لاعب)
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <BreakdownCard title="المنصات (Web / PWA / APK)" items={breakdown.platforms} />
              <BreakdownCard title="أنواع الأجهزة" items={breakdown.devices} />
              <BreakdownCard title="نسخ اللعبة" items={breakdown.versions} />
            </div>
          </div>
        )}

        {/* TAB 3: FUNNEL */}
        {activeTab === 'funnel' && funnel && (
          <div className="space-y-4" data-testid="admin-tab-panel-funnel">
            {funnel.biggestDropStep && (
              <div className="rounded-xl bg-[#2a1d13] border border-[#d49b38]/40 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#fbbf24] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs leading-relaxed">
                  <div className="font-extrabold text-[#fde68a]">
                    أكبر نقطة انسحاب: {funnel.biggestDropStep.label}
                  </div>
                  <p className="text-[#e7d6bd] mt-0.5">
                    انسحب عند الخطوة دي{' '}
                    <strong className="tabular-nums">
                      {funnel.biggestDropStep.dropOffCount.toLocaleString('ar-EG')}
                    </strong>{' '}
                    لاعب ({funnel.biggestDropStep.dropOffPercent}% من اللي وصلوا للخطوة السابقة).
                  </p>
                </div>
              </div>
            )}

            <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
              <h2 className="text-sm font-extrabold text-[#fff4de]">
                نسبة الوصول لكل مرحلة في اللعبة
              </h2>
              <FunnelBarChart steps={funnel.steps} />
            </section>

            <section className="rounded-xl bg-[#1c1714] border border-white/10 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#181310] text-[#cbb799] border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4 font-bold">الخطوة</th>
                    <th className="py-3 px-3 font-bold">العدد</th>
                    <th className="py-3 px-3 font-bold">من الإجمالي</th>
                    <th className="py-3 px-3 font-bold">تحويل الخطوة</th>
                    <th className="py-3 px-4 font-bold">الانسحاب</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 tabular-nums">
                  {funnel.steps.map((step) => (
                    <tr key={step.key} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-bold text-[#fff4de]">{step.label}</td>
                      <td className="py-3 px-3">{step.count.toLocaleString('ar-EG')}</td>
                      <td className="py-3 px-3 text-[#fde68a] font-bold">{step.percentOfTotal}%</td>
                      <td className="py-3 px-3 text-[#4ade80]">{step.stepConversionPercent}%</td>
                      <td className="py-3 px-4 text-[#fca5a5]">
                        {step.dropOffCount > 0
                          ? `-${step.dropOffCount.toLocaleString('ar-EG')} (${step.dropOffPercent}%)`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {/* TAB 4: HEALTH (ERRORS + FEEDBACK) */}
        {activeTab === 'health' && (
          <div className="space-y-5" data-testid="admin-tab-panel-health">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-extrabold text-[#fff4de]">صحة اللعبة والاقتراحات</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowResolvedHealth(false)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                    !showResolvedHealth
                      ? 'bg-[#d49b38] text-[#17100b]'
                      : 'bg-[#1c1714] border border-white/10 text-[#cbb799]'
                  }`}
                >
                  المفتوحة فقط
                </button>
                <button
                  type="button"
                  onClick={() => setShowResolvedHealth(true)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                    showResolvedHealth
                      ? 'bg-[#d49b38] text-[#17100b]'
                      : 'bg-[#1c1714] border border-white/10 text-[#cbb799]'
                  }`}
                >
                  عرض الكل
                </button>
              </div>
            </div>

            {/* Grouped JS Errors */}
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#fca5a5]">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                <span>أخطاء JavaScript (الأكثر تكراراً أولاً · {groupedErrors.length})</span>
              </div>

              {groupedErrors.length === 0 ? (
                <div className="rounded-xl bg-[#1c1714] border border-white/10 p-5 text-xs text-[#a9957a]">
                  مفيش أخطاء مفتوحة في الفترة المحددة.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {groupedErrors.map((err) => (
                    <article
                      key={err.hash}
                      data-testid={`error-group-${err.hash}`}
                      className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-bold text-[#fff4de] break-words" dir="ltr">
                            {err.message}
                          </div>
                          <div className="text-xs text-[#cbb799] tabular-nums">
                            التكرار: <strong className="text-[#fca5a5]">{err.count}</strong> · النسخ:{' '}
                            {err.versions.join(', ')} · المنصات:{' '}
                            {err.platforms.map((p) => PLATFORM_LABELS[p]).join(' / ')}
                          </div>
                        </div>

                        <button
                          type="button"
                          data-testid={`resolve-error-${err.hash}`}
                          disabled={busyActionId === err.hash}
                          onClick={() =>
                            void handleMarkErrorResolved(err.hash, err.docIds, !err.resolved)
                          }
                          className={`min-h-[40px] px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${
                            err.resolved
                              ? 'bg-[#173328] text-[#86efac] border border-[#4ade80]/30'
                              : 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#17100b]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{err.resolved ? 'محلول' : 'تم'}</span>
                        </button>
                      </div>

                      {err.sampleStack && (
                        <details className="text-[11px] text-[#a9957a]">
                          <summary className="cursor-pointer hover:text-[#fde68a]">
                            تفاصيل الخطأ (Hash: {err.hash})
                          </summary>
                          <pre
                            dir="ltr"
                            className="mt-2 p-2.5 rounded-lg bg-[#120e0c] overflow-x-auto text-[11px] text-[#e7d6bd]"
                          >
                            {err.source ? `${err.source}\n` : ''}
                            {err.sampleStack}
                          </pre>
                        </details>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Player Feedback */}
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#fde68a]">
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>اقتراحات وشكاوى اللاعبين ({filteredFeedback.length})</span>
              </div>

              {filteredFeedback.length === 0 ? (
                <div className="rounded-xl bg-[#1c1714] border border-white/10 p-5 text-xs text-[#a9957a]">
                  مفيش رسائل مفتوحة في الفترة المحددة.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredFeedback.map((item) => (
                    <article
                      key={item.id}
                      data-testid={`feedback-item-${item.id}`}
                      className="rounded-xl bg-[#1c1714] border border-white/10 p-4 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="text-xs text-[#cbb799] tabular-nums">
                          {FEEDBACK_CATEGORY_LABELS[item.category]} · الفصل {item.furthestChapter} ·
                          مستوى {item.playerLevel} · v{item.appVersion} · {item.createdDate}
                        </div>
                        <p className="text-sm text-[#fff4de] leading-relaxed break-words">
                          {item.message}
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid={`resolve-feedback-${item.id}`}
                        disabled={busyActionId === item.id}
                        onClick={() => void handleMarkFeedbackResolved(item.id, !item.resolved)}
                        className={`min-h-[40px] px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${
                          item.resolved
                            ? 'bg-[#173328] text-[#86efac] border border-[#4ade80]/30'
                            : 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#17100b]'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.resolved ? 'مراجَع' : 'تم'}</span>
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 5: REMOTE CONTROL (config/app + changelog) */}
        {activeTab === 'control' && snapshot && (
          <AdminControlTab
            config={snapshot.remoteConfig}
            changelog={snapshot.changelog}
            isDemo={snapshot.isDemo}
            onSaveConfig={handleSaveRemoteConfig}
          />
        )}

        {/* TAB 6: ADS OPPORTUNITIES & REVENUE ESTIMATOR */}
        {activeTab === 'ads' && snapshot && (
          <AdminAdsTab
            adEvents={snapshot.adEvents}
            adsConfig={snapshot.remoteConfig.ads}
            range={activeRange}
            onJumpToControl={() => handleSelectTab('control')}
          />
        )}
      </main>

      {/* Floating Scroll Up / Down Controls (safe above mobile bottom nav) */}
      <div
        aria-label="أزرار التنقل لأعلى وأسفل الصفحة"
        className="fixed left-3 bottom-20 md:bottom-6 z-40 flex flex-col gap-2"
      >
        <button
          type="button"
          data-testid="admin-scroll-up-btn"
          aria-label="طلوع لأعلى"
          title="طلوع لأعلى"
          disabled={!scrollBounds.canUp}
          onClick={() => handleScrollStep('up')}
          className={`w-11 h-11 rounded-xl border shadow-lg flex items-center justify-center transition-colors ${
            scrollBounds.canUp
              ? 'bg-[#27201b]/95 hover:bg-[#382d25] border-[#d49b38]/60 text-[#fde68a] cursor-pointer'
              : 'bg-[#1a1512]/70 border-white/10 text-[#6e5f50] cursor-not-allowed'
          }`}
        >
          <ArrowUp className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="admin-scroll-down-btn"
          aria-label="نزول لأسفل"
          title="نزول لأسفل"
          disabled={!scrollBounds.canDown}
          onClick={() => handleScrollStep('down')}
          className={`w-11 h-11 rounded-xl border shadow-lg flex items-center justify-center transition-colors ${
            scrollBounds.canDown
              ? 'bg-[#d49b38] hover:bg-[#e5ad48] border-[#fde68a]/50 text-[#17100b] cursor-pointer'
              : 'bg-[#1a1512]/70 border-white/10 text-[#6e5f50] cursor-not-allowed'
          }`}
        >
          <ArrowDown className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile Bottom Tab Navigation (Thumb Zone — 6 compact tabs) */}
      <nav
        aria-label="التنقل السريع"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#181411]/95 backdrop-blur-md border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-6 h-16">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`mobile-tab-${tab.id}`}
                onClick={() => handleSelectTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 px-0.5 text-[10.5px] font-bold cursor-pointer ${
                  active ? 'text-[#fde68a]' : 'text-[#a9957a]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap truncate max-w-full">{tab.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

const KpiTile: React.FC<{
  label: string;
  value: string;
  sub?: string;
  accent?: string;
}> = ({ label, value, sub, accent = 'text-[#fff4de]' }) => (
  <div className="rounded-xl bg-[#1c1714] border border-white/10 p-3.5 space-y-1">
    <div className="text-xs text-[#cbb799] font-semibold">{label}</div>
    <div className={`text-xl sm:text-2xl font-extrabold tabular-nums ${accent}`}>{value}</div>
    {sub && <div className="text-[11px] text-[#a9957a] tabular-nums">{sub}</div>}
  </div>
);

const BreakdownCard: React.FC<{
  title: string;
  items: { key: string; label: string; count: number; percent: number }[];
}> = ({ title, items }) => (
  <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
    <h2 className="text-sm font-extrabold text-[#fff4de]">{title}</h2>
    {items.length === 0 ? (
      <p className="text-xs text-[#a9957a]">لا توجد بيانات في هذه الفترة.</p>
    ) : (
      <>
        <BreakdownDoughnutChart items={items} title={title} />
        <div className="divide-y divide-white/5 text-xs tabular-nums">
          {items.map((item) => (
            <div key={item.key} className="py-2 flex items-center justify-between gap-2">
              <span className="text-[#e7d6bd] font-semibold truncate">{item.label}</span>
              <span className="text-[#fde68a] font-bold whitespace-nowrap">
                {item.count.toLocaleString('ar-EG')} ({item.percent}%)
              </span>
            </div>
          ))}
        </div>
      </>
    )}
  </section>
);
