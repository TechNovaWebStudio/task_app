'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, CheckSquare, Target, Calendar, BarChart3, Tag, Tags,
  User, Settings, LogOut, X, Bell, Activity, ChevronLeft, ChevronRight, Clock
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { notificationApi } from '@/services/notificationApi';
import toast from 'react-hot-toast';

const navGroups = [
  {
    label: 'Workspace',
    items: [
      { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/tasks', icon: CheckSquare, label: 'Tasks' },
      { href: '/goals', icon: Target, label: 'Year Goals' },
      { href: '/calendar', icon: Calendar, label: 'Calendar' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { href: '/reports', icon: BarChart3, label: 'Reports' },
      { href: '/history', icon: Clock, label: 'History' },
      { href: '/categories', icon: Tag, label: 'Categories' },
      { href: '/tags', icon: Tags, label: 'Tags' },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/notifications', icon: Bell, label: 'Notifications' },
      { href: '/activity', icon: Activity, label: 'Activity Log' },
      { href: '/profile', icon: User, label: 'Profile' },
      { href: '/settings', icon: Settings, label: 'Settings' },
    ],
  },
];

function SidebarBody({ pathname, admin, unreadCount, isCollapsed, onClose, onLogout, onToggleCollapse, isMobileDrawer }) {
  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Brand header */}
      <div
        className={`flex items-center h-16 ${
          isCollapsed && !isMobileDrawer ? 'justify-center px-2' : 'justify-between px-4'
        } border-b border-gray-100 flex-shrink-0`}
      >
        <Link href="/dashboard" onClick={isMobileDrawer ? onClose : undefined} className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-sm shadow-purple-200 flex-shrink-0">
            <CheckSquare className="w-4 h-4 text-white" />
          </div>
          {(!isCollapsed || isMobileDrawer) && (
            <div className="min-w-0">
              <span className="block text-base font-extrabold bg-gradient-to-r from-purple-700 to-indigo-600 bg-clip-text text-transparent leading-tight truncate">
                TodoApp
              </span>
              <span className="block text-[10px] font-medium text-gray-400 leading-tight truncate">
                Productivity Suite
              </span>
            </div>
          )}
        </Link>

        {isMobileDrawer && (
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav
        aria-label="Main navigation"
        className={`flex-1 overflow-y-auto py-3 ${isCollapsed && !isMobileDrawer ? 'px-2 space-y-2' : 'px-3 space-y-4'}`}
      >
        {navGroups.map((group) => (
          <div key={group.label}>
            {(!isCollapsed || isMobileDrawer) && (
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const isNotification = item.href === '/notifications';

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      if (isMobileDrawer) onClose();
                    }}
                    title={isCollapsed && !isMobileDrawer ? item.label : undefined}
                    className={`flex items-center gap-3 ${
                      isCollapsed && !isMobileDrawer ? 'justify-center px-2 py-2.5' : 'px-3 py-2'
                    } rounded-xl text-sm font-medium transition-colors group relative ${
                      isActive
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm shadow-purple-200 font-semibold'
                        : 'text-gray-600 hover:bg-purple-50 hover:text-purple-700'
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      <item.icon className="w-[18px] h-[18px]" />
                      {isNotification && unreadCount > 0 && isCollapsed && !isMobileDrawer && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
                      )}
                    </div>

                    {(!isCollapsed || isMobileDrawer) && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        {isNotification && unreadCount > 0 && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ${
                              isActive ? 'bg-white/25 text-white' : 'bg-red-500 text-white'
                            }`}
                          >
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div
        className={`border-t border-gray-100 p-3 flex items-center flex-shrink-0 ${
          isCollapsed && !isMobileDrawer ? 'justify-center flex-col gap-2' : 'gap-2.5'
        }`}
      >
        <Link
          href="/profile"
          onClick={isMobileDrawer ? onClose : undefined}
          className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-sm overflow-hidden"
        >
          {admin?.avatar ? (
            <img src={admin.avatar} alt={admin.name || 'User'} className="w-full h-full object-cover" />
          ) : (
            admin?.name?.charAt(0)?.toUpperCase() || 'A'
          )}
        </Link>
        {(!isCollapsed || isMobileDrawer) && (
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-gray-800 truncate">{admin?.name || 'Admin'}</p>
            <p className="text-[10px] text-gray-400 truncate">{admin?.email || 'Administrator'}</p>
          </div>
        )}
        <button
          onClick={onLogout}
          className="p-2 rounded-xl hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
          title="Logout"
          aria-label="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Desktop collapse button */}
      {!isMobileDrawer && (
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 bg-white border border-gray-200 rounded-full items-center justify-center text-gray-500 hover:text-purple-600 hover:border-purple-200 shadow-sm z-10 transition-colors"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      )}
    </div>
  );
}

export default function Sidebar({ isOpen, onClose, isCollapsed, onToggleCollapse }) {
  const pathname = usePathname();
  const { admin, logout, isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnreadCount = async () => {
      if (!isAuthenticated) return;
      try {
        const { data } = await notificationApi.getNotifications({ unread: 'true', limit: 1 });
        setUnreadCount(data.meta?.unreadCount || 0);
      } catch {}
    };
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 45000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-gray-200/80 fixed left-0 top-0 bottom-0 z-40 transition-all duration-300 ${
          isCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <SidebarBody
          pathname={pathname}
          admin={admin}
          unreadCount={unreadCount}
          isCollapsed={isCollapsed}
          onClose={onClose}
          onLogout={handleLogout}
          onToggleCollapse={onToggleCollapse}
          isMobileDrawer={false}
        />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-slate-900/45 z-50 lg:hidden backdrop-blur-[2px]"
              onClick={onClose}
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed left-0 top-0 bottom-0 w-72 max-w-[85vw] bg-white z-50 lg:hidden shadow-2xl overflow-hidden"
            >
              <SidebarBody
                pathname={pathname}
                admin={admin}
                unreadCount={unreadCount}
                isCollapsed={false}
                onClose={onClose}
                onLogout={handleLogout}
                onToggleCollapse={onToggleCollapse}
                isMobileDrawer
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
