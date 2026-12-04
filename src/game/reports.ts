import { BRANCH_CONFIG, BRANCH_ORDER, MENU_CONFIG, MENU_ORDER } from './config';
import type {
  BranchId,
  FinancialDayRecord,
  FinancialReportsState,
  MenuItemId,
  PeakPeriodId,
  PersistentGameState,
} from './types';

export const MAX_DAILY_HISTORY_DAYS = 14;

export const PEAK_PERIOD_LABELS: Record<PeakPeriodId, { label: string; timeRange: string }> = {
  morning: { label: 'الصباح', timeRange: '٦ ص – ١٢ ظ' },
  afternoon: { label: 'العصرية', timeRange: '١٢ ظ – ٦ م' },
  night: { label: 'سهرة الليل', timeRange: '٦ م – ٢ ص' },
};

export const PEAK_PERIOD_ORDER: PeakPeriodId[] = ['morning', 'afternoon', 'night'];

export function getPeakPeriodFromTimeOfDay(timeOfDay: number): PeakPeriodId {
  if (timeOfDay < 0.32) return 'morning';
  if (timeOfDay < 0.65) return 'afternoon';
  return 'night';
}

export function createInitialFinancialReportsState(
  dayNumber: number = 1,
  activeBranch: BranchId = 'imbaba',
  initialCash: number = 160
): FinancialReportsState {
  const itemSales = {} as Record<MenuItemId, { count: number; revenue: number }>;
  for (const id of MENU_ORDER) {
    itemSales[id] = { count: 0, revenue: 0 };
  }

  const branchStats = {} as Record<
    BranchId,
    { income: number; expenses: number; orders: number; tips: number }
  >;
  for (const bId of BRANCH_ORDER) {
    branchStats[bId] = { income: 0, expenses: 0, orders: 0, tips: 0 };
  }

  return {
    dailyHistory: [],
    currentDay: {
      dayNumber: Math.max(1, Math.floor(dayNumber)),
      income: 0,
      expenses: 0,
      orders: 0,
      tips: 0,
      branchId: activeBranch,
    },
    itemSales,
    peakHours: {
      morning: { orders: 0, revenue: 0 },
      afternoon: { orders: 0, revenue: 0 },
      night: { orders: 0, revenue: 0 },
    },
    branchStats,
    lifetime: {
      totalTips: 0,
      totalExpenses: 0,
      totalWagesPaid: 0,
      totalUpgradesSpent: 0,
      highestCash: Math.max(0, Math.round(initialCash)),
      totalPlaySeconds: 0,
    },
  };
}

function ensureReports(state: PersistentGameState): FinancialReportsState {
  if (!state.reports) {
    state.reports = createInitialFinancialReportsState(
      state.dayNumber,
      state.activeBranch,
      state.money
    );
  }
  return state.reports;
}

export function recordOrderInReports(
  state: PersistentGameState,
  itemId: MenuItemId,
  totalPay: number,
  tip: number
): void {
  const r = ensureReports(state);
  const amount = Math.max(0, Math.round(totalPay));
  const safeTip = Math.max(0, Math.round(tip));
  const bId = state.activeBranch;
  const period = getPeakPeriodFromTimeOfDay(state.timeOfDay);

  r.currentDay.income += amount;
  r.currentDay.orders += 1;
  r.currentDay.tips += safeTip;
  r.currentDay.branchId = bId;

  if (!r.itemSales[itemId]) {
    r.itemSales[itemId] = { count: 0, revenue: 0 };
  }
  r.itemSales[itemId].count += 1;
  r.itemSales[itemId].revenue += amount;

  r.peakHours[period].orders += 1;
  r.peakHours[period].revenue += amount;

  if (!r.branchStats[bId]) {
    r.branchStats[bId] = { income: 0, expenses: 0, orders: 0, tips: 0 };
  }
  r.branchStats[bId].income += amount;
  r.branchStats[bId].orders += 1;
  r.branchStats[bId].tips += safeTip;

  r.lifetime.totalTips += safeTip;
  if (state.money > r.lifetime.highestCash) {
    r.lifetime.highestCash = Math.round(state.money);
  }
}

export function recordOtherIncomeInReports(
  state: PersistentGameState,
  amount: number
): void {
  const safe = Math.max(0, Math.round(amount));
  if (safe <= 0) return;
  const r = ensureReports(state);
  const bId = state.activeBranch;
  r.currentDay.income += safe;
  if (!r.branchStats[bId]) {
    r.branchStats[bId] = { income: 0, expenses: 0, orders: 0, tips: 0 };
  }
  r.branchStats[bId].income += safe;
  if (state.money > r.lifetime.highestCash) {
    r.lifetime.highestCash = Math.round(state.money);
  }
}

export function recordExpenseInReports(
  state: PersistentGameState,
  amount: number,
  category: 'wages' | 'upgrade' | 'other' = 'other'
): void {
  const safe = Math.max(0, Math.round(amount));
  if (safe <= 0) return;
  const r = ensureReports(state);
  const bId = state.activeBranch;

  r.currentDay.expenses += safe;
  if (!r.branchStats[bId]) {
    r.branchStats[bId] = { income: 0, expenses: 0, orders: 0, tips: 0 };
  }
  r.branchStats[bId].expenses += safe;

  r.lifetime.totalExpenses += safe;
  if (category === 'wages') {
    r.lifetime.totalWagesPaid += safe;
  } else if (category === 'upgrade') {
    r.lifetime.totalUpgradesSpent += safe;
  }
}

export function rolloverDayInReports(
  state: PersistentGameState,
  newDayNumber: number
): void {
  const r = ensureReports(state);
  const snapshot: FinancialDayRecord = { ...r.currentDay };
  r.dailyHistory = [...r.dailyHistory, snapshot].slice(-MAX_DAILY_HISTORY_DAYS);
  r.currentDay = {
    dayNumber: Math.max(1, Math.floor(newDayNumber)),
    income: 0,
    expenses: 0,
    orders: 0,
    tips: 0,
    branchId: state.activeBranch,
  };
}

export function tickReportsPlayTime(state: PersistentGameState, dt: number): void {
  const r = ensureReports(state);
  r.lifetime.totalPlaySeconds += Math.max(0, dt);
  if (state.money > r.lifetime.highestCash) {
    r.lifetime.highestCash = Math.round(state.money);
  }
}

export interface ChartSeriesPoint {
  label: string;
  income: number;
  expenses: number;
  profit: number;
  orders: number;
}

export function getDailyChartSeries(
  reports: FinancialReportsState,
  maxPoints: number = 7
): ChartSeriesPoint[] {
  const all = [...reports.dailyHistory, reports.currentDay];
  const slice = all.slice(-maxPoints);
  return slice.map((d) => ({
    label: `يوم ${d.dayNumber}`,
    income: Math.round(d.income),
    expenses: Math.round(d.expenses),
    profit: Math.round(d.income - d.expenses),
    orders: d.orders,
  }));
}

export function getWeeklyChartSeries(
  reports: FinancialReportsState
): ChartSeriesPoint[] {
  const all = [...reports.dailyHistory, reports.currentDay];
  const buckets = new Map<
    number,
    { income: number; expenses: number; orders: number }
  >();
  for (const d of all) {
    const weekNum = Math.max(1, Math.ceil(d.dayNumber / 7));
    const cur = buckets.get(weekNum) ?? { income: 0, expenses: 0, orders: 0 };
    cur.income += d.income;
    cur.expenses += d.expenses;
    cur.orders += d.orders;
    buckets.set(weekNum, cur);
  }
  return Array.from(buckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([weekNum, val]) => ({
      label: `أسبوع ${weekNum}`,
      income: Math.round(val.income),
      expenses: Math.round(val.expenses),
      profit: Math.round(val.income - val.expenses),
      orders: val.orders,
    }));
}

export interface TopSellingItemRow {
  itemId: MenuItemId;
  name: string;
  count: number;
  revenue: number;
  sharePct: number;
}

export function getTopSellingItems(reports: FinancialReportsState): TopSellingItemRow[] {
  const totalOrders = MENU_ORDER.reduce(
    (sum, id) => sum + (reports.itemSales[id]?.count ?? 0),
    0
  );
  return MENU_ORDER.map((id) => {
    const stats = reports.itemSales[id] ?? { count: 0, revenue: 0 };
    return {
      itemId: id,
      name: MENU_CONFIG[id].name,
      count: stats.count,
      revenue: Math.round(stats.revenue),
      sharePct: totalOrders > 0 ? Math.round((stats.count / totalOrders) * 100) : 0,
    };
  }).sort((a, b) => b.count - a.count || b.revenue - a.revenue);
}

export interface PeakHourSummaryRow {
  period: PeakPeriodId;
  label: string;
  timeRange: string;
  orders: number;
  revenue: number;
  sharePct: number;
  isPeak: boolean;
}

export function getPeakHoursSummary(
  reports: FinancialReportsState
): PeakHourSummaryRow[] {
  const total = PEAK_PERIOD_ORDER.reduce(
    (sum, p) => sum + (reports.peakHours[p]?.orders ?? 0),
    0
  );
  let maxOrders = 0;
  for (const p of PEAK_PERIOD_ORDER) {
    maxOrders = Math.max(maxOrders, reports.peakHours[p]?.orders ?? 0);
  }
  return PEAK_PERIOD_ORDER.map((p) => {
    const entry = reports.peakHours[p] ?? { orders: 0, revenue: 0 };
    return {
      period: p,
      label: PEAK_PERIOD_LABELS[p].label,
      timeRange: PEAK_PERIOD_LABELS[p].timeRange,
      orders: entry.orders,
      revenue: Math.round(entry.revenue),
      sharePct: total > 0 ? Math.round((entry.orders / total) * 100) : 0,
      isPeak: maxOrders > 0 && entry.orders === maxOrders,
    };
  });
}

export interface BranchFinancialRow {
  branchId: BranchId;
  name: string;
  unlocked: boolean;
  income: number;
  expenses: number;
  profit: number;
  orders: number;
  tips: number;
}

export function getBranchFinancialBreakdown(
  state: PersistentGameState
): BranchFinancialRow[] {
  const r = ensureReports(state);
  return BRANCH_ORDER.map((bId) => {
    const stats = r.branchStats[bId] ?? { income: 0, expenses: 0, orders: 0, tips: 0 };
    return {
      branchId: bId,
      name: BRANCH_CONFIG[bId].name,
      unlocked: Boolean(state.branches[bId]?.unlocked),
      income: Math.round(stats.income),
      expenses: Math.round(stats.expenses),
      profit: Math.round(stats.income - stats.expenses),
      orders: stats.orders,
      tips: Math.round(stats.tips),
    };
  });
}

export function formatPlayDurationArabic(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  if (hours > 0) {
    return `${hours} ساعة و ${mins} د`;
  }
  if (mins > 0) {
    return `${mins} دقيقة`;
  }
  return `${secs} ثانية`;
}
