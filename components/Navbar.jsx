'use client';

import { useState, useEffect, useRef } from 'react';
import { Menu, Search, Plus, Bell, LogOut, User, Settings, Clock, Target } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { notificationApi } from '@/services/notificationApi';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

export default function Navbar({ onMenuClick, onAddTask, isCollapsed = false }) {
  const { admin, logout } = useAuth();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const userMenuRef = useRef(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }));
    };
    updateTime();
    const timer = setInterval(updateTime, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const { data } = await notificationApi.getNotifications({ unread: 'true', limit: 1 });
        setUnreadCount(data.meta?.unreadCount || 0);
      } catch {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 45000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/tasks?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/tasks');
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
  };

  return (
    <header
      className={`h-16 bg-white/95 backdrop-blur-sm border-b border-gray-200/80 flex items-center justify-between px-3 sm:px-5 lg:px-6 fixed top-0 right-0 left-0 lg:left-auto z-30 transition-all duration-300 ${
        isCollapsed ? 'lg:w-[calc(100%-4rem)]' : 'lg:w-[calc(100%-16rem)]'
      }`}
    >
      {/* Left: Hamburger + Mobile Logo + Search */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl hover:bg-gray-100 text-gray-600 transition-colors flex-shrink-0"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link href="/dashboard" className="lg:hidden flex items-center gap-2 flex-shrink-0 min-w-0">
          <div className="w-7 h-7 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
            <span className="text-white font-bold text-xs">T</span>
          </div>
          <span className="font-bold text-sm sm:text-base text-gray-900 truncate">TodoApp</span>
        </Link>

        <form onSubmit={handleSearchSubmit} className="relative hidden sm:flex items-center max-w-sm w-full ml-1">
          <Search className="absolute left-3 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks... (Enter)"
            className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 focus:bg-white transition-all"
          />
        </form>
      </div>

      {/* Right: Clock + Add Task + Notifications + Profile */}
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
        {currentTime && (
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-50 border border-gray-200/80 rounded-xl text-gray-600">
            <Clock className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
            <span className="text-xs font-semibold tracking-wide tabular-nums">{currentTime}</span>
          </div>
        )}

        {onAddTask && (
          <button
            onClick={onAddTask}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 shadow-sm shadow-purple-200 transition-all active:scale-[0.98]"
            aria-label="Add Task"
          >
            <Plus className="w-4 h-4 flex-shrink-0" />
            <span className="hidden sm:inline">Add Task</span>
          </button>
        )}

        <Link
          href="/notifications"
          className="relative p-2 rounded-xl hover:bg-gray-100 text-gray-600 transition-colors flex items-center justify-center"
          aria-label="Notifications"
        >
          <Bell className="w-[18px] h-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu((v) => !v)}
            className="flex items-center gap-2 p-1 rounded-xl hover:bg-gray-100 transition-colors"
            aria-label="User menu"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-sm overflow-hidden">
              {admin?.avatar ? (
                <img src={admin.avatar} alt={admin.name || 'User'} className="w-full h-full object-cover" />
              ) : (
                admin?.name?.charAt(0)?.toUpperCase() || 'A'
              )}
            </div>
          </button>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-12 w-56 bg-white rounded-2xl shadow-xl border border-gray-200/80 overflow-hidden z-50"
              >
                <div className="p-3 border-b border-gray-100 bg-purple-50/60">
                  <p className="font-semibold text-gray-900 text-sm truncate">{admin?.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">{admin?.email}</p>
                </div>
                <div className="p-1.5 space-y-0.5">
                  <Link
                    href="/goals"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
                  >
                    <Target className="w-4 h-4" /> Year Goals
                  </Link>
                  <Link
                    href="/profile"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
                  >
                    <User className="w-4 h-4" /> Profile
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </Link>
                  <div className="border-t border-gray-100 mt-1 pt-1">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
