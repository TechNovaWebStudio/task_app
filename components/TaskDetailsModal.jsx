'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Clock, Tag, CheckCircle2, Edit3, FileText, Target, Flag, StickyNote } from 'lucide-react';
import { isToday, isFutureDate } from '@/utils/dateUtils';
import { getPriorityMeta } from '@/utils/goalUtils';

export default function TaskDetailsModal({ isOpen, onClose, task, onEdit, onComplete }) {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen || !task) return null;

  const taskDateStr = task.date || (task.dates && task.dates[0]?.date) || '';
  const isCompleted = task.status === 'completed';
  const isFuture = taskDateStr ? isFutureDate(taskDateStr) : false;

  let displayDate = 'No date';
  if (taskDateStr) {
    const [y, m, d] = taskDateStr.split('-');
    const dateObj = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
    displayDate = isToday(taskDateStr)
      ? 'Today'
      : dateObj.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  const occurrenceTime = task.time || task.dueTime || '';
  const priorityMeta = getPriorityMeta(task.priority);
  const linkedGoal = typeof task.goalId === 'object' && task.goalId ? task.goalId : null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.98 }}
          transition={{ type: 'spring', damping: 28, stiffness: 260 }}
          className="bg-white w-full sm:max-w-2xl z-10 shadow-2xl overflow-hidden max-h-[92vh] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl"
        >
          {/* Header */}
          <div className="flex justify-between items-start gap-3 p-5 sm:p-6 border-b border-gray-100 bg-purple-50/40">
            <div className="flex-1 min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight break-words">{task.title}</h2>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  isCompleted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {isCompleted ? 'Completed' : 'Pending'}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                  {task.category || 'Personal'}
                </span>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${priorityMeta.badgeClass}`}>
                  <Flag className="w-3 h-3" /> {priorityMeta.label}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 bg-white hover:bg-gray-50 rounded-xl text-gray-500 border border-gray-200 flex-shrink-0"
              aria-label="Close details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
            {linkedGoal && (
              <Link
                href={`/goals/${linkedGoal._id}`}
                onClick={onClose}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 hover:bg-indigo-100/70 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center flex-shrink-0">
                    <Target className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-indigo-500">Linked Year Goal ({linkedGoal.year})</p>
                    <p className="text-sm font-bold text-indigo-900 truncate">{linkedGoal.title}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-indigo-700 tabular-nums flex-shrink-0">
                  {linkedGoal.progress ?? 0}%
                </span>
              </Link>
            )}

            {task.description && (
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-purple-600" /> Description
                </h3>
                <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  {task.description}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {taskDateStr && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">Scheduled Date</p>
                    <p className="font-semibold text-gray-900 text-sm truncate">{displayDate}</p>
                  </div>
                </div>
              )}

              {occurrenceTime && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">Scheduled Time</p>
                    <p className="font-semibold text-gray-900 text-sm tabular-nums">{occurrenceTime}</p>
                  </div>
                </div>
              )}
            </div>

            {task.notes && (
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                  <StickyNote className="w-3.5 h-3.5 text-purple-600" /> Notes
                </h3>
                <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  {task.notes}
                </p>
              </div>
            )}

            {task.tags?.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-purple-600" /> Tags
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {task.tags.map((tag, i) => (
                    <span key={i} className="px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-100 rounded-lg text-xs font-semibold">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-100 bg-gray-50/70 flex gap-3 pb-safe">
            <button
              type="button"
              onClick={() => { onClose(); onEdit?.(task); }}
              className="flex-1 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-50 flex items-center justify-center gap-2 transition-colors"
            >
              <Edit3 className="w-4 h-4" /> Edit Task
            </button>
            <button
              type="button"
              onClick={() => { if (!isFuture) { onComplete?.(task._id, !isCompleted); onClose(); } }}
              disabled={isFuture}
              className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all shadow-sm ${
                isFuture
                  ? 'bg-gray-300 cursor-not-allowed'
                  : isCompleted
                  ? 'bg-gray-700 hover:bg-gray-800'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
              title={isFuture ? 'Future tasks cannot be completed before their date' : ''}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isCompleted ? 'Mark Pending' : 'Mark Complete'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
