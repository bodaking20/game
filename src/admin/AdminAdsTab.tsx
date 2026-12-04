import React, { useMemo, useState } from 'react';
import { Calculator, DollarSign, Film, Sliders, TrendingUp } from 'lucide-react';
import type { DateRangeFilter } from '../analytics/metrics';
import {
  computeAdAnalytics,
  type AdEventDoc,
  type RemoteAdsConfig,
} from '../analytics/remoteConfig';
import { AdPlacementBarChart } from './AdminCharts';

interface AdminAdsTabProps {
  adEvents: AdEventDoc[];
  adsConfig: RemoteAdsConfig;
  range: DateRangeFilter;
  onJumpToControl: () => void;
}

export const AdminAdsTab: React.FC<AdminAdsTabProps> = ({
  adEvents,
  adsConfig,
  range,
  onJumpToControl,
}) => {
  const [ecpmInput, setEcpmInput] = useState<string>('4');
  const [optInInput, setOptInInput] = useState<string>('35');

  const ecpmUsd = useMemo(() => {
    const parsed = parseFloat(ecpmInput);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }, [ecpmInput]);

  const assumedOptInPercent = useMemo(() => {
    const parsed = parseFloat(optInInput);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 35;
  }, [optInInput]);

  const summary = useMemo(
    () => computeAdAnalytics(adEvents, range, ecpmUsd, assumedOptInPercent, 50),
    [adEvents, range, ecpmUsd, assumedOptInPercent]
  );

  return (
    <div className="space-y-5" data-testid="admin-tab-panel-ads">
      {/* Remote Ads Status Banner */}
      <div className="rounded-xl bg-[#1c1714] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Film
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              adsConfig.enabled ? 'text-[#4ade80]' : 'text-[#fbbf24]'
            }`}
            aria-hidden="true"
          />
          <div className="text-xs leading-relaxed">
            <div className="font-extrabold text-[#fff4de]">
              حالة الإعلانات الاختيارية الآن:{' '}
              <span className={adsConfig.enabled ? 'text-[#4ade80]' : 'text-[#fde68a]'}>
                {adsConfig.enabled
                  ? `مفعّلة (حد يومي ${adsConfig.dailyCap} إعلانات للاعب)`
                  : 'مقفولة افتراضياً (يتم تسجيل فرص الإعلان فقط للتقدير)'}
              </span>
            </div>
            <p className="text-[#a9957a] mt-0.5">
              إعلانات Rewarded اختيارية ١٠٠٪ في ٣ أماكن بس (مضاعفة الأوفلاين، تموين فوري، تسريع بحث) — بدون أي إعلانات مفاجئة.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onJumpToControl}
          className="min-h-[38px] px-3.5 rounded-lg bg-[#27201b] hover:bg-[#342a23] border border-white/10 text-xs font-bold text-[#fde68a] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تعديل من تاب التحكم</span>
        </button>
      </div>

      {/* Top KPI Tiles */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#1c1714] border border-white/10 p-3.5 space-y-1">
          <div className="text-xs text-[#cbb799] font-semibold">إجمالي فرص الإعلان</div>
          <div
            data-testid="ads-total-opportunities"
            className="text-xl sm:text-2xl font-extrabold tabular-nums text-[#fde68a]"
          >
            {summary.totalOpportunities.toLocaleString('ar-EG')}
          </div>
          <div className="text-[11px] text-[#a9957a]">حتى والإعلانات مقفولة</div>
        </div>

        <div className="rounded-xl bg-[#1c1714] border border-white/10 p-3.5 space-y-1">
          <div className="text-xs text-[#cbb799] font-semibold">مشاهدات مكتملة</div>
          <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-[#4ade80]">
            {summary.totalCompletions.toLocaleString('ar-EG')}
          </div>
          <div className="text-[11px] text-[#a9957a]">
            نسبة القبول الفعلية: {summary.actualOptInRatePercent}%
          </div>
        </div>

        <div className="rounded-xl bg-[#1c1714] border border-white/10 p-3.5 space-y-1">
          <div className="text-xs text-[#cbb799] font-semibold">مشاهدات متوقعة (بالنسبة)</div>
          <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-[#38bdf8]">
            {summary.estimatedImpressionsFromOpportunities.toLocaleString('ar-EG')}
          </div>
          <div className="text-[11px] text-[#a9957a]">عند قبول {assumedOptInPercent}% من الفرص</div>
        </div>

        <div className="rounded-xl bg-[#1c1714] border border-white/10 p-3.5 space-y-1">
          <div className="text-xs text-[#cbb799] font-semibold">التقدير الشهري</div>
          <div
            data-testid="ads-estimated-monthly-usd"
            className="text-xl sm:text-2xl font-extrabold tabular-nums text-[#4ade80]"
            dir="ltr"
          >
            ${summary.estimatedMonthlyUsd.toFixed(2)}
          </div>
          <div className="text-[11px] text-[#a9957a] tabular-nums">
            ≈ {summary.estimatedMonthlyEgp.toLocaleString('ar-EG')} ج.م / شهر
          </div>
        </div>
      </section>

      {/* Editable eCPM Revenue Estimator */}
      <section className="rounded-xl bg-[#1c1714] border border-[#d49b38]/35 p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-[#fde68a]" aria-hidden="true" />
          <h3 className="text-sm font-extrabold text-[#fde68a]">
            حاسبة الإيراد التقديرية (بمعامل eCPM قابل للتعديل)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="ads-ecpm-input" className="block text-xs font-bold text-[#cbb799]">
              معامل eCPM ($ لكل ١,٠٠٠ مشاهدة)
            </label>
            <div className="relative">
              <DollarSign
                className="w-4 h-4 text-[#a9957a] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="ads-ecpm-input"
                data-testid="ads-ecpm-input"
                type="number"
                dir="ltr"
                min={0}
                max={200}
                step={0.5}
                value={ecpmInput}
                onChange={(e) => setEcpmInput(e.target.value)}
                className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm font-bold text-[#fff4de] tabular-nums focus:outline-none focus:border-[#d49b38]"
              />
            </div>
            <p className="text-[11px] text-[#a9957a]">
              متوسط Rewarded Video في مصر والشرق الأوسط عادةً بين $1.5 و $5.0.
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="ads-optin-input" className="block text-xs font-bold text-[#cbb799]">
              نسبة موافقة اللاعبين المتوقعة (%)
            </label>
            <input
              id="ads-optin-input"
              data-testid="ads-optin-input"
              type="number"
              dir="ltr"
              min={0}
              max={100}
              step={5}
              value={optInInput}
              onChange={(e) => setOptInInput(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#120e0c] border border-white/15 text-sm font-bold text-[#fff4de] tabular-nums focus:outline-none focus:border-[#d49b38]"
            />
            <p className="text-[11px] text-[#a9957a]">
              لحساب الإيراد المتوقع من الفرص المسجّلة حتى قبل تشغيل الإعلانات.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
          <div className="p-3 rounded-xl bg-[#14110f] border border-white/10">
            <div className="text-[#a9957a]">إيراد تقديري من الفرص (الفترة)</div>
            <div
              data-testid="ads-period-opp-revenue"
              className="text-base font-extrabold text-[#fde68a] tabular-nums mt-0.5"
              dir="ltr"
            >
              ${summary.estimatedRevenueFromOpportunitiesUsd.toFixed(2)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#14110f] border border-white/10">
            <div className="text-[#a9957a]">إيراد فعلي من المشاهدات المكتملة</div>
            <div className="text-base font-extrabold text-[#4ade80] tabular-nums mt-0.5" dir="ltr">
              ${summary.estimatedRevenueFromCompletionsUsd.toFixed(2)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#14110f] border border-white/10">
            <div className="text-[#a9957a]">معدل الأيام النشطة بالحساب</div>
            <div className="text-base font-extrabold text-[#fff4de] tabular-nums mt-0.5">
              {summary.activeDaysCount} يوم
            </div>
          </div>
        </div>
      </section>

      {/* Per-Placement Chart & Table */}
      <section className="rounded-xl bg-[#1c1714] border border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#d49b38]" aria-hidden="true" />
          <h3 className="text-sm font-extrabold text-[#fff4de]">
            توزيع الفرص والمشاهدات حسب المكان (٣ أماكن اختيارية)
          </h3>
        </div>
        <AdPlacementBarChart placements={summary.byPlacement} />
      </section>

      <section className="rounded-xl bg-[#1c1714] border border-white/10 overflow-x-auto">
        <table className="w-full text-right text-xs">
          <thead className="bg-[#181310] text-[#cbb799] border-b border-white/10">
            <tr>
              <th className="py-3 px-4 font-bold">مكان الإعلان الاختياري</th>
              <th className="py-3 px-3 font-bold">الفرص المسجّلة</th>
              <th className="py-3 px-3 font-bold">المشاهدات المكتملة</th>
              <th className="py-3 px-4 font-bold">نسبة التحويل</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 tabular-nums">
            {summary.byPlacement.map((row) => (
              <tr key={row.placement} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4 font-bold text-[#fff4de]">{row.label}</td>
                <td className="py-3 px-3 text-[#fde68a] font-bold">
                  {row.opportunities.toLocaleString('ar-EG')}
                </td>
                <td className="py-3 px-3 text-[#4ade80] font-bold">
                  {row.completions.toLocaleString('ar-EG')}
                </td>
                <td className="py-3 px-4 text-[#cbb799]">{row.optInRatePercent}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
