import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANTIQUE_COLLECTIONS,
  ANTIQUE_CRATES,
  ANTIQUE_ITEMS,
  ANTIQUE_SHARD_CRAFT_COST,
  canClaimDailyAntiqueGift,
  canCraftAntiqueWithShards,
  canOpenAntiqueCrate,
  claimDailyAntiqueGift,
  craftAntiqueWithShards,
  getAntiqueBonuses,
  getCollectionProgress,
  getItemsInCollection,
  getUnlockedAntiqueCount,
  grantAntiqueItem,
  openAntiqueCrate,
} from './antiques';
import {
  collectCelebrityRewardAndFinish,
  getCelebrityById,
  startCelebrityVisit,
} from './celebrities';
import {
  calculatePrepDuration,
  calculateShopMood,
  calculateTipAmount,
  createInitialPersistentState,
  updateReputation,
} from './economy';
import { SPRITE_URLS } from './sprites';

test('antiques catalog has 55 unique items across 5 collections with valid sprites and celebrity links', () => {
  assert.ok(ANTIQUE_ITEMS.length >= 50, 'Expected at least 50 antiques');
  assert.equal(ANTIQUE_ITEMS.length, 55);
  assert.equal(ANTIQUE_COLLECTIONS.length, 5);
  assert.equal(ANTIQUE_CRATES.length, 3);

  const seenIds = new Set<string>();
  for (const item of ANTIQUE_ITEMS) {
    assert.ok(!seenIds.has(item.id), `Duplicate antique ID: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(item.name.trim().length > 0);
    assert.ok(item.story.trim().length > 10);
    assert.ok(item.iconSpriteKey in SPRITE_URLS, `Invalid sprite key ${item.iconSpriteKey}`);
    if (item.linkedCelebrityId) {
      assert.ok(
        getCelebrityById(item.linkedCelebrityId),
        `Invalid celebrity link ${item.linkedCelebrityId}`
      );
    }
  }

  for (const col of ANTIQUE_COLLECTIONS) {
    assert.ok(col.iconSpriteKey in SPRITE_URLS);
    assert.equal(getItemsInCollection(col.id).length, 11);
  }
});

test('daily antique gift can be claimed once per game day and resets on next day', () => {
  const state = createInitialPersistentState(1000);
  assert.equal(canClaimDailyAntiqueGift(state), true);

  const first = claimDailyAntiqueGift(state, () => 0.1, 2000);
  assert.ok(first);
  assert.equal(first.isNew, true);
  assert.equal(getUnlockedAntiqueCount(state), 1);
  assert.equal(canClaimDailyAntiqueGift(state), false);
  assert.equal(claimDailyAntiqueGift(state, () => 0.2, 3000), null);

  state.dayNumber += 1;
  assert.equal(canClaimDailyAntiqueGift(state), true);
  const second = claimDailyAntiqueGift(state, () => 0.3, 4000);
  assert.ok(second);
  assert.equal(getUnlockedAntiqueCount(state), 2);
});

test('opening antique crates deducts currency, increments count, and converts duplicates to shards', () => {
  const state = createInitialPersistentState(1000);
  state.money = 100;
  assert.equal(canOpenAntiqueCrate(state, 'baladi_box', 'money').allowed, false);

  state.money = 500;
  const open1 = openAntiqueCrate(state, 'baladi_box', 'money', () => 0.01, 2000);
  assert.ok(open1);
  assert.equal(state.money, 320);
  assert.equal(state.antiques.cratesOpened, 1);

  // Grant same item again to verify duplicate conversion into shards
  const dup = grantAntiqueItem(state, open1.item.id, 3000);
  assert.ok(dup);
  assert.equal(dup.isNew, false);
  assert.ok(dup.shardsGained > 0);
  assert.equal(state.antiques.shards, dup.shardsGained);
});

test('shard crafting unlocks any chosen locked antique and deducts 40 shards', () => {
  const state = createInitialPersistentState(1000);
  const target = ANTIQUE_ITEMS[0];
  assert.equal(canCraftAntiqueWithShards(state, target.id).allowed, false);

  state.antiques.shards = ANTIQUE_SHARD_CRAFT_COST + 5;
  assert.equal(canCraftAntiqueWithShards(state, target.id).allowed, true);

  const crafted = craftAntiqueWithShards(state, target.id, 5000);
  assert.ok(crafted);
  assert.equal(crafted.isNew, true);
  assert.equal(state.antiques.shards, 5);
  assert.equal(state.antiques.unlockedById[target.id]?.count, 1);
  assert.equal(canCraftAntiqueWithShards(state, target.id).allowed, false);
});

test('completing full collections activates permanent set bonuses in economy calculations', () => {
  const baseState = createInitialPersistentState(1000);
  const baseMood = calculateShopMood(baseState);
  const basePrep = calculatePrepDuration(baseState, 'tea');
  const baseTip = calculateTipAmount(baseState, 20);

  const boostedState = createInitialPersistentState(1000);
  // Complete lanterns (+12 mood) and nasba (+15% prep speed) and autographs (+20% tips)
  for (const item of getItemsInCollection('lanterns')) {
    grantAntiqueItem(boostedState, item.id, 2000);
  }
  assert.equal(getCollectionProgress(boostedState, 'lanterns').completed, true);

  for (const item of getItemsInCollection('nasba')) {
    grantAntiqueItem(boostedState, item.id, 3000);
  }
  for (const item of getItemsInCollection('autographs')) {
    grantAntiqueItem(boostedState, item.id, 4000);
  }

  const bonuses = getAntiqueBonuses(boostedState);
  assert.equal(bonuses.completedSetsCount, 3);
  assert.equal(bonuses.moodBonus, 12);
  assert.equal(bonuses.prepSpeedMultiplier, 1.15);
  assert.ok(bonuses.tipMultiplier > 1.3);

  assert.ok(calculateShopMood(boostedState) > baseMood);
  assert.ok(calculatePrepDuration(boostedState, 'tea') < basePrep);
  assert.ok(calculateTipAmount(boostedState, 20) > baseTip);
});

test('collecting a linked celebrity visit reward automatically unlocks their antique item', () => {
  const state = createInitialPersistentState(1000);
  const guest = getCelebrityById('football_red_striker');
  assert.ok(guest);

  startCelebrityVisit(state, guest, 1500);
  const reward = collectCelebrityRewardAndFinish(state, updateReputation, false, 2000);
  assert.ok(reward);
  assert.equal(state.antiques.unlockedById['auto_red_striker_ball']?.count, 1);
});
