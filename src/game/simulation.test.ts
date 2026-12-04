import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState } from './economy';
import {
  createInitialSimRuntime,
  dispatchSabiToFixMistake,
  spawnCustomer,
  tickSimulation,
} from './simulation';

test('customer completes full order -> mistake -> sabi fix -> drink -> pay lifecycle', () => {
  const state = createInitialPersistentState(1000);
  const startMoney = state.money;
  const runtime = createInitialSimRuntime();

  const cust = spawnCustomer(state, runtime, () => 0.05);
  assert.ok(cust !== null);
  assert.equal(cust.status, 'entering');

  // Force deterministic mistake when prep completes by passing rng returning 0.01
  let sawMistake = false;
  for (let i = 0; i < 400; i++) {
    tickSimulation(state, runtime, 0.05, { rng: () => 0.01, now: 1000 + i * 50 });
    const current = runtime.customers.find((c) => c.id === cust.id);
    if (current?.status === 'mistake') {
      sawMistake = true;
      break;
    }
  }
  assert.equal(sawMistake, true, 'Barista should trigger a mistake when rng is below mistakeChance');

  // Dispatch sabi to fix mistake
  const fixed = dispatchSabiToFixMistake(runtime, cust.id);
  assert.equal(fixed, true);
  assert.equal(runtime.customers.find((c) => c.id === cust.id)?.status, 'serving');

  // Tick until sabi serves, customer drinks, pays, and leaves
  for (let i = 0; i < 600; i++) {
    tickSimulation(state, runtime, 0.05, { rng: () => 0.99, now: 25000 + i * 50 });
    if (state.totalServed >= 1) break;
  }

  assert.ok(state.totalServed >= 1);
  assert.ok(state.money > startMoney, 'Player money should increase after served customer pays');
});

test('unfixed mistake causes customer to leave angry and lowers reputation', () => {
  const state = createInitialPersistentState(1000);
  const startRep = state.reputation;
  const runtime = createInitialSimRuntime();

  const cust = spawnCustomer(state, runtime, () => 0.05);
  assert.ok(cust !== null);

  // Advance until mistake occurs and times out without player intervention
  for (let i = 0; i < 700; i++) {
    tickSimulation(state, runtime, 0.05, { rng: () => 0.01, now: 1000 + i * 50 });
    if (state.totalMissedOrders >= 1) break;
  }

  assert.equal(state.totalMissedOrders, 1);
  assert.ok(state.reputation < startRep);
});
