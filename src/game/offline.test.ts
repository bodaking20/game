import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState } from './economy';
import { applyOfflineReport, calculateOfflineProgress, formatElapsedArabic } from './offline';

test('offline progress ignores very short absences under threshold', () => {
  const state = createInitialPersistentState(1000);
  const report = calculateOfflineProgress(state, 10, 11000);
  assert.equal(report, null);
});

test('offline progress generates earnings, wages, and Egyptian Arabic notifications', () => {
  const state = createInitialPersistentState(1000);
  state.branches.imbaba.tablesOwned = 6; // encroaching without permit
  const report = calculateOfflineProgress(state, 3600, 3601000);

  assert.ok(report !== null);
  assert.ok(report.earnedMoney > 0);
  assert.ok(report.servedCustomers > 0);
  assert.ok(report.wagesAccrued > 0);
  assert.ok(report.generatedNotifications.length >= 3);
  assert.ok(report.generatedNotifications.some((n) => n.category === 'offline' && n.message.includes('وانت نايم')));
  assert.ok(report.generatedNotifications.some((n) => n.category === 'wages' && n.message.includes('يوميتهم')));
  assert.ok(report.generatedNotifications.some((n) => n.category === 'inspector'));

  const updated = applyOfflineReport(state, report, 3601000);
  assert.equal(updated.money, state.money + report.earnedMoney);
  assert.equal(updated.unpaidWages, state.unpaidWages + report.wagesAccrued);
  assert.ok(updated.notifications.length > state.notifications.length);
});

test('Arabic elapsed time formatter formats seconds, minutes, and hours cleanly', () => {
  assert.equal(formatElapsedArabic(45), '45 ثانية');
  assert.equal(formatElapsedArabic(180), '3 دقيقة');
  assert.equal(formatElapsedArabic(7200), '2 ساعات');
});
