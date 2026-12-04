import type { PersistentGameState } from '../game/types';

export type AnalyticsPlatform = 'web' | 'pwa' | 'app';
export type AnalyticsDeviceType = 'mobile' | 'tablet' | 'desktop';
export type AnalyticsConsentStatus = 'accepted' | 'declined' | null;
export type FeedbackCategory = 'suggestion' | 'bug' | 'other';

export type FunnelStepKey =
  | 'tutorialCompleted'
  | 'firstUpgrade'
  | 'firstBranch'
  | 'chapter1'
  | 'chapter2'
  | 'chapter3'
  | 'chapter4'
  | 'chapter5';

export type FunnelMap = Partial<Record<FunnelStepKey, string>>;

export interface PlayerTelemetryDoc {
  uid: string;
  firstSeenDate: string; // YYYY-MM-DD
  lastSeenDate: string; // YYYY-MM-DD
  sessionsCount: number;
  totalPlaySeconds: number;
  activeDays: string[]; // unique sorted YYYY-MM-DD, max 60
  furthestChapter: number;
  playerLevel: number;
  appVersion: string;
  platform: AnalyticsPlatform;
  deviceType: AnalyticsDeviceType;
  language: string;
  timezone: string;
  funnel: FunnelMap;
}

export interface ErrorEventDoc {
  id: string;
  uid: string;
  hash: string;
  message: string;
  source: string;
  stack: string;
  appVersion: string;
  platform: AnalyticsPlatform;
  deviceType: AnalyticsDeviceType;
  resolved: boolean;
  createdDate: string; // YYYY-MM-DD
  createdAtMs: number;
}

export interface GroupedErrorItem {
  hash: string;
  message: string;
  source: string;
  sampleStack: string;
  count: number;
  unresolvedCount: number;
  resolved: boolean;
  lastSeenMs: number;
  versions: string[];
  platforms: AnalyticsPlatform[];
  docIds: string[];
}

export interface FeedbackItemDoc {
  id: string;
  uid: string;
  message: string;
  category: FeedbackCategory;
  appVersion: string;
  platform: AnalyticsPlatform;
  deviceType: AnalyticsDeviceType;
  furthestChapter: number;
  playerLevel: number;
  resolved: boolean;
  createdDate: string; // YYYY-MM-DD
  createdAtMs: number;
}

export interface DateRangeFilter {
  fromDate: string; // YYYY-MM-DD (inclusive) or '' for unbounded
  toDate: string; // YYYY-MM-DD (inclusive) or '' for unbounded
}

export interface RetentionResult {
  eligible: number;
  retained: number;
  rate: number; // 0..100 rounded to 1 decimal
}

export interface DailySeriesPoint {
  date: string; // YYYY-MM-DD
  activeUsers: number;
  newUsers: number;
}

export interface OverviewMetrics {
  totalPlayers: number;
  dau: number;
  wau: number;
  mau: number;
  newPlayers: number;
  retentionDay1: RetentionResult;
  retentionDay7: RetentionResult;
  avgSessionSeconds: number;
  totalPlaySeconds: number;
  dailySeries: DailySeriesPoint[];
}

export interface DistributionItem {
  key: string;
  label: string;
  count: number;
  percent: number;
}

export interface PlayerBreakdownMetrics {
  total: number;
  platforms: DistributionItem[];
  devices: DistributionItem[];
  versions: DistributionItem[];
}

export interface FunnelStepMetric {
  key: 'entered' | FunnelStepKey;
  label: string;
  count: number;
  percentOfTotal: number;
  stepConversionPercent: number;
  dropOffCount: number;
  dropOffPercent: number;
}

export interface FunnelMetrics {
  totalPlayers: number;
  steps: FunnelStepMetric[];
  biggestDropStep: FunnelStepMetric | null;
}

export interface QuotaEstimate {
  dailyReadLimit: number;
  dailyWriteLimit: number;
  sessionReads: number;
  estimatedRefreshReads: number;
  readPercentOfDailyLimit: number;
}

export const MAX_ACTIVE_DAYS = 60;

export const FUNNEL_STEPS_META: { key: FunnelStepKey; label: string }[] = [
  { key: 'tutorialCompleted', label: 'إنهاء التوتوريال' },
  { key: 'firstUpgrade', label: 'أول ترقية' },
  { key: 'firstBranch', label: 'فتح أول فرع' },
  { key: 'chapter1', label: 'إنهاء الفصل ١' },
  { key: 'chapter2', label: 'إنهاء الفصل ٢' },
  { key: 'chapter3', label: 'إنهاء الفصل ٣' },
  { key: 'chapter4', label: 'إنهاء الفصل ٤' },
  { key: 'chapter5', label: 'إنهاء الفصل ٥' },
];

export const PLATFORM_LABELS: Record<AnalyticsPlatform, string> = {
  web: 'متصفح (Web)',
  pwa: 'تطبيق ويب (PWA)',
  app: 'تطبيق أندرويد (APK)',
};

export const DEVICE_LABELS: Record<AnalyticsDeviceType, string> = {
  mobile: 'موبايل',
  tablet: 'تابلت',
  desktop: 'كمبيوتر',
};

export function toDateKey(input: number | Date = Date.now()): string {
  const d = input instanceof Date ? input : new Date(input);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKeyToUtcMs(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return Number.NaN;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const baseMs = parseDateKeyToUtcMs(dateKey);
  if (Number.isNaN(baseMs)) return dateKey;
  return toDateKey(baseMs + deltaDays * 86_400_000);
}

export function daysBetweenDateKeys(startKey: string, endKey: string): number {
  const a = parseDateKeyToUtcMs(startKey);
  const b = parseDateKeyToUtcMs(endKey);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

export function isDateKeyInRange(dateKey: string, range: DateRangeFilter): boolean {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  if (range.fromDate && dateKey < range.fromDate) return false;
  if (range.toDate && dateKey > range.toDate) return false;
  return true;
}

export function pruneActiveDays(
  existingDays: string[],
  todayKey: string,
  maxDays: number = MAX_ACTIVE_DAYS
): string[] {
  const valid = new Set<string>();
  for (const d of existingDays) {
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      valid.add(d);
    }
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(todayKey)) {
    valid.add(todayKey);
  }
  const sorted = Array.from(valid).sort();
  if (sorted.length <= maxDays) return sorted;
  return sorted.slice(sorted.length - maxDays);
}

export function mergeFunnelMilestones(
  existing: FunnelMap,
  achievedNow: Partial<Record<FunnelStepKey, boolean>>,
  todayKey: string
): FunnelMap {
  const next: FunnelMap = { ...existing };
  for (const step of FUNNEL_STEPS_META) {
    if (achievedNow[step.key] && !next[step.key]) {
      next[step.key] = todayKey;
    }
  }
  return next;
}

/**
 * Pure extraction of anonymous progress & funnel milestones from PersistentGameState.
 * Never mutates the game state or touches save format.
 */
export function extractProgressFromGameState(state: PersistentGameState): {
  furthestChapter: number;
  playerLevel: number;
  achievedFunnel: Partial<Record<FunnelStepKey, boolean>>;
} {
  const completedChapters = Array.isArray(state.story?.completedChapters)
    ? state.story.completedChapters
    : [];
  const furthestChapter = Math.max(
    1,
    Math.min(5, Math.max(state.story?.currentChapter ?? 1, ...completedChapters))
  );
  const playerLevel = Math.max(1, Math.floor(state.talents?.level ?? 1));

  const branches = state.branches ? Object.values(state.branches) : [];
  const unlockedBranchesCount = branches.filter((b) => b?.unlocked).length;
  const hasBranchUpgrade = branches.some(
    (b) =>
      (b?.nasbaUpgradeLevel ?? 0) > 0 ||
      (b?.tablesOwned ?? 0) > 2 ||
      Boolean(b?.hasSidewalkPermit) ||
      Boolean(b?.hasRooftopLounge) ||
      Boolean(b?.hasTv)
  );
  const hasStaffUpgrade =
    (state.staffLevels?.barista ?? 1) > 1 ||
    (state.staffLevels?.sabi ?? 1) > 1 ||
    (state.staffLevels?.floor_keeper ?? 0) > 0 ||
    (state.staffLevels?.shisha_master ?? 0) > 0;
  const unlockedMenuCount = state.unlockedMenuItems
    ? Object.values(state.unlockedMenuItems).filter(Boolean).length
    : 0;

  const hasFirstUpgrade = hasBranchUpgrade || hasStaffUpgrade || unlockedMenuCount > 2;

  return {
    furthestChapter,
    playerLevel,
    achievedFunnel: {
      tutorialCompleted: Boolean(state.tutorial?.completed),
      firstUpgrade: hasFirstUpgrade,
      firstBranch: unlockedBranchesCount > 1,
      chapter1: completedChapters.includes(1),
      chapter2: completedChapters.includes(2),
      chapter3: completedChapters.includes(3),
      chapter4: completedChapters.includes(4),
      chapter5: completedChapters.includes(5),
    },
  };
}

/**
 * Deterministic fast FNV-1a 32-bit hash for grouping identical JS errors without PII.
 */
export function hashErrorSignature(message: string, source: string = '', line: number = 0): string {
  const cleanMsg = message.trim().slice(0, 180).replace(/\d+/g, '#');
  const cleanSrc = source
    .trim()
    .replace(/^https?:\/\/[^/]+/i, '')
    .slice(0, 120);
  const payload = `${cleanMsg}|${cleanSrc}|${Math.max(0, Math.floor(line))}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `err_${(h >>> 0).toString(16).padStart(8, '0')}`;
}

export function detectPlatform(env?: {
  isCapacitorNative?: boolean;
  isStandaloneDisplay?: boolean;
}): AnalyticsPlatform {
  if (env) {
    if (env.isCapacitorNative) return 'app';
    if (env.isStandaloneDisplay) return 'pwa';
    return 'web';
  }
  if (typeof window === 'undefined') return 'web';
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return 'app';
  const standalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  if (standalone) return 'pwa';
  return 'web';
}

export function detectDeviceType(userAgent?: string, screenWidth?: number): AnalyticsDeviceType {
  const ua = (
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  ).toLowerCase();
  const width =
    screenWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1280);

  if (/ipad|tablet|playbook|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) {
    return 'tablet';
  }
  if (/iphone|ipod|android.*mobile|windows phone|blackberry|mobi/i.test(ua) || width < 768) {
    return 'mobile';
  }
  if (width >= 768 && width < 1024 && /touch|android|ios/i.test(ua)) {
    return 'tablet';
  }
  return 'desktop';
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function filterUsersByRange(
  users: PlayerTelemetryDoc[],
  range: DateRangeFilter
): PlayerTelemetryDoc[] {
  if (!range.fromDate && !range.toDate) return users;
  return users.filter((u) => {
    if (isDateKeyInRange(u.firstSeenDate, range) || isDateKeyInRange(u.lastSeenDate, range)) {
      return true;
    }
    return u.activeDays.some((d) => isDateKeyInRange(d, range));
  });
}

export function computeRetentionForDay(
  users: PlayerTelemetryDoc[],
  targetDayOffset: number,
  referenceDateKey: string,
  range?: DateRangeFilter
): RetentionResult {
  const cohortUsers = users.filter((u) => {
    if (!u.firstSeenDate || !/^\d{4}-\d{2}-\d{2}$/.test(u.firstSeenDate)) return false;
    if (range && (range.fromDate || range.toDate)) {
      if (!isDateKeyInRange(u.firstSeenDate, range)) return false;
    }
    const ageDays = daysBetweenDateKeys(u.firstSeenDate, referenceDateKey);
    return ageDays >= targetDayOffset;
  });

  if (cohortUsers.length === 0) {
    return { eligible: 0, retained: 0, rate: 0 };
  }

  let retained = 0;
  for (const user of cohortUsers) {
    const targetDate = addDaysToDateKey(user.firstSeenDate, targetDayOffset);
    if (user.activeDays.includes(targetDate)) {
      retained += 1;
    }
  }

  return {
    eligible: cohortUsers.length,
    retained,
    rate: round1((retained / cohortUsers.length) * 100),
  };
}

export function computeOverviewMetrics(
  allUsers: PlayerTelemetryDoc[],
  range: DateRangeFilter,
  referenceDateKey: string = toDateKey(),
  serverTotalCount?: number
): OverviewMetrics {
  const anchorDate =
    range.toDate && range.toDate < referenceDateKey ? range.toDate : referenceDateKey;
  const wauStart = addDaysToDateKey(anchorDate, -6);
  const mauStart = addDaysToDateKey(anchorDate, -29);

  let dau = 0;
  let wau = 0;
  let mau = 0;

  for (const user of allUsers) {
    const days = user.activeDays.length > 0 ? user.activeDays : [user.lastSeenDate];
    let hasDay = false;
    let hasWeek = false;
    let hasMonth = false;
    for (const d of days) {
      if (d === anchorDate) hasDay = true;
      if (d >= wauStart && d <= anchorDate) hasWeek = true;
      if (d >= mauStart && d <= anchorDate) hasMonth = true;
    }
    if (hasDay) dau += 1;
    if (hasWeek) wau += 1;
    if (hasMonth) mau += 1;
  }

  const scopedUsers = filterUsersByRange(allUsers, range);
  const newPlayers = allUsers.filter((u) =>
    range.fromDate || range.toDate ? isDateKeyInRange(u.firstSeenDate, range) : true
  ).length;

  const totalSessions = scopedUsers.reduce((acc, u) => acc + Math.max(1, u.sessionsCount || 0), 0);
  const totalPlaySeconds = scopedUsers.reduce(
    (acc, u) => acc + Math.max(0, u.totalPlaySeconds || 0),
    0
  );
  const avgSessionSeconds = totalSessions > 0 ? Math.round(totalPlaySeconds / totalSessions) : 0;

  const retentionDay1 = computeRetentionForDay(allUsers, 1, anchorDate, range);
  const retentionDay7 = computeRetentionForDay(allUsers, 7, anchorDate, range);

  // Build continuous daily series over the requested range (capped to 60 days for clean charts)
  const seriesEnd = anchorDate;
  const defaultStart = addDaysToDateKey(seriesEnd, -13);
  const requestedStart = range.fromDate || defaultStart;
  const span = Math.max(0, Math.min(59, daysBetweenDateKeys(requestedStart, seriesEnd)));
  const effectiveStart = addDaysToDateKey(seriesEnd, -span);

  const activeByDate = new Map<string, number>();
  const newByDate = new Map<string, number>();

  for (const user of allUsers) {
    if (user.firstSeenDate >= effectiveStart && user.firstSeenDate <= seriesEnd) {
      newByDate.set(user.firstSeenDate, (newByDate.get(user.firstSeenDate) ?? 0) + 1);
    }
    const seen = new Set(user.activeDays.length > 0 ? user.activeDays : [user.lastSeenDate]);
    for (const day of seen) {
      if (day >= effectiveStart && day <= seriesEnd) {
        activeByDate.set(day, (activeByDate.get(day) ?? 0) + 1);
      }
    }
  }

  const dailySeries: DailySeriesPoint[] = [];
  for (let offset = 0; offset <= span; offset++) {
    const date = addDaysToDateKey(effectiveStart, offset);
    dailySeries.push({
      date,
      activeUsers: activeByDate.get(date) ?? 0,
      newUsers: newByDate.get(date) ?? 0,
    });
  }

  return {
    totalPlayers: typeof serverTotalCount === 'number' ? serverTotalCount : allUsers.length,
    dau,
    wau,
    mau,
    newPlayers,
    retentionDay1,
    retentionDay7,
    avgSessionSeconds,
    totalPlaySeconds,
    dailySeries,
  };
}

function buildDistribution(
  counts: Map<string, number>,
  total: number,
  labelLookup?: Record<string, string>
): DistributionItem[] {
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key, count]) => ({
      key,
      label: labelLookup?.[key] ?? key,
      count,
      percent: total > 0 ? round1((count / total) * 100) : 0,
    }));
}

export function computePlayerBreakdown(
  users: PlayerTelemetryDoc[],
  range: DateRangeFilter
): PlayerBreakdownMetrics {
  const scoped = filterUsersByRange(users, range);
  const platformCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  const versionCounts = new Map<string, number>();

  for (const u of scoped) {
    const p = u.platform || 'web';
    const d = u.deviceType || 'mobile';
    const v = u.appVersion || 'unknown';
    platformCounts.set(p, (platformCounts.get(p) ?? 0) + 1);
    deviceCounts.set(d, (deviceCounts.get(d) ?? 0) + 1);
    versionCounts.set(v, (versionCounts.get(v) ?? 0) + 1);
  }

  return {
    total: scoped.length,
    platforms: buildDistribution(platformCounts, scoped.length, PLATFORM_LABELS),
    devices: buildDistribution(deviceCounts, scoped.length, DEVICE_LABELS),
    versions: buildDistribution(versionCounts, scoped.length),
  };
}

export function computeFunnelMetrics(
  users: PlayerTelemetryDoc[],
  range: DateRangeFilter
): FunnelMetrics {
  const scoped = filterUsersByRange(users, range);
  const total = scoped.length;

  const steps: FunnelStepMetric[] = [
    {
      key: 'entered',
      label: 'دخول اللعبة',
      count: total,
      percentOfTotal: total > 0 ? 100 : 0,
      stepConversionPercent: total > 0 ? 100 : 0,
      dropOffCount: 0,
      dropOffPercent: 0,
    },
  ];

  let prevCount = total;
  let biggestDropStep: FunnelStepMetric | null = null;

  for (const meta of FUNNEL_STEPS_META) {
    const reached = scoped.filter((u) => Boolean(u.funnel?.[meta.key])).length;
    const percentOfTotal = total > 0 ? round1((reached / total) * 100) : 0;
    const stepConversionPercent =
      prevCount > 0 ? round1((reached / prevCount) * 100) : 0;
    const dropOffCount = Math.max(0, prevCount - reached);
    const dropOffPercent =
      prevCount > 0 ? round1((dropOffCount / prevCount) * 100) : 0;

    const stepMetric: FunnelStepMetric = {
      key: meta.key,
      label: meta.label,
      count: reached,
      percentOfTotal,
      stepConversionPercent,
      dropOffCount,
      dropOffPercent,
    };

    steps.push(stepMetric);

    if (
      dropOffCount > 0 &&
      (!biggestDropStep || dropOffCount > biggestDropStep.dropOffCount)
    ) {
      biggestDropStep = stepMetric;
    }

    prevCount = reached;
  }

  return {
    totalPlayers: total,
    steps,
    biggestDropStep,
  };
}

export function groupErrorsByHash(
  errors: ErrorEventDoc[],
  range?: DateRangeFilter
): GroupedErrorItem[] {
  const filtered =
    range && (range.fromDate || range.toDate)
      ? errors.filter((e) => isDateKeyInRange(e.createdDate, range))
      : errors;

  const map = new Map<
    string,
    {
      hash: string;
      message: string;
      source: string;
      sampleStack: string;
      count: number;
      unresolvedCount: number;
      lastSeenMs: number;
      versions: Set<string>;
      platforms: Set<AnalyticsPlatform>;
      docIds: string[];
    }
  >();

  for (const err of filtered) {
    const existing = map.get(err.hash);
    if (!existing) {
      map.set(err.hash, {
        hash: err.hash,
        message: err.message,
        source: err.source,
        sampleStack: err.stack,
        count: 1,
        unresolvedCount: err.resolved ? 0 : 1,
        lastSeenMs: err.createdAtMs,
        versions: new Set([err.appVersion]),
        platforms: new Set([err.platform]),
        docIds: [err.id],
      });
    } else {
      existing.count += 1;
      if (!err.resolved) existing.unresolvedCount += 1;
      if (err.createdAtMs > existing.lastSeenMs) {
        existing.lastSeenMs = err.createdAtMs;
        existing.message = err.message;
        existing.sampleStack = err.stack || existing.sampleStack;
      }
      existing.versions.add(err.appVersion);
      existing.platforms.add(err.platform);
      existing.docIds.push(err.id);
    }
  }

  return Array.from(map.values())
    .map((g) => ({
      hash: g.hash,
      message: g.message,
      source: g.source,
      sampleStack: g.sampleStack,
      count: g.count,
      unresolvedCount: g.unresolvedCount,
      resolved: g.unresolvedCount === 0,
      lastSeenMs: g.lastSeenMs,
      versions: Array.from(g.versions),
      platforms: Array.from(g.platforms),
      docIds: g.docIds,
    }))
    .sort((a, b) => b.count - a.count || b.lastSeenMs - a.lastSeenMs);
}

export function filterFeedbackByRange(
  items: FeedbackItemDoc[],
  range: DateRangeFilter
): FeedbackItemDoc[] {
  const filtered =
    range.fromDate || range.toDate
      ? items.filter((item) => isDateKeyInRange(item.createdDate, range))
      : items;
  return [...filtered].sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function computeQuotaEstimate(
  sessionReads: number,
  sampledDocsCount: number
): QuotaEstimate {
  const dailyReadLimit = 50_000;
  const dailyWriteLimit = 20_000;
  const estimatedRefreshReads = Math.max(4, sampledDocsCount + 4);
  const readPercentOfDailyLimit = round1(
    Math.min(100, (sessionReads / dailyReadLimit) * 100)
  );
  return {
    dailyReadLimit,
    dailyWriteLimit,
    sessionReads,
    estimatedRefreshReads,
    readPercentOfDailyLimit,
  };
}

export function formatDurationAr(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours.toLocaleString('ar-EG')} س ${minutes.toLocaleString('ar-EG')} د`;
  }
  if (minutes > 0) {
    return `${minutes.toLocaleString('ar-EG')} د ${seconds.toLocaleString('ar-EG')} ث`;
  }
  return `${seconds.toLocaleString('ar-EG')} ث`;
}
