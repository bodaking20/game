import { APP_VERSION } from '../firebaseConfig';
import type {
  AnalyticsDeviceType,
  AnalyticsPlatform,
  DateRangeFilter,
} from './metrics';

function isDateWithinRange(dateKey: string, range: DateRangeFilter): boolean {
  if (!dateKey) return false;
  if (range.fromDate && dateKey < range.fromDate) return false;
  if (range.toDate && dateKey > range.toDate) return false;
  return true;
}

export type RewardedAdOpportunityPlacement =
  | 'double_offline_earnings'
  | 'instant_restock'
  | 'speedup_research';

export const REWARDED_AD_PLACEMENTS: RewardedAdOpportunityPlacement[] = [
  'double_offline_earnings',
  'instant_restock',
  'speedup_research',
];

export const REWARDED_AD_PLACEMENT_LABELS: Record<RewardedAdOpportunityPlacement, string> = {
  double_offline_earnings: 'مضاعفة أرباح الأوفلاين',
  instant_restock: 'تموين فوري للمخزن',
  speedup_research: 'تسريع البحث',
};

export interface RemoteMaintenanceConfig {
  enabled: boolean;
  message: string;
}

export interface RemoteAnnouncementConfig {
  id: string;
  title: string;
  body: string;
  expiresAt: string; // ISO date or datetime string (e.g. "2026-12-31T23:59") or empty
}

export interface RemoteAdsConfig {
  enabled: boolean;
  dailyCap: number;
}

export interface RemoteFeatureFlags {
  buildModeEnabled: boolean;
  inventoryEnabled: boolean;
  researchEnabled: boolean;
  storyboardEnabled: boolean;
  celebritiesEnabled: boolean;
}

export interface RemoteAppConfig {
  latestVersion: string;
  minVersion: string;
  updateMessage: string;
  updateUrl: string;
  maintenance: RemoteMaintenanceConfig;
  announcement: RemoteAnnouncementConfig;
  ads: RemoteAdsConfig;
  featureFlags: RemoteFeatureFlags;
  updatedAtMs?: number;
  updatedBy?: string;
}

export interface ConfigChangelogEntry {
  id: string;
  adminUid: string;
  adminEmail: string;
  summary: string;
  changes: string[];
  createdDate: string;
  createdAtMs: number;
}

export type AdEventType = 'opportunity' | 'rewarded_complete';

export interface AdEventDoc {
  id: string;
  uid: string;
  type: AdEventType;
  placement: RewardedAdOpportunityPlacement;
  adsEnabledAtTime: boolean;
  appVersion: string;
  platform: AnalyticsPlatform;
  deviceType: AnalyticsDeviceType;
  createdDate: string;
  createdAtMs: number;
}

export interface EvaluatedRemoteConfig {
  maintenanceActive: boolean;
  maintenanceMessage: string;
  forceUpdate: boolean;
  optionalUpdate: boolean;
  latestVersion: string;
  minVersion: string;
  updateMessage: string;
  safeUpdateUrl: string;
  activeAnnouncement: RemoteAnnouncementConfig | null;
}

export interface DailyAdCapCheck {
  allowed: boolean;
  remainingToday: number;
  dailyCap: number;
  reason: string | null;
}

export interface PlacementAdMetrics {
  placement: RewardedAdOpportunityPlacement;
  label: string;
  opportunities: number;
  completions: number;
  optInRatePercent: number;
}

export interface AdAnalyticsSummary {
  totalOpportunities: number;
  totalCompletions: number;
  actualOptInRatePercent: number;
  byPlacement: PlacementAdMetrics[];
  dailyOpportunities: { date: string; opportunities: number; completions: number }[];
  estimatedImpressionsFromOpportunities: number;
  estimatedRevenueFromOpportunitiesUsd: number;
  estimatedRevenueFromCompletionsUsd: number;
  estimatedMonthlyUsd: number;
  estimatedMonthlyEgp: number;
  activeDaysCount: number;
}

export const FEATURE_FLAG_LABELS: Record<keyof RemoteFeatureFlags, string> = {
  buildModeEnabled: 'وضع البناء والتصميم',
  inventoryEnabled: 'المخزون والموردين',
  researchEnabled: 'شجرة الأبحاث والتطوير',
  storyboardEnabled: 'الستوري بورد والقصة',
  celebritiesEnabled: 'زيارات المشاهير',
};

export const DEFAULT_REMOTE_CONFIG: RemoteAppConfig = {
  latestVersion: APP_VERSION,
  minVersion: '1.0.0',
  updateMessage: 'فيه تحديث جديد جاهز لقهوة المعلم فيه تحسينات ومزايا جديدة!',
  updateUrl: 'https://bodaking20.github.io/game/',
  maintenance: {
    enabled: false,
    message: 'القهوة في صيانة سريعة عشان نجهّزلك شغل أنضف — هنرجع خلال دقايق يا معلم!',
  },
  announcement: {
    id: '',
    title: '',
    body: '',
    expiresAt: '',
  },
  ads: {
    enabled: false,
    dailyCap: 5,
  },
  featureFlags: {
    buildModeEnabled: true,
    inventoryEnabled: true,
    researchEnabled: true,
    storyboardEnabled: true,
    celebritiesEnabled: true,
  },
};

/**
 * Validates that an update URL uses HTTPS only (or is empty) to prevent javascript: / data: injection.
 */
export function isSafeUpdateUrl(url: string): boolean {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return true;
  if (trimmed.length > 300) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeSemver(version: unknown, fallback: string): string {
  if (typeof version !== 'string') return fallback;
  const trimmed = version.trim();
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

/**
 * Compares two semantic version strings (major.minor.patch).
 * Returns -1 if a < b, 0 if equal, 1 if a > b.
 */
export function compareSemver(a: string, b: string): -1 | 0 | 1 {
  const parse = (v: string): [number, number, number] => {
    const clean = String(v || '0.0.0')
      .trim()
      .replace(/^v/i, '')
      .split('-')[0];
    const parts = clean.split('.').map((p) => {
      const n = parseInt(p, 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
  };

  const [aMaj, aMin, aPat] = parse(a);
  const [bMaj, bMin, bPat] = parse(b);

  if (aMaj !== bMaj) return aMaj < bMaj ? -1 : 1;
  if (aMin !== bMin) return aMin < bMin ? -1 : 1;
  if (aPat !== bPat) return aPat < bPat ? -1 : 1;
  return 0;
}

/**
 * Safely merges raw/partial remote document data with DEFAULT_REMOTE_CONFIG.
 */
export function normalizeRemoteConfig(raw: unknown): RemoteAppConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const maint =
    obj.maintenance && typeof obj.maintenance === 'object'
      ? (obj.maintenance as Record<string, unknown>)
      : {};
  const ann =
    obj.announcement && typeof obj.announcement === 'object'
      ? (obj.announcement as Record<string, unknown>)
      : {};
  const ads =
    obj.ads && typeof obj.ads === 'object' ? (obj.ads as Record<string, unknown>) : {};
  const flags =
    obj.featureFlags && typeof obj.featureFlags === 'object'
      ? (obj.featureFlags as Record<string, unknown>)
      : {};

  const rawUrl = typeof obj.updateUrl === 'string' ? obj.updateUrl.trim() : DEFAULT_REMOTE_CONFIG.updateUrl;
  const safeUrl = isSafeUpdateUrl(rawUrl) ? rawUrl : '';

  const rawCap = typeof ads.dailyCap === 'number' && Number.isFinite(ads.dailyCap)
    ? Math.max(0, Math.min(30, Math.floor(ads.dailyCap)))
    : DEFAULT_REMOTE_CONFIG.ads.dailyCap;

  return {
    latestVersion: sanitizeSemver(obj.latestVersion, DEFAULT_REMOTE_CONFIG.latestVersion),
    minVersion: sanitizeSemver(obj.minVersion, DEFAULT_REMOTE_CONFIG.minVersion),
    updateMessage:
      typeof obj.updateMessage === 'string'
        ? obj.updateMessage.trim().slice(0, 300)
        : DEFAULT_REMOTE_CONFIG.updateMessage,
    updateUrl: safeUrl,
    maintenance: {
      enabled: Boolean(maint.enabled),
      message:
        typeof maint.message === 'string' && maint.message.trim().length > 0
          ? maint.message.trim().slice(0, 400)
          : DEFAULT_REMOTE_CONFIG.maintenance.message,
    },
    announcement: {
      id: typeof ann.id === 'string' ? ann.id.trim().slice(0, 64) : '',
      title: typeof ann.title === 'string' ? ann.title.trim().slice(0, 120) : '',
      body: typeof ann.body === 'string' ? ann.body.trim().slice(0, 500) : '',
      expiresAt: typeof ann.expiresAt === 'string' ? ann.expiresAt.trim().slice(0, 40) : '',
    },
    ads: {
      enabled: Boolean(ads.enabled),
      dailyCap: rawCap,
    },
    featureFlags: {
      buildModeEnabled:
        typeof flags.buildModeEnabled === 'boolean'
          ? flags.buildModeEnabled
          : DEFAULT_REMOTE_CONFIG.featureFlags.buildModeEnabled,
      inventoryEnabled:
        typeof flags.inventoryEnabled === 'boolean'
          ? flags.inventoryEnabled
          : DEFAULT_REMOTE_CONFIG.featureFlags.inventoryEnabled,
      researchEnabled:
        typeof flags.researchEnabled === 'boolean'
          ? flags.researchEnabled
          : DEFAULT_REMOTE_CONFIG.featureFlags.researchEnabled,
      storyboardEnabled:
        typeof flags.storyboardEnabled === 'boolean'
          ? flags.storyboardEnabled
          : DEFAULT_REMOTE_CONFIG.featureFlags.storyboardEnabled,
      celebritiesEnabled:
        typeof flags.celebritiesEnabled === 'boolean'
          ? flags.celebritiesEnabled
          : DEFAULT_REMOTE_CONFIG.featureFlags.celebritiesEnabled,
    },
    updatedAtMs: typeof obj.updatedAtMs === 'number' ? obj.updatedAtMs : undefined,
    updatedBy: typeof obj.updatedBy === 'string' ? obj.updatedBy : undefined,
  };
}

/**
 * Evaluates remote config against the player's current app version, seen announcement IDs, and current time.
 */
export function evaluateRemoteConfig(
  config: RemoteAppConfig,
  currentVersion: string,
  seenAnnouncementIds: readonly string[],
  nowMs: number = Date.now()
): EvaluatedRemoteConfig {
  const forceUpdate = compareSemver(currentVersion, config.minVersion) < 0;
  const optionalUpdate = !forceUpdate && compareSemver(currentVersion, config.latestVersion) < 0;
  const safeUpdateUrl = isSafeUpdateUrl(config.updateUrl) ? config.updateUrl.trim() : '';

  let activeAnnouncement: RemoteAnnouncementConfig | null = null;
  const ann = config.announcement;
  if (ann.id.trim() && (ann.title.trim() || ann.body.trim())) {
    const alreadySeen = seenAnnouncementIds.includes(ann.id.trim());
    let expired = false;
    if (ann.expiresAt.trim()) {
      const expStr = ann.expiresAt.trim();
      const parsedMs = /^\d{4}-\d{2}-\d{2}$/.test(expStr)
        ? Date.parse(`${expStr}T23:59:59.999Z`)
        : Date.parse(expStr);
      if (!Number.isNaN(parsedMs) && nowMs > parsedMs) {
        expired = true;
      }
    }
    if (!alreadySeen && !expired) {
      activeAnnouncement = ann;
    }
  }

  return {
    maintenanceActive: Boolean(config.maintenance.enabled),
    maintenanceMessage: config.maintenance.message || DEFAULT_REMOTE_CONFIG.maintenance.message,
    forceUpdate,
    optionalUpdate,
    latestVersion: config.latestVersion,
    minVersion: config.minVersion,
    updateMessage: config.updateMessage || DEFAULT_REMOTE_CONFIG.updateMessage,
    safeUpdateUrl,
    activeAnnouncement,
  };
}

/**
 * Checks whether rewarded ads are enabled remotely and under the daily cap.
 */
export function checkDailyAdCap(
  watchedToday: number,
  adsConfig: RemoteAdsConfig
): DailyAdCapCheck {
  const cap = Math.max(0, Math.floor(adsConfig.dailyCap));
  const safeWatched = Math.max(0, Math.floor(watchedToday));

  if (!adsConfig.enabled) {
    return {
      allowed: false,
      remainingToday: 0,
      dailyCap: cap,
      reason: 'الإعلانات مقفولة حالياً من إعدادات اللعبة.',
    };
  }

  const remainingToday = Math.max(0, cap - safeWatched);
  if (remainingToday <= 0) {
    return {
      allowed: false,
      remainingToday: 0,
      dailyCap: cap,
      reason: `وصلت للحد اليومي (${cap} إعلانات في اليوم) — نكمل بكرة يا معلم!`,
    };
  }

  return {
    allowed: true,
    remainingToday,
    dailyCap: cap,
    reason: null,
  };
}

/**
 * Generates an Arabic human-readable diff between previous and next RemoteAppConfig
 * for both the confirmation dialog and immutable changelog.
 */
export function computeConfigDiffSummary(
  prev: RemoteAppConfig,
  next: RemoteAppConfig
): string[] {
  const changes: string[] = [];

  if (prev.latestVersion !== next.latestVersion) {
    changes.push(`تغيير آخر نسخة من ${prev.latestVersion} إلى ${next.latestVersion}`);
  }
  if (prev.minVersion !== next.minVersion) {
    changes.push(`تغيير الحد الأدنى للنسخة من ${prev.minVersion} إلى ${next.minVersion}`);
  }
  if (prev.updateMessage !== next.updateMessage) {
    changes.push('تحديث رسالة التحديث');
  }
  if (prev.updateUrl !== next.updateUrl) {
    changes.push('تحديث رابط التحديث');
  }
  if (prev.maintenance.enabled !== next.maintenance.enabled) {
    changes.push(next.maintenance.enabled ? 'تفعيل وضع الصيانة (إيقاف اللعب مؤقتاً)' : 'إيقاف وضع الصيانة');
  } else if (prev.maintenance.message !== next.maintenance.message) {
    changes.push('تعديل رسالة الصيانة');
  }

  if (
    prev.announcement.id !== next.announcement.id ||
    prev.announcement.title !== next.announcement.title ||
    prev.announcement.body !== next.announcement.body ||
    prev.announcement.expiresAt !== next.announcement.expiresAt
  ) {
    if (!next.announcement.id) {
      changes.push('مسح الإعلان الداخلي النشط');
    } else if (prev.announcement.id !== next.announcement.id) {
      changes.push(`نشر إعلان جديد (${next.announcement.id}): «${next.announcement.title || 'بدون عنوان'}»`);
    } else {
      changes.push(`تعديل الإعلان (${next.announcement.id})`);
    }
  }

  if (prev.ads.enabled !== next.ads.enabled) {
    changes.push(next.ads.enabled ? 'تفعيل الإعلانات الاختيارية (Rewarded Ads)' : 'إيقاف الإعلانات الاختيارية');
  }
  if (prev.ads.dailyCap !== next.ads.dailyCap) {
    changes.push(`تغيير الحد اليومي للإعلانات من ${prev.ads.dailyCap} إلى ${next.ads.dailyCap}`);
  }

  (Object.keys(FEATURE_FLAG_LABELS) as (keyof RemoteFeatureFlags)[]).forEach((key) => {
    if (prev.featureFlags[key] !== next.featureFlags[key]) {
      changes.push(
        `${next.featureFlags[key] ? 'تفعيل' : 'إيقاف'} ميزة «${FEATURE_FLAG_LABELS[key]}»`
      );
    }
  });

  return changes;
}

/**
 * Computes Ad Opportunities, Completions, per-placement breakdown, and eCPM revenue estimates.
 */
export function computeAdAnalytics(
  events: readonly AdEventDoc[],
  range: DateRangeFilter,
  ecpmUsd: number,
  assumedOptInPercent: number = 35,
  usdToEgpRate: number = 50
): AdAnalyticsSummary {
  const safeEcpm = Number.isFinite(ecpmUsd) && ecpmUsd >= 0 ? ecpmUsd : 0;
  const safeOptIn = Number.isFinite(assumedOptInPercent)
    ? Math.max(0, Math.min(100, assumedOptInPercent))
    : 35;

  const filtered = events.filter((ev) => isDateWithinRange(ev.createdDate, range));

  let totalOpportunities = 0;
  let totalCompletions = 0;

  const placementCounts: Record<
    RewardedAdOpportunityPlacement,
    { opportunities: number; completions: number }
  > = {
    double_offline_earnings: { opportunities: 0, completions: 0 },
    instant_restock: { opportunities: 0, completions: 0 },
    speedup_research: { opportunities: 0, completions: 0 },
  };

  const dailyMap = new Map<string, { opportunities: number; completions: number }>();

  for (const ev of filtered) {
    const pBucket = placementCounts[ev.placement];
    const dayBucket = dailyMap.get(ev.createdDate) ?? { opportunities: 0, completions: 0 };
    if (ev.type === 'opportunity') {
      totalOpportunities += 1;
      if (pBucket) pBucket.opportunities += 1;
      dayBucket.opportunities += 1;
    } else if (ev.type === 'rewarded_complete') {
      totalCompletions += 1;
      if (pBucket) pBucket.completions += 1;
      dayBucket.completions += 1;
    }
    dailyMap.set(ev.createdDate, dayBucket);
  }

  const byPlacement: PlacementAdMetrics[] = REWARDED_AD_PLACEMENTS.map((placement) => {
    const bucket = placementCounts[placement];
    return {
      placement,
      label: REWARDED_AD_PLACEMENT_LABELS[placement],
      opportunities: bucket.opportunities,
      completions: bucket.completions,
      optInRatePercent:
        bucket.opportunities > 0
          ? Math.round((bucket.completions / bucket.opportunities) * 100)
          : 0,
    };
  });

  const dailyOpportunities = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date,
      opportunities: val.opportunities,
      completions: val.completions,
    }));

  const actualOptInRatePercent =
    totalOpportunities > 0 ? Math.round((totalCompletions / totalOpportunities) * 100) : 0;

  const estimatedImpressionsFromOpportunities = Math.round(
    totalOpportunities * (safeOptIn / 100)
  );
  const estimatedRevenueFromOpportunitiesUsd =
    Math.round(((estimatedImpressionsFromOpportunities / 1000) * safeEcpm) * 100) / 100;
  const estimatedRevenueFromCompletionsUsd =
    Math.round(((totalCompletions / 1000) * safeEcpm) * 100) / 100;

  const activeDaysCount = Math.max(1, dailyOpportunities.length);
  const dailyAvgImpressions = estimatedImpressionsFromOpportunities / activeDaysCount;
  const estimatedMonthlyUsd =
    Math.round((((dailyAvgImpressions * 30) / 1000) * safeEcpm) * 100) / 100;
  const estimatedMonthlyEgp = Math.round(estimatedMonthlyUsd * usdToEgpRate);

  return {
    totalOpportunities,
    totalCompletions,
    actualOptInRatePercent,
    byPlacement,
    dailyOpportunities,
    estimatedImpressionsFromOpportunities,
    estimatedRevenueFromOpportunitiesUsd,
    estimatedRevenueFromCompletionsUsd,
    estimatedMonthlyUsd,
    estimatedMonthlyEgp,
    activeDaysCount: dailyOpportunities.length,
  };
}
