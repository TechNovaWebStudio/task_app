'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Download, ChevronDown, ChevronUp, BarChart3, TrendingUp, CheckCircle2,
  Clock, Calendar, Target, ArrowRight,
} from 'lucide-react';
import {
  Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { reportApi } from '@/services/reportApi';
import { taskApi } from '@/services/taskApi';
import { categoryApi } from '@/services/categoryApi';
import { goalApi } from '@/services/goalApi';
import { exportTasksToCSV } from '@/utils/exportUtils';
import StatsCard from '@/components/StatsCard';
import TaskCard from '@/components/TaskCard';
import TaskModal from '@/components/TaskModal';
import TaskDetailsModal from '@/components/TaskDetailsModal';
import DeleteModal from '@/components/DeleteModal';
import GoalProgressBar from '@/components/goals/GoalProgressBar';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import ErrorState from '@/components/ErrorState';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Daily (Today)' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'last_week', label: 'Last Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'Yearly' },
  { value: 'all_time', label: 'All Time' },
  { value: 'custom', label: 'Custom Range' },
];

export default function ReportsPage() {
  const currentYear = new Date().getFullYear();

  const [reportData, setReportData] = useState(null);
  const [period, setPeriod] = useState('this_week');
  const [reportYear, setReportYear] = useState(String(currentYear));
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categories, setCategories] = useState([]);
  const [goals, setGoals] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedDate, setExpandedDate] = useState(null);

  // Task action modals
  const [detailsTask, setDetailsTask] = useState(null);
  const [editTask, setEditTask] = useState(null);
  const [deleteTaskId, setDeleteTaskId] = useState(null);

  const fetchReports = useCallback(async () => {
    if (period === 'custom' && (!startDate || !endDate)) return;
    setLoading(true);
    setError(null);
    try {
      const payload = { period, year: reportYear };
      if (categoryFilter && categoryFilter !== 'all') payload.category = categoryFilter;
      if (period === 'custom') {
        payload.startDate = startDate;
        payload.endDate = endDate;
      }
      const { data } = await reportApi.getReports(payload);
      setReportData(data.data);
    } catch {
      setError('Failed to load report analytics. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [period, reportYear, categoryFilter, startDate, endDate]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    categoryApi.getCategories().then((res) => setCategories(res.data?.data || [])).catch(() => {});
    goalApi.getGoals({ limit: 100 }).then((res) => setGoals(res.data?.data || [])).catch(() => {});
  }, []);

  const handleExport = () => {
    const tasks = reportData?.taskDetails || [];
    if (tasks.length === 0) {
      toast.error('No task data available to export');
      return;
    }
    exportTasksToCSV(tasks, `task-report-${period}-${reportYear}.csv`);
    toast.success('Report exported to CSV');
  };

  const handleComplete = async (taskId, isCompleted) => {
    try {
      if (isCompleted) await taskApi.completeTask(taskId);
      else await taskApi.pendingTask(taskId);
      toast.success(isCompleted ? 'Task completed' : 'Task marked pending');
      window.dispatchEvent(new Event('goals-changed'));
      fetchReports();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTaskId) return;
    try {
      await taskApi.deleteTask(deleteTaskId);
      toast.success('Task deleted');
      setDeleteTaskId(null);
      window.dispatchEvent(new Event('goals-changed'));
      fetchReports();
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const yearOptions = [currentYear + 1, currentYear, currentYear - 1, currentYear - 2];

  const renderContent = () => {
    if (loading && !reportData) {
      return <LoadingSkeleton type="page" />;
    }

    if (error && !reportData) {
      return <ErrorState message={error} onRetry={fetchReports} />;
    }

    if (!reportData) return null;

    const {
      totalTasks = 0,
      completedTasks = 0,
      nonCompletedTasks = 0,
      completionPercentage = 0,
      dailyReports = [],
      monthlyBreakdown = null,
      categoryBreakdown = [],
      priorityBreakdown = [],
      goalSummary = null,
      taskDetails = [],
    } = reportData;

    const trendLabels = monthlyBreakdown
      ? monthlyBreakdown.map((m) => m.label)
      : [...dailyReports].reverse().map((d) => {
          try { return format(parseISO(d.date), 'MMM d'); } catch { return d.date; }
        });

    const trendData = {
      labels: trendLabels,
      datasets: [
        {
          label: 'Completed',
          data: monthlyBreakdown
            ? monthlyBreakdown.map((m) => m.completed)
            : [...dailyReports].reverse().map((d) => d.completedTasks),
          backgroundColor: '#10B981',
          borderRadius: 6,
          maxBarThickness: 28,
        },
        {
          label: 'Pending',
          data: monthlyBreakdown
            ? monthlyBreakdown.map((m) => m.nonCompleted)
            : [...dailyReports].reverse().map((d) => d.nonCompletedTasks),
          backgroundColor: '#F59E0B',
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    };

    const barOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', labels: { usePointStyle: true, font: { size: 11 } } },
      },
      scales: {
        x: { stacked: true, grid: { display: false }, ticks: { font: { size: 10 } } },
        y: { stacked: true, beginAtZero: true, ticks: { precision: 0, font: { size: 10 } }, grid: { color: 'rgba(148,163,184,0.15)' } },
      },
    };

    const priorityDoughnutData = {
      labels: ['High', 'Medium', 'Low'],
      datasets: [
        {
          data: priorityBreakdown.map((p) => p.total),
          backgroundColor: ['#EF4444', '#F59E0B', '#10B981'],
          borderWidth: 0,
        },
      ],
    };

    return (
      <div className="space-y-5">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatsCard title="Total Tasks" value={totalTasks} icon={BarChart3} color="purple" />
          <StatsCard title="Completed" value={completedTasks} icon={CheckCircle2} color="green" />
          <StatsCard title="Pending" value={nonCompletedTasks} icon={Clock} color="orange" />
          <StatsCard title="Completion Rate" value={`${completionPercentage}%`} icon={TrendingUp} color="blue" />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 min-w-0">
            <div className="mb-3">
              <h2 className="text-sm font-bold text-gray-900">
                {monthlyBreakdown ? `Monthly Productivity (${reportYear})` : 'Completion Trend'}
              </h2>
              <p className="text-xs text-gray-500">Completed vs pending tasks over the selected period</p>
            </div>
            {trendLabels.length > 0 ? (
              <div className="h-60 w-full">
                <Bar data={trendData} options={barOptions} />
              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-16">No tasks recorded in this period.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 min-w-0">
            <div className="mb-3">
              <h2 className="text-sm font-bold text-gray-900">By Priority</h2>
              <p className="text-xs text-gray-500">Task priority distribution</p>
            </div>
            {totalTasks > 0 ? (
              <div className="h-60 w-full">
                <Doughnut
                  data={priorityDoughnutData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '68%',
                    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 12, font: { size: 11 } } } },
                  }}
                />
              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-16">No priority data.</p>
            )}
          </div>
        </div>

        {/* Year Goals Report Card */}
        {goalSummary && (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-purple-600" />
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-gray-900">
                    Year Goals Progress ({goalSummary.year})
                  </h2>
                  <p className="text-xs text-gray-500 tabular-nums">
                    {goalSummary.completedGoals} completed · {goalSummary.inProgressGoals} in progress · {goalSummary.notStartedGoals} not started
                  </p>
                </div>
              </div>
              <Link href="/goals" className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 hover:text-purple-700 w-fit">
                Open Year Goals <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <GoalProgressBar progress={goalSummary.overallProgress} status={goalSummary.overallProgress === 100 && goalSummary.totalGoals > 0 ? 'completed' : 'in_progress'} height="h-2.5" showLabel />
          </div>
        )}

        {/* Category Breakdown */}
        {categoryBreakdown.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-3.5">
            <h2 className="text-base font-bold text-gray-900">Category Performance</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {categoryBreakdown.map((cb) => (
                <div key={cb.category} className="bg-gray-50 p-3.5 rounded-xl border border-gray-100 space-y-2">
                  <div className="flex justify-between items-center gap-2">
                    <p className="text-xs font-bold text-gray-800 truncate">{cb.category}</p>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md tabular-nums">
                      {cb.completionPercentage}%
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 tabular-nums">
                    {cb.completed} / {cb.total} completed
                  </p>
                  <GoalProgressBar progress={cb.completionPercentage} status={cb.completionPercentage === 100 ? 'completed' : 'in_progress'} height="h-1.5" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Day-by-Day Table / Expandable Rows */}
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Day-by-Day Breakdown</h2>
            <span className="text-xs text-gray-400 font-medium tabular-nums">{dailyReports.length} days</span>
          </div>

          {dailyReports.length === 0 ? (
            <div className="p-10 text-center">
              <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500 font-medium">No task data available for this period.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {dailyReports.map((day) => {
                const isExpanded = expandedDate === day.date;
                const dayTasks = taskDetails.filter((t) => t.date === day.date);

                return (
                  <div key={day.date} className="hover:bg-gray-50/70 transition-colors">
                    <button
                      type="button"
                      onClick={() => setExpandedDate((prev) => (prev === day.date ? null : day.date))}
                      className="w-full text-left px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-gray-900">
                          {format(parseISO(day.date), 'EEEE, MMM d, yyyy')}
                        </h3>
                        <div className="flex flex-wrap gap-2 mt-1 text-[11px] tabular-nums">
                          <span className="text-gray-500 font-medium">{day.totalTasks} total</span>
                          <span className="text-emerald-600 font-semibold">{day.completedTasks} done</span>
                          <span className="text-amber-600 font-semibold">{day.nonCompletedTasks} pending</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <div className="hidden sm:flex items-center gap-2">
                          <div className="w-24">
                            <GoalProgressBar progress={day.completionPercentage} status={day.completionPercentage === 100 ? 'completed' : 'in_progress'} height="h-1.5" />
                          </div>
                          <span className="text-xs font-bold text-purple-700 w-9 text-right tabular-nums">
                            {day.completionPercentage}%
                          </span>
                        </div>
                        <span className="p-1.5 rounded-lg text-gray-400">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-4 sm:px-5 pb-4 bg-gray-50/60">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                          {dayTasks.map((task) => (
                            <TaskCard
                              key={task._id}
                              task={task}
                              onComplete={handleComplete}
                              onView={(t) => setDetailsTask(t)}
                              onEdit={(t) => setEditTask(t)}
                              onDelete={(id) => setDeleteTaskId(id)}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-7xl mx-auto space-y-5 w-full min-w-0">
      {/* Header & Filters */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full flex-shrink-0" />
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Reports & Analytics</h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 ml-3.5">
              Analyze daily, weekly, monthly, and yearly productivity from live database records.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 bg-white border border-gray-200 text-gray-700 py-2 px-4 rounded-xl hover:bg-gray-50 text-xs sm:text-sm font-semibold transition-colors w-fit"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* Period Pills */}
        <div className="flex gap-1.5 overflow-x-auto scroll-x pb-1">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPeriod(opt.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                period === opt.value
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                  : 'bg-gray-50 text-gray-600 border border-gray-200 hover:border-purple-200 hover:text-purple-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Secondary Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-gray-100">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm bg-white text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/25 cursor-pointer"
            aria-label="Filter report by category"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.name}>{cat.name}</option>
            ))}
          </select>

          {period === 'this_year' && (
            <select
              value={reportYear}
              onChange={(e) => setReportYear(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm bg-white text-gray-700 font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/25 cursor-pointer"
              aria-label="Select report year"
            >
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </select>
          )}

          {period === 'custom' && (
            <div className="flex flex-wrap gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-white border border-gray-200 text-gray-700 py-1.5 px-3 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-white border border-gray-200 text-gray-700 py-1.5 px-3 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25"
              />
            </div>
          )}
        </div>
      </div>

      {renderContent()}

      {/* Task Modals */}
      {detailsTask && (
        <TaskDetailsModal
          isOpen={Boolean(detailsTask)}
          task={detailsTask}
          onClose={() => setDetailsTask(null)}
          onEdit={(t) => { setDetailsTask(null); setEditTask(t); }}
          onComplete={handleComplete}
        />
      )}

      {editTask && (
        <TaskModal
          isOpen={Boolean(editTask)}
          editTask={editTask}
          onClose={() => setEditTask(null)}
          onSuccess={() => { setEditTask(null); fetchReports(); }}
          categories={categories}
          goals={goals}
        />
      )}

      <DeleteModal
        isOpen={Boolean(deleteTaskId)}
        title="Delete Task"
        message="Are you sure you want to delete this task?"
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTaskId(null)}
      />
    </div>
  );
}
