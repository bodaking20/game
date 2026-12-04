import boardData from '../data/neighborhoodBoard.json';
import { openAntiqueCrate, type AntiqueGrantResult } from './antiques';
import { MENU_CONFIG } from './config';
import { addSeasonPassPoints } from './seasonPass';
import { addMoallemXp } from './talents';
import type {
  AntiqueCrateId,
  MenuItemId,
  NeighborhoodBoardOrder,
  NeighborhoodBoardState,
  NeighborhoodOrderDifficulty,
  NeighborhoodOrderRequirement,
  PersistentGameState,
} from './types';

export interface NeighborhoodClientConfig {
  id: string;
  name: string;
  contactName: string;
  badge: string;
  locationHint: string;
  preferredItems: MenuItemId[];
  greeting: string;
}

export interface SupplyContractConfig {
  id: string;
  title: string;
  clientName: string;
  badge: string;
  description: string;
  metric: 'hotDrinks' | 'totalOrders' | 'revenue';
  target: number;
  rewardMoney: number;
  rewardTokens: number;
  rewardXp: number;
  rewardSeasonPoints: number;
  rewardRelation: number;
  rewardCrateId: AntiqueCrateId | null;
}

export interface NeighborhoodLoyaltyRankConfig {
  rank: number;
  title: string;
  minScore: number;
  badge: string;
  payoutBonusPct: number;
  tipBonusPct: number;
  prepSpeedBonusPct: number;
}

export const BOARD_MAX_ACTIVE_ORDERS: number = boardData.maxActiveOrders;
export const BOARD_MAX_STREAK_STEPS: number = boardData.maxStreakBonusSteps;
export const BOARD_STREAK_STEP_PCT: number = boardData.streakBonusStepPct;
export const BOARD_DECLINE_COOLDOWN_SECONDS: number = boardData.declineCooldownSeconds;

export const NEIGHBORHOOD_CLIENTS: readonly NeighborhoodClientConfig[] =
  boardData.clients as NeighborhoodClientConfig[];

export const SUPPLY_CONTRACTS: readonly SupplyContractConfig[] =
  boardData.contracts as SupplyContractConfig[];

export const NEIGHBORHOOD_LOYALTY_RANKS: readonly NeighborhoodLoyaltyRankConfig[] =
  boardData.loyaltyRanks as NeighborhoodLoyaltyRankConfig[];

export function getUnlockedMenuList(
  unlockedMenuItems?: Partial<Record<MenuItemId, boolean>>
): MenuItemId[] {
  const unlocked = (Object.keys(MENU_CONFIG) as MenuItemId[]).filter((id) =>
    unlockedMenuItems ? Boolean(unlockedMenuItems[id]) : MENU_CONFIG[id].unlockedByDefault
  );
  return unlocked.length > 0 ? unlocked : ['tea', 'coffee'];
}

export function getSupplyContractById(contractId: string): SupplyContractConfig | undefined {
  return SUPPLY_CONTRACTS.find((c) => c.id === contractId);
}

export function getNeighborhoodLoyaltyRank(deliveryScore: number): NeighborhoodLoyaltyRankConfig {
  const safeScore = Math.max(0, Math.floor(deliveryScore));
  let current = NEIGHBORHOOD_LOYALTY_RANKS[0];
  for (const r of NEIGHBORHOOD_LOYALTY_RANKS) {
    if (safeScore >= r.minScore) {
      current = r;
    }
  }
  return current;
}

export function getNextNeighborhoodLoyaltyRank(
  deliveryScore: number
): NeighborhoodLoyaltyRankConfig | null {
  const safeScore = Math.max(0, Math.floor(deliveryScore));
  return NEIGHBORHOOD_LOYALTY_RANKS.find((r) => r.minScore > safeScore) ?? null;
}

export function getNeighborhoodBoardBonuses(state: PersistentGameState): {
  payoutMultiplier: number;
  tipMultiplier: number;
  prepSpeedMultiplier: number;
  rank: NeighborhoodLoyaltyRankConfig;
} {
  const score = state.neighborhoodBoard?.deliveryScore ?? 0;
  const rank = getNeighborhoodLoyaltyRank(score);
  return {
    payoutMultiplier: Math.round((1 + rank.payoutBonusPct / 100) * 1000) / 1000,
    tipMultiplier: Math.round((1 + rank.tipBonusPct / 100) * 1000) / 1000,
    prepSpeedMultiplier: Math.round((1 + rank.prepSpeedBonusPct / 100) * 1000) / 1000,
    rank,
  };
}

export function getBoardStreakMultiplier(streak: number): number {
  const steps = Math.max(0, Math.min(BOARD_MAX_STREAK_STEPS, Math.floor(streak)));
  return Math.round((1 + (steps * BOARD_STREAK_STEP_PCT) / 100) * 100) / 100;
}

export function generateBoardOrder(
  unlockedMenuItems: Partial<Record<MenuItemId, boolean>> | undefined,
  difficulty: NeighborhoodOrderDifficulty,
  seq: number,
  excludeClientIds: string[] = [],
  rng: () => number = Math.random
): NeighborhoodBoardOrder {
  const unlocked = getUnlockedMenuList(unlockedMenuItems);
  const candidates = NEIGHBORHOOD_CLIENTS.filter((c) => !excludeClientIds.includes(c.id));
  const pool = candidates.length > 0 ? candidates : NEIGHBORHOOD_CLIENTS;
  const client = pool[Math.floor(rng() * pool.length)];

  // Choose items preferring client's favorites that are currently unlocked
  const preferredUnlocked = client.preferredItems.filter((id) => unlocked.includes(id));
  const itemPool = preferredUnlocked.length > 0 ? [...preferredUnlocked] : [...unlocked];
  for (const id of unlocked) {
    if (!itemPool.includes(id)) itemPool.push(id);
  }

  const desiredCount =
    difficulty === 'easy'
      ? 1
      : difficulty === 'medium'
      ? Math.min(2, itemPool.length)
      : Math.min(itemPool.length >= 3 ? 3 : 2, itemPool.length);

  const pickedItems: MenuItemId[] = [];
  const availableCopy = [...itemPool];
  for (let i = 0; i < desiredCount && availableCopy.length > 0; i++) {
    const pickIdx = i === 0 ? 0 : Math.floor(rng() * availableCopy.length);
    const [picked] = availableCopy.splice(pickIdx, 1);
    pickedItems.push(picked);
  }

  const requirements: NeighborhoodOrderRequirement[] = pickedItems.map((itemId, idx) => {
    let target = 3;
    if (difficulty === 'easy') {
      target = 3 + Math.floor(rng() * 3); // 3..5
    } else if (difficulty === 'medium') {
      target = (idx === 0 ? 4 : 3) + Math.floor(rng() * 3); // 3..6
    } else {
      target = (idx === 0 ? 6 : 4) + Math.floor(rng() * 4); // 4..9
    }
    return { itemId, target, progress: 0 };
  });

  const baseValue = requirements.reduce(
    (sum, req) => sum + MENU_CONFIG[req.itemId].basePrice * req.target,
    0
  );
  const diffMult = difficulty === 'easy' ? 1.55 : difficulty === 'medium' ? 1.85 : 2.25;
  const rewardMoney = Math.max(85, Math.round((baseValue * diffMult) / 5) * 5);
  const rewardTokens = difficulty === 'hard' ? 2 : difficulty === 'medium' ? 1 : 0;
  const rewardRelation = difficulty === 'hard' ? 5 : difficulty === 'medium' ? 3 : 2;
  const rewardXp = difficulty === 'hard' ? 85 : difficulty === 'medium' ? 50 : 30;
  const rewardSeasonPoints = difficulty === 'hard' ? 50 : difficulty === 'medium' ? 30 : 20;
  const maxSeconds = difficulty === 'hard' ? 300 : difficulty === 'medium' ? 240 : 180;

  return {
    id: `nb_ord_${seq}`,
    clientId: client.id,
    clientName: client.name,
    contactName: client.contactName,
    badge: client.badge,
    locationHint: client.locationHint,
    greeting: client.greeting,
    difficulty,
    requirements,
    rewardMoney,
    rewardTokens,
    rewardRelation,
    rewardXp,
    rewardSeasonPoints,
    remainingSeconds: maxSeconds,
    maxSeconds,
  };
}

export function createInitialNeighborhoodBoardState(
  unlockedMenuItems?: Partial<Record<MenuItemId, boolean>>,
  rng: () => number = Math.random
): NeighborhoodBoardState {
  const difficulties: NeighborhoodOrderDifficulty[] = ['easy', 'medium', 'hard'];
  const orders: NeighborhoodBoardOrder[] = [];
  const usedClients: string[] = [];
  let seq = 1;

  for (const diff of difficulties) {
    const order = generateBoardOrder(unlockedMenuItems, diff, seq++, usedClients, rng);
    usedClients.push(order.clientId);
    orders.push(order);
  }

  return {
    orders,
    refillCooldownSeconds: 0,
    streak: 0,
    totalDelivered: 0,
    totalContractsCompleted: 0,
    deliveryScore: 0,
    activeContract: null,
    completedContractWeeks: [],
    nextOrderSeq: seq,
  };
}

export function isBoardOrderReady(order: NeighborhoodBoardOrder): boolean {
  return order.requirements.every((r) => r.progress >= r.target);
}

export function getNextIncompleteRequirement(
  order: NeighborhoodBoardOrder
): NeighborhoodOrderRequirement | null {
  return order.requirements.find((r) => r.progress < r.target) ?? null;
}

export function getPrepareTrayCost(order: NeighborhoodBoardOrder): number {
  const nextReq = getNextIncompleteRequirement(order);
  if (!nextReq) return 0;
  const basePrice = MENU_CONFIG[nextReq.itemId]?.basePrice ?? 16;
  return Math.max(8, Math.round(basePrice * 0.55));
}

export function prepareBoardOrderTray(
  state: PersistentGameState,
  orderId: string
): { itemId: MenuItemId; cost: number; orderReady: boolean } | null {
  const board = state.neighborhoodBoard;
  if (!board) return null;
  const orderIdx = board.orders.findIndex((o) => o.id === orderId);
  if (orderIdx < 0) return null;
  const order = board.orders[orderIdx];
  const nextReq = getNextIncompleteRequirement(order);
  if (!nextReq) return null;

  const cost = getPrepareTrayCost(order);
  if (state.money < cost) return null;

  state.money -= cost;
  const updatedReqs = order.requirements.map((r) =>
    r === nextReq ? { ...r, progress: Math.min(r.target, r.progress + 1) } : r
  );
  const updatedOrder: NeighborhoodBoardOrder = {
    ...order,
    requirements: updatedReqs,
  };
  const nextOrders = [...board.orders];
  nextOrders[orderIdx] = updatedOrder;

  state.neighborhoodBoard = {
    ...board,
    orders: nextOrders,
  };

  return {
    itemId: nextReq.itemId,
    cost,
    orderReady: isBoardOrderReady(updatedOrder),
  };
}

export function completeBoardOrderViaAd(
  state: PersistentGameState,
  orderId: string
): NeighborhoodBoardOrder | null {
  const board = state.neighborhoodBoard;
  if (!board) return null;
  const idx = board.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  const order = board.orders[idx];
  if (isBoardOrderReady(order)) return null;

  const completed: NeighborhoodBoardOrder = {
    ...order,
    requirements: order.requirements.map((r) => ({ ...r, progress: r.target })),
    completedViaAd: true,
  };
  const nextOrders = [...board.orders];
  nextOrders[idx] = completed;

  state.neighborhoodBoard = {
    ...board,
    orders: nextOrders,
  };
  return completed;
}

export interface BoardDeliveryResult {
  order: NeighborhoodBoardOrder;
  totalMoney: number;
  tokensGained: number;
  relationGained: number;
  xpGained: number;
  seasonPointsGained: number;
  newStreak: number;
  rankUpTitle: string | null;
}

export function deliverBoardOrder(
  state: PersistentGameState,
  orderId: string,
  updateReputationFn: (current: number, delta: number) => number,
  rng: () => number = Math.random,
  now: number = Date.now()
): BoardDeliveryResult | null {
  const board = state.neighborhoodBoard;
  if (!board) return null;
  const idx = board.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  const order = board.orders[idx];
  if (!isBoardOrderReady(order)) return null;

  const prevRank = getNeighborhoodLoyaltyRank(board.deliveryScore);
  const streakMult = getBoardStreakMultiplier(board.streak);
  const rankMult = getNeighborhoodBoardBonuses(state).payoutMultiplier;
  const totalMoney = Math.round(order.rewardMoney * streakMult * rankMult);

  state.money += totalMoney;
  state.totalEarned += totalMoney;
  if (order.rewardTokens > 0) {
    state.rareTokens = (state.rareTokens ?? 0) + order.rewardTokens;
  }
  if (state.economicEvents) {
    state.economicEvents = {
      ...state.economicEvents,
      neighborhoodRelation: Math.min(
        100,
        (state.economicEvents.neighborhoodRelation ?? 60) + order.rewardRelation
      ),
    };
  }
  const repDelta = order.difficulty === 'hard' ? 0.09 : order.difficulty === 'medium' ? 0.06 : 0.04;
  state.reputation = updateReputationFn(state.reputation, repDelta);

  addMoallemXp(state, order.rewardXp, now, false);
  addSeasonPassPoints(state, order.rewardSeasonPoints, false, now);

  const scoreAdd = order.difficulty === 'hard' ? 3 : order.difficulty === 'medium' ? 2 : 1;
  const nextScore = board.deliveryScore + scoreAdd;
  const nextRank = getNeighborhoodLoyaltyRank(nextScore);
  const newStreak = board.streak + 1;

  // Replace delivered slot immediately with a fresh order of the same difficulty
  const otherClientIds = board.orders
    .filter((o) => o.id !== orderId)
    .map((o) => o.clientId);
  const replacement = generateBoardOrder(
    state.unlockedMenuItems,
    order.difficulty,
    board.nextOrderSeq,
    [...otherClientIds, order.clientId],
    rng
  );

  const nextOrders = [...board.orders];
  nextOrders[idx] = replacement;

  state.neighborhoodBoard = {
    ...board,
    orders: nextOrders,
    streak: newStreak,
    totalDelivered: board.totalDelivered + 1,
    deliveryScore: nextScore,
    nextOrderSeq: board.nextOrderSeq + 1,
  };

  let rankUpTitle: string | null = null;
  if (nextRank.rank > prevRank.rank) {
    rankUpTitle = nextRank.title;
    state.notifications = [
      {
        id: `nb_rank_${nextRank.rank}_${now}`,
        timestamp: now,
        category: 'milestone' as const,
        title: `${nextRank.badge} ترقية مورد الحي: ${nextRank.title}!`,
        message: `أصبح عندك +${nextRank.payoutBonusPct}% عائد توصيل و+${nextRank.tipBonusPct}% بقشيش دائم!`,
        read: false,
      },
      ...state.notifications,
    ].slice(0, 30);
  }

  return {
    order,
    totalMoney,
    tokensGained: order.rewardTokens,
    relationGained: order.rewardRelation,
    xpGained: order.rewardXp,
    seasonPointsGained: order.rewardSeasonPoints,
    newStreak,
    rankUpTitle,
  };
}

export function declineBoardOrder(state: PersistentGameState, orderId: string): boolean {
  const board = state.neighborhoodBoard;
  if (!board) return false;
  const exists = board.orders.some((o) => o.id === orderId);
  if (!exists) return false;

  state.neighborhoodBoard = {
    ...board,
    orders: board.orders.filter((o) => o.id !== orderId),
    refillCooldownSeconds: BOARD_DECLINE_COOLDOWN_SECONDS,
    streak: Math.max(0, board.streak - 1),
  };
  return true;
}

export function startSupplyContract(
  state: PersistentGameState,
  contractId: string
): SupplyContractConfig | null {
  const board = state.neighborhoodBoard;
  if (!board || board.activeContract) return null;
  const cfg = getSupplyContractById(contractId);
  if (!cfg) return null;

  const currentWeek = Math.max(1, Math.ceil((state.dayNumber || 1) / 7));
  state.neighborhoodBoard = {
    ...board,
    activeContract: {
      contractId: cfg.id,
      startedWeek: currentWeek,
      progress: 0,
      target: cfg.target,
      claimed: false,
    },
  };
  return cfg;
}

export function isActiveContractReady(state: PersistentGameState): boolean {
  const ac = state.neighborhoodBoard?.activeContract;
  if (!ac || ac.claimed) return false;
  return ac.progress >= ac.target;
}

export interface ContractClaimResult {
  contract: SupplyContractConfig;
  moneyGained: number;
  tokensGained: number;
  xpGained: number;
  seasonPointsGained: number;
  relationGained: number;
  doubled: boolean;
  antiqueReveal: AntiqueGrantResult | null;
}

export function claimSupplyContract(
  state: PersistentGameState,
  doubleWithAd: boolean,
  updateReputationFn: (current: number, delta: number) => number,
  rng: () => number = Math.random,
  now: number = Date.now()
): ContractClaimResult | null {
  const board = state.neighborhoodBoard;
  if (!board || !board.activeContract || !isActiveContractReady(state)) return null;
  const cfg = getSupplyContractById(board.activeContract.contractId);
  if (!cfg) return null;

  const mult = doubleWithAd ? 2 : 1;
  const rankMult = getNeighborhoodBoardBonuses(state).payoutMultiplier;
  const moneyGained = Math.round(cfg.rewardMoney * rankMult * mult);
  const tokensGained = cfg.rewardTokens * mult;
  const xpGained = cfg.rewardXp * mult;
  const seasonPointsGained = cfg.rewardSeasonPoints * mult;
  const relationGained = cfg.rewardRelation;

  state.money += moneyGained;
  state.totalEarned += moneyGained;
  state.rareTokens = (state.rareTokens ?? 0) + tokensGained;
  state.reputation = updateReputationFn(state.reputation, 0.14);

  if (state.economicEvents) {
    state.economicEvents = {
      ...state.economicEvents,
      neighborhoodRelation: Math.min(
        100,
        (state.economicEvents.neighborhoodRelation ?? 60) + relationGained
      ),
    };
  }

  addMoallemXp(state, xpGained, now, false);
  addSeasonPassPoints(state, seasonPointsGained, false, now);

  let antiqueReveal: AntiqueGrantResult | null = null;
  if (cfg.rewardCrateId) {
    antiqueReveal = openAntiqueCrate(state, cfg.rewardCrateId, 'ad_free', rng, now);
  }

  const weekNum = board.activeContract.startedWeek;
  const nextWeeks = board.completedContractWeeks.includes(weekNum)
    ? board.completedContractWeeks
    : [...board.completedContractWeeks, weekNum];

  state.neighborhoodBoard = {
    ...board,
    activeContract: null,
    totalContractsCompleted: board.totalContractsCompleted + 1,
    deliveryScore: board.deliveryScore + 5,
    completedContractWeeks: nextWeeks,
  };

  return {
    contract: cfg,
    moneyGained,
    tokensGained,
    xpGained,
    seasonPointsGained,
    relationGained,
    doubled: doubleWithAd,
    antiqueReveal,
  };
}

export function recordOrderInNeighborhoodBoard(
  state: PersistentGameState,
  itemId: MenuItemId,
  moneyEarned: number
): void {
  const board = state.neighborhoodBoard;
  if (!board) return;

  let ordersChanged = false;
  const nextOrders = board.orders.map((order) => {
    let reqUpdated = false;
    const nextReqs = order.requirements.map((req) => {
      if (!reqUpdated && req.itemId === itemId && req.progress < req.target) {
        reqUpdated = true;
        return { ...req, progress: Math.min(req.target, req.progress + 1) };
      }
      return req;
    });
    if (reqUpdated) {
      ordersChanged = true;
      return { ...order, requirements: nextReqs };
    }
    return order;
  });

  let nextActiveContract = board.activeContract;
  if (nextActiveContract && !nextActiveContract.claimed) {
    const cfg = getSupplyContractById(nextActiveContract.contractId);
    if (cfg) {
      const isHotDrink = itemId === 'tea' || itemId === 'coffee' || itemId === 'sahlab';
      let delta = 0;
      if (cfg.metric === 'totalOrders') delta = 1;
      else if (cfg.metric === 'hotDrinks' && isHotDrink) delta = 1;
      else if (cfg.metric === 'revenue') delta = Math.max(0, Math.round(moneyEarned));

      if (delta > 0 && nextActiveContract.progress < nextActiveContract.target) {
        nextActiveContract = {
          ...nextActiveContract,
          progress: Math.min(nextActiveContract.target, nextActiveContract.progress + delta),
        };
        ordersChanged = true;
      }
    }
  }

  if (ordersChanged) {
    state.neighborhoodBoard = {
      ...board,
      orders: nextOrders,
      activeContract: nextActiveContract,
    };
  }
}

export function tickNeighborhoodBoard(
  state: PersistentGameState,
  dt: number,
  rng: () => number = Math.random
): boolean {
  const board = state.neighborhoodBoard;
  if (!board) return false;

  let changed = false;
  let nextSeq = board.nextOrderSeq;
  let nextRefill = Math.max(0, board.refillCooldownSeconds - dt);

  const nextOrders: NeighborhoodBoardOrder[] = [];
  for (const order of board.orders) {
    if (isBoardOrderReady(order)) {
      // Ready orders stay waiting patiently for player delivery!
      nextOrders.push(order);
      continue;
    }
    const rem = order.remainingSeconds - dt;
    if (rem <= 0) {
      changed = true;
      // Smoothly replace expired order with a fresh one of the same difficulty
      const exclude = nextOrders.map((o) => o.clientId);
      nextOrders.push(
        generateBoardOrder(state.unlockedMenuItems, order.difficulty, nextSeq++, exclude, rng)
      );
    } else {
      nextOrders.push({ ...order, remainingSeconds: rem });
    }
  }

  if (nextOrders.length < BOARD_MAX_ACTIVE_ORDERS && nextRefill <= 0) {
    const existingDiffs = nextOrders.map((o) => o.difficulty);
    const missingDiff: NeighborhoodOrderDifficulty = !existingDiffs.includes('easy')
      ? 'easy'
      : !existingDiffs.includes('medium')
      ? 'medium'
      : 'hard';
    const exclude = nextOrders.map((o) => o.clientId);
    nextOrders.push(
      generateBoardOrder(state.unlockedMenuItems, missingDiff, nextSeq++, exclude, rng)
    );
    nextRefill = 0;
    changed = true;
  }

  if (changed || board.refillCooldownSeconds > 0) {
    state.neighborhoodBoard = {
      ...board,
      orders: nextOrders,
      refillCooldownSeconds: nextRefill,
      nextOrderSeq: nextSeq,
    };
    return changed;
  }

  // Always persist decremented timers without forcing excessive HUD rebuilds
  state.neighborhoodBoard = {
    ...board,
    orders: nextOrders,
    refillCooldownSeconds: nextRefill,
    nextOrderSeq: nextSeq,
  };
  return false;
}

export function countNeighborhoodBoardActionable(state: PersistentGameState): number {
  const board = state.neighborhoodBoard;
  if (!board) return 0;
  let count = 0;
  for (const o of board.orders) {
    if (isBoardOrderReady(o)) count += 1;
  }
  if (isActiveContractReady(state)) count += 1;
  return count;
}
