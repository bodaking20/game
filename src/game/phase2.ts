import phase2Data from '../data/phase2.json';
import seasonsData from '../data/seasons.json';
import staffTraitsData from '../data/staffTraits.json';
import { ECONOMY_CONFIG, MENU_CONFIG, MENU_ORDER, STAFF_CONFIG } from './config';
import type {
  GameNotification,
  MenuItemId,
  PersistentGameState,
  PetInteractionState,
  PrestigeState,
  SeasonId,
  StaffProfileState,
  StaffRole,
  StaffTraitId,
} from './types';

export interface SeasonConfig {
  id: SeasonId;
  name: string;
  shortLabel: string;
  badge: string;
  description: string;
  trafficMultiplier: number;
  tipMultiplier: number;
  moodBonus: number;
  preferredItems: MenuItemId[];
  visualTheme: 'none' | 'lanterns' | 'red_banners' | 'study_lamps' | 'flowers' | 'moulid_lights';
}

export interface StaffTraitConfig {
  id: StaffTraitId;
  label: string;
  badge: string;
  speedMultiplier: number;
  mistakeDelta: number;
  energyDrainMultiplier: number;
  strikeResistance: number;
  description: string;
}

export interface WageBonusTier {
  level: number;
  label: string;
  wageMultiplier: number;
  speedBonus: number;
  qualityBonus: number;
}

export interface ShishaStageConfig {
  stage: number;
  itemId: 'shisha_regular' | 'shisha_fruit' | 'shisha_vip';
  label: string;
  minReputation: number;
  minShishaMasterLevel: number;
  hint: string;
}

export const SEASON_CYCLE_DAYS: number = seasonsData.cycleDaysPerSeason;
export const SEASONS_LIST: readonly SeasonConfig[] = seasonsData.seasons as SeasonConfig[];
export const SEASONS_BY_ID: Record<SeasonId, SeasonConfig> = Object.fromEntries(
  SEASONS_LIST.map((s) => [s.id, s])
) as Record<SeasonId, SeasonConfig>;

export const STAFF_TRAITS: Record<StaffTraitId, StaffTraitConfig> =
  staffTraitsData.traits as Record<StaffTraitId, StaffTraitConfig>;
export const WAGE_BONUS_TIERS: readonly WageBonusTier[] =
  staffTraitsData.wageBonusTiers as WageBonusTier[];
export const TEA_BREAK_COST: number = staffTraitsData.teaBreakCost;
export const TEA_BREAK_ENERGY_GAIN: number = staffTraitsData.teaBreakEnergyGain;
export const TEA_BREAK_MOOD_GAIN: number = staffTraitsData.teaBreakMoodGain;
export const BONUS_BOOST_COST: number = staffTraitsData.bonusBoostCost;
export const BONUS_BOOST_MOOD_GAIN: number = staffTraitsData.bonusBoostMoodGain;
export const BONUS_BOOST_ENERGY_GAIN: number = staffTraitsData.bonusBoostEnergyGain;

export const ROOFTOP_CONFIG = phase2Data.rooftop;
export const SHISHA_STAGES: readonly ShishaStageConfig[] =
  phase2Data.shishaStages as ShishaStageConfig[];
export const PET_REWARDS = phase2Data.petRewards;
export const PRESTIGE_CONFIG = phase2Data.prestige;

const STAFF_ROLES: StaffRole[] = ['barista', 'sabi', 'floor_keeper', 'shisha_master'];

export function createInitialStaffProfiles(): Record<StaffRole, StaffProfileState> {
  const defaults = staffTraitsData.defaultRoleTraits as Record<StaffRole, StaffTraitId>;
  return {
    barista: { trait: defaults.barista, mood: 86, energy: 92, wageBonusLevel: 0, onStrike: false },
    sabi: { trait: defaults.sabi, mood: 88, energy: 90, wageBonusLevel: 0, onStrike: false },
    floor_keeper: {
      trait: defaults.floor_keeper,
      mood: 90,
      energy: 94,
      wageBonusLevel: 0,
      onStrike: false,
    },
    shisha_master: {
      trait: defaults.shisha_master,
      mood: 85,
      energy: 92,
      wageBonusLevel: 0,
      onStrike: false,
    },
  };
}

export function createInitialPetState(): PetInteractionState {
  return {
    catCooldown: 0,
    birdsCooldown: 0,
    catFedCount: 0,
    birdsFedCount: 0,
  };
}

export function createInitialPrestigeState(): PrestigeState {
  return {
    level: 0,
    totalPrestiges: 0,
    lifetimeAllTimeEarned: 0,
  };
}

export function getSeasonConfig(seasonId: SeasonId | undefined): SeasonConfig {
  return SEASONS_BY_ID[seasonId ?? 'ordinary'] ?? SEASONS_BY_ID.ordinary;
}

export function pickSeasonForDay(dayNumber: number): SeasonId {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  const idx = Math.floor((safeDay - 1) / Math.max(1, SEASON_CYCLE_DAYS)) % SEASONS_LIST.length;
  return SEASONS_LIST[idx]?.id ?? 'ordinary';
}

export function getWageBonusTier(level: number | undefined): WageBonusTier {
  const safe = Math.max(0, Math.min(WAGE_BONUS_TIERS.length - 1, Math.floor(level ?? 0)));
  return WAGE_BONUS_TIERS[safe] ?? WAGE_BONUS_TIERS[0];
}

export function getStaffProfile(
  state: PersistentGameState,
  role: StaffRole
): StaffProfileState {
  const existing = state.staffProfiles?.[role];
  if (existing) return existing;
  return createInitialStaffProfiles()[role];
}

export function getStaffEffectiveSpeedMultiplier(
  state: PersistentGameState,
  role: StaffRole
): number {
  const profile = getStaffProfile(state, role);
  const trait = STAFF_TRAITS[profile.trait] ?? STAFF_TRAITS.loyal;
  const wageTier = getWageBonusTier(profile.wageBonusLevel);
  if (profile.onStrike) {
    return 0.42; // Dramatic slowdown while striking until wages are settled!
  }
  const energyFactor = profile.energy >= 45 ? 1.0 : 0.72 + (profile.energy / 45) * 0.28;
  const moodFactor = profile.mood >= 50 ? 1.0 + ((profile.mood - 50) / 50) * 0.1 : 0.8 + (profile.mood / 50) * 0.2;
  const prestigeSpeed = getPrestigeSpeedMultiplier(state.prestige);
  return Math.max(
    0.4,
    trait.speedMultiplier * (1 + wageTier.speedBonus) * energyFactor * moodFactor * prestigeSpeed
  );
}

export function getStaffEffectiveMistakeDelta(
  state: PersistentGameState,
  role: StaffRole
): number {
  const profile = getStaffProfile(state, role);
  const trait = STAFF_TRAITS[profile.trait] ?? STAFF_TRAITS.loyal;
  const wageTier = getWageBonusTier(profile.wageBonusLevel);
  let delta = trait.mistakeDelta - wageTier.qualityBonus * 0.35;
  if (profile.onStrike) delta += 0.14;
  if (profile.energy < 30) delta += 0.06;
  return delta;
}

export function getStaffDailyWageWithBonus(
  baseWage: number,
  wageBonusLevel: number | undefined
): number {
  const tier = getWageBonusTier(wageBonusLevel);
  return Math.round(baseWage * tier.wageMultiplier);
}

export function getAverageStaffMood(state: PersistentGameState): number {
  let sum = 0;
  let count = 0;
  for (const role of STAFF_ROLES) {
    if (state.staffLevels[role] <= 0) continue;
    sum += getStaffProfile(state, role).mood;
    count += 1;
  }
  return count > 0 ? Math.round(sum / count) : 85;
}

export function getStrikingStaffRoles(state: PersistentGameState): StaffRole[] {
  return STAFF_ROLES.filter(
    (role) => state.staffLevels[role] > 0 && getStaffProfile(state, role).onStrike
  );
}

export function tickStaffVitality(
  state: PersistentGameState,
  dt: number,
  busyRoles: Partial<Record<StaffRole, boolean>>
): void {
  if (!state.staffProfiles) {
    state.staffProfiles = createInitialStaffProfiles();
  }
  const hasUnpaid = state.unpaidWages > 0;
  for (const role of STAFF_ROLES) {
    if (state.staffLevels[role] <= 0) continue;
    const p = state.staffProfiles[role];
    const trait = STAFF_TRAITS[p.trait] ?? STAFF_TRAITS.loyal;
    const isBusy = Boolean(busyRoles[role]);

    if (isBusy && !p.onStrike) {
      p.energy = Math.max(12, p.energy - dt * 0.62 * trait.energyDrainMultiplier);
    } else {
      p.energy = Math.min(100, p.energy + dt * 0.9);
    }

    if (hasUnpaid && state.daysSinceLastWagePaid >= 1) {
      const resist = Math.max(0.35, 1 - trait.strikeResistance);
      p.mood = Math.max(10, p.mood - dt * (0.45 * state.daysSinceLastWagePaid) * resist);
    } else if (p.energy > 45) {
      const targetMood = Math.min(100, 82 + p.wageBonusLevel * 9);
      if (p.mood < targetMood) {
        p.mood = Math.min(targetMood, p.mood + dt * 0.35);
      }
    }

    // Strike triggers if wages are 2+ days overdue (or 1+ day and mood collapsed below 32)
    const strikeThresholdDays = trait.id === 'loyal' ? 3 : 2;
    if (
      hasUnpaid &&
      (state.daysSinceLastWagePaid >= strikeThresholdDays ||
        (state.daysSinceLastWagePaid >= 1 && p.mood <= 28))
    ) {
      p.onStrike = true;
    } else if (!hasUnpaid && p.onStrike) {
      p.onStrike = false;
    }
  }
}

export function giveStaffTeaBreak(state: PersistentGameState, role: StaffRole): boolean {
  if (state.staffLevels[role] <= 0 || state.money < TEA_BREAK_COST) return false;
  if (!state.staffProfiles) state.staffProfiles = createInitialStaffProfiles();
  const p = state.staffProfiles[role];
  state.money -= TEA_BREAK_COST;
  state.staffProfiles = {
    ...state.staffProfiles,
    [role]: {
      ...p,
      energy: Math.min(100, Math.round(p.energy + TEA_BREAK_ENERGY_GAIN)),
      mood: Math.min(100, Math.round(p.mood + TEA_BREAK_MOOD_GAIN)),
    },
  };
  return true;
}

export function giveStaffBonusBoost(state: PersistentGameState, role: StaffRole): boolean {
  if (state.staffLevels[role] <= 0 || state.money < BONUS_BOOST_COST) return false;
  if (!state.staffProfiles) state.staffProfiles = createInitialStaffProfiles();
  const p = state.staffProfiles[role];
  state.money -= BONUS_BOOST_COST;
  state.staffProfiles = {
    ...state.staffProfiles,
    [role]: {
      ...p,
      energy: Math.min(100, Math.round(p.energy + BONUS_BOOST_ENERGY_GAIN)),
      mood: Math.min(100, Math.round(p.mood + BONUS_BOOST_MOOD_GAIN)),
      onStrike: false,
    },
  };
  return true;
}

export function setStaffWageBonusLevel(
  state: PersistentGameState,
  role: StaffRole,
  nextLevel: number
): boolean {
  if (state.staffLevels[role] <= 0) return false;
  const clamped = Math.max(0, Math.min(WAGE_BONUS_TIERS.length - 1, Math.floor(nextLevel)));
  if (!state.staffProfiles) state.staffProfiles = createInitialStaffProfiles();
  const p = state.staffProfiles[role];
  if (p.wageBonusLevel === clamped) return false;
  state.staffProfiles = {
    ...state.staffProfiles,
    [role]: {
      ...p,
      wageBonusLevel: clamped,
      mood: Math.min(100, p.mood + (clamped > p.wageBonusLevel ? 10 : -4)),
    },
  };
  return true;
}

export function clearStaffStrikesOnWagePay(state: PersistentGameState): void {
  if (!state.staffProfiles) state.staffProfiles = createInitialStaffProfiles();
  const updated = { ...state.staffProfiles };
  for (const role of STAFF_ROLES) {
    updated[role] = {
      ...updated[role],
      onStrike: false,
      mood: Math.min(100, Math.max(72, Math.round(updated[role].mood + 22))),
    };
  }
  state.staffProfiles = updated;
}

export function getShishaUnlockCheck(
  state: PersistentGameState,
  itemId: MenuItemId
): { allowed: boolean; reason: string | null } {
  const stage = SHISHA_STAGES.find((s) => s.itemId === itemId);
  if (!stage) return { allowed: true, reason: null };

  if (state.staffLevels.shisha_master < stage.minShishaMasterLevel) {
    return {
      allowed: false,
      reason: `محتاج ماسك شيشة مستوى ${stage.minShishaMasterLevel}`,
    };
  }
  if (stage.stage === 2 && !state.unlockedMenuItems.shisha_regular) {
    return { allowed: false, reason: 'افتح الشيشة البلدي أولاً' };
  }
  if (stage.stage === 3 && !state.unlockedMenuItems.shisha_fruit) {
    return { allowed: false, reason: 'افتح شيشة الفواكه أولاً' };
  }
  if (state.reputation < stage.minReputation) {
    return {
      allowed: false,
      reason: `محتاج سمعة ${stage.minReputation.toFixed(1)}★`,
    };
  }
  return { allowed: true, reason: null };
}

export function getMaxTablesForBranch(
  branch: PersistentGameState['branches'][keyof PersistentGameState['branches']]
): number {
  return (
    ECONOMY_CONFIG.maxTotalTablesPerBranch +
    (branch.hasRooftopLounge ? ROOFTOP_CONFIG.extraTableSlots : 0)
  );
}

export function canUnlockRooftopLounge(state: PersistentGameState): {
  canUnlock: boolean;
  reason: string | null;
} {
  const branch = state.branches[state.activeBranch];
  if (branch.hasRooftopLounge) {
    return { canUnlock: false, reason: 'جلسة السطح مفتوحة بالفعل' };
  }
  if (!branch.hasSidewalkPermit) {
    return { canUnlock: false, reason: 'طلّع رخصة الرصيف الأول' };
  }
  if (state.reputation < ROOFTOP_CONFIG.minReputation) {
    return {
      canUnlock: false,
      reason: `محتاج سمعة ${ROOFTOP_CONFIG.minReputation.toFixed(1)}★`,
    };
  }
  if (state.money < ROOFTOP_CONFIG.unlockCost) {
    return {
      canUnlock: false,
      reason: `محتاج ${ROOFTOP_CONFIG.unlockCost.toLocaleString('ar-EG')} ج`,
    };
  }
  return { canUnlock: true, reason: null };
}

export function unlockRooftopLounge(state: PersistentGameState): boolean {
  const check = canUnlockRooftopLounge(state);
  if (!check.canUnlock) return false;
  const bId = state.activeBranch;
  const branch = state.branches[bId];
  state.money -= ROOFTOP_CONFIG.unlockCost;
  state.branches = {
    ...state.branches,
    [bId]: {
      ...branch,
      hasRooftopLounge: true,
    },
  };
  return true;
}

export function tickPetCooldowns(state: PersistentGameState, dt: number): void {
  if (!state.pets) state.pets = createInitialPetState();
  if (state.pets.catCooldown > 0) {
    state.pets.catCooldown = Math.max(0, state.pets.catCooldown - dt);
  }
  if (state.pets.birdsCooldown > 0) {
    state.pets.birdsCooldown = Math.max(0, state.pets.birdsCooldown - dt);
  }
}

export function interactWithStreetPet(
  state: PersistentGameState,
  pet: 'cat' | 'birds',
  clampRep: (rep: number, delta: number) => number,
  rng: () => number = Math.random
): { money: number; repDelta: number; message: string } | null {
  if (!state.pets) state.pets = createInitialPetState();
  const cfg = PET_REWARDS[pet];
  const currentCd = pet === 'cat' ? state.pets.catCooldown : state.pets.birdsCooldown;
  if (currentCd > 0) return null;

  const mult = getPrestigeEarningsMultiplier(state.prestige);
  const money = Math.round(cfg.baseMoney * mult);
  state.money += money;
  state.totalEarned += money;
  state.reputation = clampRep(state.reputation, cfg.reputationDelta);

  if (pet === 'cat') {
    state.pets = {
      ...state.pets,
      catCooldown: cfg.cooldownSeconds,
      catFedCount: state.pets.catFedCount + 1,
    };
  } else {
    state.pets = {
      ...state.pets,
      birdsCooldown: cfg.cooldownSeconds,
      birdsFedCount: state.pets.birdsFedCount + 1,
    };
  }

  const msgs = cfg.messages;
  const message = msgs[Math.floor(rng() * msgs.length)] ?? msgs[0];
  return { money, repDelta: cfg.reputationDelta, message };
}

export function getPrestigeEarningsMultiplier(prestige: PrestigeState | undefined): number {
  const lvl = prestige?.level ?? 0;
  return 1 + lvl * PRESTIGE_CONFIG.earningsBonusPerLevel;
}

export function getPrestigeSpeedMultiplier(prestige: PrestigeState | undefined): number {
  const lvl = prestige?.level ?? 0;
  return 1 + lvl * PRESTIGE_CONFIG.speedBonusPerLevel;
}

export function getPrestigeTitle(level: number): string {
  const titles = PRESTIGE_CONFIG.titles;
  const idx = Math.max(0, Math.min(titles.length - 1, level));
  return titles[idx] ?? titles[0];
}

export function evaluatePrestigeEligibility(state: PersistentGameState): {
  ready: boolean;
  earnedCurrent: number;
  earnedRequired: number;
  chaptersDone: number;
  chaptersRequired: number;
  nextEarningsBonusPct: number;
  nextSpeedBonusPct: number;
  rewardTokens: number;
} {
  const level = state.prestige?.level ?? 0;
  const earnedRequired = Math.round(PRESTIGE_CONFIG.minTotalEarned * Math.pow(1.65, level));
  const chaptersDone = state.story?.completedChapters?.length ?? 0;
  const chaptersRequired = PRESTIGE_CONFIG.minCompletedChapters;
  const ready = state.totalEarned >= earnedRequired || chaptersDone >= Math.max(2, chaptersRequired + level);

  return {
    ready,
    earnedCurrent: Math.round(state.totalEarned),
    earnedRequired,
    chaptersDone,
    chaptersRequired,
    nextEarningsBonusPct: Math.round((level + 1) * PRESTIGE_CONFIG.earningsBonusPerLevel * 100),
    nextSpeedBonusPct: Math.round((level + 1) * PRESTIGE_CONFIG.speedBonusPerLevel * 100),
    rewardTokens: PRESTIGE_CONFIG.tokenRewardBase + level * 15,
  };
}

export function performPrestigeReset(
  state: PersistentGameState,
  now: number = Date.now()
): { newLevel: number; rewardTokens: number; title: string } | null {
  const check = evaluatePrestigeEligibility(state);
  if (!check.ready) return null;

  const prevPrestige = state.prestige ?? createInitialPrestigeState();
  const nextLevel = prevPrestige.level + 1;
  const nextTitle = getPrestigeTitle(nextLevel);
  const nextTokens = (state.rareTokens ?? 0) + check.rewardTokens;

  const freshPrices = {} as Record<MenuItemId, number>;
  const freshUnlocked = {} as Record<MenuItemId, boolean>;
  for (const id of MENU_ORDER) {
    freshPrices[id] = MENU_CONFIG[id].basePrice;
    freshUnlocked[id] = MENU_CONFIG[id].unlockedByDefault;
  }

  state.money = ECONOMY_CONFIG.startingMoney + nextLevel * 100;
  state.totalEarned = 0;
  state.rareTokens = nextTokens;
  state.reputation = Math.min(4.2, ECONOMY_CONFIG.startingReputation + nextLevel * 0.15);
  state.dayNumber = 1;
  state.timeOfDay = 0.22;
  state.activeBranch = 'imbaba';
  state.branches = {
    imbaba: {
      unlocked: true,
      tablesOwned: 3,
      hasSidewalkPermit: false,
      hasRooftopLounge: false,
      nasbaUpgradeLevel: 0,
      cleanliness: 86,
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
  state.menuPrices = freshPrices;
  state.unlockedMenuItems = freshUnlocked;
  state.staffLevels = {
    barista: 1,
    sabi: 1,
    floor_keeper: 1,
    shisha_master: 0,
  };
  state.staffProfiles = createInitialStaffProfiles();
  state.unpaidWages = 0;
  state.daysSinceLastWagePaid = 0;
  state.ownedCars = [];
  state.activeCar = 'none';
  state.inspectorWarningCount = 0;
  state.prestige = {
    level: nextLevel,
    totalPrestiges: prevPrestige.totalPrestiges + 1,
    lifetimeAllTimeEarned: prevPrestige.lifetimeAllTimeEarned + check.earnedCurrent,
  };

  const notif: GameNotification = {
    id: `prestige_${nextLevel}_${now}`,
    timestamp: now,
    category: 'milestone',
    title: `افتتاح جديد! (${nextTitle})`,
    message: `بدأت من جديد بلقب «${nextTitle}» مع بونص دائم +${check.nextEarningsBonusPct}٪ أرباح و+${check.nextSpeedBonusPct}٪ سرعة!`,
    read: false,
  };
  state.notifications = [notif, ...state.notifications].slice(0, 30);

  return { newLevel: nextLevel, rewardTokens: check.rewardTokens, title: nextTitle };
}

export function getStaffRoleTitle(role: StaffRole): string {
  return STAFF_CONFIG[role].label;
}
