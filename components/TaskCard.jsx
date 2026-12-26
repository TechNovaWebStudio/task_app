'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Eye, Edit2, Trash2, Calendar, Clock, CheckCircle2, Circle, Tag, GripVertical, Target, Flag,
} from 'lucide-react';
import { getTodayString, isToday, isFutureDate } from '@/utils/dateUtils';
import { getPriorityMeta } from '@/utils/goalUtils';

export default function TaskCard({
  task,
  onView,
  onEdit,
  onDelete,
  onComplete,
  showDragHandle = false,
  dragHandleProps = {},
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
      : dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    if (!isCompleted && taskDateStr < todayStr) {
      isOverdue = true;
    }
  }

  const occurrenceTime = task.time || task.dueTime || '';
  const priorityMeta = getPriorityMeta(task.priority);
  const linkedGoal = typeof task.goalId === 'object' && task.goalId ? task.goalId : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={`bg-white rounded-2xl border transition-all duration-200 relative overflow-hidden group min-w-0 ${
        selected
          ? 'border-purple-400 ring-2 ring-purple-100'
          : isCompleted
          ? 'border-gray-100 bg-gray-50/40 opacity-85'
          : isOverdue
          ? 'border-red-200 hover:border-red-300'
          : 'border-gray-200/80 hover:border-purple-200 hover:shadow-[0_4px_12px_rgba(15,23,42,0.05)]'
      }`}
    >
      {/* Status accent bar */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-1 ${
          isCompleted ? 'bg-emerald-500' : isOverdue ? 'bg-red-500' : 'bg-purple-500'
        }`}
      />

      <div className="pl-4 pr-3.5 sm:pr-4 pt-3.5 pb-3">
        {/* Top Row: Selection/Drag + Completion + Title */}
        <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
          {selectable && (
            <input
              type="checkbox"
              checked={selected}
              onChange={(e) => onSelect?.(task._id, e.target.checked)}
              className="mt-1 w-4 h-4 rounded accent-purple-600 cursor-pointer flex-shrink-0"
              aria-label={`Select ${task.title}`}
            />
          )}

          {showDragHandle && (
            <div
              {...dragHandleProps}
              className="flex-shrink-0 mt-0.5 p-1 rounded-lg text-gray-300 hover:text-purple-500 hover:bg-purple-50 cursor-grab active:cursor-grabbing transition-colors"
              title="Drag to reorder"
              style={{ touchAction: 'none' }}
            >
              <GripVertical className="w-4 h-4" />
            </div>
          )}

          <button
            type="button"
            onClick={() => !isCompletionDisabled && onComplete?.(task._id, !isCompleted)}
            disabled={isCompletionDisabled}
            className={`flex-shrink-0 mt-0.5 focus:outline-none transition-colors ${
              isCompletionDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
            }`}
            title={
              isCompletionDisabled
                ? 'Future tasks cannot be completed before their date'
                : isCompleted
                ? 'Mark as pending'
                : 'Mark as completed'
            }
            aria-label={isCompleted ? 'Mark as pending' : 'Mark as completed'}
          >
            {isCompleted ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <Circle className={`w-5 h-5 transition-colors ${isCompletionDisabled ? 'text-gray-300' : 'text-gray-300 hover:text-purple-500'}`} />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <h4 className={`text-sm font-bold leading-snug break-words ${isCompleted ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
              {task.title}
            </h4>

            {task.description && (
              <p className={`text-xs mt-1 line-clamp-2 leading-relaxed ${isCompleted ? 'text-gray-400' : 'text-gray-500'}`}>
                {task.description}
              </p>
            )}

            {/* Linked Goal + Tags */}
            {(linkedGoal || (task.tags && task.tags.length > 0)) && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {linkedGoal && (
                  <Link
                    href={`/goals/${linkedGoal._id}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 hover:bg-indigo-100 transition-colors max-w-[200px] truncate"
                    title={`Linked Goal: ${linkedGoal.title}`}
                  >
                    <Target className="w-2.5 h-2.5 flex-shrink-0" />
                    <span className="truncate">{linkedGoal.title}</span>
                  </Link>
                )}
                {task.tags?.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-100"
                  >
                    <Tag className="w-2.5 h-2.5" />
                    {tag}
                  </span>
                ))}
                {task.tags?.length > 4 && (
                  <span className="text-[10px] text-gray-400 font-semibold self-center">+{task.tags.length - 4}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Meta badges + Actions */}
        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-gray-100 flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {task.category && (
              <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 font-semibold text-[10px]">
                {task.category}
              </span>
            )}

            <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${priorityMeta.badgeClass}`}>
              <Flag className="w-2.5 h-2.5" />
              {priorityMeta.label}
            </span>

            {occurrenceTime && (
              <span className="inline-flex items-center gap-1 text-purple-700 font-semibold text-[10px] bg-purple-50 px-2 py-0.5 rounded-md tabular-nums">
                <Clock className="w-3 h-3" />
                {occurrenceTime}
              </span>
            )}

            {taskDateStr && (
              <span
                className={`inline-flex items-center gap-1 font-semibold text-[10px] px-2 py-0.5 rounded-md ${
                  isOverdue
                    ? 'text-red-600 bg-red-50'
                    : dueText === 'Today'
                    ? 'text-purple-600 bg-purple-50'
                    : 'text-gray-500 bg-gray-100'
                }`}
              >
                <Calendar className="w-3 h-3" />
                {isOverdue ? `Overdue · ${dueText}` : dueText}
              </span>
            )}
          </div>

          <div className="flex items-center gap-0.5 opacity-100 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
            {onView && (
              <button
                type="button"
                onClick={() => onView(task)}
                className="p-1.5 text-gray-400 hover:text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
                title="View details"
                aria-label="View details"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(task)}
                className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                title="Edit task"
                aria-label="Edit task"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(task._id)}
                className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                title="Delete task"
                aria-label="Delete task"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
