import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState } from './economy';
import { exportSaveToText, importSaveFromText, migrateGameState } from './persistence';
import { STORY_DEBT_TOTAL } from './storyMissions';

test('migrateGameState preserves all legacy v1 fields while adding v2 story, missions, and rareTokens', () => {
  const legacyV1Save = {
    version: 1,
    money: 12345,
    totalEarned: 54321,
    totalServed: 188,
    reputation: 4.8,
    dayNumber: 9,
    timeOfDay: 0.42,
    activeBranch: 'downtown' as const,
    branches: {
      bulaq: {
        unlocked: true,
        tablesOwned: 6,
        chairsUpgradeLevel: 2,
        nasbaUpgradeLevel: 3,
        shishaUpgradeLevel: 2,
        decorLevel: 2,
        hasSidewalkPermit: true,
        cleanliness: 94,
      },
      downtown: {
        unlocked: true,
        tablesOwned: 4,
        chairsUpgradeLevel: 1,
        nasbaUpgradeLevel: 1,
        shishaUpgradeLevel: 0,
        decorLevel: 1,
        hasSidewalkPermit: false,
        cleanliness: 82,
      },
    },
    ownedCars: ['fiat128', 'verna'],
    staffLevels: {
      moallem: 3,
      sabi: 4,
      barista: 2,
      shisha_master: 1,
      floor_keeper: 2,
    },
    displayMode: 'mobile' as const,
    muted: true,
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(legacyV1Save as any, 999999);

  assert.equal(migrated.version, 13);
  assert.equal(migrated.money, 12345);
  assert.equal(migrated.totalServed, 188);
  assert.equal(migrated.reputation, 4.8);
  assert.equal(migrated.dayNumber, 9);
  assert.equal(migrated.activeBranch, 'downtown');
  assert.equal(migrated.branches.downtown.unlocked, true);
  assert.equal(migrated.branches.bulaq.nasbaUpgradeLevel, 3);
  assert.deepEqual(migrated.ownedCars, ['fiat128', 'verna']);
  assert.equal(migrated.staffLevels.sabi, 4);
  assert.equal(migrated.displayMode, 'mobile');
  assert.equal(migrated.muted, true);

  // New v2–v9 structures initialized cleanly
  assert.equal(migrated.rareTokens, 0);
  assert.equal(migrated.story.currentChapter, 1);
  assert.equal(migrated.story.debtRemaining, STORY_DEBT_TOTAL);
  assert.equal(migrated.missions.dailyDayNumber, 9);
  assert.equal(migrated.missions.weeklyWeekNumber, 2);
  assert.equal(migrated.missions.dailyMissionIds.length, 3);
  assert.equal(migrated.missions.storyFlags.grocerRechargeHelped, false);
  assert.equal(migrated.season, 'ordinary');
  assert.equal(migrated.prestige.level, 0);
  assert.equal(migrated.branches.downtown.hasRooftopLounge, false);
  assert.equal(migrated.branches.downtown.hasTv, false);
  assert.deepEqual(migrated.celebrities.visitsById, {});
  assert.deepEqual(migrated.celebrities.autographs, []);
  assert.equal(migrated.derbyMatch.active, false);
  assert.equal(migrated.adState.totalAdsWatched, 0);
  assert.equal(migrated.economicEvents.neighborhoodRelation, 60);
  assert.equal(migrated.economicEvents.activeEventId, null);
  assert.deepEqual(migrated.economicEvents.activeEffects, []);
  assert.deepEqual(migrated.economicEvents.history, []);
  assert.deepEqual(migrated.antiques.unlockedById, {});
  assert.equal(migrated.antiques.shards, 0);
  assert.equal(migrated.antiques.cratesOpened, 0);
  // Retroactive Moallem XP granted from 188 totalServed orders
  assert.ok(migrated.talents.level > 1);
  assert.ok(migrated.talents.totalXp >= 188 * 12);
  assert.deepEqual(migrated.talents.ranksById, {});
  assert.equal(migrated.talents.respecCount, 0);
  // v8 Season Pass defaults
  assert.equal(migrated.seasonPass.themeId, 'ramadan_nights');
  assert.equal(migrated.seasonPass.points, 0);
  assert.equal(migrated.seasonPass.premiumUnlocked, false);
  assert.deepEqual(migrated.seasonPass.unlockedDecorIds, []);
  assert.deepEqual(migrated.seasonPass.unlockedExclusiveGuestIds, []);
  // v9 Neighborhood Board defaults
  assert.equal(migrated.neighborhoodBoard.orders.length, 3);
  assert.equal(migrated.neighborhoodBoard.streak, 0);
  assert.equal(migrated.neighborhoodBoard.deliveryScore, 0);
  assert.equal(migrated.neighborhoodBoard.activeContract, null);
  // v10 Secret Kitchen defaults
  assert.equal(migrated.secretKitchen.totalStars, 0);
  assert.equal(migrated.secretKitchen.totalRuns, 0);
  assert.equal(migrated.secretKitchen.pendingSummary, null);
});

test('migrateGameState backfills existing v5 celebrity autographs into v6 antiques album', () => {
  const v5Save = {
    version: 5,
    money: 5000,
    celebrities: {
      visitsById: { football_red_striker: 2, singer_golden_era: 1 },
      autographs: [
        {
          guestId: 'football_red_striker',
          guestTitle: 'الهداف الأحمر',
          artifactName: 'كرة ماتش موقعة',
          quote: 'أحلى شاي!',
          collectedAt: 123456,
        },
        {
          guestId: 'singer_golden_era',
          guestTitle: 'مطربة الزمن الجميل',
          artifactName: 'منديل حرير',
          quote: 'طرب أصيل',
          collectedAt: 123789,
        },
      ],
      activeVisit: null,
      nextVisitCooldownSeconds: 80,
      activeBoost: null,
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(v5Save as any, 999999);
  assert.equal(migrated.version, 12);
  assert.equal(migrated.antiques.unlockedById['auto_red_striker_ball']?.count, 1);
  assert.equal(migrated.antiques.unlockedById['auto_tarab_handkerchief']?.count, 1);
});

test('migrateGameState preserves v7 talent ranks and respecCount', () => {
  const v7Save = {
    version: 7,
    money: 3200,
    talents: {
      level: 8,
      xp: 95,
      totalXp: 2100,
      ranksById: { srv_fast_hands: 3, com_golden_margin: 2 },
      respecCount: 1,
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(v7Save as any, 999999);
  assert.equal(migrated.version, 12);
  assert.equal(migrated.talents.level, 8);
  assert.equal(migrated.talents.xp, 95);
  assert.equal(migrated.talents.totalXp, 2100);
  assert.deepEqual(migrated.talents.ranksById, { srv_fast_hands: 3, com_golden_margin: 2 });
  assert.equal(migrated.talents.respecCount, 1);
  assert.equal(migrated.seasonPass.themeId, 'ramadan_nights');
});

test('migrateGameState preserves v8 seasonPass progress, premium status, and permanent exclusives', () => {
  const v8Save = {
    version: 8,
    money: 8500,
    dayNumber: 14,
    rareTokens: 32,
    seasonPass: {
      themeId: 'football_fever' as const,
      seasonCycleNumber: 2,
      startDay: 5,
      points: 650,
      premiumUnlocked: true,
      claimedFreeTiers: [1, 2, 3],
      claimedPremiumTiers: [1, 2],
      dailyResetDay: 14,
      weeklyResetWeek: 2,
      claimedDailyQuestIds: ['sp_d_orders'],
      claimedWeeklyQuestIds: [],
      dailyProgress: { ordersToday: 11, hotDrinksToday: 6, moneyToday: 380 },
      weeklyProgress: { ordersWeek: 44, moneyWeek: 2100, mistakesWeek: 2 },
      doublePointsRemainingSeconds: 420,
      unlockedDecorIds: ['decor_ramadan_khayamiya'],
      equippedDecorId: 'decor_ramadan_khayamiya',
      unlockedExclusiveGuestIds: ['season_guest_hakawati'],
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(v8Save as any, 999999);
  assert.equal(migrated.version, 12);
  assert.equal(migrated.seasonPass.themeId, 'football_fever');
  assert.equal(migrated.seasonPass.seasonCycleNumber, 2);
  assert.equal(migrated.seasonPass.points, 650);
  assert.equal(migrated.seasonPass.premiumUnlocked, true);
  assert.deepEqual(migrated.seasonPass.claimedFreeTiers, [1, 2, 3]);
  assert.deepEqual(migrated.seasonPass.claimedPremiumTiers, [1, 2]);
  assert.deepEqual(migrated.seasonPass.unlockedDecorIds, ['decor_ramadan_khayamiya']);
  assert.equal(migrated.seasonPass.equippedDecorId, 'decor_ramadan_khayamiya');
  assert.deepEqual(migrated.seasonPass.unlockedExclusiveGuestIds, ['season_guest_hakawati']);
  assert.equal(migrated.neighborhoodBoard.orders.length, 3);
});

test('migrateGameState preserves v9 neighborhoodBoard streak, deliveryScore, and activeContract', () => {
  const v9Save = {
    version: 9,
    money: 9200,
    dayNumber: 12,
    neighborhoodBoard: {
      orders: [],
      refillCooldownSeconds: 0,
      streak: 4,
      totalDelivered: 19,
      totalContractsCompleted: 2,
      deliveryScore: 34,
      activeContract: {
        contractId: 'contract_morning_offices',
        startedWeek: 2,
        progress: 18,
        target: 24,
        claimed: false,
      },
      completedContractWeeks: [1],
      nextOrderSeq: 22,
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(v9Save as any, 999999);
  assert.equal(migrated.version, 12);
  assert.equal(migrated.neighborhoodBoard.streak, 4);
  assert.equal(migrated.neighborhoodBoard.totalDelivered, 19);
  assert.equal(migrated.neighborhoodBoard.deliveryScore, 34);
  assert.equal(migrated.neighborhoodBoard.activeContract?.contractId, 'contract_morning_offices');
  assert.equal(migrated.neighborhoodBoard.activeContract?.progress, 18);
  assert.equal(migrated.neighborhoodBoard.orders.length, 3);
  assert.equal(migrated.secretKitchen.totalStars, 0);
});

test('migrateGameState preserves v10 secretKitchen stars, best scores, and pendingSummary', () => {
  const v10Save = {
    version: 10,
    money: 11200,
    dayNumber: 15,
    secretKitchen: {
      totalRuns: 4,
      totalServedInRush: 42,
      totalStars: 9,
      bestScoreByChallenge: { afternoon_rush: 1850, evening_rush: 2400 },
      bestStarsByChallenge: { afternoon_rush: 3, evening_rush: 2 },
      highCombo: 7,
      cooldownSeconds: 30,
      runsToday: 1,
      lastRunDay: 15,
      pendingSummary: null,
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(v10Save as any, 999999);
  assert.equal(migrated.version, 12);
  assert.equal(migrated.secretKitchen.totalRuns, 4);
  assert.equal(migrated.secretKitchen.totalServedInRush, 42);
  assert.equal(migrated.secretKitchen.totalStars, 9);
  assert.equal(migrated.secretKitchen.bestScoreByChallenge.evening_rush, 2400);
  assert.equal(migrated.secretKitchen.bestStarsByChallenge.afternoon_rush, 3);
  assert.equal(migrated.secretKitchen.highCombo, 7);
});

test('migrateGameState handles corrupt or null payloads safely', () => {
  const safe = migrateGameState(null, 5000);
  assert.equal(safe.version, 12);
  assert.equal(safe.story.currentChapter, 1);
  assert.equal(safe.missions.dailyMissionIds.length, 3);
  assert.equal(safe.adState.totalAdsWatched, 0);
  assert.equal(safe.economicEvents.neighborhoodRelation, 60);
  assert.equal(safe.antiques.shards, 0);
  assert.equal(safe.talents.level, 1);
  assert.deepEqual(safe.talents.ranksById, {});
  assert.equal(safe.seasonPass.themeId, 'ramadan_nights');
  assert.equal(safe.seasonPass.points, 0);
  assert.equal(safe.neighborhoodBoard.orders.length, 3);
  assert.equal(safe.neighborhoodBoard.deliveryScore, 0);
  assert.equal(safe.secretKitchen.totalStars, 0);
  assert.equal(safe.secretKitchen.pendingSummary, null);
  assert.equal(safe.graphicsQuality, 'high');
  assert.ok(safe.buildMode.layoutsByBranch.imbaba.items.length >= 3);
  assert.equal(safe.storyboard.readingSpeed, 'normal');
  assert.equal(safe.tutorial.completed, false);
  assert.equal(safe.reports.currentDay.dayNumber, 1);
});

test('migrateGameState v10->v11 preserves veteran progress, backfills buildMode layouts, and marks veteran tutorial completed', () => {
  const v10Veteran = {
    version: 10,
    money: 4500,
    totalServed: 45,
    dayNumber: 6,
    activeBranch: 'imbaba' as const,
    branches: {
      imbaba: {
        unlocked: true,
        tablesOwned: 5,
        chairsUpgradeLevel: 2,
        nasbaUpgradeLevel: 2,
        shishaUpgradeLevel: 1,
        decorLevel: 1,
        hasSidewalkPermit: false,
        hasRooftopLounge: false,
        hasTv: true,
        cleanliness: 90,
      },
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(v10Veteran as any, 999999);
  assert.equal(migrated.version, 12);
  assert.equal(migrated.money, 4500);
  assert.equal(migrated.branches.imbaba.tablesOwned, 5);
  assert.equal(migrated.buildMode.layoutsByBranch.imbaba.items.length, 5);
  assert.equal(migrated.tutorial.completed, true);
  assert.equal(migrated.reports.currentDay.dayNumber, 6);
  assert.equal(migrated.graphicsQuality, 'high');
});

test('migrateGameState v11->v12 preserves Wave 1 data and initializes Wave 2 inventory, research, and specializations', () => {
  const v11Save = {
    version: 11,
    money: 6200,
    totalServed: 85,
    dayNumber: 10,
    activeBranch: 'imbaba' as const,
    graphicsQuality: 'medium' as const,
    storyboard: {
      seenIds: ['opening'],
      readingSpeed: 'fast' as const,
      autoAdvance: false,
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(v11Save as any, 999999);
  assert.equal(migrated.version, 12);
  assert.equal(migrated.money, 6200);
  assert.equal(migrated.graphicsQuality, 'medium');
  assert.equal(migrated.storyboard.readingSpeed, 'fast');
  // Wave 2 cleanly initialized
  assert.equal(migrated.inventory.activeSupplier, 'standard');
  assert.ok(migrated.inventory.stock.tea_leaves > 0);
  assert.deepEqual(migrated.research.completedIds, []);
  assert.equal(migrated.research.activeJob, null);
  assert.equal(migrated.specializations.byBranch.imbaba.specializationId, 'classic');
});

test('exportSaveToText and importSaveFromText roundtrip full state and reject malformed payloads', () => {
  const state = createInitialPersistentState(1000);
  state.money = 7777;
  state.graphicsQuality = 'low';
  state.buildMode.layoutsByBranch.imbaba.floorThemeId = 'emerald_tiles';
  state.storyboard.readingSpeed = 'fast';
  state.inventory.activeSupplier = 'premium';
  state.research.completedIds = ['k_tea_blend'];
  state.research.totalCompleted = 1;
  state.specializations.byBranch.imbaba.specializationId = 'touristic';

  const encoded = exportSaveToText(state);
  assert.ok(encoded.startsWith('QAHWA_SAVE_V1:'));

  const imported = importSaveFromText(encoded, 2000);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.state.version, 12);
    assert.equal(imported.state.money, 7777);
    assert.equal(imported.state.graphicsQuality, 'low');
    assert.equal(imported.state.buildMode.layoutsByBranch.imbaba.floorThemeId, 'emerald_tiles');
    assert.equal(imported.state.storyboard.readingSpeed, 'fast');
    assert.equal(imported.state.inventory.activeSupplier, 'premium');
    assert.deepEqual(imported.state.research.completedIds, ['k_tea_blend']);
    assert.equal(imported.state.specializations.byBranch.imbaba.specializationId, 'touristic');
  }

  // Raw JSON import also works
  const rawImported = importSaveFromText(JSON.stringify({ version: 10, money: 999, dayNumber: 3 }));
  assert.equal(rawImported.ok, true);
  if (rawImported.ok) {
    assert.equal(rawImported.state.money, 999);
    assert.equal(rawImported.state.version, 12);
  }

  // Invalid / empty strings are rejected cleanly
  assert.equal(importSaveFromText('').ok, false);
  assert.equal(importSaveFromText('not-valid-save-text').ok, false);
  assert.equal(importSaveFromText('QAHWA_SAVE_V1:!!!invalid!!!').ok, false);
  assert.equal(importSaveFromText('{"hello":"world"}').ok, false);
});
