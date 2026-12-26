'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import {
  ArrowLeft, Calendar, Edit2, Trash2, Flag, Sparkles, FileText,
  Clock, CheckCircle2, History, Save, Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { goalApi } from '@/services/goalApi';
import { categoryApi } from '@/services/categoryApi';
import {
  GOAL_STATUS_OPTIONS,
  deriveStatusFromProgress,
  formatGoalDate,
  getCategoryAccent,
  getGoalStatusMeta,
  getPriorityMeta,
} from '@/utils/goalUtils';
import GoalProgressBar from '@/components/goals/GoalProgressBar';
import GoalTaskList from '@/components/goals/GoalTaskList';
import GoalFormModal from '@/components/goals/GoalFormModal';
import TaskModal from '@/components/TaskModal';
import DeleteModal from '@/components/DeleteModal';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import ErrorState from '@/components/ErrorState';

export default function GoalDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const goalId = params?.id;

  const [goal, setGoal] = useState(null);
  const [categories, setCategories] = useState([]);
  const [allGoals, setAllGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Interactive progress update state
  const [draftProgress, setDraftProgress] = useState(0);
  const [draftStatus, setDraftStatus] = useState('not_started');
  const [progressNote, setProgressNote] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

  // Modals
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);

  const fetchGoalDetails = useCallback(async () => {
    if (!goalId) return;
    try {
      setLoading(true);
      setError(null);
      const res = await goalApi.getGoal(goalId);
      const g = res.data?.data;
      setGoal(g);
      setDraftProgress(g?.progress ?? 0);
      setDraftStatus(g?.status || 'not_started');
    } catch (err) {
      setError(err.response?.data?.message || 'Goal not found or failed to load.');
    } finally {
      setLoading(false);
    }
  }, [goalId]);

  useEffect(() => {
    fetchGoalDetails();
    categoryApi.getCategories().then((res) => setCategories(res.data?.data || [])).catch(() => {});
    goalApi.getGoals({ limit: 100 }).then((res) => setAllGoals(res.data?.data || [])).catch(() => {});
  }, [fetchGoalDetails]);

  useEffect(() => {
    const refresh = () => fetchGoalDetails();
    window.addEventListener('tasks-changed', refresh);
    window.addEventListener('goals-changed', refresh);
    return () => {
      window.removeEventListener('tasks-changed', refresh);
      window.removeEventListener('goals-changed', refresh);
    };
  }, [fetchGoalDetails]);

  const handleSaveProgress = async (e) => {
    e.preventDefault();
    if (!goal) return;
    setSavingProgress(true);
    try {
      await goalApi.updateProgress(goal._id, {
        progress: Number(draftProgress),
        status: draftStatus,
        autoProgress: false,
        note: progressNote.trim() || `Progress updated to ${draftProgress}%`,
      });
      setProgressNote('');
      toast.success('Progress saved');
      window.dispatchEvent(new Event('goals-changed'));
      fetchGoalDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save progress');
    } finally {
      setSavingProgress(false);
    }
  };

  const handleToggleAutoProgress = async () => {
    if (!goal) return;
    const nextAuto = !goal.autoProgress;
    setSavingProgress(true);
    try {
      await goalApi.updateProgress(goal._id, {
        autoProgress: nextAuto,
        note: nextAuto ? 'Switched to automatic progress from linked tasks' : 'Switched to manual progress tracking',
      });
      toast.success(nextAuto ? 'Auto progress enabled' : 'Manual progress enabled');
      window.dispatchEvent(new Event('goals-changed'));
      fetchGoalDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle auto progress');
    } finally {
      setSavingProgress(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!goal) return;
    setDeleting(true);
    try {
      await goalApi.deleteGoal(goal._id);
      toast.success('Year goal deleted');
      window.dispatchEvent(new Event('goals-changed'));
      window.dispatchEvent(new Event('tasks-changed'));
      router.push('/goals');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete goal');
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !goal) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
        <LoadingSkeleton type="page" />
      </div>
    );
  }

  if (error && !goal) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-4xl mx-auto space-y-4">
        <Link href="/goals" className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-600 hover:text-purple-700">
          <ArrowLeft className="w-4 h-4" /> Back to Year Goals
        </Link>
        <ErrorState message={error} onRetry={fetchGoalDetails} />
      </div>
    );
  }

  if (!goal) return null;

  const statusMeta = getGoalStatusMeta(goal.status);
  const priorityMeta = getPriorityMeta(goal.priority);
  const catAccent = getCategoryAccent(goal.category);
  const taskStats = goal.linkedTaskStats || { total: 0, completed: 0, pending: 0 };
  const linkedTasks = goal.linkedTaskDetails || [];
  const history = goal.progressHistory || [];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-6xl mx-auto space-y-5 w-full min-w-0">
      {/* Breadcrumb + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/goals"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-purple-700 transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Year Goals
        </Link>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Edit2 className="w-4 h-4" /> Edit Goal
          </button>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-red-50 border border-red-200 rounded-xl text-xs sm:text-sm font-semibold text-red-600 hover:bg-red-100 transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Delete
          </button>
        </div>
      </div>

      {/* Hero Overview Card */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="h-1.5 w-full" style={{ backgroundColor: goal.status === 'completed' ? '#10B981' : catAccent.hex }} />
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${catAccent.bg} ${catAccent.text} ${catAccent.border}`}>
                  {goal.category}
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-gray-100 text-gray-700 tabular-nums">
                  {goal.year}
                </span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${statusMeta.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                  {statusMeta.label}
                </span>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${priorityMeta.badgeClass}`}>
                  <Flag className="w-3 h-3" /> {priorityMeta.label} Priority
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight break-words">
                {goal.title}
              </h1>

              {goal.description && (
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap max-w-3xl">
                  {goal.description}
                </p>
              )}
            </div>

            {/* Big progress badge */}
            <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-2 px-5 py-4 rounded-2xl bg-purple-50/80 border border-purple-100 flex-shrink-0">
              <span className="text-3xl sm:text-4xl font-extrabold text-purple-700 tabular-nums">
                {goal.progress}%
              </span>
              <span className="text-xs font-semibold text-purple-600 uppercase tracking-wide">
                {goal.autoProgress ? 'Auto Tracked' : 'Manual Progress'}
              </span>
            </div>
          </div>

          <GoalProgressBar progress={goal.progress} status={goal.status} height="h-3" />

          {/* Meta Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Start Date
              </p>
              <p className="text-sm font-semibold text-gray-800 mt-1">{formatGoalDate(goal.startDate)}</p>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Target Date
              </p>
              <p className="text-sm font-semibold text-gray-800 mt-1">{formatGoalDate(goal.targetDate)}</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Tasks Done
              </p>
              <p className="text-sm font-bold text-emerald-700 mt-1 tabular-nums">
                {taskStats.completed} / {taskStats.total}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
              <p className="text-[10px] font-bold uppercase tracking-wide text-amber-600 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Tasks Pending
              </p>
              <p className="text-sm font-bold text-amber-700 mt-1 tabular-nums">{taskStats.pending}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-column details layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Linked Tasks + Notes */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <GoalTaskList
            goalId={goal._id}
            tasks={linkedTasks}
            taskStats={taskStats}
            onRefresh={fetchGoalDetails}
            onCreateTaskForGoal={() => setShowAddTaskModal(true)}
          />

          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-2.5">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-600" />
              Notes
            </h2>
            {goal.notes ? (
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-100">
                {goal.notes}
              </p>
            ) : (
              <p className="text-xs text-gray-400">
                No notes yet. Click &quot;Edit Goal&quot; to add milestones, resources, or reflections.
              </p>
            )}
          </div>
        </div>

        {/* Right: Progress Control + Progress History */}
        <div className="space-y-5 min-w-0">
          {/* Update Progress Panel */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-gray-900">Progress Tracking</h2>
              <button
                type="button"
                disabled={savingProgress}
                onClick={handleToggleAutoProgress}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                  goal.autoProgress
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-purple-50 hover:text-purple-700'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                {goal.autoProgress ? 'Auto ON' : 'Auto OFF'}
              </button>
            </div>

            {goal.autoProgress ? (
              <div className="rounded-xl bg-purple-50 border border-purple-100 p-3.5 text-xs text-purple-800 space-y-1.5">
                <p className="font-semibold">Automatic calculation is active</p>
                <p className="text-purple-700/80 leading-relaxed">
                  Progress updates automatically from your linked tasks ({taskStats.completed} completed out of {taskStats.total}). Turn Auto OFF to enter progress manually.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveProgress} className="space-y-3.5">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold text-gray-700">Completion</label>
                    <span className="text-sm font-extrabold text-purple-700 tabular-nums">{draftProgress}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={draftProgress}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDraftProgress(val);
                      setDraftStatus(deriveStatusFromProgress(val));
                    }}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Status</label>
                  <select
                    value={draftStatus}
                    onChange={(e) => {
                      const st = e.target.value;
                      setDraftStatus(st);
                      if (st === 'completed') setDraftProgress(100);
                      else if (st === 'not_started') setDraftProgress(0);
                    }}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                  >
                    {GOAL_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Update Note (optional)</label>
                  <input
                    type="text"
                    value={progressNote}
                    onChange={(e) => setProgressNote(e.target.value)}
                    placeholder="e.g. Finished React module..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProgress}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold hover:from-purple-700 hover:to-indigo-700 disabled:opacity-60 transition-all shadow-sm"
                >
                  {savingProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {savingProgress ? 'Saving...' : 'Save Progress'}
                </button>
              </form>
            )}
          </div>

          {/* Progress History Timeline */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <History className="w-4 h-4 text-purple-600" />
              Progress History
            </h2>

            {history.length === 0 ? (
              <p className="text-xs text-gray-400">No progress updates recorded yet.</p>
            ) : (
              <div className="space-y-3 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gray-100 max-h-80 overflow-y-auto pr-1">
                {history.map((entry, idx) => {
                  const stMeta = getGoalStatusMeta(entry.status);
                  return (
                    <div key={entry._id || idx} className="relative pl-6">
                      <span
                        className={`absolute left-0 top-1.5 w-4 h-4 rounded-full border-2 border-white shadow-sm ${
                          entry.status === 'completed'
                            ? 'bg-emerald-500'
                            : entry.source === 'auto_tasks'
                            ? 'bg-purple-500'
                            : 'bg-sky-500'
                        }`}
                      />
                      <div className="text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-bold text-gray-900 tabular-nums">{entry.progress}%</span>
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${stMeta.badgeClass}`}>
                            {stMeta.label}
                          </span>
                        </div>
                        {entry.note && <p className="text-gray-600 leading-snug">{entry.note}</p>}
                        <p className="text-[10px] text-gray-400">
                          {entry.updatedAt ? formatDistanceToNow(new Date(entry.updatedAt), { addSuffix: true }) : ''}
                          {entry.source === 'auto_tasks' ? ' · Auto' : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Goal Modal */}
      <GoalFormModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={fetchGoalDetails}
        editGoal={goal}
        categories={categories}
      />

      {/* Add Task pre-linked to this goal */}
      <TaskModal
        isOpen={showAddTaskModal}
        onClose={() => setShowAddTaskModal(false)}
        onSuccess={() => {
          setShowAddTaskModal(false);
          window.dispatchEvent(new Event('tasks-changed'));
          window.dispatchEvent(new Event('goals-changed'));
          fetchGoalDetails();
        }}
        categories={categories}
        goals={allGoals}
        defaultGoalId={goal._id}
      />

      {/* Delete Modal */}
      <DeleteModal
        isOpen={showDeleteModal}
        title="Delete Year Goal"
        message={`Are you sure you want to delete "${goal.title}"? Linked tasks will remain safe and unlinked.`}
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
