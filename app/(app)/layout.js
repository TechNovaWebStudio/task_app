'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import MobileBottomNav from '@/components/MobileBottomNav';
import TaskModal from '@/components/TaskModal';
import { categoryApi } from '@/services/categoryApi';
import { goalApi } from '@/services/goalApi';
import { settingsApi } from '@/services/settingsApi';

export default function ProtectedLayout({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [goals, setGoals] = useState([]);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [loading, isAuthenticated, router]);

  // Apply persisted theme immediately on client
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedTheme = localStorage.getItem('app-theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const loadGlobalLists = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [catRes, goalRes, settingsRes] = await Promise.allSettled([
        categoryApi.getCategories(),
        goalApi.getGoals({ limit: 100 }),
        settingsApi.getSettings(),
      ]);

      if (catRes.status === 'fulfilled') {
        setCategories(catRes.value.data?.data || []);
      }
      if (goalRes.status === 'fulfilled') {
        setGoals(goalRes.value.data?.data || []);
      }
      if (settingsRes.status === 'fulfilled') {
        const theme = settingsRes.value.data?.data?.theme || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('app-theme', theme);
      }
    } catch {
      // Load silently so main route remains usable
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadGlobalLists();
  }, [loadGlobalLists]);

  useEffect(() => {
    const refreshGoals = () => {
      if (!isAuthenticated) return;
      goalApi.getGoals({ limit: 100 })
        .then((res) => setGoals(res.data?.data || []))
        .catch(() => {});
    };
    const refreshCategories = () => {
      if (!isAuthenticated) return;
      categoryApi.getCategories()
        .then((res) => setCategories(res.data?.data || []))
        .catch(() => {});
    };
    window.addEventListener('goals-changed', refreshGoals);
    window.addEventListener('categories-changed', refreshCategories);
    return () => {
      window.removeEventListener('goals-changed', refreshGoals);
      window.removeEventListener('categories-changed', refreshCategories);
    };
  }, [isAuthenticated]);

  if (loading || !isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-3 border-purple-200 border-t-purple-600" />
          <p className="text-xs font-medium text-gray-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--bg)]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isCollapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <div
        className={`flex-1 flex flex-col min-h-screen min-w-0 w-full transition-all duration-300 ${
          collapsed ? 'lg:ml-16' : 'lg:ml-64'
        }`}
      >
        <Navbar
          onMenuClick={() => setSidebarOpen(true)}
          onAddTask={() => setIsTaskModalOpen(true)}
          isCollapsed={collapsed}
        />
        <main className="flex-1 pt-16 pb-24 lg:pb-8 w-full min-w-0 overflow-x-hidden">
          {children}
        </main>
        <MobileBottomNav />
      </div>

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSuccess={() => {
          setIsTaskModalOpen(false);
          window.dispatchEvent(new Event('tasks-changed'));
          window.dispatchEvent(new Event('goals-changed'));
        }}
        categories={categories}
        goals={goals}
      />
    </div>
  );
}
