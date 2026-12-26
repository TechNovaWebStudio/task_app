'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  format, addMonths, subMonths, startOfMonth, endOfMonth,
  startOfWeek, endOfWeek, isSameMonth, isSameDay, addDays, isToday,
} from 'date-fns';
import {
  ChevronLeft, ChevronRight, Plus, Clock, Calendar as CalendarIcon,
  CheckCircle2, Circle, Target, Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { taskApi } from '@/services/taskApi';
import { categoryApi } from '@/services/categoryApi';
import { goalApi } from '@/services/goalApi';
import TaskModal from '@/components/TaskModal';
import TaskDetailsModal from '@/components/TaskDetailsModal';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [detailsTask, setDetailsTask] = useState(null);

  const fetchMonthTasks = useCallback(async (date) => {
    try {
      setLoading(true);
      setError(null);
      const month = date.getMonth() + 1;
      const year = date.getFullYear();
      const res = await taskApi.getTasks({ month, year, limit: 100 });
      const firstPage = res.data?.data || [];
      const totalPages = res.data?.meta?.totalPages || 1;

      if (totalPages > 1) {
        const rest = await Promise.all(
          Array.from({ length: Math.min(totalPages - 1, 5) }, (_, i) =>
            taskApi.getTasks({ month, year, page: i + 2, limit: 100 })
          )
        );
        setTasks([...firstPage, ...rest.flatMap((r) => r.data?.data || [])]);
      } else {
        setTasks(firstPage);
      }
    } catch {
      setError('Failed to load calendar tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMonthTasks(currentMonth);
  }, [currentMonth, fetchMonthTasks]);

  useEffect(() => {
    categoryApi.getCategories().then((res) => setCategories(res.data?.data || [])).catch(() => {});
    goalApi.getGoals({ limit: 100 }).then((res) => setGoals(res.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const handler = () => fetchMonthTasks(currentMonth);
    window.addEventListener('tasks-changed', handler);
    return () => window.removeEventListener('tasks-changed', handler);
  }, [currentMonth, fetchMonthTasks]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days = [];
    let day = startDate;
    while (day <= endDate) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [currentMonth]);

  const tasksByDate = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      const ds = t.date;
      if (!ds) continue;
      if (!map.has(ds)) map.set(ds, []);
      map.get(ds).push(t);
    }
    for (const list of map.values()) {
      list.sort((a, b) => {
        if (!a.time && !b.time) return 0;
        if (!a.time) return 1;
        if (!b.time) return -1;
        return a.time.localeCompare(b.time);
      });
    }
    return map;
  }, [tasks]);

  const selectedDateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '';
  const dayTasks = tasksByDate.get(selectedDateStr) || [];

  const dailyStats = useMemo(() => {
    const total = dayTasks.length;
    const completed = dayTasks.filter((t) => t.status === 'completed').length;
    const nonCompleted = total - completed;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, nonCompleted, progress };
  }, [dayTasks]);

  const handleToggleComplete = async (taskId, isCompleting) => {
    try {
      if (isCompleting) {
        await taskApi.completeTask(taskId);
        toast.success('Task completed');
      } else {
        await taskApi.pendingTask(taskId);
        toast.success('Task marked pending');
      }
      window.dispatchEvent(new Event('goals-changed'));
      fetchMonthTasks(currentMonth);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="px-3 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-7xl mx-auto flex flex-col gap-4 sm:gap-5 w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <div className="w-1 h-6 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full flex-shrink-0" />
            <CalendarIcon className="w-5 h-5 text-purple-600 flex-shrink-0" />
            <span>Calendar</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 ml-3">View and schedule tasks across the month.</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 text-gray-600 hover:bg-purple-50 hover:text-purple-700 rounded-xl border border-gray-200 transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-sm sm:text-base font-bold text-gray-900 min-w-[125px] text-center">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>
            <button
              type="button"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 text-gray-600 hover:bg-purple-50 hover:text-purple-700 rounded-xl border border-gray-200 transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCurrentMonth(startOfMonth(now));
              setSelectedDate(now);
            }}
            className="px-3.5 py-2 text-xs sm:text-sm font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 shadow-sm transition-all"
          >
            Today
          </button>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => fetchMonthTasks(currentMonth)} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Calendar Grid */}
          <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden min-w-0">
            <div className="grid grid-cols-7 border-b border-gray-100 bg-purple-50/50">
              {WEEKDAYS.map((day, i) => (
                <div
                  key={day}
                  className={`py-2.5 text-center text-[10px] sm:text-xs font-bold uppercase tracking-wider ${
                    i >= 5 ? 'text-purple-500' : 'text-gray-500'
                  }`}
                >
                  <span className="hidden sm:inline">{day}</span>
                  <span className="sm:hidden">{day.slice(0, 2)}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {loading && tasks.length === 0 ? (
                <div className="col-span-7 p-8">
                  <LoadingSkeleton type="cards" />
                </div>
              ) : (
                calendarDays.map((day, i) => {
                  const dayStr = format(day, 'yyyy-MM-dd');
                  const isSelected = selectedDate && isSameDay(day, selectedDate);
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  const isDayToday = isToday(day);
                  const dayIndex = i % 7;
                  const isWeekend = dayIndex === 5 || dayIndex === 6;

                  const tasksForDay = tasksByDate.get(dayStr) || [];
                  const completedCount = tasksForDay.filter((t) => t.status === 'completed').length;
                  const pendingCount = tasksForDay.length - completedCount;

                  return (
                    <button
                      type="button"
                      key={dayStr}
                      onClick={() => setSelectedDate(day)}
                      className={`text-left min-h-[50px] sm:min-h-[76px] md:min-h-[92px] border-b border-r border-gray-100 p-1 sm:p-2 transition-colors relative flex flex-col min-w-0 ${
                        !isCurrentMonth ? 'bg-gray-50/70' : isSelected ? 'bg-purple-50/70' : 'bg-white hover:bg-purple-50/30'
                      } ${isSelected ? 'ring-2 ring-inset ring-purple-500 z-10' : ''} ${i % 7 === 6 ? 'border-r-0' : ''}`}
                    >
                      <span
                        className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full text-[11px] sm:text-xs font-bold transition-all ${
                          isDayToday
                            ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-sm'
                            : isSelected
                            ? 'bg-purple-100 text-purple-700'
                            : !isCurrentMonth
                            ? 'text-gray-300'
                            : isWeekend
                            ? 'text-purple-500'
                            : 'text-gray-700'
                        }`}
                      >
                        {format(day, 'd')}
                      </span>

                      {tasksForDay.length > 0 && (
                        <>
                          <div className="flex gap-0.5 mt-1 flex-wrap md:hidden">
                            {completedCount > 0 && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                            {pendingCount > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                          </div>

                          <div className="hidden md:flex flex-col gap-0.5 mt-1 w-full min-w-0">
                            {tasksForDay.slice(0, 2).map((t) => (
                              <div
                                key={t._id}
                                className={`text-[9px] leading-tight px-1.5 py-0.5 rounded truncate font-semibold border-l-2 ${
                                  t.status === 'completed'
                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                    : 'border-amber-500 bg-amber-50 text-amber-800'
                                }`}
                              >
                                {t.time ? `${t.time} ` : ''}{t.title}
                              </div>
                            ))}
                            {tasksForDay.length > 2 && (
                              <span className="text-[9px] font-bold text-gray-500 px-1">
                                +{tasksForDay.length - 2} more
                              </span>
                            )}
                          </div>
                        </>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Selected Date Tasks Panel */}
          <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col min-w-0">
            <div className="p-4 sm:p-5 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900">
                {selectedDate ? format(selectedDate, 'EEEE, MMM d, yyyy') : 'Select a date'}
              </h2>
              {dayTasks.length > 0 && (
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  <div className="bg-gray-50 rounded-xl p-2 border border-gray-100">
                    <span className="block text-[9px] font-bold text-gray-400 uppercase">Total</span>
                    <span className="text-sm font-extrabold text-gray-900 tabular-nums">{dailyStats.total}</span>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-2 border border-emerald-100">
                    <span className="block text-[9px] font-bold text-emerald-600 uppercase">Done</span>
                    <span className="text-sm font-extrabold text-emerald-700 tabular-nums">{dailyStats.completed}</span>
                  </div>
                  <div className="bg-amber-50 rounded-xl p-2 border border-amber-100">
                    <span className="block text-[9px] font-bold text-amber-600 uppercase">Left</span>
                    <span className="text-sm font-extrabold text-amber-700 tabular-nums">{dailyStats.nonCompleted}</span>
                  </div>
                  <div className="bg-purple-50 rounded-xl p-2 border border-purple-100">
                    <span className="block text-[9px] font-bold text-purple-600 uppercase">Rate</span>
                    <span className="text-sm font-extrabold text-purple-700 tabular-nums">{dailyStats.progress}%</span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 space-y-2.5 max-h-[460px] overflow-y-auto">
              {loading && tasks.length === 0 ? (
                <LoadingSkeleton type="list" rows={3} />
              ) : dayTasks.length > 0 ? (
                dayTasks.map((task) => {
                  const isCompleted = task.status === 'completed';
                  const isFuture = task.date > todayStr;
                  const linkedGoal = typeof task.goalId === 'object' && task.goalId ? task.goalId : null;

                  return (
                    <div
                      key={task._id}
                      className={`p-3 rounded-xl border transition-all ${
                        isCompleted ? 'border-emerald-100 bg-emerald-50/40' : 'border-gray-200/80 bg-white hover:border-purple-200'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => !isFuture && handleToggleComplete(task._id, !isCompleted)}
                          disabled={isFuture}
                          className={`flex-shrink-0 mt-0.5 ${isFuture ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                          title={isFuture ? 'Future tasks cannot be completed yet' : isCompleted ? 'Mark pending' : 'Mark complete'}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-[18px] h-[18px] text-emerald-500" />
                          ) : (
                            <Circle className="w-[18px] h-[18px] text-gray-300 hover:text-purple-500" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold truncate ${isCompleted ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                            {task.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {task.time && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded-md tabular-nums">
                                <Clock className="w-3 h-3" /> {task.time}
                              </span>
                            )}
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-600">
                              {task.category || 'Personal'}
                            </span>
                            {linkedGoal && (
                              <Link
                                href={`/goals/${linkedGoal._id}`}
                                className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 truncate max-w-[140px]"
                              >
                                <Target className="w-2.5 h-2.5 flex-shrink-0" />
                                <span className="truncate">{linkedGoal.title}</span>
                              </Link>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetailsTask(task)}
                          className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors flex-shrink-0"
                          title="View task details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <EmptyState
                  icon={CalendarIcon}
                  title="No tasks scheduled"
                  description={`No tasks on ${selectedDate ? format(selectedDate, 'MMM d') : 'this date'}.`}
                />
              )}
            </div>

            <div className="p-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => { setEditTask(null); setShowAddModal(true); }}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold py-2.5 rounded-xl transition-all shadow-sm text-sm"
              >
                <Plus className="w-4 h-4" />
                Add Task for {selectedDate ? format(selectedDate, 'MMM d') : 'Date'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <TaskModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => { setShowAddModal(false); fetchMonthTasks(currentMonth); }}
        categories={categories}
        goals={goals}
        defaultDate={selectedDateStr}
      />

      {editTask && (
        <TaskModal
          isOpen={Boolean(editTask)}
          editTask={editTask}
          onClose={() => setEditTask(null)}
          onSuccess={() => { setEditTask(null); fetchMonthTasks(currentMonth); }}
          categories={categories}
          goals={goals}
        />
      )}

      {detailsTask && (
        <TaskDetailsModal
          isOpen={Boolean(detailsTask)}
          task={detailsTask}
          onClose={() => setDetailsTask(null)}
          onEdit={(t) => { setDetailsTask(null); setEditTask(t); }}
          onComplete={handleToggleComplete}
        />
      )}
    </div>
  );
}
