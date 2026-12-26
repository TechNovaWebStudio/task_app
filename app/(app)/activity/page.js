'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { formatDistanceToNow, format, isSameDay } from 'date-fns';
import {
  LogIn, LogOut, Plus, Edit3, Trash2, CheckCircle2, Archive, Tag,
  Edit, Trash, User, Lock, Settings, CheckSquare, Target,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { activityApi } from '@/services/activityApi';
import Pagination from '@/components/Pagination';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'goals', label: 'Year Goals' },
  { key: 'categories', label: 'Categories' },
  { key: 'account', label: 'Account' },
];

export default function ActivityPage() {
  const [activities, setActivities] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const fetchActivity = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await activityApi.getActivity({ filter, page, limit: 20 });
      setActivities(data?.data || []);
      const m = data?.meta || {};
      setMeta({ total: m.total || 0, page: m.page || 1, totalPages: m.totalPages || 1 });
    } catch {
      toast.error('Failed to load activity log');
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  const getActionConfig = (action) => {
    if (action?.startsWith('GOAL_')) {
      return { icon: Target, color: 'text-indigo-600', bg: 'bg-indigo-50', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    }
    switch (action) {
      case 'LOGIN':
      case 'LOGOUT':
        return { icon: action === 'LOGIN' ? LogIn : LogOut, color: 'text-sky-600', bg: 'bg-sky-50', badge: 'bg-sky-50 text-sky-700 border-sky-200' };
      case 'TASK_CREATED':
        return { icon: Plus, color: 'text-emerald-600', bg: 'bg-emerald-50', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'TASK_UPDATED':
        return { icon: Edit3, color: 'text-purple-600', bg: 'bg-purple-50', badge: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'TASK_DELETED':
      case 'BULK_DELETE':
        return { icon: Trash2, color: 'text-red-600', bg: 'bg-red-50', badge: 'bg-red-50 text-red-700 border-red-200' };
      case 'TASK_COMPLETED':
        return { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'TASK_ARCHIVED':
        return { icon: Archive, color: 'text-gray-500', bg: 'bg-gray-50', badge: 'bg-gray-50 text-gray-600 border-gray-200' };
      case 'CATEGORY_CREATED':
        return { icon: Tag, color: 'text-amber-600', bg: 'bg-amber-50', badge: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'CATEGORY_UPDATED':
        return { icon: Edit, color: 'text-amber-600', bg: 'bg-amber-50', badge: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'CATEGORY_DELETED':
        return { icon: Trash, color: 'text-amber-600', bg: 'bg-amber-50', badge: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'PROFILE_UPDATED':
        return { icon: User, color: 'text-purple-600', bg: 'bg-purple-50', badge: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'PASSWORD_CHANGED':
        return { icon: Lock, color: 'text-purple-600', bg: 'bg-purple-50', badge: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'SETTINGS_UPDATED':
        return { icon: Settings, color: 'text-gray-600', bg: 'bg-gray-50', badge: 'bg-gray-50 text-gray-700 border-gray-200' };
      case 'BULK_COMPLETE':
        return { icon: CheckSquare, color: 'text-sky-600', bg: 'bg-sky-50', badge: 'bg-sky-50 text-sky-700 border-sky-200' };
      default:
        return { icon: Tag, color: 'text-gray-500', bg: 'bg-gray-50', badge: 'bg-gray-50 text-gray-600 border-gray-200' };
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-3xl mx-auto w-full space-y-5 min-w-0">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full" />
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Activity Log</h1>
        </div>
        <p className="text-gray-500 text-xs sm:text-sm mt-1 ml-3.5">
          Complete audit timeline of your task, goal, and account actions.
        </p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto scroll-x pb-1">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => { setFilter(tab.key); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
              filter === tab.key
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-purple-50 border border-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && activities.length === 0 ? (
        <LoadingSkeleton type="list" rows={5} />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={Archive}
          title="No activity recorded"
          description="Your recent task, goal, and account updates will appear here."
        />
      ) : (
        <div className="bg-white rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] border border-gray-200/80 p-4 sm:p-6">
          <div className="space-y-4">
            {activities.map((activity, index) => {
              const prevActivity = index > 0 ? activities[index - 1] : null;
              const showDate = !prevActivity || !isSameDay(new Date(activity.createdAt), new Date(prevActivity.createdAt));
              const config = getActionConfig(activity.action);
              const Icon = config.icon;

              return (
                <React.Fragment key={activity._id}>
                  {showDate && (
                    <div className="pt-2 first:pt-0">
                      <span className="inline-block text-[10px] font-bold text-purple-700 uppercase tracking-wider bg-purple-50 py-1 px-2.5 rounded-full border border-purple-100">
                        {format(new Date(activity.createdAt), 'MMM d, yyyy')}
                      </span>
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-xl border border-gray-100 flex items-center justify-center flex-shrink-0 ${config.bg}`}>
                      <Icon className={`w-4 h-4 ${config.color}`} />
                    </div>
                    <div className="flex-1 min-w-0 bg-gray-50/70 rounded-xl border border-gray-100 p-3">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 mb-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border w-fit ${config.badge}`}>
                          {activity.action.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-800 break-words">{activity.description}</p>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          {meta.totalPages > 1 && (
            <div className="mt-4">
              <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
