import React from 'react';
import { CalendarDays, CloudSun, MoonStar, Sun, Wind, X } from 'lucide-react';
import { getSeasonConfig, SEASONS_LIST } from '../game/phase2';
import { WEATHER_CONFIG, WEATHER_ORDER } from '../game/weather';
import type { PersistentGameState, SeasonId, WeatherId } from '../game/types';

interface WeatherModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onSelectWeather: (weather: WeatherId) => void;
  onToggleAutoCycle: () => void;
  onSelectSeason: (season: SeasonId) => void;
  onToggleSeasonAutoCycle: () => void;
}

function renderWeatherIcon(id: WeatherId) {
  switch (id) {
    case 'ramadan_night':
      return <MoonStar className="w-5 h-5 text-[#fde68a]" aria-hidden="true" />;
    case 'breeze':
      return <CloudSun className="w-5 h-5 text-[#93c5fd]" aria-hidden="true" />;
    case 'khamasin':
      return <Wind className="w-5 h-5 text-[#fdba74]" aria-hidden="true" />;
    case 'sunny':
    default:
      return <Sun className="w-5 h-5 text-[#facc15]" aria-hidden="true" />;
  }
}

export const WeatherModal: React.FC<WeatherModalProps> = ({
  state,
  onClose,
  onSelectWeather,
  onToggleAutoCycle,
  onSelectSeason,
  onToggleSeasonAutoCycle,
}) => {
  const current = WEATHER_CONFIG[state.weather ?? 'sunny'];
  const currentSeason = getSeasonConfig(state.season);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الطقس والمواسم المصرية"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88dvh] sm:max-h-[84vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">الطقس والمواسم المصرية</h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              الجو والمناسبات المصرية بتغيّر زحمة الزباين والبقشيش وزينة القهوة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق حالة الطقس"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto ahwa-scroll space-y-5">
          {/* Egyptian Seasonal Events Section */}
          <section className="space-y-3">
            <div className="p-3.5 rounded-xl bg-[#2b1e16] border border-[#d49b38]/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CalendarDays className="w-5 h-5 text-[#facc15] shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-extrabold text-[#fde68a]">
                    الموسم الحالي: {currentSeason.badge} {currentSeason.name}
                  </h3>
                  <p className="text-[11px] text-[#cbb799]">بيتجدد كل يومين تلقائياً أو اختار موسمك</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={state.seasonAutoCycle}
                aria-label="تفعيل أو إيقاف تدوير المواسم تلقائياً"
                onClick={onToggleSeasonAutoCycle}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  state.seasonAutoCycle
                    ? 'bg-[#174837] hover:bg-[#1e5c47] border border-[#d49b38]/60 text-[#fde68a]'
                    : 'bg-[#35261d] hover:bg-[#443126] text-[#cbb799]'
                }`}
              >
                {state.seasonAutoCycle ? 'مواسم تلقائية' : 'موسم مثبّت'}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {SEASONS_LIST.map((s) => {
                const selected = (state.season ?? 'ordinary') === s.id;
                const trafficPct = Math.round((s.trafficMultiplier - 1) * 100);
                const tipPct = Math.round((s.tipMultiplier - 1) * 100);
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectSeason(s.id)}
                    className={`text-right p-3 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      selected
                        ? 'bg-[#352417] border-[#d49b38]'
                        : 'bg-[#1c130e] hover:bg-[#2a1d15] border-[#c89b3c]/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#fff4de]">
                        {s.badge} {s.name}
                      </span>
                      {selected && (
                        <span className="text-[10px] font-extrabold text-[#fde68a]">شغال</span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#cbb799] leading-relaxed">{s.description}</p>
                    <div className="flex flex-wrap gap-2 text-[11px] font-bold pt-0.5 tabular-nums">
                      <span className={trafficPct >= 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                        زباين {trafficPct >= 0 ? `+${trafficPct}%` : `${trafficPct}%`}
                      </span>
                      <span className="text-[#cbb799]/40">·</span>
                      <span className="text-[#fde68a]">
                        بقشيش {tipPct >= 0 ? `+${tipPct}%` : `${tipPct}%`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[#c89b3c]/20" />

          {/* Weather Auto-cycle switch */}
          <div className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-[#fff4de]">
                تغيير الطقس تلقائياً مع مرور الوقت
              </div>
              <p className="text-xs text-[#cbb799] mt-0.5">
                الجو الحالي: <strong className="text-[#fde68a]">{current.name}</strong>
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.weatherAutoCycle}
              aria-label="تفعيل أو إيقاف التغيير التلقائي للطقس"
              onClick={onToggleAutoCycle}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                state.weatherAutoCycle
                  ? 'bg-[#174837] hover:bg-[#1e5c47] border border-[#d49b38]/60 text-[#fde68a]'
                  : 'bg-[#35261d] hover:bg-[#443126] text-[#cbb799]'
              }`}
            >
              {state.weatherAutoCycle ? 'متغير تلقائياً' : 'مثبّت يدوياً'}
            </button>
          </div>

          {/* All 4 Egyptian Weather Modes */}
          <div className="space-y-3">
            {WEATHER_ORDER.map((id) => {
              const cfg = WEATHER_CONFIG[id];
              const isSelected = state.weather === id;
              const trafficPct = Math.round((cfg.trafficMultiplier - 1) * 100);
              const trafficLabel =
                trafficPct > 0
                  ? `زحمة زباين +${trafficPct}%`
                  : trafficPct < 0
                  ? `زباين ${trafficPct}%`
                  : 'زحمة طبيعية';
              const moodLabel =
                cfg.moodBonus >= 0 ? `مزاج +${cfg.moodBonus}%` : `مزاج ${cfg.moodBonus}%`;

              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectWeather(id)}
                  className={`w-full text-right p-4 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#332418] border-[#d49b38]'
                      : 'bg-[#1d140f] hover:bg-[#2a1d15] border-[#c89b3c]/20'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#2a1d15] border border-[#c89b3c]/30 flex items-center justify-center shrink-0 mt-0.5">
                      {renderWeatherIcon(id)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#fff4de]">{cfg.name}</h3>
                      <p className="text-xs text-[#cbb799] mt-0.5 leading-relaxed">
                        {cfg.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold mt-2 tabular-nums">
                        <span
                          className={
                            trafficPct > 0
                              ? 'text-[#86efac]'
                              : trafficPct < 0
                              ? 'text-[#fca5a5]'
                              : 'text-[#fde68a]'
                          }
                        >
                          {trafficLabel}
                        </span>
                        <span className="text-[#cbb799]/50" aria-hidden="true">·</span>
                        <span className={cfg.moodBonus >= 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                          {moodLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="text-xs font-extrabold text-[#fde68a] shrink-0 whitespace-nowrap">
                      شغال حالياً
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
