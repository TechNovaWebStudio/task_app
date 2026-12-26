'use client';

import { useState, useEffect } from 'react';
import {
  CheckCircle2, Circle, Calendar, Clock, Link2, Unlink, Plus, Search, Loader2, X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { taskApi } from '@/services/taskApi';
import { goalApi } from '@/services/goalApi';
import { getTodayString, isFutureDate } from '@/utils/dateUtils';
import { getPriorityMeta } from '@/utils/goalUtils';

export default function GoalTaskList({
  goalId,
  tasks = [],
  taskStats = { total: 0, completed: 0, pending: 0 },
  onRefresh,
  onCreateTaskForGoal,
}) {
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const [candidateTasks, setCandidateTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [linkingId, setLinkingId] = useState(null);
  const [busyTaskId, setBusyTaskId] = useState(null);

  const todayStr = getTodayString();
  const linkedIdSet = new Set(tasks.map((t) => String(t._id)));

  useEffect(() => {
    if (!showLinkPicker) return;
    let active = true;
    const load = async () => {
      setLoadingCandidates(true);
      try {
        const res = await taskApi.getTasks({ limit: 100, ...(search.trim() ? { search: search.trim() } : {}) });
        if (active) {
          const all = res.data?.data || [];
          setCandidateTasks(all.filter((t) => !linkedIdSet.has(String(t._id))));
        }
      } catch {
        toast.error('Failed to load tasks');
      } finally {
        if (active) setLoadingCandidates(false);
      }
    };
    const timer = setTimeout(load, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLinkPicker, search, tasks.length]);

  const handleToggleComplete = async (task) => {
    if (isFutureDate(task.date)) {
      toast.error('Cannot complete a task scheduled for a future date');
      return;
    }
    setBusyTaskId(task._id);
    try {
      if (task.status === 'completed') {
        await taskApi.pendingTask(task._id);
        toast.success('Task marked pending');
      } else {
        await taskApi.completeTask(task._id);
        toast.success('Task completed');
      }
      window.dispatchEvent(new Event('tasks-changed'));
      window.dispatchEvent(new Event('goals-changed'));
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleUnlink = async (taskId) => {
    setBusyTaskId(taskId);
    try {
      await goalApi.unlinkTask(goalId, taskId);
      toast.success('Task unlinked from goal');
      window.dispatchEvent(new Event('tasks-changed'));
      window.dispatchEvent(new Event('goals-changed'));
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unlink task');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleLinkTask = async (taskId) => {
    setLinkingId(taskId);
    try {
      await goalApi.linkTasks(goalId, { taskIds: [taskId] });
      toast.success('Task linked to goal');
      window.dispatchEvent(new Event('tasks-changed'));
      window.dispatchEvent(new Event('goals-changed'));
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to link task');
    } finally {
      setLinkingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-gray-900">Linked Tasks</h2>
          <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
            {taskStats.total} total · <span className="text-emerald-600 font-semibold">{taskStats.completed} completed</span> · <span className="text-amber-600 font-semibold">{taskStats.pending} pending</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowLinkPicker((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition-colors"
          >
            <Link2 className="w-3.5 h-3.5" />
            {showLinkPicker ? 'Close Linker' : 'Link Existing'}
          </button>

          {onCreateTaskForGoal && (
            <button
              type="button"
              onClick={onCreateTaskForGoal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold hover:from-purple-700 hover:to-indigo-700 shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Task
            </button>
          )}
        </div>
      </div>

      {/* Link existing task picker */}
      {showLinkPicker && (
        <div className="p-4 bg-purple-50/50 border-b border-purple-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-purple-900">Select tasks to link to this goal</p>
            <button
              type="button"
              onClick={() => setShowLinkPicker(false)}
              className="p-1 rounded-lg hover:bg-purple-100 text-purple-600"
              aria-label="Close task picker"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search unlinked tasks..."
              className="w-full pl-8 pr-3 py-2 border border-purple-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25"
            />
          </div>
          <div className="max-h-52 overflow-y-auto space-y-1.5">
            {loadingCandidates ? (
              <div className="py-6 flex justify-center">
                <Loader2 className="w-5 h-5 text-purple-600 animate-spin" />
              </div>
            ) : candidateTasks.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-4">No matching unlinked tasks found.</p>
            ) : (
              candidateTasks.map((t) => (
                <div
                  key={t._id}
                  className="flex items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-gray-200/80"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-gray-800 truncate">{t.title}</p>
                    <p className="text-[10px] text-gray-500 truncate">
                      {t.date}{t.time ? ` · ${t.time}` : ''} · {t.category || 'Personal'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={linkingId === t._id}
                    onClick={() => handleLinkTask(t._id)}
                    className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-semibold hover:bg-purple-700 disabled:opacity-50 flex-shrink-0"
                  >
                    {linkingId === t._id ? 'Linking...' : 'Link'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Linked tasks list */}
      <div className="divide-y divide-gray-100">
        {tasks.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-gray-700">No tasks linked yet</p>
            <p className="text-xs text-gray-500 mt-1">
              Link existing tasks or create a new task connected to this goal to track progress step by step.
            </p>
          </div>
        ) : (
          tasks.map((task) => {
            const isCompleted = task.status === 'completed';
            const isFuture = task.date > todayStr;
            const isOverdue = !isCompleted && task.date < todayStr;
            const priorityMeta = getPriorityMeta(task.priority);

            return (
              <div
                key={task._id}
                className="flex items-start sm:items-center justify-between gap-3 p-4 hover:bg-gray-50/70 transition-colors"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    disabled={isFuture || busyTaskId === task._id}
                    onClick={() => handleToggleComplete(task)}
                    className={`mt-0.5 flex-shrink-0 transition-colors ${isFuture ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                    title={isFuture ? 'Future task cannot be completed yet' : isCompleted ? 'Mark pending' : 'Mark complete'}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-gray-300 hover:text-purple-500" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold truncate ${isCompleted ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${
                          isOverdue ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        <Calendar className="w-3 h-3" />
                        {task.date}
                      </span>
                      {task.time && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-medium">
                          <Clock className="w-3 h-3" />
                          {task.time}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${priorityMeta.badgeClass}`}>
                        {priorityMeta.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 font-medium">
                        {task.category || 'Personal'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyTaskId === task._id}
                  onClick={() => handleUnlink(task._id)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors flex-shrink-0"
                  title="Unlink task from goal"
                  aria-label="Unlink task from goal"
                >
                  <Unlink className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
