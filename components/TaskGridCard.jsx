'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Eye, Edit2, Trash2, Calendar, Clock, CheckCircle2, Circle, Tag, Target, Flag } from 'lucide-react';
import { getTodayString, isToday, isFutureDate } from '@/utils/dateUtils';
import { getPriorityMeta } from '@/utils/goalUtils';

export default function TaskGridCard({
  task,
  onView,
  onEdit,
  onDelete,
  onComplete,
  selectable = false,
  selected = false,
  onSelect,
}) {
  if (!task) return null;

  const todayStr = getTodayString();
  const taskDateStr = task.date || (task.dates && task.dates[0]?.date) || '';
  const isCompleted = task.status === 'completed';
  const isFuture = taskDateStr ? isFutureDate(taskDateStr) : false;
  const isCompletionDisabled = isFuture;

  let dueText = 'No date';
  let isOverdue = false;

  if (taskDateStr) {
    const [y, m, d] = taskDateStr.split('-');
    const dateObj = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
    dueText = isToday(taskDateStr)
      ? 'Today'
      : dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    if (!isCompleted && taskDateStr < todayStr) {
      isOverdue = true;
    }
  }

  const occurrenceTime = task.time || task.dueTime || '';
  const priorityMeta = getPriorityMeta(task.priority);
  const linkedGoal = typeof task.goalId === 'object' && task.goalId ? task.goalId : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18 }}
      className={`bg-white rounded-2xl border flex flex-col transition-all overflow-hidden group relative min-w-0 ${
        selected
          ? 'border-purple-400 ring-2 ring-purple-100'
          : isCompleted
          ? 'border-gray-100 opacity-80'
          : isOverdue
          ? 'border-red-200 hover:border-red-300'
          : 'border-gray-200/80 hover:border-purple-200 hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)]'
      }`}
    >
      <div
        className={`h-1 w-full flex-shrink-0 ${
          isCompleted ? 'bg-emerald-500' : isOverdue ? 'bg-red-500' : 'bg-gradient-to-r from-purple-600 to-indigo-600'
        }`}
      />

      <div className="p-4 flex flex-col flex-1 gap-2.5 min-w-0">
        {/* Header: Checkbox + Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {selectable && (
              <input
                type="checkbox"
                checked={selected}
                onChange={(e) => onSelect?.(task._id, e.target.checked)}
                className="w-4 h-4 rounded accent-purple-600 cursor-pointer flex-shrink-0"
                aria-label={`Select ${task.title}`}
              />
            )}
            <button
              type="button"
              onClick={() => !isCompletionDisabled && onComplete?.(task._id, !isCompleted)}
              disabled={isCompletionDisabled}
              className={`flex-shrink-0 focus:outline-none ${isCompletionDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
              title={isCompletionDisabled ? 'Future tasks cannot be completed' : isCompleted ? 'Mark pending' : 'Mark completed'}
            >
              {isCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <Circle className="w-5 h-5 text-gray-300 hover:text-purple-500 transition-colors" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => onView?.(task)}
              className="p-1 text-gray-400 hover:text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
              title="View details"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onEdit?.(task)}
              className="p-1 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
              title="Edit task"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(task._id)}
              className="p-1 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
              title="Delete task"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Category & Priority */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {task.category && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 truncate max-w-[120px]">
              {task.category}
            </span>
          )}
          <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityMeta.badgeClass}`}>
            <Flag className="w-2.5 h-2.5" />
            {priorityMeta.label}
          </span>
        </div>

        {/* Title & Description */}
        <div className="flex-1 min-w-0">
          <h4 className={`text-sm font-bold leading-snug line-clamp-2 ${isCompleted ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
            {task.title}
          </h4>
          {task.description && (
            <p className={`text-xs line-clamp-2 leading-relaxed mt-1 ${isCompleted ? 'text-gray-400' : 'text-gray-500'}`}>
              {task.description}
            </p>
          )}
        </div>

        {/* Goal & Tags */}
        {(linkedGoal || task.tags?.length > 0) && (
          <div className="flex flex-wrap gap-1">
            {linkedGoal && (
              <Link
                href={`/goals/${linkedGoal._id}`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 max-w-full truncate"
              >
                <Target className="w-2.5 h-2.5 flex-shrink-0" />
                <span className="truncate">{linkedGoal.title}</span>
              </Link>
            )}
            {task.tags?.slice(0, 2).map((tag) => (
              <span key={tag} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-purple-50 text-purple-600 border border-purple-100">
                <Tag className="w-2 h-2" />
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {taskDateStr && (
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                  isOverdue ? 'text-red-600 bg-red-50' : dueText === 'Today' ? 'text-purple-600 bg-purple-50' : 'text-gray-500 bg-gray-100'
                }`}
              >
                <Calendar className="w-2.5 h-2.5" />
                {dueText}
              </span>
            )}
            {occurrenceTime && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded-md tabular-nums">
                <Clock className="w-2.5 h-2.5" />
                {occurrenceTime}
              </span>
            )}
          </div>
          <span
            className={`text-[9px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
              isCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isCompleted ? 'Done' : 'Pending'}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
