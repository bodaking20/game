import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculatePrepDuration,
  calculateTipAmount,
  createInitialPersistentState,
  updateReputation,
} from './economy';
import {
  canStartSecretKitchenRun,
  claimRushHourReward,
  clearSecretTray,
  computeRushHourSummary,
  COOLDOWN_SECONDS_BETWEEN_RUNS,
  createRushHourSession,
  getSecretKitchenBonuses,
  isSecretKitchenReady,
  MAX_FREE_RUNS_PER_DAY,
  recordRushHourCompletion,
  SECRET_CHALLENGES,
  SECRET_INGREDIENTS,
  SECRET_MASTERY_RANKS,
  SECRET_RECIPES,
  tapSecretIngredient,
  tickRushHourSession,
  tickSecretKitchen,
} from './secretKitchen';

test('Secret Kitchen catalog integrity: 6 ingredients, 10 recipes, 3 challenges, 5 mastery ranks', () => {
  assert.equal(SECRET_INGREDIENTS.length, 6);
  assert.equal(SECRET_RECIPES.length, 10);
  assert.equal(SECRET_CHALLENGES.length, 3);
  assert.equal(SECRET_MASTERY_RANKS.length, 5);
  const ingIds = new Set(SECRET_INGREDIENTS.map((i) => i.id));
  for (const r of SECRET_RECIPES) {
    assert.ok(r.ingredients.length >= 2 && r.ingredients.length <= 3);
    for (const id of r.ingredients) {
      assert.ok(ingIds.has(id), `Recipe ${r.id} has unknown ingredient ${id}`);
    }
  }
});

test('Rush Hour session supports order-independent ingredient matching, combo multiplier, and mistakes', () => {
  const fixedRng = () => 0.2;
  let session = createRushHourSession('afternoon_rush', fixedRng);
  assert.equal(session.tickets.length, 3);
  assert.equal(session.servedCount, 0);

  // Serve first ticket in REVERSE ingredient order
  const firstTicket = session.tickets[0];
  const reversed = [...firstTicket.ingredients].reverse();

  const tap1 = tapSecretIngredient(session, reversed[0], fixedRng);
  assert.equal(tap1.outcome, 'added');
  assert.equal(tap1.session.tray.length, 1);

  const tap2 = tapSecretIngredient(tap1.session, reversed[1], fixedRng);
  assert.equal(tap2.outcome, 'served');
  assert.equal(tap2.session.servedCount, 1);
  assert.equal(tap2.session.combo, 1);
  assert.ok((tap2.scoreGained ?? 0) >= firstTicket.baseScore);
  assert.equal(tap2.session.tray.length, 0);

  // Test clearSecretTray without penalty
  session = tap2.session;
  const nextFirst = session.tickets[0];
  const added = tapSecretIngredient(session, nextFirst.ingredients[0], fixedRng);
  assert.equal(added.session.tray.length, 1);
  const cleared = clearSecretTray(added.session);
  assert.equal(cleared.tray.length, 0);
  assert.equal(cleared.mistakesCount, 0);

  // Test mistake resets combo and tray
  const allNeeded = new Set(cleared.tickets.flatMap((t) => t.ingredients));
  const wrongIng = SECRET_INGREDIENTS.find((i) => !allNeeded.has(i.id));
  if (wrongIng) {
    const mist = tapSecretIngredient(cleared, wrongIng.id, fixedRng);
    assert.equal(mist.outcome, 'mistake');
    assert.equal(mist.session.combo, 0);
    assert.equal(mist.session.mistakesCount, 1);
    assert.equal(mist.session.tray.length, 0);
  }
});

test('Rush Hour timer expires tickets, finishes round cleanly, and awards 1..3 stars', () => {
  const rng = () => 0.1;
  let session = createRushHourSession('afternoon_rush', rng);

  // Tick enough to expire initial tickets (patience 18s)
  session = tickRushHourSession(session, 19, rng);
  assert.ok(session.missedCount >= 1);
  assert.equal(session.combo, 0);
  assert.equal(session.finished, false);

  // Tick remaining time to finish
  session = tickRushHourSession(session, 40, rng);
  assert.equal(session.finished, true);
  assert.equal(session.remainingSeconds, 0);

  // Verify star thresholds for 3-star run
  const threeStarSession = {
    ...session,
    servedCount: 11,
    score: 1800,
    maxCombo: 6,
  };
  const summary = computeRushHourSummary(threeStarSession);
  assert.equal(summary.stars, 3);
  assert.equal(summary.grantsAntiqueOnClaim, true);
  assert.ok(summary.baseMoney >= 720);
  assert.equal(summary.baseTokens, 4);
});

test('Completing and claiming Rush Hour reward supports 2x opt-in ad, antique drop, daily limit, and cooldown reset', () => {
  const state = createInitialPersistentState(1000);
  const rng = () => 0.35;

  // Higher challenge locked initially
  const lockedCheck = canStartSecretKitchenRun(state, 'evening_rush');
  assert.equal(lockedCheck.allowed, false);
  assert.equal(isSecretKitchenReady(state), true);

  const session = {
    ...createRushHourSession('afternoon_rush', rng),
    servedCount: 10,
    score: 1650,
    maxCombo: 5,
    finished: true,
    remainingSeconds: 0,
  };

  const pending = recordRushHourCompletion(state, session);
  assert.equal(pending.stars, 3);
  assert.equal(state.secretKitchen.runsToday, 1);
  assert.equal(state.secretKitchen.cooldownSeconds, COOLDOWN_SECONDS_BETWEEN_RUNS);

  // Cannot start another run while reward is unclaimed
  assert.equal(canStartSecretKitchenRun(state, 'afternoon_rush').allowed, false);

  const moneyBefore = state.money;
  const tokensBefore = state.rareTokens;
  const claim = claimRushHourReward(state, true, updateReputation, rng, 2000);
  assert.ok(claim);
  assert.equal(claim.doubled, true);
  assert.equal(claim.moneyGained, pending.baseMoney * 2);
  assert.equal(claim.tokensGained, pending.baseTokens * 2);
  assert.ok(state.money >= moneyBefore + pending.baseMoney * 2);
  assert.ok(state.rareTokens >= tokensBefore + pending.baseTokens * 2);
  assert.ok(claim.antiqueReveal !== null, '3-star claim should drop an antique');
  assert.equal(state.secretKitchen.totalStars, 3);
  assert.equal(claim.rankUpTitle, 'صانع الكيف');

  // Now evening_rush (requires 2 stars) should be unlocked once cooldown elapses
  tickSecretKitchen(state, COOLDOWN_SECONDS_BETWEEN_RUNS + 1);
  assert.equal(canStartSecretKitchenRun(state, 'evening_rush').allowed, true);

  // Exhaust daily runs and confirm new day resets runsToday
  state.secretKitchen.runsToday = MAX_FREE_RUNS_PER_DAY;
  assert.equal(canStartSecretKitchenRun(state, 'afternoon_rush').allowed, false);
  state.dayNumber += 1;
  tickSecretKitchen(state, 1);
  assert.equal(state.secretKitchen.runsToday, 0);
  assert.equal(canStartSecretKitchenRun(state, 'afternoon_rush').allowed, true);
});

test('Secret Kitchen mastery ranks apply permanent prep speed and tip bonuses in café economy', () => {
  const baseState = createInitialPersistentState(1000);
  const masterState = createInitialPersistentState(1000);
  masterState.secretKitchen.totalStars = 25; // Rank 5: ملك نصبة المحروسة

  const baseBonuses = getSecretKitchenBonuses(baseState);
  const masterBonuses = getSecretKitchenBonuses(masterState);
  assert.equal(baseBonuses.rank.rank, 1);
  assert.equal(masterBonuses.rank.rank, 5);
  assert.ok(masterBonuses.prepSpeedMultiplier > baseBonuses.prepSpeedMultiplier);
  assert.ok(masterBonuses.orderValueMultiplier > baseBonuses.orderValueMultiplier);
  assert.ok(masterBonuses.tipMultiplier > baseBonuses.tipMultiplier);

  const basePrep = calculatePrepDuration(baseState, 'tea');
  const masterPrep = calculatePrepDuration(masterState, 'tea');
  assert.ok(masterPrep < basePrep, 'Higher Secret Kitchen mastery should speed up café prep');

  baseState.branches.imbaba.cleanliness = 100;
  baseState.staffLevels.floor_keeper = 3;
  masterState.branches.imbaba.cleanliness = 100;
  masterState.staffLevels.floor_keeper = 3;
  const baseTip = calculateTipAmount(baseState, 500);
  const masterTip = calculateTipAmount(masterState, 500);
  assert.ok(masterTip > baseTip, 'Higher Secret Kitchen mastery should boost café tips');
});
