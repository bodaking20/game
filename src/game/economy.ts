import {
  BRANCH_CONFIG,
  CAR_CONFIG,
  ECONOMY_CONFIG,
  MENU_CONFIG,
  MENU_ORDER,
  STAFF_CONFIG,
} from './config';
import { WEATHER_CONFIG } from './weather';
import {
  createInitialMissionsState,
  createInitialStoryState,
  getActiveEmergencyTrafficBoost,
} from './storyMissions';
import {
  createInitialAdState,
} from './adService';
import {
  createInitialCelebritiesState,
  createInitialDerbyMatchState,
  getCelebrityBoostMultipliers,
  TV_UPGRADE_CONFIG,
} from './celebrities';
import {
  createInitialAntiquesState,
  getAntiqueBonuses,
} from './antiques';
import {
  createInitialTalentState,
  getTalentBonuses,
} from './talents';
import {
  createInitialSeasonPassState,
  getSeasonPassBonuses,
} from './seasonPass';
import {
  createInitialNeighborhoodBoardState,
  getNeighborhoodBoardBonuses,
} from './neighborhoodBoard';
import {
  createInitialSecretKitchenState,
  getSecretKitchenBonuses,
} from './secretKitchen';
import {
  createInitialEconomicEventsState,
  getEconomicMultipliers,
} from './economicEvents';
import {
  createInitialBuildModeState,
  getBuildModeDecorMoodBonus,
} from './buildMode';
import { createInitialFinancialReportsState } from './reports';
import { createInitialStoryboardState } from './storyboard';
import { createInitialTutorialState } from './tutorial';
import {
  createInitialInventoryState,
  getInventoryQualityBonuses,
  getMenuItemStockStatus,
} from './inventory';
import { createInitialResearchState, getResearchBonuses } from './research';
import {
  BRANCH_SPECIALIZATIONS,
  createInitialSpecializationsState,
  getActiveBranchSpecialization,
} from './specializations';
import {
  createInitialWorldMapState,
  getActiveDistrictLandmarkBonuses,
} from './worldMap';
import {
  createInitialPetState,
  createInitialPrestigeState,
  createInitialStaffProfiles,
  getAverageStaffMood,
  getPrestigeEarningsMultiplier,
  getSeasonConfig,
  getStaffDailyWageWithBonus,
  getStaffEffectiveMistakeDelta,
  getStaffEffectiveSpeedMultiplier,
  ROOFTOP_CONFIG,
} from './phase2';
import type {
  BranchId,
  MenuItemId,
  PersistentGameState,
  StaffProfileState,
  StaffRole,
  StaffTierConfig,
} from './types';

export function getStaffTier(role: StaffRole, level: number): StaffTierConfig | null {
  if (level <= 0) return null;
  const tiers = STAFF_CONFIG[role].tiers;
  const idx = Math.max(0, Math.min(tiers.length - 1, level - 1));
  return tiers[idx];
}

export function getNextStaffTier(role: StaffRole, currentLevel: number): StaffTierConfig | null {
  const tiers = STAFF_CONFIG[role].tiers;
  if (currentLevel >= tiers.length) return null;
  return tiers[currentLevel]; // 0-indexed: level 0 -> tiers[0], level 1 -> tiers[1]
}

export function getTotalDailyWages(
  staffLevels: Record<StaffRole, number>,
  staffProfiles?: Record<StaffRole, StaffProfileState>,
  wageCostMultiplier: number = 1
): number {
  let total = 0;
  for (const role of Object.keys(STAFF_CONFIG) as StaffRole[]) {
    const tier = getStaffTier(role, staffLevels[role]);
    if (tier) {
      const wageBonusLevel = staffProfiles?.[role]?.wageBonusLevel ?? 0;
      total += getStaffDailyWageWithBonus(tier.dailyWage, wageBonusLevel);
    }
  }
  return Math.max(0, Math.round(total * wageCostMultiplier));
}

export function getTableCost(
  currentTablesOwned: number,
  discountMultiplier: number = 1
): number {
  const purchasedExtra = Math.max(0, currentTablesOwned - 3);
  return Math.round(
    ECONOMY_CONFIG.tableBaseCost *
      Math.pow(ECONOMY_CONFIG.tableCostGrowth, purchasedExtra) *
      discountMultiplier
  );
}

export function getNasbaUpgradeCost(
  currentLevel: number,
  discountMultiplier: number = 1
): number {
  return Math.round(
    ECONOMY_CONFIG.nasbaUpgradeBaseCost *
      Math.pow(ECONOMY_CONFIG.nasbaUpgradeCostGrowth, currentLevel) *
      discountMultiplier
  );
}

export function getOptimalPrice(
  itemId: MenuItemId,
  branchId: BranchId,
  specializationId?: keyof typeof BRANCH_SPECIALIZATIONS
): number {
  const item = MENU_CONFIG[itemId];
  const branch = BRANCH_CONFIG[branchId];
  const specBonus = specializationId
    ? BRANCH_SPECIALIZATIONS[specializationId]?.priceToleranceBonus ?? 0
    : 0;
  return Math.round(item.basePrice * (branch.priceToleranceMultiplier + specBonus));
}

export interface PriceEvaluation {
  ratio: number;
  demandMultiplier: number; // 0.25 .. 1.45
  satisfactionDelta: number; // -0.18 .. +0.08
  verdictLabel: string;
  tone: 'great' | 'fair' | 'high' | 'gouging';
}

export function evaluateMenuPrice(
  itemId: MenuItemId,
  price: number,
  branchId: BranchId,
  specializationId?: keyof typeof BRANCH_SPECIALIZATIONS
): PriceEvaluation {
  const optimal = getOptimalPrice(itemId, branchId, specializationId);
  const ratio = price / Math.max(1, optimal);

  if (ratio <= 0.85) {
    return {
      ratio,
      demandMultiplier: 1.38,
      satisfactionDelta: 0.06,
      verdictLabel: 'سعر لقطة — زحمة رهيبة',
      tone: 'great',
    };
  }
  if (ratio <= 1.15) {
    return {
      ratio,
      demandMultiplier: 1.05,
      satisfactionDelta: 0.02,
      verdictLabel: 'سعر مظبوط ومحبوب',
      tone: 'fair',
    };
  }
  if (ratio <= 1.45) {
    return {
      ratio,
      demandMultiplier: 0.72,
      satisfactionDelta: -0.05,
      verdictLabel: 'غالي شوية على الزباين',
      tone: 'high',
    };
  }
  return {
    ratio,
    demandMultiplier: 0.35,
    satisfactionDelta: -0.14,
    verdictLabel: 'نار! الزباين بتشتكي',
    tone: 'gouging',
  };
}

export function getAvailableMenuItems(state: PersistentGameState): MenuItemId[] {
  return MENU_ORDER.filter((id) => {
    if (!state.unlockedMenuItems[id]) return false;
    const cfg = MENU_CONFIG[id];
    if (cfg.requiresShishaMaster && state.staffLevels.shisha_master <= 0) return false;
    if (!getMenuItemStockStatus(state, id).inStock) return false;
    return true;
  });
}

export function calculateAverageDemandMultiplier(state: PersistentGameState): number {
  const available = getAvailableMenuItems(state);
  if (available.length === 0) return 0.55;
  const activeSpecId = getActiveBranchSpecialization(state).id;
  let sum = 0;
  for (const id of available) {
    sum += evaluateMenuPrice(id, state.menuPrices[id], state.activeBranch, activeSpecId).demandMultiplier;
  }
  return sum / available.length;
}

export function isEncroachingSidewalk(state: PersistentGameState): boolean {
  const branch = state.branches[state.activeBranch];
  return branch.tablesOwned > ECONOMY_CONFIG.maxIndoorTablesWithoutPermit && !branch.hasSidewalkPermit;
}

export function calculateShopMood(state: PersistentGameState): number {
  const floorTier = getStaffTier('floor_keeper', state.staffLevels.floor_keeper);
  const sabiTier = getStaffTier('sabi', state.staffLevels.sabi);
  const baristaTier = getStaffTier('barista', state.staffLevels.barista);
  const shishaTier = getStaffTier('shisha_master', state.staffLevels.shisha_master);
  const branch = state.branches[state.activeBranch];
  const weatherCfg = WEATHER_CONFIG[state.weather ?? 'sunny'];
  const seasonCfg = getSeasonConfig(state.season);

  let mood = 48;
  mood += floorTier?.moodBonus ?? 0;
  mood += (sabiTier?.moodBonus ?? 0) * 0.5;
  mood += (baristaTier?.moodBonus ?? 0) * 0.35;
  mood += (shishaTier?.moodBonus ?? 0) * 0.3;
  mood += (branch.cleanliness - 60) * 0.35;
  mood += weatherCfg.moodBonus;
  mood += seasonCfg.moodBonus;

  if (branch.hasRooftopLounge) {
    mood += ROOFTOP_CONFIG.moodBonus;
  }
  if (branch.hasTv) {
    mood += TV_UPGRADE_CONFIG.moodBonus;
  }
  mood += getEconomicMultipliers(state).moodBonus;
  mood += getAntiqueBonuses(state).moodBonus;
  mood += getTalentBonuses(state).moodBonus;
  mood += getSeasonPassBonuses(state).moodBonus;
  mood += getBuildModeDecorMoodBonus(state);
  mood += getInventoryQualityBonuses(state).moodBonus;
  mood += getResearchBonuses(state).moodBonus;
  mood += getActiveBranchSpecialization(state).moodBonus;
  mood += getActiveDistrictLandmarkBonuses(state).moodBonus;

  // Staff morale & vitality gently influence shop atmosphere
  const avgStaffMood = getAverageStaffMood(state);
  mood += (avgStaffMood - 80) * 0.22;

  // Unpaid wages dampen staff morale and shop mood
  if (state.unpaidWages > 0) {
    mood -= Math.min(20, state.daysSinceLastWagePaid * 6);
  }

  // Price fairness impact
  const available = getAvailableMenuItems(state);
  if (available.length > 0) {
    let avgSat = 0;
    for (const id of available) {
      avgSat += evaluateMenuPrice(id, state.menuPrices[id], state.activeBranch).satisfactionDelta;
    }
    mood += (avgSat / available.length) * 110;
  }

  return Math.round(Math.max(15, Math.min(100, mood)));
}

export function calculateCustomerArrivalInterval(state: PersistentGameState): number {
  const branch = BRANCH_CONFIG[state.activeBranch];
  const car = CAR_CONFIG[state.activeCar];
  const weatherCfg = WEATHER_CONFIG[state.weather ?? 'sunny'];
  const seasonCfg = getSeasonConfig(state.season);
  const demand = calculateAverageDemandMultiplier(state);
  const mood = calculateShopMood(state);

  const effectiveRep = Math.min(5.5, state.reputation + car.prestigeBonus);
  const repFactor = 0.65 + (effectiveRep / 5) * 0.95;
  const moodFactor = 0.75 + (mood / 100) * 0.5;

  const emergencyBoost = getActiveEmergencyTrafficBoost(state);
  const modernBonus = state.story?.endingChoice === 'modern' ? 1.1 : 1;
  const celebBoost = getCelebrityBoostMultipliers(state);
  const econMult = getEconomicMultipliers(state);
  const antiqueBonus = getAntiqueBonuses(state);
  const talentBonus = getTalentBonuses(state);
  const seasonPassBonus = getSeasonPassBonuses(state);
  const researchBonus = getResearchBonuses(state);
  const specCfg = getActiveBranchSpecialization(state);
  const landmarkBonus = getActiveDistrictLandmarkBonuses(state);
  const branchProg = state.branches[state.activeBranch];
  const derbyBoost =
    state.derbyMatch?.active && branchProg?.hasTv
      ? TV_UPGRADE_CONFIG.matchTrafficMultiplier * specCfg.matchExtraTrafficMultiplier
      : 1;
  const rate =
    branch.trafficMultiplier *
    weatherCfg.trafficMultiplier *
    seasonCfg.trafficMultiplier *
    emergencyBoost *
    modernBonus *
    celebBoost.traffic *
    econMult.traffic *
    antiqueBonus.trafficMultiplier *
    talentBonus.trafficMultiplier *
    seasonPassBonus.trafficMultiplier *
    researchBonus.trafficMultiplier *
    specCfg.trafficMultiplier *
    landmarkBonus.trafficMultiplier *
    derbyBoost *
    demand *
    repFactor *
    moodFactor;
  const interval = ECONOMY_CONFIG.baseCustomerArrivalSeconds / Math.max(0.35, rate);
  return Math.max(1.05, Math.min(11.5, interval));
}

export function calculatePrepDuration(state: PersistentGameState, itemId: MenuItemId): number {
  const item = MENU_CONFIG[itemId];
  const branch = state.branches[state.activeBranch];
  const isShisha = item.category === 'shisha';
  const role: StaffRole = isShisha ? 'shisha_master' : 'barista';
  const tier = getStaffTier(role, Math.max(1, state.staffLevels[role]));
  const staffSpeed = tier?.speedMultiplier ?? 1;
  const profileSpeed = getStaffEffectiveSpeedMultiplier(state, role);
  const celebBoost = getCelebrityBoostMultipliers(state);
  const antiqueBonus = getAntiqueBonuses(state);
  const talentBonus = getTalentBonuses(state);
  const seasonPassBonus = getSeasonPassBonuses(state);
  const boardBonus = getNeighborhoodBoardBonuses(state);
  const secretKitchenBonus = getSecretKitchenBonuses(state);
  const researchBonus = getResearchBonuses(state);
  const researchSpeed = isShisha
    ? researchBonus.prepSpeedMultiplier * researchBonus.shishaSpeedMultiplier
    : researchBonus.prepSpeedMultiplier;
  const nasbaBonus = 1 + branch.nasbaUpgradeLevel * ECONOMY_CONFIG.nasbaSpeedBonusPerLevel;
  const moralePenalty = state.unpaidWages > 0 ? 0.85 : 1.0;

  return Math.max(
    0.85,
    item.basePrepSeconds /
      (staffSpeed *
        profileSpeed *
        celebBoost.speed *
        antiqueBonus.prepSpeedMultiplier *
        talentBonus.prepSpeedMultiplier *
        seasonPassBonus.prepSpeedMultiplier *
        boardBonus.prepSpeedMultiplier *
        secretKitchenBonus.prepSpeedMultiplier *
        researchSpeed *
        nasbaBonus *
        moralePenalty)
  );
}

export function calculateMistakeChance(state: PersistentGameState, itemId: MenuItemId): number {
  const item = MENU_CONFIG[itemId];
  const role: StaffRole = item.category === 'shisha' ? 'shisha_master' : 'barista';
  const tier = getStaffTier(role, Math.max(1, state.staffLevels[role]));
  const sabiTier = getStaffTier('sabi', state.staffLevels.sabi);
  const talentBonus = getTalentBonuses(state);
  const researchBonus = getResearchBonuses(state);
  const invQuality = getInventoryQualityBonuses(state, itemId);

  const reduction = Math.min(
    0.92,
    (tier?.mistakeReduction ?? 0) +
      (sabiTier?.mistakeReduction ?? 0) * 0.35 +
      talentBonus.mistakeReduction +
      researchBonus.mistakeReduction
  );
  const wagePenalty = state.unpaidWages > 0 ? 0.08 : 0;
  const profileDelta = getStaffEffectiveMistakeDelta(state, role);

  return Math.max(
    0.02,
    Math.min(
      0.48,
      ECONOMY_CONFIG.baseMistakeChance * (1 - reduction) +
        wagePenalty +
        profileDelta +
        invQuality.mistakeDelta
    )
  );
}

export function updateReputation(currentRep: number, delta: number): number {
  return Math.round(Math.max(1.0, Math.min(5.0, currentRep + delta)) * 100) / 100;
}

export function calculateTipAmount(
  state: PersistentGameState,
  orderPrice: number,
  itemId?: MenuItemId
): number {
  const mood = calculateShopMood(state);
  const branch = BRANCH_CONFIG[state.activeBranch];
  const branchProg = state.branches[state.activeBranch];
  const weatherCfg = WEATHER_CONFIG[state.weather ?? 'sunny'];
  const seasonCfg = getSeasonConfig(state.season);
  if (mood < 65) return 0;
  const authenticBonus = state.story?.endingChoice === 'authentic' ? 1.1 : 1;
  const rooftopEveningBonus =
    branchProg?.hasRooftopLounge && (state.timeOfDay >= 0.62 || state.weather === 'ramadan_night')
      ? ROOFTOP_CONFIG.eveningTipMultiplier
      : 1;
  const prestigeMult = getPrestigeEarningsMultiplier(state.prestige);
  const celebBoost = getCelebrityBoostMultipliers(state);
  const econMult = getEconomicMultipliers(state);
  const antiqueBonus = getAntiqueBonuses(state);
  const talentBonus = getTalentBonuses(state);
  const seasonPassBonus = getSeasonPassBonuses(state);
  const boardBonus = getNeighborhoodBoardBonuses(state);
  const secretKitchenBonus = getSecretKitchenBonuses(state);
  const invQualityBonus = getInventoryQualityBonuses(state, itemId);
  const researchBonus = getResearchBonuses(state);
  const specCfg = getActiveBranchSpecialization(state);
  const landmarkBonus = getActiveDistrictLandmarkBonuses(state);
  const derbyTipBoost = state.derbyMatch?.active ? 1.2 : 1;
  const tipRate =
    ((mood - 60) / 100) *
    0.25 *
    branch.tipMultiplier *
    weatherCfg.tipBonusMultiplier *
    seasonCfg.tipMultiplier *
    authenticBonus *
    rooftopEveningBonus *
    prestigeMult *
    celebBoost.tip *
    econMult.tip *
    antiqueBonus.tipMultiplier *
    talentBonus.tipMultiplier *
    seasonPassBonus.tipMultiplier *
    boardBonus.tipMultiplier *
    secretKitchenBonus.tipMultiplier *
    invQualityBonus.tipMultiplier *
    researchBonus.tipMultiplier *
    specCfg.tipMultiplier *
    landmarkBonus.tipMultiplier *
    derbyTipBoost;
  return Math.round(orderPrice * tipRate);
}

export function createInitialPersistentState(now: number = Date.now()): PersistentGameState {
  const menuPrices = {} as Record<MenuItemId, number>;
  const unlockedMenuItems = {} as Record<MenuItemId, boolean>;
  for (const id of MENU_ORDER) {
    menuPrices[id] = MENU_CONFIG[id].basePrice;
    unlockedMenuItems[id] = MENU_CONFIG[id].unlockedByDefault;
  }

  const initialBranches: PersistentGameState['branches'] = {
    imbaba: {
      unlocked: true,
      tablesOwned: 3,
      hasSidewalkPermit: false,
      hasRooftopLounge: false,
      nasbaUpgradeLevel: 0,
      cleanliness: 82,
    },
    downtown: {
      unlocked: false,
      tablesOwned: 3,
      hasSidewalkPermit: false,
      hasRooftopLounge: false,
      nasbaUpgradeLevel: 0,
      cleanliness: 85,
    },
    warraq: {
      unlocked: false,
      tablesOwned: 3,
      hasSidewalkPermit: false,
      hasRooftopLounge: false,
      nasbaUpgradeLevel: 0,
      cleanliness: 85,
    },
    bulaq: {
      unlocked: false,
      tablesOwned: 3,
      hasSidewalkPermit: false,
      hasRooftopLounge: false,
      nasbaUpgradeLevel: 0,
      cleanliness: 82,
    },
    zamalek: {
      unlocked: false,
      tablesOwned: 4,
      hasSidewalkPermit: true,
      hasRooftopLounge: false,
      nasbaUpgradeLevel: 1,
      cleanliness: 92,
    },
  };

  return {
    version: 13,
    money: ECONOMY_CONFIG.startingMoney,
    totalEarned: 0,
    rareTokens: 0,
    reputation: ECONOMY_CONFIG.startingReputation,
    totalServed: 0,
    totalCorrectOrders: 0,
    totalMissedOrders: 0,
    dayNumber: 1,
    timeOfDay: 0.22,
    activeBranch: 'imbaba',
    branches: initialBranches,
    menuPrices,
    unlockedMenuItems,
    staffLevels: {
      barista: 1,
      sabi: 1,
      floor_keeper: 1,
      shisha_master: 0,
    },
    staffProfiles: createInitialStaffProfiles(),
    unpaidWages: 0,
    daysSinceLastWagePaid: 0,
    ownedCars: [],
    activeCar: 'none',
    inspectorWarningCount: 0,
    notifications: [
      {
        id: 'welcome_1',
        timestamp: now,
        category: 'milestone',
        title: 'أهلاً يا معلم!',
        message: 'فتحت قهوتك في إمبابة. ظبط أسعار المنيو، الحق غلطات الباريستا بسرعة، وكبّر المحل!',
        read: false,
      },
    ],
    lastSavedAt: now,
    muted: false,
    musicEnabled: true,
    musicVolume: 0.45,
    sfxVolume: 0.7,
    musicTrack: 'tarab',
    weather: 'sunny',
    weatherAutoCycle: true,
    season: 'ordinary',
    seasonAutoCycle: true,
    displayMode: 'auto',
    story: createInitialStoryState(),
    missions: createInitialMissionsState(1),
    pets: createInitialPetState(),
    prestige: createInitialPrestigeState(),
    celebrities: createInitialCelebritiesState(),
    derbyMatch: createInitialDerbyMatchState(),
    adState: createInitialAdState(),
    economicEvents: createInitialEconomicEventsState(),
    antiques: createInitialAntiquesState(),
    talents: createInitialTalentState(),
    seasonPass: createInitialSeasonPassState(1),
    neighborhoodBoard: createInitialNeighborhoodBoardState(unlockedMenuItems),
    secretKitchen: createInitialSecretKitchenState(),
    graphicsQuality: 'high',
    buildMode: createInitialBuildModeState(initialBranches),
    storyboard: createInitialStoryboardState(),
    tutorial: createInitialTutorialState(),
    reports: createInitialFinancialReportsState(1, 'imbaba', ECONOMY_CONFIG.startingMoney),
    inventory: createInitialInventoryState(),
    research: createInitialResearchState(),
    specializations: createInitialSpecializationsState(),
    worldMap: createInitialWorldMapState(),
  };
}
