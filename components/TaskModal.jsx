'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import {
  X, AlignLeft, Tag, FileText, FolderKanban, Loader2, CheckCircle2, Target, Flag, StickyNote,
} from 'lucide-react';
import { taskApi } from '@/services/taskApi';
import { goalApi } from '@/services/goalApi';
import toast from 'react-hot-toast';
import TagInput from './TagInput';
import MultiDatePicker from './MultiDatePicker';

const DEFAULT_CATEGORIES = ['Study', 'Work', 'Health', 'Fitness', 'Personal', 'Habits', 'Shopping', 'Finance', 'Family', 'Other'];

export default function TaskModal({
  isOpen,
  onClose,
  onSuccess,
  categories = [],
  goals = [],
  editTask = null,
  defaultDate = '',
  defaultGoalId = '',
}) {
  const [isLoadingSeries, setIsLoadingSeries] = useState(false);
  const [availableGoals, setAvailableGoals] = useState(goals);

  const { register, handleSubmit, reset, control, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      title: '',
      description: '',
      notes: '',
      category: 'Personal',
      priority: 'medium',
      goalId: '',
      dates: [],
      tags: [],
    },
  });

  const categoriesList = categories && categories.length > 0
    ? categories.map((c) => (typeof c === 'string' ? c : c.name))
    : DEFAULT_CATEGORIES;

  // Keep availableGoals synced with prop or fetch when modal opens
  useEffect(() => {
    if (goals && goals.length > 0) {
      setAvailableGoals(goals);
    } else if (isOpen) {
      goalApi.getGoals({ limit: 100 })
        .then((res) => setAvailableGoals(res.data?.data || []))
        .catch(() => {});
    }
  }, [goals, isOpen]);

  useEffect(() => {
    let isMounted = true;
    if (!isOpen) return undefined;

    if (editTask) {
      const existingGoalId =
        typeof editTask.goalId === 'object' && editTask.goalId
          ? editTask.goalId._id
          : editTask.goalId || '';

      if (editTask.seriesId) {
        setIsLoadingSeries(true);
        taskApi.getSeries(editTask.seriesId).then((res) => {
          if (isMounted && res.data?.data) {
            const seriesTasks = res.data.data;
            const mappedDates = seriesTasks.map((t) => ({ date: t.date, time: t.time || '' }));
            reset({
              title: editTask.title || '',
              description: editTask.description || '',
              notes: editTask.notes || '',
              category: editTask.category || 'Personal',
              priority: editTask.priority || 'medium',
              goalId: existingGoalId,
              dates: mappedDates,
              tags: editTask.tags || [],
            });
          }
        }).catch(() => {
          if (isMounted) {
            reset({
              title: editTask.title || '',
              description: editTask.description || '',
              notes: editTask.notes || '',
              category: editTask.category || 'Personal',
              priority: editTask.priority || 'medium',
              goalId: existingGoalId,
              dates: [{ date: editTask.date, time: editTask.time || '' }],
              tags: editTask.tags || [],
            });
          }
        }).finally(() => {
          if (isMounted) setIsLoadingSeries(false);
        });
      } else {
        reset({
          title: editTask.title || '',
          description: editTask.description || '',
          notes: editTask.notes || '',
          category: editTask.category || 'Personal',
          priority: editTask.priority || 'medium',
          goalId: existingGoalId,
          dates: [{ date: editTask.date || editTask.dueDate?.split('T')[0], time: editTask.time || editTask.dueTime || '' }],
          tags: editTask.tags || [],
        });
      }
    } else {
      reset({
        title: '',
        description: '',
        notes: '',
        category: 'Personal',
        priority: 'medium',
        goalId: defaultGoalId || '',
        tags: [],
        dates: defaultDate ? [{ date: defaultDate, time: '' }] : [],
      });
    }

    return () => { isMounted = false; };
  }, [editTask, isOpen, reset, defaultDate, defaultGoalId]);

  const onSubmit = async (formData) => {
    try {
      const payload = {
        ...formData,
        goalId: formData.goalId || null,
      };

      if (!payload.dates || payload.dates.length === 0) {
        toast.error('Please select at least one date.');
        return;
      }

      if (editTask) {
        await taskApi.updateTask(editTask._id, payload);
        toast.success('Task updated successfully!');
      } else {
        await taskApi.createTask(payload);
        toast.success('Task created successfully!');
      }

      window.dispatchEvent(new Event('tasks-changed'));
      window.dispatchEvent(new Event('goals-changed'));
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.98 }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="relative w-full h-[95vh] sm:h-auto sm:max-h-[90vh] max-w-2xl bg-white sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden rounded-t-3xl"
          >
            {/* Header */}
            <div className="flex-shrink-0 flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-sm flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-gray-900 truncate">
                    {editTask ? 'Edit Task' : 'Add New Task'}
                  </h2>
                  <p className="text-xs text-gray-500 hidden sm:block">
                    {editTask ? 'Update task series, priority, and linked goal' : 'Schedule across one or multiple dates and link to a goal'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden relative">
              {isLoadingSeries && (
                <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-20 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
                  <p className="text-sm text-gray-600 font-medium">Loading task schedule...</p>
                </div>
              )}

              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">
                    Task Title <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    <input
                      {...register('title', {
                        required: 'Task title is required',
                        maxLength: { value: 200, message: 'Title too long' },
                      })}
                      placeholder="Enter task title..."
                      className={`w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 transition-all bg-white ${
                        errors.title ? 'border-red-400 bg-red-50/50' : 'border-gray-200'
                      }`}
                    />
                  </div>
                  {errors.title && <p className="text-xs text-red-500 mt-1 font-medium">{errors.title.message}</p>}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">
                    Description <span className="text-gray-400 font-normal normal-case">(optional)</span>
                  </label>
                  <div className="relative">
                    <AlignLeft className="absolute left-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
                    <textarea
                      {...register('description')}
                      placeholder="Describe the task in detail..."
                      rows={2}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 transition-all resize-none bg-white"
                    />
                  </div>
                </div>

                {/* Category + Priority */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                      <FolderKanban className="w-3.5 h-3.5 text-purple-600" />
                      Category
                    </label>
                    <select
                      {...register('category')}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 bg-white cursor-pointer"
                    >
                      {categoriesList.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                      <Flag className="w-3.5 h-3.5 text-purple-600" />
                      Priority
                    </label>
                    <select
                      {...register('priority')}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 bg-white cursor-pointer"
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                    </select>
                  </div>
                </div>

                {/* Link to Year Goal */}
                <div>
                  <label className="text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-purple-600" />
                    Year Goal <span className="text-gray-400 font-normal normal-case">(optional)</span>
                  </label>
                  <select
                    {...register('goalId')}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 bg-white cursor-pointer"
                  >
                    <option value="">No linked goal</option>
                    {availableGoals.map((g) => (
                      <option key={g._id} value={g._id}>
                        [{g.year}] {g.title} ({g.progress ?? 0}%)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tags */}
                <div>
                  <label className="text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-purple-600" />
                    Tags <span className="text-gray-400 font-normal normal-case">(optional)</span>
                  </label>
                  <Controller
                    name="tags"
                    control={control}
                    render={({ field }) => (
                      <TagInput value={field.value} onChange={field.onChange} />
                    )}
                  />
                </div>

                {/* Scheduled Dates */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wide">
                    Scheduled Dates & Times <span className="text-red-500">*</span>
                  </label>
                  <Controller
                    name="dates"
                    control={control}
                    render={({ field }) => (
                      <MultiDatePicker value={field.value} onChange={field.onChange} />
                    )}
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                    <StickyNote className="w-3.5 h-3.5 text-purple-600" />
                    Notes <span className="text-gray-400 font-normal normal-case">(optional)</span>
                  </label>
                  <textarea
                    {...register('notes')}
                    placeholder="Additional links, checklist notes, or context..."
                    rows={2}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 resize-none bg-white"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex-shrink-0 flex gap-3 px-5 py-4 border-t border-gray-100 bg-white pb-safe">
                <button
                  type="button"
                  onClick={onClose}
                  className="hidden sm:flex flex-1 items-center justify-center py-2.5 px-4 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isLoadingSeries}
                  className="flex-1 sm:flex-[2] flex items-center justify-center gap-2 py-2.5 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-sm shadow-purple-200 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {editTask ? 'Updating...' : 'Creating...'}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      {editTask ? 'Update Task' : 'Create Task'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
