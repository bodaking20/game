import React, { useState } from 'react';
import {
  BarChart3,
  Clock,
  Coffee,
  Coins,
  MapPin,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  formatPlayDurationArabic,
  getBranchFinancialBreakdown,
  getDailyChartSeries,
  getPeakHoursSummary,
  getTopSellingItems,
  getWeeklyChartSeries,
} from '../game/reports';
import type { PersistentGameState } from '../game/types';

interface FinancialReportsModalProps {
  state: PersistentGameState;
  onClose: () => void;
}

export const FinancialReportsModal: React.FC<FinancialReportsModalProps> = ({
  state,
  onClose,
}) => {
  const [periodView, setPeriodView] = useState<'daily' | 'weekly'>('daily');

  const reports = state.reports;
  const series =
    periodView === 'daily'
      ? getDailyChartSeries(reports, 7)
      : getWeeklyChartSeries(reports);
  const topItems = getTopSellingItems(reports);
  const peakHours = getPeakHoursSummary(reports);
  const branchRows = getBranchFinancialBreakdown(state);

  const todayIncome = Math.round(reports.currentDay.income);
  const todayExpenses = Math.round(reports.currentDay.expenses);
  const todayProfit = todayIncome - todayExpenses;

  const maxChartVal = Math.max(
    100,
    ...series.map((p) => Math.max(p.income, p.expenses, Math.abs(p.profit)))
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="التقارير المالية والإحصائيات"
      data-testid="financial-reports-modal"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-[#facc15] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#fde68a]">
                دفتر الحسابات والتقارير المالية
              </h2>
              <p className="text-xs text-[#cbb799]">
                تابع الدخل والمصروف والربح الصافي، أكتر الأصناف مبيعاً، وأوقات الذروة لكل الفروع
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التقارير المالية"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto ahwa-scroll space-y-5">
          {/* Today's Quick KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30">
              <div className="text-[11px] text-[#cbb799]">دخل اليوم {state.dayNumber}</div>
              <div className="text-base font-extrabold text-[#86efac] tabular-nums mt-0.5">
                +{todayIncome.toLocaleString('ar-EG')} ج
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30">
              <div className="text-[11px] text-[#cbb799]">مصروف اليوم</div>
              <div className="text-base font-extrabold text-[#fca5a5] tabular-nums mt-0.5">
                -{todayExpenses.toLocaleString('ar-EG')} ج
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#2b1e16] border border-[#d49b38]/45">
              <div className="text-[11px] text-[#cbb799]">صافي الربح اليوم</div>
              <div
                className={`text-base font-extrabold tabular-nums mt-0.5 ${
                  todayProfit >= 0 ? 'text-[#fde68a]' : 'text-[#f87171]'
                }`}
              >
                {todayProfit >= 0 ? '+' : ''}
                {todayProfit.toLocaleString('ar-EG')} ج
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30">
              <div className="text-[11px] text-[#cbb799]">بقشيش اليوم</div>
              <div className="text-base font-extrabold text-[#facc15] tabular-nums mt-0.5">
                {Math.round(reports.currentDay.tips).toLocaleString('ar-EG')} ج
              </div>
            </div>
          </div>

          {/* Income / Expense / Profit SVG Chart */}
          <section className="p-4 rounded-xl bg-[#1b120d] border border-[#c89b3c]/35 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                <h3 className="text-sm font-extrabold text-[#fde68a]">
                  الدخل والمصروف والربح
                </h3>
              </div>

              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#2a1d15] border border-[#c89b3c]/30">
                <button
                  type="button"
                  data-testid="reports-daily-tab"
                  aria-pressed={periodView === 'daily'}
                  onClick={() => setPeriodView('daily')}
                  className={`px-3 py-1 rounded-md text-xs font-extrabold cursor-pointer ${
                    periodView === 'daily'
                      ? 'bg-[#d49b38] text-[#1a110b]'
                      : 'text-[#cbb799] hover:text-[#fff4de]'
                  }`}
                >
                  يومي
                </button>
                <button
                  type="button"
                  data-testid="reports-weekly-tab"
                  aria-pressed={periodView === 'weekly'}
                  onClick={() => setPeriodView('weekly')}
                  className={`px-3 py-1 rounded-md text-xs font-extrabold cursor-pointer ${
                    periodView === 'weekly'
                      ? 'bg-[#d49b38] text-[#1a110b]'
                      : 'text-[#cbb799] hover:text-[#fff4de]'
                  }`}
                >
                  أسبوعي
                </button>
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 text-[11px] font-bold text-[#e7d6bd] flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#4ade80]" aria-hidden="true" />
                الدخل
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#f87171]" aria-hidden="true" />
                المصروف
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#facc15]" aria-hidden="true" />
                صافي الربح
              </span>
            </div>

            {/* Crisp Responsive SVG Chart */}
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 560 190"
                className="w-full h-44 min-w-[320px]"
                role="img"
                aria-label="رسم بياني للدخل والمصروف والربح"
              >
                {/* Horizontal grid lines */}
                {[0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = 152 - frac * 124;
                  return (
                    <g key={frac}>
                      <line
                        x1="20"
                        y1={y}
                        x2="544"
                        y2={y}
                        stroke="rgba(200,155,60,0.16)"
                        strokeDasharray="4 4"
                      />
                    </g>
                  );
                })}
                <line x1="20" y1="152" x2="544" y2="152" stroke="rgba(200,155,60,0.4)" />

                {series.map((pt, idx) => {
                  const slotW = 520 / Math.max(1, series.length);
                  const cx = 24 + idx * slotW + slotW * 0.5;
                  const barW = Math.min(18, Math.max(8, slotW * 0.22));
                  const incH = Math.max(2, (pt.income / maxChartVal) * 124);
                  const expH = Math.max(2, (pt.expenses / maxChartVal) * 124);
                  const profH = Math.max(2, (Math.max(0, pt.profit) / maxChartVal) * 124);
                  return (
                    <g key={pt.label}>
                      <rect
                        x={cx - barW * 1.6}
                        y={152 - incH}
                        width={barW}
                        height={incH}
                        rx="3"
                        fill="#4ade80"
                      />
                      <rect
                        x={cx - barW * 0.45}
                        y={152 - expH}
                        width={barW}
                        height={expH}
                        rx="3"
                        fill="#f87171"
                      />
                      <rect
                        x={cx + barW * 0.7}
                        y={152 - profH}
                        width={barW}
                        height={profH}
                        rx="3"
                        fill="#facc15"
                      />
                      <text
                        x={cx}
                        y="172"
                        textAnchor="middle"
                        fill="#e7d6bd"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          {/* Two-column Analytics: Top Selling Items + Peak Hours */}
          <div className="grid sm:grid-cols-2 gap-4">
            {/* Top Selling Menu Items */}
            <section className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-3">
              <div className="flex items-center gap-2">
                <Coffee className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                <h3 className="text-sm font-extrabold text-[#fde68a]">أكتر الأصناف مبيعاً</h3>
              </div>

              <div className="space-y-2.5">
                {topItems.slice(0, 5).map((row, idx) => (
                  <div key={row.itemId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#fff4de]">
                        {idx + 1}. {row.name}
                      </span>
                      <span className="text-[#fde68a] tabular-nums">
                        {row.count} طلب · {row.revenue.toLocaleString('ar-EG')} ج
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#19110c] overflow-hidden">
                      <div
                        className="h-full bg-[#d49b38]"
                        style={{ width: `${Math.max(row.count > 0 ? 6 : 0, row.sharePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Peak Hours Breakdown */}
            <section className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
                <h3 className="text-sm font-extrabold text-[#fde68a]">أوقات الذروة في القهوة</h3>
              </div>

              <div className="space-y-2.5">
                {peakHours.map((slot) => (
                  <div
                    key={slot.period}
                    className={`p-2.5 rounded-xl border ${
                      slot.isPeak
                        ? 'bg-[#362617] border-[#facc15]/60'
                        : 'bg-[#1d140f] border-[#c89b3c]/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#fff4de]">
                        {slot.label}{' '}
                        <span className="text-[10.5px] text-[#cbb799] font-normal">
                          ({slot.timeRange})
                        </span>
                      </span>
                      <span className="text-[#fde68a] tabular-nums">
                        {slot.orders} طلب ({slot.sharePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#140d09] overflow-hidden mt-1.5">
                      <div
                        className={`h-full ${slot.isPeak ? 'bg-[#facc15]' : 'bg-[#60a5fa]'}`}
                        style={{ width: `${Math.max(slot.orders > 0 ? 8 : 0, slot.sharePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Per-Branch Financial Breakdown */}
          <section className="p-4 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
              <h3 className="text-sm font-extrabold text-[#fde68a]">تفصيل الأرباح لكل فرع</h3>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {branchRows.map((b) => (
                <div
                  key={b.branchId}
                  className={`p-3 rounded-xl border ${
                    b.unlocked
                      ? 'bg-[#1d140f] border-[#c89b3c]/30'
                      : 'bg-[#18110d] border-[#c89b3c]/15 opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#fde68a]">{b.name}</span>
                    <span className="text-[10px] font-bold text-[#cbb799] tabular-nums">
                      {b.unlocked ? `${b.orders} طلب` : 'مقفول'}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] tabular-nums">
                    <span className="text-[#86efac]">دخل: {b.income.toLocaleString('ar-EG')} ج</span>
                    <span className="text-[#fca5a5]">
                      صرف: {b.expenses.toLocaleString('ar-EG')} ج
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-extrabold text-[#fff4de] tabular-nums">
                    الصافي: {b.profit >= 0 ? '+' : ''}
                    {b.profit.toLocaleString('ar-EG')} ج
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Lifetime Player Stats */}
          <section className="p-4 rounded-xl bg-[#1b120d] border border-[#d49b38]/40 space-y-3">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#facc15]" aria-hidden="true" />
              <h3 className="text-sm font-extrabold text-[#fde68a]">إحصائيات عمر المعلم</h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-[#261a13] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">إجمالي الأرباح</div>
                <div className="font-extrabold text-[#fde68a] tabular-nums mt-0.5">
                  {Math.round(state.totalEarned).toLocaleString('ar-EG')} ج
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#261a13] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">إجمالي المصاريف</div>
                <div className="font-extrabold text-[#fca5a5] tabular-nums mt-0.5">
                  {Math.round(reports.lifetime.totalExpenses).toLocaleString('ar-EG')} ج
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#261a13] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">إجمالي البقشيش</div>
                <div className="font-extrabold text-[#86efac] tabular-nums mt-0.5">
                  {Math.round(reports.lifetime.totalTips).toLocaleString('ar-EG')} ج
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#261a13] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">أعلى رصيد بالخزنة</div>
                <div className="font-extrabold text-[#facc15] tabular-nums mt-0.5">
                  {Math.round(reports.lifetime.highestCash).toLocaleString('ar-EG')} ج
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#261a13] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">زباين اتخدموا بنجاح</div>
                <div className="font-extrabold text-[#fff4de] tabular-nums mt-0.5">
                  {state.totalServed.toLocaleString('ar-EG')} زبون
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#261a13] border border-[#c89b3c]/20">
                <div className="text-[11px] text-[#cbb799]">مدة اللعب الإجمالية</div>
                <div className="font-extrabold text-[#93c5fd] mt-0.5">
                  {formatPlayDurationArabic(reports.lifetime.totalPlaySeconds)}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
