import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_CONFIG,
  checkAdAvailability,
  createInitialAdState,
  pruneOldAdTimestamps,
  recordAdWatched,
} from './adService';
import {
  answerCelebrityWeirdQuestion,
  buyBranchTv,
  canBuyBranchTv,
  CELEBRITY_GUESTS,
  claimDerbyMatchReward,
  collectCelebrityRewardAndFinish,
  getCelebrityBoostMultipliers,
  getDiscoveredCelebrityCount,
  isGuestEligibleNow,
  pickNextCelebrityGuest,
  recordDerbyOrder,
  serveCelebritySpecialDrink,
  startCelebrityVisit,
  startDerbyMatch,
  takeCelebritySelfie,
  tickCelebritiesAndDerby,
  TV_UPGRADE_CONFIG,
} from './celebrities';
import { createInitialPersistentState, updateReputation } from './economy';
import { SPRITE_URLS } from './sprites';

test('celebrities.json ships 21 fictional inspired guests across all 4 categories with valid sprites', () => {
  assert.equal(CELEBRITY_GUESTS.length, 21);

  const ids = new Set<string>();
  const byCategory: Record<string, number> = {};
  for (const guest of CELEBRITY_GUESTS) {
    assert.ok(!ids.has(guest.id), `Duplicate celebrity id: ${guest.id}`);
    ids.add(guest.id);
    byCategory[guest.category] = (byCategory[guest.category] ?? 0) + 1;
    assert.ok(guest.spriteKey in SPRITE_URLS, `Unknown spriteKey ${guest.spriteKey} for ${guest.id}`);
    assert.ok(guest.dialogues.weirdChoices.length >= 2, `Expected >=2 weird choices for ${guest.id}`);
    assert.ok(guest.tipAmount > 0);
    assert.ok(guest.specialReward.autographTitle.length > 0);
  }

  assert.equal(byCategory.football, 8);
  assert.equal(byCategory.actors, 5);
  assert.equal(byCategory.singers, 4);
  assert.equal(byCategory.others, 4);
});

test('isGuestEligibleNow respects reputation, TV, match, and night conditions', () => {
  const state = createInitialPersistentState(1000);
  state.reputation = 2.0;
  state.timeOfDay = 0.2;
  state.branches[state.activeBranch].hasTv = false;
  state.derbyMatch.active = false;

  const redStriker = CELEBRITY_GUESTS.find((g) => g.id === 'football_red_striker')!;
  assert.equal(isGuestEligibleNow(state, redStriker), false);

  state.reputation = 4.5;
  assert.equal(isGuestEligibleNow(state, redStriker), false, 'Still requires TV and match');

  state.branches[state.activeBranch].hasTv = true;
  state.derbyMatch.active = true;
  assert.equal(isGuestEligibleNow(state, redStriker), true);
});

test('full celebrity visit flow grants special drink bonus, weird answer tip, selfie rep, 2x ad tip, and unique autograph', () => {
  const state = createInitialPersistentState(1000);
  const startMoney = state.money;
  const guest = CELEBRITY_GUESTS.find((g) => g.specialReward.type === 'boost')!;

  startCelebrityVisit(state, guest, 2000);
  assert.equal(state.celebrities.activeVisit?.guestId, guest.id);

  const drinkRes = serveCelebritySpecialDrink(state, updateReputation);
  assert.ok(drinkRes && drinkRes.bonusMoney > 0);
  assert.equal(state.celebrities.activeVisit?.servedSpecialDrink, true);
  assert.equal(serveCelebritySpecialDrink(state, updateReputation), null, 'Cannot serve twice');

  const ansRes = answerCelebrityWeirdQuestion(state, 0, updateReputation);
  assert.ok(ansRes && ansRes.bonusTip > 0 && ansRes.reply.length > 0);
  assert.equal(state.celebrities.activeVisit?.answeredQuestion, true);

  const selfieRes = takeCelebritySelfie(state, updateReputation);
  assert.ok(selfieRes && selfieRes.repDelta > 0);
  assert.equal(state.celebrities.activeVisit?.tookSelfie, true);

  const rewardRes = collectCelebrityRewardAndFinish(state, updateReputation, true, 3000);
  assert.ok(rewardRes);
  assert.ok(rewardRes.totalTip > guest.tipAmount * 2);
  assert.equal(rewardRes.autographAdded, true);
  assert.ok(rewardRes.boostLabel);

  assert.equal(state.celebrities.activeVisit, null);
  assert.equal(state.celebrities.visitsById[guest.id], 1);
  assert.equal(state.celebrities.autographs.length, 1);
  assert.equal(getDiscoveredCelebrityCount(state), 1);
  assert.ok(state.money > startMoney);

  const boostMults = getCelebrityBoostMultipliers(state);
  assert.ok(boostMults.traffic > 1 && boostMults.tip > 1 && boostMults.speed > 1);

  // Second visit increments visit count without duplicating autograph
  startCelebrityVisit(state, guest, 4000);
  const secondRes = collectCelebrityRewardAndFinish(state, updateReputation, false, 5000);
  assert.ok(secondRes);
  assert.equal(secondRes.autographAdded, false);
  assert.equal(state.celebrities.visitsById[guest.id], 2);
  assert.equal(state.celebrities.autographs.length, 1);
});

test('TV upgrade and Derby Match lifecycle track red/white table orders and pay rewards', () => {
  const state = createInitialPersistentState(1000);
  state.money = 100;
  assert.equal(canBuyBranchTv(state).canBuy, false);
  assert.equal(buyBranchTv(state), false);
  assert.equal(startDerbyMatch(state, 2000), false, 'Cannot start derby without TV');

  state.money = TV_UPGRADE_CONFIG.cost + 50;
  assert.equal(canBuyBranchTv(state).canBuy, true);
  assert.equal(buyBranchTv(state), true);
  assert.equal(state.branches[state.activeBranch].hasTv, true);
  assert.equal(state.money, 50);

  assert.equal(startDerbyMatch(state, 3000), true);
  assert.equal(state.derbyMatch.active, true);
  assert.equal(state.derbyMatch.matchesHosted, 1);

  recordDerbyOrder(state, 'red');
  recordDerbyOrder(state, 'red');
  recordDerbyOrder(state, 'white');
  assert.equal(state.derbyMatch.redOrders, 2);
  assert.equal(state.derbyMatch.whiteOrders, 1);

  // Fast-forward derby timer to finish
  const tickRes = tickCelebritiesAndDerby(state, state.derbyMatch.remainingSeconds + 1, () => 0.5, 4000);
  assert.equal(tickRes.derbyFinished, true);
  assert.equal(state.derbyMatch.active, false);
  assert.equal(state.derbyMatch.rewardClaimed, false);

  const claimRes = claimDerbyMatchReward(state, updateReputation);
  assert.ok(claimRes);
  assert.ok(claimRes.money > 0);
  assert.ok(claimRes.tokens > 0);
  assert.equal(state.derbyMatch.rewardClaimed, true);
  assert.equal(claimDerbyMatchReward(state, updateReputation), null, 'Cannot double claim derby reward');
});

test('pickNextCelebrityGuest honors forceRareOrHigher for opt-in rare summon', () => {
  const state = createInitialPersistentState(1000);
  state.reputation = 1.5;
  const picked = pickNextCelebrityGuest(state, () => 0.2, true);
  assert.ok(picked);
  assert.ok(picked.rarity === 'rare' || picked.rarity === 'legendary');
});

test('AdService enforces cooldowns, hourly cap, and prunes expired timestamps', () => {
  let adState = createInitialAdState();
  const baseTime = 1_000_000;

  let avail = checkAdAvailability(adState, baseTime);
  assert.equal(avail.allowed, true);
  assert.equal(avail.remainingThisHour, AD_CONFIG.maxAdsPerHour);

  // Watch first ad
  adState = recordAdWatched(adState, baseTime);
  assert.equal(adState.totalAdsWatched, 1);

  // Immediately blocked by cooldown
  avail = checkAdAvailability(adState, baseTime + 5_000);
  assert.equal(avail.allowed, false);
  assert.ok(avail.cooldownRemainingSeconds > 0);

  // Allowed again after cooldown expires
  const afterCooldown = baseTime + (AD_CONFIG.cooldownSeconds + 2) * 1000;
  avail = checkAdAvailability(adState, afterCooldown);
  assert.equal(avail.allowed, true);
  assert.equal(avail.remainingThisHour, AD_CONFIG.maxAdsPerHour - 1);

  // Fill up the hourly cap
  let t = afterCooldown;
  for (let i = 1; i < AD_CONFIG.maxAdsPerHour; i++) {
    adState = recordAdWatched(adState, t);
    t += (AD_CONFIG.cooldownSeconds + 2) * 1000;
  }

  avail = checkAdAvailability(adState, t);
  assert.equal(avail.allowed, false);
  assert.equal(avail.remainingThisHour, 0);

  // After 1 hour passes, old timestamps prune and ads are available again
  const oneHourLater = t + 60 * 60 * 1000 + 5_000;
  assert.equal(pruneOldAdTimestamps(adState.recentTimestamps, oneHourLater).length, 0);
  avail = checkAdAvailability(adState, oneHourLater);
  assert.equal(avail.allowed, true);
  assert.equal(avail.remainingThisHour, AD_CONFIG.maxAdsPerHour);
});
