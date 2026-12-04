import { signInAnonymously } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { APP_VERSION, isFirebaseConfigured } from '../firebaseConfig';
import type { PersistentGameState } from '../game/types';
import { getFirebaseServices } from './firebaseClient';
import {
  detectDeviceType,
  detectPlatform,
  extractProgressFromGameState,
  hashErrorSignature,
  mergeFunnelMilestones,
  pruneActiveDays,
  toDateKey,
  type AnalyticsConsentStatus,
  type FeedbackCategory,
  type FunnelMap,
} from './metrics';

const CONSENT_STORAGE_KEY = 'qahwet_analytics_consent_v1';
const META_STORAGE_KEY = 'qahwet_analytics_meta_v1';
const SYNC_INTERVAL_MS = 60_000;
const MAX_ERRORS_PER_SESSION = 8;

interface LocalAnalyticsMeta {
  firstSeenDate: string;
  sessionsCount: number;
  totalPlaySeconds: number;
  activeDays: string[];
  funnel: FunnelMap;
}

export function getAnalyticsConsent(): AnalyticsConsentStatus {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'accepted' || raw === 'declined') return raw;
    return null;
  } catch {
    return null;
  }
}

export function setAnalyticsConsent(status: 'accepted' | 'declined'): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(CONSENT_STORAGE_KEY, status);
  } catch {
    // Ignore restricted storage environments
  }
}

function loadLocalMeta(todayKey: string): LocalAnalyticsMeta {
  const fallback: LocalAnalyticsMeta = {
    firstSeenDate: todayKey,
    sessionsCount: 0,
    totalPlaySeconds: 0,
    activeDays: [todayKey],
    funnel: {},
  };
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalAnalyticsMeta>;
    return {
      firstSeenDate:
        typeof parsed.firstSeenDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.firstSeenDate)
          ? parsed.firstSeenDate
          : todayKey,
      sessionsCount:
        typeof parsed.sessionsCount === 'number' && Number.isFinite(parsed.sessionsCount)
          ? Math.max(0, Math.floor(parsed.sessionsCount))
          : 0,
      totalPlaySeconds:
        typeof parsed.totalPlaySeconds === 'number' && Number.isFinite(parsed.totalPlaySeconds)
          ? Math.max(0, Math.floor(parsed.totalPlaySeconds))
          : 0,
      activeDays: pruneActiveDays(Array.isArray(parsed.activeDays) ? parsed.activeDays : [], todayKey),
      funnel:
        parsed.funnel && typeof parsed.funnel === 'object' ? (parsed.funnel as FunnelMap) : {},
    };
  } catch {
    return fallback;
  }
}

function saveLocalMeta(meta: LocalAnalyticsMeta): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore restricted storage environments
  }
}

class GameTelemetryService {
  private started = false;
  private getStateFn: (() => PersistentGameState) | null = null;
  private anonymousUid: string | null = null;
  private remoteInitialized = false;
  private syncInFlight = false;
  private lastSyncAtMs = 0;
  private lastTickAtMs = Date.now();
  private sessionCounted = false;
  private intervalId: number | null = null;
  private errorCountThisSession = 0;
  private seenErrorHashes = new Set<string>();
  private errorListenersAttached = false;

  start(getState: () => PersistentGameState): void {
    this.getStateFn = getState;
    if (this.started) return;
    this.started = true;
    this.lastTickAtMs = Date.now();

    if (typeof window === 'undefined') return;

    this.attachErrorListeners();
    window.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pagehide', this.handlePageHide);
    window.addEventListener('beforeunload', this.handlePageHide);

    this.intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void this.syncNow(false);
      }
    }, SYNC_INTERVAL_MS);

    if (getAnalyticsConsent() === 'accepted') {
      void this.syncNow(true);
    }
  }

  stop(): void {
    if (!this.started || typeof window === 'undefined') return;
    this.started = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    window.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pagehide', this.handlePageHide);
    window.removeEventListener('beforeunload', this.handlePageHide);
    this.detachErrorListeners();
  }

  onConsentChanged(status: 'accepted' | 'declined'): void {
    setAnalyticsConsent(status);
    if (status === 'accepted') {
      this.lastTickAtMs = Date.now();
      void this.syncNow(true);
    }
  }

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      void this.syncNow(true);
    } else {
      this.lastTickAtMs = Date.now();
    }
  };

  private handlePageHide = (): void => {
    void this.syncNow(true);
  };

  private attachErrorListeners(): void {
    if (this.errorListenersAttached || typeof window === 'undefined') return;
    this.errorListenersAttached = true;
    window.addEventListener('error', this.handleWindowError);
    window.addEventListener('unhandledrejection', this.handleUnhandledRejection);
  }

  private detachErrorListeners(): void {
    if (!this.errorListenersAttached || typeof window === 'undefined') return;
    this.errorListenersAttached = false;
    window.removeEventListener('error', this.handleWindowError);
    window.removeEventListener('unhandledrejection', this.handleUnhandledRejection);
  }

  private handleWindowError = (event: ErrorEvent): void => {
    const msg = event.message || event.error?.message || 'Unknown script error';
    const source = event.filename || '';
    const line = event.lineno || 0;
    const stack = typeof event.error?.stack === 'string' ? event.error.stack : '';
    void this.reportError(msg, source, line, stack);
  };

  private handleUnhandledRejection = (event: PromiseRejectionEvent): void => {
    const reason = event.reason;
    const msg =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
          ? reason
          : 'Unhandled promise rejection';
    const stack = reason instanceof Error && typeof reason.stack === 'string' ? reason.stack : '';
    void this.reportError(msg, 'unhandledrejection', 0, stack);
  };

  private async ensureAnonymousUid(): Promise<string | null> {
    if (this.anonymousUid) return this.anonymousUid;
    const services = getFirebaseServices();
    if (!services) return null;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

    try {
      if (services.auth.currentUser) {
        this.anonymousUid = services.auth.currentUser.uid;
        return this.anonymousUid;
      }
      const cred = await signInAnonymously(services.auth);
      this.anonymousUid = cred.user.uid;
      return this.anonymousUid;
    } catch {
      return null;
    }
  }

  private accumulateElapsedSeconds(meta: LocalAnalyticsMeta): LocalAnalyticsMeta {
    const now = Date.now();
    const elapsedSec = Math.max(0, Math.min(180, Math.floor((now - this.lastTickAtMs) / 1000)));
    this.lastTickAtMs = now;
    const nextSessions = this.sessionCounted ? meta.sessionsCount : meta.sessionsCount + 1;
    this.sessionCounted = true;
    return {
      ...meta,
      sessionsCount: Math.max(1, nextSessions),
      totalPlaySeconds: meta.totalPlaySeconds + elapsedSec,
    };
  }

  async syncNow(force: boolean = false): Promise<void> {
    if (getAnalyticsConsent() !== 'accepted') return;
    if (!isFirebaseConfigured()) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    const now = Date.now();
    if (!force && now - this.lastSyncAtMs < SYNC_INTERVAL_MS - 1000) return;
    if (this.syncInFlight) return;

    const services = getFirebaseServices();
    const state = this.getStateFn?.();
    if (!services || !state) return;

    this.syncInFlight = true;
    try {
      const uid = await this.ensureAnonymousUid();
      if (!uid) return;

      const todayKey = toDateKey(now);
      let meta = this.accumulateElapsedSeconds(loadLocalMeta(todayKey));
      const progress = extractProgressFromGameState(state);

      meta = {
        ...meta,
        activeDays: pruneActiveDays(meta.activeDays, todayKey),
        funnel: mergeFunnelMilestones(meta.funnel, progress.achievedFunnel, todayKey),
      };

      const userDocRef = doc(services.db, 'users', uid);

      // On first remote sync in this session, check whether remote doc exists so we preserve
      // immutable firstSeenAt/firstSeenDate and monotonic totals across devices/clears.
      let docExists = this.remoteInitialized;
      if (!this.remoteInitialized) {
        try {
          const snap = await getDoc(userDocRef);
          if (snap.exists()) {
            docExists = true;
            const remote = snap.data();
            const remoteFirstDate =
              typeof remote.firstSeenDate === 'string' ? remote.firstSeenDate : meta.firstSeenDate;
            const remoteDays = Array.isArray(remote.activeDays)
              ? (remote.activeDays as string[])
              : [];
            const remoteFunnel =
              remote.funnel && typeof remote.funnel === 'object'
                ? (remote.funnel as FunnelMap)
                : {};
            meta = {
              firstSeenDate: remoteFirstDate,
              sessionsCount: Math.max(
                meta.sessionsCount,
                typeof remote.sessionsCount === 'number' ? remote.sessionsCount + 1 : 1
              ),
              totalPlaySeconds: Math.max(
                meta.totalPlaySeconds,
                typeof remote.totalPlaySeconds === 'number' ? remote.totalPlaySeconds : 0
              ),
              activeDays: pruneActiveDays([...remoteDays, ...meta.activeDays], todayKey),
              funnel: mergeFunnelMilestones(
                { ...meta.funnel, ...remoteFunnel },
                progress.achievedFunnel,
                todayKey
              ),
            };
          }
        } catch {
          // If read fails (offline / transient), skip silently
          return;
        }
      }

      saveLocalMeta(meta);

      const language = (typeof navigator !== 'undefined' ? navigator.language : 'ar').slice(0, 32);
      let timezone = 'UTC';
      try {
        timezone = (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC').slice(0, 64);
      } catch {
        timezone = 'UTC';
      }

      const payload: Record<string, unknown> = {
        uid,
        firstSeenDate: meta.firstSeenDate,
        lastSeenDate: todayKey,
        lastSeenAt: serverTimestamp(),
        sessionsCount: meta.sessionsCount,
        totalPlaySeconds: meta.totalPlaySeconds,
        activeDays: meta.activeDays,
        furthestChapter: progress.furthestChapter,
        playerLevel: progress.playerLevel,
        appVersion: APP_VERSION.slice(0, 32),
        platform: detectPlatform(),
        deviceType: detectDeviceType(),
        language,
        timezone,
        funnel: meta.funnel,
      };

      if (!docExists) {
        payload.firstSeenAt = serverTimestamp();
        await setDoc(userDocRef, payload);
      } else {
        await setDoc(userDocRef, payload, { merge: true });
      }

      this.remoteInitialized = true;
      this.lastSyncAtMs = Date.now();
    } catch {
      // Never disturb gameplay on network/Firebase failures
    } finally {
      this.syncInFlight = false;
    }
  }

  async reportError(
    rawMessage: string,
    rawSource: string = '',
    line: number = 0,
    rawStack: string = ''
  ): Promise<void> {
    if (getAnalyticsConsent() !== 'accepted') return;
    if (!isFirebaseConfigured()) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (this.errorCountThisSession >= MAX_ERRORS_PER_SESSION) return;

    const message = String(rawMessage || 'Unknown error').trim().slice(0, 300);
    if (!message) return;

    const source = String(rawSource || '').trim().slice(0, 200);
    const hash = hashErrorSignature(message, source, line);
    if (this.seenErrorHashes.has(hash)) return;

    const services = getFirebaseServices();
    if (!services) return;

    this.seenErrorHashes.add(hash);
    this.errorCountThisSession += 1;

    try {
      const uid = await this.ensureAnonymousUid();
      if (!uid) return;

      await addDoc(collection(services.db, 'errors'), {
        uid,
        hash: hash.slice(0, 64),
        message,
        source,
        stack: String(rawStack || '').trim().slice(0, 1000),
        appVersion: APP_VERSION.slice(0, 32),
        platform: detectPlatform(),
        deviceType: detectDeviceType(),
        resolved: false,
        createdDate: toDateKey(),
        createdAt: serverTimestamp(),
      });
    } catch {
      // Quiet no-op
    }
  }

  async submitFeedback(
    rawMessage: string,
    category: FeedbackCategory,
    state: PersistentGameState
  ): Promise<{ ok: boolean; reason: string }> {
    const trimmed = rawMessage.trim();
    if (trimmed.length < 3) {
      return { ok: false, reason: 'اكتب رسالة واضحة (٣ حروف على الأقل).' };
    }
    if (trimmed.length > 500) {
      return { ok: false, reason: 'الرسالة طويلة زيادة — الحد الأقصى ٥٠٠ حرف.' };
    }
    if (!isFirebaseConfigured()) {
      return {
        ok: false,
        reason: 'خدمة إرسال الاقتراحات لسه مش مفعّلة في النسخة دي (إعدادات Firebase فاضية).',
      };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, reason: 'أنت أوفلاين دلوقتي — جرّب تاني لما الإنترنت يرجع.' };
    }

    const services = getFirebaseServices();
    if (!services) {
      return { ok: false, reason: 'تعذّر الاتصال حالياً — حاول مرة تانية بعد شوية.' };
    }

    try {
      const uid = await this.ensureAnonymousUid();
      if (!uid) {
        return { ok: false, reason: 'تعذّر إرسال الرسالة دلوقتي — جرّب تاني بعد شوية.' };
      }
      const progress = extractProgressFromGameState(state);
      await addDoc(collection(services.db, 'feedback'), {
        uid,
        message: trimmed,
        category,
        appVersion: APP_VERSION.slice(0, 32),
        platform: detectPlatform(),
        deviceType: detectDeviceType(),
        furthestChapter: progress.furthestChapter,
        playerLevel: progress.playerLevel,
        resolved: false,
        createdDate: toDateKey(),
        createdAt: serverTimestamp(),
      });
      return { ok: true, reason: 'تسلم يا معلم! رسالتك وصلت وهنراجعها في أقرب وقت.' };
    } catch {
      return { ok: false, reason: 'حصلت مشكلة في الإرسال — جرّب مرة تانية بعد لحظات.' };
    }
  }
}

export const gameTelemetry = new GameTelemetryService();
