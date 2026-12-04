import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState } from './economy';
import { getMaterialCapacity, getMaterialMarketPrice } from './inventory';
import {
  canStartResearch,
  getResearchBonuses,
  RESEARCH_BRANCH_ORDER,
  RESEARCH_NODES,
  startResearch,
  tickResearch,
} from './research';

test('research tree defines 21 nodes balanced across 3 branches (7 per branch)', () => {
  assert.equal(RESEARCH_NODES.length, 21);
  assert.deepEqual(RESEARCH_BRANCH_ORDER, ['kitchen', 'equipment', 'service']);
  for (const branch of RESEARCH_BRANCH_ORDER) {
    const branchNodes = RESEARCH_NODES.filter((n) => n.branch === branch);
    assert.equal(branchNodes.length, 7);
    assert.deepEqual(
      branchNodes.map((n) => n.tier).sort((a, b) => a - b),
      [1, 2, 3, 4, 5, 6, 7]
    );
  }
});

test('research requires cash and prerequisites, enforces single active timer, and completes on tick', () => {
  const state = createInitialPersistentState(1000);
  state.money = 1000;

  // Tier 2 blocked until Tier 1 is done
  const blockedCheck = canStartResearch(state, 'k_mint_infusion');
  assert.equal(blockedCheck.allowed, false);

  // Start Tier 1
  const started = startResearch(state, 'k_tea_blend', 5000);
  assert.equal(started.ok, true);
  assert.equal(state.money, 1000 - 120);
  assert.equal(state.research.activeJob?.researchId, 'k_tea_blend');

  // Cannot start a second research concurrently
  const concurrent = startResearch(state, 'e_brass_kettle', 5000);
  assert.equal(concurrent.ok, false);

  // Tick half-way
  const midTick = tickResearch(state, 10, 1, 15000);
  assert.equal(midTick.completedNode, null);
  assert.equal(state.research.activeJob?.remainingSeconds, 10);

  // Tick to completion
  const finishTick = tickResearch(state, 10, 1, 25000);
  assert.equal(finishTick.completedNode?.id, 'k_tea_blend');
  assert.equal(state.research.activeJob, null);
  assert.ok(state.research.completedIds.includes('k_tea_blend'));
  assert.equal(state.research.totalCompleted, 1);

  // Now Tier 2 is unlocked
  assert.equal(canStartResearch(state, 'k_mint_infusion').allowed, true);
});

test('specialization research speed multiplier accelerates active research countdown', () => {
  const state = createInitialPersistentState(1000);
  state.money = 1000;
  const started = startResearch(state, 'k_tea_blend', 1000);
  assert.equal(started.ok, true);

  // 20s job at 1.25x speed finishes in 16s
  const done = tickResearch(state, 16, 1.25, 17000);
  assert.equal(done.completedNode?.id, 'k_tea_blend');
});

test('completed researches unlock recipes, equipment, storage capacity, and supplier discounts', () => {
  const state = createInitialPersistentState(1000);
  const baseCap = getMaterialCapacity(state, 'tea_leaves');
  const basePrice = getMaterialMarketPrice(state, 'coffee_beans', 'standard').unitPrice;

  state.research.completedIds = ['k_tea_blend', 'e_brass_kettle', 'e_pantry_shelves', 's_supplier_network'];
  state.research.totalCompleted = 4;

  const bonuses = getResearchBonuses(state);
  assert.ok(bonuses.unlockedRecipes.length >= 1);
  assert.ok(bonuses.unlockedEquipment.length >= 2);
  assert.equal(bonuses.storageCapacityBonus, 25);
  assert.equal(getMaterialCapacity(state, 'tea_leaves'), baseCap + 25);
  assert.ok(bonuses.supplierDiscountMultiplier < 1);
  assert.ok(getMaterialMarketPrice(state, 'coffee_beans', 'standard').unitPrice < basePrice);
});
