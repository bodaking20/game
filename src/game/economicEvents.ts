import economicEventsData from '../data/economicEvents.json';
import { addMoallemXp, getTalentBonuses, TALENT_XP_REWARDS } from './talents';
import type {
  ActiveEconomicEffect,
  DialogueCharacterId,
  EconomicEventCategory,
  EconomicEventSeverity,
  EconomicEventsState,
  GameNotification,
  PersistentGameState,
} from './types';

export interface EconomicEventChoiceConfig {
  id: string;
  label: string;
  hint: string;
  moneyDelta: number;
  reputationDelta: number;
  relationDelta: number;
  activeEffect?: {
    label: string;
    durationSeconds: number;
    incomeMultiplier: number;
    trafficMultiplier: number;
    tipMultiplier: number;
  };
  outcomeText: string;
  followUpEventId?: string;
}

export interface EconomicEventConfig {
  id: string;
  title: string;
  category: EconomicEventCategory;
  categoryLabel: string;
  severity: EconomicEventSeverity;
  speakerId: DialogueCharacterId;
  description: string;
  conditions: {
    minDay?: number;
    minReputation?: number;
    minTables?: number;
    minRelation?: number;
    maxRelation?: number;
    requiresShisha?: boolean;
    requiresTv?: boolean;
  };
  cooldownSeconds: number;
  choices: EconomicEventChoiceConfig[];
}

export interface RelationTierConfig {
  id: string;
  min: number;
  max: number;
  label: string;
  trafficMultiplier: number;
  tipMultiplier: number;
  moodBonus: number;
}

export const ECONOMIC_EVENTS: readonly EconomicEventConfig[] =
  economicEventsData.events as EconomicEventConfig[];

export const ECONOMIC_EVENTS_BY_ID: Record<string, EconomicEventConfig> = Object.fromEntries(
  ECONOMIC_EVENTS.map((ev) => [ev.id, ev])
);

export const RELATION_TIERS: readonly RelationTierConfig[] =
  economicEventsData.relationTiers as RelationTierConfig[];

export const DEFAULT_EVENT_INTERVAL_SECONDS = economicEventsData.defaultEventIntervalSeconds;
export const FIRST_EVENT_DELAY_SECONDS = economicEventsData.firstEventDelaySeconds;

export function createInitialEconomicEventsState(): EconomicEventsState {
  return {
    neighborhoodRelation: 60,
    activeEventId: null,
    pendingFollowUpId: null,
    nextEventCooldownSeconds: FIRST_EVENT_DELAY_SECONDS,
    eventCooldownsById: {},
    activeEffects: [],
    history: [],
    lastDecision: null,
  };
}

export function clampNeighborhoodRelation(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getNeighborhoodRelationTier(relation: number | undefined): RelationTierConfig {
  const val = clampNeighborhoodRelation(relation ?? 60);
  return (
    RELATION_TIERS.find((t) => val >= t.min && val <= t.max) ??
    RELATION_TIERS[1]
  );
}

export function getEconomicEventById(id: string | null | undefined): EconomicEventConfig | null {
  if (!id) return null;
  return ECONOMIC_EVENTS_BY_ID[id] ?? null;
}

export function isEconomicEventEligible(
  state: PersistentGameState,
  event: EconomicEventConfig
): boolean {
  const evState = state.economicEvents;
  const cd = evState?.eventCooldownsById?.[event.id] ?? 0;
  if (cd > 0) return false;

  const cond = event.conditions;
  const branch = state.branches[state.activeBranch];
  const relation = evState?.neighborhoodRelation ?? 60;

  if (cond.minDay !== undefined && state.dayNumber < cond.minDay) return false;
  if (cond.minReputation !== undefined && state.reputation < cond.minReputation) return false;
  if (cond.minTables !== undefined && branch.tablesOwned < cond.minTables) return false;
  if (cond.minRelation !== undefined && relation < cond.minRelation) return false;
  if (cond.maxRelation !== undefined && relation > cond.maxRelation) return false;
  if (cond.requiresShisha && state.staffLevels.shisha_master <= 0) return false;
  if (cond.requiresTv && !branch.hasTv) return false;

  return true;
}

export function pickNextEconomicEvent(
  state: PersistentGameState,
  rng: () => number = Math.random
): EconomicEventConfig | null {
  const evState = state.economicEvents;
  if (evState?.pendingFollowUpId) {
    const followUp = getEconomicEventById(evState.pendingFollowUpId);
    if (followUp && (evState.eventCooldownsById[followUp.id] ?? 0) <= 0) {
      return followUp;
    }
  }

  const eligible = ECONOMIC_EVENTS.filter((e) => isEconomicEventEligible(state, e));
  if (eligible.length === 0) return null;
  return eligible[Math.floor(rng() * eligible.length)];
}

export function triggerEconomicEvent(
  state: PersistentGameState,
  event?: EconomicEventConfig | null,
  rng: () => number = Math.random,
  now: number = Date.now()
): EconomicEventConfig | null {
  if (!state.economicEvents) {
    state.economicEvents = createInitialEconomicEventsState();
  }
  if (state.economicEvents.activeEventId) {
    return getEconomicEventById(state.economicEvents.activeEventId);
  }

  const chosen = event ?? pickNextEconomicEvent(state, rng);
  if (!chosen) return null;

  const consumedFollowUp = state.economicEvents.pendingFollowUpId === chosen.id;
  state.economicEvents = {
    ...state.economicEvents,
    activeEventId: chosen.id,
    pendingFollowUpId: consumedFollowUp ? null : state.economicEvents.pendingFollowUpId,
    nextEventCooldownSeconds: DEFAULT_EVENT_INTERVAL_SECONDS,
    lastDecision: null,
  };

  const notif: GameNotification = {
    id: `econ_${chosen.id}_${now}`,
    timestamp: now,
    category: chosen.severity === 'crisis' ? 'inspector' : 'milestone',
    title: `${chosen.severity === 'crisis' ? '⚠️' : '📢'} ${chosen.title}`,
    message: `${chosen.description} — افتح «أحداث الحي» وخد قرارك يا معلم!`,
    read: false,
  };
  state.notifications = [notif, ...state.notifications].slice(0, 30);
  return chosen;
}

export interface DecisionOutcomeResult {
  event: EconomicEventConfig;
  choice: EconomicEventChoiceConfig;
  moneyDelta: number;
  reputationDelta: number;
  relationDelta: number;
  outcomeText: string;
  effectAdded: ActiveEconomicEffect | null;
}

export function resolveEconomicEventChoice(
  state: PersistentGameState,
  choiceId: string,
  clampRep: (rep: number, delta: number) => number,
  now: number = Date.now()
): DecisionOutcomeResult | null {
  const evState = state.economicEvents;
  if (!evState?.activeEventId) return null;

  const event = getEconomicEventById(evState.activeEventId);
  if (!event) return null;

  const choice = event.choices.find((c) => c.id === choiceId);
  if (!choice) return null;

  // Save snapshot for optional AdService retry_decision rollback
  const prevMoney = state.money;
  const prevRep = state.reputation;
  const prevRelation = evState.neighborhoodRelation;
  const prevPendingFollowUp = evState.pendingFollowUpId;
  const prevEffects = evState.activeEffects.map((ef) => ({ ...ef }));

  // Apply money delta safely (never drop below 0 cash)
  const actualMoneyDelta =
    choice.moneyDelta < 0 ? -Math.min(state.money, Math.abs(choice.moneyDelta)) : choice.moneyDelta;
  state.money = Math.max(0, state.money + actualMoneyDelta);
  if (actualMoneyDelta > 0) {
    state.totalEarned += actualMoneyDelta;
  }

  state.reputation = clampRep(state.reputation, choice.reputationDelta);
  const relationBonus =
    choice.relationDelta > 0 ? getTalentBonuses(state).relationGainBonus : 0;
  const effectiveRelationDelta = choice.relationDelta + relationBonus;
  const nextRelation = clampNeighborhoodRelation(
    evState.neighborhoodRelation + effectiveRelationDelta
  );

  let effectAdded: ActiveEconomicEffect | null = null;
  let nextEffects = evState.activeEffects.slice();
  if (choice.activeEffect) {
    effectAdded = {
      id: `eff_${event.id}_${choice.id}_${now}`,
      sourceEventId: event.id,
      label: choice.activeEffect.label,
      remainingSeconds: choice.activeEffect.durationSeconds,
      incomeMultiplier: choice.activeEffect.incomeMultiplier,
      trafficMultiplier: choice.activeEffect.trafficMultiplier,
      tipMultiplier: choice.activeEffect.tipMultiplier,
    };
    nextEffects = [effectAdded, ...nextEffects].slice(0, 4);
  }

  const historyEntry = {
    id: `hist_${event.id}_${now}`,
    eventId: event.id,
    eventTitle: event.title,
    choiceId: choice.id,
    choiceLabel: choice.label,
    outcomeText: choice.outcomeText,
    moneyDelta: actualMoneyDelta,
    reputationDelta: choice.reputationDelta,
    relationDelta: effectiveRelationDelta,
    timestamp: now,
  };

  state.economicEvents = {
    ...evState,
    neighborhoodRelation: nextRelation,
    activeEventId: null,
    pendingFollowUpId: choice.followUpEventId ?? evState.pendingFollowUpId,
    nextEventCooldownSeconds: DEFAULT_EVENT_INTERVAL_SECONDS,
    eventCooldownsById: {
      ...evState.eventCooldownsById,
      [event.id]: event.cooldownSeconds,
    },
    activeEffects: nextEffects,
    history: [historyEntry, ...evState.history].slice(0, 20),
    lastDecision: {
      eventId: event.id,
      choiceId: choice.id,
      outcomeText: choice.outcomeText,
      moneyDelta: actualMoneyDelta,
      reputationDelta: choice.reputationDelta,
      relationDelta: effectiveRelationDelta,
      effectLabel: effectAdded?.label ?? null,
      retried: false,
      snapshot: {
        money: prevMoney,
        reputation: prevRep,
        neighborhoodRelation: prevRelation,
        pendingFollowUpId: prevPendingFollowUp,
        activeEffects: prevEffects,
      },
    },
  };

  addMoallemXp(state, TALENT_XP_REWARDS.economicDecision, now);

  return {
    event,
    choice,
    moneyDelta: actualMoneyDelta,
    reputationDelta: choice.reputationDelta,
    relationDelta: effectiveRelationDelta,
    outcomeText: choice.outcomeText,
    effectAdded,
  };
}

export function retryLastEconomicDecision(state: PersistentGameState): EconomicEventConfig | null {
  const evState = state.economicEvents;
  const last = evState?.lastDecision;
  if (!evState || !last || last.retried) return null;

  const event = getEconomicEventById(last.eventId);
  if (!event) return null;

  // Roll back the immediate impact & restore the active event so player can choose another option
  state.money = last.snapshot.money;
  state.reputation = last.snapshot.reputation;

  const nextCooldowns = { ...evState.eventCooldownsById };
  delete nextCooldowns[event.id];

  state.economicEvents = {
    ...evState,
    neighborhoodRelation: last.snapshot.neighborhoodRelation,
    activeEventId: event.id,
    pendingFollowUpId: last.snapshot.pendingFollowUpId,
    eventCooldownsById: nextCooldowns,
    activeEffects: last.snapshot.activeEffects.map((ef) => ({ ...ef })),
    history: evState.history.filter((h, idx) => !(idx === 0 && h.eventId === event.id)),
    lastDecision: {
      ...last,
      retried: true,
    },
  };

  return event;
}

export function clearLastDecisionBanner(state: PersistentGameState): void {
  if (!state.economicEvents) return;
  state.economicEvents = {
    ...state.economicEvents,
    lastDecision: null,
  };
}

export function tickEconomicEvents(
  state: PersistentGameState,
  dt: number,
  rng: () => number = Math.random,
  now: number = Date.now()
): { triggeredEvent: EconomicEventConfig | null; changed: boolean } {
  if (!state.economicEvents) {
    state.economicEvents = createInitialEconomicEventsState();
  }
  const evState = state.economicEvents;
  let changed = false;
  let triggeredEvent: EconomicEventConfig | null = null;

  // Tick active effects
  if (evState.activeEffects.length > 0) {
    const nextEffects: ActiveEconomicEffect[] = [];
    for (const ef of evState.activeEffects) {
      const rem = ef.remainingSeconds - dt;
      if (rem > 0) {
        nextEffects.push({ ...ef, remainingSeconds: rem });
      } else {
        changed = true;
      }
    }
    evState.activeEffects = nextEffects;
  }

  // Tick per-event cooldowns
  const cdKeys = Object.keys(evState.eventCooldownsById);
  if (cdKeys.length > 0) {
    for (const key of cdKeys) {
      const rem = evState.eventCooldownsById[key] - dt;
      if (rem <= 0) {
        delete evState.eventCooldownsById[key];
      } else {
        evState.eventCooldownsById[key] = rem;
      }
    }
  }

  // Tick next automatic event timer when no event is waiting for decision
  if (!evState.activeEventId) {
    evState.nextEventCooldownSeconds = Math.max(0, evState.nextEventCooldownSeconds - dt);
    if (evState.nextEventCooldownSeconds <= 0) {
      triggeredEvent = triggerEconomicEvent(state, null, rng, now);
      if (triggeredEvent) {
        changed = true;
      } else {
        evState.nextEventCooldownSeconds = 30;
      }
    }
  }

  return { triggeredEvent, changed };
}

export function getEconomicMultipliers(state: PersistentGameState): {
  income: number;
  traffic: number;
  tip: number;
  moodBonus: number;
} {
  const evState = state.economicEvents;
  const tier = getNeighborhoodRelationTier(evState?.neighborhoodRelation);
  let income = 1;
  let traffic = tier.trafficMultiplier;
  let tip = tier.tipMultiplier;

  for (const ef of evState?.activeEffects ?? []) {
    if (ef.remainingSeconds > 0) {
      income *= ef.incomeMultiplier;
      traffic *= ef.trafficMultiplier;
      tip *= ef.tipMultiplier;
    }
  }

  return {
    income: Math.max(0.6, Math.min(2.0, income)),
    traffic: Math.max(0.65, Math.min(2.0, traffic)),
    tip: Math.max(0.65, Math.min(2.2, tip)),
    moodBonus: tier.moodBonus,
  };
}
