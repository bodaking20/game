import antiquesData from '../data/antiques.json';
import type { SpriteKey } from './sprites';
import type {
  AntiqueCollectionId,
  AntiqueCrateId,
  AntiqueRarity,
  AntiqueSource,
  AntiquesProgressState,
  PersistentGameState,
} from './types';

export interface AntiqueSetBonus {
  incomeMultiplier: number;
  trafficMultiplier: number;
  tipMultiplier: number;
  prepSpeedMultiplier: number;
  moodBonus: number;
}

export interface AntiqueCollectionConfig {
  id: AntiqueCollectionId;
  name: string;
  shortLabel: string;
  subtitle: string;
  iconSpriteKey: SpriteKey;
  bonusLabel: string;
  setBonus: AntiqueSetBonus;
}

export interface AntiqueCrateConfig {
  id: AntiqueCrateId;
  name: string;
  subtitle: string;
  moneyCost: number;
  tokenCost: number;
  iconSpriteKey: SpriteKey;
  weights: Record<AntiqueRarity, number>;
}

export interface AntiqueItemConfig {
  id: string;
  name: string;
  collectionId: AntiqueCollectionId;
  rarity: AntiqueRarity;
  source: AntiqueSource;
  sourceHint: string;
  story: string;
  iconSpriteKey: SpriteKey;
  linkedCelebrityId?: string;
}

export const ANTIQUE_COLLECTIONS: readonly AntiqueCollectionConfig[] =
  antiquesData.collections as AntiqueCollectionConfig[];

export const ANTIQUE_COLLECTIONS_BY_ID: Record<AntiqueCollectionId, AntiqueCollectionConfig> =
  Object.fromEntries(ANTIQUE_COLLECTIONS.map((c) => [c.id, c])) as Record<
    AntiqueCollectionId,
    AntiqueCollectionConfig
  >;

export const ANTIQUE_ITEMS: readonly AntiqueItemConfig[] =
  antiquesData.items as AntiqueItemConfig[];

export const ANTIQUE_ITEMS_BY_ID: Record<string, AntiqueItemConfig> = Object.fromEntries(
  ANTIQUE_ITEMS.map((item) => [item.id, item])
);

export const ANTIQUE_CRATES: readonly AntiqueCrateConfig[] =
  antiquesData.crates as AntiqueCrateConfig[];

export const ANTIQUE_CRATES_BY_ID: Record<AntiqueCrateId, AntiqueCrateConfig> = Object.fromEntries(
  ANTIQUE_CRATES.map((crate) => [crate.id, crate])
) as Record<AntiqueCrateId, AntiqueCrateConfig>;

export const ANTIQUE_SHARD_CRAFT_COST: number = antiquesData.shardCraftCost;
export const PER_ITEM_INCOME_BONUS: number = antiquesData.perItemIncomeBonus;
export const PER_ITEM_TIP_BONUS: number = antiquesData.perItemTipBonus;
export const DUPLICATE_REWARDS: Record<AntiqueRarity, { shards: number; tokens: number }> =
  antiquesData.duplicateRewards as Record<AntiqueRarity, { shards: number; tokens: number }>;

export const ANTIQUE_RARITY_META: Record<
  AntiqueRarity,
  { label: string; badgeClass: string; borderClass: string }
> = {
  common: {
    label: 'عادي',
    badgeClass: 'bg-[#3b2d22] text-[#e7d7bf] border-[#a88b68]/50',
    borderClass: 'border-[#c89b3c]/35',
  },
  rare: {
    label: 'نادر',
    badgeClass: 'bg-[#123346] text-[#93c5fd] border-[#38bdf8]/60',
    borderClass: 'border-[#38bdf8]/60',
  },
  epic: {
    label: 'ملحمي',
    badgeClass: 'bg-[#3b153c] text-[#f0abfc] border-[#e879f9]/65',
    borderClass: 'border-[#e879f9]/65',
  },
  legendary: {
    label: 'أسطوري',
    badgeClass: 'bg-[#452b0d] text-[#fde047] border-[#facc15]/80',
    borderClass: 'border-[#facc15]/85',
  },
};

export const ANTIQUE_SOURCE_LABELS: Record<AntiqueSource, string> = {
  crate: 'صناديق التحف',
  celebrity: 'ضيوف القهوة المشاهير',
  mission: 'المهمات والإنجازات',
  gift: 'هدايا الحي والشارع',
};

export function createInitialAntiquesState(): AntiquesProgressState {
  return {
    unlockedById: {},
    shards: 0,
    cratesOpened: 0,
    lastDailyGiftDay: 0,
    recentUnlockId: null,
  };
}

export function getAntiqueById(id: string | null | undefined): AntiqueItemConfig | null {
  if (!id) return null;
  return ANTIQUE_ITEMS_BY_ID[id] ?? null;
}

export function getItemsInCollection(collectionId: AntiqueCollectionId): AntiqueItemConfig[] {
  return ANTIQUE_ITEMS.filter((item) => item.collectionId === collectionId);
}

export function getUnlockedAntiqueCount(state: PersistentGameState): number {
  const unlocked = state.antiques?.unlockedById ?? {};
  let count = 0;
  for (const item of ANTIQUE_ITEMS) {
    if ((unlocked[item.id]?.count ?? 0) > 0) count++;
  }
  return count;
}

export function getCollectionProgress(
  state: PersistentGameState,
  collectionId: AntiqueCollectionId
): { unlocked: number; total: number; completed: boolean } {
  const items = getItemsInCollection(collectionId);
  const unlockedMap = state.antiques?.unlockedById ?? {};
  let unlocked = 0;
  for (const item of items) {
    if ((unlockedMap[item.id]?.count ?? 0) > 0) unlocked++;
  }
  return {
    unlocked,
    total: items.length,
    completed: items.length > 0 && unlocked >= items.length,
  };
}

export function getCompletedCollectionIds(state: PersistentGameState): AntiqueCollectionId[] {
  return ANTIQUE_COLLECTIONS.filter((c) => getCollectionProgress(state, c.id).completed).map(
    (c) => c.id
  );
}

export interface ComputedAntiqueBonuses {
  incomeMultiplier: number;
  trafficMultiplier: number;
  tipMultiplier: number;
  prepSpeedMultiplier: number;
  moodBonus: number;
  unlockedCount: number;
  completedSetsCount: number;
}

export function getAntiqueBonuses(state: PersistentGameState): ComputedAntiqueBonuses {
  const unlockedCount = getUnlockedAntiqueCount(state);
  let incomeMultiplier = 1 + unlockedCount * PER_ITEM_INCOME_BONUS;
  let trafficMultiplier = 1;
  let tipMultiplier = 1 + unlockedCount * PER_ITEM_TIP_BONUS;
  let prepSpeedMultiplier = 1;
  let moodBonus = 0;
  let completedSetsCount = 0;

  for (const col of ANTIQUE_COLLECTIONS) {
    if (getCollectionProgress(state, col.id).completed) {
      completedSetsCount++;
      incomeMultiplier *= col.setBonus.incomeMultiplier;
      trafficMultiplier *= col.setBonus.trafficMultiplier;
      tipMultiplier *= col.setBonus.tipMultiplier;
      prepSpeedMultiplier *= col.setBonus.prepSpeedMultiplier;
      moodBonus += col.setBonus.moodBonus;
    }
  }

  return {
    incomeMultiplier: Math.round(incomeMultiplier * 1000) / 1000,
    trafficMultiplier: Math.round(trafficMultiplier * 1000) / 1000,
    tipMultiplier: Math.round(tipMultiplier * 1000) / 1000,
    prepSpeedMultiplier: Math.round(prepSpeedMultiplier * 1000) / 1000,
    moodBonus,
    unlockedCount,
    completedSetsCount,
  };
}

export interface AntiqueGrantResult {
  item: AntiqueItemConfig;
  isNew: boolean;
  shardsGained: number;
  tokensGained: number;
  completedCollection: AntiqueCollectionConfig | null;
}

export function grantAntiqueItem(
  state: PersistentGameState,
  itemId: string,
  now: number = Date.now()
): AntiqueGrantResult | null {
  const item = getAntiqueById(itemId);
  if (!item) return null;

  if (!state.antiques) {
    state.antiques = createInitialAntiquesState();
  }

  const wasCompleted = getCollectionProgress(state, item.collectionId).completed;
  const existing = state.antiques.unlockedById[item.id];
  const isNew = !existing || existing.count <= 0;

  let shardsGained = 0;
  let tokensGained = 0;

  if (!isNew) {
    const dup = DUPLICATE_REWARDS[item.rarity];
    shardsGained = dup.shards;
    tokensGained = dup.tokens;
    state.rareTokens = (state.rareTokens ?? 0) + tokensGained;
  }

  state.antiques = {
    ...state.antiques,
    unlockedById: {
      ...state.antiques.unlockedById,
      [item.id]: {
        count: (existing?.count ?? 0) + 1,
        firstUnlockedAt: existing?.firstUnlockedAt ?? now,
      },
    },
    shards: (state.antiques.shards ?? 0) + shardsGained,
    recentUnlockId: item.id,
  };

  const nowCompleted = getCollectionProgress(state, item.collectionId).completed;
  const completedCollection =
    !wasCompleted && nowCompleted ? ANTIQUE_COLLECTIONS_BY_ID[item.collectionId] : null;

  if (completedCollection) {
    state.notifications = [
      {
        id: `antique_set_${completedCollection.id}_${now}`,
        timestamp: now,
        category: 'milestone' as const,
        title: `🏆 اكتملت مجموعة «${completedCollection.name}»!`,
        message: `ألف مبروك يا معلم! اتفعّل البونص الدائم: ${completedCollection.bonusLabel}`,
        read: false,
      },
      ...state.notifications,
    ].slice(0, 30);
  }

  return {
    item,
    isNew,
    shardsGained,
    tokensGained,
    completedCollection,
  };
}

export function grantLinkedCelebrityAntique(
  state: PersistentGameState,
  guestId: string,
  now: number = Date.now()
): AntiqueGrantResult | null {
  const linked = ANTIQUE_ITEMS.find((i) => i.linkedCelebrityId === guestId);
  if (!linked) return null;
  return grantAntiqueItem(state, linked.id, now);
}

export function grantRandomAntiqueBySource(
  state: PersistentGameState,
  sources: AntiqueSource[],
  rng: () => number = Math.random,
  now: number = Date.now()
): AntiqueGrantResult | null {
  const unlockedMap = state.antiques?.unlockedById ?? {};
  const pool = ANTIQUE_ITEMS.filter((i) => sources.includes(i.source));
  if (pool.length === 0) return null;

  const unowned = pool.filter((i) => (unlockedMap[i.id]?.count ?? 0) === 0);
  const targetPool = unowned.length > 0 ? unowned : pool;
  const chosen = targetPool[Math.floor(rng() * targetPool.length)];
  return grantAntiqueItem(state, chosen.id, now);
}

export function canClaimDailyAntiqueGift(state: PersistentGameState): boolean {
  const lastDay = state.antiques?.lastDailyGiftDay ?? 0;
  return state.dayNumber > lastDay;
}

export function claimDailyAntiqueGift(
  state: PersistentGameState,
  rng: () => number = Math.random,
  now: number = Date.now()
): AntiqueGrantResult | null {
  if (!canClaimDailyAntiqueGift(state)) return null;
  if (!state.antiques) {
    state.antiques = createInitialAntiquesState();
  }
  const res = grantRandomAntiqueBySource(state, ['gift', 'crate'], rng, now);
  if (!res) return null;
  state.antiques = {
    ...state.antiques,
    lastDailyGiftDay: state.dayNumber,
  };
  return res;
}

function rollRarityFromWeights(
  weights: Record<AntiqueRarity, number>,
  rng: () => number
): AntiqueRarity {
  const order: AntiqueRarity[] = ['common', 'rare', 'epic', 'legendary'];
  const total = order.reduce((sum, r) => sum + Math.max(0, weights[r] ?? 0), 0);
  if (total <= 0) return 'common';
  let roll = rng() * total;
  for (const r of order) {
    roll -= Math.max(0, weights[r] ?? 0);
    if (roll <= 0) return r;
  }
  return 'common';
}

export function canOpenAntiqueCrate(
  state: PersistentGameState,
  crateId: AntiqueCrateId,
  payWith: 'money' | 'tokens' | 'ad_free'
): { allowed: boolean; reason: string | null } {
  const crate = ANTIQUE_CRATES_BY_ID[crateId];
  if (!crate) return { allowed: false, reason: 'صندوق غير متاح' };
  if (payWith === 'ad_free') return { allowed: true, reason: null };

  if (payWith === 'tokens') {
    if (crate.tokenCost <= 0) {
      return { allowed: false, reason: 'الصندوق ده متاح بالجنيه بس' };
    }
    if ((state.rareTokens ?? 0) < crate.tokenCost) {
      return { allowed: false, reason: `محتاج ${crate.tokenCost} تميّز` };
    }
    return { allowed: true, reason: null };
  }

  if (state.money < crate.moneyCost) {
    return {
      allowed: false,
      reason: `محتاج ${crate.moneyCost.toLocaleString('ar-EG')} ج`,
    };
  }
  return { allowed: true, reason: null };
}

export function openAntiqueCrate(
  state: PersistentGameState,
  crateId: AntiqueCrateId,
  payWith: 'money' | 'tokens' | 'ad_free',
  rng: () => number = Math.random,
  now: number = Date.now()
): AntiqueGrantResult | null {
  const check = canOpenAntiqueCrate(state, crateId, payWith);
  if (!check.allowed) return null;
  const crate = ANTIQUE_CRATES_BY_ID[crateId];

  if (payWith === 'money') {
    state.money -= crate.moneyCost;
  } else if (payWith === 'tokens') {
    state.rareTokens = Math.max(0, (state.rareTokens ?? 0) - crate.tokenCost);
  }

  if (!state.antiques) {
    state.antiques = createInitialAntiquesState();
  }

  const rolledRarity = rollRarityFromWeights(crate.weights, rng);
  const byRarity = ANTIQUE_ITEMS.filter((item) => item.rarity === rolledRarity);
  const pool = byRarity.length > 0 ? byRarity : ANTIQUE_ITEMS;
  const unlockedMap = state.antiques.unlockedById;
  const unowned = pool.filter((item) => (unlockedMap[item.id]?.count ?? 0) === 0);

  // Fair collector protection: 75% chance to pick an unowned piece of that rarity if available
  const pickPool = unowned.length > 0 && rng() < 0.75 ? unowned : pool;
  const chosen = pickPool[Math.floor(rng() * pickPool.length)];

  const result = grantAntiqueItem(state, chosen.id, now);
  if (!result) return null;

  state.antiques = {
    ...state.antiques,
    cratesOpened: (state.antiques.cratesOpened ?? 0) + 1,
  };
  return result;
}

export function canCraftAntiqueWithShards(
  state: PersistentGameState,
  itemId: string
): { allowed: boolean; reason: string | null } {
  const item = getAntiqueById(itemId);
  if (!item) return { allowed: false, reason: 'تحفة غير موجودة' };
  const owned = (state.antiques?.unlockedById?.[itemId]?.count ?? 0) > 0;
  if (owned) return { allowed: false, reason: 'التحفة دي معاك بالفعل' };
  const shards = state.antiques?.shards ?? 0;
  if (shards < ANTIQUE_SHARD_CRAFT_COST) {
    return {
      allowed: false,
      reason: `محتاج ${ANTIQUE_SHARD_CRAFT_COST} شظية تحف (معاك ${shards})`,
    };
  }
  return { allowed: true, reason: null };
}

export function craftAntiqueWithShards(
  state: PersistentGameState,
  itemId: string,
  now: number = Date.now()
): AntiqueGrantResult | null {
  const check = canCraftAntiqueWithShards(state, itemId);
  if (!check.allowed) return null;
  state.antiques = {
    ...state.antiques,
    shards: Math.max(0, (state.antiques.shards ?? 0) - ANTIQUE_SHARD_CRAFT_COST),
  };
  return grantAntiqueItem(state, itemId, now);
}
