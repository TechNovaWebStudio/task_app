'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import {
  CheckSquare, Clock, CheckCircle2, TrendingUp, Trash2, LogIn,
  Plus, Edit, Activity, Calendar as CalendarIcon, Tag, PieChart,
  BarChart3, Target, ArrowRight, Flag, AlertCircle,
} from 'lucide-react';
import {
  Chart as ChartJS, ArcElement, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { Doughnut, Line, Bar } from 'react-chartjs-2';
import toast from 'react-hot-toast';

import { dashboardApi } from '@/services/dashboardApi';
import { taskApi } from '@/services/taskApi';
import { useAuth } from '@/contexts/AuthContext';
import StatsCard from '@/components/StatsCard';
import GoalProgressBar from '@/components/goals/GoalProgressBar';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import ErrorState from '@/components/ErrorState';
import EmptyState from '@/components/EmptyState';
import { getGoalStatusMeta } from '@/utils/goalUtils';

ChartJS.register(
  ArcElement, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, Filler
);

export default function DashboardPage() {
  const { admin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState('');
  const [greeting, setGreeting] = useState('Welcome');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }));
      const h = now.getHours();
      if (h < 12) setGreeting('Good Morning');
      else if (h < 17) setGreeting('Good Afternoon');
      else setGreeting('Good Evening');
    };
    updateTime();
    const timer = setInterval(updateTime, 15000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await dashboardApi.getDashboard();
      setData(res.data?.data || null);
    } catch {
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    const handler = () => fetchDashboardData();
    window.addEventListener('tasks-changed', handler);
    window.addEventListener('goals-changed', handler);
    return () => {
      window.removeEventListener('tasks-changed', handler);
      window.removeEventListener('goals-changed', handler);
    };
  }, [fetchDashboardData]);

  const handleToggleComplete = async (task) => {
    try {
      if (task.status === 'completed') {
        await taskApi.pendingTask(task._id);
        toast.success('Task marked pending');
      } else {
        await taskApi.completeTask(task._id);
        toast.success('Task completed');
      }
      window.dispatchEvent(new Event('goals-changed'));
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  if (loading && !data) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-5 max-w-7xl mx-auto">
        <LoadingSkeleton type="stats" />
        <LoadingSkeleton type="table" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
        <ErrorState message={error} onRetry={fetchDashboardData} />
      </div>
    );
  }

  if (!data) return null;

  const stats = data.stats || {};
  const todayTasks = data.todayTasks || [];
  const upcomingTasks = data.upcomingTasks || [];
  const recentActivity = data.recentActivity || [];
  const monthlyProgress = data.monthlyProgress || [];
  const weeklyProgress = data.weeklyProgress || [];
  const weeklyStats = data.weeklyStats || { total: 0, completed: 0, nonCompleted: 0, completionRate: 0 };
  const monthlyStats = data.monthlyStats || { total: 0, completed: 0, nonCompleted: 0, completionRate: 0 };
  const yearlyStats = data.yearlyStats || { total: 0, completed: 0, nonCompleted: 0, completionRate: 0 };
  const categoryStats = data.categoryStats || [];
  const goalsSummary = data.goalsSummary || {
    year: new Date().getFullYear(),
    totalGoals: 0,
    completedGoals: 0,
    inProgressGoals: 0,
    notStartedGoals: 0,
    overallProgress: 0,
    topGoals: [],
  };

  const getTaskDayNumber = (t) => {
    const dateStr = t?.date || (t?.dates && t.dates[0]?.date) || t?.dueDate;
    if (!dateStr) return null;
    const parts = String(dateStr).split('T')[0].split('-');
    return parts.length === 3 ? parseInt(parts[2], 10) : null;
  };

  const formatTaskDate = (dateStr) => {
    if (!dateStr) return '';
    const parts = String(dateStr).split('T')[0].split('-');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      return format(d, 'MMM d');
    }
    return String(dateStr);
  };

  // Doughnut: non-overdue pending vs completed vs overdue (avoid double counting overdue)
  const activePendingNonOverdue = Math.max(0, (stats.pendingTasks || 0) - (stats.overdueTasks || 0));
  const doughnutData = {
    labels: ['Completed', 'Pending', 'Overdue'],
    datasets: [{
      data: [stats.completedTasks || 0, activePendingNonOverdue, stats.overdueTasks || 0],
      backgroundColor: ['#10B981', '#F59E0B', '#EF4444'],
      borderWidth: 0,
      hoverOffset: 4,
    }],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '74%',
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, padding: 14, font: { family: 'Inter', size: 11 } } },
    },
  };

  // Weekly Bar Chart
  const weeklyBarData = {
    labels: weeklyProgress.map((w) => w.label),
    datasets: [
      {
        label: 'Scheduled',
        data: weeklyProgress.map((w) => w.total),
        backgroundColor: '#E9D5FF',
        borderRadius: 6,
        maxBarThickness: 28,
      },
      {
        label: 'Completed',
        data: weeklyProgress.map((w) => w.completed),
        backgroundColor: '#8B16F9',
        borderRadius: 6,
        maxBarThickness: 28,
      },
    ],
  };

  const weeklyBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { usePointStyle: true, padding: 12, font: { size: 11 } } },
    },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0, font: { size: 10 } }, grid: { color: 'rgba(148,163,184,0.15)' } },
      x: { grid: { display: false }, ticks: { font: { size: 10 } } },
    },
  };

  // Monthly Line Chart
  const lineData = {
    labels: monthlyProgress.map((d) => String(d._id)),
    datasets: [
      {
        label: 'Total',
        data: monthlyProgress.map((d) => d.total || 0),
        borderColor: '#8B16F9',
        backgroundColor: 'rgba(139, 22, 249, 0.08)',
        fill: true,
        tension: 0.35,
        pointRadius: 2.5,
      },
      {
        label: 'Completed',
        data: monthlyProgress.map((d) => d.completed || 0),
        borderColor: '#10B981',
        backgroundColor: 'transparent',
        tension: 0.35,
        pointRadius: 2.5,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { font: { size: 11 }, usePointStyle: true, padding: 12 } },
    },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0, font: { size: 10 } }, grid: { color: 'rgba(148,163,184,0.15)' } },
      x: { grid: { display: false }, ticks: { font: { size: 10 } } },
    },
  };

  const getActivityIcon = (action) => {
    if (action?.startsWith('GOAL_')) return <Target className="w-3.5 h-3.5 text-indigo-600" />;
    switch (action) {
      case 'LOGIN': return <LogIn className="w-3.5 h-3.5 text-sky-500" />;
      case 'TASK_CREATED': return <Plus className="w-3.5 h-3.5 text-emerald-500" />;
      case 'TASK_UPDATED': return <Edit className="w-3.5 h-3.5 text-amber-500" />;
      case 'TASK_DELETED': return <Trash2 className="w-3.5 h-3.5 text-red-500" />;
      case 'TASK_COMPLETED': return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />;
      default: return <Activity className="w-3.5 h-3.5 text-purple-600" />;
    }
  };

  const now = new Date();
  const currentMonthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const today = now.getDate();

  const taskDays = new Set([
    ...todayTasks.map(getTaskDayNumber).filter(Boolean),
    ...upcomingTasks.map(getTaskDayNumber).filter(Boolean),
    ...monthlyProgress.filter((mp) => mp.total > 0).map((mp) => mp._id),
  ]);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-7xl mx-auto space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-purple-600 uppercase tracking-wider mb-1">
            {greeting}
          </p>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 truncate">
            Welcome back, <span className="gradient-text">{admin?.name || 'Admin'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Track your tasks, schedule, and {goalsSummary.year} goals in one place.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-left sm:text-right">
            <p className="text-sm font-bold text-gray-800">{format(now, 'EEE, MMM d, yyyy')}</p>
            {currentTime && (
              <p className="text-xs font-semibold text-purple-600 tabular-nums">{currentTime}</p>
            )}
          </div>
        </div>
      </div>

      {/* Today's Summary Banner */}
      <div className="relative bg-gradient-to-br from-violet-900 via-purple-900 to-indigo-900 text-white rounded-2xl p-5 sm:p-6 shadow-md overflow-hidden">
        <div className="absolute top-0 right-0 w-44 h-44 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-purple-200">
                Today&apos;s Focus
              </h2>
              <p className="text-xs text-purple-200/80 mt-0.5 tabular-nums">{data.todayStr}</p>
            </div>
            <div className="flex items-center gap-2">
              {(stats.overdueTasks || 0) > 0 && (
                <Link
                  href="/tasks"
                  className="inline-flex items-center gap-1 text-[11px] font-bold bg-red-500/25 border border-red-300/30 text-red-100 px-2.5 py-1 rounded-full"
                >
                  <AlertCircle className="w-3 h-3" /> {stats.overdueTasks} Overdue
                </Link>
              )}
              <span className="text-xs font-bold bg-white/15 border border-white/20 text-white px-3 py-1 rounded-full tabular-nums">
                {stats.todayCompletionRate ?? 0}% Done
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Today's Tasks", value: stats.todayTotal ?? todayTasks.length, bg: 'bg-white/10', accent: 'text-white', icon: CheckSquare },
              { label: 'Completed Today', value: stats.todayCompleted ?? 0, bg: 'bg-emerald-500/20', accent: 'text-emerald-200', icon: CheckCircle2 },
              { label: 'Pending Today', value: stats.todayNonCompleted ?? 0, bg: 'bg-amber-500/20', accent: 'text-amber-200', icon: Clock },
              { label: `${goalsSummary.year} Goal Progress`, value: `${goalsSummary.overallProgress ?? 0}%`, bg: 'bg-indigo-500/25', accent: 'text-indigo-200', icon: Target },
            ].map((item) => (
              <div key={item.label} className={`${item.bg} rounded-xl p-3.5 border border-white/10 min-w-0`}>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <item.icon className="w-3.5 h-3.5 text-white/70 flex-shrink-0" />
                  <p className="text-[10px] text-white/80 font-semibold uppercase tracking-wide truncate">{item.label}</p>
                </div>
                <p className={`text-2xl font-extrabold tabular-nums ${item.accent}`}>{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatsCard title="Total Tasks" value={stats.totalTasks ?? 0} icon={CheckSquare} color="purple" />
        <StatsCard title="Pending Tasks" value={stats.pendingTasks ?? 0} icon={Clock} color="orange" />
        <StatsCard title="Completed Tasks" value={stats.completedTasks ?? 0} icon={CheckCircle2} color="green" />
        <StatsCard
          title="Productivity"
          value={`${stats.productivity ?? 0}%`}
          icon={TrendingUp}
          color="blue"
          trend={(stats.productivity || 0) >= (stats.lastMonthProductivity || 0) ? 'up' : 'down'}
          trendValue={`${Math.abs((stats.productivity || 0) - (stats.lastMonthProductivity || 0))}%`}
          trendLabel="vs last month"
        />
      </div>

      {/* Year Goals Summary Card */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-900">
                Year Goals — {goalsSummary.year}
              </h2>
              <p className="text-xs text-gray-500 tabular-nums">
                {goalsSummary.totalGoals} goals · {goalsSummary.completedGoals} completed · {goalsSummary.inProgressGoals} in progress · {goalsSummary.notStartedGoals} not started
              </p>
            </div>
          </div>
          <Link
            href="/goals"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-purple-600 hover:text-purple-700 w-fit"
          >
            Manage Goals <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <GoalProgressBar progress={goalsSummary.overallProgress} status={goalsSummary.overallProgress === 100 ? 'completed' : 'in_progress'} height="h-2.5" showLabel />

        {goalsSummary.topGoals && goalsSummary.topGoals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {goalsSummary.topGoals.slice(0, 3).map((g) => {
              const stMeta = getGoalStatusMeta(g.status);
              return (
                <Link
                  key={g._id}
                  href={`/goals/${g._id}`}
                  className="p-3.5 rounded-xl border border-gray-200/80 hover:border-purple-200 hover:bg-purple-50/20 transition-all space-y-2 min-w-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-gray-900 truncate">{g.title}</p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0 ${stMeta.badgeClass}`}>
                      {g.progress}%
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 truncate">{g.category}</p>
                  <GoalProgressBar progress={g.progress} status={g.status} height="h-1.5" />
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100">
            <p className="text-xs text-gray-600">
              No goals added for {goalsSummary.year} yet. Create your yearly goals to track milestones alongside daily tasks.
            </p>
            <Link
              href="/goals"
              className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition-colors w-fit flex-shrink-0"
            >
              Add Year Goal
            </Link>
          </div>
        )}
      </div>

      {/* Period Summaries */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { title: 'Weekly Overview', stats: weeklyStats, icon: CalendarIcon, badge: 'bg-purple-100 text-purple-700' },
          { title: 'Monthly Overview', stats: monthlyStats, icon: BarChart3, badge: 'bg-sky-100 text-sky-700' },
          { title: 'Yearly Overview', stats: yearlyStats, icon: PieChart, badge: 'bg-emerald-100 text-emerald-700' },
        ].map((p) => (
          <div key={p.title} className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <p.icon className="w-4 h-4 text-purple-600" />
                {p.title}
              </h3>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums ${p.badge}`}>
                {p.stats.completionRate}%
              </span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-gray-900 tabular-nums">{p.stats.total}</p>
                <p className="text-[11px] text-gray-400">Tasks scheduled</p>
              </div>
              <div className="text-right text-[11px] font-semibold space-y-0.5 tabular-nums">
                <p className="text-emerald-600">{p.stats.completed} Done</p>
                <p className="text-amber-600">{p.stats.nonCompleted} Pending</p>
              </div>
            </div>
            <GoalProgressBar progress={p.stats.completionRate} status={p.stats.completionRate === 100 && p.stats.total > 0 ? 'completed' : 'in_progress'} height="h-1.5" />
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Column */}
        <div className="xl:col-span-7 space-y-5 min-w-0">
          {/* Today's Tasks */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
                  <CheckSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-gray-900">Today&apos;s Tasks</h2>
                  <p className="text-[11px] text-gray-500">Sorted by scheduled time</p>
                </div>
                <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-0.5 rounded-full tabular-nums">
                  {todayTasks.length}
                </span>
              </div>
              <Link href="/tasks" className="text-xs sm:text-sm text-purple-600 hover:text-purple-700 font-semibold flex-shrink-0">
                View All →
              </Link>
            </div>

            <div className="divide-y divide-gray-100">
              {todayTasks.length > 0 ? (
                todayTasks.slice(0, 8).map((task) => {
                  const linkedGoal = typeof task.goalId === 'object' && task.goalId ? task.goalId : null;
                  return (
                    <div
                      key={task._id}
                      className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 hover:bg-gray-50/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(task)}
                          className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                            task.status === 'completed'
                              ? 'bg-emerald-500 border-emerald-500'
                              : 'border-gray-300 hover:border-purple-500'
                          }`}
                          aria-label={task.status === 'completed' ? 'Mark pending' : 'Mark complete'}
                        >
                          {task.status === 'completed' && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-semibold truncate ${task.status === 'completed' ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                            {task.title}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                              {task.category || 'Personal'}
                            </span>
                            {linkedGoal && (
                              <Link
                                href={`/goals/${linkedGoal._id}`}
                                className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 truncate max-w-[140px]"
                              >
                                <Target className="w-2.5 h-2.5" />
                                <span className="truncate">{linkedGoal.title}</span>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {task.time && (
                          <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md tabular-nums">
                            {task.time}
                          </span>
                        )}
                        <Flag
                          className={`w-3.5 h-3.5 flex-shrink-0 ${
                            task.priority === 'high' ? 'text-red-500' : task.priority === 'low' ? 'text-emerald-500' : 'text-amber-500'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-6">
                  <EmptyState
                    icon={CheckSquare}
                    title="No tasks for today"
                    description="You have an open schedule today."
                  />
                </div>
              )}
            </div>
          </div>

          {/* Weekly Bar Chart */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
            <div className="mb-3">
              <h2 className="text-base font-bold text-gray-900">Weekly Task Overview</h2>
              <p className="text-xs text-gray-500">Scheduled vs completed tasks (Mon–Sun)</p>
            </div>
            <div className="h-56 w-full">
              <Bar data={weeklyBarData} options={weeklyBarOptions} />
            </div>
          </div>

          {/* Monthly Trend Line Chart */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
            <div className="mb-3">
              <h2 className="text-base font-bold text-gray-900">Monthly Task Trend</h2>
              <p className="text-xs text-gray-500">Daily tasks scheduled vs completed this month</p>
            </div>
            <div className="h-52 w-full">
              <Line data={lineData} options={lineOptions} />
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="xl:col-span-5 space-y-5 min-w-0">
          {/* Task Status Doughnut */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
            <div className="mb-3">
              <h2 className="text-base font-bold text-gray-900">Task Status Breakdown</h2>
              <p className="text-xs text-gray-500">All active tasks distribution</p>
            </div>
            <div className="relative h-56 w-full">
              <Doughnut data={doughnutData} options={doughnutOptions} />
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                <span className="text-3xl font-extrabold text-gray-900 tabular-nums">
                  {stats.productivity ?? 0}%
                </span>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-bold">Done</span>
              </div>
            </div>
          </div>

          {/* Mini Calendar */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-gray-900">{format(now, 'MMMM yyyy')}</h2>
              <Link href="/calendar" className="text-xs text-purple-600 hover:text-purple-700 font-semibold">
                Full Calendar →
              </Link>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center mb-1">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                <div key={day} className="text-[10px] font-bold text-gray-400 py-1 uppercase">{day}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="p-0.5" />
              ))}
              {Array.from({ length: currentMonthDays }).map((_, i) => {
                const day = i + 1;
                const isTodayCell = day === today;
                const hasTask = taskDays.has(day);
                return (
                  <div key={day} className="p-0.5">
                    <div
                      className={`w-7 h-7 sm:w-8 sm:h-8 mx-auto flex items-center justify-center rounded-full text-xs font-semibold relative ${
                        isTodayCell
                          ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white font-bold shadow-sm'
                          : 'text-gray-700'
                      }`}
                    >
                      {day}
                      {hasTask && !isTodayCell && (
                        <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-purple-500 rounded-full" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Tasks */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-sky-600" />
                Upcoming Tasks
              </h2>
              <Link href="/tasks" className="text-xs text-purple-600 hover:text-purple-700 font-semibold">
                See All →
              </Link>
            </div>
            <div className="p-3.5 space-y-2">
              {upcomingTasks.length > 0 ? (
                upcomingTasks.slice(0, 5).map((task) => (
                  <div key={task._id} className="flex items-start gap-2.5 p-2 hover:bg-gray-50 rounded-xl transition-colors">
                    <div className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-2 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-gray-900 truncate">{task.title}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                        {formatTaskDate(task.date)}{task.time ? ` · ${task.time}` : ''} · {task.category || 'Personal'}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-400 text-center py-4">No upcoming tasks scheduled.</p>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-purple-600" />
                Recent Activity
              </h2>
              <Link href="/activity" className="text-xs text-purple-600 hover:text-purple-700 font-semibold">
                View All →
              </Link>
            </div>
            <div className="p-4">
              {recentActivity.length > 0 ? (
                <div className="space-y-3 relative before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:bg-gray-100">
                  {recentActivity.slice(0, 6).map((activity) => (
                    <div key={activity._id} className="flex gap-3 relative">
                      <div className="w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center flex-shrink-0 z-10">
                        {getActivityIcon(activity.action)}
                      </div>
                      <div className="pt-0.5 min-w-0 flex-1">
                        <p className="text-xs text-gray-800 leading-snug break-words">{activity.description}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 text-center py-4">No recent activity yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Statistics */}
      {categoryStats.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-purple-600" />
              Category Statistics
            </h2>
            <Link href="/categories" className="text-xs sm:text-sm text-purple-600 hover:text-purple-700 font-semibold">
              Manage →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {categoryStats.map((cat) => (
              <div key={cat.category} className="bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-2 min-w-0">
                <p className="text-xs font-bold text-gray-800 truncate">{cat.category}</p>
                <div className="flex justify-between items-baseline">
                  <span className="text-xl font-extrabold text-purple-700 tabular-nums">{cat.total}</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md tabular-nums">
                    {cat.completionRate}%
                  </span>
                </div>
                <GoalProgressBar progress={cat.completionRate} status={cat.completionRate === 100 ? 'completed' : 'in_progress'} height="h-1.5" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
