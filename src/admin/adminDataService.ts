import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseServices } from '../analytics/firebaseClient';
import {
  addDaysToDateKey,
  hashErrorSignature,
  toDateKey,
  type AnalyticsDeviceType,
  type AnalyticsPlatform,
  type ErrorEventDoc,
  type FeedbackCategory,
  type FeedbackItemDoc,
  type FunnelMap,
  type PlayerTelemetryDoc,
} from '../analytics/metrics';
import {
  computeConfigDiffSummary,
  DEFAULT_REMOTE_CONFIG,
  normalizeRemoteConfig,
  REWARDED_AD_PLACEMENTS,
  type AdEventDoc,
  type AdEventType,
  type ConfigChangelogEntry,
  type RemoteAppConfig,
  type RewardedAdOpportunityPlacement,
} from '../analytics/remoteConfig';

const CACHE_STORAGE_KEY = 'qahwet_admin_snapshot_cache_v2';
const READS_STORAGE_KEY = 'qahwet_admin_reads_counter_v1';

export interface AdminDataSnapshot {
  fetchedAtMs: number;
  totalPlayersCount: number;
  users: PlayerTelemetryDoc[];
  errors: ErrorEventDoc[];
  feedback: FeedbackItemDoc[];
  remoteConfig: RemoteAppConfig;
  changelog: ConfigChangelogEntry[];
  adEvents: AdEventDoc[];
  sessionReads: number;
  isDemo: boolean;
}

function getReadsCounter(): number {
  try {
    const raw = window.sessionStorage.getItem(READS_STORAGE_KEY);
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function addReadsCounter(delta: number): number {
  const next = getReadsCounter() + Math.max(0, Math.floor(delta));
  try {
    window.sessionStorage.setItem(READS_STORAGE_KEY, String(next));
  } catch {
    // Ignore restricted sessionStorage
  }
  return next;
}

export function loadCachedAdminSnapshot(): AdminDataSnapshot | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminDataSnapshot;
    if (
      !parsed ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.errors) ||
      !parsed.remoteConfig ||
      !Array.isArray(parsed.changelog) ||
      !Array.isArray(parsed.adEvents)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveCachedAdminSnapshot(snapshot: AdminDataSnapshot): void {
  try {
    window.sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore sessionStorage quota issues
  }
}

export function clearCachedAdminSnapshot(): void {
  try {
    window.sessionStorage.removeItem(CACHE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function subscribeAdminAuth(
  onUser: (user: User | null) => void
): () => void {
  const services = getFirebaseServices();
  if (!services) {
    onUser(null);
    return () => {};
  }
  return onAuthStateChanged(services.auth, onUser);
}

export async function verifyAdminRecord(uid: string): Promise<boolean> {
  const services = getFirebaseServices();
  if (!services) return false;
  try {
    const snap = await getDoc(doc(services.db, 'admins', uid));
    addReadsCounter(1);
    return snap.exists();
  } catch {
    return false;
  }
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string; user?: User }> {
  const services = getFirebaseServices();
  if (!services) {
    return {
      ok: false,
      error: 'إعدادات Firebase في src/firebaseConfig.ts لسه فاضية.',
    };
  }
  try {
    const cred = await signInWithEmailAndPassword(services.auth, email.trim(), password);
    const isAdmin = await verifyAdminRecord(cred.user.uid);
    if (!isAdmin) {
      await signOut(services.auth);
      return {
        ok: false,
        error: `الحساب ده مش متسجل كأدمن. أضف وثيقة admins/${cred.user.uid} في Firestore Console الأول.`,
      };
    }
    return { ok: true, user: cred.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return { ok: false, error: 'الإيميل أو كلمة المرور غير صحيحة.' };
    }
    if (code === 'auth/too-many-requests') {
      return { ok: false, error: 'محاولات دخول كتيرة — استنى دقيقة وحاول تاني.' };
    }
    if (code === 'auth/network-request-failed') {
      return { ok: false, error: 'مفيش اتصال بالإنترنت حالياً.' };
    }
    return { ok: false, error: 'تعذّر تسجيل الدخول — تأكد من إعدادات Authentication في Firebase.' };
  }
}

export async function signOutAdmin(): Promise<void> {
  clearCachedAdminSnapshot();
  const services = getFirebaseServices();
  if (!services) return;
  try {
    await signOut(services.auth);
  } catch {
    // Ignore
  }
}

function toMillis(ts: unknown, fallbackDate: string): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  const parsed = Date.parse(`${fallbackDate}T12:00:00Z`);
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function normalizePlatform(val: unknown): AnalyticsPlatform {
  return val === 'pwa' || val === 'app' ? val : 'web';
}

function normalizeDevice(val: unknown): AnalyticsDeviceType {
  return val === 'tablet' || val === 'desktop' ? val : 'mobile';
}

function normalizeCategory(val: unknown): FeedbackCategory {
  return val === 'bug' || val === 'other' ? val : 'suggestion';
}

function normalizeAdEventType(val: unknown): AdEventType {
  return val === 'rewarded_complete' ? 'rewarded_complete' : 'opportunity';
}

function normalizeAdPlacement(val: unknown): RewardedAdOpportunityPlacement {
  if (
    val === 'double_offline_earnings' ||
    val === 'instant_restock' ||
    val === 'speedup_research'
  ) {
    return val;
  }
  return 'double_offline_earnings';
}

/**
 * Fetches dashboard snapshot using server count() for total players + bounded reads,
 * and aggregates everything in the browser (zero shared counters).
 */
export async function fetchAdminSnapshot(): Promise<AdminDataSnapshot> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase غير مُعد بعد.');
  }

  const usersCol = collection(services.db, 'users');
  const errorsCol = collection(services.db, 'errors');
  const feedbackCol = collection(services.db, 'feedback');
  const configDocRef = doc(services.db, 'config', 'app');
  const changelogCol = collection(services.db, 'config_changelog');
  const adEventsCol = collection(services.db, 'ad_events');

  const [countSnap, usersSnap, errorsSnap, feedbackSnap, configSnap, changelogSnap, adEventsSnap] =
    await Promise.all([
      getCountFromServer(usersCol),
      getDocs(query(usersCol, orderBy('lastSeenAt', 'desc'), limit(500))),
      getDocs(query(errorsCol, orderBy('createdAt', 'desc'), limit(250))),
      getDocs(query(feedbackCol, orderBy('createdAt', 'desc'), limit(200))),
      getDoc(configDocRef),
      getDocs(query(changelogCol, orderBy('createdAt', 'desc'), limit(40))).catch(() => null),
      getDocs(query(adEventsCol, orderBy('createdAt', 'desc'), limit(400))).catch(() => null),
    ]);

  const totalPlayersCount = countSnap.data().count;
  const countReads = Math.max(1, Math.ceil(totalPlayersCount / 1000));
  const readsThisFetch =
    countReads +
    usersSnap.size +
    errorsSnap.size +
    feedbackSnap.size +
    1 +
    (changelogSnap?.size ?? 0) +
    (adEventsSnap?.size ?? 0);
  const sessionReads = addReadsCounter(readsThisFetch);

  const users: PlayerTelemetryDoc[] = usersSnap.docs.map((d) => {
    const data = d.data();
    const fallbackDate = toDateKey();
    return {
      uid: typeof data.uid === 'string' ? data.uid : d.id,
      firstSeenDate: typeof data.firstSeenDate === 'string' ? data.firstSeenDate : fallbackDate,
      lastSeenDate: typeof data.lastSeenDate === 'string' ? data.lastSeenDate : fallbackDate,
      sessionsCount: typeof data.sessionsCount === 'number' ? data.sessionsCount : 1,
      totalPlaySeconds: typeof data.totalPlaySeconds === 'number' ? data.totalPlaySeconds : 0,
      activeDays: Array.isArray(data.activeDays)
        ? (data.activeDays.filter((x): x is string => typeof x === 'string') as string[])
        : [],
      furthestChapter: typeof data.furthestChapter === 'number' ? data.furthestChapter : 1,
      playerLevel: typeof data.playerLevel === 'number' ? data.playerLevel : 1,
      appVersion: typeof data.appVersion === 'string' ? data.appVersion : '1.0.0',
      platform: normalizePlatform(data.platform),
      deviceType: normalizeDevice(data.deviceType),
      language: typeof data.language === 'string' ? data.language : 'ar',
      timezone: typeof data.timezone === 'string' ? data.timezone : 'UTC',
      funnel:
        data.funnel && typeof data.funnel === 'object' ? (data.funnel as FunnelMap) : {},
    };
  });

  const errors: ErrorEventDoc[] = errorsSnap.docs.map((d) => {
    const data = d.data();
    const createdDate = typeof data.createdDate === 'string' ? data.createdDate : toDateKey();
    return {
      id: d.id,
      uid: typeof data.uid === 'string' ? data.uid : '',
      hash: typeof data.hash === 'string' ? data.hash : 'unknown',
      message: typeof data.message === 'string' ? data.message : 'Unknown error',
      source: typeof data.source === 'string' ? data.source : '',
      stack: typeof data.stack === 'string' ? data.stack : '',
      appVersion: typeof data.appVersion === 'string' ? data.appVersion : '1.0.0',
      platform: normalizePlatform(data.platform),
      deviceType: normalizeDevice(data.deviceType),
      resolved: Boolean(data.resolved),
      createdDate,
      createdAtMs: toMillis(data.createdAt, createdDate),
    };
  });

  const feedback: FeedbackItemDoc[] = feedbackSnap.docs.map((d) => {
    const data = d.data();
    const createdDate = typeof data.createdDate === 'string' ? data.createdDate : toDateKey();
    return {
      id: d.id,
      uid: typeof data.uid === 'string' ? data.uid : '',
      message: typeof data.message === 'string' ? data.message : '',
      category: normalizeCategory(data.category),
      appVersion: typeof data.appVersion === 'string' ? data.appVersion : '1.0.0',
      platform: normalizePlatform(data.platform),
      deviceType: normalizeDevice(data.deviceType),
      furthestChapter: typeof data.furthestChapter === 'number' ? data.furthestChapter : 1,
      playerLevel: typeof data.playerLevel === 'number' ? data.playerLevel : 1,
      resolved: Boolean(data.resolved),
      createdDate,
      createdAtMs: toMillis(data.createdAt, createdDate),
    };
  });

  const remoteConfig: RemoteAppConfig = configSnap.exists()
    ? {
        ...normalizeRemoteConfig(configSnap.data()),
        updatedAtMs: toMillis(configSnap.data().updatedAt, toDateKey()),
        updatedBy:
          typeof configSnap.data().updatedBy === 'string'
            ? (configSnap.data().updatedBy as string)
            : undefined,
      }
    : { ...DEFAULT_REMOTE_CONFIG };

  const changelog: ConfigChangelogEntry[] = (changelogSnap?.docs ?? []).map((d) => {
    const data = d.data();
    const createdDate = typeof data.createdDate === 'string' ? data.createdDate : toDateKey();
    return {
      id: d.id,
      adminUid: typeof data.adminUid === 'string' ? data.adminUid : '',
      adminEmail: typeof data.adminEmail === 'string' ? data.adminEmail : 'admin',
      summary: typeof data.summary === 'string' ? data.summary : 'تحديث الإعدادات',
      changes: Array.isArray(data.changes)
        ? data.changes.filter((x): x is string => typeof x === 'string')
        : [],
      createdDate,
      createdAtMs: toMillis(data.createdAt, createdDate),
    };
  });

  const adEvents: AdEventDoc[] = (adEventsSnap?.docs ?? []).map((d) => {
    const data = d.data();
    const createdDate = typeof data.createdDate === 'string' ? data.createdDate : toDateKey();
    return {
      id: d.id,
      uid: typeof data.uid === 'string' ? data.uid : '',
      type: normalizeAdEventType(data.type),
      placement: normalizeAdPlacement(data.placement),
      adsEnabledAtTime: Boolean(data.adsEnabledAtTime),
      appVersion: typeof data.appVersion === 'string' ? data.appVersion : '1.0.0',
      platform: normalizePlatform(data.platform),
      deviceType: normalizeDevice(data.deviceType),
      createdDate,
      createdAtMs: toMillis(data.createdAt, createdDate),
    };
  });

  const snapshot: AdminDataSnapshot = {
    fetchedAtMs: Date.now(),
    totalPlayersCount,
    users,
    errors,
    feedback,
    remoteConfig,
    changelog,
    adEvents,
    sessionReads,
    isDemo: false,
  };

  saveCachedAdminSnapshot(snapshot);
  return snapshot;
}

export async function saveRemoteConfigRemote(
  nextConfig: RemoteAppConfig,
  prevConfig: RemoteAppConfig,
  adminUid: string,
  adminEmail: string
): Promise<ConfigChangelogEntry> {
  const normalized = normalizeRemoteConfig(nextConfig);
  const changes = computeConfigDiffSummary(prevConfig, normalized);
  const effectiveChanges = changes.length > 0 ? changes : ['تأكيد وحفظ إعدادات التحكم الحالية'];
  const summary = effectiveChanges.join(' · ').slice(0, 400);
  const nowMs = Date.now();
  const todayKey = toDateKey(nowMs);
  const safeEmail = (adminEmail || 'admin').slice(0, 128);

  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase غير مُعد بعد.');
  }

  const batch = writeBatch(services.db);
  const configRef = doc(services.db, 'config', 'app');
  const logRef = doc(collection(services.db, 'config_changelog'));

  batch.set(configRef, {
    latestVersion: normalized.latestVersion,
    minVersion: normalized.minVersion,
    updateMessage: normalized.updateMessage,
    updateUrl: normalized.updateUrl,
    maintenance: {
      enabled: normalized.maintenance.enabled,
      message: normalized.maintenance.message,
    },
    announcement: {
      id: normalized.announcement.id,
      title: normalized.announcement.title,
      body: normalized.announcement.body,
      expiresAt: normalized.announcement.expiresAt,
    },
    ads: {
      enabled: normalized.ads.enabled,
      dailyCap: normalized.ads.dailyCap,
    },
    featureFlags: {
      buildModeEnabled: normalized.featureFlags.buildModeEnabled,
      inventoryEnabled: normalized.featureFlags.inventoryEnabled,
      researchEnabled: normalized.featureFlags.researchEnabled,
      storyboardEnabled: normalized.featureFlags.storyboardEnabled,
      celebritiesEnabled: normalized.featureFlags.celebritiesEnabled,
    },
    updatedAt: serverTimestamp(),
    updatedBy: safeEmail,
  });

  batch.set(logRef, {
    adminUid,
    adminEmail: safeEmail,
    summary,
    changes: effectiveChanges.slice(0, 25),
    createdDate: todayKey,
    createdAt: serverTimestamp(),
  });

  await batch.commit();

  return {
    id: logRef.id,
    adminUid,
    adminEmail: safeEmail,
    summary,
    changes: effectiveChanges.slice(0, 25),
    createdDate: todayKey,
    createdAtMs: nowMs,
  };
}

export async function resolveErrorDocsRemote(
  docIds: string[],
  resolved: boolean
): Promise<void> {
  const services = getFirebaseServices();
  if (!services || docIds.length === 0) return;

  const chunkSize = 400;
  for (let i = 0; i < docIds.length; i += chunkSize) {
    const batch = writeBatch(services.db);
    for (const id of docIds.slice(i, i + chunkSize)) {
      batch.update(doc(services.db, 'errors', id), {
        resolved,
        resolvedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
}

export async function resolveFeedbackDocRemote(
  docId: string,
  resolved: boolean
): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  await updateDoc(doc(services.db, 'feedback', docId), {
    resolved,
    resolvedAt: serverTimestamp(),
  });
}

/**
 * Deterministic preview dataset shown ONLY when Firebase is not configured yet
 * and the admin explicitly clicks "معاينة تجريبية قبل ربط Firebase".
 */
export function createDemoAdminSnapshot(): AdminDataSnapshot {
  const today = toDateKey();
  const platforms: AnalyticsPlatform[] = ['pwa', 'pwa', 'app', 'app', 'web', 'pwa'];
  const devices: AnalyticsDeviceType[] = ['mobile', 'mobile', 'mobile', 'mobile', 'desktop', 'tablet'];
  const versions = ['1.0.0', '1.0.0', '1.0.0', '0.9.8'];

  const users: PlayerTelemetryDoc[] = [];
  for (let i = 0; i < 36; i++) {
    const joinOffset = -((i * 2) % 28);
    const firstSeenDate = addDaysToDateKey(today, joinOffset);
    const activeDays = [firstSeenDate];
    if (i % 3 !== 0 && joinOffset <= -1) {
      activeDays.push(addDaysToDateKey(firstSeenDate, 1));
    }
    if (i % 5 === 0 && joinOffset <= -7) {
      activeDays.push(addDaysToDateKey(firstSeenDate, 7));
    }
    if (i < 11) {
      activeDays.push(today);
    } else if (i < 22) {
      activeDays.push(addDaysToDateKey(today, -((i % 5) + 1)));
    }
    const uniqueDays = Array.from(new Set(activeDays)).sort();
    const lastSeenDate = uniqueDays[uniqueDays.length - 1];

    const funnel: FunnelMap = {};
    if (i < 29) funnel.tutorialCompleted = firstSeenDate;
    if (i < 24) funnel.firstUpgrade = firstSeenDate;
    if (i < 16) funnel.firstBranch = lastSeenDate;
    if (i < 19) funnel.chapter1 = firstSeenDate;
    if (i < 12) funnel.chapter2 = lastSeenDate;
    if (i < 7) funnel.chapter3 = lastSeenDate;
    if (i < 4) funnel.chapter4 = lastSeenDate;
    if (i < 2) funnel.chapter5 = lastSeenDate;

    users.push({
      uid: `demo_player_${i + 1}`,
      firstSeenDate,
      lastSeenDate,
      sessionsCount: 1 + (i % 9),
      totalPlaySeconds: 240 + i * 195,
      activeDays: uniqueDays,
      furthestChapter: i < 2 ? 5 : i < 7 ? 3 : i < 19 ? 2 : 1,
      playerLevel: 1 + (i % 14),
      appVersion: versions[i % versions.length],
      platform: platforms[i % platforms.length],
      deviceType: devices[i % devices.length],
      language: 'ar-EG',
      timezone: 'Africa/Cairo',
      funnel,
    });
  }

  const hAudio = hashErrorSignature('AudioContext was not allowed to start', '/assets/index.js', 112);
  const hCanvas = hashErrorSignature('Failed to execute drawImage on CanvasRenderingContext2D', '/assets/index.js', 408);
  const nowMs = Date.now();

  const errors: ErrorEventDoc[] = [
    {
      id: 'demo_err_1',
      uid: 'demo_player_1',
      hash: hAudio,
      message: 'AudioContext was not allowed to start',
      source: '/assets/index.js',
      stack: 'NotAllowedError: AudioContext was not allowed to start at unlock()',
      appVersion: '1.0.0',
      platform: 'pwa',
      deviceType: 'mobile',
      resolved: false,
      createdDate: today,
      createdAtMs: nowMs - 3600_000,
    },
    {
      id: 'demo_err_2',
      uid: 'demo_player_4',
      hash: hAudio,
      message: 'AudioContext was not allowed to start',
      source: '/assets/index.js',
      stack: 'NotAllowedError: AudioContext was not allowed to start at unlock()',
      appVersion: '1.0.0',
      platform: 'web',
      deviceType: 'mobile',
      resolved: false,
      createdDate: addDaysToDateKey(today, -1),
      createdAtMs: nowMs - 86400_000,
    },
    {
      id: 'demo_err_3',
      uid: 'demo_player_8',
      hash: hCanvas,
      message: 'Failed to execute drawImage on CanvasRenderingContext2D',
      source: '/assets/index.js',
      stack: 'InvalidStateError: The HTMLImageElement provided is in the broken state.',
      appVersion: '0.9.8',
      platform: 'app',
      deviceType: 'mobile',
      resolved: false,
      createdDate: addDaysToDateKey(today, -2),
      createdAtMs: nowMs - 172800_000,
    },
  ];

  const feedback: FeedbackItemDoc[] = [
    {
      id: 'demo_fb_1',
      uid: 'demo_player_2',
      message: 'اللعبة ممتعة جداً والله! ياريت تضيفوا طاولة دومينو وكوتشينة للزباين في التحديث الجاي.',
      category: 'suggestion',
      appVersion: '1.0.0',
      platform: 'pwa',
      deviceType: 'mobile',
      furthestChapter: 3,
      playerLevel: 9,
      resolved: false,
      createdDate: today,
      createdAtMs: nowMs - 1800_000,
    },
    {
      id: 'demo_fb_2',
      uid: 'demo_player_5',
      message: 'لما بقلب الموبايل بالعرض شاشة التطوير بتبقى حلوة، بس عايز زرار أسرع للتموين.',
      category: 'suggestion',
      appVersion: '1.0.0',
      platform: 'app',
      deviceType: 'mobile',
      furthestChapter: 2,
      playerLevel: 6,
      resolved: false,
      createdDate: addDaysToDateKey(today, -1),
      createdAtMs: nowMs - 72000_000,
    },
    {
      id: 'demo_fb_3',
      uid: 'demo_player_11',
      message: 'كان فيه تهنيج بسيط في الموبايل القديم ولما قللت الجودة للمنخفضة بقت ناعمة تمام.',
      category: 'other',
      appVersion: '1.0.0',
      platform: 'web',
      deviceType: 'mobile',
      furthestChapter: 1,
      playerLevel: 3,
      resolved: true,
      createdDate: addDaysToDateKey(today, -3),
      createdAtMs: nowMs - 259200_000,
    },
  ];

  const remoteConfig: RemoteAppConfig = {
    ...DEFAULT_REMOTE_CONFIG,
    announcement: {
      id: 'welcome_v1',
      title: 'أهلاً بيك يا معلم في قهوة المعلم!',
      body: 'تحديثات جديدة في الطريق — تابع الإعلانات هنا عشان تعرف الجديد أول بأول.',
      expiresAt: addDaysToDateKey(today, 30),
    },
    updatedAtMs: nowMs - 86400_000,
    updatedBy: 'admin@demo.local',
  };

  const changelog: ConfigChangelogEntry[] = [
    {
      id: 'demo_log_1',
      adminUid: 'demo_admin',
      adminEmail: 'admin@demo.local',
      summary: 'إنشاء إعدادات التحكم المبدئية (الإعلانات مقفولة افتراضياً · حد يومي ٥)',
      changes: [
        'ضبط آخر نسخة على 1.0.0 والحد الأدنى 1.0.0',
        'إيقاف الإعلانات الاختيارية افتراضياً (قياس الفرص فقط)',
        'نشر إعلان ترحيبي (welcome_v1)',
      ],
      createdDate: addDaysToDateKey(today, -1),
      createdAtMs: nowMs - 86400_000,
    },
  ];

  // Realistic demo ad opportunities across the 3 opt-in placements (even while ads are disabled)
  const adEvents: AdEventDoc[] = [];
  for (let i = 0; i < 54; i++) {
    const dayOffset = -(i % 14);
    const createdDate = addDaysToDateKey(today, dayOffset);
    const placement = REWARDED_AD_PLACEMENTS[i % REWARDED_AD_PLACEMENTS.length];
    adEvents.push({
      id: `demo_ad_opp_${i + 1}`,
      uid: `demo_player_${(i % 24) + 1}`,
      type: 'opportunity',
      placement,
      adsEnabledAtTime: false,
      appVersion: '1.0.0',
      platform: platforms[i % platforms.length],
      deviceType: devices[i % devices.length],
      createdDate,
      createdAtMs: nowMs + dayOffset * 86400_000 - (i * 120_000),
    });
  }

  return {
    fetchedAtMs: nowMs,
    totalPlayersCount: users.length,
    users,
    errors,
    feedback,
    remoteConfig,
    changelog,
    adEvents,
    sessionReads: 48,
    isDemo: true,
  };
}
