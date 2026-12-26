'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { format, parseISO } from 'date-fns';
import { Download, ChevronDown, ChevronUp, Clock, CheckCircle2, BarChart3, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { reportApi } from '@/services/reportApi';
import { taskApi } from '@/services/taskApi';
import { categoryApi } from '@/services/categoryApi';
import { goalApi } from '@/services/goalApi';
import { exportTasksToCSV } from '@/utils/exportUtils';
import StatsCard from '@/components/StatsCard';
import GoalProgressBar from '@/components/goals/GoalProgressBar';
import TaskCard from '@/components/TaskCard';
import TaskModal from '@/components/TaskModal';
import TaskDetailsModal from '@/components/TaskDetailsModal';
import DeleteModal from '@/components/DeleteModal';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import ErrorState from '@/components/ErrorState';

const PERIOD_OPTIONS = [
  { value: 'all_time', label: 'All History' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'last_week', label: 'Last Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'custom', label: 'Custom' },
];

export default function HistoryPage() {
  const [reportData, setReportData] = useState(null);
  const [period, setPeriod] = useState('all_time');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [categories, setCategories] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedDate, setExpandedDate] = useState(null);

  const [detailsTask, setDetailsTask] = useState(null);
  const [editTask, setEditTask] = useState(null);
  const [deleteTaskId, setDeleteTaskId] = useState(null);

  const fetchHistory = useCallback(async () => {
    if (period === 'custom' && (!startDate || !endDate)) return;
    setLoading(true);
    setError(null);
    try {
      const payload = { period };
      if (categoryFilter !== 'all') payload.category = categoryFilter;
      if (period === 'custom') {
        payload.startDate = startDate;
        payload.endDate = endDate;
      }
      const { data } = await reportApi.getReports(payload);
      setReportData(data.data);
    } catch {
      setError('Failed to load history. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [period, categoryFilter, startDate, endDate]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    categoryApi.getCategories().then((res) => setCategories(res.data?.data || [])).catch(() => {});
    goalApi.getGoals({ limit: 100 }).then((res) => setGoals(res.data?.data || [])).catch(() => {});
  }, []);

  const handleExport = () => {
    let tasks = reportData?.taskDetails || [];
    if (statusFilter !== 'all') tasks = tasks.filter((t) => t.status === statusFilter);
    if (tasks.length === 0) {
      toast.error('No history records to export');
      return;
    }
    exportTasksToCSV(tasks, `task-history-${period}.csv`);
    toast.success('History exported to CSV');
  };

  const handleComplete = async (taskId, isCompleted) => {
    try {
      if (isCompleted) await taskApi.completeTask(taskId);
      else await taskApi.pendingTask(taskId);
      toast.success(isCompleted ? 'Task completed' : 'Task marked pending');
      window.dispatchEvent(new Event('goals-changed'));
      fetchHistory();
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
      fetchHistory();
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const renderContent = () => {
    if (loading && !reportData) return <LoadingSkeleton type="page" />;
    if (error && !reportData) return <ErrorState message={error} onRetry={fetchHistory} />;
    if (!reportData) return null;

    const { totalTasks, completedTasks, nonCompletedTasks, completionPercentage, dailyReports, categoryBreakdown, taskDetails } = reportData;

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <StatsCard title="Total Tasks" value={totalTasks} icon={BarChart3} color="purple" />
          <StatsCard title="Completed" value={completedTasks} icon={CheckCircle2} color="green" />
          <StatsCard title="Pending" value={nonCompletedTasks} icon={Clock} color="orange" />
          <StatsCard title="Completion Rate" value={`${completionPercentage}%`} icon={BarChart3} color="blue" />
        </div>

        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
          <GoalProgressBar progress={completionPercentage} status={completionPercentage === 100 && totalTasks > 0 ? 'completed' : 'in_progress'} height="h-2.5" showLabel />
        </div>

        {categoryBreakdown?.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-bold text-gray-900">Category History</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {categoryBreakdown.map((cb) => (
                <div key={cb.category} className="bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-2">
                  <p className="text-xs font-bold text-gray-800 truncate">{cb.category}</p>
                  <div className="flex justify-between items-baseline">
                    <span className="text-lg font-extrabold text-purple-700 tabular-nums">{cb.total}</span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md tabular-nums">
                      {cb.completionPercentage}%
                    </span>
                  </div>
                  <GoalProgressBar progress={cb.completionPercentage} status={cb.completionPercentage === 100 ? 'completed' : 'in_progress'} height="h-1.5" />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Day-by-Day History Log</h2>
            <span className="text-xs text-gray-400 font-medium tabular-nums">{dailyReports?.length || 0} days</span>
          </div>

          {!dailyReports?.length ? (
            <div className="p-10 text-center">
              <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500 font-medium">No task history available for this period.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {dailyReports.map((day) => {
                const isExpanded = expandedDate === day.date;
                let dayTasks = (taskDetails || []).filter((t) => t.date === day.date);
                if (statusFilter !== 'all') dayTasks = dayTasks.filter((t) => t.status === statusFilter);
                if (statusFilter !== 'all' && dayTasks.length === 0) return null;

                return (
                  <div key={day.date} className="hover:bg-gray-50/70 transition-colors">
                    <button
                      type="button"
                      className="w-full text-left px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      onClick={() => setExpandedDate((prev) => (prev === day.date ? null : day.date))}
                    >
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-gray-900">
                          {format(parseISO(day.date), 'EEEE, MMM d, yyyy')}
                        </h3>
                        <div className="flex flex-wrap gap-2 mt-1 text-[11px] tabular-nums">
                          <span className="text-gray-500 font-medium">{day.totalTasks} tasks</span>
                          <span className="text-emerald-600 font-semibold">{day.completedTasks} done</span>
                          <span className="text-amber-600 font-semibold">{day.nonCompletedTasks} pending</span>
                          <span className="font-bold text-purple-700">{day.completionPercentage}%</span>
                        </div>
                      </div>
                      <span className="p-1.5 rounded-lg text-gray-400 self-end sm:self-center">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="px-4 sm:px-5 pb-4 bg-gray-50/50">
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
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full" />
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">History</h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 ml-3.5">Review past tasks and completion records.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-gray-200 text-gray-700 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/25 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="non_completed">Pending</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-white border border-gray-200 text-gray-700 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/25 cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.name}>{cat.name}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1.5 bg-white border border-gray-200 text-gray-700 py-2 px-3.5 rounded-xl hover:bg-gray-50 text-xs sm:text-sm font-semibold transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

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

        {period === 'custom' && (
          <div className="flex flex-wrap gap-2">
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-white border border-gray-200 text-gray-700 py-1.5 px-3 rounded-xl text-xs sm:text-sm" />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-white border border-gray-200 text-gray-700 py-1.5 px-3 rounded-xl text-xs sm:text-sm" />
          </div>
        )}
      </div>

      {renderContent()}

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
          onSuccess={() => { setEditTask(null); fetchHistory(); }}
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
