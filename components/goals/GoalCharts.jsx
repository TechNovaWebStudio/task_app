'use client';

import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Doughnut, Line, Bar } from 'react-chartjs-2';
import { getCategoryAccent } from '@/utils/goalUtils';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function GoalCharts({ analytics }) {
  if (!analytics) return null;

  const {
    summary = {},
    monthlyProgress = [],
    categoryBreakdown = [],
    yearComparison = [],
  } = analytics;

  const hasGoals = (summary.totalGoals || 0) > 0;

  if (!hasGoals) return null;

  // 1. Completion Doughnut
  const statusData = {
    labels: ['Completed', 'In Progress', 'Not Started'],
    datasets: [
      {
        data: [
          summary.completedGoals || 0,
          summary.inProgressGoals || 0,
          summary.notStartedGoals || 0,
        ],
        backgroundColor: ['#10B981', '#0EA5E9', '#CBD5E1'],
        borderWidth: 0,
        hoverOffset: 4,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '72%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { usePointStyle: true, padding: 14, font: { family: 'Inter', size: 11 } },
      },
    },
  };

  // 2. Monthly Progress Line Chart
  const monthlyData = {
    labels: monthlyProgress.map((m) => m.label),
    datasets: [
      {
        label: 'Avg Progress (%)',
        data: monthlyProgress.map((m) => m.avgProgress || 0),
        borderColor: '#8B16F9',
        backgroundColor: 'rgba(139, 22, 249, 0.1)',
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointBackgroundColor: '#8B16F9',
      },
    ],
  };

  const monthlyOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: { callback: (v) => `${v}%`, font: { size: 10 } },
        grid: { color: 'rgba(148,163,184,0.15)' },
      },
      x: { grid: { display: false }, ticks: { font: { size: 10 } } },
    },
  };

  // 3. Category-wise Bar Chart
  const categoryData = {
    labels: categoryBreakdown.map((c) => c.category),
    datasets: [
      {
        label: 'Avg Progress (%)',
        data: categoryBreakdown.map((c) => c.avgProgress || 0),
        backgroundColor: categoryBreakdown.map((c) => getCategoryAccent(c.category).hex),
        borderRadius: 6,
        maxBarThickness: 36,
      },
    ],
  };

  const categoryOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: (ctx) => {
            const cat = categoryBreakdown[ctx.dataIndex];
            return `${cat.completed}/${cat.total} completed`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: { callback: (v) => `${v}%`, font: { size: 10 } },
        grid: { color: 'rgba(148,163,184,0.15)' },
      },
      x: {
        grid: { display: false },
        ticks: { font: { size: 10 }, maxRotation: 30, minRotation: 0 },
      },
    },
  };

  // 4. Year-over-Year Comparison (shown only when >1 real year exists)
  const showYoY = Array.isArray(yearComparison) && yearComparison.length > 1;
  const yoyData = {
    labels: yearComparison.map((y) => String(y.year)),
    datasets: [
      {
        label: 'Overall Progress (%)',
        data: yearComparison.map((y) => y.overallProgress || 0),
        backgroundColor: '#5635F5',
        borderRadius: 6,
        maxBarThickness: 40,
      },
      {
        label: 'Completed Goals',
        data: yearComparison.map((y) => y.completed || 0),
        backgroundColor: '#10B981',
        borderRadius: 6,
        maxBarThickness: 40,
      },
    ],
  };

  const yoyOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, padding: 12, font: { size: 11 } } },
    },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(148,163,184,0.15)' } },
      x: { grid: { display: false } },
    },
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Completion Breakdown */}
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 min-w-0">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-gray-900">Goal Status</h3>
            <p className="text-xs text-gray-500">Completed vs pending breakdown</p>
          </div>
          <div className="relative h-56 w-full">
            <Doughnut data={statusData} options={doughnutOptions} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
              <span className="text-2xl font-extrabold text-gray-900 tabular-nums">
                {summary.overallProgress ?? 0}%
              </span>
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Overall</span>
            </div>
          </div>
        </div>

        {/* Monthly Progress */}
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 lg:col-span-2 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Monthly Progress Trend</h3>
              <p className="text-xs text-gray-500">Average goal completion percentage across the year</p>
            </div>
            <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full tabular-nums">
              {summary.year === 'all' ? new Date().getFullYear() : summary.year}
            </span>
          </div>
          <div className="h-56 w-full">
            <Line data={monthlyData} options={monthlyOptions} />
          </div>
        </div>
      </div>

      {/* Category Progress + Optional YoY */}
      <div className={`grid grid-cols-1 ${showYoY ? 'lg:grid-cols-2' : ''} gap-4`}>
        {categoryBreakdown.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 min-w-0">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-gray-900">Category Progress</h3>
              <p className="text-xs text-gray-500">Average completion by goal category</p>
            </div>
            <div className="h-56 w-full">
              <Bar data={categoryData} options={categoryOptions} />
            </div>
          </div>
        )}

        {showYoY && (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 min-w-0">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-gray-900">Year-over-Year Comparison</h3>
              <p className="text-xs text-gray-500">Progress across recorded years</p>
            </div>
            <div className="h-56 w-full">
              <Bar data={yoyData} options={yoyOptions} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
