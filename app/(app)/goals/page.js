'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Target, Plus, CheckCircle2, Clock, CircleDashed, TrendingUp,
  Download, BarChart3, ChevronDown, ChevronUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { goalApi } from '@/services/goalApi';
import { categoryApi } from '@/services/categoryApi';
import { DEFAULT_GOAL_CATEGORIES } from '@/utils/goalUtils';
import { exportGoalsToCSV } from '@/utils/exportUtils';
import StatsCard from '@/components/StatsCard';
import GoalCard from '@/components/goals/GoalCard';
import GoalFilters from '@/components/goals/GoalFilters';
import GoalFormModal from '@/components/goals/GoalFormModal';
import GoalCharts from '@/components/goals/GoalCharts';
import DeleteModal from '@/components/DeleteModal';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import ErrorState from '@/components/ErrorState';
import EmptyState from '@/components/EmptyState';
import Pagination from '@/components/Pagination';

export default function GoalsPage() {
  const currentYear = new Date().getFullYear();

  const [goals, setGoals] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 24, totalPages: 1 });
  const [analytics, setAnalytics] = useState(null);
  const [availableYears, setAvailableYears] = useState([currentYear]);
  const [categories, setCategories] = useState([]);

  const [scope, setScope] = useState('current');
  const [selectedYear, setSelectedYear] = useState('auto');
  const [filters, setFilters] = useState({ status: '', category: '', priority: '' });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCharts, setShowCharts] = useState(true);

  // Modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debounceRef = useRef(null);

  const handleSearchChange = (val) => {
    setSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(val);
      setPage(1);
    }, 300);
  };

  useEffect(() => {
    categoryApi.getCategories()
      .then((res) => setCategories(res.data?.data || []))
      .catch(() => {});
    return () => clearTimeout(debounceRef.current);
  }, []);

  const analyticsYearParam =
    selectedYear !== 'auto'
      ? selectedYear
      : scope === 'current'
      ? String(currentYear)
      : scope === 'all'
      ? 'all'
      : String(currentYear);

  const fetchGoalsAndAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const listParams = {
        page,
        limit: 24,
        ...(selectedYear !== 'auto' ? { year: selectedYear } : { scope }),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.priority ? { priority: filters.priority } : {}),
        ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      };

      const [goalsRes, analyticsRes] = await Promise.all([
        goalApi.getGoals(listParams),
        goalApi.getAnalytics({ year: analyticsYearParam }),
      ]);

      setGoals(goalsRes.data?.data || []);
      const resMeta = goalsRes.data?.meta || {};
      setMeta({
        total: resMeta.total || 0,
        page: resMeta.page || 1,
        limit: resMeta.limit || 24,
        totalPages: resMeta.totalPages || 1,
      });

      const yearsFromApi = resMeta.availableYears || analyticsRes.data?.data?.availableYears || [currentYear];
      setAvailableYears(Array.from(new Set([...yearsFromApi, currentYear, currentYear + 1])).sort((a, b) => b - a));
      setAnalytics(analyticsRes.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load year goals. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [page, selectedYear, scope, filters, debouncedSearch, analyticsYearParam, currentYear]);

  useEffect(() => {
    fetchGoalsAndAnalytics();
  }, [fetchGoalsAndAnalytics]);

  useEffect(() => {
    const onChanged = () => fetchGoalsAndAnalytics();
    window.addEventListener('goals-changed', onChanged);
    window.addEventListener('tasks-changed', onChanged);
    return () => {
      window.removeEventListener('goals-changed', onChanged);
      window.removeEventListener('tasks-changed', onChanged);
    };
  }, [fetchGoalsAndAnalytics]);

  const handleScopeChange = (nextScope) => {
    setScope(nextScope);
    setSelectedYear('auto');
    setPage(1);
  };

  const handleYearChange = (nextYear) => {
    setSelectedYear(nextYear);
    setPage(1);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ status: '', category: '', priority: '' });
    setSearch('');
    setDebouncedSearch('');
    setPage(1);
  };

  const handleQuickProgress = async (goal) => {
    const nextProgress = Math.min(100, (Number(goal.progress) || 0) + 10);
    try {
      await goalApi.updateProgress(goal._id, {
        progress: nextProgress,
        note: `Quick progress bump to ${nextProgress}%`,
      });
      toast.success(nextProgress === 100 ? 'Goal completed!' : `Progress updated to ${nextProgress}%`);
      window.dispatchEvent(new Event('goals-changed'));
      fetchGoalsAndAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update progress');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await goalApi.deleteGoal(deleteTarget._id);
      toast.success('Year goal deleted');
      setDeleteTarget(null);
      window.dispatchEvent(new Event('goals-changed'));
      window.dispatchEvent(new Event('tasks-changed'));
      fetchGoalsAndAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete goal');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = () => {
    if (goals.length === 0) {
      toast.error('No goals to export');
      return;
    }
    const label = selectedYear !== 'auto' ? selectedYear : scope;
    exportGoalsToCSV(goals, `year-goals-${label}.csv`);
    toast.success('Goals exported to CSV');
  };

  const mergedCategoryNames = Array.from(
    new Set([
      ...DEFAULT_GOAL_CATEGORIES,
      ...categories.map((c) => c.name).filter(Boolean),
    ])
  );

  const summary = analytics?.summary || {
    year: currentYear,
    totalGoals: 0,
    completedGoals: 0,
    inProgressGoals: 0,
    notStartedGoals: 0,
    overallProgress: 0,
  };

  const headingYearLabel =
    selectedYear === 'all' || (selectedYear === 'auto' && scope === 'all')
      ? 'All Years'
      : selectedYear !== 'auto'
      ? selectedYear
      : scope === 'previous'
      ? 'Previous Years'
      : scope === 'upcoming'
      ? 'Upcoming Years'
      : String(currentYear);

  const defaultModalYear =
    selectedYear !== 'auto' && selectedYear !== 'all'
      ? Number(selectedYear)
      : scope === 'upcoming'
      ? currentYear + 1
      : currentYear;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-7xl mx-auto space-y-5 w-full min-w-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full flex-shrink-0" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 truncate">
              Year Goals — {headingYearLabel}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 ml-3.5">
            Plan annual milestones, track progress, and link daily tasks to long-term goals.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => { setEditGoal(null); setShowFormModal(true); }}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs sm:text-sm font-bold hover:from-purple-700 hover:to-indigo-700 shadow-sm shadow-purple-200 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Goal</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        <StatsCard
          title="Total Goals"
          value={summary.totalGoals}
          icon={Target}
          color="purple"
          subtitle={summary.year === 'all' ? 'Across all years' : `Year ${summary.year}`}
        />
        <StatsCard
          title="Completed"
          value={summary.completedGoals}
          icon={CheckCircle2}
          color="green"
          subtitle={summary.totalGoals > 0 ? `${Math.round((summary.completedGoals / summary.totalGoals) * 100)}% of goals` : '0%'}
        />
        <StatsCard
          title="In Progress"
          value={summary.inProgressGoals}
          icon={Clock}
          color="blue"
        />
        <StatsCard
          title="Not Started"
          value={summary.notStartedGoals}
          icon={CircleDashed}
          color="orange"
        />
        <div className="col-span-2 md:col-span-1">
          <StatsCard
            title="Overall Progress"
            value={`${summary.overallProgress}%`}
            icon={TrendingUp}
            color="purple"
            subtitle={
              summary.linkedTasksTotal > 0
                ? `${summary.linkedTasksCompleted}/${summary.linkedTasksTotal} linked tasks done`
                : 'Average goal progress'
            }
          />
        </div>
      </div>

      {/* Analytics Charts Section */}
      {analytics && summary.totalGoals > 0 && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setShowCharts((v) => !v)}
            className="flex items-center gap-2 text-xs font-bold text-gray-600 hover:text-purple-700 uppercase tracking-wide transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-purple-600" />
            <span>Goal Analytics</span>
            {showCharts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {showCharts && <GoalCharts analytics={analytics} />}
        </div>
      )}

      {/* Filters */}
      <GoalFilters
        scope={scope}
        onScopeChange={handleScopeChange}
        selectedYear={selectedYear}
        onYearChange={handleYearChange}
        availableYears={availableYears}
        filters={filters}
        onFilterChange={handleFilterChange}
        search={search}
        onSearchChange={handleSearchChange}
        onReset={handleResetFilters}
        categories={mergedCategoryNames}
      />

      {/* Goals Grid */}
      {loading && goals.length === 0 ? (
        <LoadingSkeleton type="cards" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchGoalsAndAnalytics} />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title={debouncedSearch || filters.status || filters.category || filters.priority ? 'No goals match your filters' : `No goals for ${headingYearLabel} yet`}
          description={
            debouncedSearch || filters.status || filters.category || filters.priority
              ? 'Try clearing or adjusting your filter criteria.'
              : 'Set meaningful annual goals like learning a skill, launching a project, or improving fitness and link daily tasks to track real progress.'
          }
          actionLabel="Create Your First Goal"
          onAction={() => { setEditGoal(null); setShowFormModal(true); }}
        />
      ) : (
        <>
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-medium text-gray-500">
              Showing <span className="font-bold text-gray-800">{goals.length}</span> of{' '}
              <span className="font-bold text-gray-800">{meta.total}</span> goal{meta.total !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {goals.map((goal) => (
              <GoalCard
                key={goal._id}
                goal={goal}
                onEdit={(g) => { setEditGoal(g); setShowFormModal(true); }}
                onDelete={(g) => setDeleteTarget(g)}
                onQuickProgress={handleQuickProgress}
              />
            ))}
          </div>
        </>
      )}

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />
      )}

      {/* Modals */}
      <GoalFormModal
        isOpen={showFormModal}
        onClose={() => { setShowFormModal(false); setEditGoal(null); }}
        onSuccess={fetchGoalsAndAnalytics}
        editGoal={editGoal}
        defaultYear={defaultModalYear}
        categories={categories}
      />

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Year Goal"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? Linked tasks will be preserved and simply unlinked.`
            : ''
        }
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Mobile FAB */}
      <button
        type="button"
        onClick={() => { setEditGoal(null); setShowFormModal(true); }}
        className="sm:hidden fab"
        aria-label="Add goal"
      >
        <Plus className="w-6 h-6" />
      </button>
    </div>
  );
}
