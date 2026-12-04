import {
  CUSTOMER_NAMES,
  ECONOMY_CONFIG,
  MENU_CONFIG,
  TABLE_POSITIONS,
} from './config';
import { resolveActiveTablePosition } from './buildMode';
import {
  recordOrderInReports,
  rolloverDayInReports,
  tickReportsPlayTime,
} from './reports';
import {
  calculateCustomerArrivalInterval,
  calculateMistakeChance,
  calculatePrepDuration,
  calculateTipAmount,
  evaluateMenuPrice,
  getAvailableMenuItems,
  getStaffTier,
  getTotalDailyWages,
  isEncroachingSidewalk,
  updateReputation,
} from './economy';
import {
  formatCustomerComplaint,
  pickCustomerProfile,
  recordFloorCleanedInMissions,
  recordMistakeFixedInMissions,
  recordNewDayInMissions,
  recordOrderServedInMissions,
  tickEmergencyMission,
} from './storyMissions';
import {
  getPrestigeEarningsMultiplier,
  getSeasonConfig,
  getStaffEffectiveSpeedMultiplier,
  getStrikingStaffRoles,
  interactWithStreetPet,
  pickSeasonForDay,
  tickPetCooldowns,
  tickStaffVitality,
} from './phase2';
import {
  DERBY_MATCH_CONFIG,
  recordDerbyOrder,
  tickCelebritiesAndDerby,
} from './celebrities';
import { getAntiqueBonuses } from './antiques';
import {
  addMoallemXp,
  getTalentBonuses,
  TALENT_XP_REWARDS,
} from './talents';
import {
  getSeasonPassBonuses,
  handleNewDayInSeasonPass,
  recordMistakeFixedInSeasonPass,
  recordOrderInSeasonPass,
  tickSeasonPass,
} from './seasonPass';
import {
  recordOrderInNeighborhoodBoard,
  tickNeighborhoodBoard,
} from './neighborhoodBoard';
import {
  getEconomicMultipliers,
  tickEconomicEvents,
} from './economicEvents';
import {
  getSecretKitchenBonuses,
  tickSecretKitchen,
} from './secretKitchen';
import { consumeMaterialsForOrder } from './inventory';
import { getResearchBonuses, tickResearch } from './research';
import {
  getActiveBranchSpecialization,
  tickSpecializationCooldowns,
} from './specializations';
import {
  getWeatherShiftNotificationMessage,
  pickNextWeather,
  WEATHER_CYCLE_SECONDS,
} from './weather';
import type {
  CustomerEntity,
  FloatingFeedback,
  GameNotification,
  MenuItemId,
  PersistentGameState,
  StaffAgent,
  StaffRole,
  WeatherId,
} from './types';

export interface SimRuntime {
  customers: CustomerEntity[];
  staff: Record<StaffRole, StaffAgent>;
  feedbacks: FloatingFeedback[];
  spawnTimer: number;
  floorCleanTimer: number;
  inspectorVisitTimer: number;
  weatherTimer: number;
  nextCustomerSeq: number;
  nextFeedbackSeq: number;
  elapsedSimTime: number;
  events: SimEvent[];
}

export type SimEvent =
  | { type: 'coin'; amount: number; x: number; y: number }
  | { type: 'mistake'; customerId: string; text: string }
  | { type: 'mistake_fixed'; customerId: string }
  | { type: 'angry_leave'; customerId: string }
  | { type: 'day_end'; dayNumber: number; dailyWage: number }
  | { type: 'inspector_alert' }
  | { type: 'weather_changed'; weather: WeatherId };

const ARCHETYPES: {
  archetype: CustomerEntity['archetype'];
  shirt: string;
  pants: string;
  skin: string;
}[] = [
  { archetype: 'effendi', shirt: '#d7cab6', pants: '#3e352d', skin: '#d8a67c' },
  { archetype: 'shab', shirt: '#33658a', pants: '#27313d', skin: '#cf9b72' },
  { archetype: 'hajj', shirt: '#ebe4d5', pants: '#dad1bf', skin: '#c48f67' },
  { archetype: 'student', shirt: '#a44a3f', pants: '#2e3440', skin: '#deb088' },
  { archetype: 'ustaz', shirt: '#5b7052', pants: '#36322d', skin: '#ca946c' },
];

export const ENTRANCE_POS = { x: 3.7, y: 7.0 };
export const NASBA_POS = { x: 1.4, y: 1.25 };
export const SHISHA_POS = { x: 5.7, y: 1.25 };
export const MOALLEM_POS = { x: 3.55, y: 1.2 };

export function createInitialSimRuntime(): SimRuntime {
  return {
    customers: [],
    staff: {
      barista: {
        role: 'barista',
        x: NASBA_POS.x,
        y: NASBA_POS.y,
        targetX: NASBA_POS.x,
        targetY: NASBA_POS.y,
        homeX: NASBA_POS.x,
        homeY: NASBA_POS.y,
        walkCycle: 0,
        state: 'idle',
        carryingTray: false,
        carryingShisha: false,
        assignedCustomerId: null,
        actionTimer: 0,
      },
      sabi: {
        role: 'sabi',
        x: 2.3,
        y: 1.7,
        targetX: 2.3,
        targetY: 1.7,
        homeX: 2.3,
        homeY: 1.7,
        walkCycle: 0,
        state: 'idle',
        carryingTray: false,
        carryingShisha: false,
        assignedCustomerId: null,
        actionTimer: 0,
      },
      floor_keeper: {
        role: 'floor_keeper',
        x: 4.5,
        y: 3.1,
        targetX: 4.5,
        targetY: 3.1,
        homeX: 4.5,
        homeY: 3.1,
        walkCycle: 0,
        state: 'idle',
        carryingTray: false,
        carryingShisha: false,
        assignedCustomerId: null,
        actionTimer: 0,
      },
      shisha_master: {
        role: 'shisha_master',
        x: SHISHA_POS.x,
        y: SHISHA_POS.y,
        targetX: SHISHA_POS.x,
        targetY: SHISHA_POS.y,
        homeX: SHISHA_POS.x,
        homeY: SHISHA_POS.y,
        walkCycle: 0,
        state: 'idle',
        carryingTray: false,
        carryingShisha: false,
        assignedCustomerId: null,
        actionTimer: 0,
      },
    },
    feedbacks: [],
    spawnTimer: 1.1, // First customer walks in shortly after opening
    floorCleanTimer: 4.0,
    inspectorVisitTimer: 28,
    weatherTimer: WEATHER_CYCLE_SECONDS,
    nextCustomerSeq: 1,
    nextFeedbackSeq: 1,
    elapsedSimTime: 0,
    events: [],
  };
}

function addFeedback(runtime: SimRuntime, x: number, y: number, text: string, color: string) {
  runtime.feedbacks.push({
    id: `fb_${runtime.nextFeedbackSeq++}`,
    x,
    y,
    text,
    color,
    age: 0,
    maxAge: 1.65,
  });
}

function moveTowards(
  entity: { x: number; y: number; walkCycle: number },
  tx: number,
  ty: number,
  speed: number,
  dt: number
): boolean {
  const dx = tx - entity.x;
  const dy = ty - entity.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 0.05) {
    entity.x = tx;
    entity.y = ty;
    return true;
  }
  const step = Math.min(dist, speed * dt);
  entity.x += (dx / dist) * step;
  entity.y += (dy / dist) * step;
  entity.walkCycle += step * 5.2;
  return step >= dist - 0.01;
}

function pickWrongVariant(variants: string[], requested: string, rng: () => number): string {
  const others = variants.filter((v) => v !== requested);
  if (others.length === 0) return 'بارد شوية';
  return others[Math.floor(rng() * others.length)];
}

export function spawnCustomer(
  state: PersistentGameState,
  runtime: SimRuntime,
  rng: () => number = Math.random
): CustomerEntity | null {
  const branch = state.branches[state.activeBranch];
  const occupiedSeats = new Set(
    runtime.customers
      .filter((c) => c.status !== 'leaving_happy' && c.status !== 'leaving_angry')
      .map((c) => c.seatIndex)
  );

  const freeSeats: number[] = [];
  const maxSeatLimit = branch.hasRooftopLounge
    ? Math.min(branch.tablesOwned, TABLE_POSITIONS.length)
    : Math.min(branch.tablesOwned, ECONOMY_CONFIG.maxTotalTablesPerBranch);
  for (let i = 0; i < maxSeatLimit; i++) {
    if (!occupiedSeats.has(i)) freeSeats.push(i);
  }
  if (freeSeats.length === 0) return null;

  const seatIndex = freeSeats[Math.floor(rng() * freeSeats.length)];
  const seat = resolveActiveTablePosition(state, seatIndex);
  const availableItems = getAvailableMenuItems(state);
  if (availableItems.length === 0) return null;
  const picked = pickCustomerProfile(availableItems, rng, runtime.customers);
  const seasonCfg = getSeasonConfig(state.season);
  const specCfg = getActiveBranchSpecialization(state);
  const researchBonuses = getResearchBonuses(state);
  const seasonPreferred = seasonCfg.preferredItems.filter((id) => availableItems.includes(id));
  const specPreferred = specCfg.persona.preferredItems.filter((id) => availableItems.includes(id));
  const isSpecPersona = specCfg.id !== 'classic' && rng() < 0.48;
  const itemId: MenuItemId =
    isSpecPersona && specPreferred.length > 0
      ? specPreferred[Math.floor(rng() * specPreferred.length)]
      : seasonPreferred.length > 0 && rng() < 0.36
      ? seasonPreferred[Math.floor(rng() * seasonPreferred.length)]
      : picked.itemId;
  const itemVariants = MENU_CONFIG[itemId].variants;
  const requestedVariant =
    itemId === picked.itemId
      ? picked.requestedVariant
      : itemVariants[Math.floor(rng() * itemVariants.length)] ?? picked.requestedVariant;
  const arch =
    ARCHETYPES.find((a) => a.archetype === picked.profile.spriteArchetype) ?? ARCHETYPES[0];
  const name =
    isSpecPersona && !picked.profile.id.includes('abdelrahman')
      ? specCfg.persona.names[Math.floor(rng() * specCfg.persona.names.length)]
      : picked.name || CUSTOMER_NAMES[Math.floor(rng() * CUSTOMER_NAMES.length)];
  const talentPatienceMult = getTalentBonuses(state).patienceMultiplier;
  const basePatience = Math.max(
    4.5,
    Math.round(
      ECONOMY_CONFIG.mistakePatienceSeconds *
        picked.profile.patienceMultiplier *
        talentPatienceMult *
        researchBonuses.patienceMultiplier *
        specCfg.patienceMultiplier *
        10
    ) / 10
  );

  const isRooftopSeat = Boolean(seat.isRooftop);
  const isDerby = Boolean(state.derbyMatch?.active);
  const derbyTeam: 'red' | 'white' | undefined = isDerby
    ? seatIndex % 2 === 0
      ? 'red'
      : 'white'
    : undefined;
  const derbyBanter =
    derbyTeam === 'red'
      ? DERBY_MATCH_CONFIG.banterRed[
          Math.floor(rng() * DERBY_MATCH_CONFIG.banterRed.length)
        ]
      : derbyTeam === 'white'
      ? DERBY_MATCH_CONFIG.banterWhite[
          Math.floor(rng() * DERBY_MATCH_CONFIG.banterWhite.length)
        ]
      : undefined;
  const specBanter =
    isSpecPersona && rng() < 0.4
      ? specCfg.persona.banter[Math.floor(rng() * specCfg.persona.banter.length)]
      : undefined;

  const customer: CustomerEntity = {
    id: `cust_${runtime.nextCustomerSeq++}`,
    name,
    customerType: picked.profile.id,
    typeLabel: isSpecPersona ? specCfg.persona.label : picked.profile.label,
    archetype: arch.archetype,
    shirtColor: derbyTeam === 'red' ? '#dc2626' : derbyTeam === 'white' ? '#f8fafc' : arch.shirt,
    pantsColor: arch.pants,
    skinTone: arch.skin,
    seatIndex,
    x: isRooftopSeat ? seat.isoX + 0.15 : ENTRANCE_POS.x + (rng() - 0.5) * 0.9,
    y: isRooftopSeat ? seat.isoY + 0.08 : ENTRANCE_POS.y,
    targetX: seat.isoX + 0.22,
    targetY: seat.isoY + 0.12,
    walkCycle: 0,
    status: isRooftopSeat ? 'waiting_order' : 'entering',
    itemId,
    requestedVariant,
    orderPrice: state.menuPrices[itemId],
    prepProgress: 0,
    prepDuration: calculatePrepDuration(state, itemId),
    mistakeTimer: basePatience,
    mistakeMaxTimer: basePatience,
    drinkTimer: ECONOMY_CONFIG.drinkDurationSeconds,
    sabiAssigned: false,
    bubbleText: isDerby && rng() < 0.45 ? derbyBanter : specBanter,
    leaveProgress: 0,
    tipMultiplier: picked.profile.tipMultiplier,
    patienceMultiplier: picked.profile.patienceMultiplier,
    mistakeChanceBoost: picked.profile.mistakeChanceBoost,
    isAbdelrahman: picked.profile.id === 'abdelrahman',
    derbyTeam,
  };

  runtime.customers.push(customer);
  return customer;
}

export function dispatchSabiToFixMistake(
  runtime: SimRuntime,
  customerId: string,
  state?: PersistentGameState
): boolean {
  const customer = runtime.customers.find((c) => c.id === customerId);
  if (!customer || customer.status !== 'mistake') return false;

  const sabi = runtime.staff.sabi;
  // Reassign sabi immediately with priority to save the customer!
  customer.status = 'serving';
  customer.sabiAssigned = true;
  customer.bubbleText = customer.isAbdelrahman
    ? 'حاضر يا عبدالرحمن! مظبوط فوراً!'
    : 'جاي أظبطها فوراً يا باشا!';

  sabi.assignedCustomerId = customer.id;
  sabi.state = 'walking_to_table';
  sabi.carryingTray = true;
  sabi.carryingShisha = MENU_CONFIG[customer.itemId].category === 'shisha';
  sabi.targetX = customer.targetX - 0.35;
  sabi.targetY = customer.targetY + 0.15;

  if (state) {
    recordMistakeFixedInMissions(state);
    recordMistakeFixedInSeasonPass(state);
    addMoallemXp(state, TALENT_XP_REWARDS.mistakeFixed);
    if (customer.isAbdelrahman) {
      state.reputation = updateReputation(state.reputation, 0.04);
    }
  }

  runtime.events.push({ type: 'mistake_fixed', customerId: customer.id });
  addFeedback(
    runtime,
    customer.x,
    customer.y - 0.3,
    customer.isAbdelrahman ? 'لحقت عبدالرحمن بالمظبوط! ☕' : 'الصبي لحق الطلب! 👍',
    '#4ade80'
  );
  return true;
}

export function interactWithPetInSim(
  state: PersistentGameState,
  runtime: SimRuntime,
  pet: 'cat' | 'birds',
  rng: () => number = Math.random
): { money: number; repDelta: number; message: string } | null {
  const res = interactWithStreetPet(state, pet, updateReputation, rng);
  if (!res) return null;
  const fx = pet === 'cat' ? 8.55 : 1.7;
  const fy = pet === 'cat' ? 5.95 : -1.35;
  addFeedback(runtime, fx, fy, `${res.message} (+${res.money} ج)`, '#fde047');
  runtime.events.push({ type: 'coin', amount: res.money, x: fx, y: fy });
  return res;
}

export function tickSimulation(
  state: PersistentGameState,
  runtime: SimRuntime,
  rawDt: number,
  options: {
    ambientOnly?: boolean;
    rng?: () => number;
    now?: number;
  } = {}
): { stateChanged: boolean; notificationsAdded: GameNotification[] } {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  const rng = options.rng ?? Math.random;
  const now = options.now ?? Date.now();
  const notificationsAdded: GameNotification[] = [];
  let stateChanged = false;

  runtime.elapsedSimTime += dt;
  runtime.events = [];

  // 1. Advance time of day & daily wage cycle (only during active play)
  if (!options.ambientOnly) {
    tickReportsPlayTime(state, dt);
    state.timeOfDay += dt / ECONOMY_CONFIG.dayDurationSeconds;
    if (state.timeOfDay >= 1.0) {
      state.timeOfDay -= 1.0;
      state.dayNumber += 1;
      rolloverDayInReports(state, state.dayNumber);
      recordNewDayInMissions(state);
      handleNewDayInSeasonPass(state, now);
      const dailyWage = getTotalDailyWages(
        state.staffLevels,
        state.staffProfiles,
        getTalentBonuses(state).wageCostMultiplier
      );
      state.unpaidWages += dailyWage;
      state.daysSinceLastWagePaid += 1;

      if (state.seasonAutoCycle) {
        const nextSeason = pickSeasonForDay(state.dayNumber);
        if (nextSeason !== state.season) {
          state.season = nextSeason;
          const sCfg = getSeasonConfig(nextSeason);
          const seasonNotif: GameNotification = {
            id: `season_${nextSeason}_${state.dayNumber}_${now}`,
            timestamp: now,
            category: 'milestone',
            title: `موسم جديد: ${sCfg.name}`,
            message: sCfg.description,
            read: false,
          };
          state.notifications = [seasonNotif, ...state.notifications].slice(0, 30);
          notificationsAdded.push(seasonNotif);
        }
      }

      const wageNotif: GameNotification = {
        id: `wage_${state.dayNumber}_${now}`,
        timestamp: now,
        category: 'wages',
        title: `نهاية اليوم ${state.dayNumber - 1}`,
        message: `الصبي والطاقم محتاجين يوميتهم (${state.unpaidWages.toLocaleString('ar-EG')} ج) — متنساش تصرفها`,
        read: false,
      };
      state.notifications = [wageNotif, ...state.notifications].slice(0, 30);
      notificationsAdded.push(wageNotif);
      runtime.events.push({ type: 'day_end', dayNumber: state.dayNumber, dailyWage });
      stateChanged = true;
    }

    // Dynamic Egyptian weather & atmosphere cycle
    if (state.weatherAutoCycle) {
      runtime.weatherTimer -= dt;
      if (runtime.weatherTimer <= 0) {
        runtime.weatherTimer = WEATHER_CYCLE_SECONDS;
        const nextWeather = pickNextWeather(state.weather ?? 'sunny', state.timeOfDay, rng);
        if (nextWeather !== state.weather) {
          state.weather = nextWeather;
          const weatherNotif: GameNotification = {
            id: `weather_${nextWeather}_${now}`,
            timestamp: now,
            category: 'milestone',
            title: 'تغيير حالة الجو',
            message: getWeatherShiftNotificationMessage(nextWeather),
            read: false,
          };
          state.notifications = [weatherNotif, ...state.notifications].slice(0, 30);
          notificationsAdded.push(weatherNotif);
          runtime.events.push({ type: 'weather_changed', weather: nextWeather });
          stateChanged = true;
        }
      }
    }

    // Sidewalk encroachment periodic inspector warning
    if (isEncroachingSidewalk(state)) {
      runtime.inspectorVisitTimer -= dt;
      if (runtime.inspectorVisitTimer <= 0) {
        runtime.inspectorVisitTimer = 42;
        state.inspectorWarningCount += 1;
        const inspNotif: GameNotification = {
          id: `insp_${now}`,
          timestamp: now,
          category: 'inspector',
          title: 'إنذار من موظف الحي!',
          message: 'الأستاذ عبد الفتاح بيقولك الكراسي فارشة بره الحدود — كلمه وطلع رخصة الإشغال!',
          read: false,
        };
        state.notifications = [inspNotif, ...state.notifications].slice(0, 30);
        notificationsAdded.push(inspNotif);
        runtime.events.push({ type: 'inspector_alert' });
        stateChanged = true;
      }
    }

    // Random timed emergency missions (power outage, Ahly match, VIP visit, cleaning campaign)
    const emgResult = tickEmergencyMission(state, dt, rng, now, updateReputation);
    if (emgResult.notification) {
      state.notifications = [emgResult.notification, ...state.notifications].slice(0, 30);
      notificationsAdded.push(emgResult.notification);
    }
    if (emgResult.changed) {
      stateChanged = true;
    }
  }

  // 2. Spawn new customers
  runtime.spawnTimer -= dt;
  if (runtime.spawnTimer <= 0) {
    spawnCustomer(state, runtime, rng);
    const interval = calculateCustomerArrivalInterval(state);
    runtime.spawnTimer = options.ambientOnly ? Math.max(2.5, interval) : interval * (0.82 + rng() * 0.36);
  }

  // 3. Floor keeper roaming & cleanliness maintenance
  const branchProgress = state.branches[state.activeBranch];
  const floorTier = getStaffTier('floor_keeper', state.staffLevels.floor_keeper);
  const fk = runtime.staff.floor_keeper;
  const activeSpec = getActiveBranchSpecialization(state);
  const researchBonusesTick = getResearchBonuses(state);
  const fkSpeed =
    1.15 *
    (floorTier?.speedMultiplier ?? 1) *
    getStaffEffectiveSpeedMultiplier(state, 'floor_keeper') *
    researchBonusesTick.cleanlinessSpeedMultiplier;
  runtime.floorCleanTimer -= dt;

  if (!options.ambientOnly) {
    // Gradual cleanliness decay proportional to active customers
    const activeCount = runtime.customers.filter(
      (c) => c.status !== 'leaving_happy' && c.status !== 'leaving_angry'
    ).length;
    branchProgress.cleanliness = Math.max(
      40,
      branchProgress.cleanliness - dt * (0.25 + activeCount * 0.11) * activeSpec.cleanlinessDecayMultiplier
    );
  }

  const fkArrived = moveTowards(fk, fk.targetX, fk.targetY, fkSpeed, dt);
  if (fkArrived) {
    if (runtime.floorCleanTimer <= 0) {
      const owned = Math.min(branchProgress.tablesOwned, ECONOMY_CONFIG.maxTotalTablesPerBranch);
      const targetTable = resolveActiveTablePosition(state, Math.floor(rng() * Math.max(1, owned)));
      fk.targetX = targetTable.isoX - 0.45;
      fk.targetY = targetTable.isoY + 0.35;
      fk.state = 'working';
      runtime.floorCleanTimer =
        3.2 / ((floorTier?.speedMultiplier ?? 1) * researchBonusesTick.cleanlinessSpeedMultiplier);
      branchProgress.cleanliness = Math.min(
        100,
        branchProgress.cleanliness + 4.5 + (floorTier?.level ?? 1) * 1.8
      );
      if (!options.ambientOnly) {
        recordFloorCleanedInMissions(state);
      }
    }
  }

  // 4. Barista & Shisha Master brewing logic
  const barista = runtime.staff.barista;
  const shishaMaster = runtime.staff.shisha_master;
  let baristaBusy = false;
  let shishaBusy = false;

  for (const customer of runtime.customers) {
    if (customer.status === 'entering') {
      const arrived = moveTowards(customer, customer.targetX, customer.targetY, 1.85, dt);
      if (arrived) {
        customer.status = 'waiting_order';
        const shortName = MENU_CONFIG[customer.itemId].name.split(' ')[0];
        customer.bubbleText = `${shortName} ${customer.requestedVariant}`;
      }
    } else if (customer.status === 'waiting_order') {
      // Immediately queue for barista/shisha preparation
      customer.status = 'preparing';
      customer.prepProgress = 0;
      customer.prepDuration = calculatePrepDuration(state, customer.itemId);
    } else if (customer.status === 'preparing') {
      const isShisha = MENU_CONFIG[customer.itemId].category === 'shisha';
      if (isShisha) shishaBusy = true;
      else baristaBusy = true;

      customer.prepProgress += dt / Math.max(0.6, customer.prepDuration);
      if (customer.prepProgress >= 1) {
        customer.prepProgress = 1;
        const baseMistakeChance = options.ambientOnly
          ? 0
          : calculateMistakeChance(state, customer.itemId);
        const mistakeChance = options.ambientOnly
          ? 0
          : Math.min(0.55, baseMistakeChance + (customer.mistakeChanceBoost ?? 0));

        if (rng() < mistakeChance) {
          const itemCfg = MENU_CONFIG[customer.itemId];
          const wrongVar = pickWrongVariant(itemCfg.variants, customer.requestedVariant, rng);
          customer.wrongVariant = wrongVar;
          customer.status = 'mistake';
          const talentPatienceMult = getTalentBonuses(state).patienceMultiplier;
          const maxPatience = Math.max(
            4.5,
            Math.round(
              ECONOMY_CONFIG.mistakePatienceSeconds *
                (customer.patienceMultiplier ?? 1) *
                talentPatienceMult *
                10
            ) / 10
          );
          customer.mistakeTimer = maxPatience;
          customer.mistakeMaxTimer = maxPatience;
          customer.bubbleText = formatCustomerComplaint(
            customer.customerType,
            customer.requestedVariant,
            wrongVar,
            rng
          );
          runtime.events.push({
            type: 'mistake',
            customerId: customer.id,
            text: customer.bubbleText,
          });
        } else {
          customer.status = 'serving';
          customer.sabiAssigned = false;
        }
      }
    } else if (customer.status === 'mistake') {
      customer.mistakeTimer -= dt;
      if (customer.mistakeTimer <= 0) {
        customer.status = 'leaving_angry';
        customer.bubbleText = 'زهقت! مش هدفع وماشي 😤';
        customer.targetX = ENTRANCE_POS.x;
        customer.targetY = ENTRANCE_POS.y + 0.5;
        if (!options.ambientOnly) {
          state.totalMissedOrders += 1;
          state.reputation = updateReputation(state.reputation, -0.14);
          stateChanged = true;
        }
        runtime.events.push({ type: 'angry_leave', customerId: customer.id });
        addFeedback(runtime, customer.x, customer.y - 0.3, 'الزبون زعل ومشي! 😤', '#f87171');
      }
    } else if (customer.status === 'drinking') {
      customer.drinkTimer -= dt;
      if (customer.drinkTimer <= 0) {
        customer.status = 'leaving_happy';
        customer.targetX = ENTRANCE_POS.x;
        customer.targetY = ENTRANCE_POS.y + 0.5;
        customer.bubbleText = 'تسلم إيدك يا معلم!';

        if (!options.ambientOnly) {
          const prestigeMult = getPrestigeEarningsMultiplier(state.prestige);
          const econIncomeMult = getEconomicMultipliers(state).income;
          const antiqueIncomeMult = getAntiqueBonuses(state).incomeMultiplier;
          const talentIncomeMult = getTalentBonuses(state).incomeMultiplier;
          const seasonPassIncomeMult = getSeasonPassBonuses(state).incomeMultiplier;
          const secretKitchenOrderMult = getSecretKitchenBonuses(state).orderValueMultiplier;
          const researchBonusOrder = getResearchBonuses(state);
          const researchItemMult = researchBonusOrder.itemIncomeMultiplier[customer.itemId] ?? 1;
          const specOrderMult = getActiveBranchSpecialization(state).incomeMultiplier;
          const adjustedOrder = Math.round(
            customer.orderPrice *
              prestigeMult *
              econIncomeMult *
              antiqueIncomeMult *
              talentIncomeMult *
              seasonPassIncomeMult *
              secretKitchenOrderMult *
              researchBonusOrder.incomeMultiplier *
              researchItemMult *
              specOrderMult
          );
          const baseTip = calculateTipAmount(state, customer.orderPrice, customer.itemId);
          const tip = Math.round(baseTip * (customer.tipMultiplier ?? 1));
          const totalPay = adjustedOrder + tip;
          state.money += totalPay;
          state.totalEarned += totalPay;
          state.totalServed += 1;
          state.totalCorrectOrders += 1;
          const invConsume = consumeMaterialsForOrder(state, customer.itemId, rng, now);
          if (invConsume.notification) {
            notificationsAdded.push(invConsume.notification);
          }
          addMoallemXp(
            state,
            customer.isAbdelrahman || customer.customerType === 'vip'
              ? TALENT_XP_REWARDS.specialOrderServed
              : TALENT_XP_REWARDS.orderServed,
            now
          );
          recordOrderServedInMissions(
            state,
            customer.itemId,
            totalPay,
            Boolean(customer.isAbdelrahman)
          );
          recordOrderInSeasonPass(state, customer.itemId, totalPay);
          recordOrderInNeighborhoodBoard(state, customer.itemId, totalPay);
          recordOrderInReports(state, customer.itemId, totalPay, tip);

          const priceEval = evaluateMenuPrice(
            customer.itemId,
            customer.orderPrice,
            state.activeBranch,
            getActiveBranchSpecialization(state).id
          );
          state.reputation = updateReputation(state.reputation, 0.03 + priceEval.satisfactionDelta * 0.35);
          stateChanged = true;

          recordDerbyOrder(state, customer.derbyTeam);
          runtime.events.push({ type: 'coin', amount: totalPay, x: customer.x, y: customer.y });
          addFeedback(
            runtime,
            customer.x,
            customer.y - 0.25,
            tip > 0 ? `+${totalPay} ج (بقشيش!)` : `+${totalPay} ج`,
            '#facc15'
          );
        }
      }
    } else if (customer.status === 'leaving_happy' || customer.status === 'leaving_angry') {
      const seatInfo = TABLE_POSITIONS[customer.seatIndex];
      if (seatInfo?.isRooftop) {
        customer.leaveProgress = 1;
      } else {
        const exited = moveTowards(customer, customer.targetX, customer.targetY, 1.9, dt);
        if (exited) {
          customer.leaveProgress = 1;
        }
      }
    }
  }

  barista.state = baristaBusy ? 'working' : 'idle';
  shishaMaster.state = shishaBusy ? 'working' : 'idle';

  // 4b. Tick Phase 2 staff energy, mood, strike state & pet cooldowns
  if (!options.ambientOnly) {
    const prevStrikes = getStrikingStaffRoles(state).length;
    tickStaffVitality(state, dt, {
      barista: baristaBusy,
      shisha_master: shishaBusy,
      sabi: runtime.staff.sabi.state !== 'idle',
      floor_keeper: true,
    });
    const nextStrikes = getStrikingStaffRoles(state).length;
    if (nextStrikes > prevStrikes) {
      const strikeNotif: GameNotification = {
        id: `strike_${state.dayNumber}_${now}`,
        timestamp: now,
        category: 'wages',
        title: 'إضراب في القهوة!',
        message: 'تأخر اليومية خلى الطاقم يبطّأ الشغل — اصرف اليومية أو ادّيهم حافز من تاب الموظفين!',
        read: false,
      };
      state.notifications = [strikeNotif, ...state.notifications].slice(0, 30);
      notificationsAdded.push(strikeNotif);
      stateChanged = true;
    }
    tickPetCooldowns(state, dt);

    const celebTick = tickCelebritiesAndDerby(state, dt, rng, now);
    if (celebTick.arrivedGuest) {
      addFeedback(
        runtime,
        4.6,
        5.55,
        `⭐ ${celebTick.arrivedGuest.title} وصل القهوة!`,
        '#fde047'
      );
      stateChanged = true;
    }
    if (celebTick.derbyFinished) {
      addFeedback(runtime, 3.6, 2.8, '⚽ صفارة نهاية ماتش القمة! استلم المكافأة!', '#4ade80');
      stateChanged = true;
    }

    const econTick = tickEconomicEvents(state, dt, rng, now);
    if (econTick.triggeredEvent) {
      addFeedback(
        runtime,
        3.5,
        2.1,
        `${econTick.triggeredEvent.severity === 'crisis' ? '⚠️' : '📢'} ${econTick.triggeredEvent.title}`,
        econTick.triggeredEvent.severity === 'crisis' ? '#fca5a5' : '#fde047'
      );
      stateChanged = true;
    } else if (econTick.changed) {
      stateChanged = true;
    }

    if (tickSeasonPass(state, dt)) {
      stateChanged = true;
    }

    if (tickNeighborhoodBoard(state, dt, rng)) {
      stateChanged = true;
    }

    const prevSkCooldown = Math.ceil(state.secretKitchen?.cooldownSeconds ?? 0);
    tickSecretKitchen(state, dt);
    if (Math.ceil(state.secretKitchen?.cooldownSeconds ?? 0) !== prevSkCooldown) {
      stateChanged = true;
    }

    // Wave 2: Tick active research timer (boosted by Intellectuals specialization) & specialization cooldowns
    const resTick = tickResearch(state, dt, activeSpec.researchSpeedMultiplier, now);
    if (resTick.completedNode) {
      addFeedback(
        runtime,
        3.5,
        1.7,
        `🔬 اكتمل البحث: ${resTick.completedNode.name}!`,
        '#4ade80'
      );
      stateChanged = true;
    } else if (resTick.changed) {
      stateChanged = true;
    }
    if (tickSpecializationCooldowns(state, dt)) {
      stateChanged = true;
    }
  }

  // 5. Sabi delivery state machine
  const sabi = runtime.staff.sabi;
  const sabiTier = getStaffTier('sabi', state.staffLevels.sabi);
  const sabiSpeed =
    2.65 *
    (sabiTier?.speedMultiplier ?? 1) *
    getStaffEffectiveSpeedMultiplier(state, 'sabi') *
    getTalentBonuses(state).sabiSpeedMultiplier *
    researchBonusesTick.sabiSpeedMultiplier *
    activeSpec.sabiSpeedMultiplier;

  if (sabi.state === 'idle') {
    const nextReady = runtime.customers.find((c) => c.status === 'serving' && !c.sabiAssigned);
    if (nextReady) {
      nextReady.sabiAssigned = true;
      const targetSeat = resolveActiveTablePosition(state, nextReady.seatIndex);
      if (targetSeat?.isRooftop) {
        // Sabi delivers rooftop orders via the back staircase near the Nasba
        sabi.assignedCustomerId = nextReady.id;
        sabi.state = 'walking_to_table';
        sabi.carryingTray = true;
        sabi.carryingShisha = MENU_CONFIG[nextReady.itemId].category === 'shisha';
        sabi.targetX = 6.35;
        sabi.targetY = 1.15;
      } else {
        sabi.assignedCustomerId = nextReady.id;
        sabi.state = 'walking_to_table';
        sabi.carryingTray = true;
        sabi.carryingShisha = MENU_CONFIG[nextReady.itemId].category === 'shisha';
        sabi.targetX = nextReady.targetX - 0.35;
        sabi.targetY = nextReady.targetY + 0.15;
      }
    }
  } else if (sabi.state === 'walking_to_table') {
    const arrived = moveTowards(sabi, sabi.targetX, sabi.targetY, sabiSpeed, dt);
    if (arrived) {
      const cust = runtime.customers.find((c) => c.id === sabi.assignedCustomerId);
      if (cust && cust.status === 'serving') {
        cust.status = 'drinking';
        cust.drinkTimer = ECONOMY_CONFIG.drinkDurationSeconds;
        cust.bubbleText = undefined;
      }
      sabi.carryingTray = false;
      sabi.carryingShisha = false;
      sabi.assignedCustomerId = null;
      sabi.state = 'returning';
      sabi.targetX = sabi.homeX;
      sabi.targetY = sabi.homeY;
    }
  } else if (sabi.state === 'returning') {
    const nextReady = runtime.customers.find((c) => c.status === 'serving' && !c.sabiAssigned);
    if (nextReady) {
      nextReady.sabiAssigned = true;
      sabi.assignedCustomerId = nextReady.id;
      sabi.state = 'walking_to_table';
      sabi.carryingTray = true;
      sabi.carryingShisha = MENU_CONFIG[nextReady.itemId].category === 'shisha';
      sabi.targetX = nextReady.targetX - 0.35;
      sabi.targetY = nextReady.targetY + 0.15;
    } else {
      const home = moveTowards(sabi, sabi.homeX, sabi.homeY, sabiSpeed, dt);
      if (home) {
        sabi.state = 'idle';
      }
    }
  }

  // Remove exited customers
  runtime.customers = runtime.customers.filter((c) => c.leaveProgress < 1);

  // Update floating feedbacks
  for (const fb of runtime.feedbacks) {
    fb.age += dt;
  }
  runtime.feedbacks = runtime.feedbacks.filter((fb) => fb.age < fb.maxAge);

  return { stateChanged, notificationsAdded };
}
