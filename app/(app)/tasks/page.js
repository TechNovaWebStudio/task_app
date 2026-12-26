'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, X, LayoutGrid, List, CheckSquare, Trash2,
  ChevronDown, SlidersHorizontal, Check, GripVertical,
  RotateCcw, CheckCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { taskApi } from '@/services/taskApi';
import { categoryApi } from '@/services/categoryApi';
import { goalApi } from '@/services/goalApi';
import DraggableTaskList from '@/components/DraggableTaskList';
import TaskGridCard from '@/components/TaskGridCard';
import TaskModal from '@/components/TaskModal';
import TaskDetailsModal from '@/components/TaskDetailsModal';
import DeleteModal from '@/components/DeleteModal';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import Pagination from '@/components/Pagination';
import { getTodayString, getTomorrowString, getYesterdayString } from '@/utils/dateUtils';

const DATE_TABS = [
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'history', label: 'History' },
  { key: 'all', label: 'All Tasks' },
];

const SORT_OPTIONS = [
  { value: 'time', label: 'Scheduled Time' },
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'az', label: 'Title A–Z' },
  { value: 'za', label: 'Title Z–A' },
  { value: 'priority', label: 'Priority' },
];

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

const compareTimes = (a, b) => {
  const ta = (a || '').trim();
  const tb = (b || '').trim();
  if (!ta && !tb) return 0;
  if (!ta) return 1;
  if (!tb) return -1;
  return ta.localeCompare(tb);
};

function TasksPageInner() {
  const searchParams = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1, limit: 100 });
  const [categories, setCategories] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    tags: '',
    priority: '',
    goalId: '',
  });
  const [sortBy, setSortBy] = useState('time'); // Today-first sorted by scheduled time by default
  const [dateView, setDateView] = useState('today');
  const [customDate, setCustomDate] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectMode, setSelectMode] = useState(false);

  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState('list');

  // Reorder mode
  const [reorderMode, setReorderMode] = useState(false);
  const [reorderTasks, setReorderTasks] = useState([]);
  const [isSavingOrder, setIsSavingOrder] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsTask, setDetailsTask] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTaskId, setDeleteTaskId] = useState(null);

  const searchTimeoutRef = useRef(null);
  const activeFilterCount = [
    filters.status,
    filters.category,
    filters.tags,
    filters.priority,
    filters.goalId,
  ].filter(Boolean).length;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedView = localStorage.getItem('tasks-view');
      if (savedView === 'grid' || savedView === 'list') setView(savedView);
    }
  }, []);

  // Hydrate initial filters from URL query parameters
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlTags = searchParams.get('tags') || '';
    const urlCategory = searchParams.get('category') || '';
    const urlStatus = searchParams.get('status') || '';
    const urlPriority = searchParams.get('priority') || '';
    const urlGoalId = searchParams.get('goalId') || '';

    if (urlSearch) {
      setSearch(urlSearch);
      setDebouncedSearch(urlSearch);
    }
    if (urlTags || urlCategory || urlStatus || urlPriority || urlGoalId) {
      setFilters({
        tags: urlTags,
        category: urlCategory,
        status: urlStatus,
        priority: urlPriority,
        goalId: urlGoalId,
      });
      setDateView('all');
      setShowFilters(true);
    }
  }, [searchParams]);

  const setViewAndSave = (v) => {
    setView(v);
    if (typeof window !== 'undefined') localStorage.setItem('tasks-view', v);
    if (v === 'grid' && reorderMode) cancelReorder();
  };

  const applySorting = useCallback((taskList) => {
    if (reorderMode) return taskList;
    const arr = [...taskList];
    switch (sortBy) {
      case 'time':
        return arr.sort((a, b) => {
          const tCmp = compareTimes(a.time, b.time);
          if (tCmp !== 0) return tCmp;
          return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        });
      case 'oldest':
        return arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      case 'az':
        return arr.sort((a, b) => a.title.localeCompare(b.title));
      case 'za':
        return arr.sort((a, b) => b.title.localeCompare(a.title));
      case 'priority':
        return arr.sort((a, b) => (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1));
      default:
        return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
  }, [reorderMode, sortBy]);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const todayStr = getTodayString();
      const tomorrowStr = getTomorrowString();
      const yesterdayStr = getYesterdayString();

      const params = { page, limit: 100, ...filters };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (sortBy === 'time') params.sortBy = 'time';

      if (dateView === 'today') params.date = todayStr;
      else if (dateView === 'tomorrow') params.date = tomorrowStr;
      else if (dateView === 'upcoming') params.dateFrom = tomorrowStr;
      else if (dateView === 'yesterday') params.date = yesterdayStr;
      else if (dateView === 'history') params.dateTo = yesterdayStr;
      else if (dateView === 'custom' && customDate) params.date = customDate;

      Object.keys(params).forEach((key) => {
        if (params[key] === '' || params[key] === undefined) delete params[key];
      });

      const { data } = await taskApi.getTasks(params);
      setTasks(data.data || []);
      const m = data.meta || {};
      setMeta({
        total: m.total || 0,
        page: m.page || 1,
        totalPages: m.totalPages || 1,
        limit: m.limit || 100,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [page, filters, debouncedSearch, dateView, customDate, sortBy]);

  useEffect(() => {
    categoryApi.getCategories().then((res) => setCategories(res.data?.data || [])).catch(() => {});
    goalApi.getGoals({ limit: 100 }).then((res) => setGoals(res.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const handler = () => fetchTasks();
    const goalsHandler = () => {
      goalApi.getGoals({ limit: 100 }).then((res) => setGoals(res.data?.data || [])).catch(() => {});
    };
    window.addEventListener('tasks-changed', handler);
    window.addEventListener('goals-changed', goalsHandler);
    return () => {
      window.removeEventListener('tasks-changed', handler);
      window.removeEventListener('goals-changed', goalsHandler);
    };
  }, [fetchTasks]);

  useEffect(() => () => clearTimeout(searchTimeoutRef.current), []);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearch(value);
    clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(value);
      setPage(1);
    }, 300);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters({ status: '', category: '', tags: '', priority: '', goalId: '' });
    setSearch('');
    setDebouncedSearch('');
    setPage(1);
  };

  // Reorder mode
  const enterReorder = () => {
    setReorderTasks(applySorting(tasks));
    setReorderMode(true);
    setSelectMode(false);
    setSelectedIds([]);
  };

  const cancelReorder = () => {
    setReorderMode(false);
    setReorderTasks([]);
  };

  const saveReorder = async () => {
    setIsSavingOrder(true);
    try {
      const payload = reorderTasks.map((task, index) => ({ id: task._id, sortOrder: index }));
      await taskApi.reorderTasks(payload);
      setTasks(reorderTasks);
      toast.success('Task order saved successfully');
      setReorderMode(false);
      setReorderTasks([]);
    } catch {
      toast.error('Unable to save task order. Please try again.');
    } finally {
      setIsSavingOrder(false);
    }
  };

  // Task mutations
  const handleComplete = async (id, isCompleting) => {
    try {
      if (isCompleting) {
        await taskApi.completeTask(id);
        toast.success('Task marked as completed');
      } else {
        await taskApi.pendingTask(id);
        toast.success('Task marked as pending');
      }
      window.dispatchEvent(new Event('goals-changed'));
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTaskId) return;
    try {
      await taskApi.deleteTask(deleteTaskId);
      toast.success('Task deleted successfully');
      setShowDeleteModal(false);
      setDeleteTaskId(null);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTaskId));
      window.dispatchEvent(new Event('goals-changed'));
      fetchTasks();
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const handleBulkComplete = async () => {
    if (selectedIds.length === 0) return;
    try {
      const res = await taskApi.bulkComplete(selectedIds);
      toast.success(res.data?.message || 'Selected tasks completed');
      setSelectedIds([]);
      setSelectMode(false);
      window.dispatchEvent(new Event('goals-changed'));
      fetchTasks();
    } catch {
      toast.error('Failed to complete selected tasks');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      const res = await taskApi.bulkDelete(selectedIds);
      toast.success(res.data?.message || 'Selected tasks deleted');
      setSelectedIds([]);
      setSelectMode(false);
      window.dispatchEvent(new Event('goals-changed'));
      fetchTasks();
    } catch {
      toast.error('Failed to delete selected tasks');
    }
  };

  const toggleSelectOne = (id, checked) => {
    setSelectedIds((prev) => (checked ? [...new Set([...prev, id])] : prev.filter((sid) => sid !== id)));
  };

  const displayTasks = reorderMode ? reorderTasks : applySorting(tasks);

  const toggleSelectAll = () => {
    if (selectedIds.length === displayTasks.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(displayTasks.map((t) => t._id));
    }
  };

  const taskHandlers = {
    onView: (t) => { setDetailsTask(t); setShowDetailsModal(true); },
    onEdit: (t) => { setEditTask(t); setShowEditModal(true); },
    onDelete: (id) => { setDeleteTaskId(id); setShowDeleteModal(true); },
    onComplete: handleComplete,
    selectable: selectMode,
    onSelect: toggleSelectOne,
  };

  const renderGridGroup = (groupTasks) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
      {groupTasks.map((task) => (
        <TaskGridCard
          key={task._id}
          task={task}
          {...taskHandlers}
          selected={selectedIds.includes(task._id)}
        />
      ))}
    </div>
  );

  const renderListGroup = (groupTasks) => (
    <DraggableTaskList
      tasks={groupTasks}
      {...taskHandlers}
      selectedIds={selectedIds}
      onReorder={(newOrdered) => setReorderTasks(newOrdered)}
      reorderMode={reorderMode}
    />
  );

  const renderContent = () => {
    if (loading && tasks.length === 0) {
      return (
        <div
          className={
            view === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
              : 'space-y-3'
          }
        >
          {[1, 2, 3, 4].map((i) => <LoadingSkeleton key={i} type="task-card" />)}
        </div>
      );
    }

    if (error) return <ErrorState message={error} onRetry={fetchTasks} />;

    if (displayTasks.length === 0) {
      let emptyTitle = 'No tasks found';
      let emptyDesc =
        activeFilterCount > 0 || debouncedSearch
          ? 'Try adjusting your filters or search terms.'
          : 'Get started by creating your first task.';

      if (dateView === 'today' && !debouncedSearch && activeFilterCount === 0) {
        emptyTitle = 'No tasks scheduled for today';
        emptyDesc = 'Your schedule is clear! Add a task or link one to a Year Goal.';
      } else if ((dateView === 'tomorrow' || dateView === 'custom') && !debouncedSearch && activeFilterCount === 0) {
        emptyTitle = 'No tasks scheduled for this date';
        emptyDesc = 'Schedule a task to stay ahead of your goals.';
      }

      return (
        <EmptyState
          title={emptyTitle}
          description={emptyDesc}
          actionLabel="Add Task"
          onAction={() => setShowAddModal(true)}
        />
      );
    }

    if (dateView === 'all') {
      const todayStr = getTodayString();
      const tomorrowStr = getTomorrowString();
      const yesterdayStr = getYesterdayString();

      const grouped = { today: [], tomorrow: [], future: [], yesterday: [], history: [] };
      displayTasks.forEach((task) => {
        const d = task.date;
        if (d === todayStr) grouped.today.push(task);
        else if (d === tomorrowStr) grouped.tomorrow.push(task);
        else if (d > tomorrowStr) grouped.future.push(task);
        else if (d === yesterdayStr) grouped.yesterday.push(task);
        else if (d < yesterdayStr) grouped.history.push(task);
      });

      const renderGroup = (title, groupTasks, badgeClass) => {
        if (groupTasks.length === 0) return null;
        return (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3 px-1">
              <h3 className="text-xs font-extrabold text-gray-600 uppercase tracking-wider">{title}</h3>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${badgeClass}`}>
                {groupTasks.length}
              </span>
            </div>
            {view === 'grid' ? renderGridGroup(groupTasks) : renderListGroup(groupTasks)}
          </div>
        );
      };

      return (
        <div>
          {renderGroup('Today', grouped.today, 'bg-purple-100 text-purple-700')}
          {renderGroup('Tomorrow', grouped.tomorrow, 'bg-sky-100 text-sky-700')}
          {renderGroup('Upcoming', grouped.future, 'bg-amber-100 text-amber-700')}
          {renderGroup('Yesterday', grouped.yesterday, 'bg-gray-100 text-gray-600')}
          {renderGroup('History', grouped.history, 'bg-red-100 text-red-700')}
        </div>
      );
    }

    return view === 'grid' ? renderGridGroup(displayTasks) : renderListGroup(displayTasks);
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4 w-full max-w-7xl mx-auto min-w-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full flex-shrink-0" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Tasks</h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5 ml-3.5">
            Today-first view sorted by scheduled time. Multi-date tasks track each date individually.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              if (reorderMode) cancelReorder();
              setSelectMode((v) => !v);
              setSelectedIds([]);
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
              selectMode
                ? 'bg-purple-50 text-purple-700 border-purple-200'
                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
          >
            <CheckCheck className="w-4 h-4" />
            <span>{selectMode ? 'Done Selecting' : 'Select'}</span>
          </button>

          {view === 'list' && !reorderMode && (
            <button
              type="button"
              onClick={enterReorder}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold bg-white text-gray-600 border-gray-200 hover:border-purple-300 hover:text-purple-600 hover:bg-purple-50 transition-colors"
            >
              <GripVertical className="w-4 h-4" />
              <span className="hidden sm:inline">Reorder</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="hidden sm:flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold hover:from-purple-700 hover:to-indigo-700 shadow-sm shadow-purple-200 transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      <AnimatePresence>
        {selectMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-purple-50 border border-purple-200 rounded-xl px-4 py-2.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs font-bold text-purple-700 hover:underline"
                >
                  {selectedIds.length === displayTasks.length && displayTasks.length > 0 ? 'Unselect All' : 'Select All'}
                </button>
                <span className="text-xs font-semibold text-purple-800">
                  {selectedIds.length} selected
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleBulkComplete}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40"
                >
                  <CheckSquare className="w-3.5 h-3.5" /> Complete
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleBulkDelete}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reorder Banner */}
      <AnimatePresence>
        {reorderMode && view === 'list' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="reorder-banner">
              <GripVertical className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-xs sm:text-sm min-w-0">
                Drag grip handles to reorder tasks, then tap Done.
              </span>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={cancelReorder}
                  disabled={isSavingOrder}
                  className="flex items-center gap-1 px-3 py-1.5 bg-white border border-purple-200 text-purple-700 text-xs font-bold rounded-lg hover:bg-purple-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Cancel
                </button>
                <button
                  type="button"
                  onClick={saveReorder}
                  disabled={isSavingOrder}
                  className="flex items-center gap-1 px-3 py-1.5 bg-purple-600 text-white text-xs font-bold rounded-lg hover:bg-purple-700 disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" /> {isSavingOrder ? 'Saving...' : 'Done'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search & Toolbar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <input
              type="text"
              placeholder="Search tasks by title, description, tags..."
              value={search}
              onChange={handleSearchChange}
              className="w-full pl-9 pr-8 py-2 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 outline-none transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => { setSearch(''); setDebouncedSearch(''); setPage(1); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors relative ${
                showFilters || activeFilterCount > 0
                  ? 'bg-purple-50 border-purple-200 text-purple-700'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 bg-purple-600 text-white text-[10px] font-bold rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {!reorderMode && (
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none pl-3 pr-7 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25 cursor-pointer"
                  title="Sort tasks"
                >
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              </div>
            )}

            <div className="flex items-center bg-gray-100 p-1 rounded-xl border border-gray-200">
              <button
                type="button"
                onClick={() => setViewAndSave('list')}
                className={`p-1.5 rounded-lg transition-all ${view === 'list' ? 'bg-white shadow-sm text-purple-600' : 'text-gray-400 hover:text-gray-600'}`}
                title="List view"
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewAndSave('grid')}
                className={`p-1.5 rounded-lg transition-all ${view === 'grid' ? 'bg-white shadow-sm text-purple-600' : 'text-gray-400 hover:text-gray-600'}`}
                title="Grid view"
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Advanced Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <div className="pt-3 border-t border-gray-100 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wide">Status</label>
                    <select
                      value={filters.status}
                      onChange={(e) => handleFilterChange('status', e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-purple-500/25 outline-none"
                    >
                      <option value="">All Statuses</option>
                      <option value="non_completed">Pending</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wide">Priority</label>
                    <select
                      value={filters.priority}
                      onChange={(e) => handleFilterChange('priority', e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-purple-500/25 outline-none"
                    >
                      <option value="">All Priorities</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wide">Category</label>
                    <select
                      value={filters.category}
                      onChange={(e) => handleFilterChange('category', e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-purple-500/25 outline-none"
                    >
                      <option value="">All Categories</option>
                      {(categories.length > 0
                        ? categories
                        : [
                            { name: 'Study' }, { name: 'Work' }, { name: 'Health' }, { name: 'Fitness' },
                            { name: 'Personal' }, { name: 'Habits' }, { name: 'Shopping' }, { name: 'Finance' },
                            { name: 'Family' }, { name: 'Other' },
                          ]
                      ).map((c) => {
                        const name = typeof c === 'string' ? c : c.name;
                        return <option key={name} value={name}>{name}</option>;
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wide">Year Goal</label>
                    <select
                      value={filters.goalId}
                      onChange={(e) => handleFilterChange('goalId', e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-purple-500/25 outline-none"
                    >
                      <option value="">All Goals</option>
                      {goals.map((g) => (
                        <option key={g._id} value={g._id}>[{g.year}] {g.title}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wide">Tag</label>
                    <input
                      type="text"
                      placeholder="Filter by tag..."
                      value={filters.tags}
                      onChange={(e) => handleFilterChange('tags', e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-purple-500/25 outline-none"
                    />
                  </div>
                </div>

                {activeFilterCount > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs font-bold text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg transition-colors"
                    >
                      Clear All Filters
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Date Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto scroll-x pb-1">
        {DATE_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => { setDateView(tab.key); setPage(1); }}
            className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex-shrink-0 ${
              dateView === tab.key
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-purple-50 hover:text-purple-700'
            }`}
          >
            {tab.label}
          </button>
        ))}

        <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 ml-auto flex-shrink-0">
          <span className="text-[11px] font-semibold text-gray-500 hidden sm:inline">Custom:</span>
          <input
            type="date"
            value={customDate}
            onChange={(e) => {
              setCustomDate(e.target.value);
              if (e.target.value) setDateView('custom');
              setPage(1);
            }}
            className="text-xs border-none outline-none text-gray-700 font-semibold bg-transparent"
            aria-label="Filter by custom date"
          />
        </div>
      </div>

      {/* Task Count */}
      {!loading && tasks.length > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-gray-500 font-medium">
          <span>
            {meta.total} task{meta.total !== 1 ? 's' : ''} {dateView === 'today' ? 'today' : ''}
          </span>
          <span className="text-gray-400">
            {view === 'grid' ? 'Grid View' : reorderMode ? 'Reorder Mode' : 'List View'}
          </span>
        </div>
      )}

      {/* List / Grid */}
      <div className="min-h-64">{renderContent()}</div>

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />
      )}

      {/* Modals */}
      <TaskModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => { setShowAddModal(false); fetchTasks(); }}
        categories={categories}
        goals={goals}
        defaultDate={dateView === 'custom' ? customDate : dateView === 'tomorrow' ? getTomorrowString() : ''}
        defaultGoalId={filters.goalId}
      />

      {showEditModal && editTask && (
        <TaskModal
          isOpen={showEditModal}
          editTask={editTask}
          onClose={() => { setShowEditModal(false); setEditTask(null); }}
          onSuccess={() => { setShowEditModal(false); setEditTask(null); fetchTasks(); }}
          categories={categories}
          goals={goals}
        />
      )}

      {showDetailsModal && detailsTask && (
        <TaskDetailsModal
          isOpen={showDetailsModal}
          task={detailsTask}
          onClose={() => { setShowDetailsModal(false); setDetailsTask(null); }}
          onEdit={(t) => { setShowDetailsModal(false); setEditTask(t); setShowEditModal(true); }}
          onComplete={handleComplete}
        />
      )}

      <DeleteModal
        isOpen={showDeleteModal}
        title="Delete Task"
        message="Are you sure you want to delete this task? This action cannot be undone."
        onConfirm={handleDelete}
        onClose={() => { setShowDeleteModal(false); setDeleteTaskId(null); }}
      />

      {/* Mobile FAB */}
      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="sm:hidden fab"
        aria-label="Add task"
      >
        <Plus className="w-6 h-6" />
      </button>
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
          <LoadingSkeleton type="page" />
        </div>
      }
    >
      <TasksPageInner />
    </Suspense>
  );
}
