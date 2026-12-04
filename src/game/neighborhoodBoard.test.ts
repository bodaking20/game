import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePrepDuration,
  calculateTipAmount,
  createInitialPersistentState,
  updateReputation,
} from './economy';
import {
  BOARD_MAX_ACTIVE_ORDERS,
  claimSupplyContract,
  completeBoardOrderViaAd,
  countNeighborhoodBoardActionable,
  declineBoardOrder,
  deliverBoardOrder,
  getBoardStreakMultiplier,
  getNeighborhoodBoardBonuses,
  getNeighborhoodLoyaltyRank,
  getPrepareTrayCost,
  isActiveContractReady,
  isBoardOrderReady,
  NEIGHBORHOOD_CLIENTS,
  NEIGHBORHOOD_LOYALTY_RANKS,
  prepareBoardOrderTray,
  recordOrderInNeighborhoodBoard,
  startSupplyContract,
  SUPPLY_CONTRACTS,
  tickNeighborhoodBoard,
} from './neighborhoodBoard';

test('Neighborhood Board catalog has 12 clients, 3 contracts, 5 loyalty ranks, and generates unlocked-only orders', () => {
  assert.equal(NEIGHBORHOOD_CLIENTS.length, 12);
  assert.equal(SUPPLY_CONTRACTS.length, 3);
  assert.equal(NEIGHBORHOOD_LOYALTY_RANKS.length, 5);

  const state = createInitialPersistentState(1000);
  assert.equal(state.neighborhoodBoard.orders.length, BOARD_MAX_ACTIVE_ORDERS);

  for (const order of state.neighborhoodBoard.orders) {
    assert.ok(order.requirements.length >= 1);
    for (const req of order.requirements) {
      assert.equal(
        state.unlockedMenuItems[req.itemId],
        true,
        `Generated order item ${req.itemId} must already be unlocked`
      );
    }
  }
});

test('café orders and manual tray prep advance board orders, deliver with streak & rank bonuses, and award XP + Season Pass points', () => {
  const state = createInitialPersistentState(1000);
  state.money = 1000;
  const order = state.neighborhoodBoard.orders[0];
  const req0 = order.requirements[0];

  // Auto-track matching café orders
  recordOrderInNeighborhoodBoard(state, req0.itemId, 25);
  assert.equal(state.neighborhoodBoard.orders[0].requirements[0].progress, 1);

  // Manual tray preparation finishes remaining items
  const trayCost = getPrepareTrayCost(state.neighborhoodBoard.orders[0]);
  assert.ok(trayCost > 0);
  const moneyBeforeTray = state.money;
  const prepRes = prepareBoardOrderTray(state, order.id);
  assert.ok(prepRes);
  assert.equal(state.money, moneyBeforeTray - trayCost);

  // Complete rest via café orders
  for (let i = 0; i < 30; i++) {
    for (const r of state.neighborhoodBoard.orders[0].requirements) {
      recordOrderInNeighborhoodBoard(state, r.itemId, 20);
    }
  }
  assert.equal(isBoardOrderReady(state.neighborhoodBoard.orders[0]), true);
  assert.ok(countNeighborhoodBoardActionable(state) >= 1);

  const moneyBeforeDeliver = state.money;
  const relBefore = state.economicEvents.neighborhoodRelation;
  const xpBefore = state.talents.totalXp;
  const seasonBefore = state.seasonPass.points;

  const delRes = deliverBoardOrder(state, order.id, updateReputation, () => 0.4, 2000);
  assert.ok(delRes);
  assert.ok(delRes.totalMoney >= order.rewardMoney);
  assert.equal(state.money, moneyBeforeDeliver + delRes.totalMoney);
  assert.equal(state.neighborhoodBoard.streak, 1);
  assert.equal(getBoardStreakMultiplier(state.neighborhoodBoard.streak), 1.1);
  assert.equal(state.neighborhoodBoard.totalDelivered, 1);
  assert.ok(state.economicEvents.neighborhoodRelation > relBefore);
  assert.ok(state.talents.totalXp > xpBefore);
  assert.ok(state.seasonPass.points > seasonBefore);
  // Slot was immediately replaced with a fresh order
  assert.equal(state.neighborhoodBoard.orders.length, BOARD_MAX_ACTIVE_ORDERS);
  assert.notEqual(state.neighborhoodBoard.orders[0].id, order.id);
});

test('opt-in complete_board_order fills order immediately and decline replaces after cooldown', () => {
  const state = createInitialPersistentState(1000);
  const hardOrder = state.neighborhoodBoard.orders[2];
  assert.equal(isBoardOrderReady(hardOrder), false);

  const completed = completeBoardOrderViaAd(state, hardOrder.id);
  assert.ok(completed);
  assert.equal(isBoardOrderReady(completed), true);
  assert.equal(completed.completedViaAd, true);

  // Decline easy order -> drops to 2 orders and refills after cooldown
  const easyOrder = state.neighborhoodBoard.orders[0];
  assert.equal(declineBoardOrder(state, easyOrder.id), true);
  assert.equal(state.neighborhoodBoard.orders.length, 2);
  assert.ok(state.neighborhoodBoard.refillCooldownSeconds > 0);

  tickNeighborhoodBoard(state, 25, () => 0.3);
  assert.equal(state.neighborhoodBoard.orders.length, BOARD_MAX_ACTIVE_ORDERS);
});

test('Weekly Supply Contract tracks progress, doubles rewards via opt-in ad, and loyalty rank boosts café economy', () => {
  const state = createInitialPersistentState(1000);
  const baseTip = calculateTipAmount(state, 100);
  const basePrep = calculatePrepDuration(state, 'tea');

  const started = startSupplyContract(state, 'contract_night_gathering');
  assert.ok(started);
  assert.ok(state.neighborhoodBoard.activeContract);
  assert.equal(isActiveContractReady(state), false);

  for (let i = 0; i < started.target; i++) {
    recordOrderInNeighborhoodBoard(state, 'tea', 20);
  }
  assert.equal(isActiveContractReady(state), true);

  const tokensBefore = state.rareTokens;
  const claim = claimSupplyContract(state, true, updateReputation, () => 0.5, 3000);
  assert.ok(claim);
  assert.equal(claim.doubled, true);
  assert.equal(claim.tokensGained, started.rewardTokens * 2);
  assert.equal(state.rareTokens, tokensBefore + started.rewardTokens * 2);
  assert.ok(claim.antiqueReveal, 'Night gathering contract should drop a Baladi antique crate');
  assert.equal(state.neighborhoodBoard.activeContract, null);
  assert.equal(state.neighborhoodBoard.totalContractsCompleted, 1);

  // Advance loyalty score to rank 4 (عميد طلبات الحي) and verify real economy bonuses
  state.neighborhoodBoard.deliveryScore = 35;
  const rank = getNeighborhoodLoyaltyRank(state.neighborhoodBoard.deliveryScore);
  assert.equal(rank.rank, 4);
  const bonuses = getNeighborhoodBoardBonuses(state);
  assert.ok(bonuses.tipMultiplier > 1.05);
  assert.ok(bonuses.prepSpeedMultiplier > 1.05);
  assert.ok(calculateTipAmount(state, 100) > baseTip);
  assert.ok(calculatePrepDuration(state, 'tea') < basePrep);
});
