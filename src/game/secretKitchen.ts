import secretKitchenData from '../data/secretKitchen.json';
import { grantRandomAntiqueBySource, type AntiqueGrantResult } from './antiques';
import { addSeasonPassPoints } from './seasonPass';
import { addMoallemXp } from './talents';
import type {
  PersistentGameState,
  RushHourPendingSummary,
  SecretKitchenChallengeId,
  SecretKitchenIngredientId,
  SecretKitchenState,
} from './types';

export interface SecretIngredientConfig {
  id: SecretKitchenIngredientId;
  name: string;
  shortName: string;
  emoji: string;
  color: string;
}

export interface SecretRecipeConfig {
  id: string;
  name: string;
  emoji: string;
  tier: 1 | 2 | 3;
  ingredients: SecretKitchenIngredientId[];
  baseScore: number;
}

export interface SecretPatronConfig {
  id: string;
  name: string;
  emoji: string;
}

export interface SecretChallengeConfig {
  id: SecretKitchenChallengeId;
  title: string;
  subtitle: string;
  badge: string;
  durationSeconds: number;
  maxTier: 1 | 2 | 3;
  starTargets: [number, number, number];
  moneyByStar: [number, number, number];
  tokensByStar: [number, number, number];
  xpByStar: [number, number, number];
  seasonPointsByStar: [number, number, number];
  ticketPatienceSeconds: number;
  vipChance: number;
  requiredTotalStars: number;
}

export interface SecretMasteryRankConfig {
  rank: number;
  minStars: number;
  title: string;
  badge: string;
  prepSpeedBonusPct: number;
  orderValueBonusPct: number;
  tipBonusPct: number;
}

export interface RushHourTicket {
  id: string;
  patronName: string;
  patronEmoji: string;
  recipeId: string;
  recipeName: string;
  recipeEmoji: string;
  ingredients: SecretKitchenIngredientId[];
  isVip: boolean;
  patienceSeconds: number;
  maxPatienceSeconds: number;
  baseScore: number;
}

export interface RushHourSession {
  challengeId: SecretKitchenChallengeId;
  remainingSeconds: number;
  durationSeconds: number;
  tickets: RushHourTicket[];
  tray: SecretKitchenIngredientId[];
  servedCount: number;
  missedCount: number;
  mistakesCount: number;
  combo: number;
  maxCombo: number;
  score: number;
  nextTicketSeq: number;
  finished: boolean;
}

export const MAX_FREE_RUNS_PER_DAY = secretKitchenData.maxFreeRunsPerDay;
export const COOLDOWN_SECONDS_BETWEEN_RUNS = secretKitchenData.cooldownSecondsBetweenRuns;

export const SECRET_INGREDIENTS: SecretIngredientConfig[] =
  secretKitchenData.ingredients as SecretIngredientConfig[];

export const SECRET_INGREDIENTS_BY_ID: Record<SecretKitchenIngredientId, SecretIngredientConfig> =
  Object.fromEntries(SECRET_INGREDIENTS.map((ing) => [ing.id, ing])) as Record<
    SecretKitchenIngredientId,
    SecretIngredientConfig
  >;

export const SECRET_RECIPES: SecretRecipeConfig[] =
  secretKitchenData.recipes as SecretRecipeConfig[];

export const SECRET_RECIPES_BY_ID: Record<string, SecretRecipeConfig> = Object.fromEntries(
  SECRET_RECIPES.map((r) => [r.id, r])
);

export const SECRET_PATRONS: SecretPatronConfig[] =
  secretKitchenData.patrons as SecretPatronConfig[];

export const SECRET_CHALLENGES: SecretChallengeConfig[] =
  secretKitchenData.challenges as SecretChallengeConfig[];

export const SECRET_CHALLENGES_BY_ID: Record<SecretKitchenChallengeId, SecretChallengeConfig> =
  Object.fromEntries(SECRET_CHALLENGES.map((c) => [c.id, c])) as Record<
    SecretKitchenChallengeId,
    SecretChallengeConfig
  >;

export const SECRET_MASTERY_RANKS: SecretMasteryRankConfig[] =
  secretKitchenData.masteryRanks as SecretMasteryRankConfig[];

export function createInitialSecretKitchenState(): SecretKitchenState {
  return {
    totalRuns: 0,
    totalServedInRush: 0,
    totalStars: 0,
    bestScoreByChallenge: {},
    bestStarsByChallenge: {},
    highCombo: 0,
    cooldownSeconds: 0,
    runsToday: 0,
    lastRunDay: 1,
    pendingSummary: null,
  };
}

export function getSecretKitchenMasteryRank(totalStars: number): SecretMasteryRankConfig {
  let current = SECRET_MASTERY_RANKS[0];
  for (const r of SECRET_MASTERY_RANKS) {
    if (totalStars >= r.minStars) {
      current = r;
    }
  }
  return current;
}

export function getNextSecretKitchenMasteryRank(
  totalStars: number
): SecretMasteryRankConfig | null {
  for (const r of SECRET_MASTERY_RANKS) {
    if (totalStars < r.minStars) {
      return r;
    }
  }
  return null;
}

export interface SecretKitchenBonuses {
  rank: SecretMasteryRankConfig;
  prepSpeedMultiplier: number;
  orderValueMultiplier: number;
  tipMultiplier: number;
}

export function getSecretKitchenBonuses(state: PersistentGameState): SecretKitchenBonuses {
  const rank = getSecretKitchenMasteryRank(state.secretKitchen?.totalStars ?? 0);
  return {
    rank,
    prepSpeedMultiplier: 1 + rank.prepSpeedBonusPct / 100,
    orderValueMultiplier: 1 + rank.orderValueBonusPct / 100,
    tipMultiplier: 1 + rank.tipBonusPct / 100,
  };
}

export function getEffectiveRunsToday(state: PersistentGameState): number {
  const sk = state.secretKitchen;
  if (!sk) return 0;
  if ((state.dayNumber || 1) > (sk.lastRunDay || 1)) return 0;
  return sk.runsToday ?? 0;
}

export function canStartSecretKitchenRun(
  state: PersistentGameState,
  challengeId: SecretKitchenChallengeId
): {
  allowed: boolean;
  reason: string | null;
  remainingRunsToday: number;
  cooldownSeconds: number;
} {
  const sk = state.secretKitchen ?? createInitialSecretKitchenState();
  const cfg = SECRET_CHALLENGES_BY_ID[challengeId];
  const runsToday = getEffectiveRunsToday(state);
  const remainingRunsToday = Math.max(0, MAX_FREE_RUNS_PER_DAY - runsToday);
  const cooldownSeconds = Math.max(0, Math.ceil(sk.cooldownSeconds ?? 0));

  if (!cfg) {
    return {
      allowed: false,
      reason: 'التحدي غير متاح.',
      remainingRunsToday,
      cooldownSeconds,
    };
  }

  if (sk.pendingSummary && !sk.pendingSummary.claimed) {
    return {
      allowed: false,
      reason: 'استلم مكافأة الجولة السابقة الأول يا معلم!',
      remainingRunsToday,
      cooldownSeconds,
    };
  }

  if ((sk.totalStars ?? 0) < cfg.requiredTotalStars) {
    return {
      allowed: false,
      reason: `محتاج ${cfg.requiredTotalStars} نجمة إجمالية لفتح التحدي ده.`,
      remainingRunsToday,
      cooldownSeconds,
    };
  }

  if (remainingRunsToday <= 0) {
    return {
      allowed: false,
      reason: `خلصت ${MAX_FREE_RUNS_PER_DAY} جولات اليوم — هتتجدد مع اليوم الجديد!`,
      remainingRunsToday: 0,
      cooldownSeconds,
    };
  }

  if (cooldownSeconds > 0) {
    return {
      allowed: false,
      reason: `المطبخ بيهدى شوية — استنى ${cooldownSeconds} ثانية.`,
      remainingRunsToday,
      cooldownSeconds,
    };
  }

  return {
    allowed: true,
    reason: null,
    remainingRunsToday,
    cooldownSeconds: 0,
  };
}

export function isSecretKitchenReady(state: PersistentGameState): boolean {
  const sk = state.secretKitchen;
  if (!sk) return true;
  if (sk.pendingSummary && !sk.pendingSummary.claimed) return true;
  const remainingRuns = Math.max(0, MAX_FREE_RUNS_PER_DAY - getEffectiveRunsToday(state));
  return remainingRuns > 0 && (sk.cooldownSeconds ?? 0) <= 0;
}

function generateTicket(
  challenge: SecretChallengeConfig,
  seq: number,
  excludeRecipeIds: string[],
  rng: () => number
): RushHourTicket {
  const eligible = SECRET_RECIPES.filter((r) => r.tier <= challenge.maxTier);
  const freshPool = eligible.filter((r) => !excludeRecipeIds.includes(r.id));
  const pool = freshPool.length > 0 ? freshPool : eligible;
  const recipe = pool[Math.floor(rng() * pool.length)] ?? eligible[0];
  const patron = SECRET_PATRONS[Math.floor(rng() * SECRET_PATRONS.length)] ?? SECRET_PATRONS[0];
  const isVip = rng() < challenge.vipChance;
  const maxPatience = isVip
    ? Math.max(10, challenge.ticketPatienceSeconds - 2)
    : challenge.ticketPatienceSeconds;

  return {
    id: `rush_t_${seq}`,
    patronName: patron.name,
    patronEmoji: patron.emoji,
    recipeId: recipe.id,
    recipeName: recipe.name,
    recipeEmoji: recipe.emoji,
    ingredients: [...recipe.ingredients],
    isVip,
    patienceSeconds: maxPatience,
    maxPatienceSeconds: maxPatience,
    baseScore: recipe.baseScore,
  };
}

export function createRushHourSession(
  challengeId: SecretKitchenChallengeId,
  rng: () => number = Math.random
): RushHourSession {
  const challenge = SECRET_CHALLENGES_BY_ID[challengeId] ?? SECRET_CHALLENGES[0];
  const tickets: RushHourTicket[] = [];
  const usedRecipes: string[] = [];
  let seq = 1;
  for (let i = 0; i < 3; i++) {
    const t = generateTicket(challenge, seq++, usedRecipes, rng);
    tickets.push(t);
    usedRecipes.push(t.recipeId);
  }

  return {
    challengeId: challenge.id,
    remainingSeconds: challenge.durationSeconds,
    durationSeconds: challenge.durationSeconds,
    tickets,
    tray: [],
    servedCount: 0,
    missedCount: 0,
    mistakesCount: 0,
    combo: 0,
    maxCombo: 0,
    score: 0,
    nextTicketSeq: seq,
    finished: false,
  };
}

function isMultisetSubset(
  candidate: SecretKitchenIngredientId[],
  target: SecretKitchenIngredientId[]
): boolean {
  if (candidate.length > target.length) return false;
  const counts: Record<string, number> = {};
  for (const id of target) {
    counts[id] = (counts[id] ?? 0) + 1;
  }
  for (const id of candidate) {
    if (!counts[id]) return false;
    counts[id] -= 1;
  }
  return true;
}

function isMultisetEqual(
  a: SecretKitchenIngredientId[],
  b: SecretKitchenIngredientId[]
): boolean {
  return a.length === b.length && isMultisetSubset(a, b);
}

export function getComboMultiplier(combo: number): number {
  if (combo >= 6) return 2.0;
  if (combo >= 3) return 1.5;
  return 1.0;
}

export interface IngredientTapResult {
  session: RushHourSession;
  outcome: 'added' | 'served' | 'mistake';
  servedTicket?: RushHourTicket;
  scoreGained?: number;
  bonusSeconds?: number;
}

export function tapSecretIngredient(
  session: RushHourSession,
  ingredientId: SecretKitchenIngredientId,
  rng: () => number = Math.random
): IngredientTapResult {
  if (session.finished) {
    return { session, outcome: 'added' };
  }

  const nextTray = [...session.tray, ingredientId];

  // 1. Check exact match with any active ticket (prefer most urgent / lowest patience)
  const exactMatches = session.tickets
    .filter((t) => isMultisetEqual(nextTray, t.ingredients))
    .sort((a, b) => a.patienceSeconds - b.patienceSeconds);

  if (exactMatches.length > 0) {
    const matched = exactMatches[0];
    const nextCombo = session.combo + 1;
    const nextMaxCombo = Math.max(session.maxCombo, nextCombo);
    const comboMult = getComboMultiplier(nextCombo);
    const vipMult = matched.isVip ? 1.6 : 1.0;
    const speedBonus = matched.patienceSeconds / Math.max(1, matched.maxPatienceSeconds) >= 0.55 ? 25 : 0;
    const scoreGained = Math.round(matched.baseScore * comboMult * vipMult) + speedBonus;
    const bonusSeconds = matched.isVip && nextCombo >= 3 ? 2 : 0;

    const challenge = SECRET_CHALLENGES_BY_ID[session.challengeId] ?? SECRET_CHALLENGES[0];
    const otherRecipeIds = session.tickets
      .filter((t) => t.id !== matched.id)
      .map((t) => t.recipeId);
    const replacement = generateTicket(
      challenge,
      session.nextTicketSeq,
      [...otherRecipeIds, matched.recipeId],
      rng
    );

    const nextTickets = session.tickets.map((t) => (t.id === matched.id ? replacement : t));

    return {
      session: {
        ...session,
        tickets: nextTickets,
        tray: [],
        servedCount: session.servedCount + 1,
        combo: nextCombo,
        maxCombo: nextMaxCombo,
        score: session.score + scoreGained,
        remainingSeconds: Math.min(
          session.durationSeconds,
          session.remainingSeconds + bonusSeconds
        ),
        nextTicketSeq: session.nextTicketSeq + 1,
      },
      outcome: 'served',
      servedTicket: matched,
      scoreGained,
      bonusSeconds,
    };
  }

  // 2. Check partial prefix/subset match with at least one active ticket
  const validPartial = session.tickets.some((t) => isMultisetSubset(nextTray, t.ingredients));
  if (validPartial) {
    return {
      session: {
        ...session,
        tray: nextTray,
      },
      outcome: 'added',
    };
  }

  // 3. Invalid ingredient combination -> mistake, reset tray & break combo
  return {
    session: {
      ...session,
      tray: [],
      combo: 0,
      mistakesCount: session.mistakesCount + 1,
    },
    outcome: 'mistake',
  };
}

export function clearSecretTray(session: RushHourSession): RushHourSession {
  return {
    ...session,
    tray: [],
  };
}

export function tickRushHourSession(
  session: RushHourSession,
  dt: number,
  rng: () => number = Math.random
): RushHourSession {
  if (session.finished || dt <= 0) return session;

  const challenge = SECRET_CHALLENGES_BY_ID[session.challengeId] ?? SECRET_CHALLENGES[0];
  const nextRemaining = Math.max(0, session.remainingSeconds - dt);

  let missedCount = session.missedCount;
  let combo = session.combo;
  let nextTicketSeq = session.nextTicketSeq;

  const nextTickets = session.tickets.map((t) => {
    const nextPatience = t.patienceSeconds - dt;
    if (nextPatience <= 0) {
      missedCount += 1;
      combo = 0;
      const otherIds = session.tickets.filter((o) => o.id !== t.id).map((o) => o.recipeId);
      return generateTicket(challenge, nextTicketSeq++, [...otherIds, t.recipeId], rng);
    }
    return {
      ...t,
      patienceSeconds: nextPatience,
    };
  });

  return {
    ...session,
    remainingSeconds: nextRemaining,
    tickets: nextTickets,
    missedCount,
    combo,
    nextTicketSeq,
    finished: nextRemaining <= 0,
  };
}

export function computeRushHourSummary(session: RushHourSession): RushHourPendingSummary {
  const cfg = SECRET_CHALLENGES_BY_ID[session.challengeId] ?? SECRET_CHALLENGES[0];
  const [s1, s2, s3] = cfg.starTargets;

  let stars: 0 | 1 | 2 | 3 = 0;
  if (session.servedCount >= s3) stars = 3;
  else if (session.servedCount >= s2) stars = 2;
  else if (session.servedCount >= s1) stars = 1;

  // Even a 0-star warm-up run grants a small participation payout if at least 1 drink was served
  const scoreBonusCash = Math.round(session.score * 0.08);
  const baseMoney =
    stars > 0
      ? cfg.moneyByStar[stars - 1] + scoreBonusCash
      : session.servedCount > 0
      ? Math.max(40, session.servedCount * 25 + scoreBonusCash)
      : 0;
  const baseTokens = stars > 0 ? cfg.tokensByStar[stars - 1] : 0;
  const baseXp =
    stars > 0 ? cfg.xpByStar[stars - 1] : Math.max(0, session.servedCount * 6);
  const baseSeasonPoints =
    stars > 0 ? cfg.seasonPointsByStar[stars - 1] : Math.max(0, session.servedCount * 4);
  const baseRelation = stars === 3 ? 5 : stars === 2 ? 3 : stars === 1 ? 2 : 0;

  return {
    challengeId: cfg.id,
    servedCount: session.servedCount,
    missedCount: session.missedCount,
    mistakesCount: session.mistakesCount,
    maxCombo: session.maxCombo,
    score: session.score,
    stars,
    baseMoney,
    baseTokens,
    baseXp,
    baseSeasonPoints,
    baseRelation,
    grantsAntiqueOnClaim: stars === 3,
    claimed: false,
  };
}

export function recordRushHourCompletion(
  state: PersistentGameState,
  session: RushHourSession
): RushHourPendingSummary {
  const summary = computeRushHourSummary(session);
  const sk = state.secretKitchen ?? createInitialSecretKitchenState();
  const currentDay = state.dayNumber || 1;
  const effectiveRunsToday = getEffectiveRunsToday(state);

  const prevBestScore = sk.bestScoreByChallenge[summary.challengeId] ?? 0;
  const prevBestStars = sk.bestStarsByChallenge[summary.challengeId] ?? 0;

  state.secretKitchen = {
    ...sk,
    totalRuns: sk.totalRuns + 1,
    totalServedInRush: sk.totalServedInRush + summary.servedCount,
    bestScoreByChallenge: {
      ...sk.bestScoreByChallenge,
      [summary.challengeId]: Math.max(prevBestScore, summary.score),
    },
    bestStarsByChallenge: {
      ...sk.bestStarsByChallenge,
      [summary.challengeId]: Math.max(prevBestStars, summary.stars),
    },
    highCombo: Math.max(sk.highCombo, summary.maxCombo),
    cooldownSeconds: COOLDOWN_SECONDS_BETWEEN_RUNS,
    runsToday: effectiveRunsToday + 1,
    lastRunDay: currentDay,
    pendingSummary: summary,
  };

  return summary;
}

export interface RushHourClaimResult {
  summary: RushHourPendingSummary;
  moneyGained: number;
  tokensGained: number;
  xpGained: number;
  seasonPointsGained: number;
  relationGained: number;
  doubled: boolean;
  rankUpTitle: string | null;
  antiqueReveal: AntiqueGrantResult | null;
}

export function claimRushHourReward(
  state: PersistentGameState,
  doubleWithAd: boolean,
  updateReputationFn: (current: number, delta: number) => number,
  rng: () => number = Math.random,
  now: number = Date.now()
): RushHourClaimResult | null {
  const sk = state.secretKitchen;
  if (!sk || !sk.pendingSummary || sk.pendingSummary.claimed) return null;

  const summary = sk.pendingSummary;
  const prevRank = getSecretKitchenMasteryRank(sk.totalStars);
  const mult = doubleWithAd ? 2 : 1;

  const moneyGained = Math.round(summary.baseMoney * mult);
  const tokensGained = summary.baseTokens * mult;
  const xpGained = summary.baseXp * mult;
  const seasonPointsGained = summary.baseSeasonPoints * mult;
  const relationGained = summary.baseRelation;

  if (moneyGained > 0) {
    state.money += moneyGained;
    state.totalEarned += moneyGained;
  }
  if (tokensGained > 0) {
    state.rareTokens = (state.rareTokens ?? 0) + tokensGained;
  }
  if (relationGained > 0 && state.economicEvents) {
    state.economicEvents = {
      ...state.economicEvents,
      neighborhoodRelation: Math.min(
        100,
        (state.economicEvents.neighborhoodRelation ?? 60) + relationGained
      ),
    };
  }
  if (summary.stars > 0) {
    const repDelta = summary.stars === 3 ? 0.12 : summary.stars === 2 ? 0.08 : 0.04;
    state.reputation = updateReputationFn(state.reputation, repDelta);
  }
  if (xpGained > 0) {
    addMoallemXp(state, xpGained, now, false);
  }
  if (seasonPointsGained > 0) {
    addSeasonPassPoints(state, seasonPointsGained, false, now);
  }

  let antiqueReveal: AntiqueGrantResult | null = null;
  if (summary.grantsAntiqueOnClaim) {
    antiqueReveal = grantRandomAntiqueBySource(state, ['crate', 'gift'], rng, now);
  }

  const nextTotalStars = sk.totalStars + summary.stars;
  const nextRank = getSecretKitchenMasteryRank(nextTotalStars);
  let rankUpTitle: string | null = null;
  if (nextRank.rank > prevRank.rank) {
    rankUpTitle = nextRank.title;
    state.notifications = [
      {
        id: `sk_rank_${nextRank.rank}_${now}`,
        timestamp: now,
        category: 'milestone' as const,
        title: `${nextRank.badge} ترقية المطبخ السري: ${nextRank.title}!`,
        message: `أصبح عندك +${nextRank.prepSpeedBonusPct}% سرعة تحضير و+${nextRank.orderValueBonusPct}% قيمة طلبات دائمة!`,
        read: false,
      },
      ...state.notifications,
    ].slice(0, 30);
  }

  state.secretKitchen = {
    ...sk,
    totalStars: nextTotalStars,
    pendingSummary: null,
  };

  return {
    summary: { ...summary, claimed: true },
    moneyGained,
    tokensGained,
    xpGained,
    seasonPointsGained,
    relationGained,
    doubled: doubleWithAd,
    rankUpTitle,
    antiqueReveal,
  };
}

export function tickSecretKitchen(state: PersistentGameState, dt: number): void {
  const sk = state.secretKitchen;
  if (!sk || dt <= 0) return;

  let changed = false;
  let nextCooldown = sk.cooldownSeconds;
  let nextRunsToday = sk.runsToday;
  let nextLastRunDay = sk.lastRunDay;

  if ((state.dayNumber || 1) > (sk.lastRunDay || 1)) {
    nextRunsToday = 0;
    nextLastRunDay = state.dayNumber;
    nextCooldown = 0;
    changed = true;
  } else if (sk.cooldownSeconds > 0) {
    nextCooldown = Math.max(0, sk.cooldownSeconds - dt);
    changed = true;
  }

  if (changed) {
    state.secretKitchen = {
      ...sk,
      cooldownSeconds: nextCooldown,
      runsToday: nextRunsToday,
      lastRunDay: nextLastRunDay,
    };
  }
}
