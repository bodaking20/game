import { ANTIQUE_ITEMS } from './antiques';
import {
  createDefaultBranchLayout,
  FLOOR_THEMES,
  FURNITURE_CATALOG,
  syncBranchTablesWithLayout,
  WALL_THEMES,
} from './buildMode';
import { BRANCH_ORDER, MENU_ORDER } from './config';
import { createInitialPersistentState } from './economy';
import { applyOfflineReport, calculateOfflineProgress } from './offline';
import { createInitialFinancialReportsState, MAX_DAILY_HISTORY_DAYS } from './reports';
import { createInitialSeasonPassState, SEASON_THEMES_BY_ID } from './seasonPass';
import { createInitialNeighborhoodBoardState } from './neighborhoodBoard';
import { createInitialSecretKitchenState } from './secretKitchen';
import { createInitialStoryboardState } from './storyboard';
import { computeRetroactiveTalentState, TALENT_MAX_LEVEL } from './talents';
import { createInitialTutorialState, TUTORIAL_STEPS } from './tutorial';
import {
  createInitialInventoryState,
  MAX_STORAGE_UPGRADE_LEVEL,
  RAW_MATERIAL_ORDER,
  SUPPLIERS,
} from './inventory';
import { createInitialResearchState, RESEARCH_BY_ID } from './research';
import {
  BRANCH_SPECIALIZATIONS,
  createInitialSpecializationsState,
} from './specializations';
import { normalizeWorldMapState } from './worldMap';
import type {
  BranchBuildLayout,
  BranchId,
  BranchSpecializationEntry,
  BranchSpecializationId,
  GraphicsQuality,
  OfflineReport,
  PersistentGameState,
  PlacedFurnitureItem,
  RawMaterialId,
  SeasonPassThemeId,
  SupplierTierId,
} from './types';

const STORAGE_KEY = 'qahwet_el_moallem_save_v1';

export function hasSavedGame(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function saveGameState(state: PersistentGameState): void {
  try {
    if (typeof window === 'undefined') return;
    const payload: PersistentGameState = {
      ...state,
      lastSavedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota/storage errors in private contexts
  }
}

export function migrateGameState(
  parsed: Partial<PersistentGameState> | null | undefined,
  now: number = Date.now()
): PersistentGameState {
  const defaults = createInitialPersistentState(now);
  if (!parsed || typeof parsed !== 'object') {
    return defaults;
  }

  const dayNumber =
    typeof parsed.dayNumber === 'number' && Number.isFinite(parsed.dayNumber) && parsed.dayNumber >= 1
      ? Math.floor(parsed.dayNumber)
      : defaults.dayNumber;

  const rawStory = parsed.story;
  const mergedStory = {
    ...defaults.story,
    ...(rawStory ?? {}),
    completedChapters: Array.isArray(rawStory?.completedChapters)
      ? rawStory.completedChapters
      : defaults.story.completedChapters,
    seenIntros: Array.isArray(rawStory?.seenIntros)
      ? rawStory.seenIntros
      : defaults.story.seenIntros,
    endingChoice:
      rawStory?.endingChoice === 'authentic' || rawStory?.endingChoice === 'modern'
        ? rawStory.endingChoice
        : null,
  };

  const rawMissions = parsed.missions;
  const mergedMissions = {
    ...defaults.missions,
    ...(rawMissions ?? {}),
    dailyDayNumber: rawMissions?.dailyDayNumber ?? dayNumber,
    dailyMissionIds:
      Array.isArray(rawMissions?.dailyMissionIds) && rawMissions.dailyMissionIds.length > 0
        ? rawMissions.dailyMissionIds
        : defaults.missions.dailyMissionIds,
    claimedDailyIds: Array.isArray(rawMissions?.claimedDailyIds)
      ? rawMissions.claimedDailyIds
      : defaults.missions.claimedDailyIds,
    dailyStats: {
      ...defaults.missions.dailyStats,
      ...(rawMissions?.dailyStats ?? {}),
    },
    weeklyWeekNumber: rawMissions?.weeklyWeekNumber ?? Math.max(1, Math.ceil(dayNumber / 7)),
    claimedWeeklyIds: Array.isArray(rawMissions?.claimedWeeklyIds)
      ? rawMissions.claimedWeeklyIds
      : defaults.missions.claimedWeeklyIds,
    weeklyStats: {
      ...defaults.missions.weeklyStats,
      ...(rawMissions?.weeklyStats ?? {}),
    },
    claimedStoryQuestIds: Array.isArray(rawMissions?.claimedStoryQuestIds)
      ? rawMissions.claimedStoryQuestIds
      : defaults.missions.claimedStoryQuestIds,
    storyFlags: {
      ...defaults.missions.storyFlags,
      ...(rawMissions?.storyFlags ?? {}),
    },
    claimedAchievementIds: Array.isArray(rawMissions?.claimedAchievementIds)
      ? rawMissions.claimedAchievementIds
      : defaults.missions.claimedAchievementIds,
    lifetimeStats: {
      ...defaults.missions.lifetimeStats,
      ...(rawMissions?.lifetimeStats ?? {}),
    },
    activeEmergency: rawMissions?.activeEmergency ?? null,
    emergencyCooldownSeconds:
      typeof rawMissions?.emergencyCooldownSeconds === 'number' &&
      Number.isFinite(rawMissions.emergencyCooldownSeconds)
        ? rawMissions.emergencyCooldownSeconds
        : defaults.missions.emergencyCooldownSeconds,
  };

  const mergedBranches = { ...defaults.branches };
  if (parsed.branches) {
    for (const key of Object.keys(defaults.branches) as (keyof PersistentGameState['branches'])[]) {
      const rawB = parsed.branches[key];
      if (rawB) {
        mergedBranches[key] = {
          ...defaults.branches[key],
          ...rawB,
          hasRooftopLounge: Boolean(rawB.hasRooftopLounge),
          hasTv: Boolean(rawB.hasTv),
        };
      }
    }
  }

  const mergedStaffProfiles = { ...defaults.staffProfiles };
  if (parsed.staffProfiles) {
    for (const role of Object.keys(defaults.staffProfiles) as (keyof PersistentGameState['staffProfiles'])[]) {
      const rawP = parsed.staffProfiles[role];
      if (rawP) {
        mergedStaffProfiles[role] = {
          ...defaults.staffProfiles[role],
          ...rawP,
        };
      }
    }
  }

  const validSeasons = new Set(['ordinary', 'ramadan', 'ahly_match', 'thanawya', 'sham_el_nessim', 'moulid']);
  const mergedSeason =
    typeof parsed.season === 'string' && validSeasons.has(parsed.season)
      ? parsed.season
      : defaults.season;

  const rawUnlockedAntiques =
    parsed.antiques?.unlockedById && typeof parsed.antiques.unlockedById === 'object'
      ? { ...parsed.antiques.unlockedById }
      : { ...defaults.antiques.unlockedById };

  // Backfill linked celebrity autographs from earlier saves into the Stage 3 Antiques Album
  const existingAutographs = Array.isArray(parsed.celebrities?.autographs)
    ? parsed.celebrities.autographs
    : [];
  for (const auto of existingAutographs) {
    const linked = ANTIQUE_ITEMS.find((i) => i.linkedCelebrityId === auto.guestId);
    if (linked && !rawUnlockedAntiques[linked.id]) {
      rawUnlockedAntiques[linked.id] = {
        count: 1,
        firstUnlockedAt: auto.collectedAt || now,
      };
    }
  }

  // Compute retroactive Moallem Level & XP for pre-v7 saves that have no talents state yet
  const mergedTalents =
    parsed.talents && typeof parsed.talents === 'object'
      ? {
          level:
            typeof parsed.talents.level === 'number' && Number.isFinite(parsed.talents.level)
              ? Math.max(1, Math.min(TALENT_MAX_LEVEL, Math.floor(parsed.talents.level)))
              : defaults.talents.level,
          xp:
            typeof parsed.talents.xp === 'number' && Number.isFinite(parsed.talents.xp)
              ? Math.max(0, Math.floor(parsed.talents.xp))
              : defaults.talents.xp,
          totalXp:
            typeof parsed.talents.totalXp === 'number' && Number.isFinite(parsed.talents.totalXp)
              ? Math.max(0, Math.floor(parsed.talents.totalXp))
              : defaults.talents.totalXp,
          ranksById:
            parsed.talents.ranksById && typeof parsed.talents.ranksById === 'object'
              ? { ...parsed.talents.ranksById }
              : {},
          respecCount:
            typeof parsed.talents.respecCount === 'number' &&
            Number.isFinite(parsed.talents.respecCount)
              ? Math.max(0, Math.floor(parsed.talents.respecCount))
              : 0,
        }
      : computeRetroactiveTalentState(
          typeof parsed.totalServed === 'number' ? parsed.totalServed : 0,
          Array.isArray(parsed.story?.completedChapters) ? parsed.story.completedChapters.length : 0,
          typeof parsed.prestige?.level === 'number' ? parsed.prestige.level : 0
        );

  const defaultSeasonPass = createInitialSeasonPassState(dayNumber);
  const rawSp = parsed.seasonPass;
  const rawThemeId = rawSp?.themeId;
  const validThemeId: SeasonPassThemeId =
    rawThemeId && rawThemeId in SEASON_THEMES_BY_ID
      ? rawThemeId
      : defaultSeasonPass.themeId;

  const mergedSeasonPass = {
    ...defaultSeasonPass,
    ...(rawSp ?? {}),
    themeId: validThemeId,
    seasonCycleNumber:
      typeof rawSp?.seasonCycleNumber === 'number' &&
      Number.isFinite(rawSp.seasonCycleNumber) &&
      rawSp.seasonCycleNumber >= 1
        ? Math.floor(rawSp.seasonCycleNumber)
        : defaultSeasonPass.seasonCycleNumber,
    startDay:
      typeof rawSp?.startDay === 'number' && Number.isFinite(rawSp.startDay) && rawSp.startDay >= 1
        ? Math.floor(rawSp.startDay)
        : defaultSeasonPass.startDay,
    points:
      typeof rawSp?.points === 'number' && Number.isFinite(rawSp.points)
        ? Math.max(0, Math.floor(rawSp.points))
        : 0,
    premiumUnlocked: Boolean(rawSp?.premiumUnlocked),
    claimedFreeTiers: Array.isArray(rawSp?.claimedFreeTiers) ? rawSp.claimedFreeTiers : [],
    claimedPremiumTiers: Array.isArray(rawSp?.claimedPremiumTiers) ? rawSp.claimedPremiumTiers : [],
    dailyResetDay:
      typeof rawSp?.dailyResetDay === 'number' && Number.isFinite(rawSp.dailyResetDay)
        ? Math.floor(rawSp.dailyResetDay)
        : dayNumber,
    weeklyResetWeek:
      typeof rawSp?.weeklyResetWeek === 'number' && Number.isFinite(rawSp.weeklyResetWeek)
        ? Math.floor(rawSp.weeklyResetWeek)
        : Math.max(1, Math.ceil(dayNumber / 7)),
    claimedDailyQuestIds: Array.isArray(rawSp?.claimedDailyQuestIds)
      ? rawSp.claimedDailyQuestIds
      : [],
    claimedWeeklyQuestIds: Array.isArray(rawSp?.claimedWeeklyQuestIds)
      ? rawSp.claimedWeeklyQuestIds
      : [],
    dailyProgress: {
      ...defaultSeasonPass.dailyProgress,
      ...(rawSp?.dailyProgress ?? {}),
    },
    weeklyProgress: {
      ...defaultSeasonPass.weeklyProgress,
      ...(rawSp?.weeklyProgress ?? {}),
    },
    doublePointsRemainingSeconds:
      typeof rawSp?.doublePointsRemainingSeconds === 'number' &&
      Number.isFinite(rawSp.doublePointsRemainingSeconds)
        ? Math.max(0, rawSp.doublePointsRemainingSeconds)
        : 0,
    unlockedDecorIds: Array.isArray(rawSp?.unlockedDecorIds) ? rawSp.unlockedDecorIds : [],
    equippedDecorId: typeof rawSp?.equippedDecorId === 'string' ? rawSp.equippedDecorId : null,
    unlockedExclusiveGuestIds: Array.isArray(rawSp?.unlockedExclusiveGuestIds)
      ? rawSp.unlockedExclusiveGuestIds
      : [],
  };

  const mergedUnlockedMenuItems = {
    ...defaults.unlockedMenuItems,
    ...(parsed.unlockedMenuItems ?? {}),
  };
  const defaultBoard = createInitialNeighborhoodBoardState(mergedUnlockedMenuItems);
  const rawBoard = parsed.neighborhoodBoard;
  const mergedNeighborhoodBoard = {
    ...defaultBoard,
    ...(rawBoard ?? {}),
    orders:
      Array.isArray(rawBoard?.orders) && rawBoard.orders.length > 0
        ? rawBoard.orders
        : defaultBoard.orders,
    refillCooldownSeconds:
      typeof rawBoard?.refillCooldownSeconds === 'number' &&
      Number.isFinite(rawBoard.refillCooldownSeconds)
        ? Math.max(0, rawBoard.refillCooldownSeconds)
        : 0,
    streak:
      typeof rawBoard?.streak === 'number' && Number.isFinite(rawBoard.streak)
        ? Math.max(0, Math.floor(rawBoard.streak))
        : 0,
    totalDelivered:
      typeof rawBoard?.totalDelivered === 'number' && Number.isFinite(rawBoard.totalDelivered)
        ? Math.max(0, Math.floor(rawBoard.totalDelivered))
        : 0,
    totalContractsCompleted:
      typeof rawBoard?.totalContractsCompleted === 'number' &&
      Number.isFinite(rawBoard.totalContractsCompleted)
        ? Math.max(0, Math.floor(rawBoard.totalContractsCompleted))
        : 0,
    deliveryScore:
      typeof rawBoard?.deliveryScore === 'number' && Number.isFinite(rawBoard.deliveryScore)
        ? Math.max(0, Math.floor(rawBoard.deliveryScore))
        : 0,
    activeContract: rawBoard?.activeContract ?? null,
    completedContractWeeks: Array.isArray(rawBoard?.completedContractWeeks)
      ? rawBoard.completedContractWeeks
      : [],
    nextOrderSeq:
      typeof rawBoard?.nextOrderSeq === 'number' && Number.isFinite(rawBoard.nextOrderSeq)
        ? Math.max(4, Math.floor(rawBoard.nextOrderSeq))
        : defaultBoard.nextOrderSeq,
  };

  const defaultSk = createInitialSecretKitchenState();
  const rawSk = parsed.secretKitchen;
  const mergedSecretKitchen = {
    ...defaultSk,
    ...(rawSk ?? {}),
    totalRuns:
      typeof rawSk?.totalRuns === 'number' && Number.isFinite(rawSk.totalRuns)
        ? Math.max(0, Math.floor(rawSk.totalRuns))
        : 0,
    totalServedInRush:
      typeof rawSk?.totalServedInRush === 'number' && Number.isFinite(rawSk.totalServedInRush)
        ? Math.max(0, Math.floor(rawSk.totalServedInRush))
        : 0,
    totalStars:
      typeof rawSk?.totalStars === 'number' && Number.isFinite(rawSk.totalStars)
        ? Math.max(0, Math.floor(rawSk.totalStars))
        : 0,
    bestScoreByChallenge:
      rawSk?.bestScoreByChallenge && typeof rawSk.bestScoreByChallenge === 'object'
        ? { ...rawSk.bestScoreByChallenge }
        : {},
    bestStarsByChallenge:
      rawSk?.bestStarsByChallenge && typeof rawSk.bestStarsByChallenge === 'object'
        ? { ...rawSk.bestStarsByChallenge }
        : {},
    highCombo:
      typeof rawSk?.highCombo === 'number' && Number.isFinite(rawSk.highCombo)
        ? Math.max(0, Math.floor(rawSk.highCombo))
        : 0,
    cooldownSeconds:
      typeof rawSk?.cooldownSeconds === 'number' && Number.isFinite(rawSk.cooldownSeconds)
        ? Math.max(0, rawSk.cooldownSeconds)
        : 0,
    runsToday:
      typeof rawSk?.runsToday === 'number' && Number.isFinite(rawSk.runsToday)
        ? Math.max(0, Math.floor(rawSk.runsToday))
        : 0,
    lastRunDay:
      typeof rawSk?.lastRunDay === 'number' && Number.isFinite(rawSk.lastRunDay) && rawSk.lastRunDay >= 1
        ? Math.floor(rawSk.lastRunDay)
        : dayNumber,
    pendingSummary: rawSk?.pendingSummary ?? null,
  };

  // Wave 1: Graphics quality
  const mergedGraphicsQuality: GraphicsQuality =
    parsed.graphicsQuality === 'low' ||
    parsed.graphicsQuality === 'medium' ||
    parsed.graphicsQuality === 'high'
      ? parsed.graphicsQuality
      : defaults.graphicsQuality;

  // Wave 1: Build Mode per-branch layouts (safely migrated & synced with branch.tablesOwned)
  const validFloorIds = new Set(FLOOR_THEMES.map((t) => t.id));
  const validWallIds = new Set(WALL_THEMES.map((t) => t.id));
  const layoutsByBranch = {} as Record<BranchId, BranchBuildLayout>;
  for (const bId of BRANCH_ORDER) {
    const rawLayout = parsed.buildMode?.layoutsByBranch?.[bId];
    const ownedTables = mergedBranches[bId]?.tablesOwned ?? 3;
    if (rawLayout && Array.isArray(rawLayout.items)) {
      const sanitizedItems: PlacedFurnitureItem[] = rawLayout.items
        .filter((it) => it && typeof it.id === 'string' && it.kind in FURNITURE_CATALOG)
        .map((it) => ({
          id: it.id,
          kind: it.kind,
          ix: typeof it.ix === 'number' && Number.isFinite(it.ix) ? it.ix : 2.0,
          iy: typeof it.iy === 'number' && Number.isFinite(it.iy) ? it.iy : 3.0,
          rotation:
            it.rotation === 0 || it.rotation === 90 || it.rotation === 180 || it.rotation === 270
              ? it.rotation
              : 0,
          ...(typeof it.tableSlotIndex === 'number' ? { tableSlotIndex: it.tableSlotIndex } : {}),
        }));
      const baseLayout: BranchBuildLayout = {
        floorThemeId: validFloorIds.has(rawLayout.floorThemeId) ? rawLayout.floorThemeId : 'default',
        wallThemeId: validWallIds.has(rawLayout.wallThemeId) ? rawLayout.wallThemeId : 'default',
        items: sanitizedItems,
      };
      layoutsByBranch[bId] = syncBranchTablesWithLayout(baseLayout, bId, ownedTables);
    } else {
      layoutsByBranch[bId] = createDefaultBranchLayout(bId, ownedTables);
    }
  }

  // Wave 1: Storyboard progress
  const defaultStoryboard = createInitialStoryboardState();
  const rawSb = parsed.storyboard;
  const mergedStoryboard = {
    seenSequenceIds: Array.isArray(rawSb?.seenSequenceIds)
      ? rawSb.seenSequenceIds.filter((s): s is string => typeof s === 'string')
      : defaultStoryboard.seenSequenceIds,
    readingSpeed:
      rawSb?.readingSpeed === 'slow' ||
      rawSb?.readingSpeed === 'normal' ||
      rawSb?.readingSpeed === 'fast'
        ? rawSb.readingSpeed
        : defaultStoryboard.readingSpeed,
    autoAdvance:
      typeof rawSb?.autoAdvance === 'boolean' ? rawSb.autoAdvance : defaultStoryboard.autoAdvance,
  };

  // Wave 1: Tutorial progress (veteran pre-v11 saves with served orders start with main tour marked completed)
  const defaultTutorial = createInitialTutorialState();
  const rawTut = parsed.tutorial;
  const isReturningVeteran = !rawTut && typeof parsed.totalServed === 'number' && parsed.totalServed > 0;
  const mergedTutorial = rawTut
    ? {
        completed: Boolean(rawTut.completed),
        skipped: Boolean(rawTut.skipped),
        currentStepIndex:
          typeof rawTut.currentStepIndex === 'number' && Number.isFinite(rawTut.currentStepIndex)
            ? Math.max(0, Math.min(TUTORIAL_STEPS.length, Math.floor(rawTut.currentStepIndex)))
            : 0,
        seenHints: Array.isArray(rawTut.seenHints)
          ? rawTut.seenHints.filter((h): h is string => typeof h === 'string')
          : [],
      }
    : isReturningVeteran
    ? {
        ...defaultTutorial,
        completed: true,
        currentStepIndex: TUTORIAL_STEPS.length,
      }
    : defaultTutorial;

  // Wave 1: Financial Reports
  const activeBranchId: BranchId =
    parsed.activeBranch && parsed.activeBranch in mergedBranches
      ? parsed.activeBranch
      : defaults.activeBranch;
  const defaultReports = createInitialFinancialReportsState(
    dayNumber,
    activeBranchId,
    typeof parsed.money === 'number' ? parsed.money : defaults.money
  );
  const rawRep = parsed.reports;
  const mergedItemSales = { ...defaultReports.itemSales };
  if (rawRep?.itemSales && typeof rawRep.itemSales === 'object') {
    for (const mId of MENU_ORDER) {
      const entry = rawRep.itemSales[mId];
      if (entry && typeof entry === 'object') {
        mergedItemSales[mId] = {
          count: typeof entry.count === 'number' && Number.isFinite(entry.count) ? Math.max(0, Math.floor(entry.count)) : 0,
          revenue: typeof entry.revenue === 'number' && Number.isFinite(entry.revenue) ? Math.max(0, Math.round(entry.revenue)) : 0,
        };
      }
    }
  }
  const mergedBranchStats = { ...defaultReports.branchStats };
  if (rawRep?.branchStats && typeof rawRep.branchStats === 'object') {
    for (const bId of BRANCH_ORDER) {
      const entry = rawRep.branchStats[bId];
      if (entry && typeof entry === 'object') {
        mergedBranchStats[bId] = {
          income: typeof entry.income === 'number' && Number.isFinite(entry.income) ? Math.max(0, Math.round(entry.income)) : 0,
          expenses: typeof entry.expenses === 'number' && Number.isFinite(entry.expenses) ? Math.max(0, Math.round(entry.expenses)) : 0,
          orders: typeof entry.orders === 'number' && Number.isFinite(entry.orders) ? Math.max(0, Math.floor(entry.orders)) : 0,
          tips: typeof entry.tips === 'number' && Number.isFinite(entry.tips) ? Math.max(0, Math.round(entry.tips)) : 0,
        };
      }
    }
  }
  const mergedReports = {
    dailyHistory: Array.isArray(rawRep?.dailyHistory)
      ? rawRep.dailyHistory.slice(-MAX_DAILY_HISTORY_DAYS)
      : defaultReports.dailyHistory,
    currentDay: {
      ...defaultReports.currentDay,
      ...(rawRep?.currentDay ?? {}),
      dayNumber:
        typeof rawRep?.currentDay?.dayNumber === 'number' && Number.isFinite(rawRep.currentDay.dayNumber)
          ? Math.max(1, Math.floor(rawRep.currentDay.dayNumber))
          : dayNumber,
      branchId:
        rawRep?.currentDay?.branchId && rawRep.currentDay.branchId in mergedBranches
          ? rawRep.currentDay.branchId
          : activeBranchId,
    },
    itemSales: mergedItemSales,
    peakHours: {
      morning: {
        ...defaultReports.peakHours.morning,
        ...(rawRep?.peakHours?.morning ?? {}),
      },
      afternoon: {
        ...defaultReports.peakHours.afternoon,
        ...(rawRep?.peakHours?.afternoon ?? {}),
      },
      night: {
        ...defaultReports.peakHours.night,
        ...(rawRep?.peakHours?.night ?? {}),
      },
    },
    branchStats: mergedBranchStats,
    lifetime: {
      ...defaultReports.lifetime,
      ...(rawRep?.lifetime ?? {}),
      highestCash: Math.max(
        defaultReports.lifetime.highestCash,
        typeof rawRep?.lifetime?.highestCash === 'number' ? Math.round(rawRep.lifetime.highestCash) : 0,
        typeof parsed.money === 'number' ? Math.round(parsed.money) : 0
      ),
    },
  };

  // Wave 2: Inventory & Suppliers
  const defaultInv = createInitialInventoryState();
  const rawInv = parsed.inventory;
  const mergedStock = { ...defaultInv.stock };
  const mergedQuality = { ...defaultInv.qualityByMaterial };
  if (rawInv?.stock && typeof rawInv.stock === 'object') {
    for (const mat of RAW_MATERIAL_ORDER) {
      const val = rawInv.stock[mat];
      if (typeof val === 'number' && Number.isFinite(val)) {
        mergedStock[mat] = Math.max(0, Math.floor(val));
      }
    }
  }
  if (rawInv?.qualityByMaterial && typeof rawInv.qualityByMaterial === 'object') {
    for (const mat of RAW_MATERIAL_ORDER) {
      const q = rawInv.qualityByMaterial[mat];
      if (q && q in SUPPLIERS) {
        mergedQuality[mat] = q as SupplierTierId;
      }
    }
  }
  const mergedInventory = {
    stock: mergedStock,
    qualityByMaterial: mergedQuality,
    activeSupplier:
      rawInv?.activeSupplier && rawInv.activeSupplier in SUPPLIERS
        ? (rawInv.activeSupplier as SupplierTierId)
        : defaultInv.activeSupplier,
    storageUpgradeLevel:
      typeof rawInv?.storageUpgradeLevel === 'number' && Number.isFinite(rawInv.storageUpgradeLevel)
        ? Math.max(0, Math.min(MAX_STORAGE_UPGRADE_LEVEL, Math.floor(rawInv.storageUpgradeLevel)))
        : defaultInv.storageUpgradeLevel,
    alertedLowMaterials: Array.isArray(rawInv?.alertedLowMaterials)
      ? rawInv.alertedLowMaterials.filter((m): m is RawMaterialId => RAW_MATERIAL_ORDER.includes(m))
      : [],
    totalPurchases:
      typeof rawInv?.totalPurchases === 'number' && Number.isFinite(rawInv.totalPurchases)
        ? Math.max(0, Math.floor(rawInv.totalPurchases))
        : 0,
    totalSpentOnSupplies:
      typeof rawInv?.totalSpentOnSupplies === 'number' && Number.isFinite(rawInv.totalSpentOnSupplies)
        ? Math.max(0, Math.round(rawInv.totalSpentOnSupplies))
        : 0,
  };

  // Wave 2: Research Tree
  const defaultResearch = createInitialResearchState();
  const rawRes = parsed.research;
  const completedResearchIds = Array.isArray(rawRes?.completedIds)
    ? Array.from(
        new Set(rawRes.completedIds.filter((id): id is string => typeof id === 'string' && id in RESEARCH_BY_ID))
      )
    : defaultResearch.completedIds;
  const rawJob = rawRes?.activeJob;
  const validActiveJob =
    rawJob &&
    typeof rawJob.researchId === 'string' &&
    rawJob.researchId in RESEARCH_BY_ID &&
    !completedResearchIds.includes(rawJob.researchId)
      ? {
          researchId: rawJob.researchId,
          startedAt:
            typeof rawJob.startedAt === 'number' && Number.isFinite(rawJob.startedAt)
              ? rawJob.startedAt
              : now,
          remainingSeconds:
            typeof rawJob.remainingSeconds === 'number' && Number.isFinite(rawJob.remainingSeconds)
              ? Math.max(0, rawJob.remainingSeconds)
              : RESEARCH_BY_ID[rawJob.researchId].durationSeconds,
          durationSeconds:
            typeof rawJob.durationSeconds === 'number' && Number.isFinite(rawJob.durationSeconds)
              ? Math.max(1, rawJob.durationSeconds)
              : RESEARCH_BY_ID[rawJob.researchId].durationSeconds,
        }
      : null;
  const mergedResearch = {
    completedIds: completedResearchIds,
    activeJob: validActiveJob,
    totalCompleted: completedResearchIds.length,
  };

  // Wave 2: Branch Specializations
  const defaultSpecs = createInitialSpecializationsState();
  const rawSpecs = parsed.specializations?.byBranch;
  const mergedSpecsByBranch = {} as Record<BranchId, BranchSpecializationEntry>;
  for (const bId of BRANCH_ORDER) {
    const rawEntry = rawSpecs?.[bId];
    const specId: BranchSpecializationId =
      rawEntry?.specializationId && rawEntry.specializationId in BRANCH_SPECIALIZATIONS
        ? rawEntry.specializationId
        : defaultSpecs.byBranch[bId].specializationId;
    mergedSpecsByBranch[bId] = {
      specializationId: specId,
      cooldownRemainingSeconds:
        typeof rawEntry?.cooldownRemainingSeconds === 'number' &&
        Number.isFinite(rawEntry.cooldownRemainingSeconds)
          ? Math.max(0, rawEntry.cooldownRemainingSeconds)
          : 0,
      switchCount:
        typeof rawEntry?.switchCount === 'number' && Number.isFinite(rawEntry.switchCount)
          ? Math.max(0, Math.floor(rawEntry.switchCount))
          : 0,
    };
  }

  return {
    ...defaults,
    ...parsed,
    version: 13,
    dayNumber,
    rareTokens:
      typeof parsed.rareTokens === 'number' && Number.isFinite(parsed.rareTokens)
        ? parsed.rareTokens
        : defaults.rareTokens,
    branches: mergedBranches,
    menuPrices: {
      ...defaults.menuPrices,
      ...(parsed.menuPrices ?? {}),
    },
    unlockedMenuItems: {
      ...defaults.unlockedMenuItems,
      ...(parsed.unlockedMenuItems ?? {}),
    },
    staffLevels: {
      ...defaults.staffLevels,
      ...(parsed.staffLevels ?? {}),
    },
    staffProfiles: mergedStaffProfiles,
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : defaults.notifications,
    ownedCars: Array.isArray(parsed.ownedCars) ? parsed.ownedCars : defaults.ownedCars,
    season: mergedSeason,
    seasonAutoCycle:
      typeof parsed.seasonAutoCycle === 'boolean' ? parsed.seasonAutoCycle : defaults.seasonAutoCycle,
    displayMode:
      parsed.displayMode === 'auto' ||
      parsed.displayMode === 'mobile' ||
      parsed.displayMode === 'desktop'
        ? parsed.displayMode
        : defaults.displayMode,
    story: mergedStory,
    missions: mergedMissions,
    pets: {
      ...defaults.pets,
      ...(parsed.pets ?? {}),
    },
    prestige: {
      ...defaults.prestige,
      ...(parsed.prestige ?? {}),
    },
    celebrities: {
      ...defaults.celebrities,
      ...(parsed.celebrities ?? {}),
      visitsById:
        parsed.celebrities?.visitsById && typeof parsed.celebrities.visitsById === 'object'
          ? parsed.celebrities.visitsById
          : defaults.celebrities.visitsById,
      autographs: Array.isArray(parsed.celebrities?.autographs)
        ? parsed.celebrities.autographs
        : defaults.celebrities.autographs,
      activeVisit: parsed.celebrities?.activeVisit ?? null,
      activeBoost: parsed.celebrities?.activeBoost ?? null,
    },
    derbyMatch: {
      ...defaults.derbyMatch,
      ...(parsed.derbyMatch ?? {}),
    },
    adState: {
      ...defaults.adState,
      ...(parsed.adState ?? {}),
      recentTimestamps: Array.isArray(parsed.adState?.recentTimestamps)
        ? parsed.adState.recentTimestamps
        : defaults.adState.recentTimestamps,
    },
    economicEvents: {
      ...defaults.economicEvents,
      ...(parsed.economicEvents ?? {}),
      neighborhoodRelation:
        typeof parsed.economicEvents?.neighborhoodRelation === 'number' &&
        Number.isFinite(parsed.economicEvents.neighborhoodRelation)
          ? Math.max(0, Math.min(100, Math.round(parsed.economicEvents.neighborhoodRelation)))
          : defaults.economicEvents.neighborhoodRelation,
      activeEventId: parsed.economicEvents?.activeEventId ?? null,
      pendingFollowUpId: parsed.economicEvents?.pendingFollowUpId ?? null,
      nextEventCooldownSeconds:
        typeof parsed.economicEvents?.nextEventCooldownSeconds === 'number' &&
        Number.isFinite(parsed.economicEvents.nextEventCooldownSeconds)
          ? parsed.economicEvents.nextEventCooldownSeconds
          : defaults.economicEvents.nextEventCooldownSeconds,
      eventCooldownsById:
        parsed.economicEvents?.eventCooldownsById &&
        typeof parsed.economicEvents.eventCooldownsById === 'object'
          ? parsed.economicEvents.eventCooldownsById
          : defaults.economicEvents.eventCooldownsById,
      activeEffects: Array.isArray(parsed.economicEvents?.activeEffects)
        ? parsed.economicEvents.activeEffects
        : defaults.economicEvents.activeEffects,
      history: Array.isArray(parsed.economicEvents?.history)
        ? parsed.economicEvents.history
        : defaults.economicEvents.history,
      lastDecision: parsed.economicEvents?.lastDecision ?? null,
    },
    antiques: {
      ...defaults.antiques,
      ...(parsed.antiques ?? {}),
      unlockedById: rawUnlockedAntiques,
      shards:
        typeof parsed.antiques?.shards === 'number' && Number.isFinite(parsed.antiques.shards)
          ? Math.max(0, Math.floor(parsed.antiques.shards))
          : defaults.antiques.shards,
      cratesOpened:
        typeof parsed.antiques?.cratesOpened === 'number' &&
        Number.isFinite(parsed.antiques.cratesOpened)
          ? Math.max(0, Math.floor(parsed.antiques.cratesOpened))
          : defaults.antiques.cratesOpened,
      lastDailyGiftDay:
        typeof parsed.antiques?.lastDailyGiftDay === 'number' &&
        Number.isFinite(parsed.antiques.lastDailyGiftDay)
          ? Math.max(0, Math.floor(parsed.antiques.lastDailyGiftDay))
          : defaults.antiques.lastDailyGiftDay,
      recentUnlockId: parsed.antiques?.recentUnlockId ?? null,
    },
    talents: mergedTalents,
    seasonPass: mergedSeasonPass,
    neighborhoodBoard: mergedNeighborhoodBoard,
    secretKitchen: mergedSecretKitchen,
    graphicsQuality: mergedGraphicsQuality,
    buildMode: { layoutsByBranch },
    storyboard: mergedStoryboard,
    tutorial: mergedTutorial,
    reports: mergedReports,
    inventory: mergedInventory,
    research: mergedResearch,
    specializations: { byBranch: mergedSpecsByBranch },
    worldMap: normalizeWorldMapState(parsed.worldMap),
  };
}

const SAVE_TEXT_PREFIX = 'QAHWA_SAVE_V1:';

function utf8ToBase64(str: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8').toString('base64');
  }
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function exportSaveToText(state: PersistentGameState): string {
  const payload: PersistentGameState = {
    ...state,
    lastSavedAt: Date.now(),
  };
  return `${SAVE_TEXT_PREFIX}${utf8ToBase64(JSON.stringify(payload))}`;
}

export function importSaveFromText(
  rawText: string,
  now: number = Date.now()
): { ok: true; state: PersistentGameState } | { ok: false; error: string } {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    return { ok: false, error: 'النص فاضي! الصق كود الحفظ الأول.' };
  }

  let jsonText = trimmed;
  if (trimmed.startsWith(SAVE_TEXT_PREFIX)) {
    try {
      jsonText = base64ToUtf8(trimmed.slice(SAVE_TEXT_PREFIX.length).trim());
    } catch {
      return { ok: false, error: 'كود الحفظ غير سليم أو ناقص. اتأكد إنك نسخته بالكامل.' };
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'صيغة الحفظ غير صحيحة — مش قادر أقرأ البيانات.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'ملف الحفظ تالف.' };
  }

  const candidate = parsed as Partial<PersistentGameState>;
  const hasCoreField =
    typeof candidate.money === 'number' ||
    typeof candidate.dayNumber === 'number' ||
    typeof candidate.activeBranch === 'string' ||
    typeof candidate.version === 'number';
  if (!hasCoreField) {
    return { ok: false, error: 'الكود ده مش حفظ خاص بلعبة «قهوة المعلم».' };
  }

  const migrated = migrateGameState(candidate, now);
  migrated.lastSavedAt = now;
  return { ok: true, state: migrated };
}

export function loadGameState(): {
  state: PersistentGameState;
  offlineReport: OfflineReport | null;
  wasLoadedFromSave: boolean;
} {
  const now = Date.now();
  try {
    if (typeof window === 'undefined') {
      return { state: createInitialPersistentState(now), offlineReport: null, wasLoadedFromSave: false };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createInitialPersistentState(now), offlineReport: null, wasLoadedFromSave: false };
    }
    const parsed = JSON.parse(raw) as Partial<PersistentGameState>;
    const merged = migrateGameState(parsed, now);

    const elapsedSeconds = Math.max(0, (now - (merged.lastSavedAt || now)) / 1000);
    const report = calculateOfflineProgress(merged, elapsedSeconds, now);
    if (report) {
      const updated = applyOfflineReport(merged, report, now);
      return { state: updated, offlineReport: report, wasLoadedFromSave: true };
    }

    return { state: merged, offlineReport: null, wasLoadedFromSave: true };
  } catch {
    return { state: createInitialPersistentState(now), offlineReport: null, wasLoadedFromSave: false };
  }
}

export function clearSavedGame(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}
