import React from 'react';
import {
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  Bell,
  CloudSun,
  Flame,
  MapPin,
  Megaphone,
  MoonStar,
  Pause,
  ScrollText,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  canClaimDailyAntiqueGift,
  getUnlockedAntiqueCount,
} from '../game/antiques';
import {
  DERBY_MATCH_CONFIG,
  getCelebrityById,
  getDiscoveredCelebrityCount,
} from '../game/celebrities';
import { BRANCH_CONFIG } from '../game/config';
import { getEconomicEventById } from '../game/economicEvents';
import { calculateShopMood, isEncroachingSidewalk } from '../game/economy';
import { getInventoryAlerts } from '../game/inventory';
import { getSeasonConfig, getStrikingStaffRoles } from '../game/phase2';
import { countSeasonPassActionableItems, getSeasonTheme } from '../game/seasonPass';
import { getActiveBranchSpecialization } from '../game/specializations';
import { getEmergencyDef } from '../game/storyMissions';
import { getUnspentTalentPoints } from '../game/talents';
import { WEATHER_CONFIG } from '../game/weather';
import type { PersistentGameState, WeatherId } from '../game/types';

interface TopHudProps {
  state: PersistentGameState;
  activeCustomerCount: number;
  unreadNotifications: number;
  claimableRewards: number;
  isMobileLayout: boolean;
  onOpenStory: (tab?: 'story' | 'missions' | 'achievements' | 'prestige') => void;
  onOpenCelebrities: () => void;
  onOpenActiveCelebrityVisit: () => void;
  onOpenEvents: () => void;
  onOpenActiveEconomicEvent: () => void;
  onOpenAntiques: () => void;
  onOpenTalents: () => void;
  onOpenSeasonPass: () => void;
  onClaimDerbyReward: () => void;
  onClaimEmergency: () => void;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
  onOpenWeather: () => void;
  onOpenMap: () => void;
  onOpenReports: () => void;
  onOpenInventory?: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

function renderMiniWeatherIcon(weather: WeatherId) {
  switch (weather) {
    case 'ramadan_night':
      return <MoonStar className="w-4 h-4 text-[#fde68a]" aria-hidden="true" />;
    case 'breeze':
      return <CloudSun className="w-4 h-4 text-[#93c5fd]" aria-hidden="true" />;
    case 'khamasin':
      return <Wind className="w-4 h-4 text-[#fdba74]" aria-hidden="true" />;
    case 'sunny':
    default:
      return <Sun className="w-4 h-4 text-[#facc15]" aria-hidden="true" />;
  }
}

function getTimeOfDayLabel(t: number): string {
  if (t < 0.32) return 'الصباح';
  if (t < 0.65) return 'العصرية';
  return 'سهرة الليل';
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  activeCustomerCount,
  unreadNotifications,
  claimableRewards,
  isMobileLayout,
  onOpenStory,
  onOpenCelebrities,
  onOpenActiveCelebrityVisit,
  onOpenEvents,
  onOpenActiveEconomicEvent,
  onOpenAntiques,
  onOpenTalents,
  onOpenSeasonPass,
  onClaimDerbyReward,
  onClaimEmergency,
  onOpenNotifications,
  onOpenSettings,
  onOpenWeather,
  onOpenMap,
  onOpenReports,
  onOpenInventory,
  onToggleMute,
  onPause,
}) => {
  const branch = BRANCH_CONFIG[state.activeBranch];
  const branchProg = state.branches[state.activeBranch];
  const weatherCfg = WEATHER_CONFIG[state.weather ?? 'sunny'];
  const seasonCfg = getSeasonConfig(state.season);
  const strikingCount = getStrikingStaffRoles(state).length;
  const mood = calculateShopMood(state);
  const encroaching = isEncroachingSidewalk(state);
  const activeEmergency = state.missions?.activeEmergency ?? null;
  const emergencyDef = activeEmergency ? getEmergencyDef(activeEmergency.id) : null;
  const activeCelebrityVisit = state.celebrities?.activeVisit ?? null;
  const activeCelebrityGuest = getCelebrityById(activeCelebrityVisit?.guestId);
  const derbyMatch = state.derbyMatch;
  const derbyRewardReady = Boolean(derbyMatch && !derbyMatch.active && !derbyMatch.rewardClaimed);
  const discoveredCelebrities = getDiscoveredCelebrityCount(state);
  const celebAlert = Boolean(activeCelebrityGuest || derbyRewardReady);
  const activeEconomicEvent = getEconomicEventById(state.economicEvents?.activeEventId);
  const economicRelation = state.economicEvents?.neighborhoodRelation ?? 60;
  const unlockedAntiques = getUnlockedAntiqueCount(state);
  const antiqueGiftReady = canClaimDailyAntiqueGift(state);
  const unspentTalentPoints = getUnspentTalentPoints(state);
  const talentLevel = state.talents?.level ?? 1;
  const seasonPassReadyCount = countSeasonPassActionableItems(state);
  const seasonPassTheme = getSeasonTheme(state.seasonPass?.themeId);
  const inventoryAlerts = getInventoryAlerts(state);
  const activeSpec = getActiveBranchSpecialization(state);

  if (isMobileLayout) {
    return (
      <div className="fixed top-0 inset-x-0 z-20 pointer-events-none px-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-1 flex flex-col gap-1.5">
        {/* Row 1: Roomy Metrics Strip + 3 Core 44x44 Utility Buttons */}
        <div className="flex items-center justify-between gap-1.5 w-full">
          <div className="pointer-events-auto flex-1 flex items-center justify-between gap-1.5 px-2.5 min-h-[44px] rounded-xl bg-[#211610]/95 border border-[#c89b3c]/45 shadow-[0_6px_18px_rgba(0,0,0,0.5)] min-w-0">
            <button
              type="button"
              data-testid="open-reports"
              onClick={onOpenReports}
              aria-label="افتح التقارير المالية والخزنة"
              className="flex items-center gap-1 text-sm font-extrabold text-[#fde68a] tabular-nums whitespace-nowrap truncate cursor-pointer rounded-md px-1 py-0.5 active:bg-[#2c1e16] focus-visible:outline-2 focus-visible:outline-[#fde68a]"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#4ade80] shrink-0" aria-hidden="true" />
              <span data-testid="hud-money">
                {Math.round(state.money).toLocaleString('ar-EG')} <span className="text-[11px] font-bold">ج</span>
              </span>
            </button>

            <span className="h-4 w-px bg-[#c89b3c]/25 shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-0.5 text-xs font-bold text-[#f7ebd4] tabular-nums whitespace-nowrap shrink-0">
              <Star className="w-3.5 h-3.5 text-[#facc15] fill-[#facc15] shrink-0" aria-hidden="true" />
              <span data-testid="hud-reputation">{state.reputation.toFixed(1)}</span>
            </div>

            <span className="h-4 w-px bg-[#c89b3c]/25 shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-0.5 text-xs font-bold text-[#f7ebd4] tabular-nums whitespace-nowrap shrink-0">
              <Users className="w-3.5 h-3.5 text-[#d49b38] shrink-0" aria-hidden="true" />
              <span data-testid="hud-customers">
                {activeCustomerCount}/{branchProg.tablesOwned}
              </span>
            </div>

            <span className="h-4 w-px bg-[#c89b3c]/25 shrink-0" aria-hidden="true" />

            <button
              type="button"
              data-testid="hud-weather"
              onClick={onOpenWeather}
              aria-label={`حالة الطقس والموسم: ${weatherCfg.name} — ${seasonCfg.name}`}
              className="w-7 h-7 rounded-lg bg-[#2c1e16] active:bg-[#3a281d] border border-[#c89b3c]/35 flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
            >
              {renderMiniWeatherIcon(weatherCfg.id)}
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`الإشعارات (${unreadNotifications} غير مقروء)`}
              className="relative w-11 h-11 rounded-xl bg-[#211610]/95 active:bg-[#322219] border border-[#c89b3c]/45 flex items-center justify-center text-[#f5ebd8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
            >
              <Bell className="w-4 h-4 text-[#f3cf7a]" aria-hidden="true" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-md bg-[#dc2626] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="إعدادات اللعبة والصوت"
              className="w-11 h-11 rounded-xl bg-[#211610]/95 active:bg-[#322219] border border-[#c89b3c]/45 flex items-center justify-center text-[#f5ebd8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
            >
              <Settings className="w-4 h-4 text-[#f3cf7a]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              tabIndex={-1}
              aria-label="إيقاف مؤقت"
              className="w-11 h-11 rounded-xl bg-[#211610]/95 active:bg-[#322219] border border-[#c89b3c]/45 flex items-center justify-center text-[#f5ebd8] cursor-pointer"
            >
              <Pause className="w-4 h-4 text-[#f3cf7a]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Row 2: 6 Feature Buttons in a strict 6-column vertical icon+label grid (zero overlap, zero truncation on 390px) */}
        <div className="grid grid-cols-6 items-center gap-1 w-full">
          <button
            type="button"
            data-testid="open-story-missions"
            onClick={() => onOpenStory('story')}
            aria-label={`القصة والمهمات (${claimableRewards} مكافآت جاهزة)`}
            className="pointer-events-auto relative w-full flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 min-h-[40px] rounded-xl bg-[#2b1c12]/95 active:bg-[#3d281a] border border-[#d49b38]/65 text-[9.5px] font-extrabold text-[#fde68a] shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a] min-w-0"
          >
            <ScrollText className="w-3.5 h-3.5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap leading-none">المهمات</span>
            {claimableRewards > 0 && (
              <span className="absolute -top-1.5 -left-1 min-w-[16px] h-[16px] px-1 rounded-md bg-[#16a34a] text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums shadow">
                {claimableRewards}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="open-celebrities"
            onClick={onOpenCelebrities}
            aria-label={`ضيوف القهوة (${discoveredCelebrities} مفتوح)`}
            className="pointer-events-auto relative w-full flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 min-h-[40px] rounded-xl bg-[#2f1e10]/95 active:bg-[#442b16] border border-[#facc15]/70 text-[9.5px] font-extrabold text-[#fef08a] shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a] min-w-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#facc15] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap leading-none">الضيوف</span>
            {celebAlert && (
              <span className="absolute -top-1 -left-0.5 w-2 h-2 rounded-full bg-[#facc15] ring-2 ring-[#2f1e10]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            data-testid="open-events"
            onClick={onOpenEvents}
            aria-label={`أحداث الحي والأزمات (علاقة الحي ${economicRelation})`}
            className={`pointer-events-auto relative w-full flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 min-h-[40px] rounded-xl border text-[9.5px] font-extrabold shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a] min-w-0 ${
              activeEconomicEvent
                ? 'bg-[#4f1b15]/95 active:bg-[#66231b] border-[#f87171] text-[#fecaca]'
                : 'bg-[#2a1a14]/95 active:bg-[#3c261d] border-[#c89b3c]/60 text-[#fde68a]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap leading-none">الأحداث</span>
            {activeEconomicEvent && (
              <span className="absolute -top-1 -left-0.5 w-2 h-2 rounded-full bg-[#f87171] ring-2 ring-[#4f1b15]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            data-testid="open-antiques"
            onClick={onOpenAntiques}
            aria-label={`ألبوم التحف (${unlockedAntiques} مفتوح)`}
            className="pointer-events-auto relative w-full flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 min-h-[40px] rounded-xl bg-[#2a1d14]/95 active:bg-[#3b291c] border border-[#d49b38]/70 text-[9.5px] font-extrabold text-[#fef08a] shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a] min-w-0"
          >
            <Archive className="w-3.5 h-3.5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap leading-none">التحف</span>
            {antiqueGiftReady && (
              <span className="absolute -top-1 -left-0.5 w-2 h-2 rounded-full bg-[#4ade80] ring-2 ring-[#2a1d14]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            data-testid="open-talents"
            onClick={onOpenTalents}
            aria-label={`شجرة مواهب المعلم (مستوى ${talentLevel}، ${unspentTalentPoints} نقاط متاحة)`}
            className="pointer-events-auto relative w-full flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 min-h-[40px] rounded-xl bg-[#192c24]/95 active:bg-[#233d32] border border-[#34d399]/70 text-[9.5px] font-extrabold text-[#a7f3d0] shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a] min-w-0"
          >
            <Award className="w-3.5 h-3.5 text-[#34d399] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap leading-none">المواهب</span>
            {unspentTalentPoints > 0 && (
              <span className="absolute -top-1.5 -left-1 min-w-[16px] h-[16px] px-1 rounded-md bg-[#22c55e] text-[#052e16] text-[9px] font-extrabold flex items-center justify-center tabular-nums shadow">
                {unspentTalentPoints}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="open-season-pass"
            onClick={onOpenSeasonPass}
            aria-label={`بطاقة الموسم: ${seasonPassTheme.name} (${seasonPassReadyCount} مكافآت جاهزة)`}
            className="pointer-events-auto relative w-full flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 min-h-[40px] rounded-xl bg-[#2a1738]/95 active:bg-[#3a204d] border border-[#c084fc]/75 text-[9.5px] font-extrabold text-[#f3e8ff] shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a] min-w-0"
          >
            <Trophy className="w-3.5 h-3.5 text-[#facc15] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap leading-none">الموسم</span>
            {seasonPassReadyCount > 0 && (
              <span className="absolute -top-1.5 -left-1 min-w-[16px] h-[16px] px-1 rounded-md bg-[#facc15] text-[#1a110b] text-[9px] font-extrabold flex items-center justify-center tabular-nums shadow">
                {seasonPassReadyCount}
              </span>
            )}
          </button>
        </div>

        {/* Live Economic Event / Crisis Banner (mobile) */}
        {activeEconomicEvent && (
          <button
            type="button"
            data-testid="hud-economic-banner"
            onClick={onOpenActiveEconomicEvent}
            className="pointer-events-auto flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#4b1a14]/95 border border-[#f87171] text-xs font-extrabold text-[#fef08a] shadow-lg cursor-pointer text-right"
          >
            <span className="truncate">
              ⚠️ {activeEconomicEvent.title} — دوس وخد قرارك يا معلم!
            </span>
            <span className="px-2 py-0.5 rounded bg-[#1a110b] text-[#fca5a5] text-[11px] shrink-0">
              قرار
            </span>
          </button>
        )}

        {/* Live Active Celebrity Visit Banner (mobile) */}
        {activeCelebrityVisit && activeCelebrityGuest && (
          <button
            type="button"
            data-testid="hud-celebrity-banner"
            onClick={onOpenActiveCelebrityVisit}
            className="pointer-events-auto flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#3c2712]/95 border border-[#facc15] text-xs font-extrabold text-[#fef08a] shadow-lg cursor-pointer text-right"
          >
            <span className="truncate">
              ⭐ {activeCelebrityGuest.title} وصل القهوة! دوس لترحيب وبقشيش
            </span>
            <span className="px-2 py-0.5 rounded bg-[#1a110b] text-[#fde047] text-[11px] tabular-nums shrink-0">
              {Math.ceil(activeCelebrityVisit.remainingSeconds)}ث
            </span>
          </button>
        )}

        {/* Live Derby Match Scoreboard Banner (mobile) */}
        {(derbyMatch?.active || derbyRewardReady) && (
          <div
            data-testid="hud-derby-banner"
            className="pointer-events-auto flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#1c2433]/95 border border-[#60a5fa]/70 text-[11px] font-extrabold text-[#f8fafc] shadow-lg"
          >
            <span className="truncate">
              ⚽ القمة: {DERBY_MATCH_CONFIG.redTableLabel} {derbyMatch.redOrders} -{' '}
              {derbyMatch.whiteOrders} {DERBY_MATCH_CONFIG.whiteTableLabel}
            </span>
            {derbyRewardReady ? (
              <button
                type="button"
                onClick={onClaimDerbyReward}
                className="px-2.5 py-1 rounded-lg bg-[#4ade80] text-[#0e1f14] text-[11px] font-extrabold shrink-0 cursor-pointer"
              >
                استلم المكافأة
              </button>
            ) : (
              <span className="px-2 py-0.5 rounded bg-[#0f172a] text-[#93c5fd] tabular-nums shrink-0">
                {Math.ceil(derbyMatch.remainingSeconds)}ث
              </span>
            )}
          </div>
        )}

        {/* Live Emergency Mission Banner (mobile) */}
        {activeEmergency && emergencyDef && (
          <div className="pointer-events-auto flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#4f1b15]/95 border border-[#facc15]/75 text-xs font-bold text-[#fef08a] shadow-lg">
            <button
              type="button"
              onClick={() => onOpenStory('missions')}
              className="flex items-center gap-1.5 min-w-0 text-right cursor-pointer"
            >
              <Flame className="w-4 h-4 text-[#facc15] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {emergencyDef.title} ({activeEmergency.progress}/{activeEmergency.target})
              </span>
            </button>
            {activeEmergency.completed ? (
              <button
                type="button"
                onClick={onClaimEmergency}
                className="px-2.5 py-1 rounded-lg bg-[#4ade80] text-[#0e1f14] text-[11px] font-extrabold shrink-0 cursor-pointer"
              >
                استلم +{emergencyDef.rewardMoney} ج
              </button>
            ) : (
              <span className="px-2 py-0.5 rounded bg-[#270d0a] text-[#fde68a] text-[11px] tabular-nums shrink-0">
                {Math.ceil(activeEmergency.remainingSeconds)}ث
              </span>
            )}
          </div>
        )}

        {/* Optional Urgent Alert Strip (only shown when action is needed) */}
        {(state.unpaidWages > 0 ||
          encroaching ||
          strikingCount > 0 ||
          inventoryAlerts.empty.length > 0 ||
          inventoryAlerts.low.length > 0) && (
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            {inventoryAlerts.empty.length > 0 && (
              <button
                type="button"
                onClick={onOpenInventory}
                className="px-2.5 py-1 rounded-lg bg-[#7f1d1d]/95 border border-[#fca5a5]/75 text-[11px] font-extrabold text-[#fef2f2] whitespace-nowrap cursor-pointer"
              >
                نقص حاد في المخزون ({inventoryAlerts.empty.length}) — اطلب خامات
              </button>
            )}
            {inventoryAlerts.empty.length === 0 && inventoryAlerts.low.length > 0 && (
              <button
                type="button"
                onClick={onOpenInventory}
                className="px-2.5 py-1 rounded-lg bg-[#6b3410]/95 border border-[#fbbf24]/70 text-[11px] font-bold text-[#fef3c7] whitespace-nowrap cursor-pointer"
              >
                تنبيه مخزون: {inventoryAlerts.low.length} خامة قربت تخلص
              </button>
            )}
            {strikingCount > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-[#7f1d1d]/95 border border-[#fca5a5]/70 text-[11px] font-extrabold text-[#fef2f2] whitespace-nowrap">
                إضراب موظفين! ({strikingCount})
              </span>
            )}
            {state.unpaidWages > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-[#5c1d18]/95 border border-[#f87171]/60 text-[11px] font-bold text-[#fee2e2] whitespace-nowrap">
                يومية مستحقة: {state.unpaidWages.toLocaleString('ar-EG')} ج
              </span>
            )}
            {encroaching && (
              <span className="px-2.5 py-1 rounded-lg bg-[#6b3410]/95 border border-[#fbbf24]/60 text-[11px] font-bold text-[#fef3c7] whitespace-nowrap">
                فرش بدون رخصة حي
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="fixed top-0 inset-x-0 z-20 pointer-events-none p-2.5 md:px-3 md:py-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        {/* Right Cluster (RTL Start): Primary Metrics Strip */}
        <div className="pointer-events-auto flex flex-wrap xl:flex-nowrap items-center gap-2 2xl:gap-3 px-2.5 py-1.5 rounded-xl bg-[#211610]/95 border border-[#c89b3c]/45 shadow-[0_8px_24px_rgba(0,0,0,0.5)] shrink-0">
          {/* Cash (clickable to open Financial Reports) */}
          <button
            type="button"
            data-testid="open-reports"
            onClick={onOpenReports}
            aria-label="افتح التقارير المالية والخزنة"
            className="flex flex-col text-right px-1.5 py-0.5 -my-0.5 rounded-lg hover:bg-[#2c1e16] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#cbb799] whitespace-nowrap">
              <BarChart3 className="w-3 h-3 text-[#4ade80]" aria-hidden="true" />
              الخزنة والتقارير
            </span>
            <span
              data-testid="hud-money"
              className="text-base xl:text-lg font-extrabold text-[#fde68a] tabular-nums leading-tight whitespace-nowrap"
            >
              {Math.round(state.money).toLocaleString('ar-EG')} <span className="text-xs font-bold">ج</span>
            </span>
          </button>

          <div className="h-7 w-px bg-[#c89b3c]/25 shrink-0" aria-hidden="true" />

          {/* Reputation & Mood */}
          <div className="flex flex-col shrink-0">
            <span className="text-[10px] font-semibold text-[#cbb799] whitespace-nowrap">السمعة والمود</span>
            <div className="flex items-center gap-1.5 text-xs xl:text-sm font-bold text-[#f7ebd4] tabular-nums leading-tight whitespace-nowrap">
              <Star className="w-3.5 h-3.5 text-[#facc15] fill-[#facc15] shrink-0" aria-hidden="true" />
              <span data-testid="hud-reputation">{state.reputation.toFixed(1)}</span>
              <span className="text-[#cbb799]/60" aria-hidden="true">·</span>
              <span className={`whitespace-nowrap ${mood >= 70 ? 'text-[#86efac]' : mood >= 50 ? 'text-[#fde047]' : 'text-[#fca5a5]'}`}>
                مود {mood}%
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-[#c89b3c]/25 shrink-0" aria-hidden="true" />

          {/* Current Customers */}
          <div className="flex flex-col shrink-0">
            <span className="text-[10px] font-semibold text-[#cbb799] whitespace-nowrap">الزباين</span>
            <div className="flex items-center gap-1 text-xs xl:text-sm font-bold text-[#f7ebd4] tabular-nums leading-tight whitespace-nowrap">
              <Users className="w-3.5 h-3.5 text-[#d49b38] shrink-0" aria-hidden="true" />
              <span data-testid="hud-customers" className="whitespace-nowrap">
                {activeCustomerCount} / {branchProg.tablesOwned}
              </span>
            </div>
          </div>

          <div className="hidden sm:block h-7 w-px bg-[#c89b3c]/25 shrink-0" aria-hidden="true" />

          {/* Branch & Day (clickable to open interactive Cairo Map) */}
          <button
            type="button"
            onClick={onOpenMap}
            aria-label={`فتح خريطة القاهرة — ${branch.name}`}
            className="hidden sm:flex flex-col text-right px-1.5 py-0.5 -my-0.5 rounded-lg hover:bg-[#2c1e16] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <span className="text-[10px] font-semibold text-[#cbb799] whitespace-nowrap">
              اليوم {state.dayNumber} · {getTimeOfDayLabel(state.timeOfDay)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs xl:text-sm font-bold text-[#fde68a] leading-tight whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-[#d49b38] shrink-0" aria-hidden="true" />
              {branch.name}
              {activeSpec.id !== 'classic' && (
                <span
                  data-testid="hud-active-spec"
                  className="text-[10.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#362418] border border-[#d49b38]/40 text-[#f3cf7a]"
                >
                  {activeSpec.icon} {activeSpec.shortLabel}
                </span>
              )}
            </span>
          </button>

          <div className="hidden md:block h-7 w-px bg-[#c89b3c]/25 shrink-0" aria-hidden="true" />

          {/* Clickable Live Weather & Egyptian Season Readout */}
          <button
            type="button"
            onClick={onOpenWeather}
            aria-label={`حالة الطقس والموسم: ${weatherCfg.name} — ${seasonCfg.name}`}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#2c1e16] hover:bg-[#3a281d] border border-[#c89b3c]/30 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            {renderMiniWeatherIcon(weatherCfg.id)}
            <span
              data-testid="hud-weather"
              className="text-xs font-bold text-[#f7ebd4] whitespace-nowrap"
            >
              {weatherCfg.shortLabel}
            </span>
            {seasonCfg.id !== 'ordinary' && (
              <span
                data-testid="hud-season"
                className="px-1.5 py-0.5 rounded bg-[#3d2817] border border-[#d49b38]/40 text-[10.5px] font-extrabold text-[#fde68a] whitespace-nowrap"
              >
                {seasonCfg.badge} {seasonCfg.shortLabel}
              </span>
            )}
          </button>
        </div>

        {/* Left Cluster (RTL End): Story/Missions, Alerts & Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          {strikingCount > 0 && (
            <div className="hidden 2xl:flex items-center px-2.5 py-2 rounded-lg bg-[#7f1d1d]/95 border border-[#fca5a5]/70 text-xs font-extrabold text-[#fef2f2] whitespace-nowrap">
              إضراب موظفين! ({strikingCount})
            </div>
          )}

          {state.unpaidWages > 0 && (
            <div className="hidden 2xl:flex items-center px-2.5 py-2 rounded-lg bg-[#5c1d18]/95 border border-[#f87171]/60 text-xs font-bold text-[#fee2e2] whitespace-nowrap">
              يومية مستحقة: {state.unpaidWages.toLocaleString('ar-EG')} ج
            </div>
          )}

          {encroaching && (
            <div className="hidden 2xl:flex items-center px-2.5 py-2 rounded-lg bg-[#6b3410]/95 border border-[#fbbf24]/60 text-xs font-bold text-[#fef3c7] whitespace-nowrap">
              فرش بدون رخصة حي
            </div>
          )}

          <button
            type="button"
            data-testid="open-season-pass"
            onClick={onOpenSeasonPass}
            aria-label={`بطاقة الموسم: ${seasonPassTheme.name} (${seasonPassReadyCount} مكافآت جاهزة)`}
            className="relative h-10 px-2 2xl:px-2.5 rounded-xl bg-[#2a1738]/95 hover:bg-[#3a204d] border border-[#c084fc]/75 flex items-center gap-1 text-xs 2xl:text-sm font-extrabold text-[#f3e8ff] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <Trophy className="w-3.5 h-3.5 text-[#facc15] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">الموسم</span>
            {seasonPassReadyCount > 0 && (
              <span className="min-w-[17px] h-[17px] px-1 rounded-md bg-[#facc15] text-[#1a110b] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                {seasonPassReadyCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="open-talents"
            onClick={onOpenTalents}
            aria-label={`شجرة مواهب المعلم (مستوى ${talentLevel}، ${unspentTalentPoints} نقاط متاحة)`}
            className="relative h-10 px-2 2xl:px-2.5 rounded-xl bg-[#192c24]/95 hover:bg-[#233d32] border border-[#34d399]/75 flex items-center gap-1 text-xs 2xl:text-sm font-extrabold text-[#a7f3d0] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <Award className="w-3.5 h-3.5 text-[#34d399] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">المواهب</span>
            {unspentTalentPoints > 0 && (
              <span className="min-w-[17px] h-[17px] px-1 rounded-md bg-[#22c55e] text-[#052e16] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                {unspentTalentPoints}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="open-antiques"
            onClick={onOpenAntiques}
            aria-label={`ألبوم التحف (${unlockedAntiques} مفتوح)`}
            className="relative h-10 px-2 2xl:px-2.5 rounded-xl bg-[#2b1e14]/95 hover:bg-[#3d2b1c] border border-[#d49b38]/75 flex items-center gap-1 text-xs 2xl:text-sm font-extrabold text-[#fef08a] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <Archive className="w-3.5 h-3.5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">التحف</span>
            {antiqueGiftReady && (
              <span className="min-w-[17px] h-[17px] px-1 rounded-md bg-[#16a34a] text-white text-[9.5px] font-extrabold flex items-center justify-center">
                هدية
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="open-events"
            onClick={onOpenEvents}
            aria-label={`أحداث الحي والأزمات (علاقة الحي ${economicRelation})`}
            className={`relative h-10 px-2 2xl:px-2.5 rounded-xl border flex items-center gap-1 text-xs 2xl:text-sm font-extrabold shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a] ${
              activeEconomicEvent
                ? 'bg-[#4f1b15]/95 hover:bg-[#66231b] border-[#f87171] text-[#fecaca]'
                : 'bg-[#2a1a14]/95 hover:bg-[#3c261d] border-[#c89b3c]/70 text-[#fde68a]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">الأحداث</span>
            {activeEconomicEvent && (
              <span className="min-w-[17px] h-[17px] px-1 rounded-md bg-[#ef4444] text-white text-[10px] font-extrabold flex items-center justify-center">
                !
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="open-celebrities"
            onClick={onOpenCelebrities}
            aria-label={`ضيوف القهوة (${discoveredCelebrities} مفتوح)`}
            className="relative h-10 px-2 2xl:px-2.5 rounded-xl bg-[#311f10]/95 hover:bg-[#462c16] border border-[#facc15]/75 flex items-center gap-1 text-xs 2xl:text-sm font-extrabold text-[#fef08a] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#facc15] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">الضيوف</span>
            {celebAlert && (
              <span className="min-w-[17px] h-[17px] px-1 rounded-md bg-[#facc15] text-[#1a110b] text-[10px] font-extrabold flex items-center justify-center">
                !
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="open-story-missions"
            onClick={() => onOpenStory('story')}
            aria-label={`القصة والمهمات (${claimableRewards} مكافآت جاهزة)`}
            className="relative h-10 px-2 2xl:px-2.5 rounded-xl bg-[#2b1c12]/95 hover:bg-[#3c2718] border border-[#d49b38]/70 flex items-center gap-1 text-xs 2xl:text-sm font-extrabold text-[#fde68a] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <ScrollText className="w-3.5 h-3.5 text-[#f3cf7a] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">المهمات</span>
            {claimableRewards > 0 && (
              <span className="min-w-[17px] h-[17px] px-1 rounded-md bg-[#16a34a] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                {claimableRewards}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`الإشعارات (${unreadNotifications} غير مقروء)`}
            className="relative w-10 h-10 rounded-xl bg-[#211610]/95 hover:bg-[#322219] border border-[#c89b3c]/45 flex items-center justify-center text-[#f5ebd8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <Bell className="w-4 h-4 text-[#f3cf7a]" aria-hidden="true" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-md bg-[#dc2626] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="إعدادات اللعبة والصوت"
            className="w-10 h-10 rounded-xl bg-[#211610]/95 hover:bg-[#322219] border border-[#c89b3c]/45 flex items-center justify-center text-[#f5ebd8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde68a]"
          >
            <Settings className="w-4 h-4 text-[#f3cf7a]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            tabIndex={-1}
            aria-label={state.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="w-10 h-10 rounded-xl bg-[#211610]/95 hover:bg-[#322219] border border-[#c89b3c]/45 flex items-center justify-center text-[#f5ebd8] transition-colors cursor-pointer"
          >
            {state.muted ? (
              <VolumeX className="w-4 h-4 text-[#cbb799]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#f3cf7a]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            tabIndex={-1}
            aria-label="إيقاف مؤقت"
            className="w-10 h-10 rounded-xl bg-[#211610]/95 hover:bg-[#322219] border border-[#c89b3c]/45 flex items-center justify-center text-[#f5ebd8] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4 text-[#f3cf7a]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop Live Banners Row (Inventory Shortage, Economic Crisis, Celebrity Visit, Derby Match, Emergency) */}
      {(inventoryAlerts.empty.length > 0 ||
        activeEconomicEvent ||
        activeCelebrityGuest ||
        derbyMatch?.active ||
        derbyRewardReady ||
        (activeEmergency && emergencyDef)) && (
        <div className="flex flex-wrap items-center gap-2">
          {inventoryAlerts.empty.length > 0 && (
            <button
              type="button"
              data-testid="hud-inventory-shortage-banner"
              onClick={onOpenInventory}
              className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#5c1814]/95 hover:bg-[#731f1a] border border-[#f87171] text-xs font-extrabold text-[#fef2f2] shadow-[0_8px_20px_rgba(0,0,0,0.45)] cursor-pointer transition-colors"
            >
              <AlertTriangle className="w-4 h-4 text-[#fca5a5] shrink-0" aria-hidden="true" />
              <span>
                نقص خامات في المخزن ({inventoryAlerts.empty.length}) — بعض الأصناف مقفولة!
              </span>
              <span className="px-2 py-0.5 rounded bg-[#1a110b] text-[#fde68a]">
                اطلب خامات
              </span>
            </button>
          )}

          {activeEconomicEvent && (
            <button
              type="button"
              data-testid="hud-economic-banner"
              onClick={onOpenActiveEconomicEvent}
              className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#4b1a14]/95 hover:bg-[#612119] border border-[#f87171] text-xs font-extrabold text-[#fef08a] shadow-[0_8px_20px_rgba(0,0,0,0.45)] cursor-pointer transition-colors"
            >
              <AlertTriangle className="w-4 h-4 text-[#f87171] shrink-0" aria-hidden="true" />
              <span>
                {activeEconomicEvent.title} — دوس وخد قرارك يا معلم!
              </span>
              <span className="px-2 py-0.5 rounded bg-[#1a110b] text-[#fca5a5]">
                قرار عاجل
              </span>
            </button>
          )}

          {activeCelebrityVisit && activeCelebrityGuest && (
            <button
              type="button"
              data-testid="hud-celebrity-banner"
              onClick={onOpenActiveCelebrityVisit}
              className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#3c2712]/95 hover:bg-[#4e3317] border border-[#facc15] text-xs font-extrabold text-[#fef08a] shadow-[0_8px_20px_rgba(0,0,0,0.45)] cursor-pointer transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#facc15] shrink-0" aria-hidden="true" />
              <span>
                ضيف مشهور في القهوة: {activeCelebrityGuest.title} — دوس للترحيب والبقشيش
              </span>
              <span className="px-2 py-0.5 rounded bg-[#1a110b] text-[#fde047] tabular-nums">
                {Math.ceil(activeCelebrityVisit.remainingSeconds)}ث
              </span>
            </button>
          )}

          {(derbyMatch?.active || derbyRewardReady) && (
            <div
              data-testid="hud-derby-banner"
              className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#1c2433]/95 border border-[#60a5fa]/75 text-xs font-extrabold text-[#f8fafc] shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
            >
              <Trophy className="w-4 h-4 text-[#facc15] shrink-0" aria-hidden="true" />
              <span>ماتش القمة:</span>
              <span className="px-2 py-0.5 rounded bg-[#7f1d1d] text-[#fee2e2] tabular-nums">
                {DERBY_MATCH_CONFIG.redTableLabel} ({derbyMatch.redOrders})
              </span>
              <span className="text-[#fde68a]">VS</span>
              <span className="px-2 py-0.5 rounded bg-[#334155] text-[#f8fafc] tabular-nums">
                {DERBY_MATCH_CONFIG.whiteTableLabel} ({derbyMatch.whiteOrders})
              </span>
              {derbyRewardReady ? (
                <button
                  type="button"
                  onClick={onClaimDerbyReward}
                  className="px-3 py-1 rounded-lg bg-[#4ade80] hover:bg-[#86efac] text-[#0e1f14] text-xs font-extrabold cursor-pointer transition-colors"
                >
                  استلم مكافأة القمة
                </button>
              ) : (
                <span className="px-2 py-0.5 rounded bg-[#0f172a] text-[#93c5fd] tabular-nums">
                  {Math.ceil(derbyMatch.remainingSeconds)}ث
                </span>
              )}
            </div>
          )}

          {activeEmergency && emergencyDef && (
            <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#4f1b15]/95 border border-[#facc15]/75 text-xs font-bold text-[#fef08a] shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
              <button
                type="button"
                onClick={() => onOpenStory('missions')}
                className="flex items-center gap-2 text-right cursor-pointer hover:underline"
              >
                <Flame className="w-4 h-4 text-[#facc15] shrink-0" aria-hidden="true" />
                <span>
                  مهمة طارئة: {emergencyDef.title} ({activeEmergency.progress}/{activeEmergency.target})
                </span>
              </button>
              {activeEmergency.completed ? (
                <button
                  type="button"
                  onClick={onClaimEmergency}
                  className="px-3 py-1 rounded-lg bg-[#4ade80] hover:bg-[#86efac] text-[#0e1f14] text-xs font-extrabold cursor-pointer transition-colors"
                >
                  استلم +{emergencyDef.rewardMoney} ج
                </button>
              ) : (
                <span className="px-2 py-0.5 rounded bg-[#270d0a] text-[#fde68a] tabular-nums">
                  {Math.ceil(activeEmergency.remainingSeconds)}ث
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
