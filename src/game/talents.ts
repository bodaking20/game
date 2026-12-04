import talentsData from '../data/talents.json';
import type { PersistentGameState, TalentBranchId, TalentProgressState } from './types';

export interface TalentBranchConfig {
  id: TalentBranchId;
  name: string;
  shortLabel: string;
  subtitle: string;
  accentHex: string;
  badgeBgClass: string;
}

export interface TalentPerRankEffect {
  prepSpeedPct?: number;
  patiencePct?: number;
  mistakeReductionPct?: number;
  sabiSpeedPct?: number;
  moodBonus?: number;
  incomePct?: number;
  tipPct?: number;
  upgradeDiscountPct?: number;
  wageDiscountPct?: number;
  trafficPct?: number;
  relationGainBonus?: number;
  celebrityCooldownReductionPct?: number;
  celebrityTipPct?: number;
  xpGainPct?: number;
}

export interface TalentNodeConfig {
  id: string;
  branchId: TalentBranchId;
  tier: 1 | 2 | 3 | 4;
  column: 'left' | 'center' | 'right';
  name: string;
  shortName: string;
  description: string;
  maxRank: number;
  parentIds: string[];
  minParentRank: number;
  minBranchPoints: number;
  isKeystone: boolean;
  iconName: string;
  perRank: TalentPerRankEffect;
  effectSummary: string;
}

export const TALENT_MAX_LEVEL: number = talentsData.maxLevel;
export const TALENT_STARTER_POINTS: number = talentsData.starterPoints;
export const TALENT_RESPEC_BASE_MONEY: number = talentsData.respecBaseMoneyCost;
export const TALENT_RESPEC_MONEY_STEP: number = talentsData.respecMoneyStep;
export const TALENT_RESPEC_MAX_MONEY: number = talentsData.respecMaxMoneyCost;
export const TALENT_RESPEC_TOKEN_COST: number = talentsData.respecTokenCost;
export const TALENT_XP_REWARDS = talentsData.xpRewards;

export const TALENT_BRANCHES: readonly TalentBranchConfig[] =
  talentsData.branches as TalentBranchConfig[];

export const TALENT_BRANCHES_BY_ID: Record<TalentBranchId, TalentBranchConfig> = Object.fromEntries(
  TALENT_BRANCHES.map((b) => [b.id, b])
) as Record<TalentBranchId, TalentBranchConfig>;

export const TALENT_NODES: readonly TalentNodeConfig[] = talentsData.nodes as TalentNodeConfig[];

export const TALENT_NODES_BY_ID: Record<string, TalentNodeConfig> = Object.fromEntries(
  TALENT_NODES.map((n) => [n.id, n])
);

export function createInitialTalentState(): TalentProgressState {
  return {
    level: 1,
    xp: 0,
    totalXp: 0,
    ranksById: {},
    respecCount: 0,
  };
}

export function getXpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(60 * Math.pow(safeLevel, 1.38));
}

export function getTotalTalentPointsEarned(level: number): number {
  const safeLevel = Math.max(1, Math.min(TALENT_MAX_LEVEL, Math.floor(level)));
  // Level 1 starts with starterPoints (1), and each level up grants +1 point
  return TALENT_STARTER_POINTS + (safeLevel - 1);
}

export function getSpentTalentPoints(state: PersistentGameState): number {
  const ranks = state.talents?.ranksById ?? {};
  let sum = 0;
  for (const node of TALENT_NODES) {
    sum += Math.max(0, Math.min(node.maxRank, Math.floor(ranks[node.id] ?? 0)));
  }
  return sum;
}

export function getBranchSpentPoints(
  state: PersistentGameState,
  branchId: TalentBranchId
): number {
  const ranks = state.talents?.ranksById ?? {};
  let sum = 0;
  for (const node of TALENT_NODES) {
    if (node.branchId === branchId) {
      sum += Math.max(0, Math.min(node.maxRank, Math.floor(ranks[node.id] ?? 0)));
    }
  }
  return sum;
}

export function getBranchMaxPoints(branchId: TalentBranchId): number {
  return TALENT_NODES.filter((n) => n.branchId === branchId).reduce(
    (sum, n) => sum + n.maxRank,
    0
  );
}

export function getUnspentTalentPoints(state: PersistentGameState): number {
  const earned = getTotalTalentPointsEarned(state.talents?.level ?? 1);
  const spent = getSpentTalentPoints(state);
  return Math.max(0, earned - spent);
}

export function getNodesInBranch(branchId: TalentBranchId): TalentNodeConfig[] {
  return TALENT_NODES.filter((n) => n.branchId === branchId);
}

export function getActiveKeystoneNode(state: PersistentGameState): TalentNodeConfig | null {
  const ranks = state.talents?.ranksById ?? {};
  for (const node of TALENT_NODES) {
    if (node.isKeystone && (ranks[node.id] ?? 0) > 0) {
      return node;
    }
  }
  return null;
}

export interface ComputedTalentBonuses {
  prepSpeedMultiplier: number;
  patienceMultiplier: number;
  mistakeReduction: number; // 0..0.65
  sabiSpeedMultiplier: number;
  moodBonus: number;
  incomeMultiplier: number;
  tipMultiplier: number;
  upgradeCostMultiplier: number; // e.g. 0.85 for 15% discount
  wageCostMultiplier: number; // e.g. 0.76 for 24% discount
  trafficMultiplier: number;
  relationGainBonus: number;
  celebrityCooldownMultiplier: number; // e.g. 0.7 for -30% wait
  celebrityTipMultiplier: number;
  xpGainMultiplier: number;
}

export function getTalentBonuses(state: PersistentGameState): ComputedTalentBonuses {
  const ranks = state.talents?.ranksById ?? {};
  let prepSpeedPct = 0;
  let patiencePct = 0;
  let mistakeReductionPct = 0;
  let sabiSpeedPct = 0;
  let moodBonus = 0;
  let incomePct = 0;
  let tipPct = 0;
  let upgradeDiscountPct = 0;
  let wageDiscountPct = 0;
  let trafficPct = 0;
  let relationGainBonus = 0;
  let celebrityCooldownReductionPct = 0;
  let celebrityTipPct = 0;
  let xpGainPct = 0;

  for (const node of TALENT_NODES) {
    const rank = Math.max(0, Math.min(node.maxRank, Math.floor(ranks[node.id] ?? 0)));
    if (rank <= 0) continue;
    const ef = node.perRank;
    if (ef.prepSpeedPct) prepSpeedPct += ef.prepSpeedPct * rank;
    if (ef.patiencePct) patiencePct += ef.patiencePct * rank;
    if (ef.mistakeReductionPct) mistakeReductionPct += ef.mistakeReductionPct * rank;
    if (ef.sabiSpeedPct) sabiSpeedPct += ef.sabiSpeedPct * rank;
    if (ef.moodBonus) moodBonus += ef.moodBonus * rank;
    if (ef.incomePct) incomePct += ef.incomePct * rank;
    if (ef.tipPct) tipPct += ef.tipPct * rank;
    if (ef.upgradeDiscountPct) upgradeDiscountPct += ef.upgradeDiscountPct * rank;
    if (ef.wageDiscountPct) wageDiscountPct += ef.wageDiscountPct * rank;
    if (ef.trafficPct) trafficPct += ef.trafficPct * rank;
    if (ef.relationGainBonus) relationGainBonus += ef.relationGainBonus * rank;
    if (ef.celebrityCooldownReductionPct) {
      celebrityCooldownReductionPct += ef.celebrityCooldownReductionPct * rank;
    }
    if (ef.celebrityTipPct) celebrityTipPct += ef.celebrityTipPct * rank;
    if (ef.xpGainPct) xpGainPct += ef.xpGainPct * rank;
  }

  return {
    prepSpeedMultiplier: Math.round((1 + prepSpeedPct / 100) * 1000) / 1000,
    patienceMultiplier: Math.round((1 + patiencePct / 100) * 1000) / 1000,
    mistakeReduction: Math.min(0.65, Math.round((mistakeReductionPct / 100) * 1000) / 1000),
    sabiSpeedMultiplier: Math.round((1 + sabiSpeedPct / 100) * 1000) / 1000,
    moodBonus,
    incomeMultiplier: Math.round((1 + incomePct / 100) * 1000) / 1000,
    tipMultiplier: Math.round((1 + tipPct / 100) * 1000) / 1000,
    upgradeCostMultiplier: Math.max(0.55, Math.round((1 - upgradeDiscountPct / 100) * 1000) / 1000),
    wageCostMultiplier: Math.max(0.6, Math.round((1 - wageDiscountPct / 100) * 1000) / 1000),
    trafficMultiplier: Math.round((1 + trafficPct / 100) * 1000) / 1000,
    relationGainBonus,
    celebrityCooldownMultiplier: Math.max(
      0.45,
      Math.round((1 - celebrityCooldownReductionPct / 100) * 1000) / 1000
    ),
    celebrityTipMultiplier: Math.round((1 + celebrityTipPct / 100) * 1000) / 1000,
    xpGainMultiplier: Math.round((1 + xpGainPct / 100) * 1000) / 1000,
  };
}

export function addMoallemXp(
  state: PersistentGameState,
  rawXp: number,
  now: number = Date.now(),
  applyBonus: boolean = true
): { xpAdded: number; levelsGained: number; newLevel: number } {
  if (!state.talents) {
    state.talents = createInitialTalentState();
  }
  const bonusMult = applyBonus ? getTalentBonuses(state).xpGainMultiplier : 1;
  const xpAdded = Math.max(0, Math.round(rawXp * bonusMult));
  if (xpAdded <= 0) {
    return { xpAdded: 0, levelsGained: 0, newLevel: state.talents.level };
  }

  let level = Math.max(1, Math.min(TALENT_MAX_LEVEL, state.talents.level));
  let xp = state.talents.xp + xpAdded;
  const totalXp = state.talents.totalXp + xpAdded;
  let levelsGained = 0;

  while (level < TALENT_MAX_LEVEL) {
    const needed = getXpRequiredForLevel(level);
    if (xp >= needed) {
      xp -= needed;
      level += 1;
      levelsGained += 1;
    } else {
      break;
    }
  }

  if (level >= TALENT_MAX_LEVEL) {
    xp = 0;
  }

  state.talents = {
    ...state.talents,
    level,
    xp,
    totalXp,
  };

  if (levelsGained > 0) {
    state.notifications = [
      {
        id: `talent_lvl_${level}_${now}`,
        timestamp: now,
        category: 'milestone' as const,
        title: `🌟 ترقّيت لمستوى المعلم ${level}!`,
        message: `كسبت +${levelsGained} نقطة موهبة جديدة — افتح «المواهب» وطوّر فرعك المفضل!`,
        read: false,
      },
      ...state.notifications,
    ].slice(0, 30);
  }

  return { xpAdded, levelsGained, newLevel: level };
}

export function canUpgradeTalentNode(
  state: PersistentGameState,
  nodeId: string
): { allowed: boolean; reason: string | null } {
  const node = TALENT_NODES_BY_ID[nodeId];
  if (!node) return { allowed: false, reason: 'موهبة غير موجودة' };

  const ranks = state.talents?.ranksById ?? {};
  const currentRank = Math.max(0, Math.floor(ranks[node.id] ?? 0));
  if (currentRank >= node.maxRank) {
    return { allowed: false, reason: 'وصلت لأقصى مستوى في الموهبة دي' };
  }

  if (node.isKeystone) {
    const activeKeystone = getActiveKeystoneNode(state);
    if (activeKeystone && activeKeystone.id !== node.id) {
      return {
        allowed: false,
        reason: `اخترت تاج «${activeKeystone.shortName}» بالفعل — اعمل إعادة توزيع لو عايز تغيّر التاج`,
      };
    }
  }

  const branchSpent = getBranchSpentPoints(state, node.branchId);
  if (branchSpent < node.minBranchPoints) {
    return {
      allowed: false,
      reason: `محتاج تصرف ${node.minBranchPoints} نقاط في ${TALENT_BRANCHES_BY_ID[node.branchId].shortLabel} الأول`,
    };
  }

  if (node.parentIds.length > 0) {
    const parentSatisfied = node.parentIds.some(
      (pid) => (ranks[pid] ?? 0) >= node.minParentRank
    );
    if (!parentSatisfied) {
      const parentNames = node.parentIds
        .map((pid) => TALENT_NODES_BY_ID[pid]?.shortName ?? pid)
        .join(' أو ');
      return {
        allowed: false,
        reason: `محتاج ترفع «${parentNames}» للمستوى ${node.minParentRank} الأول`,
      };
    }
  }

  const unspent = getUnspentTalentPoints(state);
  if (unspent <= 0) {
    return { allowed: false, reason: 'مفيش نقاط موهبة متاحة — ارفع مستوى المعلم عشان تكسب نقاط' };
  }

  return { allowed: true, reason: null };
}

export function upgradeTalentNode(
  state: PersistentGameState,
  nodeId: string
): { node: TalentNodeConfig; newRank: number } | null {
  const check = canUpgradeTalentNode(state, nodeId);
  if (!check.allowed) return null;

  if (!state.talents) {
    state.talents = createInitialTalentState();
  }
  const node = TALENT_NODES_BY_ID[nodeId];
  const nextRank = (state.talents.ranksById[node.id] ?? 0) + 1;

  state.talents = {
    ...state.talents,
    ranksById: {
      ...state.talents.ranksById,
      [node.id]: nextRank,
    },
  };

  return { node, newRank: nextRank };
}

export function getTalentRespecMoneyCost(state: PersistentGameState): number {
  const count = Math.max(0, state.talents?.respecCount ?? 0);
  return Math.min(
    TALENT_RESPEC_MAX_MONEY,
    TALENT_RESPEC_BASE_MONEY + count * TALENT_RESPEC_MONEY_STEP
  );
}

export function canRespecTalents(
  state: PersistentGameState,
  payWith: 'money' | 'tokens'
): { allowed: boolean; reason: string | null; cost: number } {
  const spent = getSpentTalentPoints(state);
  const cost =
    payWith === 'tokens' ? TALENT_RESPEC_TOKEN_COST : getTalentRespecMoneyCost(state);
  if (spent <= 0) {
    return { allowed: false, reason: 'لسه ما صرفتش أي نقاط موهبة', cost };
  }
  if (payWith === 'tokens') {
    if ((state.rareTokens ?? 0) < cost) {
      return { allowed: false, reason: `محتاج ${cost} تميّز`, cost };
    }
    return { allowed: true, reason: null, cost };
  }
  if (state.money < cost) {
    return { allowed: false, reason: `محتاج ${cost.toLocaleString('ar-EG')} ج`, cost };
  }
  return { allowed: true, reason: null, cost };
}

export function respecTalents(
  state: PersistentGameState,
  payWith: 'money' | 'tokens'
): { refundedPoints: number; costPaid: number } | null {
  const check = canRespecTalents(state, payWith);
  if (!check.allowed) return null;

  const refundedPoints = getSpentTalentPoints(state);
  if (payWith === 'tokens') {
    state.rareTokens = Math.max(0, (state.rareTokens ?? 0) - check.cost);
  } else {
    state.money = Math.max(0, state.money - check.cost);
  }

  state.talents = {
    ...(state.talents ?? createInitialTalentState()),
    ranksById: {},
    respecCount: (state.talents?.respecCount ?? 0) + 1,
  };

  return { refundedPoints, costPaid: check.cost };
}

export function computeRetroactiveTalentState(
  totalServed: number,
  completedChaptersCount: number,
  prestigeLevel: number
): TalentProgressState {
  const state = createInitialTalentState();
  const retroXp =
    Math.max(0, Math.floor(totalServed)) * TALENT_XP_REWARDS.orderServed +
    Math.max(0, Math.floor(completedChaptersCount)) * TALENT_XP_REWARDS.storyChapter +
    Math.max(0, Math.floor(prestigeLevel)) * 250;

  let level = 1;
  let xp = retroXp;
  while (level < TALENT_MAX_LEVEL) {
    const needed = getXpRequiredForLevel(level);
    if (xp >= needed) {
      xp -= needed;
      level += 1;
    } else {
      break;
    }
  }
  if (level >= TALENT_MAX_LEVEL) xp = 0;

  state.level = level;
  state.xp = xp;
  state.totalXp = retroXp;
  return state;
}
