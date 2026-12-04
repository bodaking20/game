import customersData from '../data/customers.json';
import dialoguesData from '../data/dialogues.json';
import missionsData from '../data/missions.json';
import storyData from '../data/story.json';
import { MENU_CONFIG } from './config';
import type {
  ActiveEmergencyMission,
  BranchId,
  CustomerEntity,
  CustomerTypeId,
  DialogueCharacterId,
  GameNotification,
  MenuItemId,
  MissionsProgressState,
  PersistentGameState,
  StoryEndingChoice,
  StoryProgressState,
} from './types';

export interface StoryDialogueLine {
  speakerId: DialogueCharacterId;
  speakerName: string;
  speakerRole: string;
  text: string;
}

export interface StoryEndingOption {
  id: 'authentic' | 'modern';
  title: string;
  subtitle: string;
  bonusSummary: string;
  outroLine: string;
}

export interface StoryChapterData {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  summary: string;
  goalLabel: string;
  requirements: {
    debtPaid?: boolean;
    minTotalServed?: number;
    completedQuestIds?: string[];
    minReputation?: number;
    minNasbaLevel?: number;
    minUnlockedMenuItems?: number;
    requiredBranchUnlocked?: BranchId;
    minUnlockedBranches?: number;
    requiresEndingChoice?: boolean;
  };
  reward: {
    money: number;
    reputation: number;
    tokens: number;
    badgeText: string;
  };
  intro: StoryDialogueLine[];
  outro: StoryDialogueLine[];
  endingChoices?: StoryEndingOption[];
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  metric: string;
  target: number;
  rewardMoney: number;
  rewardRep: number;
  rewardTokens: number;
  chapterId?: number;
  npcId?: DialogueCharacterId;
  costMoney?: number;
}

export interface EmergencyMissionDef {
  id: string;
  title: string;
  description: string;
  metric: 'ordersDelta' | 'cleanlinessOrCleans';
  target: number;
  durationSeconds: number;
  rewardMoney: number;
  rewardRep: number;
  rewardTokens: number;
  penaltyRep: number;
  trafficBoost: number;
}

export interface AchievementDef {
  id: string;
  badge: string;
  title: string;
  description: string;
  metric: string;
  target: number;
  rewardMoney: number;
  rewardTokens: number;
}

export interface CustomerTypeProfile {
  id: CustomerTypeId;
  label: string;
  spriteArchetype: CustomerEntity['archetype'];
  names: string[];
  preferredItems: MenuItemId[];
  preferredVariants: string[];
  patienceMultiplier: number;
  tipMultiplier: number;
  weight: number;
  mistakeChanceBoost: number;
  complaints: string[];
}

export interface CharacterDialogueSet {
  name: string;
  role: string;
  lines: string[];
  contextual: {
    rich: string[];
    low_rep: string[];
    night: string[];
    ramadan: string[];
  };
}

export const STORY_DEBT_TOTAL: number = storyData.debtTotal;
export const STORY_DEBT_CHUNK: number = storyData.debtChunk;
export const STORY_CHAPTERS: readonly StoryChapterData[] = storyData.chapters as StoryChapterData[];
export const DAILY_MISSION_POOL: readonly MissionDef[] = missionsData.dailyPool as MissionDef[];
export const WEEKLY_MISSIONS: readonly MissionDef[] = missionsData.weeklyMissions as MissionDef[];
export const STORY_QUESTS: readonly MissionDef[] = missionsData.storyQuests as MissionDef[];
export const EMERGENCY_POOL: readonly EmergencyMissionDef[] =
  missionsData.emergencyPool as EmergencyMissionDef[];
export const ACHIEVEMENTS: readonly AchievementDef[] = missionsData.achievements as AchievementDef[];
export const CUSTOMER_PROFILES: Record<CustomerTypeId, CustomerTypeProfile> =
  customersData.types as Record<CustomerTypeId, CustomerTypeProfile>;
export const CHARACTER_DIALOGUES: Record<DialogueCharacterId, CharacterDialogueSet> =
  dialoguesData.characters as Record<DialogueCharacterId, CharacterDialogueSet>;

const EMERGENCY_COOLDOWN_INITIAL = 34;
const EMERGENCY_COOLDOWN_BETWEEN = 72;

export function pickDailyMissionIds(dayNumber: number): string[] {
  const pool = DAILY_MISSION_POOL;
  if (pool.length <= 3) return pool.map((m) => m.id);
  // Day 1 always gives the signature trio requested by the player: 20 tea, calm customer, clean 5 times
  if (dayNumber <= 1) {
    return ['daily_tea_20', 'daily_calm_customer', 'daily_clean_5'];
  }
  const start = ((dayNumber - 1) * 2) % pool.length;
  const selected: string[] = [];
  for (let i = 0; i < 3; i++) {
    selected.push(pool[(start + i) % pool.length].id);
  }
  return selected;
}

export function createInitialStoryState(): StoryProgressState {
  return {
    currentChapter: 1,
    debtRemaining: STORY_DEBT_TOTAL,
    completedChapters: [],
    seenIntros: [],
    endingChoice: null,
  };
}

export function createInitialMissionsState(dayNumber: number = 1): MissionsProgressState {
  return {
    dailyDayNumber: dayNumber,
    dailyMissionIds: pickDailyMissionIds(dayNumber),
    claimedDailyIds: [],
    dailyStats: {
      teaServedToday: 0,
      coffeeServedToday: 0,
      ordersServedToday: 0,
      mistakesFixedToday: 0,
      floorCleansToday: 0,
      moneyEarnedToday: 0,
    },
    weeklyWeekNumber: Math.max(1, Math.ceil(dayNumber / 7)),
    claimedWeeklyIds: [],
    weeklyStats: {
      fiveStarDaysThisWeek: 0,
      menuUnlockedThisWeek: 0,
      ordersServedThisWeek: 0,
    },
    claimedStoryQuestIds: [],
    storyFlags: {
      grocerRechargeHelped: false,
    },
    claimedAchievementIds: [],
    lifetimeStats: {
      totalTeaServed: 0,
      totalShishaServed: 0,
      totalFiveStarDays: 0,
      totalMistakesFixed: 0,
      abdelrahmanSatisfied: 0,
    },
    activeEmergency: null,
    emergencyCooldownSeconds: EMERGENCY_COOLDOWN_INITIAL,
  };
}

export function getStoryChapter(chapterId: number): StoryChapterData | null {
  return STORY_CHAPTERS.find((c) => c.id === chapterId) ?? null;
}

export function getEmergencyDef(id: string): EmergencyMissionDef | null {
  return EMERGENCY_POOL.find((e) => e.id === id) ?? null;
}

export function getMissionMetricValue(state: PersistentGameState, metric: string): number {
  const m = state.missions;
  switch (metric) {
    case 'teaServedToday':
      return m.dailyStats.teaServedToday;
    case 'coffeeServedToday':
      return m.dailyStats.coffeeServedToday;
    case 'ordersServedToday':
      return m.dailyStats.ordersServedToday;
    case 'mistakesFixedToday':
      return m.dailyStats.mistakesFixedToday;
    case 'floorCleansToday':
      return m.dailyStats.floorCleansToday;
    case 'moneyEarnedToday':
      return Math.round(m.dailyStats.moneyEarnedToday);
    case 'fiveStarDaysThisWeek':
      return m.weeklyStats.fiveStarDaysThisWeek;
    case 'menuUnlockedThisWeek':
      return m.weeklyStats.menuUnlockedThisWeek;
    case 'ordersServedThisWeek':
      return m.weeklyStats.ordersServedThisWeek;
    case 'debtPaidAmount':
      return Math.max(0, STORY_DEBT_TOTAL - state.story.debtRemaining);
    case 'grocerRechargeHelped':
      return m.storyFlags.grocerRechargeHelped ? 1 : 0;
    case 'totalServed':
      return state.totalServed;
    case 'totalMistakesFixed':
      return m.lifetimeStats.totalMistakesFixed;
    case 'downtownUnlocked':
      return state.branches.downtown?.unlocked ? 1 : 0;
    case 'totalTeaServed':
      return m.lifetimeStats.totalTeaServed;
    case 'totalShishaServed':
      return m.lifetimeStats.totalShishaServed;
    case 'totalFiveStarDays':
      return m.lifetimeStats.totalFiveStarDays;
    case 'abdelrahmanSatisfied':
      return m.lifetimeStats.abdelrahmanSatisfied;
    default:
      return 0;
  }
}

export interface ChapterRequirementCheck {
  label: string;
  current: number;
  target: number;
  done: boolean;
}

export function evaluateStoryChapterProgress(
  state: PersistentGameState,
  chapterId: number
): { ready: boolean; checks: ChapterRequirementCheck[] } {
  const chapter = getStoryChapter(chapterId);
  if (!chapter) return { ready: false, checks: [] };

  const req = chapter.requirements;
  const checks: ChapterRequirementCheck[] = [];

  if (req.debtPaid) {
    const paid = Math.max(0, STORY_DEBT_TOTAL - state.story.debtRemaining);
    checks.push({
      label: 'سداد دين قهوة الحاج',
      current: paid,
      target: STORY_DEBT_TOTAL,
      done: state.story.debtRemaining <= 0,
    });
  }

  if (req.completedQuestIds) {
    for (const qId of req.completedQuestIds) {
      const quest = STORY_QUESTS.find((q) => q.id === qId);
      const done =
        state.missions.claimedStoryQuestIds.includes(qId) ||
        (qId === 'story_grocer_recharge' && state.missions.storyFlags.grocerRechargeHelped);
      checks.push({
        label: quest ? quest.title : qId,
        current: done ? 1 : 0,
        target: 1,
        done,
      });
    }
  }

  if (req.minTotalServed !== undefined) {
    checks.push({
      label: 'تقديم الطلبات للزباين',
      current: Math.min(state.totalServed, req.minTotalServed),
      target: req.minTotalServed,
      done: state.totalServed >= req.minTotalServed,
    });
  }

  if (req.minNasbaLevel !== undefined) {
    const maxNasba = Math.max(
      ...Object.values(state.branches).map((b) => b.nasbaUpgradeLevel)
    );
    checks.push({
      label: 'تطوير النصبة',
      current: Math.min(maxNasba, req.minNasbaLevel),
      target: req.minNasbaLevel,
      done: maxNasba >= req.minNasbaLevel,
    });
  }

  if (req.minUnlockedMenuItems !== undefined) {
    const unlockedCount = Object.values(state.unlockedMenuItems).filter(Boolean).length;
    checks.push({
      label: 'أصناف المنيو المفتوحة',
      current: Math.min(unlockedCount, req.minUnlockedMenuItems),
      target: req.minUnlockedMenuItems,
      done: unlockedCount >= req.minUnlockedMenuItems,
    });
  }

  if (req.requiredBranchUnlocked) {
    const isUnlocked = Boolean(state.branches[req.requiredBranchUnlocked]?.unlocked);
    checks.push({
      label: 'افتتاح فرع وسط البلد',
      current: isUnlocked ? 1 : 0,
      target: 1,
      done: isUnlocked,
    });
  }

  if (req.minUnlockedBranches !== undefined) {
    const branchesCount = Object.values(state.branches).filter((b) => b.unlocked).length;
    checks.push({
      label: 'الفروع المفتوحة في القاهرة',
      current: Math.min(branchesCount, req.minUnlockedBranches),
      target: req.minUnlockedBranches,
      done: branchesCount >= req.minUnlockedBranches,
    });
  }

  if (req.minReputation !== undefined) {
    checks.push({
      label: `تقييم القهوة (${req.minReputation.toFixed(1)}★)`,
      current: Math.round(Math.min(state.reputation, req.minReputation) * 10) / 10,
      target: req.minReputation,
      done: state.reputation >= req.minReputation,
    });
  }

  if (req.requiresEndingChoice) {
    const chosen = state.story.endingChoice !== null;
    checks.push({
      label: 'قرار هوية الإمبراطورية (أصيل أم عصري)',
      current: chosen ? 1 : 0,
      target: 1,
      done: chosen,
    });
  }

  return {
    ready: checks.length > 0 && checks.every((c) => c.done),
    checks,
  };
}

export function payInheritanceDebt(
  state: PersistentGameState,
  requestedAmount: number
): { paid: number; remaining: number } {
  const remaining = Math.max(0, state.story.debtRemaining);
  if (remaining <= 0 || state.money <= 0) {
    return { paid: 0, remaining };
  }
  const amount = Math.min(remaining, Math.floor(state.money), Math.max(1, Math.floor(requestedAmount)));
  if (amount <= 0) return { paid: 0, remaining };

  state.money -= amount;
  state.story = {
    ...state.story,
    debtRemaining: remaining - amount,
  };
  return { paid: amount, remaining: state.story.debtRemaining };
}

export function completeCurrentStoryChapter(
  state: PersistentGameState,
  clampRep: (rep: number, delta: number) => number
): { completedChapter: StoryChapterData | null; nextChapter: StoryChapterData | null } {
  const chapter = getStoryChapter(state.story.currentChapter);
  if (!chapter) return { completedChapter: null, nextChapter: null };
  if (state.story.completedChapters.includes(chapter.id)) {
    return { completedChapter: null, nextChapter: null };
  }
  const evalResult = evaluateStoryChapterProgress(state, chapter.id);
  if (!evalResult.ready) {
    return { completedChapter: null, nextChapter: null };
  }

  state.money += chapter.reward.money;
  state.totalEarned += chapter.reward.money;
  state.reputation = clampRep(state.reputation, chapter.reward.reputation);
  state.rareTokens = (state.rareTokens ?? 0) + chapter.reward.tokens;

  const nextId = chapter.id + 1;
  state.story = {
    ...state.story,
    completedChapters: [...state.story.completedChapters, chapter.id],
    currentChapter: nextId,
  };

  return {
    completedChapter: chapter,
    nextChapter: getStoryChapter(nextId),
  };
}

export function chooseChapter5Ending(
  state: PersistentGameState,
  choice: Exclude<StoryEndingChoice, null>
): boolean {
  if (state.story.endingChoice !== null) return false;
  state.story = {
    ...state.story,
    endingChoice: choice,
  };
  state.rareTokens = (state.rareTokens ?? 0) + 15;
  return true;
}

export function helpGrocerRechargeCard(state: PersistentGameState): boolean {
  if (state.missions.storyFlags.grocerRechargeHelped) return false;
  const quest = STORY_QUESTS.find((q) => q.id === 'story_grocer_recharge');
  const cost = quest?.costMoney ?? 200;
  if (state.money < cost) return false;

  state.money -= cost;
  state.missions = {
    ...state.missions,
    storyFlags: {
      ...state.missions.storyFlags,
      grocerRechargeHelped: true,
    },
  };
  return true;
}

export function claimMissionReward(
  state: PersistentGameState,
  kind: 'daily' | 'weekly' | 'story' | 'achievement' | 'emergency',
  id: string,
  clampRep: (rep: number, delta: number) => number
): { money: number; rep: number; tokens: number; title: string } | null {
  if (kind === 'emergency') {
    const active = state.missions.activeEmergency;
    if (!active || !active.completed || active.claimed) return null;
    const def = getEmergencyDef(active.id);
    if (!def) return null;
    state.money += def.rewardMoney;
    state.totalEarned += def.rewardMoney;
    state.reputation = clampRep(state.reputation, def.rewardRep);
    state.rareTokens = (state.rareTokens ?? 0) + def.rewardTokens;
    state.missions = {
      ...state.missions,
      activeEmergency: null,
      emergencyCooldownSeconds: EMERGENCY_COOLDOWN_BETWEEN,
    };
    return { money: def.rewardMoney, rep: def.rewardRep, tokens: def.rewardTokens, title: def.title };
  }

  if (kind === 'achievement') {
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach || state.missions.claimedAchievementIds.includes(id)) return null;
    if (getMissionMetricValue(state, ach.metric) < ach.target) return null;
    state.money += ach.rewardMoney;
    state.totalEarned += ach.rewardMoney;
    state.rareTokens = (state.rareTokens ?? 0) + ach.rewardTokens;
    state.missions = {
      ...state.missions,
      claimedAchievementIds: [...state.missions.claimedAchievementIds, id],
    };
    return { money: ach.rewardMoney, rep: 0, tokens: ach.rewardTokens, title: ach.title };
  }

  const list =
    kind === 'daily' ? DAILY_MISSION_POOL : kind === 'weekly' ? WEEKLY_MISSIONS : STORY_QUESTS;
  const claimedList =
    kind === 'daily'
      ? state.missions.claimedDailyIds
      : kind === 'weekly'
      ? state.missions.claimedWeeklyIds
      : state.missions.claimedStoryQuestIds;

  const def = list.find((m) => m.id === id);
  if (!def || claimedList.includes(id)) return null;
  if (getMissionMetricValue(state, def.metric) < def.target) return null;

  state.money += def.rewardMoney;
  state.totalEarned += def.rewardMoney;
  state.reputation = clampRep(state.reputation, def.rewardRep);
  state.rareTokens = (state.rareTokens ?? 0) + def.rewardTokens;

  if (kind === 'daily') {
    state.missions = {
      ...state.missions,
      claimedDailyIds: [...state.missions.claimedDailyIds, id],
    };
  } else if (kind === 'weekly') {
    state.missions = {
      ...state.missions,
      claimedWeeklyIds: [...state.missions.claimedWeeklyIds, id],
    };
  } else {
    state.missions = {
      ...state.missions,
      claimedStoryQuestIds: [...state.missions.claimedStoryQuestIds, id],
    };
  }

  return { money: def.rewardMoney, rep: def.rewardRep, tokens: def.rewardTokens, title: def.title };
}

export function recordOrderServedInMissions(
  state: PersistentGameState,
  itemId: MenuItemId,
  earnedMoney: number,
  isAbdelrahman: boolean = false
): void {
  const m = state.missions;
  const isShisha = MENU_CONFIG[itemId].category === 'shisha';
  m.dailyStats.ordersServedToday += 1;
  m.dailyStats.moneyEarnedToday += earnedMoney;
  if (itemId === 'tea') {
    m.dailyStats.teaServedToday += 1;
    m.lifetimeStats.totalTeaServed += 1;
  } else if (itemId === 'coffee') {
    m.dailyStats.coffeeServedToday += 1;
  }
  if (isShisha) {
    m.lifetimeStats.totalShishaServed += 1;
  }
  if (isAbdelrahman) {
    m.lifetimeStats.abdelrahmanSatisfied += 1;
  }
  m.weeklyStats.ordersServedThisWeek += 1;

  if (m.activeEmergency && !m.activeEmergency.completed) {
    const def = getEmergencyDef(m.activeEmergency.id);
    if (def && def.metric === 'ordersDelta') {
      m.activeEmergency.progress = Math.min(
        m.activeEmergency.target,
        m.activeEmergency.progress + 1
      );
      if (m.activeEmergency.progress >= m.activeEmergency.target) {
        m.activeEmergency.completed = true;
      }
    }
  }
}

export function recordMistakeFixedInMissions(state: PersistentGameState): void {
  state.missions.dailyStats.mistakesFixedToday += 1;
  state.missions.lifetimeStats.totalMistakesFixed += 1;
}

export function recordFloorCleanedInMissions(state: PersistentGameState): void {
  const m = state.missions;
  m.dailyStats.floorCleansToday += 1;
  if (m.activeEmergency && !m.activeEmergency.completed) {
    const def = getEmergencyDef(m.activeEmergency.id);
    if (def && def.metric === 'cleanlinessOrCleans') {
      m.activeEmergency.progress = Math.min(
        m.activeEmergency.target,
        m.activeEmergency.progress + 1
      );
      if (m.activeEmergency.progress >= m.activeEmergency.target) {
        m.activeEmergency.completed = true;
      }
    }
  }
}

export function recordMenuItemUnlockedInMissions(state: PersistentGameState): void {
  state.missions.weeklyStats.menuUnlockedThisWeek += 1;
}

export function recordNewDayInMissions(state: PersistentGameState): void {
  const m = state.missions;
  if (state.reputation >= 4.8) {
    m.weeklyStats.fiveStarDaysThisWeek += 1;
    m.lifetimeStats.totalFiveStarDays += 1;
  }

  // Rotate daily missions for the new day
  m.dailyDayNumber = state.dayNumber;
  m.dailyMissionIds = pickDailyMissionIds(state.dayNumber);
  m.claimedDailyIds = [];
  m.dailyStats = {
    teaServedToday: 0,
    coffeeServedToday: 0,
    ordersServedToday: 0,
    mistakesFixedToday: 0,
    floorCleansToday: 0,
    moneyEarnedToday: 0,
  };

  // Rotate weekly missions every 7 days
  const nextWeek = Math.max(1, Math.ceil(state.dayNumber / 7));
  if (nextWeek !== m.weeklyWeekNumber) {
    m.weeklyWeekNumber = nextWeek;
    m.claimedWeeklyIds = [];
    m.weeklyStats = {
      fiveStarDaysThisWeek: 0,
      menuUnlockedThisWeek: 0,
      ordersServedThisWeek: 0,
    };
  }
}

export function tickEmergencyMission(
  state: PersistentGameState,
  dt: number,
  rng: () => number,
  now: number,
  clampRep: (rep: number, delta: number) => number
): { notification: GameNotification | null; changed: boolean } {
  const m = state.missions;
  if (m.activeEmergency) {
    const active = m.activeEmergency;
    const def = getEmergencyDef(active.id);
    if (!def) {
      m.activeEmergency = null;
      return { notification: null, changed: true };
    }

    // Check cleanliness threshold completion for cleaning campaign
    if (!active.completed && def.metric === 'cleanlinessOrCleans') {
      const branch = state.branches[state.activeBranch];
      if (branch && branch.cleanliness >= 88) {
        active.progress = active.target;
        active.completed = true;
      }
    }

    if (active.completed) {
      return { notification: null, changed: false };
    }

    active.remainingSeconds = Math.max(0, active.remainingSeconds - dt);
    if (active.remainingSeconds <= 0) {
      // Emergency failed!
      state.reputation = clampRep(state.reputation, def.penaltyRep);
      m.activeEmergency = null;
      m.emergencyCooldownSeconds = EMERGENCY_COOLDOWN_BETWEEN;
      const failNotif: GameNotification = {
        id: `emg_fail_${def.id}_${now}`,
        timestamp: now,
        category: 'customers',
        title: `انتهى وقت: ${def.title}`,
        message: 'ملحقتش تخلّص المهمة الطارئة والزباين زعلوا شوية — الجاية أسرع يا معلم!',
        read: false,
      };
      return { notification: failNotif, changed: true };
    }
    return { notification: null, changed: false };
  }

  m.emergencyCooldownSeconds = Math.max(0, m.emergencyCooldownSeconds - dt);
  if (m.emergencyCooldownSeconds <= 0 && EMERGENCY_POOL.length > 0) {
    const chosen = EMERGENCY_POOL[Math.floor(rng() * EMERGENCY_POOL.length)];
    const nextEmergency: ActiveEmergencyMission = {
      id: chosen.id,
      startedAt: now,
      remainingSeconds: chosen.durationSeconds,
      durationSeconds: chosen.durationSeconds,
      progress: 0,
      target: chosen.target,
      completed: false,
      claimed: false,
    };
    m.activeEmergency = nextEmergency;
    const startNotif: GameNotification = {
      id: `emg_start_${chosen.id}_${now}`,
      timestamp: now,
      category: 'milestone',
      title: `مهمة طارئة: ${chosen.title}`,
      message: chosen.description,
      read: false,
    };
    return { notification: startNotif, changed: true };
  }

  return { notification: null, changed: false };
}

export function getActiveEmergencyTrafficBoost(state: PersistentGameState): number {
  const active = state.missions?.activeEmergency;
  if (!active || active.completed) return 1;
  const def = getEmergencyDef(active.id);
  return def?.trafficBoost ?? 1;
}

export function pickContextualDialogue(
  characterId: DialogueCharacterId,
  state: PersistentGameState,
  lineIndex: number = 0
): { text: string; contextTag: string | null } {
  const charData = CHARACTER_DIALOGUES[characterId];
  if (!charData) {
    return { text: 'أهلاً يا معلم!', contextTag: null };
  }

  // Every 3rd click (starting at index 0), surface a live game-state reactive line when relevant!
  const wantsContext = lineIndex % 3 === 0;
  if (wantsContext) {
    if (state.weather === 'ramadan_night' && charData.contextual.ramadan.length > 0) {
      const idx = Math.floor(lineIndex / 3) % charData.contextual.ramadan.length;
      return { text: charData.contextual.ramadan[idx], contextTag: 'جو رمضان' };
    }
    if (state.reputation < 3.0 && charData.contextual.low_rep.length > 0) {
      const idx = Math.floor(lineIndex / 3) % charData.contextual.low_rep.length;
      return { text: charData.contextual.low_rep[idx], contextTag: 'تقييم منخفض' };
    }
    if (state.money >= 2000 && charData.contextual.rich.length > 0) {
      const idx = Math.floor(lineIndex / 3) % charData.contextual.rich.length;
      return { text: charData.contextual.rich[idx], contextTag: 'خزنة عامرة' };
    }
    if (state.timeOfDay >= 0.65 && charData.contextual.night.length > 0) {
      const idx = Math.floor(lineIndex / 3) % charData.contextual.night.length;
      return { text: charData.contextual.night[idx], contextTag: 'سهرة الليل' };
    }
  }

  const lines = charData.lines;
  const safeIdx = Math.abs(lineIndex) % Math.max(1, lines.length);
  return { text: lines[safeIdx] ?? 'أهلاً يا معلم!', contextTag: null };
}

export function pickCustomerProfile(
  availableItems: MenuItemId[],
  rng: () => number,
  existingCustomers: readonly CustomerEntity[] = []
): {
  profile: CustomerTypeProfile;
  name: string;
  itemId: MenuItemId;
  requestedVariant: string;
} {
  const hasAbdelrahmanNow = existingCustomers.some(
    (c) => c.isAbdelrahman && c.status !== 'leaving_happy' && c.status !== 'leaving_angry'
  );
  const allProfiles = Object.values(CUSTOMER_PROFILES).filter(
    (p) => !(hasAbdelrahmanNow && p.id === 'abdelrahman')
  );

  const totalWeight = allProfiles.reduce((sum, p) => sum + p.weight, 0);
  let roll = rng() * totalWeight;
  let chosen = allProfiles[0];
  for (const p of allProfiles) {
    roll -= p.weight;
    if (roll <= 0) {
      chosen = p;
      break;
    }
  }

  const name = chosen.names[Math.floor(rng() * chosen.names.length)] ?? chosen.label;
  const safeAvailable = availableItems.length > 0 ? availableItems : (['tea'] as MenuItemId[]);
  const matchingItems = chosen.preferredItems.filter((id) => safeAvailable.includes(id));
  const itemPool = matchingItems.length > 0 ? matchingItems : safeAvailable;
  const itemId = itemPool[Math.floor(rng() * itemPool.length)] ?? 'tea';

  const itemCfg = MENU_CONFIG[itemId];
  let requestedVariant: string;
  if (chosen.id === 'abdelrahman') {
    // Abdelrahman ALWAYS asks for "مظبوط" when available!
    requestedVariant = itemCfg.variants.includes('مظبوط') ? 'مظبوط' : itemCfg.variants[0];
  } else {
    const preferredMatch = itemCfg.variants.filter((v) => chosen.preferredVariants.includes(v));
    const varPool = preferredMatch.length > 0 ? preferredMatch : itemCfg.variants;
    requestedVariant = varPool[Math.floor(rng() * varPool.length)] ?? itemCfg.variants[0];
  }

  return { profile: chosen, name, itemId, requestedVariant };
}

export function formatCustomerComplaint(
  typeId: CustomerTypeId | undefined,
  wantedVariant: string,
  wrongVariant: string,
  rng: () => number
): string {
  const profile = typeId ? CUSTOMER_PROFILES[typeId] : undefined;
  const templates = profile?.complaints ?? ['إيه ده! طلع {wrong} مش {wanted}!'];
  const tpl = templates[Math.floor(rng() * templates.length)] ?? templates[0];
  return tpl.replace(/\{wanted\}/g, wantedVariant).replace(/\{wrong\}/g, wrongVariant);
}

export function countClaimableRewards(state: PersistentGameState): number {
  let count = 0;
  // Current story chapter ready to complete
  if (
    state.story.currentChapter <= STORY_CHAPTERS.length &&
    evaluateStoryChapterProgress(state, state.story.currentChapter).ready
  ) {
    count += 1;
  }

  // Daily missions
  for (const id of state.missions.dailyMissionIds) {
    if (state.missions.claimedDailyIds.includes(id)) continue;
    const def = DAILY_MISSION_POOL.find((m) => m.id === id);
    if (def && getMissionMetricValue(state, def.metric) >= def.target) {
      count += 1;
    }
  }

  // Weekly missions
  for (const def of WEEKLY_MISSIONS) {
    if (state.missions.claimedWeeklyIds.includes(def.id)) continue;
    if (getMissionMetricValue(state, def.metric) >= def.target) {
      count += 1;
    }
  }

  // Story quests (only up to current chapter)
  for (const def of STORY_QUESTS) {
    if ((def.chapterId ?? 1) > state.story.currentChapter) continue;
    if (state.missions.claimedStoryQuestIds.includes(def.id)) continue;
    if (getMissionMetricValue(state, def.metric) >= def.target) {
      count += 1;
    }
  }

  // Achievements
  for (const ach of ACHIEVEMENTS) {
    if (state.missions.claimedAchievementIds.includes(ach.id)) continue;
    if (getMissionMetricValue(state, ach.metric) >= ach.target) {
      count += 1;
    }
  }

  // Completed emergency mission
  if (state.missions.activeEmergency?.completed && !state.missions.activeEmergency.claimed) {
    count += 1;
  }

  return count;
}
