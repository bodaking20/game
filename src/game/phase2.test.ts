import test from 'node:test';
import assert from 'node:assert/strict';
import dialoguesData from '../data/dialogues.json';
import {
  calculateShopMood,
  createInitialPersistentState,
  getTotalDailyWages,
  updateReputation,
} from './economy';
import { migrateGameState } from './persistence';
import {
  BONUS_BOOST_COST,
  canUnlockRooftopLounge,
  clearStaffStrikesOnWagePay,
  evaluatePrestigeEligibility,
  getMaxTablesForBranch,
  getPrestigeEarningsMultiplier,
  getPrestigeSpeedMultiplier,
  getSeasonConfig,
  getShishaUnlockCheck,
  getStaffEffectiveSpeedMultiplier,
  getStrikingStaffRoles,
  giveStaffBonusBoost,
  giveStaffTeaBreak,
  interactWithStreetPet,
  performPrestigeReset,
  PET_REWARDS,
  pickSeasonForDay,
  ROOFTOP_CONFIG,
  SEASONS_LIST,
  setStaffWageBonusLevel,
  SHISHA_STAGES,
  STAFF_TRAITS,
  TEA_BREAK_COST,
  tickPetCooldowns,
  tickStaffVitality,
  unlockRooftopLounge,
  WAGE_BONUS_TIERS,
} from './phase2';

test('Phase 2 JSON data integrity: 6 seasons, 5 staff traits, 3 shisha stages, 10 voiced dialogue characters', () => {
  assert.equal(SEASONS_LIST.length, 6);
  assert.equal(Object.keys(STAFF_TRAITS).length, 5);
  assert.equal(WAGE_BONUS_TIERS.length, 3);
  assert.equal(SHISHA_STAGES.length, 3);

  const chars = Object.keys(dialoguesData.characters);
  assert.equal(chars.length, 10);
  for (const id of ['kiosk', 'hassan', 'sheikh']) {
    const entry = dialoguesData.characters[id as keyof typeof dialoguesData.characters];
    assert.ok(entry, `Missing dialogue character ${id}`);
    assert.ok(entry.lines.length >= 10, `Expected 10+ lines for ${id}`);
  }
});

test('Staff vitality drains when busy, strikes on overdue wages, and clears via wage pay or bonus boost', () => {
  const state = createInitialPersistentState(1000);
  const startEnergy = state.staffProfiles.barista.energy;

  tickStaffVitality(state, 20, { barista: true });
  assert.ok(state.staffProfiles.barista.energy < startEnergy, 'Busy barista should lose energy');

  // Tea break restores energy & mood and deducts cost
  const moneyBefore = state.money;
  const energyBeforeTea = state.staffProfiles.barista.energy;
  assert.equal(giveStaffTeaBreak(state, 'barista'), true);
  assert.equal(state.money, moneyBefore - TEA_BREAK_COST);
  assert.ok(state.staffProfiles.barista.energy > energyBeforeTea);

  // Overdue wages for 2 days trigger strike for non-loyal staff
  state.unpaidWages = 150;
  state.daysSinceLastWagePaid = 2;
  tickStaffVitality(state, 5, { barista: false, sabi: false });
  const strikers = getStrikingStaffRoles(state);
  assert.ok(strikers.includes('barista'), 'Barista should go on strike after 2 overdue days');
  assert.ok(
    getStaffEffectiveSpeedMultiplier(state, 'barista') < 0.5,
    'Striking staff speed should drop sharply'
  );

  // Bonus boost lifts individual strike
  state.money = 500;
  assert.equal(giveStaffBonusBoost(state, 'barista'), true);
  assert.equal(state.staffProfiles.barista.onStrike, false);
  assert.equal(state.money, 500 - BONUS_BOOST_COST);

  // Wage pay clears all remaining strikes
  state.staffProfiles.sabi.onStrike = true;
  clearStaffStrikesOnWagePay(state);
  assert.equal(getStrikingStaffRoles(state).length, 0);
});

test('Staff 3-tier wage bonus raises daily wage and speeds up staff', () => {
  const state = createInitialPersistentState(1000);
  const baseWage = getTotalDailyWages(state.staffLevels, state.staffProfiles);
  const baseSpeed = getStaffEffectiveSpeedMultiplier(state, 'barista');

  assert.equal(setStaffWageBonusLevel(state, 'barista', 2), true);
  const raisedWage = getTotalDailyWages(state.staffLevels, state.staffProfiles);
  const raisedSpeed = getStaffEffectiveSpeedMultiplier(state, 'barista');

  assert.ok(raisedWage > baseWage, 'Higher wage bonus tier must increase daily wage');
  assert.ok(raisedSpeed > baseSpeed, 'Higher wage bonus tier must increase staff speed');
});

test('Shisha 3-stage progression enforces shisha master level, prior stage, and reputation', () => {
  const state = createInitialPersistentState(1000);
  state.reputation = 3.2;

  // No shisha master yet
  assert.equal(getShishaUnlockCheck(state, 'shisha_regular').allowed, false);

  // Hire level 1 shisha master
  state.staffLevels.shisha_master = 1;
  assert.equal(getShishaUnlockCheck(state, 'shisha_regular').allowed, true);
  // Fruit shisha requires regular shisha unlocked first
  assert.equal(getShishaUnlockCheck(state, 'shisha_fruit').allowed, false);

  state.unlockedMenuItems.shisha_regular = true;
  // Still needs rep >= 3.7 and shisha master level 2
  assert.equal(getShishaUnlockCheck(state, 'shisha_fruit').allowed, false);

  state.staffLevels.shisha_master = 2;
  state.reputation = 3.8;
  assert.equal(getShishaUnlockCheck(state, 'shisha_fruit').allowed, true);
  assert.equal(getShishaUnlockCheck(state, 'shisha_vip').allowed, false);

  state.unlockedMenuItems.shisha_fruit = true;
  state.staffLevels.shisha_master = 3;
  state.reputation = 4.4;
  assert.equal(getShishaUnlockCheck(state, 'shisha_vip').allowed, true);
});

test('Rooftop Lounge requires sidewalk permit, reputation, and cash, and increases max tables from 8 to 11', () => {
  const state = createInitialPersistentState(1000);
  const branch = state.branches.imbaba;
  assert.equal(getMaxTablesForBranch(branch), 8);
  assert.equal(canUnlockRooftopLounge(state).canUnlock, false);

  branch.hasSidewalkPermit = true;
  state.reputation = ROOFTOP_CONFIG.minReputation;
  state.money = ROOFTOP_CONFIG.unlockCost + 100;
  assert.equal(canUnlockRooftopLounge(state).canUnlock, true);

  const moodBefore = calculateShopMood(state);
  assert.equal(unlockRooftopLounge(state), true);
  assert.equal(state.branches.imbaba.hasRooftopLounge, true);
  assert.equal(state.money, 100);
  assert.equal(getMaxTablesForBranch(state.branches.imbaba), 11);
  assert.ok(calculateShopMood(state) >= moodBefore);
});

test('Egyptian seasons cycle every 2 days and modify shop mood and config cleanly', () => {
  assert.equal(pickSeasonForDay(1), 'ordinary');
  assert.equal(pickSeasonForDay(2), 'ordinary');
  assert.equal(pickSeasonForDay(3), 'ramadan');
  assert.equal(pickSeasonForDay(5), 'ahly_match');
  assert.equal(pickSeasonForDay(7), 'thanawya');
  assert.equal(pickSeasonForDay(9), 'sham_el_nessim');
  assert.equal(pickSeasonForDay(11), 'moulid');
  assert.equal(pickSeasonForDay(13), 'ordinary');

  const ramadan = getSeasonConfig('ramadan');
  assert.ok(ramadan.trafficMultiplier > 1.2);
  assert.ok(ramadan.tipMultiplier > 1.2);
});

test('Street cat & rooftop birds grant cash + reputation and respect cooldowns', () => {
  const state = createInitialPersistentState(1000);
  const startMoney = state.money;
  const startRep = state.reputation;

  const catRes = interactWithStreetPet(state, 'cat', updateReputation, () => 0);
  assert.ok(catRes);
  assert.equal(catRes.money, PET_REWARDS.cat.baseMoney);
  assert.equal(state.money, startMoney + catRes.money);
  assert.ok(state.reputation > startRep);
  assert.equal(state.pets.catFedCount, 1);

  // Immediately clicking again should be blocked by cooldown
  assert.equal(interactWithStreetPet(state, 'cat', updateReputation), null);

  // Ticking past cooldown unlocks it again
  tickPetCooldowns(state, PET_REWARDS.cat.cooldownSeconds + 1);
  const catRes2 = interactWithStreetPet(state, 'cat', updateReputation, () => 0);
  assert.ok(catRes2);
  assert.equal(state.pets.catFedCount, 2);

  const birdsRes = interactWithStreetPet(state, 'birds', updateReputation, () => 0);
  assert.ok(birdsRes);
  assert.equal(state.pets.birdsFedCount, 1);
});

test('Prestige resets run progress, keeps story/achievements/tokens, and grants permanent bonuses', () => {
  const state = createInitialPersistentState(1000);
  assert.equal(evaluatePrestigeEligibility(state).ready, false);
  assert.equal(performPrestigeReset(state, 2000), null);

  state.totalEarned = 4000;
  state.money = 1200;
  state.rareTokens = 10;
  state.story.completedChapters = [1];
  state.missions.claimedAchievementIds = ['ach_100_orders'];
  state.branches.imbaba.tablesOwned = 7;
  state.branches.imbaba.hasRooftopLounge = true;
  state.ownedCars = ['fiat_128'];
  state.activeCar = 'fiat_128';

  const check = evaluatePrestigeEligibility(state);
  assert.equal(check.ready, true);

  const res = performPrestigeReset(state, 3000);
  assert.ok(res);
  assert.equal(res.newLevel, 1);
  assert.equal(state.prestige.level, 1);
  assert.equal(state.prestige.totalPrestiges, 1);
  assert.equal(state.prestige.lifetimeAllTimeEarned, 4000);
  assert.equal(state.totalEarned, 0);
  assert.equal(state.branches.imbaba.tablesOwned, 3);
  assert.equal(state.branches.imbaba.hasRooftopLounge, false);
  assert.equal(state.ownedCars.length, 0);
  // Preserved across prestige
  assert.deepEqual(state.story.completedChapters, [1]);
  assert.deepEqual(state.missions.claimedAchievementIds, ['ach_100_orders']);
  assert.equal(state.rareTokens, 10 + res.rewardTokens);
  assert.ok(getPrestigeEarningsMultiplier(state.prestige) > 1.2);
  assert.ok(getPrestigeSpeedMultiplier(state.prestige) > 1.05);
});

test('Save migration upgrades legacy v1/v2 saves to v3 without losing cash, branches, or story progress', () => {
  const legacyV2 = {
    version: 2,
    money: 980,
    reputation: 4.1,
    dayNumber: 6,
    activeBranch: 'downtown' as const,
    branches: {
      imbaba: {
        unlocked: true,
        tablesOwned: 6,
        hasSidewalkPermit: true,
        nasbaUpgradeLevel: 2,
        cleanliness: 91,
      },
      downtown: {
        unlocked: true,
        tablesOwned: 5,
        hasSidewalkPermit: false,
        nasbaUpgradeLevel: 1,
        cleanliness: 88,
      },
    },
    story: {
      currentChapter: 2,
      completedChapters: [1],
      seenIntros: [1],
      debtRemaining: 0,
      endingChoice: null,
    },
  };

  const migrated = migrateGameState(legacyV2 as unknown as Partial<ReturnType<typeof createInitialPersistentState>>, 5000);
  assert.ok(migrated.version >= 3);
  assert.equal(migrated.money, 980);
  assert.equal(migrated.activeBranch, 'downtown');
  assert.equal(migrated.branches.imbaba.tablesOwned, 6);
  assert.equal(migrated.branches.imbaba.hasRooftopLounge, false);
  assert.equal(migrated.story.currentChapter, 2);
  assert.ok(migrated.staffProfiles.barista.trait);
  assert.equal(migrated.season, 'ordinary');
  assert.equal(migrated.prestige.level, 0);
  assert.equal(migrated.pets.catCooldown, 0);
});
