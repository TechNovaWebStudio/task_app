'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Target, Loader2, Sparkles } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { goalApi } from '@/services/goalApi';
import {
  DEFAULT_GOAL_CATEGORIES,
  GOAL_STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  deriveStatusFromProgress,
} from '@/utils/goalUtils';

export default function GoalFormModal({
  isOpen,
  onClose,
  onSuccess,
  editGoal = null,
  defaultYear = new Date().getFullYear(),
  categories = [],
}) {
  const [customCategory, setCustomCategory] = useState('');
  const [useCustomCategory, setUseCustomCategory] = useState(false);

  const mergedCategories = Array.from(
    new Set([
      ...DEFAULT_GOAL_CATEGORIES,
      ...categories.map((c) => (typeof c === 'string' ? c : c.name)).filter(Boolean),
    ])
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: '',
      description: '',
      year: defaultYear,
      category: 'Personal Development',
      startDate: `${defaultYear}-01-01`,
      targetDate: `${defaultYear}-12-31`,
      priority: 'medium',
      progress: 0,
      status: 'not_started',
      autoProgress: false,
      notes: '',
    },
  });

  const progressVal = watch('progress');
  const autoProgressVal = watch('autoProgress');
  const statusVal = watch('status');

  useEffect(() => {
    if (!isOpen) return;
    setUseCustomCategory(false);
    setCustomCategory('');

    if (editGoal) {
      const hasPresetCat = mergedCategories.includes(editGoal.category);
      if (!hasPresetCat && editGoal.category) {
        setUseCustomCategory(true);
        setCustomCategory(editGoal.category);
      }
      reset({
        title: editGoal.title || '',
        description: editGoal.description || '',
        year: editGoal.year || defaultYear,
        category: hasPresetCat ? editGoal.category : 'Other',
        startDate: editGoal.startDate || '',
        targetDate: editGoal.targetDate || '',
        priority: editGoal.priority || 'medium',
        progress: editGoal.progress ?? 0,
        status: editGoal.status || 'not_started',
        autoProgress: Boolean(editGoal.autoProgress),
        notes: editGoal.notes || '',
      });
    } else {
      reset({
        title: '',
        description: '',
        year: defaultYear,
        category: 'Personal Development',
        startDate: `${defaultYear}-01-01`,
        targetDate: `${defaultYear}-12-31`,
        priority: 'medium',
        progress: 0,
        status: 'not_started',
        autoProgress: false,
        notes: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editGoal, defaultYear, reset]);

  const handleProgressSliderChange = (e) => {
    const val = Math.max(0, Math.min(100, Number(e.target.value)));
    setValue('progress', val);
    setValue('status', deriveStatusFromProgress(val));
  };

  const handleStatusSelect = (e) => {
    const nextStatus = e.target.value;
    setValue('status', nextStatus);
    if (!autoProgressVal) {
      if (nextStatus === 'completed') setValue('progress', 100);
      else if (nextStatus === 'not_started') setValue('progress', 0);
      else if (nextStatus === 'in_progress' && (Number(progressVal) === 0 || Number(progressVal) === 100)) {
        setValue('progress', 25);
      }
    }
  };

  const onSubmit = async (values) => {
    if (values.startDate && values.targetDate && values.targetDate < values.startDate) {
      toast.error('Target date cannot be earlier than start date');
      return;
    }

    const finalCategory = useCustomCategory && customCategory.trim()
      ? customCategory.trim()
      : values.category;

    const payload = {
      title: values.title.trim(),
      description: values.description || '',
      year: Number(values.year),
      category: finalCategory || 'Personal Development',
      startDate: values.startDate || '',
      targetDate: values.targetDate || '',
      priority: values.priority,
      autoProgress: Boolean(values.autoProgress),
      notes: values.notes || '',
    };

    if (!payload.autoProgress) {
      payload.progress = Number(values.progress) || 0;
      payload.status = values.status;
    }

    try {
      if (editGoal) {
        await goalApi.updateGoal(editGoal._id, payload);
        toast.success('Year goal updated successfully');
      } else {
        await goalApi.createGoal(payload);
        toast.success('Year goal created successfully');
      }
      window.dispatchEvent(new Event('goals-changed'));
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save goal');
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
            className="relative w-full max-w-2xl h-[94vh] sm:h-auto sm:max-h-[90vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-sm flex-shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-gray-900 truncate">
                    {editGoal ? 'Edit Year Goal' : 'Create Year Goal'}
                  </h2>
                  <p className="text-xs text-gray-500 hidden sm:block">
                    {editGoal ? 'Update your goal details and tracking mode' : 'Define a clear, measurable goal for the year'}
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

            {/* Form body */}
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                    Goal Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    {...register('title', {
                      required: 'Goal title is required',
                      maxLength: { value: 200, message: 'Title is too long' },
                    })}
                    placeholder="e.g. Learn Full Stack Development, Read 12 Books..."
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 ${
                      errors.title ? 'border-red-400 bg-red-50/40' : 'border-gray-200'
                    }`}
                  />
                  {errors.title && <p className="text-xs text-red-500 mt-1 font-medium">{errors.title.message}</p>}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                    Description <span className="text-gray-400 font-normal normal-case">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    {...register('description')}
                    placeholder="What does achieving this goal look like?"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 resize-none"
                  />
                </div>

                {/* Year + Category + Priority */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                      Year <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min={2000}
                      max={2100}
                      {...register('year', {
                        required: 'Year is required',
                        min: { value: 2000, message: 'Min 2000' },
                        max: { value: 2100, message: 'Max 2100' },
                      })}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 tabular-nums"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Category</label>
                      <button
                        type="button"
                        onClick={() => setUseCustomCategory((v) => !v)}
                        className="text-[10px] font-semibold text-purple-600 hover:underline"
                      >
                        {useCustomCategory ? 'Preset' : 'Custom'}
                      </button>
                    </div>
                    {useCustomCategory ? (
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="Custom category..."
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400"
                      />
                    ) : (
                      <select
                        {...register('category')}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 cursor-pointer"
                      >
                        {mergedCategories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">Priority</label>
                    <select
                      {...register('priority')}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 cursor-pointer"
                    >
                      {PRIORITY_OPTIONS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">Start Date</label>
                    <input
                      type="date"
                      {...register('startDate')}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">Target Date</label>
                    <input
                      type="date"
                      {...register('targetDate')}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400"
                    />
                  </div>
                </div>

                {/* Auto progress toggle */}
                <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      Automatic Progress from Linked Tasks
                    </p>
                    <p className="text-[11px] text-purple-700/80 mt-0.5 leading-relaxed">
                      When enabled, progress updates automatically based on completed vs total linked tasks.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0 mt-0.5">
                    <input type="checkbox" {...register('autoProgress')} className="sr-only peer" />
                    <div className="w-10 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-500/40 rounded-full peer peer-checked:after:translate-x-4 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600" />
                  </label>
                </div>

                {/* Manual progress & status */}
                {!autoProgressVal && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-gray-200/80 p-3.5 bg-gray-50/60">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Progress</label>
                        <span className="text-sm font-extrabold text-purple-700 tabular-nums">{progressVal}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={progressVal}
                        onChange={handleProgressSliderChange}
                        className="w-full accent-purple-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-gray-400 font-medium mt-0.5">
                        <span>0%</span>
                        <span>50%</span>
                        <span>100%</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">Status</label>
                      <select
                        value={statusVal}
                        onChange={handleStatusSelect}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 cursor-pointer"
                      >
                        {GOAL_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                    Notes <span className="text-gray-400 font-normal normal-case">(optional)</span>
                  </label>
                  <textarea
                    rows={3}
                    {...register('notes')}
                    placeholder="Milestones, resources, reflections..."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 resize-y"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center gap-3 px-5 py-4 border-t border-gray-100 bg-white flex-shrink-0 pb-safe">
                <button
                  type="button"
                  onClick={onClose}
                  className="hidden sm:flex flex-1 items-center justify-center py-2.5 px-4 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 sm:flex-[2] flex items-center justify-center gap-2 py-2.5 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold hover:from-purple-700 hover:to-indigo-700 shadow-sm shadow-purple-200 disabled:opacity-60 transition-all"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {editGoal ? 'Saving...' : 'Creating...'}
                    </>
                  ) : (
                    <>
                      <Target className="w-4 h-4" />
                      {editGoal ? 'Save Changes' : 'Create Goal'}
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
