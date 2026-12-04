import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomerArrivalInterval,
  calculateMistakeChance,
  calculatePrepDuration,
  calculateShopMood,
  createInitialPersistentState,
  evaluateMenuPrice,
  getTableCost,
  getTotalDailyWages,
  isEncroachingSidewalk,
  updateReputation,
} from './economy';
import { ECONOMY_CONFIG } from './config';

test('price elasticity responds to low, optimal, and gouging prices', () => {
  const cheap = evaluateMenuPrice('tea', 8, 'imbaba');
  const optimal = evaluateMenuPrice('tea', 12, 'imbaba');
  const gouging = evaluateMenuPrice('tea', 30, 'imbaba');

  assert.equal(cheap.tone, 'great');
  assert.ok(cheap.demandMultiplier > optimal.demandMultiplier);
  assert.equal(optimal.tone, 'fair');
  assert.equal(gouging.tone, 'gouging');
  assert.ok(gouging.demandMultiplier < 0.5);
  assert.ok(gouging.satisfactionDelta < 0);
});

test('higher tier barista reduces prep duration and mistake chance', () => {
  const state = createInitialPersistentState(1000);
  const basePrep = calculatePrepDuration(state, 'tea');
  const baseMistake = calculateMistakeChance(state, 'tea');

  state.staffLevels.barista = 3;
  const upgradedPrep = calculatePrepDuration(state, 'tea');
  const upgradedMistake = calculateMistakeChance(state, 'tea');

  assert.ok(upgradedPrep < basePrep);
  assert.ok(upgradedMistake < baseMistake);
});

test('floor keeper upgrade raises shop mood and unpaid wages reduce it', () => {
  const state = createInitialPersistentState(1000);
  const baseMood = calculateShopMood(state);

  state.staffLevels.floor_keeper = 3;
  const happyMood = calculateShopMood(state);
  assert.ok(happyMood > baseMood);

  state.unpaidWages = 250;
  state.daysSinceLastWagePaid = 3;
  const strainedMood = calculateShopMood(state);
  assert.ok(strainedMood < happyMood);
});

test('sidewalk encroachment triggers only above indoor table limit without permit', () => {
  const state = createInitialPersistentState(1000);
  state.branches.imbaba.tablesOwned = ECONOMY_CONFIG.maxIndoorTablesWithoutPermit;
  assert.equal(isEncroachingSidewalk(state), false);

  state.branches.imbaba.tablesOwned = ECONOMY_CONFIG.maxIndoorTablesWithoutPermit + 1;
  assert.equal(isEncroachingSidewalk(state), true);

  state.branches.imbaba.hasSidewalkPermit = true;
  assert.equal(isEncroachingSidewalk(state), false);
});

test('reputation clamps cleanly between 1.0 and 5.0 and daily wages sum hired staff', () => {
  assert.equal(updateReputation(4.95, 0.5), 5.0);
  assert.equal(updateReputation(1.05, -0.5), 1.0);

  const state = createInitialPersistentState(1000);
  const baseWages = getTotalDailyWages(state.staffLevels);
  assert.ok(baseWages > 0);
  state.staffLevels.shisha_master = 1;
  assert.ok(getTotalDailyWages(state.staffLevels) > baseWages);
  assert.ok(getTableCost(5) > getTableCost(3));
  assert.ok(calculateCustomerArrivalInterval(state) >= 1.3);
});
