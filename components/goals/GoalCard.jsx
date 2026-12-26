'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, CheckSquare, Edit2, Eye, Trash2, Sparkles, Flag } from 'lucide-react';
import GoalProgressBar from './GoalProgressBar';
import { getGoalStatusMeta, getPriorityMeta, getCategoryAccent, formatGoalDate } from '@/utils/goalUtils';

export default function GoalCard({ goal, onEdit, onDelete, onQuickProgress }) {
  if (!goal) return null;

  const statusMeta = getGoalStatusMeta(goal.status);
  const priorityMeta = getPriorityMeta(goal.priority);
  const catAccent = getCategoryAccent(goal.category);
  const taskStats = goal.linkedTaskStats || { total: 0, completed: 0, pending: 0 };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_18px_rgba(15,23,42,0.07)] hover:border-purple-200 transition-all flex flex-col overflow-hidden group min-w-0"
    >
      {/* Top accent strip */}
      <div
        className="h-1 w-full flex-shrink-0"
        style={{ backgroundColor: goal.status === 'completed' ? '#10B981' : catAccent.hex }}
      />

      <div className="p-4 sm:p-5 flex flex-col flex-1 gap-3.5 min-w-0">
        {/* Badges row */}
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${catAccent.bg} ${catAccent.text} ${catAccent.border} max-w-[160px] truncate`}>
              {goal.category || 'Other'}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-bold bg-gray-100 text-gray-600 tabular-nums">
              {goal.year}
            </span>
          </div>

          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border flex-shrink-0 ${statusMeta.badgeClass}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
            {statusMeta.label}
          </span>
        </div>

        {/* Title & Description */}
        <div className="min-w-0 flex-1">
          <Link
            href={`/goals/${goal._id}`}
            className="block text-base font-bold text-gray-900 hover:text-purple-700 transition-colors leading-snug line-clamp-2"
          >
            {goal.title}
          </Link>
          {goal.description && (
            <p className="text-xs text-gray-500 mt-1.5 line-clamp-2 leading-relaxed">
              {goal.description}
            </p>
          )}
        </div>

        {/* Progress */}
        <div className="space-y-1.5">
          <GoalProgressBar progress={goal.progress} status={goal.status} showLabel />
          <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500 flex-wrap">
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="w-3.5 h-3.5 text-purple-500 flex-shrink-0" />
              <span className="font-medium tabular-nums">
                {taskStats.completed}/{taskStats.total} task{taskStats.total !== 1 ? 's' : ''}
              </span>
            </span>

            {goal.autoProgress ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-100">
                <Sparkles className="w-2.5 h-2.5" /> Auto
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityMeta.badgeClass}`}>
                <Flag className="w-2.5 h-2.5" /> {priorityMeta.label}
              </span>
            )}
          </div>
        </div>

        {/* Target date & actions footer */}
        <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-[11px] text-gray-500 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <span className="truncate">
              {goal.targetDate ? `Target: ${formatGoalDate(goal.targetDate)}` : 'No target date'}
            </span>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            {onQuickProgress && !goal.autoProgress && goal.status !== 'completed' && (
              <button
                type="button"
                onClick={() => onQuickProgress(goal)}
                className="px-2 py-1 text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
                title="Update progress"
              >
                +10%
              </button>
            )}
            <Link
              href={`/goals/${goal._id}`}
              className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors flex items-center justify-center"
              title="View goal details"
              aria-label="View goal details"
            >
              <Eye className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => onEdit(goal)}
              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center justify-center"
              title="Edit goal"
              aria-label="Edit goal"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(goal)}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center"
              title="Delete goal"
              aria-label="Delete goal"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
