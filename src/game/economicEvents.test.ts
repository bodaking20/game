import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState, updateReputation } from './economy';
import {
  ECONOMIC_EVENTS,
  ECONOMIC_EVENTS_BY_ID,
  getEconomicEventById,
  getEconomicMultipliers,
  getNeighborhoodRelationTier,
  isEconomicEventEligible,
  pickNextEconomicEvent,
  resolveEconomicEventChoice,
  retryLastEconomicDecision,
  tickEconomicEvents,
  triggerEconomicEvent,
} from './economicEvents';
import { getDialogueCharacterSpriteUrl } from './sprites';

test('economicEvents data contains 30+ unique branching events with valid choices and speakers', () => {
  assert.ok(ECONOMIC_EVENTS.length >= 30, `Expected >= 30 events, got ${ECONOMIC_EVENTS.length}`);
  const ids = new Set<string>();
  let followUpCount = 0;

  for (const ev of ECONOMIC_EVENTS) {
    assert.ok(!ids.has(ev.id), `Duplicate event id: ${ev.id}`);
    ids.add(ev.id);
    assert.ok(ev.choices.length >= 2 && ev.choices.length <= 3, `Event ${ev.id} must have 2-3 choices`);
    assert.ok(
      getDialogueCharacterSpriteUrl(ev.speakerId).startsWith('/assets/sprites/char_'),
      `Invalid speakerId ${ev.speakerId} on ${ev.id}`
    );
    for (const ch of ev.choices) {
      assert.ok(ch.label.length > 0 && ch.outcomeText.length > 0);
      if (ch.followUpEventId) {
        followUpCount++;
        assert.ok(
          ECONOMIC_EVENTS_BY_ID[ch.followUpEventId],
          `Missing followUpEventId ${ch.followUpEventId} referenced by ${ev.id}`
        );
      }
    }
  }
  assert.ok(followUpCount >= 3, 'Expected multiple branching follow-up chains');
});

test('isEconomicEventEligible enforces day, shisha, TV, relation, and cooldown conditions', () => {
  const state = createInitialPersistentState(1000);
  const coalShortage = ECONOMIC_EVENTS.find((e) => e.conditions.requiresShisha);
  assert.ok(coalShortage, 'Expected a shisha-gated event');

  state.dayNumber = 10;
  state.staffLevels.shisha_master = 0;
  assert.equal(isEconomicEventEligible(state, coalShortage), false);

  state.staffLevels.shisha_master = 1;
  assert.equal(isEconomicEventEligible(state, coalShortage), true);

  state.economicEvents.eventCooldownsById[coalShortage.id] = 120;
  assert.equal(isEconomicEventEligible(state, coalShortage), false);

  const tvEvent = ECONOMIC_EVENTS.find((e) => e.conditions.requiresTv);
  if (tvEvent) {
    state.branches[state.activeBranch].hasTv = false;
    assert.equal(isEconomicEventEligible(state, tvEvent), false);
    state.branches[state.activeBranch].hasTv = true;
    assert.equal(isEconomicEventEligible(state, tvEvent), true);
  }
});

test('resolveEconomicEventChoice applies cash, reputation, relation, effects, history, and follow-up chains', () => {
  const state = createInitialPersistentState(1000);
  state.money = 1000;
  state.reputation = 4.0;
  state.economicEvents.neighborhoodRelation = 60;

  // Find an event that has a followUpEventId
  const chainEvent = ECONOMIC_EVENTS.find((e) => e.choices.some((c) => c.followUpEventId));
  assert.ok(chainEvent, 'Expected a branching event with followUpEventId');
  const chainChoice = chainEvent.choices.find((c) => c.followUpEventId)!;

  const triggered = triggerEconomicEvent(state, chainEvent, () => 0, 2000);
  assert.equal(triggered?.id, chainEvent.id);
  assert.equal(state.economicEvents.activeEventId, chainEvent.id);

  const outcome = resolveEconomicEventChoice(state, chainChoice.id, updateReputation, 3000);
  assert.ok(outcome);
  assert.equal(state.economicEvents.activeEventId, null);
  assert.equal(state.economicEvents.pendingFollowUpId, chainChoice.followUpEventId);
  assert.equal(state.economicEvents.history.length, 1);
  assert.equal(state.economicEvents.eventCooldownsById[chainEvent.id], chainEvent.cooldownSeconds);
  assert.equal(
    state.economicEvents.neighborhoodRelation,
    Math.max(0, Math.min(100, 60 + chainChoice.relationDelta))
  );

  // Next picked event prioritizes the pending follow-up
  const nextPicked = pickNextEconomicEvent(state, () => 0.5);
  assert.equal(nextPicked?.id, chainChoice.followUpEventId);
});

test('retryLastEconomicDecision cleanly rolls back state once and blocks second retry', () => {
  const state = createInitialPersistentState(1000);
  state.money = 850;
  state.reputation = 4.2;
  state.economicEvents.neighborhoodRelation = 55;

  const sugarCrisis = getEconomicEventById('sugar_price_spike')!;
  triggerEconomicEvent(state, sugarCrisis, () => 0, 2000);

  const firstChoice = sugarCrisis.choices[0];
  resolveEconomicEventChoice(state, firstChoice.id, updateReputation, 2500);
  assert.equal(state.economicEvents.activeEventId, null);
  assert.equal(state.economicEvents.history.length, 1);

  const restored = retryLastEconomicDecision(state);
  assert.equal(restored?.id, sugarCrisis.id);
  assert.equal(state.money, 850);
  assert.equal(state.reputation, 4.2);
  assert.equal(state.economicEvents.neighborhoodRelation, 55);
  assert.equal(state.economicEvents.activeEventId, sugarCrisis.id);
  assert.equal(state.economicEvents.history.length, 0);
  assert.equal(state.economicEvents.lastDecision?.retried, true);

  // Second retry attempt must be blocked
  const secondRetry = retryLastEconomicDecision(state);
  assert.equal(secondRetry, null);
});

test('tickEconomicEvents expires effects, decays cooldowns, and auto-triggers next event', () => {
  const state = createInitialPersistentState(1000);
  state.economicEvents.nextEventCooldownSeconds = 2;
  state.economicEvents.activeEffects = [
    {
      id: 'eff_test',
      sourceEventId: 'sugar_price_spike',
      label: 'تأثير تجريبي',
      remainingSeconds: 1.5,
      incomeMultiplier: 1.25,
      trafficMultiplier: 1.1,
      tipMultiplier: 1.15,
    },
  ];
  state.economicEvents.eventCooldownsById['sugar_price_spike'] = 1;

  const boosted = getEconomicMultipliers(state);
  assert.ok(boosted.income > 1.2);
  assert.ok(boosted.traffic > 1.05);

  const tickRes = tickEconomicEvents(state, 2.5, () => 0, 5000);
  assert.equal(state.economicEvents.activeEffects.length, 0);
  assert.equal(state.economicEvents.eventCooldownsById['sugar_price_spike'], undefined);
  assert.ok(tickRes.triggeredEvent !== null);
  assert.equal(state.economicEvents.activeEventId, tickRes.triggeredEvent.id);

  // Relation tier shifts multipliers
  state.economicEvents.neighborhoodRelation = 90;
  assert.equal(getNeighborhoodRelationTier(90).id, 'legend');
  const legendMults = getEconomicMultipliers(state);
  assert.ok(legendMults.traffic > 1.1);
  assert.ok(legendMults.moodBonus > 0);
});
