import adConfigData from '../data/adConfig.json';
import type { AdPlacementId, AdServiceState } from './types';

export interface AdPlacementConfig {
  id: AdPlacementId;
  title: string;
  description: string;
  rewardLabel: string;
}

export const AD_CONFIG = {
  maxAdsPerHour: adConfigData.maxAdsPerHour,
  cooldownSeconds: adConfigData.cooldownSeconds,
  previewDurationSeconds: adConfigData.previewDurationSeconds,
  placements: adConfigData.placements as Record<AdPlacementId, AdPlacementConfig>,
};

const ONE_HOUR_MS = 60 * 60 * 1000;

export function createInitialAdState(): AdServiceState {
  return {
    recentTimestamps: [],
    lastAdAt: 0,
    totalAdsWatched: 0,
  };
}

export function pruneOldAdTimestamps(timestamps: number[], now: number = Date.now()): number[] {
  return timestamps.filter((ts) => typeof ts === 'number' && Number.isFinite(ts) && now - ts < ONE_HOUR_MS);
}

export interface AdAvailability {
  allowed: boolean;
  reason: string | null;
  cooldownRemainingSeconds: number;
  remainingThisHour: number;
  maxPerHour: number;
}

export function checkAdAvailability(
  adState: AdServiceState | undefined,
  now: number = Date.now()
): AdAvailability {
  const safe = adState ?? createInitialAdState();
  const recent = pruneOldAdTimestamps(safe.recentTimestamps, now);
  const remainingThisHour = Math.max(0, AD_CONFIG.maxAdsPerHour - recent.length);

  if (remainingThisHour <= 0) {
    return {
      allowed: false,
      reason: `وصلت للحد الأقصى (${AD_CONFIG.maxAdsPerHour} إعلانات في الساعة) — استريح شوية يا معلم!`,
      cooldownRemainingSeconds: 0,
      remainingThisHour: 0,
      maxPerHour: AD_CONFIG.maxAdsPerHour,
    };
  }

  const elapsedSec = safe.lastAdAt > 0 ? (now - safe.lastAdAt) / 1000 : Infinity;
  if (elapsedSec < AD_CONFIG.cooldownSeconds) {
    const wait = Math.ceil(AD_CONFIG.cooldownSeconds - elapsedSec);
    return {
      allowed: false,
      reason: `استنى ${wait} ثانية قبل الإعلان الجاي`,
      cooldownRemainingSeconds: wait,
      remainingThisHour,
      maxPerHour: AD_CONFIG.maxAdsPerHour,
    };
  }

  return {
    allowed: true,
    reason: null,
    cooldownRemainingSeconds: 0,
    remainingThisHour,
    maxPerHour: AD_CONFIG.maxAdsPerHour,
  };
}

export function recordAdWatched(
  adState: AdServiceState | undefined,
  now: number = Date.now()
): AdServiceState {
  const safe = adState ?? createInitialAdState();
  const recent = pruneOldAdTimestamps(safe.recentTimestamps, now);
  return {
    recentTimestamps: [...recent, now],
    lastAdAt: now,
    totalAdsWatched: (safe.totalAdsWatched ?? 0) + 1,
  };
}

export function getAdPlacementConfig(placement: AdPlacementId): AdPlacementConfig {
  return AD_CONFIG.placements[placement];
}
