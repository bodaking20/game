import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomerArrivalInterval,
  calculateTipAmount,
  createInitialPersistentState,
  getOptimalPrice,
} from './economy';
import {
  BRANCH_SPECIALIZATIONS,
  canSwitchBranchSpecialization,
  getActiveBranchSpecialization,
  getSpecializationSwitchCost,
  SPECIALIZATION_COOLDOWN_SECONDS,
  SPECIALIZATION_FIRST_PICK_COST,
  SPECIALIZATION_ORDER,
  switchBranchSpecialization,
  tickSpecializationCooldowns,
} from './specializations';

test('branch specializations start as classic per branch with 4 distinct configs', () => {
  const state = createInitialPersistentState(1000);
  assert.deepEqual(SPECIALIZATION_ORDER, ['classic', 'sports', 'intellectuals', 'touristic']);
  assert.equal(getActiveBranchSpecialization(state, 'imbaba').id, 'classic');
  assert.equal(getSpecializationSwitchCost(state, 'imbaba', 'sports'), SPECIALIZATION_FIRST_PICK_COST);
});

test('switching specialization charges cash, starts cooldown, and scales next switch cost', () => {
  const state = createInitialPersistentState(1000);
  state.money = 5000;

  const first = switchBranchSpecialization(state, 'imbaba', 'sports');
  assert.equal(first.ok, true);
  assert.equal(state.money, 5000 - SPECIALIZATION_FIRST_PICK_COST);
  assert.equal(getActiveBranchSpecialization(state, 'imbaba').id, 'sports');
  assert.equal(state.specializations.byBranch.imbaba.cooldownRemainingSeconds, SPECIALIZATION_COOLDOWN_SECONDS);

  // Switching again immediately is blocked by cooldown
  const blocked = canSwitchBranchSpecialization(state, 'imbaba', 'intellectuals');
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.cooldownSeconds > 0);

  // Another unlocked branch has its own independent specialization and cooldown
  state.branches.bulaq.unlocked = true;
  assert.equal(canSwitchBranchSpecialization(state, 'bulaq', 'touristic').allowed, true);

  // Ticking down cooldown restores ability to switch and cost has scaled up
  tickSpecializationCooldowns(state, SPECIALIZATION_COOLDOWN_SECONDS);
  const afterCd = canSwitchBranchSpecialization(state, 'imbaba', 'intellectuals');
  assert.equal(afterCd.allowed, true);
  assert.ok(afterCd.cost > SPECIALIZATION_FIRST_PICK_COST);
});

test('specializations produce distinct traffic, tip, research speed, and price tolerance boosts', () => {
  const baseState = createInitialPersistentState(1000);
  baseState.money = 5000;

  const classicInterval = calculateCustomerArrivalInterval(baseState);
  const classicTip = calculateTipAmount(baseState, 100, 'tea');
  const classicOptimal = getOptimalPrice('tea', 'imbaba', 'classic');

  // Sports: faster customer arrivals
  const sportsState = createInitialPersistentState(1000);
  sportsState.money = 5000;
  switchBranchSpecialization(sportsState, 'imbaba', 'sports');
  const sportsInterval = calculateCustomerArrivalInterval(sportsState);
  assert.ok(sportsInterval < classicInterval);

  // Intellectuals: faster research speed + higher tips
  const intelState = createInitialPersistentState(1000);
  intelState.money = 5000;
  switchBranchSpecialization(intelState, 'imbaba', 'intellectuals');
  assert.ok(BRANCH_SPECIALIZATIONS.intellectuals.researchSpeedMultiplier > 1);
  assert.ok(calculateTipAmount(intelState, 100, 'tea') > classicTip);

  // Touristic: higher price tolerance + higher tips
  const tourState = createInitialPersistentState(1000);
  tourState.money = 5000;
  switchBranchSpecialization(tourState, 'imbaba', 'touristic');
  assert.ok(getOptimalPrice('tea', 'imbaba', 'touristic') > classicOptimal);
  assert.ok(calculateTipAmount(tourState, 100, 'tea') > classicTip);
});
