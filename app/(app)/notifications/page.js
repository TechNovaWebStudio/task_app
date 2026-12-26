'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { CheckSquare, CheckCircle2, AlertTriangle, Clock, Bell, Trash2, Check, Target } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { notificationApi } from '@/services/notificationApi';
import Pagination from '@/components/Pagination';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1, unreadCount: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('all');

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (filter === 'unread') params.unread = 'true';
      const { data } = await notificationApi.getNotifications(params);
      setNotifications(data.data || []);
      const m = data.meta || {};
      setMeta({
        total: m.total || 0,
        page: m.page || 1,
        totalPages: m.totalPages || 1,
        unreadCount: m.unreadCount || 0,
      });
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      setMeta((prev) => ({ ...prev, unreadCount: Math.max(0, prev.unreadCount - 1) }));
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      toast.success('Notification deleted');
    } catch {
      toast.error('Failed to delete notification');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      toast.success('All notifications marked as read');
      fetchNotifications();
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'task': return <CheckSquare className="w-4 h-4 text-purple-600" />;
      case 'goal': return <Target className="w-4 h-4 text-indigo-600" />;
      case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case 'reminder': return <Clock className="w-4 h-4 text-sky-600" />;
      default: return <Bell className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-4xl mx-auto w-full space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full" />
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Notifications</h1>
          {meta.unreadCount > 0 && (
            <span className="bg-purple-600 text-white py-0.5 px-2.5 rounded-full text-[11px] font-bold tabular-nums">
              {meta.unreadCount} unread
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-gray-100 p-1 rounded-xl flex gap-1">
            {['all', 'unread'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => { setFilter(tab); setPage(1); }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                  filter === tab ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          {meta.unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-xs text-purple-700 hover:bg-purple-50 font-semibold px-3 py-2 border border-purple-200 rounded-xl transition-colors"
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      {loading && notifications.length === 0 ? (
        <LoadingSkeleton type="list" rows={5} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description={filter === 'unread' ? 'You have no unread notifications.' : 'Updates about your tasks and goals will appear here.'}
        />
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {notifications.map((notif) => (
              <motion.div
                key={notif._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className={`flex gap-3.5 p-4 rounded-2xl border transition-colors ${
                  notif.read
                    ? 'bg-white border-gray-200/80'
                    : 'bg-purple-50/40 border-purple-200 border-l-4 border-l-purple-600'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center flex-shrink-0">
                  {getIcon(notif.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1">
                    <h4 className={`text-sm ${notif.read ? 'font-medium text-gray-800' : 'font-bold text-gray-900'}`}>
                      {notif.title}
                    </h4>
                    <span className="text-[11px] text-gray-400 whitespace-nowrap">
                      {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1 break-words">{notif.message}</p>
                  <div className="flex items-center gap-4 mt-2.5">
                    {!notif.read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(notif._id)}
                        className="flex items-center gap-1 text-xs font-semibold text-purple-600 hover:text-purple-700"
                      >
                        <Check className="w-3.5 h-3.5" /> Mark as read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(notif._id)}
                      className="flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {meta.totalPages > 1 && (
            <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />
          )}
        </div>
      )}
    </div>
  );
}
