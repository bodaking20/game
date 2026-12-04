import React, { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import type {
  DailySeriesPoint,
  DistributionItem,
  FunnelStepMetric,
} from '../analytics/metrics';

Chart.register(
  LineController,
  BarController,
  DoughnutController,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const PALETTE = ['#d49b38', '#4ade80', '#38bdf8', '#f97316', '#a78bfa', '#f472b6'];

export const ActivityTrendChart: React.FC<{ series: DailySeriesPoint[] }> = ({ series }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    chartRef.current?.destroy();

    const labels = series.map((pt) => pt.date.slice(5));
    chartRef.current = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'نشطين يومياً',
            data: series.map((pt) => pt.activeUsers),
            borderColor: '#d49b38',
            backgroundColor: 'rgba(212, 155, 56, 0.16)',
            fill: true,
            tension: 0.3,
            pointRadius: 2.5,
            borderWidth: 2,
          },
          {
            label: 'لاعبين جدد',
            data: series.map((pt) => pt.newUsers),
            borderColor: '#4ade80',
            backgroundColor: 'rgba(74, 222, 128, 0.12)',
            fill: false,
            tension: 0.3,
            pointRadius: 2.5,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: '#e7d6bd',
              boxWidth: 10,
              font: { family: 'Cairo, sans-serif', size: 11 },
            },
          },
        },
        scales: {
          x: {
            ticks: { color: '#a9957a', maxRotation: 0, autoSkip: true, maxTicksLimit: 7 },
            grid: { color: 'rgba(255,255,255,0.05)' },
          },
          y: {
            beginAtZero: true,
            ticks: { color: '#a9957a', precision: 0 },
            grid: { color: 'rgba(255,255,255,0.06)' },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [series]);

  return (
    <div className="relative h-56 w-full">
      <canvas ref={canvasRef} aria-label="رسم بياني للنشاط اليومي واللاعبين الجدد" />
    </div>
  );
};

export const BreakdownDoughnutChart: React.FC<{
  items: DistributionItem[];
  title: string;
}> = ({ items, title }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    chartRef.current?.destroy();

    chartRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: items.map((i) => i.label),
        datasets: [
          {
            data: items.map((i) => i.count),
            backgroundColor: items.map((_, idx) => PALETTE[idx % PALETTE.length]),
            borderColor: '#1c1714',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#e7d6bd',
              boxWidth: 10,
              font: { family: 'Cairo, sans-serif', size: 11 },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [items]);

  return (
    <div className="relative h-52 w-full">
      <canvas ref={canvasRef} aria-label={title} />
    </div>
  );
};

export const FunnelBarChart: React.FC<{ steps: FunnelStepMetric[] }> = ({ steps }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    chartRef.current?.destroy();

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: steps.map((s) => s.label),
        datasets: [
          {
            label: 'النسبة من إجمالي اللاعبين (%)',
            data: steps.map((s) => s.percentOfTotal),
            backgroundColor: steps.map((_, idx) =>
              idx === 0 ? '#4ade80' : idx <= 3 ? '#d49b38' : '#38bdf8'
            ),
            borderRadius: 6,
            barThickness: 18,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.parsed.x}%`,
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            max: 100,
            ticks: {
              color: '#a9957a',
              callback: (v) => `${v}%`,
            },
            grid: { color: 'rgba(255,255,255,0.06)' },
          },
          y: {
            ticks: {
              color: '#f5ebd8',
              font: { family: 'Cairo, sans-serif', size: 11 },
            },
            grid: { display: false },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [steps]);

  return (
    <div className="relative h-72 w-full">
      <canvas ref={canvasRef} aria-label="رسم بياني لمراحل تقدم اللاعبين" />
    </div>
  );
};

export const AdPlacementBarChart: React.FC<{
  placements: { label: string; opportunities: number; completions: number }[];
}> = ({ placements }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    chartRef.current?.destroy();

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: placements.map((p) => p.label),
        datasets: [
          {
            label: 'فرص الإعلان',
            data: placements.map((p) => p.opportunities),
            backgroundColor: '#d49b38',
            borderRadius: 6,
          },
          {
            label: 'مشاهدات مكتملة',
            data: placements.map((p) => p.completions),
            backgroundColor: '#4ade80',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 200 },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: '#e7d6bd',
              boxWidth: 10,
              font: { family: 'Cairo, sans-serif', size: 11 },
            },
          },
        },
        scales: {
          x: {
            ticks: {
              color: '#f5ebd8',
              font: { family: 'Cairo, sans-serif', size: 11 },
            },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            ticks: { color: '#a9957a', precision: 0 },
            grid: { color: 'rgba(255,255,255,0.06)' },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [placements]);

  return (
    <div className="relative h-56 w-full">
      <canvas ref={canvasRef} aria-label="رسم بياني لفرص ومشاهدات الإعلانات حسب المكان" />
    </div>
  );
};
