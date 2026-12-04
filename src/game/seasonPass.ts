import seasonPassData from '../data/seasonPass.json';
import { openAntiqueCrate, type AntiqueGrantResult } from './antiques';
import { addMoallemXp } from './talents';
import type { SpriteKey } from './sprites';
import type {
  AntiqueCrateId,
  CelebrityCategory,
  CelebrityEntranceType,
  CelebrityRarity,
  MenuItemId,
  PersistentGameState,
  SeasonPassState,
  SeasonPassThemeId,
} from './types';

export interface SeasonPassQuestDef {
  id: string;
  title: string;
  description: string;
  metric:
    | 'ordersToday'
    | 'hotDrinksToday'
    | 'moneyToday'
    | 'ordersWeek'
    | 'moneyWeek'
    | 'mistakesWeek';
  target: number;
  points: number;
}

export interface SeasonDecorBonus {
  tipPct?: number;
  moodBonus?: number;
  trafficPct?: number;
  incomePct?: number;
  prepSpeedPct?: number;
}

export interface SeasonExclusiveDecorConfig {
  id: string;
  name: string;
  description: string;
  badge: string;
  bonusLabel: string;
  bonuses: SeasonDecorBonus;
}

export interface SeasonExclusiveGuestConfig {
  id: string;
  title: string;
  category: CelebrityCategory;
  categoryLabel: string;
  rarity: CelebrityRarity;
  spriteKey: SpriteKey;
  shirtColor: string;
  accentColor: string;
  appearanceConditions: {
    minReputation: number;
    requiresMatch?: boolean;
    requiresTv?: boolean;
    nightOnly?: boolean;
  };
  conditionHint: string;
  entranceScene: {
    type: CelebrityEntranceType;
    propLabel: string;
    headline: string;
    description: string;
  };
  favoriteDrink: MenuItemId;
  favoriteDrinkLabel: string;
  tipAmount: number;
  specialReward: {
    type: 'boost' | 'artifact' | 'gem';
    label: string;
    description: string;
    value: number;
    autographTitle: string;
    autographStory: string;
  };
  dialogues: {
    greeting: string;
    specialOrderLine: string;
    weirdQuestion: string;
    weirdChoices: {
      label: string;
      reply: string;
      bonusTip: number;
      repDelta: number;
    }[];
    selfieLine: string;
    farewellLine: string;
  };
}

export interface SeasonThemeConfig {
  id: SeasonPassThemeId;
  number: number;
  name: string;
  shortName: string;
  subtitle: string;
  badge: string;
  accentHex: string;
  bannerBgClass: string;
  exclusiveDecor: SeasonExclusiveDecorConfig;
  exclusiveGuest: SeasonExclusiveGuestConfig;
}

export interface SeasonTierReward {
  type:
    | 'money'
    | 'tokens'
    | 'shards'
    | 'talent_xp'
    | 'antique_crate'
    | 'exclusive_decor'
    | 'exclusive_guest';
  amount: number;
  crateId?: AntiqueCrateId;
  label: string;
}

export interface SeasonTierConfig {
  tier: number;
  free: SeasonTierReward;
  premium: SeasonTierReward;
}

export const SEASON_PASS_DURATION_DAYS: number = seasonPassData.durationDays;
export const SEASON_PASS_POINTS_PER_TIER: number = seasonPassData.pointsPerTier;
export const SEASON_PASS_MAX_TIER: number = seasonPassData.maxTier;
export const SEASON_PASS_PREMIUM_COST_TOKENS: number = seasonPassData.premiumCostTokens;
export const SEASON_PASS_DOUBLE_BOOST_SECONDS: number = seasonPassData.doublePointsBoostSeconds;
export const SEASON_PASS_MISSION_BONUS = seasonPassData.missionBonusPoints;

export const SEASON_DAILY_QUESTS: readonly SeasonPassQuestDef[] =
  seasonPassData.dailyQuests as SeasonPassQuestDef[];

export const SEASON_WEEKLY_QUESTS: readonly SeasonPassQuestDef[] =
  seasonPassData.weeklyQuests as SeasonPassQuestDef[];

export const SEASON_THEMES: readonly SeasonThemeConfig[] =
  seasonPassData.seasons as SeasonThemeConfig[];

export const SEASON_THEMES_BY_ID: Record<SeasonPassThemeId, SeasonThemeConfig> =
  Object.fromEntries(SEASON_THEMES.map((s) => [s.id, s])) as Record<
    SeasonPassThemeId,
    SeasonThemeConfig
  >;

export const SEASON_TIERS: readonly SeasonTierConfig[] =
  seasonPassData.tiers as SeasonTierConfig[];

export const SEASON_EXCLUSIVE_DECORS: readonly SeasonExclusiveDecorConfig[] = SEASON_THEMES.map(
  (s) => s.exclusiveDecor
);

export const SEASON_EXCLUSIVE_GUESTS: readonly SeasonExclusiveGuestConfig[] = SEASON_THEMES.map(
  (s) => s.exclusiveGuest
);

export function createInitialSeasonPassState(startDay: number = 1): SeasonPassState {
  const safeDay = Math.max(1, Math.floor(startDay));
  return {
    themeId: 'ramadan_nights',
    seasonCycleNumber: 1,
    startDay: safeDay,
    points: 0,
    premiumUnlocked: false,
    claimedFreeTiers: [],
    claimedPremiumTiers: [],
    dailyResetDay: safeDay,
    weeklyResetWeek: Math.max(1, Math.ceil(safeDay / 7)),
    claimedDailyQuestIds: [],
    claimedWeeklyQuestIds: [],
    dailyProgress: {
      ordersToday: 0,
      hotDrinksToday: 0,
      moneyToday: 0,
    },
    weeklyProgress: {
      ordersWeek: 0,
      moneyWeek: 0,
      mistakesWeek: 0,
    },
    doublePointsRemainingSeconds: 0,
    unlockedDecorIds: [],
    equippedDecorId: null,
    unlockedExclusiveGuestIds: [],
  };
}

export function getSeasonTheme(themeId: SeasonPassThemeId | undefined): SeasonThemeConfig {
  if (themeId && SEASON_THEMES_BY_ID[themeId]) {
    return SEASON_THEMES_BY_ID[themeId];
  }
  return SEASON_THEMES[0];
}

export function getNextSeasonThemeId(currentId: SeasonPassThemeId): SeasonPassThemeId {
  const idx = SEASON_THEMES.findIndex((s) => s.id === currentId);
  const next = SEASON_THEMES[(idx + 1) % SEASON_THEMES.length];
  return next.id;
}

export function getSeasonPassDaysRemaining(state: PersistentGameState): number {
  const sp = state.seasonPass;
  if (!sp) return SEASON_PASS_DURATION_DAYS;
  const elapsedDays = Math.max(0, state.dayNumber - sp.startDay);
  return Math.max(0, SEASON_PASS_DURATION_DAYS - elapsedDays);
}

export function getSeasonPassCurrentDayIndex(state: PersistentGameState): number {
  const sp = state.seasonPass;
  if (!sp) return 1;
  const elapsedDays = Math.max(0, state.dayNumber - sp.startDay);
  return Math.min(SEASON_PASS_DURATION_DAYS, elapsedDays + 1);
}

export function getSeasonPassTier(points: number): number {
  const safePoints = Math.max(0, Math.floor(points));
  return Math.min(SEASON_PASS_MAX_TIER, Math.floor(safePoints / SEASON_PASS_POINTS_PER_TIER));
}

export function getSeasonPassPointsInCurrentTier(points: number): number {
  const tier = getSeasonPassTier(points);
  if (tier >= SEASON_PASS_MAX_TIER) return SEASON_PASS_POINTS_PER_TIER;
  return Math.max(0, Math.floor(points)) % SEASON_PASS_POINTS_PER_TIER;
}

export function getSeasonQuestProgress(
  state: PersistentGameState,
  quest: SeasonPassQuestDef
): number {
  const sp = state.seasonPass;
  if (!sp) return 0;
  switch (quest.metric) {
    case 'ordersToday':
      return sp.dailyProgress.ordersToday;
    case 'hotDrinksToday':
      return sp.dailyProgress.hotDrinksToday;
    case 'moneyToday':
      return Math.round(sp.dailyProgress.moneyToday);
    case 'ordersWeek':
      return sp.weeklyProgress.ordersWeek;
    case 'moneyWeek':
      return Math.round(sp.weeklyProgress.moneyWeek);
    case 'mistakesWeek':
      return sp.weeklyProgress.mistakesWeek;
    default:
      return 0;
  }
}

export function isSeasonQuestClaimable(
  state: PersistentGameState,
  kind: 'daily' | 'weekly',
  quest: SeasonPassQuestDef
): boolean {
  const sp = state.seasonPass;
  if (!sp) return false;
  const claimedList = kind === 'daily' ? sp.claimedDailyQuestIds : sp.claimedWeeklyQuestIds;
  if (claimedList.includes(quest.id)) return false;
  return getSeasonQuestProgress(state, quest) >= quest.target;
}

export function addSeasonPassPoints(
  state: PersistentGameState,
  rawPoints: number,
  forceDouble: boolean = false,
  now: number = Date.now()
): { pointsAdded: number; tiersGained: number; newTier: number; doubled: boolean } {
  if (!state.seasonPass) {
    state.seasonPass = createInitialSeasonPassState(state.dayNumber);
  }
  const sp = state.seasonPass;
  const isDoubleBoostActive = (sp.doublePointsRemainingSeconds ?? 0) > 0;
  const doubled = forceDouble || isDoubleBoostActive;
  const pointsAdded = Math.max(0, Math.round(rawPoints * (doubled ? 2 : 1)));
  if (pointsAdded <= 0) {
    return {
      pointsAdded: 0,
      tiersGained: 0,
      newTier: getSeasonPassTier(sp.points),
      doubled,
    };
  }

  const prevTier = getSeasonPassTier(sp.points);
  const maxPoints = SEASON_PASS_MAX_TIER * SEASON_PASS_POINTS_PER_TIER;
  const nextPoints = Math.min(maxPoints, sp.points + pointsAdded);
  const newTier = getSeasonPassTier(nextPoints);
  const tiersGained = Math.max(0, newTier - prevTier);

  state.seasonPass = {
    ...sp,
    points: nextPoints,
  };

  if (tiersGained > 0) {
    const theme = getSeasonTheme(sp.themeId);
    state.notifications = [
      {
        id: `sp_tier_${newTier}_${now}`,
        timestamp: now,
        category: 'milestone' as const,
        title: `${theme.badge} وصلت للمستوى ${newTier} في ${theme.shortName}!`,
        message: 'افتح «الموسم» واستلم مكافآت المسار المجاني والمميز!',
        read: false,
      },
      ...state.notifications,
    ].slice(0, 30);
  }

  return { pointsAdded, tiersGained, newTier, doubled };
}

export function claimSeasonQuest(
  state: PersistentGameState,
  kind: 'daily' | 'weekly',
  questId: string,
  doubleWithAd: boolean = false,
  now: number = Date.now()
): { quest: SeasonPassQuestDef; pointsAdded: number; tiersGained: number; doubled: boolean } | null {
  if (!state.seasonPass) {
    state.seasonPass = createInitialSeasonPassState(state.dayNumber);
  }
  const list = kind === 'daily' ? SEASON_DAILY_QUESTS : SEASON_WEEKLY_QUESTS;
  const quest = list.find((q) => q.id === questId);
  if (!quest || !isSeasonQuestClaimable(state, kind, quest)) return null;

  const sp = state.seasonPass;
  state.seasonPass = {
    ...sp,
    claimedDailyQuestIds:
      kind === 'daily' ? [...sp.claimedDailyQuestIds, quest.id] : sp.claimedDailyQuestIds,
    claimedWeeklyQuestIds:
      kind === 'weekly' ? [...sp.claimedWeeklyQuestIds, quest.id] : sp.claimedWeeklyQuestIds,
  };

  const res = addSeasonPassPoints(state, quest.points, doubleWithAd, now);
  return {
    quest,
    pointsAdded: res.pointsAdded,
    tiersGained: res.tiersGained,
    doubled: res.doubled,
  };
}

export function activateSeasonDoublePointsBoost(state: PersistentGameState): void {
  if (!state.seasonPass) {
    state.seasonPass = createInitialSeasonPassState(state.dayNumber);
  }
  state.seasonPass = {
    ...state.seasonPass,
    doublePointsRemainingSeconds: Math.max(
      state.seasonPass.doublePointsRemainingSeconds,
      SEASON_PASS_DOUBLE_BOOST_SECONDS
    ),
  };
}

export function canUnlockSeasonPremium(state: PersistentGameState): {
  allowed: boolean;
  reason: string | null;
} {
  if (state.seasonPass?.premiumUnlocked) {
    return { allowed: false, reason: 'المسار المميز مفتوح بالفعل لهذا الموسم' };
  }
  if ((state.rareTokens ?? 0) < SEASON_PASS_PREMIUM_COST_TOKENS) {
    return {
      allowed: false,
      reason: `محتاج ${SEASON_PASS_PREMIUM_COST_TOKENS} تميّز (من اللعب داخل اللعبة فقط)`,
    };
  }
  return { allowed: true, reason: null };
}

export function unlockSeasonPremiumPass(state: PersistentGameState): boolean {
  const check = canUnlockSeasonPremium(state);
  if (!check.allowed) return false;
  if (!state.seasonPass) {
    state.seasonPass = createInitialSeasonPassState(state.dayNumber);
  }
  state.rareTokens = Math.max(0, (state.rareTokens ?? 0) - SEASON_PASS_PREMIUM_COST_TOKENS);
  state.seasonPass = {
    ...state.seasonPass,
    premiumUnlocked: true,
  };
  return true;
}

export interface SeasonTierClaimResult {
  tier: number;
  track: 'free' | 'premium';
  reward: SeasonTierReward;
  summaryText: string;
  antiqueReveal: AntiqueGrantResult | null;
  unlockedDecorId: string | null;
  unlockedGuestId: string | null;
}

export function canClaimSeasonTierReward(
  state: PersistentGameState,
  tierNumber: number,
  track: 'free' | 'premium'
): boolean {
  const sp = state.seasonPass;
  if (!sp) return false;
  if (tierNumber < 1 || tierNumber > SEASON_PASS_MAX_TIER) return false;
  const currentTier = getSeasonPassTier(sp.points);
  if (currentTier < tierNumber) return false;
  if (track === 'premium') {
    if (!sp.premiumUnlocked) return false;
    return !sp.claimedPremiumTiers.includes(tierNumber);
  }
  return !sp.claimedFreeTiers.includes(tierNumber);
}

export function claimSeasonTierReward(
  state: PersistentGameState,
  tierNumber: number,
  track: 'free' | 'premium',
  rng: () => number = Math.random,
  now: number = Date.now()
): SeasonTierClaimResult | null {
  if (!canClaimSeasonTierReward(state, tierNumber, track)) return null;
  const tierDef = SEASON_TIERS.find((t) => t.tier === tierNumber);
  if (!tierDef) return null;

  const reward = track === 'free' ? tierDef.free : tierDef.premium;
  const sp = state.seasonPass;
  const theme = getSeasonTheme(sp.themeId);

  let summaryText = reward.label;
  let antiqueReveal: AntiqueGrantResult | null = null;
  let unlockedDecorId: string | null = null;
  let unlockedGuestId: string | null = null;

  const nextUnlockedDecorIds = [...sp.unlockedDecorIds];
  let nextEquippedDecorId = sp.equippedDecorId;
  const nextUnlockedGuestIds = [...sp.unlockedExclusiveGuestIds];

  switch (reward.type) {
    case 'money':
      state.money += reward.amount;
      state.totalEarned += reward.amount;
      summaryText = `+${reward.amount.toLocaleString('ar-EG')} ج`;
      break;
    case 'tokens':
      state.rareTokens = (state.rareTokens ?? 0) + reward.amount;
      summaryText = `+${reward.amount} تميّز`;
      break;
    case 'shards':
      state.antiques = {
        ...state.antiques,
        shards: (state.antiques?.shards ?? 0) + reward.amount,
      };
      summaryText = `+${reward.amount} شظية تحف`;
      break;
    case 'talent_xp':
      addMoallemXp(state, reward.amount, now, false);
      summaryText = `+${reward.amount} خبرة معلم`;
      break;
    case 'antique_crate':
      antiqueReveal = openAntiqueCrate(
        state,
        reward.crateId ?? 'baladi_box',
        'ad_free',
        rng,
        now
      );
      summaryText = antiqueReveal
        ? `🏺 ${antiqueReveal.item.name}`
        : reward.label;
      break;
    case 'exclusive_decor':
      unlockedDecorId = theme.exclusiveDecor.id;
      if (!nextUnlockedDecorIds.includes(unlockedDecorId)) {
        nextUnlockedDecorIds.push(unlockedDecorId);
      }
      nextEquippedDecorId = unlockedDecorId;
      state.money += 1200;
      state.totalEarned += 1200;
      summaryText = `${theme.exclusiveDecor.badge} ديكور «${theme.exclusiveDecor.name}» + ١,٢٠٠ ج`;
      break;
    case 'exclusive_guest':
      unlockedGuestId = theme.exclusiveGuest.id;
      if (!nextUnlockedGuestIds.includes(unlockedGuestId)) {
        nextUnlockedGuestIds.push(unlockedGuestId);
      }
      state.rareTokens = (state.rareTokens ?? 0) + 10;
      summaryText = `⭐ الضيف الحصري «${theme.exclusiveGuest.title}» + ١٠ تميّز`;
      break;
  }

  state.seasonPass = {
    ...state.seasonPass,
    claimedFreeTiers:
      track === 'free'
        ? [...sp.claimedFreeTiers, tierNumber]
        : sp.claimedFreeTiers,
    claimedPremiumTiers:
      track === 'premium'
        ? [...sp.claimedPremiumTiers, tierNumber]
        : sp.claimedPremiumTiers,
    unlockedDecorIds: nextUnlockedDecorIds,
    equippedDecorId: nextEquippedDecorId,
    unlockedExclusiveGuestIds: nextUnlockedGuestIds,
  };

  return {
    tier: tierNumber,
    track,
    reward,
    summaryText,
    antiqueReveal,
    unlockedDecorId,
    unlockedGuestId,
  };
}

export function equipSeasonDecor(state: PersistentGameState, decorId: string | null): boolean {
  if (!state.seasonPass) return false;
  if (decorId !== null && !state.seasonPass.unlockedDecorIds.includes(decorId)) {
    return false;
  }
  state.seasonPass = {
    ...state.seasonPass,
    equippedDecorId: decorId,
  };
  return true;
}

export function getSeasonPassBonuses(state: PersistentGameState): {
  tipMultiplier: number;
  moodBonus: number;
  trafficMultiplier: number;
  incomeMultiplier: number;
  prepSpeedMultiplier: number;
} {
  const unlockedIds = state.seasonPass?.unlockedDecorIds ?? [];
  let tipPct = 0;
  let moodBonus = 0;
  let trafficPct = 0;
  let incomePct = 0;
  let prepSpeedPct = 0;

  for (const decor of SEASON_EXCLUSIVE_DECORS) {
    if (unlockedIds.includes(decor.id)) {
      tipPct += decor.bonuses.tipPct ?? 0;
      moodBonus += decor.bonuses.moodBonus ?? 0;
      trafficPct += decor.bonuses.trafficPct ?? 0;
      incomePct += decor.bonuses.incomePct ?? 0;
      prepSpeedPct += decor.bonuses.prepSpeedPct ?? 0;
    }
  }

  return {
    tipMultiplier: Math.round((1 + tipPct / 100) * 1000) / 1000,
    moodBonus,
    trafficMultiplier: Math.round((1 + trafficPct / 100) * 1000) / 1000,
    incomeMultiplier: Math.round((1 + incomePct / 100) * 1000) / 1000,
    prepSpeedMultiplier: Math.round((1 + prepSpeedPct / 100) * 1000) / 1000,
  };
}

export function recordOrderInSeasonPass(
  state: PersistentGameState,
  itemId: MenuItemId,
  moneyEarned: number
): void {
  if (!state.seasonPass) {
    state.seasonPass = createInitialSeasonPassState(state.dayNumber);
  }
  const sp = state.seasonPass;
  const isHotDrink = itemId === 'tea' || itemId === 'coffee' || itemId === 'sahlab';
  state.seasonPass = {
    ...sp,
    dailyProgress: {
      ordersToday: sp.dailyProgress.ordersToday + 1,
      hotDrinksToday: sp.dailyProgress.hotDrinksToday + (isHotDrink ? 1 : 0),
      moneyToday: sp.dailyProgress.moneyToday + Math.max(0, moneyEarned),
    },
    weeklyProgress: {
      ...sp.weeklyProgress,
      ordersWeek: sp.weeklyProgress.ordersWeek + 1,
      moneyWeek: sp.weeklyProgress.moneyWeek + Math.max(0, moneyEarned),
    },
  };
}

export function recordMistakeFixedInSeasonPass(state: PersistentGameState): void {
  if (!state.seasonPass) {
    state.seasonPass = createInitialSeasonPassState(state.dayNumber);
  }
  const sp = state.seasonPass;
  state.seasonPass = {
    ...sp,
    weeklyProgress: {
      ...sp.weeklyProgress,
      mistakesWeek: sp.weeklyProgress.mistakesWeek + 1,
    },
  };
}

export function tickSeasonPass(state: PersistentGameState, dt: number): boolean {
  if (!state.seasonPass) return false;
  if (state.seasonPass.doublePointsRemainingSeconds > 0) {
    state.seasonPass = {
      ...state.seasonPass,
      doublePointsRemainingSeconds: Math.max(
        0,
        state.seasonPass.doublePointsRemainingSeconds - dt
      ),
    };
    return true;
  }
  return false;
}

export function rotateToNextSeasonPass(
  state: PersistentGameState,
  targetThemeId?: SeasonPassThemeId,
  now: number = Date.now()
): SeasonThemeConfig {
  const prev = state.seasonPass ?? createInitialSeasonPassState(state.dayNumber);
  const nextThemeId = targetThemeId ?? getNextSeasonThemeId(prev.themeId);
  const nextTheme = getSeasonTheme(nextThemeId);

  state.seasonPass = {
    ...createInitialSeasonPassState(state.dayNumber),
    themeId: nextThemeId,
    seasonCycleNumber: prev.seasonCycleNumber + 1,
    unlockedDecorIds: [...prev.unlockedDecorIds],
    equippedDecorId: prev.equippedDecorId,
    unlockedExclusiveGuestIds: [...prev.unlockedExclusiveGuestIds],
  };

  state.notifications = [
    {
      id: `sp_new_season_${state.seasonPass.seasonCycleNumber}_${now}`,
      timestamp: now,
      category: 'milestone' as const,
      title: `${nextTheme.badge} بدأ ${nextTheme.name}!`,
      message: 'مسار ٣٠ يوم جديد بمكافآت مجانية ومميزة وديكور وضيف حصري!',
      read: false,
    },
    ...state.notifications,
  ].slice(0, 30);

  return nextTheme;
}

export function handleNewDayInSeasonPass(
  state: PersistentGameState,
  now: number = Date.now()
): { rotatedSeason: SeasonThemeConfig | null } {
  if (!state.seasonPass) {
    state.seasonPass = createInitialSeasonPassState(state.dayNumber);
  }
  const sp = state.seasonPass;
  const elapsedDays = Math.max(0, state.dayNumber - sp.startDay);

  if (elapsedDays >= SEASON_PASS_DURATION_DAYS) {
    const rotated = rotateToNextSeasonPass(state, undefined, now);
    return { rotatedSeason: rotated };
  }

  const currentWeek = Math.max(1, Math.ceil(state.dayNumber / 7));
  const shouldResetDaily = state.dayNumber > sp.dailyResetDay;
  const shouldResetWeekly = currentWeek > sp.weeklyResetWeek;

  if (shouldResetDaily || shouldResetWeekly) {
    state.seasonPass = {
      ...sp,
      dailyResetDay: shouldResetDaily ? state.dayNumber : sp.dailyResetDay,
      claimedDailyQuestIds: shouldResetDaily ? [] : sp.claimedDailyQuestIds,
      dailyProgress: shouldResetDaily
        ? { ordersToday: 0, hotDrinksToday: 0, moneyToday: 0 }
        : sp.dailyProgress,
      weeklyResetWeek: shouldResetWeekly ? currentWeek : sp.weeklyResetWeek,
      claimedWeeklyQuestIds: shouldResetWeekly ? [] : sp.claimedWeeklyQuestIds,
      weeklyProgress: shouldResetWeekly
        ? { ordersWeek: 0, moneyWeek: 0, mistakesWeek: 0 }
        : sp.weeklyProgress,
    };
  }

  return { rotatedSeason: null };
}

export function countSeasonPassActionableItems(state: PersistentGameState): number {
  const sp = state.seasonPass;
  if (!sp) return 0;
  let count = 0;

  for (const q of SEASON_DAILY_QUESTS) {
    if (isSeasonQuestClaimable(state, 'daily', q)) count += 1;
  }
  for (const q of SEASON_WEEKLY_QUESTS) {
    if (isSeasonQuestClaimable(state, 'weekly', q)) count += 1;
  }
  for (const t of SEASON_TIERS) {
    if (canClaimSeasonTierReward(state, t.tier, 'free')) count += 1;
    if (canClaimSeasonTierReward(state, t.tier, 'premium')) count += 1;
  }
  return count;
}

export function getUnlockedExclusiveGuestById(
  state: PersistentGameState,
  guestId: string
): SeasonExclusiveGuestConfig | null {
  if (!state.seasonPass?.unlockedExclusiveGuestIds?.includes(guestId)) {
    return null;
  }
  return SEASON_EXCLUSIVE_GUESTS.find((g) => g.id === guestId) ?? null;
}
