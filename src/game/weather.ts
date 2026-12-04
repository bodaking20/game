import type { WeatherConfig, WeatherId } from './types';

export const WEATHER_CYCLE_SECONDS = 42;

export const WEATHER_CONFIG: Record<WeatherId, WeatherConfig> = {
  sunny: {
    id: 'sunny',
    name: 'جو مشمس صافي',
    shortLabel: 'مشمس',
    description: 'شمس القاهرة الدافية منورة القهوة — إقبال طبيعي ومزاج حلو طول النهار.',
    trafficMultiplier: 1.0,
    moodBonus: 4,
    tipBonusMultiplier: 1.0,
    lighting: {
      backdrop: '#3a2a1d',
      ambientGlowColor: '248, 200, 102',
      ambientGlowAlpha: 0.14,
      sunBeamAlpha: 0.14,
      lanternBoost: 0.65,
      showRamadanDecor: false,
      showStars: false,
    },
  },
  breeze: {
    id: 'breeze',
    name: 'نسيم العصرية',
    shortLabel: 'طراوة',
    description: 'هوا لطيف وطراوة عصرية تفتح النفس على القعدة — الزباين بيزيدوا ومودهم بيروق.',
    trafficMultiplier: 1.2,
    moodBonus: 10,
    tipBonusMultiplier: 1.1,
    lighting: {
      backdrop: '#2e2119',
      ambientGlowColor: '238, 174, 78',
      ambientGlowAlpha: 0.13,
      sunBeamAlpha: 0.06,
      lanternBoost: 1.05,
      showRamadanDecor: false,
      showStars: false,
    },
  },
  ramadan_night: {
    id: 'ramadan_night',
    name: 'ليلة رمضانية',
    shortLabel: 'ليلة رمضانية',
    description: 'فوانيس وزينة رمضان منورة الشارع — زحمة سهرة رهيبة ومزاج عالي وبقشيش أكتر!',
    trafficMultiplier: 1.48,
    moodBonus: 16,
    tipBonusMultiplier: 1.3,
    lighting: {
      backdrop: '#141526',
      ambientGlowColor: '250, 186, 62',
      ambientGlowAlpha: 0.18,
      sunBeamAlpha: 0,
      lanternBoost: 1.9,
      showRamadanDecor: true,
      showStars: true,
    },
  },
  khamasin: {
    id: 'khamasin',
    name: 'رياح خماسين',
    shortLabel: 'خماسين',
    description: 'جو مغبّر وحر شوية في الشارع — الزباين أقل والمزاج محتاج نضافة وسعر حنين.',
    trafficMultiplier: 0.72,
    moodBonus: -11,
    tipBonusMultiplier: 0.85,
    lighting: {
      backdrop: '#3c2d1c',
      ambientGlowColor: '214, 152, 76',
      ambientGlowAlpha: 0.1,
      sunBeamAlpha: 0.04,
      lanternBoost: 0.75,
      hazeColor: 'rgba(202, 148, 78, 0.16)',
      showRamadanDecor: false,
      showStars: false,
    },
  },
};

export const WEATHER_ORDER: WeatherId[] = ['sunny', 'breeze', 'ramadan_night', 'khamasin'];

export function pickNextWeather(
  current: WeatherId,
  timeOfDay: number,
  rng: () => number = Math.random
): WeatherId {
  // Evening/Night favors Ramadan Night & Pleasant Breeze
  if (timeOfDay >= 0.62) {
    const candidates: WeatherId[] = ['ramadan_night', 'ramadan_night', 'breeze'];
    const filtered = candidates.filter((w) => w !== current);
    return filtered[Math.floor(rng() * filtered.length)] ?? 'ramadan_night';
  }

  // Morning favors Sunny with occasional Khamasin
  if (timeOfDay < 0.34) {
    const candidates: WeatherId[] = ['sunny', 'sunny', 'breeze', 'khamasin'];
    const filtered = candidates.filter((w) => w !== current);
    return filtered[Math.floor(rng() * filtered.length)] ?? 'sunny';
  }

  // Afternoon transitions between Breeze, Sunny, and occasional Ramadan dusk preview
  const candidates: WeatherId[] = ['breeze', 'sunny', 'ramadan_night', 'khamasin'];
  const filtered = candidates.filter((w) => w !== current);
  return filtered[Math.floor(rng() * filtered.length)] ?? 'breeze';
}

export function getWeatherShiftNotificationMessage(weather: WeatherId): string {
  switch (weather) {
    case 'ramadan_night':
      return 'بدأت ليلة رمضانية منورة بالفوانيس! الزباين والمزاج في السما 🌙';
    case 'breeze':
      return 'نسيم العصرية هبّ على الشارع — القعدة رايقة والزباين جايين';
    case 'khamasin':
      return 'رياح خماسين وتراب في الجو النهاردة — الزباين أقل شوية، اهتم بالنضافة';
    case 'sunny':
    default:
      return 'جو مشمس صافي في القاهرة — صباح الفل والشغل ماشي زي الساعة';
  }
}
