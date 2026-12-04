import celebritiesData from '../data/celebrities.json';
import { grantLinkedCelebrityAntique } from './antiques';
import { getPrestigeEarningsMultiplier } from './phase2';
import { SEASON_EXCLUSIVE_GUESTS } from './seasonPass';
import { addMoallemXp, getTalentBonuses, TALENT_XP_REWARDS } from './talents';
import type { SpriteKey } from './sprites';
import type {
  ActiveCelebrityVisit,
  CelebritiesProgressState,
  CelebrityCategory,
  CelebrityEntranceType,
  CelebrityRarity,
  DerbyMatchState,
  GameNotification,
  MenuItemId,
  PersistentGameState,
} from './types';

export interface CelebrityWeirdChoice {
  label: string;
  reply: string;
  bonusTip: number;
  repDelta: number;
}

export interface CelebrityGuestConfig {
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
    weirdChoices: CelebrityWeirdChoice[];
    selfieLine: string;
    farewellLine: string;
  };
}

export const TV_UPGRADE_CONFIG = celebritiesData.tvUpgrade;
export const DERBY_MATCH_CONFIG = celebritiesData.derbyMatch;
export const CELEBRITY_VISIT_COOLDOWN = celebritiesData.visitCooldownSeconds;
export const CELEBRITY_VISIT_DURATION = celebritiesData.visitDurationSeconds;
export const CELEBRITY_GUESTS: readonly CelebrityGuestConfig[] =
  celebritiesData.guests as CelebrityGuestConfig[];
export const CELEBRITIES_BY_ID: Record<string, CelebrityGuestConfig> = Object.fromEntries(
  CELEBRITY_GUESTS.map((g) => [g.id, g])
);

export const CELEBRITY_RARITY_META: Record<
  CelebrityRarity,
  { label: string; color: string; bg: string; border: string; weight: number }
> = {
  common: {
    label: 'عادي',
    color: '#e2e8f0',
    bg: '#334155',
    border: '#94a3b8',
    weight: 1.0,
  },
  rare: {
    label: 'نادر',
    color: '#93c5fd',
    bg: '#1e3a5f',
    border: '#60a5fa',
    weight: 0.55,
  },
  legendary: {
    label: 'أسطوري',
    color: '#fde047',
    bg: '#422006',
    border: '#facc15',
    weight: 0.28,
  },
};

export function createInitialCelebritiesState(): CelebritiesProgressState {
  return {
    visitsById: {},
    autographs: [],
    activeVisit: null,
    visitCooldownSeconds: 26, // First guest can appear fairly early once conditions are met
    activeBoost: null,
  };
}

export function createInitialDerbyMatchState(): DerbyMatchState {
  return {
    active: false,
    remainingSeconds: 0,
    cooldownSeconds: 45,
    redOrders: 0,
    whiteOrders: 0,
    matchesHosted: 0,
    rewardClaimed: true,
  };
}

export function getCelebrityById(id: string | null | undefined): CelebrityGuestConfig | null {
  if (!id) return null;
  if (CELEBRITIES_BY_ID[id]) return CELEBRITIES_BY_ID[id];
  const seasonGuest = SEASON_EXCLUSIVE_GUESTS.find((g) => g.id === id);
  return seasonGuest ? (seasonGuest as CelebrityGuestConfig) : null;
}

export function isGuestEligibleNow(
  state: PersistentGameState,
  guest: CelebrityGuestConfig
): boolean {
  const cond = guest.appearanceConditions;
  const branch = state.branches[state.activeBranch];
  const isMatchActive = Boolean(state.derbyMatch?.active) || state.season === 'ahly_match';
  const isNight = state.timeOfDay >= 0.65 || state.weather === 'ramadan_night';

  if (state.reputation < cond.minReputation) return false;
  if (cond.requiresTv && !branch?.hasTv) return false;
  if (cond.requiresMatch && !isMatchActive) return false;
  if (cond.nightOnly && !isNight) return false;
  return true;
}

export function getEligibleCelebrities(state: PersistentGameState): CelebrityGuestConfig[] {
  const baseEligible = CELEBRITY_GUESTS.filter((g) => isGuestEligibleNow(state, g));
  const unlockedSeasonIds = state.seasonPass?.unlockedExclusiveGuestIds ?? [];
  if (unlockedSeasonIds.length === 0) return baseEligible;
  const seasonEligible = SEASON_EXCLUSIVE_GUESTS.filter(
    (g) => unlockedSeasonIds.includes(g.id) && isGuestEligibleNow(state, g as CelebrityGuestConfig)
  ) as CelebrityGuestConfig[];
  return [...baseEligible, ...seasonEligible];
}

export function pickNextCelebrityGuest(
  state: PersistentGameState,
  rng: () => number = Math.random,
  forceRareOrHigher: boolean = false
): CelebrityGuestConfig | null {
  let pool = forceRareOrHigher
    ? CELEBRITY_GUESTS.filter((g) => g.rarity === 'rare' || g.rarity === 'legendary')
    : getEligibleCelebrities(state);

  // When summoning early via opt-in AdService, prefer unvisited rare/legendary guests first
  if (forceRareOrHigher) {
    const unvisited = pool.filter((g) => !(state.celebrities?.visitsById?.[g.id] > 0));
    if (unvisited.length > 0) {
      pool = unvisited;
    }
  }

  if (pool.length === 0) return null;

  const isDerby = Boolean(state.derbyMatch?.active);
  const weights = pool.map((g) => {
    let w = CELEBRITY_RARITY_META[g.rarity].weight;
    const visits = state.celebrities?.visitsById?.[g.id] ?? 0;
    if (visits === 0) w *= 1.75; // Gently favor unvisited guests for discovery
    if (isDerby && g.category === 'football') {
      w *= DERBY_MATCH_CONFIG.celebritySpawnBoost;
    }
    if (isDerby && (g.id === 'football_tv_analyst' || g.id === 'football_ultras_fan')) {
      w *= 1.5;
    }
    return w;
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function startCelebrityVisit(
  state: PersistentGameState,
  guest: CelebrityGuestConfig,
  now: number = Date.now()
): ActiveCelebrityVisit {
  if (!state.celebrities) state.celebrities = createInitialCelebritiesState();
  const visit: ActiveCelebrityVisit = {
    guestId: guest.id,
    arrivedAt: now,
    remainingSeconds: CELEBRITY_VISIT_DURATION,
    servedSpecialDrink: false,
    answeredQuestion: false,
    chosenAnswerIndex: null,
    answerBonusTip: 0,
    tookSelfie: false,
    collectedReward: false,
    doubledTipWithAd: false,
  };
  const cooldownMult = getTalentBonuses(state).celebrityCooldownMultiplier;
  state.celebrities = {
    ...state.celebrities,
    activeVisit: visit,
    visitCooldownSeconds: Math.round(CELEBRITY_VISIT_COOLDOWN * cooldownMult),
  };

  const notif: GameNotification = {
    id: `celeb_${guest.id}_${now}`,
    timestamp: now,
    category: 'milestone',
    title: `⭐ ${guest.entranceScene.headline}`,
    message: `${guest.title} (${CELEBRITY_RARITY_META[guest.rarity].label}) شرّف القهوة! دوس عليه عشان تضيفه وتاخد بقشيشه وتوقيعه.`,
    read: false,
  };
  state.notifications = [notif, ...state.notifications].slice(0, 30);
  return visit;
}

export function serveCelebritySpecialDrink(
  state: PersistentGameState,
  clampRep: (rep: number, delta: number) => number
): { bonusMoney: number; repDelta: number } | null {
  const visit = state.celebrities?.activeVisit;
  if (!visit || visit.servedSpecialDrink) return null;
  const guest = getCelebrityById(visit.guestId);
  if (!guest) return null;

  const mult = getPrestigeEarningsMultiplier(state.prestige);
  const talentTipMult = getTalentBonuses(state).celebrityTipMultiplier;
  const bonusMoney = Math.round(guest.tipAmount * 0.35 * mult * talentTipMult);
  const repDelta = 0.08;
  state.money += bonusMoney;
  state.totalEarned += bonusMoney;
  state.reputation = clampRep(state.reputation, repDelta);
  state.celebrities = {
    ...state.celebrities,
    activeVisit: {
      ...visit,
      servedSpecialDrink: true,
    },
  };
  return { bonusMoney, repDelta };
}

export function answerCelebrityWeirdQuestion(
  state: PersistentGameState,
  choiceIndex: number,
  clampRep: (rep: number, delta: number) => number
): { reply: string; bonusTip: number; repDelta: number } | null {
  const visit = state.celebrities?.activeVisit;
  if (!visit || visit.answeredQuestion) return null;
  const guest = getCelebrityById(visit.guestId);
  if (!guest) return null;
  const choice = guest.dialogues.weirdChoices[choiceIndex];
  if (!choice) return null;

  const mult = getPrestigeEarningsMultiplier(state.prestige);
  const bonusTip = Math.round(choice.bonusTip * mult);
  state.money += bonusTip;
  state.totalEarned += bonusTip;
  state.reputation = clampRep(state.reputation, choice.repDelta);
  state.celebrities = {
    ...state.celebrities,
    activeVisit: {
      ...visit,
      answeredQuestion: true,
      chosenAnswerIndex: choiceIndex,
      answerBonusTip: bonusTip,
    },
  };
  return { reply: choice.reply, bonusTip, repDelta: choice.repDelta };
}

export function takeCelebritySelfie(
  state: PersistentGameState,
  clampRep: (rep: number, delta: number) => number
): { repDelta: number; line: string } | null {
  const visit = state.celebrities?.activeVisit;
  if (!visit || visit.tookSelfie) return null;
  const guest = getCelebrityById(visit.guestId);
  if (!guest) return null;

  const repDelta = guest.rarity === 'legendary' ? 0.18 : guest.rarity === 'rare' ? 0.14 : 0.1;
  state.reputation = clampRep(state.reputation, repDelta);
  state.celebrities = {
    ...state.celebrities,
    activeVisit: {
      ...visit,
      tookSelfie: true,
    },
  };
  return { repDelta, line: guest.dialogues.selfieLine };
}

export function collectCelebrityRewardAndFinish(
  state: PersistentGameState,
  clampRep: (rep: number, delta: number) => number,
  doubleTipWithAd: boolean = false,
  now: number = Date.now()
): {
  totalTip: number;
  tokensGained: number;
  autographAdded: boolean;
  boostLabel: string | null;
} | null {
  const visit = state.celebrities?.activeVisit;
  if (!visit || visit.collectedReward) return null;
  const guest = getCelebrityById(visit.guestId);
  if (!guest) return null;

  const mult = getPrestigeEarningsMultiplier(state.prestige);
  const talentBonuses = getTalentBonuses(state);
  const actionBonus =
    (visit.servedSpecialDrink ? 1.15 : 1.0) * (visit.tookSelfie ? 1.1 : 1.0);
  const rawTip = Math.round(
    guest.tipAmount * mult * actionBonus * talentBonuses.celebrityTipMultiplier
  );
  const totalTip = doubleTipWithAd ? rawTip * 2 : rawTip;

  state.money += totalTip;
  state.totalEarned += totalTip;

  let tokensGained = 0;
  let boostLabel: string | null = null;
  let nextBoost = state.celebrities.activeBoost;

  if (guest.specialReward.type === 'gem') {
    tokensGained = guest.specialReward.value;
    state.rareTokens = (state.rareTokens ?? 0) + tokensGained;
  } else if (guest.specialReward.type === 'boost') {
    boostLabel = guest.specialReward.label;
    nextBoost = {
      label: guest.specialReward.label,
      remainingSeconds: guest.specialReward.value,
      trafficMultiplier: 1.32,
      tipMultiplier: 1.3,
      speedMultiplier: 1.2,
    };
  } else if (guest.specialReward.type === 'artifact') {
    tokensGained = 4;
    state.rareTokens = (state.rareTokens ?? 0) + tokensGained;
    state.reputation = clampRep(state.reputation, 0.1);
  }

  const prevVisits = state.celebrities.visitsById[guest.id] ?? 0;
  const hasAutograph = state.celebrities.autographs.some((a) => a.guestId === guest.id);
  const nextAutographs = hasAutograph
    ? state.celebrities.autographs
    : [
        {
          guestId: guest.id,
          guestTitle: guest.title,
          title: guest.specialReward.autographTitle,
          story: guest.specialReward.autographStory,
          rarity: guest.rarity,
          collectedAt: now,
        },
        ...state.celebrities.autographs,
      ];

  state.celebrities = {
    ...state.celebrities,
    visitsById: {
      ...state.celebrities.visitsById,
      [guest.id]: prevVisits + 1,
    },
    autographs: nextAutographs,
    activeVisit: null,
    visitCooldownSeconds: Math.round(
      CELEBRITY_VISIT_COOLDOWN * talentBonuses.celebrityCooldownMultiplier
    ),
    activeBoost: nextBoost,
  };

  grantLinkedCelebrityAntique(state, guest.id, now);
  addMoallemXp(state, TALENT_XP_REWARDS.celebrityVisit, now);

  return {
    totalTip,
    tokensGained,
    autographAdded: !hasAutograph,
    boostLabel,
  };
}

export function canBuyBranchTv(state: PersistentGameState): {
  canBuy: boolean;
  reason: string | null;
} {
  const branch = state.branches[state.activeBranch];
  if (branch.hasTv) {
    return { canBuy: false, reason: 'التلفزيون راكب وشغال بالفعل' };
  }
  if (state.money < TV_UPGRADE_CONFIG.cost) {
    return {
      canBuy: false,
      reason: `محتاج ${TV_UPGRADE_CONFIG.cost.toLocaleString('ar-EG')} ج`,
    };
  }
  return { canBuy: true, reason: null };
}

export function buyBranchTv(state: PersistentGameState): boolean {
  const check = canBuyBranchTv(state);
  if (!check.canBuy) return false;
  const bId = state.activeBranch;
  const branch = state.branches[bId];
  state.money -= TV_UPGRADE_CONFIG.cost;
  state.branches = {
    ...state.branches,
    [bId]: {
      ...branch,
      hasTv: true,
    },
  };
  return true;
}

export function startDerbyMatch(
  state: PersistentGameState,
  now: number = Date.now()
): boolean {
  const branch = state.branches[state.activeBranch];
  if (!branch?.hasTv) return false;
  if (!state.derbyMatch) state.derbyMatch = createInitialDerbyMatchState();
  if (state.derbyMatch.active) return false;

  state.derbyMatch = {
    active: true,
    remainingSeconds: DERBY_MATCH_CONFIG.durationSeconds,
    cooldownSeconds: DERBY_MATCH_CONFIG.cooldownSeconds,
    redOrders: 0,
    whiteOrders: 0,
    matchesHosted: state.derbyMatch.matchesHosted + 1,
    rewardClaimed: false,
  };

  const notif: GameNotification = {
    id: `derby_start_${now}`,
    timestamp: now,
    category: 'milestone',
    title: '⚽ ماتش القمة بدأ على تلفزيون القهوة!',
    message:
      'الزباين اتقسموا لترابيزة الحمرا وترابيزة البيضا بروح رياضية حلوة! فيه فرصة كبيرة لظهور نجوم الكورة والمحلل الثرثار!',
    read: false,
  };
  state.notifications = [notif, ...state.notifications].slice(0, 30);
  return true;
}

export function recordDerbyOrder(
  state: PersistentGameState,
  team: 'red' | 'white' | undefined
): void {
  if (!state.derbyMatch?.active || !team) return;
  if (team === 'red') {
    state.derbyMatch.redOrders += 1;
  } else {
    state.derbyMatch.whiteOrders += 1;
  }
}

export function claimDerbyMatchReward(
  state: PersistentGameState,
  clampRep: (rep: number, delta: number) => number
): { money: number; tokens: number; winnerLabel: string } | null {
  const dm = state.derbyMatch;
  if (!dm || dm.active || dm.rewardClaimed) return null;

  const mult = getPrestigeEarningsMultiplier(state.prestige);
  const participationBonus = (dm.redOrders + dm.whiteOrders) * 18;
  const money = Math.round((DERBY_MATCH_CONFIG.completionRewardMoney + participationBonus) * mult);
  const tokens = DERBY_MATCH_CONFIG.completionRewardTokens;
  state.money += money;
  state.totalEarned += money;
  state.rareTokens = (state.rareTokens ?? 0) + tokens;
  state.reputation = clampRep(state.reputation, DERBY_MATCH_CONFIG.completionRewardRep);

  const winnerLabel =
    dm.redOrders > dm.whiteOrders
      ? DERBY_MATCH_CONFIG.redTableLabel
      : dm.whiteOrders > dm.redOrders
      ? DERBY_MATCH_CONFIG.whiteTableLabel
      : 'تعادل بروح رياضية';

  state.derbyMatch = {
    ...dm,
    rewardClaimed: true,
  };
  return { money, tokens, winnerLabel };
}

export function tickCelebritiesAndDerby(
  state: PersistentGameState,
  dt: number,
  rng: () => number = Math.random,
  now: number = Date.now()
): { arrivedGuest: CelebrityGuestConfig | null; derbyFinished: boolean } {
  if (!state.celebrities) state.celebrities = createInitialCelebritiesState();
  if (!state.derbyMatch) state.derbyMatch = createInitialDerbyMatchState();

  let arrivedGuest: CelebrityGuestConfig | null = null;
  let derbyFinished = false;

  // Tick active celebrity boost timer
  if (state.celebrities.activeBoost) {
    state.celebrities.activeBoost.remainingSeconds -= dt;
    if (state.celebrities.activeBoost.remainingSeconds <= 0) {
      state.celebrities.activeBoost = null;
    }
  }

  // Tick Derby Match timer / auto-start when TV is installed
  const branch = state.branches[state.activeBranch];
  if (state.derbyMatch.active) {
    state.derbyMatch.remainingSeconds -= dt;
    if (state.derbyMatch.remainingSeconds <= 0) {
      state.derbyMatch.active = false;
      state.derbyMatch.remainingSeconds = 0;
      state.derbyMatch.cooldownSeconds = DERBY_MATCH_CONFIG.cooldownSeconds;
      derbyFinished = true;
    }
  } else if (branch?.hasTv && state.derbyMatch.rewardClaimed) {
    state.derbyMatch.cooldownSeconds -= dt;
    if (state.derbyMatch.cooldownSeconds <= 0) {
      startDerbyMatch(state, now);
    }
  }

  // Tick active Celebrity visit or spawn cooldown
  if (state.celebrities.activeVisit) {
    state.celebrities.activeVisit.remainingSeconds -= dt;
    if (state.celebrities.activeVisit.remainingSeconds <= 0) {
      state.celebrities.activeVisit = null;
      state.celebrities.visitCooldownSeconds = CELEBRITY_VISIT_COOLDOWN;
    }
  } else {
    const speedFactor = state.derbyMatch.active ? 2.0 : 1.0;
    state.celebrities.visitCooldownSeconds -= dt * speedFactor;
    if (state.celebrities.visitCooldownSeconds <= 0) {
      const picked = pickNextCelebrityGuest(state, rng, false);
      if (picked) {
        startCelebrityVisit(state, picked, now);
        arrivedGuest = picked;
      } else {
        state.celebrities.visitCooldownSeconds = 30;
      }
    }
  }

  return { arrivedGuest, derbyFinished };
}

export function getCelebrityBoostMultipliers(state: PersistentGameState): {
  traffic: number;
  tip: number;
  speed: number;
} {
  const boost = state.celebrities?.activeBoost;
  if (!boost || boost.remainingSeconds <= 0) {
    return { traffic: 1, tip: 1, speed: 1 };
  }
  return {
    traffic: boost.trafficMultiplier,
    tip: boost.tipMultiplier,
    speed: boost.speedMultiplier,
  };
}

export function getDiscoveredCelebrityCount(state: PersistentGameState): number {
  const visits = state.celebrities?.visitsById ?? {};
  return Object.values(visits).filter((c) => c > 0).length;
}
