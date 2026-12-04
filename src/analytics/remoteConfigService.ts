import { signInAnonymously } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { APP_VERSION, isFirebaseConfigured } from '../firebaseConfig';
import { getFirebaseServices } from './firebaseClient';
import { detectDeviceType, detectPlatform, toDateKey } from './metrics';
import {
  DEFAULT_REMOTE_CONFIG,
  normalizeRemoteConfig,
  type AdEventType,
  type RemoteAppConfig,
  type RewardedAdOpportunityPlacement,
} from './remoteConfig';
import { getAnalyticsConsent } from './telemetryService';

const REMOTE_CONFIG_CACHE_KEY = 'qahwet_remote_config_cache_v1';
const SEEN_ANNOUNCEMENTS_KEY = 'qahwet_seen_announcements_v1';
const DAILY_AD_WATCHES_KEY = 'qahwet_daily_ads_v1';

const POLL_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_AD_EVENTS_PER_SESSION = 30;
const OPPORTUNITY_COOLDOWN_MS = 45_000;

interface DailyAdRecord {
  date: string;
  count: number;
}

export function loadCachedRemoteConfig(): RemoteAppConfig {
  try {
    if (typeof window === 'undefined') return DEFAULT_REMOTE_CONFIG;
    const raw = window.localStorage.getItem(REMOTE_CONFIG_CACHE_KEY);
    if (!raw) return DEFAULT_REMOTE_CONFIG;
    return normalizeRemoteConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_REMOTE_CONFIG;
  }
}

function saveCachedRemoteConfig(cfg: RemoteAppConfig): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(REMOTE_CONFIG_CACHE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function getSeenAnnouncementIds(): string[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(SEEN_ANNOUNCEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(-40)
      : [];
  } catch {
    return [];
  }
}

export function markAnnouncementSeen(id: string): string[] {
  const trimmed = id.trim();
  if (!trimmed) return getSeenAnnouncementIds();
  const current = getSeenAnnouncementIds();
  if (current.includes(trimmed)) return current;
  const next = [...current, trimmed].slice(-40);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SEEN_ANNOUNCEMENTS_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore
  }
  return next;
}

export function getDailyAdsWatchedToday(nowMs: number = Date.now()): number {
  const today = toDateKey(nowMs);
  try {
    if (typeof window === 'undefined') return 0;
    const raw = window.localStorage.getItem(DAILY_AD_WATCHES_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Partial<DailyAdRecord>;
    if (parsed.date !== today) return 0;
    return typeof parsed.count === 'number' && Number.isFinite(parsed.count)
      ? Math.max(0, Math.floor(parsed.count))
      : 0;
  } catch {
    return 0;
  }
}

export function recordDailyAdWatch(nowMs: number = Date.now()): number {
  const today = toDateKey(nowMs);
  const nextCount = getDailyAdsWatchedToday(nowMs) + 1;
  try {
    if (typeof window !== 'undefined') {
      const rec: DailyAdRecord = { date: today, count: nextCount };
      window.localStorage.setItem(DAILY_AD_WATCHES_KEY, JSON.stringify(rec));
    }
  } catch {
    // Ignore
  }
  return nextCount;
}

type ConfigListener = (config: RemoteAppConfig) => void;

class RemoteConfigClientService {
  private currentConfig: RemoteAppConfig = loadCachedRemoteConfig();
  private listeners = new Set<ConfigListener>();
  private started = false;
  private pollTimer: number | null = null;
  private fetchInFlight = false;
  private adEventsSentThisSession = 0;
  private lastOpportunityByPlacement = new Map<RewardedAdOpportunityPlacement, number>();

  getConfig(): RemoteAppConfig {
    return this.currentConfig;
  }

  subscribe(listener: ConfigListener): () => void {
    this.listeners.add(listener);
    listener(this.currentConfig);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.currentConfig);
    }
  }

  start(): void {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;
    void this.fetchNow();
    this.pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void this.fetchNow();
      }
    }, POLL_INTERVAL_MS);
  }

  stop(): void {
    if (!this.started || typeof window === 'undefined') return;
    this.started = false;
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async fetchNow(): Promise<RemoteAppConfig> {
    if (!isFirebaseConfigured()) return this.currentConfig;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return this.currentConfig;
    if (this.fetchInFlight) return this.currentConfig;

    const services = getFirebaseServices();
    if (!services) return this.currentConfig;

    this.fetchInFlight = true;
    try {
      const snap = await getDoc(doc(services.db, 'config', 'app'));
      if (snap.exists()) {
        const normalized = normalizeRemoteConfig(snap.data());
        this.currentConfig = normalized;
        saveCachedRemoteConfig(normalized);
        this.notify();
      }
    } catch {
      // Quiet no-op if offline, unconfigured, or Firestore unavailable
    } finally {
      this.fetchInFlight = false;
    }
    return this.currentConfig;
  }

  /**
   * Logs an anonymous ad opportunity or rewarded ad completion event to Firestore (`ad_events`).
   * Opportunities are tracked even when ads.enabled === false so the admin can estimate potential revenue.
   * Respects player analytics consent and quietly no-ops when offline or Firebase is unconfigured.
   */
  async logAdEvent(
    type: AdEventType,
    placement: RewardedAdOpportunityPlacement
  ): Promise<void> {
    if (getAnalyticsConsent() !== 'accepted') return;
    if (!isFirebaseConfigured()) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (this.adEventsSentThisSession >= MAX_AD_EVENTS_PER_SESSION) return;

    const now = Date.now();
    if (type === 'opportunity') {
      const last = this.lastOpportunityByPlacement.get(placement) ?? 0;
      if (now - last < OPPORTUNITY_COOLDOWN_MS) return;
      this.lastOpportunityByPlacement.set(placement, now);
    }

    const services = getFirebaseServices();
    if (!services) return;

    try {
      let uid = services.auth.currentUser?.uid ?? null;
      if (!uid) {
        const cred = await signInAnonymously(services.auth);
        uid = cred.user.uid;
      }
      if (!uid) return;

      this.adEventsSentThisSession += 1;
      await addDoc(collection(services.db, 'ad_events'), {
        uid,
        type,
        placement,
        adsEnabledAtTime: Boolean(this.currentConfig.ads.enabled),
        appVersion: APP_VERSION.slice(0, 32),
        platform: detectPlatform(),
        deviceType: detectDeviceType(),
        createdDate: toDateKey(now),
        createdAt: serverTimestamp(),
      });
    } catch {
      // Never disturb gameplay on network/Firestore failures
    }
  }
}

export const remoteConfigService = new RemoteConfigClientService();
