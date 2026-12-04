import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateKey,
  computeFunnelMetrics,
  computeOverviewMetrics,
  computePlayerBreakdown,
  computeQuotaEstimate,
  computeRetentionForDay,
  filterFeedbackByRange,
  groupErrorsByHash,
  hashErrorSignature,
  mergeFunnelMilestones,
  pruneActiveDays,
  type ErrorEventDoc,
  type FeedbackItemDoc,
  type PlayerTelemetryDoc,
} from './metrics';

function makeUser(overrides: Partial<PlayerTelemetryDoc> & { uid: string }): PlayerTelemetryDoc {
  return {
    firstSeenDate: '2026-11-20',
    lastSeenDate: '2026-11-20',
    sessionsCount: 1,
    totalPlaySeconds: 300,
    activeDays: ['2026-11-20'],
    furthestChapter: 1,
    playerLevel: 1,
    appVersion: '1.0.0',
    platform: 'pwa',
    deviceType: 'mobile',
    language: 'ar',
    timezone: 'Africa/Cairo',
    funnel: {},
    ...overrides,
  };
}

test('pruneActiveDays keeps unique sorted days capped at 60', () => {
  const days: string[] = [];
  for (let i = 0; i < 75; i++) {
    days.push(addDaysToDateKey('2026-09-01', i));
  }
  const pruned = pruneActiveDays(days, '2026-11-20', 60);
  assert.equal(pruned.length, 60);
  assert.equal(pruned[pruned.length - 1], '2026-11-20');
  assert.equal(new Set(pruned).size, 60);
});

test('mergeFunnelMilestones records first achievement date and never overwrites it', () => {
  const initial = mergeFunnelMilestones({}, { tutorialCompleted: true }, '2026-11-01');
  assert.equal(initial.tutorialCompleted, '2026-11-01');
  const next = mergeFunnelMilestones(
    initial,
    { tutorialCompleted: true, firstUpgrade: true },
    '2026-11-05'
  );
  assert.equal(next.tutorialCompleted, '2026-11-01');
  assert.equal(next.firstUpgrade, '2026-11-05');
});

test('computeOverviewMetrics computes DAU, WAU, MAU, new players, and play time accurately', () => {
  const refDate = '2026-11-30';
  const users: PlayerTelemetryDoc[] = [
    // Active today & 2 days ago (in DAU, WAU, MAU)
    makeUser({
      uid: 'u1',
      firstSeenDate: '2026-11-20',
      lastSeenDate: '2026-11-30',
      activeDays: ['2026-11-20', '2026-11-21', '2026-11-27', '2026-11-30'],
      sessionsCount: 4,
      totalPlaySeconds: 1200,
    }),
    // Active 4 days ago (in WAU, MAU, not DAU)
    makeUser({
      uid: 'u2',
      firstSeenDate: '2026-11-26',
      lastSeenDate: '2026-11-26',
      activeDays: ['2026-11-26'],
      sessionsCount: 2,
      totalPlaySeconds: 600,
    }),
    // Active 20 days ago (in MAU only)
    makeUser({
      uid: 'u3',
      firstSeenDate: '2026-11-10',
      lastSeenDate: '2026-11-10',
      activeDays: ['2026-11-10'],
      sessionsCount: 1,
      totalPlaySeconds: 300,
    }),
    // Active 45 days ago (outside MAU)
    makeUser({
      uid: 'u4',
      firstSeenDate: '2026-10-15',
      lastSeenDate: '2026-10-15',
      activeDays: ['2026-10-15'],
      sessionsCount: 1,
      totalPlaySeconds: 100,
    }),
  ];

  const allRange = { fromDate: '', toDate: '' };
  const metrics = computeOverviewMetrics(users, allRange, refDate, 100);
  assert.equal(metrics.totalPlayers, 100); // respects server count()
  assert.equal(metrics.dau, 1);
  assert.equal(metrics.wau, 2);
  assert.equal(metrics.mau, 3);
  assert.equal(metrics.newPlayers, 4);
  assert.equal(metrics.totalPlaySeconds, 2200);
  assert.equal(metrics.avgSessionSeconds, Math.round(2200 / 8));

  // Date-filtered range (last 7 days: 2026-11-24..2026-11-30)
  const weekMetrics = computeOverviewMetrics(
    users,
    { fromDate: '2026-11-24', toDate: '2026-11-30' },
    refDate
  );
  assert.equal(weekMetrics.newPlayers, 1); // only u2 joined in that week
  assert.equal(weekMetrics.dailySeries.length, 7);
  assert.equal(weekMetrics.dailySeries[weekMetrics.dailySeries.length - 1].activeUsers, 1);
});

test('computeRetentionForDay computes Day 1 and Day 7 retention accurately', () => {
  const refDate = '2026-11-30';
  const users: PlayerTelemetryDoc[] = [
    // Joined Nov 20 -> returned Nov 21 (D1) AND Nov 27 (D7)
    makeUser({
      uid: 'r1',
      firstSeenDate: '2026-11-20',
      activeDays: ['2026-11-20', '2026-11-21', '2026-11-27'],
    }),
    // Joined Nov 20 -> returned Nov 21 (D1), NOT Nov 27
    makeUser({
      uid: 'r2',
      firstSeenDate: '2026-11-20',
      activeDays: ['2026-11-20', '2026-11-21'],
    }),
    // Joined Nov 20 -> never returned
    makeUser({
      uid: 'r3',
      firstSeenDate: '2026-11-20',
      activeDays: ['2026-11-20'],
    }),
    // Joined Nov 30 -> NOT eligible for D1 or D7 yet
    makeUser({
      uid: 'r4',
      firstSeenDate: '2026-11-30',
      activeDays: ['2026-11-30'],
    }),
  ];

  const d1 = computeRetentionForDay(users, 1, refDate);
  assert.equal(d1.eligible, 3);
  assert.equal(d1.retained, 2);
  assert.equal(d1.rate, 66.7);

  const d7 = computeRetentionForDay(users, 7, refDate);
  assert.equal(d7.eligible, 3);
  assert.equal(d7.retained, 1);
  assert.equal(d7.rate, 33.3);
});

test('computeFunnelMetrics calculates conversion rates and biggest drop-off step', () => {
  const users: PlayerTelemetryDoc[] = [
    makeUser({
      uid: 'f1',
      funnel: {
        tutorialCompleted: '2026-11-20',
        firstUpgrade: '2026-11-20',
        firstBranch: '2026-11-22',
        chapter1: '2026-11-21',
      },
    }),
    makeUser({
      uid: 'f2',
      funnel: {
        tutorialCompleted: '2026-11-20',
        firstUpgrade: '2026-11-20',
      },
    }),
    makeUser({
      uid: 'f3',
      funnel: {
        tutorialCompleted: '2026-11-20',
      },
    }),
    makeUser({
      uid: 'f4',
      funnel: {},
    }),
    makeUser({
      uid: 'f5',
      funnel: {},
    }),
  ];

  const funnel = computeFunnelMetrics(users, { fromDate: '', toDate: '' });
  assert.equal(funnel.totalPlayers, 5);
  assert.equal(funnel.steps[0].key, 'entered');
  assert.equal(funnel.steps[0].percentOfTotal, 100);
  // tutorialCompleted: 3/5 = 60%, drop-off from entered = 2
  assert.equal(funnel.steps[1].key, 'tutorialCompleted');
  assert.equal(funnel.steps[1].count, 3);
  assert.equal(funnel.steps[1].percentOfTotal, 60);
  assert.equal(funnel.steps[1].dropOffCount, 2);
  assert.equal(funnel.biggestDropStep?.key, 'tutorialCompleted');
});

test('computePlayerBreakdown respects date filtering across platforms, devices, and versions', () => {
  const users: PlayerTelemetryDoc[] = [
    makeUser({
      uid: 'p1',
      firstSeenDate: '2026-11-28',
      lastSeenDate: '2026-11-28',
      activeDays: ['2026-11-28'],
      platform: 'pwa',
      deviceType: 'mobile',
      appVersion: '1.0.0',
    }),
    makeUser({
      uid: 'p2',
      firstSeenDate: '2026-11-29',
      lastSeenDate: '2026-11-29',
      activeDays: ['2026-11-29'],
      platform: 'app',
      deviceType: 'mobile',
      appVersion: '1.1.0',
    }),
    makeUser({
      uid: 'p3',
      firstSeenDate: '2026-10-01',
      lastSeenDate: '2026-10-01',
      activeDays: ['2026-10-01'],
      platform: 'web',
      deviceType: 'desktop',
      appVersion: '0.9.0',
    }),
  ];

  const breakdown = computePlayerBreakdown(users, {
    fromDate: '2026-11-25',
    toDate: '2026-11-30',
  });
  assert.equal(breakdown.total, 2);
  assert.equal(breakdown.devices[0].key, 'mobile');
  assert.equal(breakdown.devices[0].percent, 100);
  assert.equal(breakdown.platforms.length, 2);
  assert.equal(breakdown.versions.length, 2);
});

test('groupErrorsByHash aggregates duplicate errors sorted by frequency and filters by date', () => {
  const h1 = hashErrorSignature('Cannot read property x of undefined', '/assets/app.js', 42);
  const h2 = hashErrorSignature('Network timeout 504', '/assets/app.js', 99);
  assert.equal(
    h1,
    hashErrorSignature('Cannot read property x of undefined', 'https://bodaking20.github.io/assets/app.js', 42)
  );

  const docs: ErrorEventDoc[] = [
    {
      id: 'e1',
      uid: 'u1',
      hash: h1,
      message: 'Cannot read property x of undefined',
      source: '/assets/app.js',
      stack: 'stack1',
      appVersion: '1.0.0',
      platform: 'pwa',
      deviceType: 'mobile',
      resolved: false,
      createdDate: '2026-11-29',
      createdAtMs: 1000,
    },
    {
      id: 'e2',
      uid: 'u2',
      hash: h1,
      message: 'Cannot read property x of undefined',
      source: '/assets/app.js',
      stack: 'stack2',
      appVersion: '1.0.0',
      platform: 'web',
      deviceType: 'desktop',
      resolved: false,
      createdDate: '2026-11-30',
      createdAtMs: 2000,
    },
    {
      id: 'e3',
      uid: 'u3',
      hash: h2,
      message: 'Network timeout 504',
      source: '/assets/app.js',
      stack: 'stack3',
      appVersion: '1.0.0',
      platform: 'app',
      deviceType: 'mobile',
      resolved: true,
      createdDate: '2026-11-10',
      createdAtMs: 500,
    },
  ];

  const allGrouped = groupErrorsByHash(docs);
  assert.equal(allGrouped.length, 2);
  assert.equal(allGrouped[0].hash, h1);
  assert.equal(allGrouped[0].count, 2);
  assert.equal(allGrouped[0].resolved, false);

  const recentGrouped = groupErrorsByHash(docs, {
    fromDate: '2026-11-28',
    toDate: '2026-11-30',
  });
  assert.equal(recentGrouped.length, 1);
  assert.equal(recentGrouped[0].count, 2);
});

test('filterFeedbackByRange filters and sorts newest first, and quota estimate stays bounded', () => {
  const feedback: FeedbackItemDoc[] = [
    {
      id: 'fb1',
      uid: 'u1',
      message: 'لعبة جميلة جداً',
      category: 'suggestion',
      appVersion: '1.0.0',
      platform: 'pwa',
      deviceType: 'mobile',
      furthestChapter: 2,
      playerLevel: 5,
      resolved: false,
      createdDate: '2026-11-28',
      createdAtMs: 1000,
    },
    {
      id: 'fb2',
      uid: 'u2',
      message: 'عايزين صوت شيشة أعلى',
      category: 'suggestion',
      appVersion: '1.0.0',
      platform: 'app',
      deviceType: 'mobile',
      furthestChapter: 3,
      playerLevel: 7,
      resolved: false,
      createdDate: '2026-11-30',
      createdAtMs: 3000,
    },
  ];

  const filtered = filterFeedbackByRange(feedback, {
    fromDate: '2026-11-29',
    toDate: '2026-11-30',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'fb2');

  const quota = computeQuotaEstimate(500, 120);
  assert.equal(quota.dailyReadLimit, 50000);
  assert.equal(quota.readPercentOfDailyLimit, 1);
});
