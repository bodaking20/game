export type GameScreenState = 'title' | 'playing' | 'paused';

export type MenuItemId =
  | 'tea'
  | 'coffee'
  | 'sahlab'
  | 'cold_drinks'
  | 'shisha_regular'
  | 'shisha_fruit'
  | 'shisha_vip';

export type StaffRole = 'barista' | 'sabi' | 'floor_keeper' | 'shisha_master';

export type BranchId = 'imbaba' | 'downtown' | 'warraq' | 'bulaq' | 'zamalek';

export type CarId = 'none' | 'fiat_128' | 'peugeot_504' | 'shahine' | 'mercedes_shabah' | 'range_rover';

export type NpcId = 'inspector' | 'grocer' | 'fruiterer' | 'neighbor';

export type MusicTrackId = 'tarab' | 'lotus';

export type WeatherId = 'sunny' | 'breeze' | 'ramadan_night' | 'khamasin';

export type DisplayMode = 'auto' | 'mobile' | 'desktop';

export interface WeatherConfig {
  id: WeatherId;
  name: string;
  shortLabel: string;
  description: string;
  trafficMultiplier: number; // affects customer spawn rate
  moodBonus: number; // added to shop mood
  tipBonusMultiplier: number;
  lighting: {
    backdrop: string;
    ambientGlowColor: string;
    ambientGlowAlpha: number;
    sunBeamAlpha: number;
    lanternBoost: number; // 1 = normal, 2 = bright Ramadan lanterns
    hazeColor?: string;
    showRamadanDecor: boolean;
    showStars: boolean;
  };
}

export interface MenuItemConfig {
  id: MenuItemId;
  name: string;
  category: 'hot' | 'cold' | 'shisha';
  variants: string[];
  basePrice: number;
  minPrice: number;
  maxPrice: number;
  basePrepSeconds: number;
  unlockCost: number;
  unlockedByDefault: boolean;
  requiresShishaMaster?: boolean;
  description: string;
}

export interface StaffTierConfig {
  level: number;
  title: string;
  name: string;
  dailyWage: number;
  upgradeCost: number;
  speedMultiplier: number; // higher = faster
  mistakeReduction: number; // 0..0.95 reduction on base mistake chance
  moodBonus: number; // 0..35 mood points
  description: string;
}

export interface BranchConfig {
  id: BranchId;
  name: string;
  subtitle: string;
  unlockCost: number;
  priceToleranceMultiplier: number;
  trafficMultiplier: number;
  tipMultiplier: number;
  styleTier: 'baladi' | 'classic' | 'corniche' | 'lively' | 'luxury';
  floorPalette: {
    tileA: string;
    tileB: string;
    accent: string;
    wallMain: string;
    wallTrim: string;
    sidewalk: string;
    signBg: string;
  };
}

export interface CarConfig {
  id: CarId;
  name: string;
  nickname: string;
  cost: number;
  prestigeBonus: number; // flat reputation attraction bonus
  color: string;
  accentColor: string;
  description: string;
}

export interface NpcDialogueNode {
  id: string;
  text: string;
  options: {
    label: string;
    response: string;
    moodEffect?: number;
    action?: 'buy_permit' | 'pay_fine' | 'close';
  }[];
}

export interface NpcConfig {
  id: NpcId;
  name: string;
  roleTitle: string;
  shirtColor: string;
  pantsColor: string;
  skinTone: string;
  hasHat?: 'cap' | 'taqiya' | 'fez' | 'none';
  isoX: number;
  isoY: number;
  dialogues: NpcDialogueNode[];
}

export type CustomerStatus =
  | 'entering'
  | 'waiting_order'
  | 'preparing'
  | 'mistake'
  | 'serving'
  | 'drinking'
  | 'leaving_happy'
  | 'leaving_angry';

export type CustomerTypeId =
  | 'student'
  | 'employee'
  | 'elder'
  | 'girl'
  | 'microbus_driver'
  | 'vip'
  | 'abdelrahman';

export type DialogueCharacterId =
  | 'moallem'
  | 'sabi'
  | 'hajj'
  | 'inspector'
  | 'neighbor'
  | 'grocer'
  | 'fruiterer'
  | 'kiosk'
  | 'hassan'
  | 'sheikh';

export type SeasonId =
  | 'ordinary'
  | 'ramadan'
  | 'ahly_match'
  | 'thanawya'
  | 'sham_el_nessim'
  | 'moulid';

export type StaffTraitId = 'fast' | 'loyal' | 'lazy' | 'artisan' | 'energetic';

export interface StaffProfileState {
  trait: StaffTraitId;
  mood: number; // 0..100
  energy: number; // 0..100
  wageBonusLevel: number; // 0, 1, 2
  onStrike: boolean;
}

export interface PetInteractionState {
  catCooldown: number; // seconds remaining
  birdsCooldown: number; // seconds remaining
  catFedCount: number;
  birdsFedCount: number;
}

export interface PrestigeState {
  level: number;
  totalPrestiges: number;
  lifetimeAllTimeEarned: number;
}

export type AdPlacementId =
  | 'double_celebrity_tip'
  | 'summon_rare_celebrity'
  | 'retry_decision'
  | 'double_season_points'
  | 'complete_board_order'
  | 'double_contract_reward'
  | 'double_rush_stars'
  | 'free_antique_crate'
  | 'double_offline_earnings'
  | 'instant_restock'
  | 'speedup_research';

export interface AdServiceState {
  recentTimestamps: number[];
  lastAdAt: number;
  totalAdsWatched: number;
}

export type CelebrityCategory = 'football' | 'actors' | 'singers' | 'others';
export type CelebrityRarity = 'common' | 'rare' | 'legendary';
export type CelebrityEntranceType = 'car' | 'bodyguards' | 'crowd' | 'camera_crew';

export interface ActiveCelebrityVisit {
  guestId: string;
  arrivedAt: number;
  remainingSeconds: number;
  servedSpecialDrink: boolean;
  answeredQuestion: boolean;
  chosenAnswerIndex: number | null;
  answerBonusTip: number;
  tookSelfie: boolean;
  collectedReward: boolean;
  doubledTipWithAd: boolean;
}

export interface CelebrityAutograph {
  guestId: string;
  guestTitle: string;
  title: string;
  story: string;
  rarity: CelebrityRarity;
  collectedAt: number;
}

export interface CelebrityBoostState {
  label: string;
  remainingSeconds: number;
  trafficMultiplier: number;
  tipMultiplier: number;
  speedMultiplier: number;
}

export interface CelebritiesProgressState {
  visitsById: Record<string, number>;
  autographs: CelebrityAutograph[];
  activeVisit: ActiveCelebrityVisit | null;
  visitCooldownSeconds: number;
  activeBoost: CelebrityBoostState | null;
}

export interface DerbyMatchState {
  active: boolean;
  remainingSeconds: number;
  cooldownSeconds: number;
  redOrders: number;
  whiteOrders: number;
  matchesHosted: number;
  rewardClaimed: boolean;
}

export type EconomicEventCategory = 'economic' | 'social' | 'market' | 'inspection';
export type EconomicEventSeverity = 'crisis' | 'dilemma' | 'opportunity';

export interface ActiveEconomicEffect {
  id: string;
  sourceEventId: string;
  label: string;
  remainingSeconds: number;
  incomeMultiplier: number;
  trafficMultiplier: number;
  tipMultiplier: number;
}

export interface EconomicEventHistoryEntry {
  id: string;
  eventId: string;
  eventTitle: string;
  choiceId: string;
  choiceLabel: string;
  outcomeText: string;
  moneyDelta: number;
  reputationDelta: number;
  relationDelta: number;
  timestamp: number;
}

export interface LastEconomicDecisionState {
  eventId: string;
  choiceId: string;
  outcomeText: string;
  moneyDelta: number;
  reputationDelta: number;
  relationDelta: number;
  effectLabel: string | null;
  retried: boolean;
  snapshot: {
    money: number;
    reputation: number;
    neighborhoodRelation: number;
    pendingFollowUpId: string | null;
    activeEffects: ActiveEconomicEffect[];
  };
}

export interface EconomicEventsState {
  neighborhoodRelation: number; // 0..100
  activeEventId: string | null;
  pendingFollowUpId: string | null;
  nextEventCooldownSeconds: number;
  eventCooldownsById: Record<string, number>;
  activeEffects: ActiveEconomicEffect[];
  history: EconomicEventHistoryEntry[];
  lastDecision: LastEconomicDecisionState | null;
}

export type AntiqueCollectionId = 'cups' | 'lanterns' | 'photos' | 'autographs' | 'nasba';
export type AntiqueRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type AntiqueSource = 'crate' | 'celebrity' | 'mission' | 'gift';
export type AntiqueCrateId = 'baladi_box' | 'souq_crate' | 'khan_royal';

export interface AntiquesProgressState {
  unlockedById: Record<string, { count: number; firstUnlockedAt: number }>;
  shards: number;
  cratesOpened: number;
  lastDailyGiftDay: number;
  recentUnlockId: string | null;
}

export type TalentBranchId = 'service' | 'commerce' | 'relations';

export interface TalentProgressState {
  level: number; // starts at 1
  xp: number; // XP toward next level
  totalXp: number; // lifetime XP
  ranksById: Record<string, number>;
  respecCount: number;
}

export type SeasonPassThemeId = 'ramadan_nights' | 'football_fever' | 'cozy_winter';

export interface SeasonPassState {
  themeId: SeasonPassThemeId;
  seasonCycleNumber: number;
  startDay: number; // game dayNumber when this 30-day season started
  points: number;
  premiumUnlocked: boolean;
  claimedFreeTiers: number[];
  claimedPremiumTiers: number[];
  dailyResetDay: number;
  weeklyResetWeek: number;
  claimedDailyQuestIds: string[];
  claimedWeeklyQuestIds: string[];
  dailyProgress: {
    ordersToday: number;
    hotDrinksToday: number;
    moneyToday: number;
  };
  weeklyProgress: {
    ordersWeek: number;
    moneyWeek: number;
    mistakesWeek: number;
  };
  doublePointsRemainingSeconds: number;
  unlockedDecorIds: string[];
  equippedDecorId: string | null;
  unlockedExclusiveGuestIds: string[];
}

export type NeighborhoodOrderDifficulty = 'easy' | 'medium' | 'hard';

export interface NeighborhoodOrderRequirement {
  itemId: MenuItemId;
  target: number;
  progress: number;
}

export interface NeighborhoodBoardOrder {
  id: string;
  clientId: string;
  clientName: string;
  contactName: string;
  badge: string;
  locationHint: string;
  greeting: string;
  difficulty: NeighborhoodOrderDifficulty;
  requirements: NeighborhoodOrderRequirement[];
  rewardMoney: number;
  rewardTokens: number;
  rewardRelation: number;
  rewardXp: number;
  rewardSeasonPoints: number;
  remainingSeconds: number;
  maxSeconds: number;
  completedViaAd?: boolean;
}

export interface ActiveSupplyContract {
  contractId: string;
  startedWeek: number;
  progress: number;
  target: number;
  claimed: boolean;
}

export interface NeighborhoodBoardState {
  orders: NeighborhoodBoardOrder[];
  refillCooldownSeconds: number;
  streak: number;
  totalDelivered: number;
  totalContractsCompleted: number;
  deliveryScore: number;
  activeContract: ActiveSupplyContract | null;
  completedContractWeeks: number[];
  nextOrderSeq: number;
}

export type StoryEndingChoice = 'authentic' | 'modern' | null;

export interface CustomerEntity {
  id: string;
  name: string;
  customerType?: CustomerTypeId;
  typeLabel?: string;
  archetype: 'effendi' | 'shab' | 'hajj' | 'student' | 'ustaz';
  shirtColor: string;
  pantsColor: string;
  skinTone: string;
  seatIndex: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  walkCycle: number;
  status: CustomerStatus;
  itemId: MenuItemId;
  requestedVariant: string;
  wrongVariant?: string;
  orderPrice: number;
  prepProgress: number; // 0..1
  prepDuration: number;
  mistakeTimer: number; // seconds left before customer leaves angry
  mistakeMaxTimer: number;
  drinkTimer: number;
  sabiAssigned: boolean;
  bubbleText?: string;
  leaveProgress: number;
  tipMultiplier?: number;
  patienceMultiplier?: number;
  mistakeChanceBoost?: number;
  isAbdelrahman?: boolean;
  derbyTeam?: 'red' | 'white';
}

export interface StaffAgent {
  role: StaffRole;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  homeX: number;
  homeY: number;
  walkCycle: number;
  state: 'idle' | 'working' | 'walking_to_table' | 'returning';
  carryingTray: boolean;
  carryingShisha: boolean;
  assignedCustomerId: string | null;
  actionTimer: number;
}

export interface FloatingFeedback {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
}

export interface GameNotification {
  id: string;
  timestamp: number;
  category: 'offline' | 'customers' | 'wages' | 'inspector' | 'milestone';
  title: string;
  message: string;
  read: boolean;
}

export interface OfflineReport {
  elapsedSeconds: number;
  earnedMoney: number;
  servedCustomers: number;
  unhappyCustomers: number;
  wagesAccrued: number;
  daysPassed: number;
  generatedNotifications: GameNotification[];
}

export interface BranchProgress {
  unlocked: boolean;
  tablesOwned: number; // starts at 3 (indoor limit is 5, sidewalk 6..8, rooftop adds +3)
  hasSidewalkPermit: boolean;
  hasRooftopLounge?: boolean;
  hasTv?: boolean;
  nasbaUpgradeLevel: number; // 0..5 brewing equipment speed upgrade
  cleanliness: number; // 40..100
}

export interface StoryProgressState {
  currentChapter: number; // 1..5 (6 means all 5 completed)
  debtRemaining: number; // Chapter 1 inheritance debt
  completedChapters: number[];
  seenIntros: number[];
  endingChoice: StoryEndingChoice;
}

export interface ActiveEmergencyMission {
  id: string;
  startedAt: number;
  remainingSeconds: number;
  durationSeconds: number;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export interface MissionsProgressState {
  dailyDayNumber: number;
  dailyMissionIds: string[];
  claimedDailyIds: string[];
  dailyStats: {
    teaServedToday: number;
    coffeeServedToday: number;
    ordersServedToday: number;
    mistakesFixedToday: number;
    floorCleansToday: number;
    moneyEarnedToday: number;
  };
  weeklyWeekNumber: number;
  claimedWeeklyIds: string[];
  weeklyStats: {
    fiveStarDaysThisWeek: number;
    menuUnlockedThisWeek: number;
    ordersServedThisWeek: number;
  };
  claimedStoryQuestIds: string[];
  storyFlags: {
    grocerRechargeHelped: boolean;
  };
  claimedAchievementIds: string[];
  lifetimeStats: {
    totalTeaServed: number;
    totalShishaServed: number;
    totalFiveStarDays: number;
    totalMistakesFixed: number;
    abdelrahmanSatisfied: number;
  };
  activeEmergency: ActiveEmergencyMission | null;
  emergencyCooldownSeconds: number;
}

export interface PersistentGameState {
  version: number;
  money: number;
  totalEarned: number;
  rareTokens: number;
  reputation: number; // 1.0 to 5.0
  totalServed: number;
  totalCorrectOrders: number;
  totalMissedOrders: number;
  dayNumber: number;
  timeOfDay: number; // 0..1 (0 = morning, 0.5 = afternoon, 0.85 = Cairo night)
  activeBranch: BranchId;
  branches: Record<BranchId, BranchProgress>;
  menuPrices: Record<MenuItemId, number>;
  unlockedMenuItems: Record<MenuItemId, boolean>;
  staffLevels: Record<StaffRole, number>; // 0 means not hired (for shisha_master), 1..4 for hired tiers
  staffProfiles: Record<StaffRole, StaffProfileState>;
  unpaidWages: number;
  daysSinceLastWagePaid: number;
  ownedCars: CarId[];
  activeCar: CarId;
  inspectorWarningCount: number;
  notifications: GameNotification[];
  lastSavedAt: number;
  muted: boolean;
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicTrack: MusicTrackId;
  weather: WeatherId;
  weatherAutoCycle: boolean;
  season: SeasonId;
  seasonAutoCycle: boolean;
  pets: PetInteractionState;
  prestige: PrestigeState;
  displayMode: DisplayMode;
  story: StoryProgressState;
  missions: MissionsProgressState;
  celebrities: CelebritiesProgressState;
  derbyMatch: DerbyMatchState;
  adState: AdServiceState;
  economicEvents: EconomicEventsState;
  antiques: AntiquesProgressState;
  talents: TalentProgressState;
  seasonPass: SeasonPassState;
  neighborhoodBoard: NeighborhoodBoardState;
  secretKitchen: SecretKitchenState;
  graphicsQuality: GraphicsQuality;
  buildMode: BuildModeState;
  storyboard: StoryboardProgressState;
  tutorial: TutorialState;
  reports: FinancialReportsState;
  inventory: InventoryState;
  research: ResearchState;
  specializations: BranchSpecializationsState;
  worldMap: WorldMapState;
}

export interface WorldMapState {
  unlockedBlocksByBranch: Record<BranchId, string[]>;
}

export type RawMaterialId =
  | 'coffee_beans'
  | 'sugar'
  | 'tea_leaves'
  | 'mint'
  | 'charcoal'
  | 'water';

export type SupplierTierId = 'budget' | 'standard' | 'premium';

export interface InventoryState {
  stock: Record<RawMaterialId, number>;
  qualityByMaterial: Record<RawMaterialId, SupplierTierId>;
  activeSupplier: SupplierTierId;
  storageUpgradeLevel: number; // 0..5
  alertedLowMaterials: RawMaterialId[];
  totalPurchases: number;
  totalSpentOnSupplies: number;
}

export type ResearchBranchId = 'kitchen' | 'equipment' | 'service';

export interface ActiveResearchJob {
  researchId: string;
  startedAt: number;
  remainingSeconds: number;
  durationSeconds: number;
}

export interface ResearchState {
  completedIds: string[];
  activeJob: ActiveResearchJob | null;
  totalCompleted: number;
}

export type BranchSpecializationId =
  | 'classic'
  | 'sports'
  | 'intellectuals'
  | 'touristic';

export interface BranchSpecializationEntry {
  specializationId: BranchSpecializationId;
  cooldownRemainingSeconds: number;
  switchCount: number;
}

export interface BranchSpecializationsState {
  byBranch: Record<BranchId, BranchSpecializationEntry>;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type FurnitureRotation = 0 | 90 | 180 | 270;

export type FurnitureKind =
  | 'table_baladi'
  | 'table_luxury'
  | 'bench_street'
  | 'lantern_stand'
  | 'carpet_runner'
  | 'plant_pot';

export interface PlacedFurnitureItem {
  id: string;
  kind: FurnitureKind;
  ix: number;
  iy: number;
  rotation: FurnitureRotation;
  tableSlotIndex?: number;
}

export interface BranchBuildLayout {
  floorThemeId: string;
  wallThemeId: string;
  items: PlacedFurnitureItem[];
}

export interface BuildModeState {
  layoutsByBranch: Record<BranchId, BranchBuildLayout>;
}

export type StoryboardSpeed = 'slow' | 'normal' | 'fast';

export interface StoryboardProgressState {
  seenSequenceIds: string[];
  readingSpeed: StoryboardSpeed;
  autoAdvance: boolean;
}

export interface TutorialState {
  completed: boolean;
  skipped: boolean;
  currentStepIndex: number;
  seenHints: string[];
}

export type PeakPeriodId = 'morning' | 'afternoon' | 'night';

export interface FinancialDayRecord {
  dayNumber: number;
  income: number;
  expenses: number;
  orders: number;
  tips: number;
  branchId: BranchId;
}

export interface FinancialReportsState {
  dailyHistory: FinancialDayRecord[];
  currentDay: FinancialDayRecord;
  itemSales: Record<MenuItemId, { count: number; revenue: number }>;
  peakHours: Record<PeakPeriodId, { orders: number; revenue: number }>;
  branchStats: Record<
    BranchId,
    { income: number; expenses: number; orders: number; tips: number }
  >;
  lifetime: {
    totalTips: number;
    totalExpenses: number;
    totalWagesPaid: number;
    totalUpgradesSpent: number;
    highestCash: number;
    totalPlaySeconds: number;
  };
}

export type SecretKitchenIngredientId =
  | 'water_hot'
  | 'tea_leaves'
  | 'coffee_grounds'
  | 'mint_lemon'
  | 'milk_foam'
  | 'sugar_spices';

export type SecretKitchenChallengeId =
  | 'afternoon_rush'
  | 'evening_rush'
  | 'mahrousa_legend';

export interface RushHourPendingSummary {
  challengeId: SecretKitchenChallengeId;
  servedCount: number;
  missedCount: number;
  mistakesCount: number;
  maxCombo: number;
  score: number;
  stars: 0 | 1 | 2 | 3;
  baseMoney: number;
  baseTokens: number;
  baseXp: number;
  baseSeasonPoints: number;
  baseRelation: number;
  grantsAntiqueOnClaim: boolean;
  claimed: boolean;
}

export interface SecretKitchenState {
  totalRuns: number;
  totalServedInRush: number;
  totalStars: number;
  bestScoreByChallenge: Partial<Record<SecretKitchenChallengeId, number>>;
  bestStarsByChallenge: Partial<Record<SecretKitchenChallengeId, number>>;
  highCombo: number;
  cooldownSeconds: number;
  runsToday: number;
  lastRunDay: number;
  pendingSummary: RushHourPendingSummary | null;
}
