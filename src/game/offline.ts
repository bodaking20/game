import { BRANCH_CONFIG, ECONOMY_CONFIG } from './config';
import {
  calculateCustomerArrivalInterval,
  calculateMistakeChance,
  calculateShopMood,
  getAvailableMenuItems,
  getTotalDailyWages,
  isEncroachingSidewalk,
} from './economy';
import { tickResearch } from './research';
import { getActiveBranchSpecialization, tickSpecializationCooldowns } from './specializations';
import type { GameNotification, OfflineReport, PersistentGameState } from './types';

export function calculateOfflineProgress(
  state: PersistentGameState,
  elapsedSecondsRaw: number,
  nowTimestamp: number = Date.now()
): OfflineReport | null {
  if (elapsedSecondsRaw < ECONOMY_CONFIG.offlineMinSeconds) {
    return null;
  }

  const elapsedSeconds = Math.min(ECONOMY_CONFIG.offlineMaxSeconds, Math.floor(elapsedSecondsRaw));
  const branchProgress = state.branches[state.activeBranch];
  const branchConfig = BRANCH_CONFIG[state.activeBranch];
  const availableItems = getAvailableMenuItems(state);
  const avgPrice =
    availableItems.length > 0
      ? availableItems.reduce((acc, id) => acc + state.menuPrices[id], 0) / availableItems.length
      : 14;

  const arrivalInterval = calculateCustomerArrivalInterval(state);
  const tableCapacityFactor = Math.min(1.6, 0.55 + branchProgress.tablesOwned * 0.14);
  const rawArrivals = (elapsedSeconds / arrivalInterval) * tableCapacityFactor * ECONOMY_CONFIG.offlineEfficiency;

  // Estimate average mistake rate while player was away
  const avgMistake =
    availableItems.length > 0
      ? availableItems.reduce((acc, id) => acc + calculateMistakeChance(state, id), 0) / availableItems.length
      : 0.18;

  // When offline, sabi catches ~55% of mistakes automatically depending on level; remaining upset customers
  const sabiAutoFixRate = Math.min(0.88, 0.45 + state.staffLevels.sabi * 0.11);
  const effectiveMissRate = avgMistake * (1 - sabiAutoFixRate);

  const totalVisits = Math.max(1, Math.round(rawArrivals));
  const unhappyCustomers = Math.min(
    Math.floor(totalVisits * 0.35),
    Math.round(totalVisits * effectiveMissRate)
  );
  const servedCustomers = Math.max(1, totalVisits - unhappyCustomers);

  // Passive earnings from other unlocked branches too (35% passive boost per extra branch)
  const extraBranchesCount = Object.entries(state.branches).filter(
    ([id, b]) => id !== state.activeBranch && b.unlocked
  ).length;
  const multiBranchMultiplier = 1 + extraBranchesCount * 0.38;

  const mood = calculateShopMood(state);
  const tipBonus = mood >= 65 ? 1 + ((mood - 60) / 100) * 0.18 * branchConfig.tipMultiplier : 1;

  const earnedMoney = Math.max(
    5,
    Math.round(servedCustomers * avgPrice * tipBonus * multiBranchMultiplier)
  );

  // Wages accrue per full in-game day passed (capped at 4 days so offline never feels punishing)
  const daysPassed = Math.min(4, Math.floor(elapsedSeconds / ECONOMY_CONFIG.dayDurationSeconds));
  const dailyWages = getTotalDailyWages(state.staffLevels);
  const wagesAccrued = daysPassed * dailyWages;

  const notifications: GameNotification[] = [];
  const baseId = `off_${nowTimestamp}`;

  notifications.push({
    id: `${baseId}_profit`,
    timestamp: nowTimestamp,
    category: 'offline',
    title: 'أرباح وأنت غايب',
    message: `يوم زحمة! كسبت ${earnedMoney.toLocaleString('ar-EG')} جنيه وانت نايم 💰`,
    read: false,
  });

  if (unhappyCustomers > 0) {
    notifications.push({
      id: `${baseId}_unhappy`,
      timestamp: nowTimestamp + 1,
      category: 'customers',
      title: 'زباين اتضايقوا',
      message: `فيه ${unhappyCustomers} ${unhappyCustomers === 1 ? 'زبون اتضايق' : 'زباين اتضايقوا'} النهاردة من تأخير الطلبات 😤`,
      read: false,
    });
  }

  if (wagesAccrued > 0 || state.unpaidWages > 0) {
    const totalDue = state.unpaidWages + wagesAccrued;
    notifications.push({
      id: `${baseId}_wages`,
      timestamp: nowTimestamp + 2,
      category: 'wages',
      title: 'يومية الموظفين',
      message: `الصبي والطاقم محتاجين يوميتهم (${totalDue.toLocaleString('ar-EG')} ج) — متنساش تصرفها`,
      read: false,
    });
  }

  if (isEncroachingSidewalk(state)) {
    notifications.push({
      id: `${baseId}_inspector`,
      timestamp: nowTimestamp + 3,
      category: 'inspector',
      title: 'موظف الحي عدّى!',
      message: 'الأستاذ عبد الفتاح موظف الحي سأل على رخصة الفرش بره المحل — الحق خلصها!',
      read: false,
    });
  }

  return {
    elapsedSeconds,
    earnedMoney,
    servedCustomers,
    unhappyCustomers,
    wagesAccrued,
    daysPassed,
    generatedNotifications: notifications,
  };
}

export function applyOfflineReport(
  state: PersistentGameState,
  report: OfflineReport,
  nowTimestamp: number = Date.now()
): PersistentGameState {
  const repPenalty = report.unhappyCustomers > 4 ? -0.12 : report.unhappyCustomers > 0 ? -0.04 : 0.05;
  const nextRep = Math.round(Math.max(1.0, Math.min(5.0, state.reputation + repPenalty)) * 100) / 100;

  const updated: PersistentGameState = {
    ...state,
    money: state.money + report.earnedMoney,
    totalEarned: state.totalEarned + report.earnedMoney,
    totalServed: state.totalServed + report.servedCustomers,
    totalCorrectOrders: state.totalCorrectOrders + report.servedCustomers,
    totalMissedOrders: state.totalMissedOrders + report.unhappyCustomers,
    reputation: nextRep,
    dayNumber: state.dayNumber + report.daysPassed,
    unpaidWages: state.unpaidWages + report.wagesAccrued,
    daysSinceLastWagePaid:
      report.wagesAccrued > 0 ? state.daysSinceLastWagePaid + report.daysPassed : state.daysSinceLastWagePaid,
    notifications: [...report.generatedNotifications, ...state.notifications].slice(0, 30),
    lastSavedAt: nowTimestamp,
  };

  const activeSpec = getActiveBranchSpecialization(updated);
  tickResearch(updated, report.elapsedSeconds, activeSpec.researchSpeedMultiplier, nowTimestamp);
  tickSpecializationCooldowns(updated, report.elapsedSeconds);
  return updated;
}

export function formatElapsedArabic(seconds: number): string {
  if (seconds < 60) return `${seconds} ثانية`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  const remMin = minutes % 60;
  if (remMin === 0) return `${hours} ${hours === 1 ? 'ساعة' : 'ساعات'}`;
  return `${hours} ساعة و ${remMin} دقيقة`;
}
