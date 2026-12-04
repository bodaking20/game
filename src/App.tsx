import { useCallback, useEffect, useRef, useState } from 'react';
import { AdRewardModal } from './components/AdRewardModal';
import { AhwaCanvas } from './components/AhwaCanvas';
import { AntiquesAlbumModal } from './components/AntiquesAlbumModal';
import { BlockUnlockModal } from './components/BlockUnlockModal';
import { BottomDock, type ActivePanel } from './components/BottomDock';
import { BranchesAndCarsModal } from './components/BranchesAndCarsModal';
import { BuildModeBar } from './components/BuildModeBar';
import { CairoMapModal } from './components/CairoMapModal';
import { CelebrityGuestsModal } from './components/CelebrityGuestsModal';
import { CelebrityVisitModal } from './components/CelebrityVisitModal';
import { EconomicEventModal } from './components/EconomicEventModal';
import { EventsLedgerModal } from './components/EventsLedgerModal';
import { ExpansionModal } from './components/ExpansionModal';
import { FinancialReportsModal } from './components/FinancialReportsModal';
import { InventoryModal } from './components/InventoryModal';
import { MenuModal } from './components/MenuModal';
import { NeighborhoodBoardModal } from './components/NeighborhoodBoardModal';
import { NotificationsModal } from './components/NotificationsModal';
import { NpcDialogModal } from './components/NpcDialogModal';
import { OfflineSummaryModal } from './components/OfflineSummaryModal';
import { PauseModal } from './components/PauseModal';
import { AnalyticsConsentModal } from './components/AnalyticsConsentModal';
import { FeedbackModal } from './components/FeedbackModal';
import { OfflineIndicator, PwaUpdateBanner } from './components/PwaManager';
import { RemoteConfigOverlays } from './components/RemoteConfigOverlays';
import {
  gameTelemetry,
  getAnalyticsConsent,
} from './analytics/telemetryService';
import type { AnalyticsConsentStatus, FeedbackCategory } from './analytics/metrics';
import {
  checkDailyAdCap,
  evaluateRemoteConfig,
  type RemoteAppConfig,
  type RewardedAdOpportunityPlacement,
} from './analytics/remoteConfig';
import {
  getDailyAdsWatchedToday,
  getSeenAnnouncementIds,
  markAnnouncementSeen,
  recordDailyAdWatch,
  remoteConfigService,
} from './analytics/remoteConfigService';
import { APP_VERSION } from './firebaseConfig';
import { ResearchModal } from './components/ResearchModal';
import { SeasonPassModal } from './components/SeasonPassModal';
import { SecretKitchenModal } from './components/SecretKitchenModal';
import { SettingsModal } from './components/SettingsModal';
import { StaffModal } from './components/StaffModal';
import { StoryCutsceneModal, type ActiveCutscene } from './components/StoryCutsceneModal';
import { StoryMissionsModal } from './components/StoryMissionsModal';
import { StoryboardGalleryModal, StoryboardModal } from './components/StoryboardModal';
import { TalentTreeModal } from './components/TalentTreeModal';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { FeatureHintToast, TutorialOverlay } from './components/TutorialOverlay';
import { WeatherModal } from './components/WeatherModal';
import { recordAdWatched } from './game/adService';
import {
  claimDailyAntiqueGift,
  craftAntiqueWithShards,
  grantRandomAntiqueBySource,
  openAntiqueCrate,
  type AntiqueGrantResult,
} from './game/antiques';
import { ahwaAudio, clampVolume } from './game/audio';
import {
  answerCelebrityWeirdQuestion,
  buyBranchTv,
  claimDerbyMatchReward,
  collectCelebrityRewardAndFinish,
  getCelebrityById,
  pickNextCelebrityGuest,
  serveCelebritySpecialDrink,
  startCelebrityVisit,
  startDerbyMatch,
  takeCelebritySelfie,
  TV_UPGRADE_CONFIG,
} from './game/celebrities';
import { DISPLAY_MODE_OPTIONS, resolveDisplayLayout } from './game/display';
import {
  clearLastDecisionBanner,
  resolveEconomicEventChoice,
  retryLastEconomicDecision,
  triggerEconomicEvent,
} from './game/economicEvents';
import { WEATHER_CONFIG, WEATHER_CYCLE_SECONDS } from './game/weather';
import {
  BRANCH_CONFIG,
  CAR_CONFIG,
  ECONOMY_CONFIG,
  MENU_CONFIG,
  STAFF_CONFIG,
} from './game/config';
import {
  createInitialPersistentState,
  getNasbaUpgradeCost,
  getNextStaffTier,
  getTableCost,
  updateReputation,
} from './game/economy';
import { applyOfflineReport, calculateOfflineProgress } from './game/offline';
import {
  clearSavedGame,
  exportSaveToText,
  importSaveFromText,
  loadGameState,
  saveGameState,
} from './game/persistence';
import {
  FURNITURE_CATALOG,
  getActiveBranchLayout,
  moveFurnitureItem,
  placeNewFurnitureItem,
  popUndoSnapshot,
  pushUndoSnapshot,
  rotateFurnitureItem,
  sellFurnitureItem,
  setBranchFloorTheme,
  setBranchWallTheme,
  syncBranchTablesWithLayout,
} from './game/buildMode';
import {
  buyMaterialStock,
  createInitialInventoryState,
  getInventoryAlerts,
  getMaterialCapacity,
  RAW_MATERIAL_ORDER,
  RAW_MATERIALS,
  restockAllLowMaterials,
  setActiveSupplier,
  SUPPLIERS,
  upgradeInventoryStorage,
} from './game/inventory';
import { startResearch, tickResearch } from './game/research';
import { recordExpenseInReports } from './game/reports';
import {
  BRANCH_SPECIALIZATIONS,
  switchBranchSpecialization,
} from './game/specializations';
import {
  getChapterStoryboard,
  getStoryboardSequence,
  hasSeenStoryboard,
  markStoryboardSeen,
  type StoryboardSequence,
} from './game/storyboard';
import {
  advanceTutorialStep,
  getCurrentTutorialStep,
  getUnseenFeatureHint,
  isTutorialActive,
  markFeatureHintSeen,
  restartTutorial,
  skipTutorial,
  type FeatureHintDef,
} from './game/tutorial';
import {
  clearStaffStrikesOnWagePay,
  getMaxTablesForBranch,
  getSeasonConfig,
  getShishaUnlockCheck,
  giveStaffBonusBoost,
  giveStaffTeaBreak,
  performPrestigeReset,
  ROOFTOP_CONFIG,
  setStaffWageBonusLevel,
  unlockRooftopLounge,
} from './game/phase2';
import {
  createInitialSimRuntime,
  dispatchSabiToFixMistake,
  interactWithPetInSim,
  type SimRuntime,
} from './game/simulation';
import {
  chooseChapter5Ending,
  claimMissionReward,
  completeCurrentStoryChapter,
  countClaimableRewards,
  getStoryChapter,
  helpGrocerRechargeCard,
  payInheritanceDebt,
  recordMenuItemUnlockedInMissions,
  type StoryChapterData,
} from './game/storyMissions';
import {
  activateSeasonDoublePointsBoost,
  addSeasonPassPoints,
  claimSeasonQuest,
  claimSeasonTierReward,
  equipSeasonDecor,
  getUnlockedExclusiveGuestById,
  rotateToNextSeasonPass,
  SEASON_PASS_MISSION_BONUS,
  unlockSeasonPremiumPass,
} from './game/seasonPass';
import {
  addMoallemXp,
  getTalentBonuses,
  respecTalents,
  TALENT_XP_REWARDS,
  upgradeTalentNode,
} from './game/talents';
import {
  claimSupplyContract,
  completeBoardOrderViaAd,
  countNeighborhoodBoardActionable,
  declineBoardOrder,
  deliverBoardOrder,
  prepareBoardOrderTray,
  startSupplyContract,
} from './game/neighborhoodBoard';
import {
  claimRushHourReward,
  isSecretKitchenReady,
  recordRushHourCompletion,
  type RushHourSession,
} from './game/secretKitchen';
import { getDistrictWorld, unlockWorldBlock } from './game/worldMap';
import type {
  AdPlacementId,
  AntiqueCrateId,
  BranchBuildLayout,
  BranchId,
  BranchSpecializationId,
  CarId,
  CustomerEntity,
  DialogueCharacterId,
  DisplayMode,
  FurnitureKind,
  GameScreenState,
  GraphicsQuality,
  MenuItemId,
  MusicTrackId,
  NeighborhoodBoardOrder,
  NpcId,
  OfflineReport,
  PersistentGameState,
  RawMaterialId,
  SeasonId,
  SeasonPassThemeId,
  StaffRole,
  StoryboardSpeed,
  StoryEndingChoice,
  SupplierTierId,
  WeatherId,
} from './game/types';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const initialLoadRef = useRef<ReturnType<typeof loadGameState> | null>(null);
  if (!initialLoadRef.current) {
    initialLoadRef.current = loadGameState();
  }

  const stateRef = useRef<PersistentGameState>(initialLoadRef.current.state);
  const runtimeRef = useRef<SimRuntime>(createInitialSimRuntime());

  const [screenState, setScreenState] = useState<GameScreenState>(() =>
    shouldAutostart() ? 'playing' : 'title'
  );
  const screenStateRef = useRef<GameScreenState>(screenState);
  screenStateRef.current = screenState;

  const [hudState, setHudState] = useState<PersistentGameState>(() => ({ ...stateRef.current }));
  const [activeCustomers, setActiveCustomers] = useState<number>(0);
  const [mistakeCustomers, setMistakeCustomers] = useState<CustomerEntity[]>([]);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [storyInitialTab, setStoryInitialTab] = useState<
    'story' | 'missions' | 'achievements' | 'prestige'
  >('story');
  const [activeCutscene, setActiveCutscene] = useState<ActiveCutscene | null>(null);
  const [celebrityVisitOpen, setCelebrityVisitOpen] = useState<boolean>(false);
  const [economicEventModalOpen, setEconomicEventModalOpen] = useState<boolean>(false);
  const [lastAntiqueReveal, setLastAntiqueReveal] = useState<AntiqueGrantResult | null>(null);
  const [pendingAdRequest, setPendingAdRequest] = useState<{
    placement: AdPlacementId;
    customRewardDetail?: string;
    seasonQuestTarget?: { kind: 'daily' | 'weekly'; questId: string };
    boardOrderId?: string;
  } | null>(null);
  const [dialogNpcId, setDialogNpcId] = useState<DialogueCharacterId>('hajj');
  const [pendingOfflineReport, setPendingOfflineReport] = useState<OfflineReport | null>(
    () => initialLoadRef.current?.offlineReport ?? null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hasSave, setHasSave] = useState<boolean>(() => initialLoadRef.current?.wasLoadedFromSave ?? false);
  const [viewport, setViewport] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  // Wave 1 state: Build Mode, Storyboard, First-Time Feature Hints
  const [buildModeActive, setBuildModeActive] = useState<boolean>(false);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [placingFurnitureKind, setPlacingFurnitureKind] = useState<FurnitureKind | null>(null);
  const [buildUndoStack, setBuildUndoStack] = useState<BranchBuildLayout[]>([]);
  const [buildErrorHint, setBuildErrorHint] = useState<string | null>(null);
  const [activeStoryboard, setActiveStoryboard] = useState<StoryboardSequence | null>(null);
  const [activeFeatureHint, setActiveFeatureHint] = useState<FeatureHintDef | null>(null);

  // Phase A: Anonymous Analytics Consent & Player Feedback Modal
  const [analyticsConsent, setAnalyticsConsent] = useState<AnalyticsConsentStatus>(() =>
    getAnalyticsConsent()
  );
  const [feedbackModalOpen, setFeedbackModalOpen] = useState<boolean>(false);

  // Phase B: Remote Config & Opt-In Rewarded Ads (disabled by default)
  const [remoteConfig, setRemoteConfig] = useState<RemoteAppConfig>(() =>
    remoteConfigService.getConfig()
  );
  const [seenAnnouncements, setSeenAnnouncements] = useState<string[]>(() =>
    getSeenAnnouncementIds()
  );
  const [optionalUpdateDismissed, setOptionalUpdateDismissed] = useState<boolean>(false);
  const [dailyAdsWatched, setDailyAdsWatched] = useState<number>(() =>
    getDailyAdsWatchedToday()
  );
  const [selectedLockedBlockId, setSelectedLockedBlockId] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const lastHudFingerprintRef = useRef<string>('');

  const displayLayout = resolveDisplayLayout(
    hudState.displayMode ?? 'auto',
    viewport.width,
    viewport.height
  );

  // Track browser viewport resizing & phone orientation changes
  useEffect(() => {
    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Mirror resolved layout mode on document.body for inspection & testing
  useEffect(() => {
    document.body.dataset.layout = displayLayout.effectiveLayout;
    document.body.dataset.displayMode = displayLayout.mode;
  }, [displayLayout.effectiveLayout, displayLayout.mode]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }, []);

  const syncHud = useCallback((force: boolean = false) => {
    const s = stateRef.current;
    const custs = runtimeRef.current.customers;
    const seatedOrWaiting = custs.filter(
      (c) => c.status !== 'leaving_happy' && c.status !== 'leaving_angry'
    );
    const mistakes = custs.filter((c) => c.status === 'mistake');
    const branch = s.branches[s.activeBranch];
    const unread = s.notifications.filter((n) => !n.read).length;

    const fingerprint = [
      Math.round(s.money),
      s.reputation.toFixed(2),
      Math.round(branch.cleanliness),
      branch.tablesOwned,
      branch.hasSidewalkPermit ? 1 : 0,
      branch.hasRooftopLounge ? 1 : 0,
      branch.hasTv ? 1 : 0,
      branch.nasbaUpgradeLevel,
      s.dayNumber,
      s.timeOfDay < 0.32 ? 0 : s.timeOfDay < 0.65 ? 1 : 2,
      s.activeBranch,
      s.activeCar,
      s.unpaidWages,
      s.muted ? 1 : 0,
      s.musicEnabled ? 1 : 0,
      Math.round(s.musicVolume * 100),
      Math.round(s.sfxVolume * 100),
      s.musicTrack,
      s.weather,
      s.weatherAutoCycle ? 1 : 0,
      s.season,
      s.seasonAutoCycle ? 1 : 0,
      s.prestige?.level ?? 0,
      Math.ceil(s.pets?.catCooldown ?? 0),
      Math.ceil(s.pets?.birdsCooldown ?? 0),
      s.displayMode ?? 'auto',
      unread,
      s.notifications.length,
      seatedOrWaiting.length,
      mistakes.map((m) => m.id).join(','),
      s.rareTokens ?? 0,
      s.story.currentChapter,
      s.story.debtRemaining,
      s.story.endingChoice ?? '',
      s.missions.dailyStats.ordersServedToday,
      s.missions.dailyStats.mistakesFixedToday,
      s.missions.dailyStats.floorCleansToday,
      s.missions.claimedDailyIds.length,
      s.missions.claimedWeeklyIds.length,
      s.missions.claimedStoryQuestIds.length,
      s.missions.claimedAchievementIds.length,
      s.missions.storyFlags.grocerRechargeHelped ? 1 : 0,
      s.missions.activeEmergency
        ? `${s.missions.activeEmergency.id}:${s.missions.activeEmergency.progress}:${Math.ceil(s.missions.activeEmergency.remainingSeconds)}:${s.missions.activeEmergency.completed ? 1 : 0}`
        : 'none',
      s.celebrities?.activeVisit
        ? `${s.celebrities.activeVisit.guestId}:${Math.ceil(s.celebrities.activeVisit.remainingSeconds)}:${s.celebrities.activeVisit.servedSpecialDrink ? 1 : 0}:${s.celebrities.activeVisit.answeredQuestion ? 1 : 0}:${s.celebrities.activeVisit.tookSelfie ? 1 : 0}`
        : 'no_celeb',
      s.celebrities?.activeBoost
        ? `${s.celebrities.activeBoost.label}:${Math.ceil(s.celebrities.activeBoost.remainingSeconds)}`
        : 'no_boost',
      s.celebrities?.autographs?.length ?? 0,
      Object.values(s.celebrities?.visitsById ?? {}).reduce((a, b) => a + b, 0),
      s.derbyMatch
        ? `${s.derbyMatch.active ? 1 : 0}:${Math.ceil(s.derbyMatch.remainingSeconds)}:${s.derbyMatch.redOrders}:${s.derbyMatch.whiteOrders}:${s.derbyMatch.rewardClaimed ? 1 : 0}`
        : 'no_derby',
      s.adState?.totalAdsWatched ?? 0,
      s.economicEvents?.neighborhoodRelation ?? 60,
      s.economicEvents?.activeEventId ?? 'no_econ',
      s.economicEvents?.activeEffects?.length ?? 0,
      s.economicEvents?.history?.length ?? 0,
      s.economicEvents?.lastDecision
        ? `${s.economicEvents.lastDecision.eventId}:${s.economicEvents.lastDecision.choiceId}:${s.economicEvents.lastDecision.retried ? 1 : 0}`
        : 'no_last_dec',
      Object.keys(s.antiques?.unlockedById ?? {}).length,
      s.antiques?.shards ?? 0,
      s.antiques?.cratesOpened ?? 0,
      s.antiques?.lastDailyGiftDay ?? 0,
      s.talents?.level ?? 1,
      s.talents?.xp ?? 0,
      s.talents?.respecCount ?? 0,
      JSON.stringify(s.talents?.ranksById ?? {}),
      s.seasonPass?.themeId ?? 'ramadan_nights',
      s.seasonPass?.seasonCycleNumber ?? 1,
      s.seasonPass?.points ?? 0,
      s.seasonPass?.premiumUnlocked ? 1 : 0,
      s.seasonPass?.claimedFreeTiers?.length ?? 0,
      s.seasonPass?.claimedPremiumTiers?.length ?? 0,
      s.seasonPass?.claimedDailyQuestIds?.length ?? 0,
      s.seasonPass?.claimedWeeklyQuestIds?.length ?? 0,
      s.seasonPass?.dailyProgress?.ordersToday ?? 0,
      s.seasonPass?.dailyProgress?.hotDrinksToday ?? 0,
      Math.round(s.seasonPass?.dailyProgress?.moneyToday ?? 0),
      s.seasonPass?.weeklyProgress?.ordersWeek ?? 0,
      Math.round(s.seasonPass?.weeklyProgress?.moneyWeek ?? 0),
      s.seasonPass?.weeklyProgress?.mistakesWeek ?? 0,
      Math.ceil(s.seasonPass?.doublePointsRemainingSeconds ?? 0),
      s.seasonPass?.equippedDecorId ?? '',
      s.seasonPass?.unlockedDecorIds?.length ?? 0,
      s.seasonPass?.unlockedExclusiveGuestIds?.length ?? 0,
      (s.neighborhoodBoard?.orders ?? [])
        .map((o) => `${o.id}:${o.requirements.map((r) => r.progress).join(',')}`)
        .join(';'),
      s.neighborhoodBoard?.streak ?? 0,
      s.neighborhoodBoard?.totalDelivered ?? 0,
      s.neighborhoodBoard?.deliveryScore ?? 0,
      s.neighborhoodBoard?.totalContractsCompleted ?? 0,
      Math.ceil(s.neighborhoodBoard?.refillCooldownSeconds ?? 0),
      s.neighborhoodBoard?.activeContract
        ? `${s.neighborhoodBoard.activeContract.contractId}:${s.neighborhoodBoard.activeContract.progress}:${s.neighborhoodBoard.activeContract.claimed ? 1 : 0}`
        : 'no_contract',
      s.secretKitchen?.totalStars ?? 0,
      s.secretKitchen?.totalRuns ?? 0,
      s.secretKitchen?.runsToday ?? 0,
      Math.ceil(s.secretKitchen?.cooldownSeconds ?? 0),
      s.secretKitchen?.pendingSummary ? `${s.secretKitchen.pendingSummary.stars}:${s.secretKitchen.pendingSummary.score}` : 'no_rush',
      s.graphicsQuality ?? 'high',
      JSON.stringify(s.buildMode?.layoutsByBranch?.[s.activeBranch] ?? null),
      `${s.storyboard?.readingSpeed ?? 'normal'}:${s.storyboard?.autoAdvance ? 1 : 0}:${s.storyboard?.seenSequenceIds?.length ?? 0}`,
      `${s.tutorial?.completed ? 1 : 0}:${s.tutorial?.skipped ? 1 : 0}:${s.tutorial?.currentStepIndex ?? 0}:${s.tutorial?.seenHints?.length ?? 0}`,
      `${Math.round(s.reports?.currentDay?.income ?? 0)}:${Math.round(s.reports?.currentDay?.expenses ?? 0)}:${s.reports?.currentDay?.orders ?? 0}:${s.reports?.dailyHistory?.length ?? 0}`,
      JSON.stringify(s.menuPrices),
      JSON.stringify(s.unlockedMenuItems),
      JSON.stringify(s.staffLevels),
      JSON.stringify(s.staffProfiles),
    ].join('|');

    if (!force && fingerprint === lastHudFingerprintRef.current) {
      return;
    }
    lastHudFingerprintRef.current = fingerprint;

    setHudState({ ...s });
    setActiveCustomers(seatedOrWaiting.length);
    setMistakeCustomers(mistakes);
  }, []);

  // Mirror screen state onto document.body.dataset.state & control continuous music loop
  useEffect(() => {
    document.body.dataset.state = screenState;
    if (screenState === 'playing') {
      ahwaAudio.startBackgroundMusic();
    } else {
      ahwaAudio.stopBackgroundMusic();
    }
    return () => {
      if (screenState === 'playing') {
        ahwaAudio.stopBackgroundMusic();
      }
    };
  }, [screenState]);

  // Sync audio configuration (music enable, track, music volume, sfx volume, mute)
  useEffect(() => {
    ahwaAudio.configure({
      muted: hudState.muted,
      musicEnabled: hudState.musicEnabled,
      musicVolume: hudState.musicVolume,
      sfxVolume: hudState.sfxVolume,
      musicTrack: hudState.musicTrack,
    });
  }, [
    hudState.muted,
    hudState.musicEnabled,
    hudState.musicVolume,
    hudState.sfxVolume,
    hudState.musicTrack,
  ]);

  // Unlock Web Audio seamlessly on first user gesture so looping music starts immediately
  useEffect(() => {
    const unlockAudio = () => {
      ahwaAudio.unlock();
      if (screenStateRef.current === 'playing') {
        ahwaAudio.startBackgroundMusic();
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Periodic auto-save & visibility/unload save
  useEffect(() => {
    const saveNow = () => {
      saveGameState(stateRef.current);
      setHasSave(true);
    };
    const interval = window.setInterval(saveNow, 5000);
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        saveNow();
      }
    };
    window.addEventListener('beforeunload', saveNow);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', saveNow);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  // Phase A: Start anonymous telemetry & error listener lifecycle (quiet no-op if declined/unconfigured)
  useEffect(() => {
    gameTelemetry.start(() => stateRef.current);
    return () => {
      gameTelemetry.stop();
    };
  }, []);

  // Phase B: Remote Config polling on startup & every 10 minutes (quiet no-op if offline/unconfigured)
  useEffect(() => {
    const unsub = remoteConfigService.subscribe((cfg) => {
      setRemoteConfig(cfg);
    });
    remoteConfigService.start();
    return () => {
      unsub();
      remoteConfigService.stop();
    };
  }, []);

  const evaluatedRemoteConfig = evaluateRemoteConfig(
    remoteConfig,
    APP_VERSION,
    seenAnnouncements
  );
  const dailyAdCheck = checkDailyAdCap(dailyAdsWatched, remoteConfig.ads);

  const handleDismissAnnouncement = useCallback((id: string) => {
    setSeenAnnouncements(markAnnouncementSeen(id));
  }, []);

  const handleRetryRemoteConfig = useCallback(async () => {
    const fresh = await remoteConfigService.fetchNow();
    setRemoteConfig(fresh);
  }, []);

  const handleExportSaveForOverlay = useCallback(() => {
    return exportSaveToText(stateRef.current);
  }, []);

  const handleLogAdOpportunity = useCallback((placement: RewardedAdOpportunityPlacement) => {
    void remoteConfigService.logAdEvent('opportunity', placement);
  }, []);

  const handleChangeAnalyticsConsent = useCallback(
    (status: 'accepted' | 'declined') => {
      setAnalyticsConsent(status);
      gameTelemetry.onConsentChanged(status);
      if (status === 'declined') {
        showToast('تم إيقاف الإحصائيات المجهولة — مش هيتبعت أي بيانات.');
      }
    },
    [showToast]
  );

  const handleSubmitPlayerFeedback = useCallback(
    async (message: string, category: FeedbackCategory) => {
      return gameTelemetry.submitFeedback(message, category, stateRef.current);
    },
    []
  );

  const maybeShowFeatureHint = useCallback(
    (featureId: string) => {
      const hint = getUnseenFeatureHint(stateRef.current, featureId);
      if (!hint) return;
      markFeatureHintSeen(stateRef.current, featureId);
      saveGameState(stateRef.current);
      setActiveFeatureHint(hint);
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = window.setTimeout(() => {
        setActiveFeatureHint(null);
      }, 7500);
      syncHud();
    },
    [syncHud]
  );

  const openPanelWithHint = useCallback(
    (panel: ActivePanel) => {
      setActivePanel(panel);
      if (panel) {
        const hintMap: Partial<Record<Exclude<ActivePanel, null>, string>> = {
          menu: 'menu',
          staff: 'staff',
          expansion: 'expansion',
          celebrities: 'celebrities',
          antiques: 'antiques',
          talents: 'talents',
          secret_kitchen: 'secret_kitchen',
          reports: 'reports',
          storyboard_gallery: 'storyboard',
          inventory: 'inventory',
          research: 'research',
          branches: 'specializations',
        };
        const mapped = hintMap[panel];
        if (mapped) {
          maybeShowFeatureHint(mapped);
        }
      }
    },
    [maybeShowFeatureHint]
  );

  const triggerChapterIntroIfUnseen = useCallback((chapterId: number) => {
    const s = stateRef.current;
    if (s.story.seenIntros.includes(chapterId)) return;
    const ch = getStoryChapter(chapterId);
    if (!ch || ch.intro.length === 0) return;
    s.story = {
      ...s.story,
      seenIntros: [...s.story.seenIntros, chapterId],
    };
    const chStoryboard = getChapterStoryboard(chapterId, 'intro');
    if (chStoryboard && !hasSeenStoryboard(s, chStoryboard.id)) {
      markStoryboardSeen(s, chStoryboard.id);
      saveGameState(s);
      setActiveStoryboard(chStoryboard);
      return;
    }
    saveGameState(s);
    setActiveCutscene({
      chapterTitle: ch.title,
      subtitle: ch.subtitle,
      lines: ch.intro,
    });
  }, []);

  const startGame = useCallback(() => {
    ahwaAudio.unlock();
    ahwaAudio.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    setScreenState('playing');
    ahwaAudio.startBackgroundMusic();
    const openingSeq = getStoryboardSequence('opening');
    if (openingSeq && !hasSeenStoryboard(stateRef.current, 'opening')) {
      markStoryboardSeen(stateRef.current, 'opening');
      if (!stateRef.current.story.seenIntros.includes(1)) {
        stateRef.current.story = {
          ...stateRef.current.story,
          seenIntros: [...stateRef.current.story.seenIntros, 1],
        };
      }
      saveGameState(stateRef.current);
      setActiveStoryboard(openingSeq);
    } else {
      triggerChapterIntroIfUnseen(stateRef.current.story.currentChapter);
    }
    syncHud(true);
  }, [syncHud, triggerChapterIntroIfUnseen]);

  const resetAndStart = useCallback(() => {
    ahwaAudio.unlock();
    ahwaAudio.playClick();
    clearSavedGame();
    stateRef.current = createInitialPersistentState(Date.now());
    runtimeRef.current = createInitialSimRuntime();
    setPendingOfflineReport(null);
    setActivePanel(null);
    setActiveCutscene(null);
    setBuildModeActive(false);
    setSelectedFurnitureId(null);
    setPlacingFurnitureKind(null);
    setBuildUndoStack([]);
    setBuildErrorHint(null);
    setActiveFeatureHint(null);
    setCelebrityVisitOpen(false);
    setEconomicEventModalOpen(false);
    setLastAntiqueReveal(null);
    setHasSave(false);
    document.body.dataset.state = 'playing';
    setScreenState('playing');
    ahwaAudio.startBackgroundMusic();
    const openingSeq = getStoryboardSequence('opening');
    if (openingSeq) {
      markStoryboardSeen(stateRef.current, 'opening');
      stateRef.current.story = {
        ...stateRef.current.story,
        seenIntros: [1],
      };
      saveGameState(stateRef.current);
      setActiveStoryboard(openingSeq);
    } else {
      triggerChapterIntroIfUnseen(1);
    }
    syncHud(true);
  }, [syncHud, triggerChapterIntroIfUnseen]);

  const toggleMute = useCallback(() => {
    ahwaAudio.unlock();
    stateRef.current.muted = !stateRef.current.muted;
    ahwaAudio.configure({
      muted: stateRef.current.muted,
      musicEnabled: stateRef.current.musicEnabled,
      musicVolume: stateRef.current.musicVolume,
      sfxVolume: stateRef.current.sfxVolume,
      musicTrack: stateRef.current.musicTrack,
    });
    saveGameState(stateRef.current);
    syncHud(true);
  }, [syncHud]);

  const handleToggleMusic = useCallback(() => {
    ahwaAudio.unlock();
    stateRef.current.musicEnabled = !stateRef.current.musicEnabled;
    if (stateRef.current.musicEnabled && stateRef.current.muted) {
      stateRef.current.muted = false;
    }
    ahwaAudio.configure({
      muted: stateRef.current.muted,
      musicEnabled: stateRef.current.musicEnabled,
      musicVolume: stateRef.current.musicVolume,
      sfxVolume: stateRef.current.sfxVolume,
      musicTrack: stateRef.current.musicTrack,
    });
    if (stateRef.current.musicEnabled && screenStateRef.current === 'playing') {
      ahwaAudio.startBackgroundMusic();
    }
    saveGameState(stateRef.current);
    syncHud(true);
  }, [syncHud]);

  const handleChangeMusicVolume = useCallback(
    (vol: number) => {
      ahwaAudio.unlock();
      stateRef.current.musicVolume = clampVolume(vol);
      ahwaAudio.configure({
        muted: stateRef.current.muted,
        musicEnabled: stateRef.current.musicEnabled,
        musicVolume: stateRef.current.musicVolume,
        sfxVolume: stateRef.current.sfxVolume,
        musicTrack: stateRef.current.musicTrack,
      });
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [syncHud]
  );

  const handleChangeSfxVolume = useCallback(
    (vol: number) => {
      ahwaAudio.unlock();
      stateRef.current.sfxVolume = clampVolume(vol);
      ahwaAudio.configure({
        muted: stateRef.current.muted,
        musicEnabled: stateRef.current.musicEnabled,
        musicVolume: stateRef.current.musicVolume,
        sfxVolume: stateRef.current.sfxVolume,
        musicTrack: stateRef.current.musicTrack,
      });
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [syncHud]
  );

  const handleSelectTrack = useCallback(
    (track: MusicTrackId) => {
      ahwaAudio.unlock();
      stateRef.current.musicTrack = track;
      stateRef.current.musicEnabled = true;
      ahwaAudio.configure({
        muted: stateRef.current.muted,
        musicEnabled: stateRef.current.musicEnabled,
        musicVolume: stateRef.current.musicVolume,
        sfxVolume: stateRef.current.sfxVolume,
        musicTrack: stateRef.current.musicTrack,
      });
      if (screenStateRef.current === 'playing') {
        ahwaAudio.startBackgroundMusic();
      }
      ahwaAudio.playClick();
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [syncHud]
  );

  const handleSelectWeather = useCallback(
    (weather: WeatherId) => {
      stateRef.current.weather = weather;
      runtimeRef.current.weatherTimer = WEATHER_CYCLE_SECONDS;
      ahwaAudio.playClick();
      showToast(`الجو دلوقتي: ${WEATHER_CONFIG[weather].name}`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleToggleWeatherAutoCycle = useCallback(() => {
    stateRef.current.weatherAutoCycle = !stateRef.current.weatherAutoCycle;
    runtimeRef.current.weatherTimer = WEATHER_CYCLE_SECONDS;
    ahwaAudio.playClick();
    saveGameState(stateRef.current);
    syncHud(true);
  }, [syncHud]);

  const handleSelectSeason = useCallback(
    (season: SeasonId) => {
      stateRef.current.season = season;
      stateRef.current.seasonAutoCycle = false;
      const cfg = getSeasonConfig(season);
      ahwaAudio.playClick();
      showToast(`الموسم دلوقتي: ${cfg.badge} ${cfg.name}`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleToggleSeasonAutoCycle = useCallback(() => {
    stateRef.current.seasonAutoCycle = !stateRef.current.seasonAutoCycle;
    ahwaAudio.playClick();
    saveGameState(stateRef.current);
    syncHud(true);
  }, [syncHud]);

  const handleChangeDisplayMode = useCallback(
    (mode: DisplayMode) => {
      stateRef.current.displayMode = mode;
      ahwaAudio.playClick();
      const option = DISPLAY_MODE_OPTIONS.find((o) => o.id === mode);
      if (option && screenStateRef.current === 'playing') {
        showToast(`تم تفعيل: ${option.label}`);
      }
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  // Wave 1: Graphics Quality, Save Import, Tutorial & Storyboard Settings
  const handleChangeGraphicsQuality = useCallback(
    (quality: GraphicsQuality) => {
      stateRef.current.graphicsQuality = quality;
      ahwaAudio.playClick();
      const labels: Record<GraphicsQuality, string> = {
        low: 'منخفضة (أعلى أداء)',
        medium: 'متوسطة',
        high: 'عالية (كل التفاصيل)',
      };
      showToast(`جودة الرسم دلوقتي: ${labels[quality]}`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleImportSaveText = useCallback(
    (rawText: string): { ok: boolean; message: string } => {
      const res = importSaveFromText(rawText, Date.now());
      if (!res.ok) {
        return { ok: false, message: res.error };
      }
      stateRef.current = res.state;
      runtimeRef.current = createInitialSimRuntime();
      saveGameState(stateRef.current);
      setHasSave(true);
      setBuildModeActive(false);
      setSelectedFurnitureId(null);
      setPlacingFurnitureKind(null);
      setBuildUndoStack([]);
      ahwaAudio.playUpgrade();
      showToast('تم استيراد الحفظ بنجاح! أهلاً بيك يا معلم.');
      syncHud(true);
      return { ok: true, message: 'تم استيراد الحفظ وتحميل قهوتك بنجاح!' };
    },
    [showToast, syncHud]
  );

  const handleAdvanceTutorial = useCallback(() => {
    ahwaAudio.playClick();
    advanceTutorialStep(stateRef.current);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [syncHud]);

  const handleSkipTutorial = useCallback(() => {
    ahwaAudio.playClick();
    skipTutorial(stateRef.current);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [syncHud]);

  const handleRestartTutorial = useCallback(() => {
    ahwaAudio.playClick();
    restartTutorial(stateRef.current);
    setActivePanel(null);
    setScreenState('playing');
    saveGameState(stateRef.current);
    showToast('دليل المعلم شغال من أول خطوة!');
    syncHud(true);
  }, [showToast, syncHud]);

  const handleChangeStoryboardSpeed = useCallback(
    (speed: StoryboardSpeed) => {
      ahwaAudio.playClick();
      stateRef.current.storyboard = {
        ...stateRef.current.storyboard,
        readingSpeed: speed,
      };
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [syncHud]
  );

  const handleToggleStoryboardAuto = useCallback(() => {
    ahwaAudio.playClick();
    stateRef.current.storyboard = {
      ...stateRef.current.storyboard,
      autoAdvance: !stateRef.current.storyboard.autoAdvance,
    };
    saveGameState(stateRef.current);
    syncHud(true);
  }, [syncHud]);

  const handlePlayStoryboard = useCallback(
    (seq: StoryboardSequence) => {
      ahwaAudio.playClick();
      markStoryboardSeen(stateRef.current, seq.id);
      saveGameState(stateRef.current);
      setActivePanel(null);
      setActiveStoryboard(seq);
      syncHud(true);
    },
    [syncHud]
  );

  // Wave 1: Build Mode (move, rotate, place decor, sell, floor/wall themes, undo, per-branch layout)
  const commitActiveBranchLayout = useCallback(
    (nextLayout: BranchBuildLayout, pushUndo: boolean = true) => {
      const bId = stateRef.current.activeBranch;
      const current = getActiveBranchLayout(stateRef.current);
      if (pushUndo) {
        setBuildUndoStack((prev) => pushUndoSnapshot(prev, current));
      }
      stateRef.current.buildMode = {
        layoutsByBranch: {
          ...stateRef.current.buildMode.layoutsByBranch,
          [bId]: nextLayout,
        },
      };
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [syncHud]
  );

  const handleEnterBuildMode = useCallback(() => {
    ahwaAudio.playClick();
    const bId = stateRef.current.activeBranch;
    const branch = stateRef.current.branches[bId];
    const current = getActiveBranchLayout(stateRef.current);
    const synced = syncBranchTablesWithLayout(current, bId, branch.tablesOwned);
    stateRef.current.buildMode = {
      layoutsByBranch: {
        ...stateRef.current.buildMode.layoutsByBranch,
        [bId]: synced,
      },
    };
    setActivePanel(null);
    setBuildModeActive(true);
    setSelectedFurnitureId(synced.items[0]?.id ?? null);
    setPlacingFurnitureKind(null);
    setBuildUndoStack([]);
    setBuildErrorHint(null);
    maybeShowFeatureHint('build_mode');
    syncHud(true);
  }, [maybeShowFeatureHint, syncHud]);

  const handleExitBuildMode = useCallback(() => {
    ahwaAudio.playFixChime();
    setBuildModeActive(false);
    setSelectedFurnitureId(null);
    setPlacingFurnitureKind(null);
    setBuildErrorHint(null);
    setActiveFeatureHint(null);
    // Keep seated customers visually synced with moved tables
    runtimeRef.current.customers = [];
    runtimeRef.current.spawnTimer = 0.6;
    saveGameState(stateRef.current);
    showToast('تم حفظ تصميم الفرع بنجاح!');
    syncHud(true);
  }, [showToast, syncHud]);

  const handleBuildCanvasTap = useCallback(
    (tap: { hitItemId: string | null; ix: number; iy: number }) => {
      const bId = stateRef.current.activeBranch;
      const branch = stateRef.current.branches[bId];
      const layout = getActiveBranchLayout(stateRef.current);
      setBuildErrorHint(null);

      // 1) If placing a new decor piece from the catalog
      if (placingFurnitureKind) {
        const cfg = FURNITURE_CATALOG[placingFurnitureKind];
        if (stateRef.current.money < cfg.cost) {
          setBuildErrorHint(`محتاج ${cfg.cost.toLocaleString('ar-EG')} ج عشان تشتري ${cfg.name}.`);
          return;
        }
        const res = placeNewFurnitureItem(
          layout,
          placingFurnitureKind,
          tap.ix,
          tap.iy,
          branch.hasSidewalkPermit
        );
        if (!res.ok) {
          setBuildErrorHint(res.reason ?? 'مينفعش تحط القطعة هنا.');
          return;
        }
        stateRef.current.money -= cfg.cost;
        recordExpenseInReports(stateRef.current, cfg.cost, 'upgrade');
        commitActiveBranchLayout(res.layout, true);
        setSelectedFurnitureId(res.item?.id ?? null);
        setPlacingFurnitureKind(null);
        ahwaAudio.playUpgrade();
        showToast(`ركّبت ${cfg.name} في القهوة (+${cfg.moodBonus}% مود)!`);
        return;
      }

      // 2) If tapping an existing furniture item, select it
      if (tap.hitItemId) {
        ahwaAudio.playClick();
        setSelectedFurnitureId(tap.hitItemId);
        return;
      }

      // 3) Otherwise, move currently selected furniture item to tapped grid tile
      if (selectedFurnitureId) {
        const res = moveFurnitureItem(
          layout,
          selectedFurnitureId,
          tap.ix,
          tap.iy,
          branch.hasSidewalkPermit
        );
        if (!res.ok) {
          setBuildErrorHint(res.reason ?? 'المكان ده مش مناسب — جرّب بلاطة تانية.');
          return;
        }
        ahwaAudio.playClick();
        commitActiveBranchLayout(res.layout, true);
      }
    },
    [commitActiveBranchLayout, placingFurnitureKind, selectedFurnitureId, showToast]
  );

  const handleBuildNudge = useCallback(
    (dx: number, dy: number) => {
      if (!selectedFurnitureId) return;
      const bId = stateRef.current.activeBranch;
      const branch = stateRef.current.branches[bId];
      const layout = getActiveBranchLayout(stateRef.current);
      const item = layout.items.find((it) => it.id === selectedFurnitureId);
      if (!item) return;
      setBuildErrorHint(null);
      const res = moveFurnitureItem(
        layout,
        selectedFurnitureId,
        item.ix + dx,
        item.iy + dy,
        branch.hasSidewalkPermit
      );
      if (!res.ok) {
        setBuildErrorHint(res.reason ?? 'المكان ده مقفول أو بره حدود المحل.');
        return;
      }
      ahwaAudio.playClick();
      commitActiveBranchLayout(res.layout, true);
    },
    [commitActiveBranchLayout, selectedFurnitureId]
  );

  const handleBuildRotate = useCallback(() => {
    if (!selectedFurnitureId) return;
    const layout = getActiveBranchLayout(stateRef.current);
    const res = rotateFurnitureItem(layout, selectedFurnitureId);
    if (!res.ok) return;
    setBuildErrorHint(null);
    ahwaAudio.playClick();
    commitActiveBranchLayout(res.layout, true);
  }, [commitActiveBranchLayout, selectedFurnitureId]);

  const handleBuildSell = useCallback(() => {
    if (!selectedFurnitureId) return;
    const bId = stateRef.current.activeBranch;
    const branch = stateRef.current.branches[bId];
    const layout = getActiveBranchLayout(stateRef.current);
    const res = sellFurnitureItem(layout, selectedFurnitureId);
    if (!res.ok) {
      setBuildErrorHint(res.reason ?? 'مينفعش تبيع القطعة دي.');
      return;
    }
    setBuildErrorHint(null);
    stateRef.current.money += res.refund;
    if (res.wasTable) {
      stateRef.current.branches = {
        ...stateRef.current.branches,
        [bId]: {
          ...branch,
          tablesOwned: Math.max(1, branch.tablesOwned - 1),
        },
      };
    }
    commitActiveBranchLayout(res.layout, true);
    setSelectedFurnitureId(res.layout.items[0]?.id ?? null);
    ahwaAudio.playCoin();
    showToast(`بعت القطعة واسترجعت +${res.refund.toLocaleString('ar-EG')} ج للخزنة!`);
  }, [commitActiveBranchLayout, selectedFurnitureId, showToast]);

  const handleSelectFloorTheme = useCallback(
    (themeId: string) => {
      const layout = getActiveBranchLayout(stateRef.current);
      if (layout.floorThemeId === themeId) return;
      const next = setBranchFloorTheme(layout, themeId);
      setBuildErrorHint(null);
      ahwaAudio.playClick();
      commitActiveBranchLayout(next, true);
    },
    [commitActiveBranchLayout]
  );

  const handleSelectWallTheme = useCallback(
    (themeId: string) => {
      const layout = getActiveBranchLayout(stateRef.current);
      if (layout.wallThemeId === themeId) return;
      const next = setBranchWallTheme(layout, themeId);
      setBuildErrorHint(null);
      ahwaAudio.playClick();
      commitActiveBranchLayout(next, true);
    },
    [commitActiveBranchLayout]
  );

  const handleBuildUndo = useCallback(() => {
    const { snapshot, nextStack } = popUndoSnapshot(buildUndoStack);
    if (!snapshot) return;
    setBuildUndoStack(nextStack);
    setBuildErrorHint(null);
    const bId = stateRef.current.activeBranch;
    const restoredTablesCount = snapshot.items.filter(
      (it) => FURNITURE_CATALOG[it.kind].isTable
    ).length;
    const branch = stateRef.current.branches[bId];
    const rooftopExtra = Math.max(0, branch.tablesOwned - ECONOMY_CONFIG.maxTotalTablesPerBranch);
    stateRef.current.branches = {
      ...stateRef.current.branches,
      [bId]: {
        ...branch,
        tablesOwned: Math.max(1, restoredTablesCount + rooftopExtra),
      },
    };
    commitActiveBranchLayout(snapshot, false);
    setSelectedFurnitureId(snapshot.items[0]?.id ?? null);
    ahwaAudio.playClick();
    showToast('تم التراجع عن آخر تعديل في وضع البناء.');
  }, [buildUndoStack, commitActiveBranchLayout, showToast]);

  // Wave 2: Inventory & Suppliers, Research Tree, Branch Specializations
  const handleSelectSupplier = useCallback(
    (supplierId: SupplierTierId) => {
      setActiveSupplier(stateRef.current, supplierId);
      ahwaAudio.playClick();
      showToast(`المورد الحالي: ${SUPPLIERS[supplierId].name}`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleBuyMaterial = useCallback(
    (materialId: RawMaterialId, mode: 'batch' | 'fill') => {
      const res = buyMaterialStock(stateRef.current, materialId, mode);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      recordExpenseInReports(stateRef.current, res.cost);
      ahwaAudio.playCoin();
      showToast(
        `وصلت طلبية ${RAW_MATERIALS[materialId].name} (+${res.unitsBought} ${RAW_MATERIALS[materialId].unitLabel}) بـ ${res.cost.toLocaleString('ar-EG')} ج`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleRestockAllLow = useCallback(() => {
    const res = restockAllLowMaterials(stateRef.current);
    if (!res.ok) {
      showToast(res.message);
      return;
    }
    recordExpenseInReports(stateRef.current, res.totalCost);
    ahwaAudio.playUpgrade();
    showToast(res.message);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleUpgradeStorage = useCallback(() => {
    const res = upgradeInventoryStorage(stateRef.current);
    if (!res.ok) {
      showToast(res.reason);
      return;
    }
    recordExpenseInReports(stateRef.current, res.cost);
    ahwaAudio.playUpgrade();
    showToast(`مبروك! وسّعت المخزن لمستوى ${res.newLevel} (+٢٠ سعة لكل خامة).`);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleStartResearch = useCallback(
    (researchId: string) => {
      const res = startResearch(stateRef.current, researchId);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      recordExpenseInReports(stateRef.current, res.cost);
      ahwaAudio.playUpgrade();
      showToast(`بدأ بحث «${res.node.name}» في المعمل!`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleSwitchSpecialization = useCallback(
    (branchId: BranchId, specId: BranchSpecializationId) => {
      const res = switchBranchSpecialization(stateRef.current, branchId, specId);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      if (res.cost > 0) {
        recordExpenseInReports(stateRef.current, res.cost);
      }
      const spec = BRANCH_SPECIALIZATIONS[specId];
      ahwaAudio.playUpgrade();
      showToast(
        `${spec.icon} فرع ${BRANCH_CONFIG[branchId].name} بقى «${spec.name}»!`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  // Keyboard shortcuts: Enter/Space on title, Escape/P for pause/close modal, M for mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const mode = screenStateRef.current;

      if (mode === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        toggleMute();
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (activeStoryboard) {
          setActiveStoryboard(null);
          return;
        }
        if (buildModeActive) {
          setBuildModeActive(false);
          setSelectedFurnitureId(null);
          setPlacingFurnitureKind(null);
          setBuildErrorHint(null);
          return;
        }
        if (pendingAdRequest) {
          setPendingAdRequest(null);
          return;
        }
        if (economicEventModalOpen) {
          setEconomicEventModalOpen(false);
          return;
        }
        if (celebrityVisitOpen) {
          setCelebrityVisitOpen(false);
          return;
        }
        if (pendingOfflineReport) {
          setPendingOfflineReport(null);
          return;
        }
        if (activePanel) {
          setActivePanel(null);
          return;
        }
        if (mode === 'playing') {
          setScreenState('paused');
        } else if (mode === 'paused') {
          setScreenState('playing');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activePanel,
    activeStoryboard,
    buildModeActive,
    celebrityVisitOpen,
    economicEventModalOpen,
    pendingAdRequest,
    pendingOfflineReport,
    startGame,
    toggleMute,
  ]);

  // Gameplay Actions
  const handleFixMistake = useCallback(
    (customerId: string) => {
      const fixed = dispatchSabiToFixMistake(runtimeRef.current, customerId, stateRef.current);
      if (fixed) {
        ahwaAudio.playFixChime();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleChangePrice = useCallback(
    (itemId: MenuItemId, price: number) => {
      const cfg = MENU_CONFIG[itemId];
      const clamped = Math.max(cfg.minPrice, Math.min(cfg.maxPrice, Math.round(price)));
      stateRef.current.menuPrices = {
        ...stateRef.current.menuPrices,
        [itemId]: clamped,
      };
      saveGameState(stateRef.current);
      syncHud();
    },
    [syncHud]
  );

  const handleUnlockMenuItem = useCallback(
    (itemId: MenuItemId) => {
      const cfg = MENU_CONFIG[itemId];
      if (stateRef.current.unlockedMenuItems[itemId]) return;
      if (stateRef.current.money < cfg.unlockCost) return;
      if (cfg.requiresShishaMaster && stateRef.current.staffLevels.shisha_master <= 0) return;
      const shishaCheck = getShishaUnlockCheck(stateRef.current, itemId);
      if (!shishaCheck.allowed) {
        if (shishaCheck.reason) showToast(shishaCheck.reason);
        return;
      }

      stateRef.current.money -= cfg.unlockCost;
      recordExpenseInReports(stateRef.current, cfg.unlockCost, 'upgrade');
      stateRef.current.unlockedMenuItems = {
        ...stateRef.current.unlockedMenuItems,
        [itemId]: true,
      };
      recordMenuItemUnlockedInMissions(stateRef.current);
      ahwaAudio.playUpgrade();
      showToast(`مبروك! فتحت صنف "${cfg.name}" في المنيو`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleUpgradeStaff = useCallback(
    (role: StaffRole) => {
      const currentLevel = stateRef.current.staffLevels[role];
      const next = getNextStaffTier(role, currentLevel);
      if (!next || stateRef.current.money < next.upgradeCost) return;

      stateRef.current.money -= next.upgradeCost;
      recordExpenseInReports(stateRef.current, next.upgradeCost, 'upgrade');
      stateRef.current.staffLevels = {
        ...stateRef.current.staffLevels,
        [role]: next.level,
      };
      ahwaAudio.playUpgrade();
      showToast(`تم تعيين ${next.name} (${STAFF_CONFIG[role].label})`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handlePayWages = useCallback(() => {
    const due = stateRef.current.unpaidWages;
    if (due <= 0 || stateRef.current.money < due) return;

    stateRef.current.money -= due;
    recordExpenseInReports(stateRef.current, due, 'wages');
    stateRef.current.unpaidWages = 0;
    stateRef.current.daysSinceLastWagePaid = 0;
    clearStaffStrikesOnWagePay(stateRef.current);
    stateRef.current.reputation = updateReputation(stateRef.current.reputation, 0.08);
    ahwaAudio.playFixChime();
    showToast(`صرفت يومية الموظفين (${due.toLocaleString('ar-EG')} ج) والطاقم كله راجع شغله!`);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleStaffTeaBreak = useCallback(
    (role: StaffRole) => {
      if (!giveStaffTeaBreak(stateRef.current, role)) return;
      ahwaAudio.playFixChime();
      showToast(`كوباية شاي لـ${STAFF_CONFIG[role].label} — طاقته ومزاجه فوق!`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleStaffBonusBoost = useCallback(
    (role: StaffRole) => {
      if (!giveStaffBonusBoost(stateRef.current, role)) return;
      ahwaAudio.playCoin();
      showToast(`صرفت مكافأة فورية لـ${STAFF_CONFIG[role].label} — شغله هيطير!`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleSetStaffWageBonus = useCallback(
    (role: StaffRole, level: number) => {
      if (!setStaffWageBonusLevel(stateRef.current, role, level)) return;
      ahwaAudio.playClick();
      showToast(`تم تعديل مستوى يومية ${STAFF_CONFIG[role].label}`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleBuyTable = useCallback(() => {
    const bId = stateRef.current.activeBranch;
    const branch = stateRef.current.branches[bId];
    if (branch.tablesOwned >= getMaxTablesForBranch(branch)) return;
    const talentDiscount = getTalentBonuses(stateRef.current).upgradeCostMultiplier;
    const cost = getTableCost(branch.tablesOwned, talentDiscount);
    if (stateRef.current.money < cost) return;

    stateRef.current.money -= cost;
    recordExpenseInReports(stateRef.current, cost, 'upgrade');
    const newTablesCount = branch.tablesOwned + 1;
    stateRef.current.branches = {
      ...stateRef.current.branches,
      [bId]: {
        ...branch,
        tablesOwned: newTablesCount,
      },
    };
    const syncedLayout = syncBranchTablesWithLayout(
      getActiveBranchLayout(stateRef.current),
      bId,
      newTablesCount
    );
    stateRef.current.buildMode = {
      layoutsByBranch: {
        ...stateRef.current.buildMode.layoutsByBranch,
        [bId]: syncedLayout,
      },
    };
    ahwaAudio.playUpgrade();
    if (newTablesCount > ECONOMY_CONFIG.maxTotalTablesPerBranch) {
      showToast('فرشت طربيزة جديدة على جلسة السطح — الهوا تحفة!');
    } else if (
      newTablesCount > ECONOMY_CONFIG.maxIndoorTablesWithoutPermit &&
      !branch.hasSidewalkPermit
    ) {
      showToast('فرشت طربيزة على الرصيف! خلي بالك من موظف الحي');
    } else {
      showToast('زودت طربيزة نحاس وكراسي بامبو جديدة!');
    }
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleUnlockRooftop = useCallback(() => {
    const ok = unlockRooftopLounge(stateRef.current);
    if (!ok) return;
    recordExpenseInReports(stateRef.current, ROOFTOP_CONFIG.unlockCost, 'upgrade');
    stateRef.current.reputation = updateReputation(stateRef.current.reputation, 0.15);
    ahwaAudio.playUpgrade();
    showToast(
      `ألف مبروك! فتحت ${ROOFTOP_CONFIG.title} (+${ROOFTOP_CONFIG.extraTableSlots} طربيزات سطح)!`
    );
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleUpgradeNasba = useCallback(() => {
    const bId = stateRef.current.activeBranch;
    const branch = stateRef.current.branches[bId];
    if (branch.nasbaUpgradeLevel >= ECONOMY_CONFIG.maxNasbaLevel) return;
    const talentDiscount = getTalentBonuses(stateRef.current).upgradeCostMultiplier;
    const cost = getNasbaUpgradeCost(branch.nasbaUpgradeLevel, talentDiscount);
    if (stateRef.current.money < cost) return;

    stateRef.current.money -= cost;
    recordExpenseInReports(stateRef.current, cost, 'upgrade');
    stateRef.current.branches = {
      ...stateRef.current.branches,
      [bId]: {
        ...branch,
        nasbaUpgradeLevel: branch.nasbaUpgradeLevel + 1,
      },
    };
    ahwaAudio.playUpgrade();
    showToast('طوّرت النصبة وسرعة التحضير زادت!');
    saveGameState(stateRef.current);
    syncHud();
  }, [showToast, syncHud]);

  const handleBuySidewalkPermit = useCallback(() => {
    const bId = stateRef.current.activeBranch;
    const branch = stateRef.current.branches[bId];
    if (branch.hasSidewalkPermit || stateRef.current.money < ECONOMY_CONFIG.sidewalkPermitCost) return;

    stateRef.current.money -= ECONOMY_CONFIG.sidewalkPermitCost;
    recordExpenseInReports(stateRef.current, ECONOMY_CONFIG.sidewalkPermitCost, 'upgrade');
    stateRef.current.branches = {
      ...stateRef.current.branches,
      [bId]: {
        ...branch,
        hasSidewalkPermit: true,
      },
    };
    stateRef.current.reputation = updateReputation(stateRef.current.reputation, 0.12);
    ahwaAudio.playUpgrade();
    showToast('طلّعت رخصة إشغال الطريق الرسمية — افرش براحتك يا معلم!');
    saveGameState(stateRef.current);
    syncHud();
  }, [showToast, syncHud]);

  const handlePayInspectorFine = useCallback(() => {
    if (stateRef.current.money < ECONOMY_CONFIG.inspectorFineCost) return;
    stateRef.current.money -= ECONOMY_CONFIG.inspectorFineCost;
    recordExpenseInReports(stateRef.current, ECONOMY_CONFIG.inspectorFineCost, 'other');
    ahwaAudio.playClick();
    showToast('دفعت غرامة الحي الخفيفة — حاول تطلع الرخصة قريب.');
    saveGameState(stateRef.current);
    syncHud();
  }, [showToast, syncHud]);

  const handleSelectOrUnlockBranch = useCallback(
    (branchId: BranchId) => {
      const cfg = BRANCH_CONFIG[branchId];
      const prog = stateRef.current.branches[branchId];
      if (!prog.unlocked) {
        if (stateRef.current.money < cfg.unlockCost) return;
        stateRef.current.money -= cfg.unlockCost;
        recordExpenseInReports(stateRef.current, cfg.unlockCost, 'upgrade');
        stateRef.current.branches = {
          ...stateRef.current.branches,
          [branchId]: {
            ...prog,
            unlocked: true,
          },
        };
        ahwaAudio.playUpgrade();
        showToast(`مبروك! افتتحت ${cfg.name} بنجاح!`);
      } else {
        ahwaAudio.playClick();
        showToast(`انتقلت إلى ${cfg.name}`);
      }

      stateRef.current.activeBranch = branchId;
      // Refresh room customers for the switched branch
      runtimeRef.current.customers = [];
      runtimeRef.current.spawnTimer = 0.8;
      saveGameState(stateRef.current);
      syncHud();
    },
    [showToast, syncHud]
  );

  const handleBuyOrEquipCar = useCallback(
    (carId: CarId) => {
      const cfg = CAR_CONFIG[carId];
      const owned = stateRef.current.ownedCars.includes(carId);
      if (!owned) {
        if (stateRef.current.money < cfg.cost) return;
        stateRef.current.money -= cfg.cost;
        recordExpenseInReports(stateRef.current, cfg.cost, 'upgrade');
        stateRef.current.ownedCars = [...stateRef.current.ownedCars, carId];
        stateRef.current.activeCar = carId;
        ahwaAudio.playUpgrade();
        showToast(`ألف مبروك! ركنت ${cfg.name} قدام القهوة!`);
      } else {
        stateRef.current.activeCar = carId;
        ahwaAudio.playClick();
        showToast(`ركنت ${cfg.name} قدام القهوة`);
      }
      saveGameState(stateRef.current);
      syncHud();
    },
    [showToast, syncHud]
  );

  const handlePayDebt = useCallback(
    (amount: number) => {
      const res = payInheritanceDebt(stateRef.current, amount);
      if (res.paid <= 0) return;
      recordExpenseInReports(stateRef.current, res.paid, 'other');
      ahwaAudio.playCoin();
      showToast(
        res.remaining <= 0
          ? 'عاش يا معلم! سدّيت دين قهوة الحاج عبد الحميد بالكامل!'
          : `سددت ${res.paid.toLocaleString('ar-EG')} ج من الدين — باقي ${res.remaining.toLocaleString('ar-EG')} ج`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleCompleteChapter = useCallback(() => {
    const res = completeCurrentStoryChapter(stateRef.current, updateReputation);
    if (!res.completedChapter) return;
    const bonusAntique = grantRandomAntiqueBySource(
      stateRef.current,
      ['mission', 'gift'],
      Math.random,
      Date.now()
    );
    if (bonusAntique) {
      setLastAntiqueReveal(bonusAntique);
    }
    addMoallemXp(stateRef.current, TALENT_XP_REWARDS.storyChapter, Date.now());
    addSeasonPassPoints(
      stateRef.current,
      SEASON_PASS_MISSION_BONUS.storyChapterComplete,
      false,
      Date.now()
    );
    ahwaAudio.playUpgrade();
    const outroStoryboard = getChapterStoryboard(res.completedChapter.id, 'outro');
    if (outroStoryboard) {
      markStoryboardSeen(stateRef.current, outroStoryboard.id);
    }
    saveGameState(stateRef.current);
    syncHud(true);
    setActivePanel(null);
    const antiqueText = bonusAntique ? ` · 🏺 تحفة: ${bonusAntique.item.name}` : '';
    if (outroStoryboard) {
      showToast(
        `تم ختم ${res.completedChapter.title}: +${res.completedChapter.reward.money.toLocaleString('ar-EG')} ج${antiqueText}`
      );
      setActiveStoryboard(outroStoryboard);
    } else {
      setActiveCutscene({
        chapterTitle: `تم ختم ${res.completedChapter.title}`,
        subtitle: res.nextChapter
          ? `الخطوة الجاية: ${res.nextChapter.title}`
          : 'مبروك! أتممت حكاية قهوة المعلم بالكامل',
        lines: res.completedChapter.outro,
        rewardBanner: `المكافأة: +${res.completedChapter.reward.money.toLocaleString('ar-EG')} ج · +${res.completedChapter.reward.reputation}★ · +${res.completedChapter.reward.tokens} تميّز${antiqueText}`,
      });
    }
  }, [showToast, syncHud]);

  const handleChooseEnding = useCallback(
    (choice: Exclude<StoryEndingChoice, null>) => {
      const ok = chooseChapter5Ending(stateRef.current, choice);
      if (!ok) return;
      ahwaAudio.playUpgrade();
      showToast(
        choice === 'authentic'
          ? 'اخترت الأصالة والتراث — +١٠٪ بقشيش دائم و١٥ تميّز!'
          : 'اخترت الكافيه العصري — +١٠٪ سرعة زباين دائمة و١٥ تميّز!'
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleWatchChapterIntro = useCallback((chapter: StoryChapterData) => {
    ahwaAudio.playClick();
    setActivePanel(null);
    const introStoryboard = getChapterStoryboard(chapter.id, 'intro');
    if (introStoryboard) {
      markStoryboardSeen(stateRef.current, introStoryboard.id);
      saveGameState(stateRef.current);
      setActiveStoryboard(introStoryboard);
      return;
    }
    setActiveCutscene({
      chapterTitle: chapter.title,
      subtitle: chapter.subtitle,
      lines: chapter.intro,
    });
  }, []);

  const handleHelpGrocerRecharge = useCallback(() => {
    const ok = helpGrocerRechargeCard(stateRef.current);
    if (!ok) return;
    ahwaAudio.playUpgrade();
    showToast('ساعدت عم سعيد البقال في كارت الشحن! تقدر تستلم مكافأة المهمة من القصة والمهمات.');
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleClaimMissionReward = useCallback(
    (kind: 'daily' | 'weekly' | 'story' | 'achievement' | 'emergency', id: string) => {
      const res = claimMissionReward(stateRef.current, kind, id, updateReputation);
      if (!res) return;
      let antiqueSuffix = '';
      if (kind !== 'daily') {
        const drop = grantRandomAntiqueBySource(
          stateRef.current,
          ['mission', 'gift'],
          Math.random,
          Date.now()
        );
        if (drop) {
          setLastAntiqueReveal(drop);
          antiqueSuffix = ` · 🏺 تحفة: ${drop.item.name}`;
        }
      }
      addMoallemXp(
        stateRef.current,
        kind === 'daily' ? TALENT_XP_REWARDS.dailyMission : TALENT_XP_REWARDS.majorMission,
        Date.now()
      );
      const seasonBonusPts =
        kind === 'daily'
          ? SEASON_PASS_MISSION_BONUS.dailyMissionClaim
          : kind === 'weekly'
          ? SEASON_PASS_MISSION_BONUS.weeklyMissionClaim
          : 0;
      if (seasonBonusPts > 0) {
        addSeasonPassPoints(stateRef.current, seasonBonusPts, false, Date.now());
      }
      ahwaAudio.playCoin();
      showToast(
        `استلمت مكافأة «${res.title}»: +${res.money.toLocaleString('ar-EG')} ج${antiqueSuffix}`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleNpcCanvasClick = useCallback((npcId: NpcId) => {
    setDialogNpcId(npcId);
    setActivePanel('npcs');
  }, []);

  const handlePetClick = useCallback(
    (pet: 'cat' | 'birds') => {
      const res = interactWithPetInSim(stateRef.current, runtimeRef.current, pet);
      if (!res) return;
      ahwaAudio.playCoin();
      showToast(`${res.message} (+${res.money} ج)`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handlePerformPrestige = useCallback(() => {
    const res = performPrestigeReset(stateRef.current, Date.now());
    if (!res) return;
    runtimeRef.current = createInitialSimRuntime();
    setActivePanel(null);
    setCelebrityVisitOpen(false);
    ahwaAudio.playUpgrade();
    showToast(`افتتاح جديد! بقيت «${res.title}» (+${res.rewardTokens} تميّز)`);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  // Stage 1: Café TV, Derby Match, Celebrity Guests & Opt-in AdService
  const handleBuyTv = useCallback(() => {
    const ok = buyBranchTv(stateRef.current);
    if (!ok) return;
    recordExpenseInReports(stateRef.current, TV_UPGRADE_CONFIG.cost, 'upgrade');
    ahwaAudio.playUpgrade();
    showToast(`ركّبت ${TV_UPGRADE_CONFIG.title}! تقدر تشغّل ماتش القمة دلوقتي!`);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleStartDerbyMatch = useCallback(() => {
    const ok = startDerbyMatch(stateRef.current, Date.now());
    if (!ok) return;
    ahwaAudio.playUpgrade();
    showToast('⚽ ماتش القمة بدأ! ترابيزة الحمرا وترابيزة البيضا ولعوا القهوة!');
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleClaimDerbyReward = useCallback(() => {
    const res = claimDerbyMatchReward(stateRef.current, updateReputation);
    if (!res) return;
    ahwaAudio.playCoin();
    showToast(
      `ماتش القمة خلص (${res.winnerLabel})! استلمت +${res.money.toLocaleString('ar-EG')} ج و+${res.tokens} تميّز`
    );
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleCelebrityCanvasClick = useCallback(() => {
    if (!stateRef.current.celebrities?.activeVisit) return;
    ahwaAudio.playClick();
    setActivePanel(null);
    setCelebrityVisitOpen(true);
  }, []);

  const handleServeCelebrityDrink = useCallback(() => {
    const res = serveCelebritySpecialDrink(stateRef.current, updateReputation);
    if (!res) return;
    ahwaAudio.playCoin();
    showToast(`قدّمت الطلب المخصوص! +${res.bonusMoney.toLocaleString('ar-EG')} ج وسمعة أعلى`);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleAnswerCelebrityQuestion = useCallback(
    (choiceIndex: number) => {
      const res = answerCelebrityWeirdQuestion(stateRef.current, choiceIndex, updateReputation);
      if (!res) return;
      ahwaAudio.playFixChime();
      showToast(`ردك عجبه أوي! +${res.bonusTip.toLocaleString('ar-EG')} ج بقشيش`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleTakeCelebritySelfie = useCallback(() => {
    const res = takeCelebritySelfie(stateRef.current, updateReputation);
    if (!res) return;
    ahwaAudio.playUpgrade();
    showToast('📸 أحلى سيلفي مع زباين القهوة! السمعة زادت!');
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleCollectCelebrityReward = useCallback(
    (doubleWithAd: boolean = false) => {
      const res = collectCelebrityRewardAndFinish(
        stateRef.current,
        updateReputation,
        doubleWithAd,
        Date.now()
      );
      if (!res) return;
      setCelebrityVisitOpen(false);
      ahwaAudio.playUpgrade();
      const extra = res.boostLabel
        ? ` + بوست «${res.boostLabel}»`
        : res.tokensGained > 0
        ? ` + ${res.tokensGained} تميّز`
        : '';
      const autoNote = res.autographAdded ? ' + توقيع جديد في الألبوم!' : '';
      showToast(
        `⭐ استلمت ${res.totalTip.toLocaleString('ar-EG')} ج بقشيش${extra}${autoNote}`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleCompleteAdReward = useCallback(() => {
    const req = pendingAdRequest;
    if (!req) return;
    stateRef.current.adState = recordAdWatched(stateRef.current.adState, Date.now());
    setPendingAdRequest(null);

    if (req.placement === 'double_celebrity_tip') {
      handleCollectCelebrityReward(true);
      return;
    }

    if (req.placement === 'summon_rare_celebrity') {
      const picked = pickNextCelebrityGuest(stateRef.current, Math.random, true);
      if (picked) {
        startCelebrityVisit(stateRef.current, picked, Date.now());
        setActivePanel(null);
        setCelebrityVisitOpen(true);
        ahwaAudio.playUpgrade();
        showToast(`⭐ ${picked.title} شرّف القهوة دلوقتي!`);
      }
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'retry_decision') {
      const restored = retryLastEconomicDecision(stateRef.current);
      if (restored) {
        ahwaAudio.playFixChime();
        setEconomicEventModalOpen(true);
        showToast(`🔄 رجّعنا موقف «${restored.title}» — اختار قرارك الجديد يا معلم!`);
      }
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'free_antique_crate') {
      const reveal = openAntiqueCrate(
        stateRef.current,
        'souq_crate',
        'ad_free',
        Math.random,
        Date.now()
      );
      if (reveal) {
        setLastAntiqueReveal(reveal);
        setActivePanel('antiques');
        ahwaAudio.playUpgrade();
        showToast(
          reveal.isNew
            ? `🏺 مبروك! طلعتلك تحفة جديدة: ${reveal.item.name}`
            : `🏺 ${reveal.item.name} (مكرر: +${reveal.shardsGained} شظية تحف)`
        );
      }
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'double_season_points') {
      if (req.seasonQuestTarget) {
        const res = claimSeasonQuest(
          stateRef.current,
          req.seasonQuestTarget.kind,
          req.seasonQuestTarget.questId,
          true,
          Date.now()
        );
        if (res) {
          ahwaAudio.playUpgrade();
          showToast(`⚡ استلمت نقاط مضاعفة ×٢ للمهمة: +${res.pointsAdded} نقطة موسم!`);
        }
      } else {
        activateSeasonDoublePointsBoost(stateRef.current);
        ahwaAudio.playUpgrade();
        showToast('⚡ تم تفعيل مضاعفة نقاط الموسم ×٢ لمدة ١٥ دقيقة!');
      }
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'complete_board_order' && req.boardOrderId) {
      const completed = completeBoardOrderViaAd(stateRef.current, req.boardOrderId);
      if (completed) {
        ahwaAudio.playUpgrade();
        showToast(`⚡ تم إكمال طلب «${completed.clientName}» فوراً! سلّمه دلوقتي!`);
      }
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'double_contract_reward') {
      const res = claimSupplyContract(
        stateRef.current,
        true,
        updateReputation,
        Math.random,
        Date.now()
      );
      if (res) {
        if (res.antiqueReveal) {
          setLastAntiqueReveal(res.antiqueReveal);
        }
        ahwaAudio.playUpgrade();
        const extra = res.antiqueReveal ? ` + تحفة: ${res.antiqueReveal.item.name}` : '';
        showToast(
          `⚡ مكافأة عقد «${res.contract.title}» مضاعفة ×٢: +${res.moneyGained.toLocaleString('ar-EG')} ج و+${res.tokensGained} تميّز${extra}!`
        );
      }
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'double_rush_stars') {
      const res = claimRushHourReward(
        stateRef.current,
        true,
        updateReputation,
        Math.random,
        Date.now()
      );
      if (res) {
        if (res.antiqueReveal) {
          setLastAntiqueReveal(res.antiqueReveal);
        }
        ahwaAudio.playUpgrade();
        const extra = res.antiqueReveal ? ` + تحفة: ${res.antiqueReveal.item.name}` : '';
        const rankPart = res.rankUpTitle ? ` 👑 ترقية: ${res.rankUpTitle}!` : '';
        showToast(
          `🔥 مكافأة المطبخ السري مضاعفة ×٢: +${res.moneyGained.toLocaleString('ar-EG')} ج و+${res.tokensGained} تميّز${extra}${rankPart}`
        );
      }
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'double_offline_earnings') {
      const bonus = Math.max(0, Math.round(pendingOfflineReport?.earnedMoney ?? 0));
      if (bonus > 0) {
        stateRef.current.money += bonus;
        stateRef.current.totalEarned += bonus;
        if (stateRef.current.prestige) {
          stateRef.current.prestige.lifetimeAllTimeEarned += bonus;
        }
        ahwaAudio.playUpgrade();
        showToast(`⚡ تمت مضاعفة أرباح الأوفلاين: +${bonus.toLocaleString('ar-EG')} ج إضافي!`);
      }
      setDailyAdsWatched(recordDailyAdWatch());
      void remoteConfigService.logAdEvent('rewarded_complete', 'double_offline_earnings');
      setPendingOfflineReport(null);
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'instant_restock') {
      const s = stateRef.current;
      if (!s.inventory) {
        s.inventory = createInitialInventoryState();
      }
      let refilledCount = 0;
      for (const mat of RAW_MATERIAL_ORDER) {
        const cap = getMaterialCapacity(s, mat);
        if ((s.inventory.stock[mat] ?? 0) < cap) {
          s.inventory.stock[mat] = cap;
          s.inventory.qualityByMaterial[mat] = s.inventory.activeSupplier ?? 'standard';
          refilledCount += 1;
        }
      }
      setDailyAdsWatched(recordDailyAdWatch());
      void remoteConfigService.logAdEvent('rewarded_complete', 'instant_restock');
      ahwaAudio.playUpgrade();
      showToast(
        refilledCount > 0
          ? `📦 تموين فوري مجاني! اتملّى ${refilledCount} خامات في المخزن للآخر!`
          : '📦 المخزن اتملّى بالكامل!'
      );
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    if (req.placement === 'speedup_research') {
      const job = stateRef.current.research?.activeJob;
      if (job) {
        const cutSeconds = Math.max(15, Math.ceil(job.remainingSeconds * 0.5));
        const res = tickResearch(stateRef.current, cutSeconds, 1, Date.now());
        setDailyAdsWatched(recordDailyAdWatch());
        void remoteConfigService.logAdEvent('rewarded_complete', 'speedup_research');
        ahwaAudio.playUpgrade();
        if (res.completedNode) {
          showToast(`🔬 مبروك! اكتمل بحث «${res.completedNode.name}» فوراً!`);
        } else {
          showToast(`⚡ تم تسريع البحث بـ ${cutSeconds} ثانية!`);
        }
      }
      saveGameState(stateRef.current);
      syncHud(true);
      return;
    }

    saveGameState(stateRef.current);
    syncHud(true);
  }, [handleCollectCelebrityReward, pendingAdRequest, pendingOfflineReport, showToast, syncHud]);

  // Stage 2: Economic Crises & Neighborhood A/B/C Decisions
  const handleTriggerEconomicEventNow = useCallback(() => {
    const ev = triggerEconomicEvent(stateRef.current, null, Math.random, Date.now());
    if (!ev) {
      showToast('كل أحداث الحي في استراحة دلوقتي — جرّب تاني بعد شوية يا معلم.');
      return;
    }
    ahwaAudio.playClick();
    setActivePanel(null);
    setEconomicEventModalOpen(true);
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleChooseEconomicOption = useCallback(
    (choiceId: string) => {
      const res = resolveEconomicEventChoice(
        stateRef.current,
        choiceId,
        updateReputation,
        Date.now()
      );
      if (!res) return;
      if (res.relationDelta >= 6) {
        const giftDrop = grantRandomAntiqueBySource(
          stateRef.current,
          ['gift'],
          Math.random,
          Date.now()
        );
        if (giftDrop) {
          setLastAntiqueReveal(giftDrop);
          showToast(`🎁 جيران الحي أهدوك تحفة: ${giftDrop.item.name}!`);
        }
      }
      if (res.moneyDelta > 0 || res.relationDelta > 0) {
        ahwaAudio.playCoin();
      } else {
        ahwaAudio.playClick();
      }
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleRequestRetryDecisionAd = useCallback(() => {
    const last = stateRef.current.economicEvents?.lastDecision;
    if (!last || last.retried) return;
    ahwaAudio.playClick();
    setPendingAdRequest({
      placement: 'retry_decision',
      customRewardDetail: 'التراجع عن قرارك الأخير واستعادة الخزنة وعلاقة الحي لتجربة اختيار بديل',
    });
  }, []);

  const handleFinishEconomicOutcome = useCallback(() => {
    clearLastDecisionBanner(stateRef.current);
    setEconomicEventModalOpen(false);
    ahwaAudio.playClick();
    saveGameState(stateRef.current);
    syncHud(true);
  }, [syncHud]);

  // Stage 3: Antiques Album, Daily Gift, Crates & Shard Crafting
  const handleClaimDailyAntiqueGift = useCallback(() => {
    const reveal = claimDailyAntiqueGift(stateRef.current, Math.random, Date.now());
    if (!reveal) return;
    setLastAntiqueReveal(reveal);
    ahwaAudio.playUpgrade();
    showToast(
      reveal.isNew
        ? `🎁 هدية اليوم: تحفة «${reveal.item.name}» اتضافت لألبومك!`
        : `🎁 هدية اليوم مكررة: +${reveal.shardsGained} شظية تحف`
    );
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleOpenAntiqueCrate = useCallback(
    (crateId: AntiqueCrateId, payWith: 'money' | 'tokens') => {
      const reveal = openAntiqueCrate(stateRef.current, crateId, payWith, Math.random, Date.now());
      if (!reveal) return;
      setLastAntiqueReveal(reveal);
      ahwaAudio.playUpgrade();
      showToast(
        reveal.completedCollection
          ? `🏆 اكتملت مجموعة «${reveal.completedCollection.name}»!`
          : reveal.isNew
          ? `🏺 تحفة جديدة في الألبوم: ${reveal.item.name}!`
          : `🏺 مكرر: +${reveal.shardsGained} شظية${
              reveal.tokensGained > 0 ? ` و +${reveal.tokensGained} تميّز` : ''
            }`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleCraftAntique = useCallback(
    (itemId: string) => {
      const reveal = craftAntiqueWithShards(stateRef.current, itemId, Date.now());
      if (!reveal) return;
      setLastAntiqueReveal(reveal);
      ahwaAudio.playUpgrade();
      showToast(`🔨 صنعت التحفة «${reveal.item.name}» بنجاح واتضافت لألبومك!`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleRequestFreeCrateAd = useCallback(() => {
    ahwaAudio.playClick();
    setPendingAdRequest({
      placement: 'free_antique_crate',
      customRewardDetail: 'فتح صندوق سوق العتبة مجاناً بفرصة عالية لتحف نادرة وملحمية',
    });
  }, []);

  // Stage 4: Moallem Talent Tree
  const handleUpgradeTalent = useCallback(
    (nodeId: string) => {
      const res = upgradeTalentNode(stateRef.current, nodeId);
      if (!res) return;
      ahwaAudio.playUpgrade();
      showToast(
        res.node.isKeystone
          ? `👑 فعّلت التاج الأسطوري «${res.node.name}»!`
          : `✨ طوّرت موهبة «${res.node.shortName}» للمستوى ${res.newRank}/${res.node.maxRank}`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleRespecTalents = useCallback(
    (payWith: 'money' | 'tokens') => {
      const res = respecTalents(stateRef.current, payWith);
      if (!res) return;
      ahwaAudio.playFixChime();
      showToast(
        `🔄 تم استرجاع ${res.refundedPoints.toLocaleString('ar-EG')} نقطة موهبة — اختار طريقك الجديد يا معلم!`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  // Stage 5: Season Pass (30-Day Dual Track, Quests, Rotating Themes & Exclusives)
  const handleUnlockSeasonPremium = useCallback(() => {
    const ok = unlockSeasonPremiumPass(stateRef.current);
    if (!ok) return;
    ahwaAudio.playUpgrade();
    showToast('👑 مبروك! فتحت المسار المميز للموسم بجواهر التميّز!');
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleClaimSeasonTier = useCallback(
    (tier: number, track: 'free' | 'premium') => {
      const res = claimSeasonTierReward(stateRef.current, tier, track, Math.random, Date.now());
      if (!res) return;
      if (res.antiqueReveal) {
        setLastAntiqueReveal(res.antiqueReveal);
      }
      ahwaAudio.playUpgrade();
      showToast(`🎁 استلمت جائزة المستوى ${tier}: ${res.summaryText}`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleClaimSeasonQuest = useCallback(
    (kind: 'daily' | 'weekly', questId: string) => {
      const res = claimSeasonQuest(stateRef.current, kind, questId, false, Date.now());
      if (!res) return;
      ahwaAudio.playCoin();
      showToast(`⭐ كسبت +${res.pointsAdded} نقطة موسم من «${res.quest.title}»!`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleRequestDoubleSeasonQuestAd = useCallback(
    (kind: 'daily' | 'weekly', questId: string, basePoints: number) => {
      ahwaAudio.playClick();
      setPendingAdRequest({
        placement: 'double_season_points',
        customRewardDetail: `مضاعفة نقاط مهمة الموسم من +${basePoints} إلى +${basePoints * 2} نقطة`,
        seasonQuestTarget: { kind, questId },
      });
    },
    []
  );

  const handleRequestDoubleSeasonBoostAd = useCallback(() => {
    ahwaAudio.playClick();
    setPendingAdRequest({
      placement: 'double_season_points',
      customRewardDetail: 'مضاعفة كل نقاط الموسم ×٢ لمدة ١٥ دقيقة كاملة',
    });
  }, []);

  const handleEquipSeasonDecor = useCallback(
    (decorId: string | null) => {
      const ok = equipSeasonDecor(stateRef.current, decorId);
      if (!ok) return;
      ahwaAudio.playClick();
      showToast(decorId ? '🏮 تم عرض الديكور الموسمي في القهوة!' : 'تم إخفاء الديكور الموسمي (البونص الدائم شغّال)');
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleInviteExclusiveSeasonGuest = useCallback(
    (guestId: string) => {
      if (stateRef.current.celebrities?.activeVisit) {
        showToast('فيه ضيف مشهور في القهوة دلوقتي — استقبله الأول يا معلم!');
        return;
      }
      const unlockedGuest = getUnlockedExclusiveGuestById(stateRef.current, guestId);
      if (!unlockedGuest) return;
      const celeb = getCelebrityById(unlockedGuest.id);
      if (!celeb) return;
      startCelebrityVisit(stateRef.current, celeb, Date.now());
      setActivePanel(null);
      setCelebrityVisitOpen(true);
      ahwaAudio.playUpgrade();
      showToast(`⭐ ${celeb.title} شرّف القهوة دلوقتي!`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleStartNextSeason = useCallback(
    (themeId?: SeasonPassThemeId) => {
      const nextTheme = rotateToNextSeasonPass(stateRef.current, themeId, Date.now());
      ahwaAudio.playUpgrade();
      showToast(`${nextTheme.badge} أهلاً بيك في ${nextTheme.name}! مسار ٣٠ يوم جديد بدأ!`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  // Stage 6: Neighborhood Orders Board & Weekly Supply Contracts
  const handlePrepareBoardTray = useCallback(
    (orderId: string) => {
      const res = prepareBoardOrderTray(stateRef.current, orderId);
      if (!res) {
        showToast('محتاج فلوس أكتر لتحضير صينية الطلب ده يا معلم.');
        return;
      }
      ahwaAudio.playClick();
      const itemName = MENU_CONFIG[res.itemId].name;
      showToast(
        res.orderReady
          ? `☕ حضّرت ${itemName} — الطلب جاهز للتسليم دلوقتي!`
          : `☕ حضّرت ${itemName} للصينية (-${res.cost.toLocaleString('ar-EG')} ج)`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleDeliverBoardOrder = useCallback(
    (orderId: string) => {
      const res = deliverBoardOrder(
        stateRef.current,
        orderId,
        updateReputation,
        Math.random,
        Date.now()
      );
      if (!res) return;
      ahwaAudio.playCoin();
      const tokenPart = res.tokensGained > 0 ? ` + ${res.tokensGained} تميّز` : '';
      const rankPart = res.rankUpTitle ? ` 🏆 ترقية: ${res.rankUpTitle}!` : '';
      showToast(
        `📦 سلّمت طلب «${res.order.clientName}»: +${res.totalMoney.toLocaleString('ar-EG')} ج${tokenPart} (سلسلة ${res.newStreak})${rankPart}`
      );
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleDeclineBoardOrder = useCallback(
    (orderId: string) => {
      const ok = declineBoardOrder(stateRef.current, orderId);
      if (!ok) return;
      ahwaAudio.playClick();
      showToast('تم اعتذارك عن الطلب — هيوصلك طلب بديل بعد دقيقة واحدة.');
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleRequestCompleteBoardOrderAd = useCallback((order: NeighborhoodBoardOrder) => {
    ahwaAudio.playClick();
    setPendingAdRequest({
      placement: 'complete_board_order',
      customRewardDetail: `إكمال طلب «${order.clientName}» فوراً وتجهيزه للتسليم`,
      boardOrderId: order.id,
    });
  }, []);

  const handleStartSupplyContract = useCallback(
    (contractId: string) => {
      const cfg = startSupplyContract(stateRef.current, contractId);
      if (!cfg) return;
      ahwaAudio.playUpgrade();
      showToast(`${cfg.badge} تم توقيع «${cfg.title}» — شغّل النصبة واجمع التوريد!`);
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [showToast, syncHud]
  );

  const handleClaimSupplyContract = useCallback(() => {
    const res = claimSupplyContract(
      stateRef.current,
      false,
      updateReputation,
      Math.random,
      Date.now()
    );
    if (!res) return;
    if (res.antiqueReveal) {
      setLastAntiqueReveal(res.antiqueReveal);
    }
    ahwaAudio.playUpgrade();
    const extra = res.antiqueReveal ? ` + تحفة: ${res.antiqueReveal.item.name}` : '';
    showToast(
      `📜 استلمت مكافأة «${res.contract.title}»: +${res.moneyGained.toLocaleString('ar-EG')} ج و+${res.tokensGained} تميّز${extra}!`
    );
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleRequestDoubleContractAd = useCallback(
    (estimatedMoney: number, estimatedTokens: number) => {
      ahwaAudio.playClick();
      setPendingAdRequest({
        placement: 'double_contract_reward',
        customRewardDetail: `مضاعفة مكافأة العقد إلى +${(estimatedMoney * 2).toLocaleString('ar-EG')} ج و+${estimatedTokens * 2} تميّز`,
      });
    },
    []
  );

  // Stage 7: Secret Kitchen / Rush Hour Mini-Game
  const handleCompleteRushHour = useCallback(
    (completedSession: RushHourSession) => {
      const summary = recordRushHourCompletion(stateRef.current, completedSession);
      if (summary.stars >= 2) {
        ahwaAudio.playUpgrade();
      } else {
        ahwaAudio.playCoin();
      }
      saveGameState(stateRef.current);
      syncHud(true);
    },
    [syncHud]
  );

  const handleClaimRushHourNormal = useCallback(() => {
    const res = claimRushHourReward(
      stateRef.current,
      false,
      updateReputation,
      Math.random,
      Date.now()
    );
    if (!res) return;
    if (res.antiqueReveal) {
      setLastAntiqueReveal(res.antiqueReveal);
    }
    ahwaAudio.playUpgrade();
    const extra = res.antiqueReveal ? ` + تحفة: ${res.antiqueReveal.item.name}` : '';
    const rankPart = res.rankUpTitle ? ` 👑 ترقية: ${res.rankUpTitle}!` : '';
    showToast(
      `🔥 استلمت مكافأة المطبخ السري: +${res.moneyGained.toLocaleString('ar-EG')} ج و+${res.tokensGained} تميّز${extra}${rankPart}`
    );
    saveGameState(stateRef.current);
    syncHud(true);
  }, [showToast, syncHud]);

  const handleRequestDoubleRushAd = useCallback(
    (estimatedMoney: number, estimatedTokens: number) => {
      ahwaAudio.playClick();
      setPendingAdRequest({
        placement: 'double_rush_stars',
        customRewardDetail: `مضاعفة مكافأة المطبخ السري إلى +${(estimatedMoney * 2).toLocaleString('ar-EG')} ج و+${estimatedTokens * 2} تميّز`,
      });
    },
    []
  );

  const handleMarkAllRead = useCallback(() => {
    stateRef.current.notifications = stateRef.current.notifications.map((n) => ({ ...n, read: true }));
    saveGameState(stateRef.current);
    syncHud();
  }, [syncHud]);

  const handleSimulateOfflineBreak = useCallback(
    (seconds: number) => {
      const now = Date.now();
      const report = calculateOfflineProgress(stateRef.current, seconds, now);
      if (!report) return;
      stateRef.current = applyOfflineReport(stateRef.current, report, now);
      setActivePanel(null);
      setPendingOfflineReport(report);
      ahwaAudio.playUpgrade();
      saveGameState(stateRef.current);
      syncHud();
    },
    [syncHud]
  );

  const unreadNotifications = hudState.notifications.filter((n) => !n.read).length;
  const claimableRewards = countClaimableRewards(hudState);
  const readyBoardOrdersCount = countNeighborhoodBoardActionable(hudState);
  const secretKitchenReady = isSecretKitchenReady(hudState);
  const secretKitchenCooldown = Math.ceil(hudState.secretKitchen?.cooldownSeconds ?? 0);
  const inventoryAlerts = getInventoryAlerts(hudState);
  const inventoryAlertCount = inventoryAlerts.empty.length + inventoryAlerts.low.length;
  const activeResearchJob = hudState.research?.activeJob ?? null;
  const activeTutorialStep =
    screenState === 'playing' &&
    !buildModeActive &&
    activePanel === null &&
    activeStoryboard === null &&
    activeCutscene === null &&
    pendingOfflineReport === null &&
    !celebrityVisitOpen &&
    !economicEventModalOpen &&
    pendingAdRequest === null &&
    isTutorialActive(hudState)
      ? getCurrentTutorialStep(hudState)
      : null;

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1b120c]">
      {/* Live 2.5D Isometric Egyptian Ahwa Canvas */}
      <AhwaCanvas
        stateRef={stateRef}
        runtimeRef={runtimeRef}
        screenStateRef={screenStateRef}
        screenState={screenState}
        isMobileLayout={displayLayout.isMobile}
        graphicsQuality={hudState.graphicsQuality ?? 'high'}
        buildModeActive={buildModeActive}
        selectedFurnitureId={selectedFurnitureId}
        placingFurnitureKind={placingFurnitureKind}
        onBuildCanvasTap={handleBuildCanvasTap}
        isOverlayOpen={
          activePanel !== null ||
          pendingOfflineReport !== null ||
          activeCutscene !== null ||
          activeStoryboard !== null ||
          celebrityVisitOpen ||
          economicEventModalOpen ||
          pendingAdRequest !== null ||
          selectedLockedBlockId !== null
        }
        onHudSync={syncHud}
        onNpcClick={handleNpcCanvasClick}
        onPetClick={handlePetClick}
        onCelebrityClick={handleCelebrityCanvasClick}
        onLockedBlockClick={(blockId) => {
          setSelectedLockedBlockId(blockId);
        }}
      />

      {/* Title Screen Overlay */}
      {screenState === 'title' && (
        <TitleScreen
          hasSave={hasSave}
          displayMode={hudState.displayMode ?? 'auto'}
          resolvedLayout={displayLayout}
          onChangeDisplayMode={handleChangeDisplayMode}
          onStart={startGame}
          onResetAndStart={resetAndStart}
        />
      )}

      {/* Active Gameplay HUD (hidden during Build Mode for unobstructed designing) */}
      {screenState !== 'title' && !buildModeActive && (
        <>
          <TopHud
            state={hudState}
            activeCustomerCount={activeCustomers}
            unreadNotifications={unreadNotifications}
            claimableRewards={claimableRewards}
            isMobileLayout={displayLayout.isMobile}
            onOpenStory={(initialTab = 'story') => {
              ahwaAudio.playClick();
              setStoryInitialTab(initialTab);
              openPanelWithHint(activePanel === 'story' ? null : 'story');
            }}
            onOpenCelebrities={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'celebrities' ? null : 'celebrities');
            }}
            onOpenActiveCelebrityVisit={() => {
              ahwaAudio.playClick();
              setActivePanel(null);
              setCelebrityVisitOpen(true);
            }}
            onOpenEvents={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'events' ? null : 'events');
            }}
            onOpenActiveEconomicEvent={() => {
              ahwaAudio.playClick();
              setActivePanel(null);
              setEconomicEventModalOpen(true);
            }}
            onOpenAntiques={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'antiques' ? null : 'antiques');
            }}
            onOpenTalents={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'talents' ? null : 'talents');
            }}
            onOpenSeasonPass={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'season_pass' ? null : 'season_pass');
            }}
            onClaimDerbyReward={handleClaimDerbyReward}
            onClaimEmergency={() => {
              const emg = stateRef.current.missions.activeEmergency;
              if (emg) {
                handleClaimMissionReward('emergency', emg.id);
              }
            }}
            onOpenNotifications={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'notifications' ? null : 'notifications');
            }}
            onOpenSettings={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'settings' ? null : 'settings');
            }}
            onOpenWeather={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'weather' ? null : 'weather');
            }}
            onOpenMap={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'map' ? null : 'map');
            }}
            onOpenReports={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'reports' ? null : 'reports');
            }}
            onOpenInventory={() => {
              ahwaAudio.playClick();
              openPanelWithHint(activePanel === 'inventory' ? null : 'inventory');
            }}
            onToggleMute={toggleMute}
            onPause={() => {
              ahwaAudio.playClick();
              setScreenState('paused');
            }}
          />

          {/* Subtle Toast Notification */}
          {toastMessage && (() => {
            const hasLiveHudBanner = Boolean(
              hudState.economicEvents?.activeEventId ||
                hudState.celebrities?.activeVisit ||
                hudState.derbyMatch?.active ||
                (hudState.derbyMatch && !hudState.derbyMatch.rewardClaimed) ||
                hudState.missions?.activeEmergency
            );
            const topClass = displayLayout.isMobile
              ? hasLiveHudBanner
                ? 'top-36'
                : 'top-24'
              : hasLiveHudBanner
              ? 'top-32 whitespace-nowrap'
              : 'top-20 whitespace-nowrap';
            return (
              <div
                role="status"
                aria-live="polite"
                className={`fixed left-1/2 -translate-x-1/2 z-30 px-4 sm:px-5 py-2 rounded-xl bg-[#174837] border border-[#d49b38] text-[#fff8e7] text-xs sm:text-sm font-bold shadow-[0_10px_28px_rgba(0,0,0,0.6)] pointer-events-none max-w-[92vw] text-center ${topClass}`}
              >
                {toastMessage}
              </div>
            );
          })()}

          {/* Floating Bottom-Right Quick Buttons: 2x2 Grid (Inventory, Research, Build Mode, Secret Kitchen) */}
          {screenState === 'playing' && activePanel === null && (
            <div
              data-testid="floating-quick-actions"
              className={`fixed z-20 grid grid-cols-2 gap-1.5 ${
                displayLayout.isMobile
                  ? mistakeCustomers.length > 0
                    ? 'right-2.5 bottom-[134px]'
                    : 'right-2.5 bottom-[68px]'
                  : 'right-4 bottom-24'
              }`}
            >
              <button
                type="button"
                data-testid="open-inventory"
                onClick={() => {
                  ahwaAudio.playClick();
                  openPanelWithHint('inventory');
                }}
                aria-label="المخزون والموردين"
                className={`relative flex items-center justify-center gap-1.5 rounded-xl border-2 font-extrabold shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-all active:scale-95 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#fde68a] ${
                  displayLayout.isMobile
                    ? 'px-2.5 py-2 text-[11px]'
                    : 'px-3 py-2 text-xs sm:text-sm'
                } ${
                  inventoryAlerts.empty.length > 0
                    ? 'bg-[#5c1814]/95 hover:bg-[#731f1a] border-[#f87171] text-[#fee2e2]'
                    : inventoryAlerts.low.length > 0
                    ? 'bg-[#45230e]/95 hover:bg-[#592d12] border-[#fbbf24] text-[#fef3c7]'
                    : 'bg-[#2a1d12]/95 hover:bg-[#3a2819] border-[#d49b38]/75 text-[#fde68a]'
                }`}
              >
                <span className="text-sm leading-none" aria-hidden="true">
                  📦
                </span>
                <span>المخزون</span>
                {inventoryAlertCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums ${
                      inventoryAlerts.empty.length > 0
                        ? 'bg-[#ef4444] text-white'
                        : 'bg-[#f59e0b] text-[#1a110b]'
                    }`}
                  >
                    {inventoryAlertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                data-testid="open-research"
                onClick={() => {
                  ahwaAudio.playClick();
                  openPanelWithHint('research');
                }}
                aria-label="أبحاث وتطوير القهوة"
                className={`relative flex items-center justify-center gap-1.5 rounded-xl border-2 font-extrabold shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-all active:scale-95 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#fde68a] ${
                  displayLayout.isMobile
                    ? 'px-2.5 py-2 text-[11px]'
                    : 'px-3 py-2 text-xs sm:text-sm'
                } ${
                  activeResearchJob
                    ? 'bg-[#172844]/95 hover:bg-[#1e3559] border-[#60a5fa] text-[#dbeafe]'
                    : 'bg-[#1b2234]/95 hover:bg-[#242e47] border-[#60a5fa]/65 text-[#bfdbfe]'
                }`}
              >
                <span className="text-sm leading-none" aria-hidden="true">
                  🔬
                </span>
                <span>الأبحاث</span>
                {activeResearchJob && (
                  <span className="px-1.5 py-0.5 rounded bg-[#0f172a] text-[#93c5fd] text-[10px] font-extrabold tabular-nums">
                    {Math.ceil(activeResearchJob.remainingSeconds)}ث
                  </span>
                )}
              </button>

              <button
                type="button"
                data-testid="open-build-mode"
                onClick={handleEnterBuildMode}
                aria-label="وضع البناء وتصميم القهوة"
                className={`flex items-center justify-center gap-1.5 rounded-xl border-2 bg-[#173529]/95 hover:bg-[#1f4838] border-[#4ade80]/80 text-[#dcfce7] font-extrabold shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-all active:scale-95 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#fde68a] ${
                  displayLayout.isMobile
                    ? 'px-2.5 py-2 text-[11px]'
                    : 'px-3 py-2 text-xs sm:text-sm'
                }`}
              >
                <span className="text-sm leading-none" aria-hidden="true">
                  🛠️
                </span>
                <span>وضع البناء</span>
              </button>

              <button
                type="button"
                data-testid="open-secret-kitchen"
                onClick={() => {
                  ahwaAudio.playClick();
                  openPanelWithHint('secret_kitchen');
                }}
                aria-label="المطبخ السري — تحدي ساعة الذروة"
                className={`flex items-center justify-center gap-1.5 rounded-xl border-2 font-extrabold shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-all active:scale-95 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#fde68a] ${
                  displayLayout.isMobile
                    ? 'px-2.5 py-2 text-[11px]'
                    : 'px-3 py-2 text-xs sm:text-sm'
                } ${
                  secretKitchenReady
                    ? 'bg-[#3c1c0c]/95 hover:bg-[#522610] border-[#f59e0b] text-[#fef08a]'
                    : 'bg-[#211610]/95 hover:bg-[#2f2017] border-[#c89b3c]/50 text-[#e8d9c0]'
                }`}
              >
                <span className="text-sm leading-none" aria-hidden="true">
                  🔥
                </span>
                <span>المطبخ السري</span>
                {hudState.secretKitchen?.pendingSummary && !hudState.secretKitchen.pendingSummary.claimed ? (
                  <span className="px-1.5 py-0.5 rounded bg-[#22c55e] text-[#052e16] text-[10px] font-extrabold">
                    مكافأة
                  </span>
                ) : secretKitchenReady ? (
                  <span className="w-2 h-2 rounded-full bg-[#4ade80]" aria-hidden="true" />
                ) : secretKitchenCooldown > 0 ? (
                  <span className="text-[10px] text-[#fdba74] tabular-nums">
                    {secretKitchenCooldown}ث
                  </span>
                ) : null}
              </button>
            </div>
          )}

          <BottomDock
            activePanel={activePanel}
            isMobileLayout={displayLayout.isMobile}
            onSelectPanel={(panel) => {
              ahwaAudio.playClick();
              if (panel === 'npcs') setDialogNpcId('hajj');
              openPanelWithHint(panel);
            }}
            unpaidWages={hudState.unpaidWages}
            readyBoardOrdersCount={readyBoardOrdersCount}
            mistakeCustomers={mistakeCustomers}
            onFixMistake={handleFixMistake}
          />
        </>
      )}

      {/* Wave 1: Build Mode Live Overlay HUD */}
      {screenState === 'playing' && buildModeActive && (
        <BuildModeBar
          state={hudState}
          isMobileLayout={displayLayout.isMobile}
          selectedItemId={selectedFurnitureId}
          placingKind={placingFurnitureKind}
          undoCount={buildUndoStack.length}
          errorHint={buildErrorHint}
          onSelectItem={setSelectedFurnitureId}
          onStartPlacingKind={(kind) => {
            setPlacingFurnitureKind(kind);
            if (kind) setSelectedFurnitureId(null);
            setBuildErrorHint(null);
          }}
          onRotateSelected={handleBuildRotate}
          onSellSelected={handleBuildSell}
          onNudgeSelected={handleBuildNudge}
          onSelectFloorTheme={handleSelectFloorTheme}
          onSelectWallTheme={handleSelectWallTheme}
          onUndo={handleBuildUndo}
          onExit={handleExitBuildMode}
        />
      )}

      {/* Wave 1: Interactive Moallem Tutorial Overlay */}
      {activeTutorialStep && (
        <TutorialOverlay
          step={activeTutorialStep}
          stepIndex={hudState.tutorial.currentStepIndex}
          isMobileLayout={displayLayout.isMobile}
          onNext={handleAdvanceTutorial}
          onSkip={handleSkipTutorial}
        />
      )}

      {/* Wave 1: First-Time Feature Hint Banner */}
      {activeFeatureHint && (
        <FeatureHintToast
          hint={activeFeatureHint}
          placement={activePanel ? 'bottom' : 'top'}
          onDismiss={() => setActiveFeatureHint(null)}
        />
      )}

      {/* Management Modals */}
      {screenState === 'playing' && activePanel === 'menu' && (
        <MenuModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onChangePrice={handleChangePrice}
          onUnlockItem={handleUnlockMenuItem}
          onOpenInventory={() => {
            ahwaAudio.playClick();
            openPanelWithHint('inventory');
          }}
        />
      )}

      {screenState === 'playing' && activePanel === 'inventory' && (
        <InventoryModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onSelectSupplier={handleSelectSupplier}
          onBuyMaterial={handleBuyMaterial}
          onRestockAllLow={handleRestockAllLow}
          onUpgradeStorage={handleUpgradeStorage}
          adsEnabled={remoteConfig.ads.enabled}
          dailyAdRemaining={dailyAdCheck.remainingToday}
          onAdOpportunityShown={() => handleLogAdOpportunity('instant_restock')}
          onRequestInstantRestockAd={() =>
            setPendingAdRequest({
              placement: 'instant_restock',
              customRewardDetail: 'ملء جميع الخامات الناقصة في المخزن مجاناً ١٠٠٪',
            })
          }
        />
      )}

      {screenState === 'playing' && activePanel === 'research' && (
        <ResearchModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onStartResearch={handleStartResearch}
          adsEnabled={remoteConfig.ads.enabled}
          dailyAdRemaining={dailyAdCheck.remainingToday}
          onAdOpportunityShown={() => handleLogAdOpportunity('speedup_research')}
          onRequestSpeedupResearchAd={() =>
            setPendingAdRequest({
              placement: 'speedup_research',
              customRewardDetail: 'تقليل ٥٠٪ من الوقت المتبقي للبحث النشط فوراً',
            })
          }
        />
      )}

      {screenState === 'playing' && activePanel === 'staff' && (
        <StaffModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onUpgradeStaff={handleUpgradeStaff}
          onPayWages={handlePayWages}
          onGiveTeaBreak={handleStaffTeaBreak}
          onGiveBonusBoost={handleStaffBonusBoost}
          onSetWageBonusLevel={handleSetStaffWageBonus}
        />
      )}

      {screenState === 'playing' && activePanel === 'expansion' && (
        <ExpansionModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onBuyTable={handleBuyTable}
          onUpgradeNasba={handleUpgradeNasba}
          onBuySidewalkPermit={handleBuySidewalkPermit}
          onUnlockRooftop={handleUnlockRooftop}
          onBuyTv={handleBuyTv}
          onOpenBuildMode={handleEnterBuildMode}
        />
      )}

      {screenState === 'playing' && activePanel === 'map' && (
        <CairoMapModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onSelectOrUnlockBranch={handleSelectOrUnlockBranch}
        />
      )}

      {screenState === 'playing' && activePanel === 'branches' && (
        <BranchesAndCarsModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onOpenMap={() => {
            ahwaAudio.playClick();
            setActivePanel('map');
          }}
          onSelectOrUnlockBranch={handleSelectOrUnlockBranch}
          onSwitchSpecialization={handleSwitchSpecialization}
          onBuyOrEquipCar={handleBuyOrEquipCar}
        />
      )}

      {screenState === 'playing' && activePanel === 'npcs' && (
        <NpcDialogModal
          state={hudState}
          initialNpcId={dialogNpcId}
          onClose={() => setActivePanel(null)}
          onBuyPermit={handleBuySidewalkPermit}
          onPayInspectorFine={handlePayInspectorFine}
          onHelpGrocerRecharge={handleHelpGrocerRecharge}
          onApplyMoodGift={(delta) => {
            stateRef.current.reputation = updateReputation(stateRef.current.reputation, delta);
            saveGameState(stateRef.current);
            syncHud();
          }}
        />
      )}

      {screenState === 'playing' && activePanel === 'story' && (
        <StoryMissionsModal
          state={hudState}
          initialTab={storyInitialTab}
          onClose={() => setActivePanel(null)}
          onPayDebt={handlePayDebt}
          onCompleteChapter={handleCompleteChapter}
          onChooseEnding={handleChooseEnding}
          onWatchChapterIntro={handleWatchChapterIntro}
          onHelpGrocerRecharge={handleHelpGrocerRecharge}
          onClaimReward={handleClaimMissionReward}
          onPerformPrestige={handlePerformPrestige}
          onOpenStoryboardGallery={() => {
            ahwaAudio.playClick();
            openPanelWithHint('storyboard_gallery');
          }}
        />
      )}

      {screenState === 'playing' && activePanel === 'notifications' && (
        <NotificationsModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onMarkAllRead={handleMarkAllRead}
          onSimulateOfflineBreak={handleSimulateOfflineBreak}
        />
      )}

      {activePanel === 'settings' && (
        <SettingsModal
          state={hudState}
          resolvedLayout={displayLayout}
          onClose={() => setActivePanel(null)}
          onChangeDisplayMode={handleChangeDisplayMode}
          onChangeGraphicsQuality={handleChangeGraphicsQuality}
          onToggleMute={toggleMute}
          onToggleMusic={handleToggleMusic}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onSelectTrack={handleSelectTrack}
          onImportSaveText={handleImportSaveText}
          onRestartTutorial={handleRestartTutorial}
          onResetGame={resetAndStart}
          analyticsConsent={analyticsConsent}
          onChangeAnalyticsConsent={handleChangeAnalyticsConsent}
          onOpenFeedback={() => {
            ahwaAudio.playClick();
            setFeedbackModalOpen(true);
          }}
        />
      )}

      {activePanel === 'reports' && (
        <FinancialReportsModal
          state={hudState}
          onClose={() => setActivePanel(null)}
        />
      )}

      {activePanel === 'storyboard_gallery' && (
        <StoryboardGalleryModal
          state={hudState}
          onSelectSequence={handlePlayStoryboard}
          onClose={() => setActivePanel(null)}
        />
      )}

      {screenState === 'playing' && activePanel === 'weather' && (
        <WeatherModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onSelectWeather={handleSelectWeather}
          onToggleAutoCycle={handleToggleWeatherAutoCycle}
          onSelectSeason={handleSelectSeason}
          onToggleSeasonAutoCycle={handleToggleSeasonAutoCycle}
        />
      )}

      {screenState === 'playing' && activePanel === 'celebrities' && (
        <CelebrityGuestsModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onOpenActiveVisit={() => {
            ahwaAudio.playClick();
            setActivePanel(null);
            setCelebrityVisitOpen(true);
          }}
          onRequestSummonRareAd={() => {
            ahwaAudio.playClick();
            setPendingAdRequest({
              placement: 'summon_rare_celebrity',
              customRewardDetail: 'زيارة فورية لضيف نادر أو أسطوري + بقشيش ضخم وتوقيع للألبوم',
            });
          }}
          onBuyTv={handleBuyTv}
          onStartDerbyMatch={handleStartDerbyMatch}
          onClaimDerbyReward={handleClaimDerbyReward}
        />
      )}

      {/* Active Celebrity Guest Interactive Visit Modal */}
      {screenState === 'playing' && celebrityVisitOpen && hudState.celebrities?.activeVisit && (
        <CelebrityVisitModal
          state={hudState}
          onClose={() => setCelebrityVisitOpen(false)}
          onServeSpecialDrink={handleServeCelebrityDrink}
          onAnswerQuestion={handleAnswerCelebrityQuestion}
          onTakeSelfie={handleTakeCelebritySelfie}
          onCollectReward={() => handleCollectCelebrityReward(false)}
          onRequestDoubleTipAd={(estimatedBaseTip) => {
            ahwaAudio.playClick();
            setPendingAdRequest({
              placement: 'double_celebrity_tip',
              customRewardDetail: `مضاعفة البقشيش من ${estimatedBaseTip.toLocaleString('ar-EG')} ج إلى ${(estimatedBaseTip * 2).toLocaleString('ar-EG')} ج`,
            });
          }}
        />
      )}

      {screenState === 'playing' && activePanel === 'events' && (
        <EventsLedgerModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onOpenActiveEvent={() => {
            ahwaAudio.playClick();
            setActivePanel(null);
            setEconomicEventModalOpen(true);
          }}
          onTriggerEventNow={handleTriggerEconomicEventNow}
        />
      )}

      {screenState === 'playing' && activePanel === 'antiques' && (
        <AntiquesAlbumModal
          state={hudState}
          lastReveal={lastAntiqueReveal}
          onClearReveal={() => setLastAntiqueReveal(null)}
          onClose={() => setActivePanel(null)}
          onClaimDailyGift={handleClaimDailyAntiqueGift}
          onOpenCrate={handleOpenAntiqueCrate}
          onCraftWithShards={handleCraftAntique}
          onRequestFreeCrateAd={handleRequestFreeCrateAd}
        />
      )}

      {screenState === 'playing' && activePanel === 'talents' && (
        <TalentTreeModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onUpgradeTalent={handleUpgradeTalent}
          onRespecTalents={handleRespecTalents}
        />
      )}

      {screenState === 'playing' && activePanel === 'season_pass' && (
        <SeasonPassModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onUnlockPremium={handleUnlockSeasonPremium}
          onClaimTierReward={handleClaimSeasonTier}
          onClaimQuest={handleClaimSeasonQuest}
          onRequestDoubleQuestAd={handleRequestDoubleSeasonQuestAd}
          onRequestDoubleBoostAd={handleRequestDoubleSeasonBoostAd}
          onEquipDecor={handleEquipSeasonDecor}
          onInviteExclusiveGuest={handleInviteExclusiveSeasonGuest}
          onStartNextSeason={handleStartNextSeason}
        />
      )}

      {screenState === 'playing' && activePanel === 'neighborhood_board' && (
        <NeighborhoodBoardModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onPrepareTray={handlePrepareBoardTray}
          onDeliverOrder={handleDeliverBoardOrder}
          onDeclineOrder={handleDeclineBoardOrder}
          onRequestCompleteOrderAd={handleRequestCompleteBoardOrderAd}
          onStartContract={handleStartSupplyContract}
          onClaimContract={handleClaimSupplyContract}
          onRequestDoubleContractAd={handleRequestDoubleContractAd}
        />
      )}

      {screenState === 'playing' && activePanel === 'secret_kitchen' && (
        <SecretKitchenModal
          state={hudState}
          onClose={() => setActivePanel(null)}
          onCompleteRun={handleCompleteRushHour}
          onClaimRewardNormal={handleClaimRushHourNormal}
          onRequestDoubleRewardAd={handleRequestDoubleRushAd}
        />
      )}

      {/* Active Economic Crisis / Neighborhood Decision Modal */}
      {screenState === 'playing' &&
        economicEventModalOpen &&
        (hudState.economicEvents?.activeEventId || hudState.economicEvents?.lastDecision) && (
          <EconomicEventModal
            state={hudState}
            onChooseOption={handleChooseEconomicOption}
            onRequestRetryDecisionAd={handleRequestRetryDecisionAd}
            onFinishOutcome={handleFinishEconomicOutcome}
            onClose={() => setEconomicEventModalOpen(false)}
          />
        )}

      {/* Respectful Opt-In Rewarded Ad Modal (AdService) */}
      {screenState === 'playing' && pendingAdRequest && (
        <AdRewardModal
          placement={pendingAdRequest.placement}
          adState={hudState.adState}
          customRewardDetail={pendingAdRequest.customRewardDetail}
          remoteAdsEnabled={
            pendingAdRequest.placement === 'double_offline_earnings' ||
            pendingAdRequest.placement === 'instant_restock' ||
            pendingAdRequest.placement === 'speedup_research'
              ? remoteConfig.ads.enabled
              : true
          }
          dailyCap={
            pendingAdRequest.placement === 'double_offline_earnings' ||
            pendingAdRequest.placement === 'instant_restock' ||
            pendingAdRequest.placement === 'speedup_research'
              ? remoteConfig.ads.dailyCap
              : undefined
          }
          dailyWatchedToday={dailyAdsWatched}
          onComplete={handleCompleteAdReward}
          onCancel={() => setPendingAdRequest(null)}
        />
      )}

      {/* Wave 1: Fullscreen Storyboard Viewer */}
      {activeStoryboard && (
        <StoryboardModal
          sequence={activeStoryboard}
          readingSpeed={hudState.storyboard?.readingSpeed ?? 'normal'}
          autoAdvance={hudState.storyboard?.autoAdvance ?? true}
          onChangeSpeed={handleChangeStoryboardSpeed}
          onToggleAutoAdvance={handleToggleStoryboardAuto}
          onFinish={() => {
            ahwaAudio.playClick();
            const s = stateRef.current;
            ahwaAudio.configure({
              muted: s.muted,
              musicEnabled: s.musicEnabled,
              musicVolume: s.musicVolume,
              sfxVolume: s.sfxVolume,
              musicTrack: s.musicTrack,
            });
            setActiveStoryboard(null);
          }}
        />
      )}

      {/* Chapter Intro / Outro Cutscene Modal */}
      {screenState === 'playing' && activeCutscene && (
        <StoryCutsceneModal
          cutscene={activeCutscene}
          onFinish={() => {
            ahwaAudio.playClick();
            setActiveCutscene(null);
          }}
        />
      )}

      {/* Offline Welcome-Back Summary Modal */}
      {screenState === 'playing' && pendingOfflineReport && (
        <OfflineSummaryModal
          report={pendingOfflineReport}
          onCollect={() => {
            ahwaAudio.playCoin();
            setPendingOfflineReport(null);
          }}
          adsEnabled={remoteConfig.ads.enabled}
          dailyAdRemaining={dailyAdCheck.remainingToday}
          onAdOpportunityShown={() => handleLogAdOpportunity('double_offline_earnings')}
          onRequestDoubleOfflineAd={() =>
            setPendingAdRequest({
              placement: 'double_offline_earnings',
              customRewardDetail: `مكافأة إضافية: +${pendingOfflineReport.earnedMoney.toLocaleString('ar-EG')} ج`,
            })
          }
        />
      )}

      {/* Pause Modal */}
      {screenState === 'paused' &&
        activePanel !== 'settings' &&
        activePanel !== 'reports' &&
        activePanel !== 'storyboard_gallery' && (
          <PauseModal
            state={hudState}
            onResume={() => {
              ahwaAudio.playClick();
              setScreenState('playing');
            }}
            onOpenSettings={() => {
              ahwaAudio.playClick();
              setActivePanel('settings');
            }}
            onOpenReports={() => {
              ahwaAudio.playClick();
              openPanelWithHint('reports');
            }}
            onOpenStoryboardGallery={() => {
              ahwaAudio.playClick();
              openPanelWithHint('storyboard_gallery');
            }}
            onReturnToTitle={() => {
              ahwaAudio.playClick();
              setActivePanel(null);
              setScreenState('title');
            }}
            onResetGame={resetAndStart}
          />
        )}

      {/* Phase A: First-time Anonymous Analytics Consent Modal */}
      {analyticsConsent === null && !shouldAutostart() && (
        <AnalyticsConsentModal
          onAccept={() => handleChangeAnalyticsConsent('accepted')}
          onDecline={() => handleChangeAnalyticsConsent('declined')}
        />
      )}

      {/* Phase A: Player Suggestion / Bug Feedback Modal */}
      {feedbackModalOpen && (
        <FeedbackModal
          onClose={() => setFeedbackModalOpen(false)}
          onSubmit={handleSubmitPlayerFeedback}
        />
      )}

      {/* Phase B: Remote Config Overlays (Maintenance, Force/Optional Update, One-Time Announcement) */}
      <RemoteConfigOverlays
        evaluated={evaluatedRemoteConfig}
        optionalUpdateDismissed={optionalUpdateDismissed}
        onDismissOptionalUpdate={() => setOptionalUpdateDismissed(true)}
        onDismissAnnouncement={handleDismissAnnouncement}
        onExportSaveText={handleExportSaveForOverlay}
        onRetryCheck={handleRetryRemoteConfig}
      />

      {/* Stage 1: District Block License & Progression Unlock Modal */}
      {selectedLockedBlockId && (
        <BlockUnlockModal
          state={hudState}
          blockId={selectedLockedBlockId}
          onUnlock={(blockId, method) => {
            const branchId = stateRef.current.activeBranch;
            const res = unlockWorldBlock(stateRef.current, branchId, blockId, method);
            if (!res.ok) {
              showToast(res.reason ?? 'مش قادر تفتح المنطقة دلوقتي.');
              return;
            }
            if (res.costPaid > 0) {
              recordExpenseInReports(res.state, res.costPaid, 'upgrade');
            }
            stateRef.current = res.state;
            saveGameState(stateRef.current);
            ahwaAudio.playCoin();
            const blockName =
              getDistrictWorld(branchId).blocksById[blockId]?.nameAr ?? 'المنطقة الجديدة';
            showToast(`مبروك يا معلم! تم فتح «${blockName}» بنجاح 🗺️`);
            setSelectedLockedBlockId(null);
            syncHud(true);
          }}
          onClose={() => setSelectedLockedBlockId(null)}
        />
      )}

      {/* PWA Versioned Update Banner & Offline Mode Indicator */}
      <PwaUpdateBanner />
      <OfflineIndicator />
    </main>
  );
}
