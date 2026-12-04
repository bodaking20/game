import test from 'node:test';
import assert from 'node:assert/strict';
import { updateReputation, createInitialPersistentState } from './economy';
import {
  ACHIEVEMENTS,
  CHARACTER_DIALOGUES,
  CUSTOMER_PROFILES,
  DAILY_MISSION_POOL,
  EMERGENCY_POOL,
  STORY_CHAPTERS,
  STORY_DEBT_TOTAL,
  STORY_QUESTS,
  WEEKLY_MISSIONS,
  chooseChapter5Ending,
  claimMissionReward,
  completeCurrentStoryChapter,
  countClaimableRewards,
  evaluateStoryChapterProgress,
  formatCustomerComplaint,
  helpGrocerRechargeCard,
  payInheritanceDebt,
  pickContextualDialogue,
  pickCustomerProfile,
  recordFloorCleanedInMissions,
  recordMenuItemUnlockedInMissions,
  recordMistakeFixedInMissions,
  recordNewDayInMissions,
  recordOrderServedInMissions,
  tickEmergencyMission,
} from './storyMissions';
import type { DialogueCharacterId } from './types';

test('JSON data integrity: 5 chapters, 7+ characters with 10+ lines & 4 contexts, 6 customer types + Abdelrahman', () => {
  assert.equal(STORY_CHAPTERS.length, 5);
  for (const ch of STORY_CHAPTERS) {
    assert.ok(ch.intro.length >= 2, `Chapter ${ch.id} should have intro lines`);
    assert.ok(ch.outro.length >= 2, `Chapter ${ch.id} should have outro lines`);
  }
  const ch5 = STORY_CHAPTERS[4];
  assert.equal(ch5.endingChoices?.length, 2);

  const requiredChars: DialogueCharacterId[] = [
    'moallem',
    'sabi',
    'hajj',
    'inspector',
    'neighbor',
    'grocer',
    'fruiterer',
  ];
  for (const id of requiredChars) {
    const entry = CHARACTER_DIALOGUES[id];
    assert.ok(entry, `Missing character ${id}`);
    assert.ok(entry.lines.length >= 10, `${id} should have >= 10 lines`);
    assert.ok(entry.contextual.rich.length >= 2, `${id} needs rich lines`);
    assert.ok(entry.contextual.low_rep.length >= 2, `${id} needs low_rep lines`);
    assert.ok(entry.contextual.night.length >= 2, `${id} needs night lines`);
    assert.ok(entry.contextual.ramadan.length >= 2, `${id} needs ramadan lines`);
  }

  for (const typeId of [
    'student',
    'employee',
    'elder',
    'girl',
    'microbus_driver',
    'vip',
    'abdelrahman',
  ] as const) {
    const p = CUSTOMER_PROFILES[typeId];
    assert.ok(p, `Missing customer profile ${typeId}`);
    assert.ok(p.complaints.length >= 1);
  }

  assert.ok(DAILY_MISSION_POOL.length >= 3);
  assert.ok(WEEKLY_MISSIONS.length >= 2);
  assert.ok(STORY_QUESTS.length >= 3);
  assert.ok(EMERGENCY_POOL.length >= 4);
  assert.ok(ACHIEVEMENTS.length >= 3);
});

test('Chapter 1 debt repayment, completion rewards, and advancing to Chapter 2', () => {
  const state = createInitialPersistentState(1000);
  state.money = 1000;
  state.totalServed = 12;

  assert.equal(state.story.currentChapter, 1);
  assert.equal(state.story.debtRemaining, STORY_DEBT_TOTAL);
  assert.equal(evaluateStoryChapterProgress(state, 1).ready, false);

  const firstPay = payInheritanceDebt(state, 200);
  assert.equal(firstPay.paid, 200);
  assert.equal(state.story.debtRemaining, STORY_DEBT_TOTAL - 200);

  const restPay = payInheritanceDebt(state, 9999);
  assert.equal(restPay.remaining, 0);
  assert.equal(evaluateStoryChapterProgress(state, 1).ready, true);

  const moneyBefore = state.money;
  const result = completeCurrentStoryChapter(state, updateReputation);
  assert.equal(result.completedChapter?.id, 1);
  assert.equal(result.nextChapter?.id, 2);
  assert.equal(state.story.currentChapter, 2);
  assert.ok(state.story.completedChapters.includes(1));
  assert.equal(state.money, moneyBefore + STORY_CHAPTERS[0].reward.money);
  assert.ok(state.rareTokens >= STORY_CHAPTERS[0].reward.tokens);
});

test('Chapter 2 grocer recharge card quest and Chapter 5 ending choice work once', () => {
  const state = createInitialPersistentState(1000);
  state.money = 500;
  state.story.currentChapter = 2;

  assert.equal(helpGrocerRechargeCard(state), true);
  assert.equal(state.missions.storyFlags.grocerRechargeHelped, true);
  assert.equal(helpGrocerRechargeCard(state), false);

  const claimed = claimMissionReward(state, 'story', 'story_grocer_recharge', updateReputation);
  assert.ok(claimed && claimed.money > 0);
  assert.equal(claimMissionReward(state, 'story', 'story_grocer_recharge', updateReputation), null);

  assert.equal(chooseChapter5Ending(state, 'authentic'), true);
  assert.equal(state.story.endingChoice, 'authentic');
  assert.equal(chooseChapter5Ending(state, 'modern'), false);
});

test('Daily, weekly, and achievement progress tracking, claiming, and new-day rotation', () => {
  const state = createInitialPersistentState(1000);
  assert.deepEqual(state.missions.dailyMissionIds, [
    'daily_tea_20',
    'daily_calm_customer',
    'daily_clean_5',
  ]);

  for (let i = 0; i < 20; i++) {
    recordOrderServedInMissions(state, 'tea', 15, i === 0);
  }
  recordMistakeFixedInMissions(state);
  for (let i = 0; i < 5; i++) {
    recordFloorCleanedInMissions(state);
  }
  recordMenuItemUnlockedInMissions(state);

  assert.ok(countClaimableRewards(state) >= 4);

  const teaClaim = claimMissionReward(state, 'daily', 'daily_tea_20', updateReputation);
  assert.ok(teaClaim && teaClaim.money > 0);
  assert.equal(claimMissionReward(state, 'daily', 'daily_tea_20', updateReputation), null);

  // New day with 5.0 rep increments 5-star days and rotates daily missions
  state.reputation = 5.0;
  state.dayNumber = 2;
  recordNewDayInMissions(state);
  assert.equal(state.missions.weeklyStats.fiveStarDaysThisWeek, 1);
  assert.equal(state.missions.lifetimeStats.totalFiveStarDays, 1);
  assert.equal(state.missions.dailyStats.teaServedToday, 0);
  assert.equal(state.missions.dailyDayNumber, 2);
});

test('Emergency mission lifecycle: spawn, progress completion + claim, and timeout penalty', () => {
  const state = createInitialPersistentState(1000);
  state.missions.emergencyCooldownSeconds = 1;

  // Deterministic rng picks index 0 (ordersDelta emergency)
  const spawned = tickEmergencyMission(state, 2, () => 0.0, 2000, updateReputation);
  assert.ok(spawned.changed);
  assert.ok(spawned.notification);
  assert.ok(state.missions.activeEmergency);

  const target = state.missions.activeEmergency!.target;
  for (let i = 0; i < target; i++) {
    recordOrderServedInMissions(state, 'tea', 10, false);
  }
  assert.equal(state.missions.activeEmergency?.completed, true);

  const reward = claimMissionReward(state, 'emergency', state.missions.activeEmergency!.id, updateReputation);
  assert.ok(reward && reward.money > 0);
  assert.equal(state.missions.activeEmergency, null);

  // Spawn another emergency and let it expire
  state.missions.emergencyCooldownSeconds = 0.5;
  tickEmergencyMission(state, 1, () => 0.3, 3000, updateReputation);
  assert.ok(state.missions.activeEmergency);
  const repBefore = state.reputation;
  const expired = tickEmergencyMission(state, 999, () => 0.3, 4000, updateReputation);
  assert.ok(expired.changed);
  assert.equal(state.missions.activeEmergency, null);
  assert.ok(state.reputation < repBefore);
});

test('Abdelrahman always orders مظبوط and contextual dialogue reacts to live game state', () => {
  // Roll right at the end of cumulative weight where abdelrahman sits
  const picked = pickCustomerProfile(['tea', 'coffee'], () => 0.999, []);
  assert.equal(picked.profile.id, 'abdelrahman');
  assert.equal(picked.requestedVariant, 'مظبوط');

  const complaint = formatCustomerComplaint('abdelrahman', 'مظبوط', 'زيادة', () => 0);
  assert.ok(complaint.includes('مظبوط') || complaint.includes('زيادة'));

  const state = createInitialPersistentState(1000);
  state.weather = 'ramadan_night';
  const ramadanLine = pickContextualDialogue('hajj', state, 0);
  assert.equal(ramadanLine.contextTag, 'جو رمضان');

  state.weather = 'sunny';
  state.reputation = 2.2;
  const lowRepLine = pickContextualDialogue('inspector', state, 0);
  assert.equal(lowRepLine.contextTag, 'تقييم منخفض');

  state.reputation = 4.5;
  state.money = 5000;
  const richLine = pickContextualDialogue('moallem', state, 0);
  assert.equal(richLine.contextTag, 'خزنة عامرة');

  state.money = 100;
  state.timeOfDay = 0.85;
  const nightLine = pickContextualDialogue('sabi', state, 0);
  assert.equal(nightLine.contextTag, 'سهرة الليل');
});
