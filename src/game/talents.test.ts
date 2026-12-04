import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomerArrivalInterval,
  calculateMistakeChance,
  calculatePrepDuration,
  calculateShopMood,
  calculateTipAmount,
  createInitialPersistentState,
  getNasbaUpgradeCost,
  getTableCost,
  getTotalDailyWages,
  updateReputation,
} from './economy';
import {
  addMoallemXp,
  canRespecTalents,
  canUpgradeTalentNode,
  computeRetroactiveTalentState,
  getActiveKeystoneNode,
  getBranchSpentPoints,
  getNodesInBranch,
  getSpentTalentPoints,
  getTalentBonuses,
  getTalentRespecMoneyCost,
  getTotalTalentPointsEarned,
  getUnspentTalentPoints,
  getXpRequiredForLevel,
  respecTalents,
  TALENT_BRANCHES,
  TALENT_MAX_LEVEL,
  TALENT_NODES,
  TALENT_NODES_BY_ID,
  TALENT_RESPEC_BASE_MONEY,
  TALENT_RESPEC_MAX_MONEY,
  TALENT_RESPEC_MONEY_STEP,
  TALENT_RESPEC_TOKEN_COST,
  upgradeTalentNode,
} from './talents';
import {
  CELEBRITY_GUESTS,
  collectCelebrityRewardAndFinish,
  startCelebrityVisit,
} from './celebrities';
import { ECONOMIC_EVENTS, resolveEconomicEventChoice, triggerEconomicEvent } from './economicEvents';

test('talent catalog has 3 branches, 18 unique valid nodes, and 3 keystones', () => {
  assert.equal(TALENT_BRANCHES.length, 3);
  assert.equal(TALENT_NODES.length, 18);

  const ids = new Set(TALENT_NODES.map((n) => n.id));
  assert.equal(ids.size, 18);

  for (const branch of TALENT_BRANCHES) {
    const branchNodes = getNodesInBranch(branch.id);
    assert.equal(branchNodes.length, 6, `Branch ${branch.id} should have 6 nodes`);
    const keystones = branchNodes.filter((n) => n.isKeystone);
    assert.equal(keystones.length, 1, `Branch ${branch.id} should have 1 keystone`);
  }

  for (const node of TALENT_NODES) {
    for (const parentId of node.parentIds) {
      assert.ok(TALENT_NODES_BY_ID[parentId], `Missing parentId ${parentId} on ${node.id}`);
      assert.equal(
        TALENT_NODES_BY_ID[parentId].branchId,
        node.branchId,
        `Parent ${parentId} must belong to same branch as ${node.id}`
      );
    }
  }
});

test('XP leveling curve advances levels, adds milestone notification, and caps at TALENT_MAX_LEVEL', () => {
  const state = createInitialPersistentState(1000);
  assert.equal(state.talents.level, 1);
  assert.equal(getUnspentTalentPoints(state), 1);

  const req1 = getXpRequiredForLevel(1);
  const req2 = getXpRequiredForLevel(2);
  const res = addMoallemXp(state, req1 + req2 + 15, 2000, false);

  assert.equal(res.levelsGained, 2);
  assert.equal(res.newLevel, 3);
  assert.equal(state.talents.level, 3);
  assert.equal(state.talents.xp, 15);
  assert.equal(getTotalTalentPointsEarned(3), 3);
  assert.equal(getUnspentTalentPoints(state), 3);
  assert.ok(state.notifications[0]?.title.includes('مستوى المعلم 3'));

  // Push all the way to max level
  addMoallemXp(state, 999_999, 3000, false);
  assert.equal(state.talents.level, TALENT_MAX_LEVEL);
  assert.equal(state.talents.xp, 0);
});

test('talent prerequisites enforce parent rank and branch point thresholds', () => {
  const state = createInitialPersistentState(1000);
  state.talents.level = 12; // 12 total points

  // Tier 2 node blocked before Tier 1 root has rank >= 1
  const blockedT2 = canUpgradeTalentNode(state, 'srv_warm_welcome');
  assert.equal(blockedT2.allowed, false);

  // Upgrade Tier 1 root to rank 1
  const r1 = upgradeTalentNode(state, 'srv_fast_hands');
  assert.ok(r1);
  assert.equal(r1.newRank, 1);
  assert.equal(canUpgradeTalentNode(state, 'srv_warm_welcome').allowed, true);

  // Tier 3 (srv_sabi_sprint) requires parent srv_warm_welcome rank >= 2 AND branchSpent >= 4
  upgradeTalentNode(state, 'srv_warm_welcome'); // rank 1 (branchSpent = 2)
  assert.equal(canUpgradeTalentNode(state, 'srv_sabi_sprint').allowed, false);

  upgradeTalentNode(state, 'srv_warm_welcome'); // rank 2 (branchSpent = 3)
  assert.equal(canUpgradeTalentNode(state, 'srv_sabi_sprint').allowed, false);

  upgradeTalentNode(state, 'srv_fast_hands'); // rank 2 (branchSpent = 4)
  assert.equal(canUpgradeTalentNode(state, 'srv_sabi_sprint').allowed, true);
  assert.equal(getBranchSpentPoints(state, 'service'), 4);
});

test('keystones are mutually exclusive across branches until respec', () => {
  const state = createInitialPersistentState(1000);
  state.talents.level = 25;
  state.money = 2000;
  state.rareTokens = 10;

  // Build Service branch to unlock srv_keystone_legend
  upgradeTalentNode(state, 'srv_fast_hands');
  upgradeTalentNode(state, 'srv_fast_hands');
  upgradeTalentNode(state, 'srv_fast_hands');
  upgradeTalentNode(state, 'srv_warm_welcome');
  upgradeTalentNode(state, 'srv_warm_welcome');
  upgradeTalentNode(state, 'srv_warm_welcome');
  upgradeTalentNode(state, 'srv_sabi_sprint');
  upgradeTalentNode(state, 'srv_sabi_sprint');
  const k1 = upgradeTalentNode(state, 'srv_keystone_legend');
  assert.ok(k1);
  assert.equal(getActiveKeystoneNode(state)?.id, 'srv_keystone_legend');

  // Build Commerce branch prerequisites to 8 points
  upgradeTalentNode(state, 'com_smart_margin');
  upgradeTalentNode(state, 'com_smart_margin');
  upgradeTalentNode(state, 'com_smart_margin');
  upgradeTalentNode(state, 'com_generous_tips');
  upgradeTalentNode(state, 'com_generous_tips');
  upgradeTalentNode(state, 'com_generous_tips');
  upgradeTalentNode(state, 'com_wage_master');
  upgradeTalentNode(state, 'com_wage_master');

  // Second keystone must be rejected because Service keystone is active
  const blockedKeystone = canUpgradeTalentNode(state, 'com_keystone_tycoon');
  assert.equal(blockedKeystone.allowed, false);
  assert.ok(blockedKeystone.reason?.includes('إعادة توزيع'));
});

test('respec refunds all points with scaling cash cost or rare tokens', () => {
  const state = createInitialPersistentState(1000);
  state.talents.level = 6;
  state.money = 1000;
  state.rareTokens = 8;

  // Cannot respec when 0 points spent
  assert.equal(canRespecTalents(state, 'money').allowed, false);

  upgradeTalentNode(state, 'srv_fast_hands');
  upgradeTalentNode(state, 'srv_fast_hands');
  upgradeTalentNode(state, 'com_smart_margin');
  assert.equal(getSpentTalentPoints(state), 3);
  assert.equal(getUnspentTalentPoints(state), 3);

  const firstCost = getTalentRespecMoneyCost(state);
  assert.equal(firstCost, TALENT_RESPEC_BASE_MONEY);

  const respec1 = respecTalents(state, 'money');
  assert.ok(respec1);
  assert.equal(respec1.refundedPoints, 3);
  assert.equal(respec1.costPaid, TALENT_RESPEC_BASE_MONEY);
  assert.equal(state.money, 1000 - TALENT_RESPEC_BASE_MONEY);
  assert.equal(getSpentTalentPoints(state), 0);
  assert.equal(getUnspentTalentPoints(state), 6);
  assert.equal(state.talents.respecCount, 1);

  // Second respec cash cost scales up
  assert.equal(
    getTalentRespecMoneyCost(state),
    Math.min(TALENT_RESPEC_MAX_MONEY, TALENT_RESPEC_BASE_MONEY + TALENT_RESPEC_MONEY_STEP)
  );

  // Spend again and respec with rare tokens
  upgradeTalentNode(state, 'rel_street_charm');
  const respec2 = respecTalents(state, 'tokens');
  assert.ok(respec2);
  assert.equal(respec2.costPaid, TALENT_RESPEC_TOKEN_COST);
  assert.equal(state.rareTokens, 8 - TALENT_RESPEC_TOKEN_COST);
  assert.equal(getSpentTalentPoints(state), 0);
});

test('talent bonuses affect real economy, upgrades, wages, celebrities, and neighborhood relations', () => {
  const baseState = createInitialPersistentState(1000);
  const buffedState = createInitialPersistentState(1000);
  buffedState.talents.level = 25;
  buffedState.talents.ranksById = {
    srv_fast_hands: 3,
    srv_sharp_eye: 3,
    srv_keystone_legend: 1,
    com_smart_margin: 3,
    com_generous_tips: 3,
    com_wholesale_bargain: 3,
    com_wage_master: 3,
    rel_street_charm: 3,
    rel_neighbor_bond: 3,
    rel_vip_magnet: 3,
    rel_celebrity_host: 2,
  };

  const bonuses = getTalentBonuses(buffedState);
  assert.ok(bonuses.prepSpeedMultiplier > 1.3);
  assert.ok(bonuses.mistakeReduction > 0.35);
  assert.ok(bonuses.incomeMultiplier > 1.2);
  assert.ok(bonuses.tipMultiplier > 1.25);
  assert.ok(bonuses.upgradeCostMultiplier < 0.85);
  assert.ok(bonuses.wageCostMultiplier < 0.8);
  assert.ok(bonuses.trafficMultiplier > 1.15);
  assert.ok(bonuses.relationGainBonus >= 6);
  assert.ok(bonuses.celebrityCooldownMultiplier < 0.75);
  assert.ok(bonuses.celebrityTipMultiplier > 1.25);

  assert.ok(
    calculatePrepDuration(buffedState, 'tea') < calculatePrepDuration(baseState, 'tea'),
    'Prep duration should be faster with service talents'
  );
  assert.ok(
    calculateMistakeChance(buffedState, 'tea') < calculateMistakeChance(baseState, 'tea'),
    'Mistake chance should drop with sharp eye talent'
  );
  // Make sure both states have mood >= 65 so tips are non-zero
  baseState.branches.bulaq.cleanliness = 100;
  buffedState.branches.bulaq.cleanliness = 100;
  baseState.branches.bulaq.hasTv = true;
  buffedState.branches.bulaq.hasTv = true;
  assert.ok(
    calculateTipAmount(buffedState, 100) > calculateTipAmount(baseState, 100),
    'Tips should grow with commerce talents'
  );
  assert.ok(
    calculateShopMood(buffedState) > calculateShopMood(baseState),
    'Mood should rise with relations & service talents'
  );
  assert.ok(
    calculateCustomerArrivalInterval(buffedState) < calculateCustomerArrivalInterval(baseState),
    'Customer arrival interval should shrink with street charm'
  );
  assert.ok(
    getTableCost(3, bonuses.upgradeCostMultiplier) < getTableCost(3, 1),
    'Table cost should get wholesale bargain discount'
  );
  assert.ok(
    getNasbaUpgradeCost(2, bonuses.upgradeCostMultiplier) < getNasbaUpgradeCost(2, 1),
    'Nasba upgrade cost should get wholesale bargain discount'
  );
  assert.ok(
    getTotalDailyWages(buffedState.staffLevels, buffedState.staffProfiles, bonuses.wageCostMultiplier) <
      getTotalDailyWages(baseState.staffLevels, baseState.staffProfiles, 1),
    'Daily wages should drop with wage master talent'
  );

  // Celebrity tip & cooldown integration
  const celebGuest = CELEBRITY_GUESTS[0];
  startCelebrityVisit(baseState, celebGuest, 5000);
  startCelebrityVisit(buffedState, celebGuest, 5000);
  const baseCelebRes = collectCelebrityRewardAndFinish(baseState, updateReputation, false, 6000);
  const buffedCelebRes = collectCelebrityRewardAndFinish(buffedState, updateReputation, false, 6000);
  assert.ok(baseCelebRes && buffedCelebRes);
  assert.ok(buffedCelebRes.totalTip > baseCelebRes.totalTip);
  assert.ok(
    buffedState.celebrities.visitCooldownSeconds < baseState.celebrities.visitCooldownSeconds
  );

  // Economic event positive relation bonus integration
  const eventWithPositiveRelation = ECONOMIC_EVENTS.find((ev) =>
    ev.choices.some((c) => c.relationDelta > 0)
  );
  assert.ok(eventWithPositiveRelation);
  const posChoice = eventWithPositiveRelation.choices.find((c) => c.relationDelta > 0)!;
  triggerEconomicEvent(baseState, eventWithPositiveRelation, () => 0.5, 7000);
  triggerEconomicEvent(buffedState, eventWithPositiveRelation, () => 0.5, 7000);
  const baseEvRes = resolveEconomicEventChoice(baseState, posChoice.id, updateReputation, 8000);
  const buffedEvRes = resolveEconomicEventChoice(buffedState, posChoice.id, updateReputation, 8000);
  assert.ok(baseEvRes && buffedEvRes);
  assert.ok(buffedEvRes.relationDelta > baseEvRes.relationDelta);
});

test('computeRetroactiveTalentState grants fair starting levels for existing saves', () => {
  const retro = computeRetroactiveTalentState(150, 3, 1);
  assert.ok(retro.level >= 5);
  assert.equal(retro.totalXp, 150 * 12 + 3 * 180 + 250);
  assert.deepEqual(retro.ranksById, {});
});
