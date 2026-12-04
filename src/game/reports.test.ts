import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState } from './economy';
import {
  formatPlayDurationArabic,
  getBranchFinancialBreakdown,
  getDailyChartSeries,
  getPeakHoursSummary,
  getPeakPeriodFromTimeOfDay,
  getTopSellingItems,
  getWeeklyChartSeries,
  MAX_DAILY_HISTORY_DAYS,
  recordExpenseInReports,
  recordOrderInReports,
  rolloverDayInReports,
  tickReportsPlayTime,
} from './reports';

test('recordOrderInReports and recordExpenseInReports track profit, top items, peak hours, and branch breakdown', () => {
  const state = createInitialPersistentState(1000);
  state.timeOfDay = 0.15; // morning
  recordOrderInReports(state, 'tea', 25, 4);
  recordOrderInReports(state, 'tea', 25, 5);

  state.timeOfDay = 0.8; // night
  recordOrderInReports(state, 'coffee', 40, 8);
  recordExpenseInReports(state, 30, 'wages');
  recordExpenseInReports(state, 20, 'upgrade');

  assert.equal(state.reports.currentDay.income, 90);
  assert.equal(state.reports.currentDay.expenses, 50);
  assert.equal(state.reports.currentDay.orders, 3);
  assert.equal(state.reports.lifetime.totalTips, 17);
  assert.equal(state.reports.lifetime.totalWagesPaid, 30);
  assert.equal(state.reports.lifetime.totalUpgradesSpent, 20);

  const topItems = getTopSellingItems(state.reports);
  assert.equal(topItems[0].itemId, 'tea');
  assert.equal(topItems[0].count, 2);
  assert.equal(topItems[1].itemId, 'coffee');

  const peaks = getPeakHoursSummary(state.reports);
  const morning = peaks.find((p) => p.period === 'morning')!;
  const night = peaks.find((p) => p.period === 'night')!;
  assert.equal(morning.orders, 2);
  assert.equal(morning.isPeak, true);
  assert.equal(night.orders, 1);

  const branches = getBranchFinancialBreakdown(state);
  const imbaba = branches.find((b) => b.branchId === 'imbaba')!;
  assert.equal(imbaba.income, 90);
  assert.equal(imbaba.expenses, 50);
  assert.equal(imbaba.profit, 40);
});

test('rolloverDayInReports caps history at MAX_DAILY_HISTORY_DAYS and aggregates daily/weekly charts', () => {
  const state = createInitialPersistentState(1000);

  for (let d = 1; d <= 18; d++) {
    state.dayNumber = d;
    recordOrderInReports(state, 'tea', 100, 10);
    recordExpenseInReports(state, 35, 'wages');
    rolloverDayInReports(state, d + 1);
  }

  assert.equal(state.reports.dailyHistory.length, MAX_DAILY_HISTORY_DAYS);
  assert.equal(state.reports.currentDay.dayNumber, 19);
  assert.equal(state.reports.currentDay.income, 0);

  const daily = getDailyChartSeries(state.reports, 7);
  assert.equal(daily.length, 7);
  assert.equal(daily[0].profit, 65);

  const weekly = getWeeklyChartSeries(state.reports);
  assert.ok(weekly.length >= 2);
  assert.ok(weekly[0].income > 0);
});

test('getPeakPeriodFromTimeOfDay, tickReportsPlayTime, and formatPlayDurationArabic behave cleanly', () => {
  assert.equal(getPeakPeriodFromTimeOfDay(0.1), 'morning');
  assert.equal(getPeakPeriodFromTimeOfDay(0.5), 'afternoon');
  assert.equal(getPeakPeriodFromTimeOfDay(0.9), 'night');

  const state = createInitialPersistentState(1000);
  state.money = 950;
  tickReportsPlayTime(state, 125);
  assert.equal(state.reports.lifetime.totalPlaySeconds, 125);
  assert.equal(state.reports.lifetime.highestCash, 950);
  assert.ok(formatPlayDurationArabic(3720).includes('ساعة'));
});
