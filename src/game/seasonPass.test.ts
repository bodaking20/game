import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CELEBRITY_GUESTS,
  getCelebrityById,
  getEligibleCelebrities,
  startCelebrityVisit,
} from './celebrities';
import {
  calculateCustomerArrivalInterval,
  calculatePrepDuration,
  calculateShopMood,
  calculateTipAmount,
  createInitialPersistentState,
} from './economy';
import {
  activateSeasonDoublePointsBoost,
  addSeasonPassPoints,
  canClaimSeasonTierReward,
  canUnlockSeasonPremium,
  claimSeasonQuest,
  claimSeasonTierReward,
  countSeasonPassActionableItems,
  equipSeasonDecor,
  getSeasonPassBonuses,
  getSeasonPassDaysRemaining,
  getSeasonPassTier,
  handleNewDayInSeasonPass,
  recordMistakeFixedInSeasonPass,
  recordOrderInSeasonPass,
  SEASON_DAILY_QUESTS,
  SEASON_EXCLUSIVE_DECORS,
  SEASON_EXCLUSIVE_GUESTS,
  SEASON_PASS_DURATION_DAYS,
  SEASON_PASS_MAX_TIER,
  SEASON_PASS_POINTS_PER_TIER,
  SEASON_PASS_PREMIUM_COST_TOKENS,
  SEASON_THEMES,
  SEASON_TIERS,
  SEASON_WEEKLY_QUESTS,
  tickSeasonPass,
  unlockSeasonPremiumPass,
} from './seasonPass';
import { SPRITE_URLS } from './sprites';

test('Season Pass catalog has 30-day cycle, 3 themes, 15 dual-track tiers, and valid exclusive guests', () => {
  assert.equal(SEASON_PASS_DURATION_DAYS, 30);
  assert.equal(SEASON_THEMES.length, 3);
  assert.equal(SEASON_TIERS.length, 15);
  assert.equal(SEASON_DAILY_QUESTS.length, 3);
  assert.equal(SEASON_WEEKLY_QUESTS.length, 3);
  assert.equal(SEASON_EXCLUSIVE_DECORS.length, 3);
  assert.equal(SEASON_EXCLUSIVE_GUESTS.length, 3);
  // Base Stage 1 celebrity catalog count remains untouched
  assert.equal(CELEBRITY_GUESTS.length, 21);

  for (const guest of SEASON_EXCLUSIVE_GUESTS) {
    assert.ok(SPRITE_URLS[guest.spriteKey], `Missing sprite for ${guest.id}`);
    assert.ok(getCelebrityById(guest.id), `getCelebrityById should resolve ${guest.id}`);
  }
});

test('recording orders and mistakes advances Season Pass quests and claiming supports 2x opt-in ad boost', () => {
  const state = createInitialPersistentState(1000);
  for (let i = 0; i < 10; i++) {
    recordOrderInSeasonPass(state, 'tea', 35);
  }
  recordMistakeFixedInSeasonPass(state);
  recordMistakeFixedInSeasonPass(state);
  recordMistakeFixedInSeasonPass(state);

  assert.equal(state.seasonPass.dailyProgress.ordersToday, 10);
  assert.equal(state.seasonPass.dailyProgress.hotDrinksToday, 10);
  assert.equal(state.seasonPass.dailyProgress.moneyToday, 350);
  assert.equal(state.seasonPass.weeklyProgress.mistakesWeek, 3);

  // Claim first daily quest normally
  const normalClaim = claimSeasonQuest(state, 'daily', 'sp_d_orders', false, 2000);
  assert.ok(normalClaim);
  assert.equal(normalClaim.doubled, false);
  assert.equal(normalClaim.pointsAdded, 45);
  assert.equal(state.seasonPass.points, 45);

  // Duplicate claim is blocked
  assert.equal(claimSeasonQuest(state, 'daily', 'sp_d_orders', false, 2001), null);

  // Claim second daily quest with opt-in 2x ad reward
  const adDoubleClaim = claimSeasonQuest(state, 'daily', 'sp_d_hot', true, 2002);
  assert.ok(adDoubleClaim);
  assert.equal(adDoubleClaim.doubled, true);
  assert.equal(adDoubleClaim.pointsAdded, 80);
  assert.equal(state.seasonPass.points, 125);
  assert.equal(getSeasonPassTier(state.seasonPass.points), 1);

  // Activating 15-minute 2x boost doubles subsequent normal claims and ticks down cleanly
  activateSeasonDoublePointsBoost(state);
  assert.equal(state.seasonPass.doublePointsRemainingSeconds, 900);
  const boostedClaim = claimSeasonQuest(state, 'daily', 'sp_d_income', false, 2003);
  assert.ok(boostedClaim);
  assert.equal(boostedClaim.doubled, true);
  assert.equal(boostedClaim.pointsAdded, 100);

  assert.equal(tickSeasonPass(state, 100), true);
  assert.equal(state.seasonPass.doublePointsRemainingSeconds, 800);
});

test('Premium Pass unlocks strictly with in-game rareTokens and unlocks Premium tier rewards', () => {
  const state = createInitialPersistentState(1000);
  addSeasonPassPoints(state, 300, false, 1500); // Tier 3
  assert.equal(getSeasonPassTier(state.seasonPass.points), 3);

  // Not enough tokens
  state.rareTokens = SEASON_PASS_PREMIUM_COST_TOKENS - 1;
  assert.equal(canUnlockSeasonPremium(state).allowed, false);
  assert.equal(unlockSeasonPremiumPass(state), false);
  assert.equal(canClaimSeasonTierReward(state, 1, 'premium'), false);

  // Enough tokens -> unlocks and deducts exact token cost
  state.rareTokens = SEASON_PASS_PREMIUM_COST_TOKENS + 5;
  assert.equal(canUnlockSeasonPremium(state).allowed, true);
  assert.equal(unlockSeasonPremiumPass(state), true);
  assert.equal(state.rareTokens, 5);
  assert.equal(state.seasonPass.premiumUnlocked, true);
  assert.equal(canClaimSeasonTierReward(state, 1, 'premium'), true);
  assert.ok(countSeasonPassActionableItems(state) >= 6); // 3 free + 3 premium
});

test('Tier 15 Free decor & Premium exclusive guest grant real gameplay bonuses and Celebrity Visit support', () => {
  const state = createInitialPersistentState(1000);
  const baseTip = calculateTipAmount(state, 100);
  const baseMood = calculateShopMood(state);

  state.rareTokens = 30;
  addSeasonPassPoints(state, SEASON_PASS_MAX_TIER * SEASON_PASS_POINTS_PER_TIER, false, 2000);
  unlockSeasonPremiumPass(state);

  // Claim Tier 15 Free -> Exclusive Ramadan Decor (+6% tips, +5 mood)
  const freeFinale = claimSeasonTierReward(state, 15, 'free', () => 0.5, 2100);
  assert.ok(freeFinale);
  assert.equal(freeFinale.unlockedDecorId, 'decor_ramadan_khayamiya');
  assert.equal(state.seasonPass.equippedDecorId, 'decor_ramadan_khayamiya');
  assert.ok(getSeasonPassBonuses(state).tipMultiplier > 1.05);
  assert.equal(getSeasonPassBonuses(state).moodBonus, 5);
  assert.ok(calculateTipAmount(state, 100) > baseTip);
  assert.ok(calculateShopMood(state) >= baseMood);

  // Unequipping visual decor keeps permanent bonus active
  assert.equal(equipSeasonDecor(state, null), true);
  assert.equal(state.seasonPass.equippedDecorId, null);
  assert.equal(getSeasonPassBonuses(state).moodBonus, 5);

  // Claim Tier 15 Premium -> Exclusive Legendary Guest (Hakawati) + 10 tokens
  const tokensBefore = state.rareTokens;
  const premFinale = claimSeasonTierReward(state, 15, 'premium', () => 0.5, 2200);
  assert.ok(premFinale);
  assert.equal(premFinale.unlockedGuestId, 'season_guest_hakawati');
  assert.equal(state.rareTokens, tokensBefore + 10);

  // Exclusive guest is now eligible in celebrity pool and can start a full interactive Celebrity Visit
  state.reputation = 5.0;
  const eligible = getEligibleCelebrities(state);
  assert.ok(eligible.some((g) => g.id === 'season_guest_hakawati'));
  const guestCfg = getCelebrityById('season_guest_hakawati');
  assert.ok(guestCfg);
  const visit = startCelebrityVisit(state, guestCfg, 2300);
  assert.equal(visit.guestId, 'season_guest_hakawati');
});

test('30-day rollover rotates to next theme while permanently preserving unlocked decors and exclusive guests', () => {
  const state = createInitialPersistentState(1000);
  state.rareTokens = 30;
  addSeasonPassPoints(state, 1500, false, 2000);
  unlockSeasonPremiumPass(state);
  claimSeasonTierReward(state, 15, 'free', () => 0.5, 2100);
  claimSeasonTierReward(state, 15, 'premium', () => 0.5, 2200);

  // Day 15: same season, daily quests reset
  state.dayNumber = 15;
  assert.equal(getSeasonPassDaysRemaining(state), 16);
  const midRoll = handleNewDayInSeasonPass(state, 3000);
  assert.equal(midRoll.rotatedSeason, null);
  assert.equal(state.seasonPass.themeId, 'ramadan_nights');

  // Day 31 (elapsedDays === 30): rotates to football_fever and keeps exclusives
  state.dayNumber = 31;
  const endRoll = handleNewDayInSeasonPass(state, 4000);
  assert.ok(endRoll.rotatedSeason);
  assert.equal(endRoll.rotatedSeason.id, 'football_fever');
  assert.equal(state.seasonPass.themeId, 'football_fever');
  assert.equal(state.seasonPass.seasonCycleNumber, 2);
  assert.equal(state.seasonPass.points, 0);
  assert.equal(state.seasonPass.premiumUnlocked, false);
  assert.deepEqual(state.seasonPass.unlockedDecorIds, ['decor_ramadan_khayamiya']);
  assert.deepEqual(state.seasonPass.unlockedExclusiveGuestIds, ['season_guest_hakawati']);

  // Unlocking football & winter decors stacks traffic and prepSpeed bonuses cleanly
  const baseArrival = calculateCustomerArrivalInterval(state);
  const basePrep = calculatePrepDuration(state, 'tea');
  state.seasonPass.unlockedDecorIds = [
    'decor_ramadan_khayamiya',
    'decor_stadium_banner',
    'decor_winter_brazier',
  ];
  assert.ok(calculateCustomerArrivalInterval(state) < baseArrival);
  assert.ok(calculatePrepDuration(state, 'tea') < basePrep);
});
