import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkDailyAdCap,
  compareSemver,
  computeAdAnalytics,
  computeConfigDiffSummary,
  DEFAULT_REMOTE_CONFIG,
  evaluateRemoteConfig,
  isSafeUpdateUrl,
  normalizeRemoteConfig,
  type AdEventDoc,
  type RemoteAppConfig,
} from './remoteConfig';

test('compareSemver compares major, minor, and patch numerically', () => {
  assert.equal(compareSemver('1.0.0', '1.0.0'), 0);
  assert.equal(compareSemver('1.0.0', '1.0.1'), -1);
  assert.equal(compareSemver('1.2.0', '1.10.0'), -1);
  assert.equal(compareSemver('2.0.0', '1.99.99'), 1);
  assert.equal(compareSemver('v1.3.2', '1.3.2'), 0);
});

test('isSafeUpdateUrl permits https and empty strings, rejects javascript and http', () => {
  assert.equal(isSafeUpdateUrl(''), true);
  assert.equal(isSafeUpdateUrl('https://bodaking20.github.io/game/'), true);
  assert.equal(isSafeUpdateUrl('http://example.com'), false);
  assert.equal(isSafeUpdateUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUpdateUrl('data:text/html,hi'), false);
});

test('evaluateRemoteConfig flags forceUpdate when currentVersion < minVersion', () => {
  const cfg: RemoteAppConfig = {
    ...DEFAULT_REMOTE_CONFIG,
    minVersion: '1.2.0',
    latestVersion: '1.3.0',
  };
  const res = evaluateRemoteConfig(cfg, '1.1.9', []);
  assert.equal(res.forceUpdate, true);
  assert.equal(res.optionalUpdate, false);
});

test('evaluateRemoteConfig flags optionalUpdate when minVersion <= currentVersion < latestVersion', () => {
  const cfg: RemoteAppConfig = {
    ...DEFAULT_REMOTE_CONFIG,
    minVersion: '1.0.0',
    latestVersion: '1.4.0',
  };
  const res = evaluateRemoteConfig(cfg, '1.0.0', []);
  assert.equal(res.forceUpdate, false);
  assert.equal(res.optionalUpdate, true);
});

test('evaluateRemoteConfig shows announcement once per id and respects expiresAt', () => {
  const cfg: RemoteAppConfig = {
    ...DEFAULT_REMOTE_CONFIG,
    announcement: {
      id: 'ramadan_2026',
      title: 'رمضان كريم',
      body: 'تحديث جديد ومكافآت في القهوة!',
      expiresAt: '2026-12-31',
    },
  };
  const beforeExp = Date.parse('2026-12-01T12:00:00Z');
  const afterExp = Date.parse('2027-01-02T12:00:00Z');

  assert.equal(evaluateRemoteConfig(cfg, '1.0.0', [], beforeExp).activeAnnouncement?.id, 'ramadan_2026');
  assert.equal(evaluateRemoteConfig(cfg, '1.0.0', ['ramadan_2026'], beforeExp).activeAnnouncement, null);
  assert.equal(evaluateRemoteConfig(cfg, '1.0.0', [], afterExp).activeAnnouncement, null);
});

test('normalizeRemoteConfig falls back cleanly on malformed inputs and unsafe URLs', () => {
  const normalized = normalizeRemoteConfig({
    latestVersion: 'not-a-semver',
    updateUrl: 'javascript:evil()',
    ads: { enabled: true, dailyCap: 999 },
    maintenance: { enabled: true, message: 'صيانة سريعة' },
  });
  assert.equal(normalized.latestVersion, DEFAULT_REMOTE_CONFIG.latestVersion);
  assert.equal(normalized.updateUrl, '');
  assert.equal(normalized.ads.enabled, true);
  assert.equal(normalized.ads.dailyCap, 30);
  assert.equal(normalized.maintenance.enabled, true);
  assert.equal(normalized.maintenance.message, 'صيانة سريعة');
});

test('checkDailyAdCap stays disabled by default and enforces daily limit when enabled', () => {
  const disabledRes = checkDailyAdCap(0, { enabled: false, dailyCap: 5 });
  assert.equal(disabledRes.allowed, false);
  assert.equal(disabledRes.remainingToday, 0);

  const okRes = checkDailyAdCap(2, { enabled: true, dailyCap: 5 });
  assert.equal(okRes.allowed, true);
  assert.equal(okRes.remainingToday, 3);

  const maxedRes = checkDailyAdCap(5, { enabled: true, dailyCap: 5 });
  assert.equal(maxedRes.allowed, false);
  assert.equal(maxedRes.remainingToday, 0);
});

test('computeConfigDiffSummary produces readable Arabic diff items', () => {
  const next: RemoteAppConfig = {
    ...DEFAULT_REMOTE_CONFIG,
    latestVersion: '1.1.0',
    maintenance: { ...DEFAULT_REMOTE_CONFIG.maintenance, enabled: true },
    ads: { enabled: true, dailyCap: 8 },
    announcement: {
      id: 'event_1',
      title: 'مفاجأة',
      body: 'أهلاً يا معلم',
      expiresAt: '2026-12-31',
    },
  };
  const diff = computeConfigDiffSummary(DEFAULT_REMOTE_CONFIG, next);
  assert.ok(diff.some((d) => d.includes('1.1.0')));
  assert.ok(diff.some((d) => d.includes('تفعيل وضع الصيانة')));
  assert.ok(diff.some((d) => d.includes('تفعيل الإعلانات')));
  assert.ok(diff.some((d) => d.includes('8')));
  assert.ok(diff.some((d) => d.includes('event_1')));
});

test('computeAdAnalytics aggregates opportunities, completions, placements, and eCPM revenue', () => {
  const events: AdEventDoc[] = [
    {
      id: 'e1',
      uid: 'u1',
      type: 'opportunity',
      placement: 'double_offline_earnings',
      adsEnabledAtTime: false,
      appVersion: '1.0.0',
      platform: 'pwa',
      deviceType: 'mobile',
      createdDate: '2026-12-01',
      createdAtMs: 1,
    },
    {
      id: 'e2',
      uid: 'u2',
      type: 'opportunity',
      placement: 'instant_restock',
      adsEnabledAtTime: false,
      appVersion: '1.0.0',
      platform: 'pwa',
      deviceType: 'mobile',
      createdDate: '2026-12-01',
      createdAtMs: 2,
    },
    {
      id: 'e3',
      uid: 'u3',
      type: 'opportunity',
      placement: 'speedup_research',
      adsEnabledAtTime: true,
      appVersion: '1.0.0',
      platform: 'app',
      deviceType: 'mobile',
      createdDate: '2026-12-02',
      createdAtMs: 3,
    },
    {
      id: 'e4',
      uid: 'u3',
      type: 'rewarded_complete',
      placement: 'speedup_research',
      adsEnabledAtTime: true,
      appVersion: '1.0.0',
      platform: 'app',
      deviceType: 'mobile',
      createdDate: '2026-12-02',
      createdAtMs: 4,
    },
    // Out of range event
    {
      id: 'e5',
      uid: 'u4',
      type: 'opportunity',
      placement: 'instant_restock',
      adsEnabledAtTime: false,
      appVersion: '1.0.0',
      platform: 'web',
      deviceType: 'desktop',
      createdDate: '2026-11-01',
      createdAtMs: 5,
    },
  ];

  // With 1000x scaled opportunities check or direct check:
  // 3 opportunities in Dec 1-2, 100% optIn, $10 eCPM => (3 / 1000) * 10 = $0.03
  const summary = computeAdAnalytics(
    events,
    { fromDate: '2026-12-01', toDate: '2026-12-04' },
    10,
    100,
    50
  );

  assert.equal(summary.totalOpportunities, 3);
  assert.equal(summary.totalCompletions, 1);
  assert.equal(summary.actualOptInRatePercent, 33);
  assert.equal(summary.estimatedImpressionsFromOpportunities, 3);
  assert.equal(summary.estimatedRevenueFromOpportunitiesUsd, 0.03);
  assert.equal(summary.estimatedRevenueFromCompletionsUsd, 0.01);
  assert.equal(summary.activeDaysCount, 2);
  // Daily avg impressions = 1.5/day => 45/month => (45/1000)*10 = $0.45 => 23 EGP
  assert.equal(summary.estimatedMonthlyUsd, 0.45);
  assert.equal(summary.estimatedMonthlyEgp, 23);

  const research = summary.byPlacement.find((p) => p.placement === 'speedup_research');
  assert.equal(research?.opportunities, 1);
  assert.equal(research?.completions, 1);
  assert.equal(research?.optInRatePercent, 100);
});
