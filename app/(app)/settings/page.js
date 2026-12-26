'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { settingsApi } from '@/services/settingsApi';
import { profileApi } from '@/services/profileApi';
import { taskApi } from '@/services/taskApi';
import { goalApi } from '@/services/goalApi';
import { categoryApi } from '@/services/categoryApi';
import { exportDataToJSON, exportTasksToCSV, exportGoalsToCSV } from '@/utils/exportUtils';
import { User, Lock, Bell, Palette, Globe, Database, Save, CheckCircle2, Download, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import LoadingSkeleton from '@/components/LoadingSkeleton';

export default function SettingsPage() {
  const { updateAdminState } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('account');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { register: registerProfile, handleSubmit: handleProfileSubmit, reset: resetProfile, formState: { errors: profileErrors } } = useForm();
  const { register: registerPassword, handleSubmit: handlePasswordSubmit, reset: resetPassword, formState: { errors: passwordErrors }, watch } = useForm();
  const newPassword = watch('newPassword');

  const [notifSettings, setNotifSettings] = useState({
    notificationsEnabled: true,
    emailNotifications: false,
    taskReminders: true,
    weeklyReport: false,
  });

  const [appSettings, setAppSettings] = useState({
    theme: 'light',
    timezone: 'UTC',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    language: 'en',
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const [profileRes, settingsRes] = await Promise.all([
          profileApi.getProfile(),
          settingsApi.getSettings(),
        ]);

        if (profileRes.data?.data?.admin) {
          resetProfile({
            name: profileRes.data.data.admin.name,
            email: profileRes.data.data.admin.email,
          });
        }

        if (settingsRes.data?.data) {
          const s = settingsRes.data.data;
          setNotifSettings({
            notificationsEnabled: s.notificationsEnabled ?? true,
            emailNotifications: s.emailNotifications ?? false,
            taskReminders: s.taskReminders ?? true,
            weeklyReport: s.weeklyReport ?? false,
          });
          setAppSettings({
            theme: s.theme || 'light',
            timezone: s.timezone || 'UTC',
            dateFormat: s.dateFormat || 'MM/DD/YYYY',
            timeFormat: s.timeFormat || '12h',
            language: s.language || 'en',
          });
        }
      } catch {
        toast.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, [resetProfile]);

  const onProfileSubmit = async (data) => {
    try {
      setSaving(true);
      const res = await profileApi.updateProfile(data);
      if (res.data?.data) updateAdminState(res.data.data);
      toast.success('Profile updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const onPasswordSubmit = async (data) => {
    try {
      setSaving(true);
      await profileApi.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      resetPassword();
      toast.success('Password changed');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const saveSettings = async (updates) => {
    try {
      setSaving(true);
      await settingsApi.updateSettings(updates);
      toast.success('Settings saved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleNotifToggle = (key) => {
    const next = { ...notifSettings, [key]: !notifSettings[key] };
    setNotifSettings(next);
    saveSettings({ [key]: next[key] });
  };

  const handleAppSettingChange = (e) => {
    const { name, value } = e.target;
    setAppSettings((prev) => ({ ...prev, [name]: value }));
    if (name === 'theme' && typeof window !== 'undefined') {
      document.documentElement.setAttribute('data-theme', value);
      localStorage.setItem('app-theme', value);
    }
    saveSettings({ [name]: value });
  };

  const fetchAllExportData = async () => {
    const [firstTaskRes, goalsRes, catsRes] = await Promise.all([
      taskApi.getTasks({ page: 1, limit: 100 }),
      goalApi.getGoals({ limit: 100 }),
      categoryApi.getCategories(),
    ]);
    let allTasks = firstTaskRes.data?.data || [];
    const totalPages = Math.min(firstTaskRes.data?.meta?.totalPages || 1, 20);
    if (totalPages > 1) {
      const rest = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, i) => taskApi.getTasks({ page: i + 2, limit: 100 }))
      );
      allTasks = [...allTasks, ...rest.flatMap((r) => r.data?.data || [])];
    }
    return {
      tasks: allTasks,
      goals: goalsRes.data?.data || [],
      categories: catsRes.data?.data || [],
    };
  };

  const handleExportJSON = async () => {
    try {
      setExporting(true);
      const payload = await fetchAllExportData();
      exportDataToJSON({ exportedAt: new Date().toISOString(), ...payload }, 'todoapp-backup.json');
      toast.success('Full JSON backup downloaded');
    } catch {
      toast.error('Failed to export backup');
    } finally {
      setExporting(false);
    }
  };

  const handleExportTasksCSV = async () => {
    try {
      setExporting(true);
      const payload = await fetchAllExportData();
      exportTasksToCSV(payload.tasks, 'all-tasks.csv');
      toast.success('Tasks CSV downloaded');
    } catch {
      toast.error('Failed to export tasks');
    } finally {
      setExporting(false);
    }
  };

  const handleExportGoalsCSV = async () => {
    try {
      setExporting(true);
      const payload = await fetchAllExportData();
      exportGoalsToCSV(payload.goals, 'all-year-goals.csv');
      toast.success('Year goals CSV downloaded');
    } catch {
      toast.error('Failed to export goals');
    } finally {
      setExporting(false);
    }
  };

  const ToggleSwitch = ({ value, onChange }) => (
    <button
      type="button"
      onClick={onChange}
      role="switch"
      aria-checked={value}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
        value ? 'bg-purple-600' : 'bg-gray-200'
      }`}
    >
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${value ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );

  const SECTIONS = [
    { id: 'account', label: 'Profile', icon: User },
    { id: 'password', label: 'Password', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'region', label: 'Region & Time', icon: Globe },
    { id: 'data', label: 'Data Export', icon: Database },
  ];

  if (loading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-5xl mx-auto">
        <LoadingSkeleton type="page" />
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-5xl mx-auto space-y-5 w-full min-w-0">
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full" />
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Settings</h1>
            <p className="text-xs sm:text-sm text-gray-500">Manage preferences, theme, timezone, and backups.</p>
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto scroll-x pb-1">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSection(s.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                activeSection === s.id
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                  : 'bg-gray-50 text-gray-600 border border-gray-200 hover:border-purple-200 hover:text-purple-700'
              }`}
            >
              <s.icon className="w-3.5 h-3.5" />
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] border border-gray-200/80 p-5 sm:p-6">
        {activeSection === 'account' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-xl space-y-5">
            <h2 className="text-lg font-bold text-gray-900">Profile Settings</h2>
            <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Full Name</label>
                <input
                  type="text"
                  {...registerProfile('name', { required: 'Name is required' })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                />
                {profileErrors.name && <p className="mt-1 text-xs text-red-600">{profileErrors.name.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Email Address</label>
                <input
                  type="email"
                  {...registerProfile('email', { required: 'Email is required' })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                />
                {profileErrors.email && <p className="mt-1 text-xs text-red-600">{profileErrors.email.message}</p>}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </motion.div>
        )}

        {activeSection === 'password' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-xl space-y-5">
            <h2 className="text-lg font-bold text-gray-900">Change Password</h2>
            <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Current Password</label>
                <input
                  type="password"
                  {...registerPassword('currentPassword', { required: 'Required' })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                />
                {passwordErrors.currentPassword && <p className="mt-1 text-xs text-red-600">{passwordErrors.currentPassword.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">New Password</label>
                <input
                  type="password"
                  {...registerPassword('newPassword', { required: 'Required', minLength: { value: 6, message: 'Minimum 6 characters' } })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                />
                {passwordErrors.newPassword && <p className="mt-1 text-xs text-red-600">{passwordErrors.newPassword.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Confirm New Password</label>
                <input
                  type="password"
                  {...registerPassword('confirmPassword', { required: 'Required', validate: (v) => v === newPassword || 'Passwords do not match' })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                />
                {passwordErrors.confirmPassword && <p className="mt-1 text-xs text-red-600">{passwordErrors.confirmPassword.message}</p>}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </motion.div>
        )}

        {activeSection === 'notifications' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-xl space-y-3">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Notification Preferences</h2>
            <div className="flex items-center justify-between bg-gray-50 rounded-xl border border-gray-100 p-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Enable All Notifications</h3>
                <p className="text-xs text-gray-500">Master toggle for in-app alerts</p>
              </div>
              <ToggleSwitch value={notifSettings.notificationsEnabled} onChange={() => handleNotifToggle('notificationsEnabled')} />
            </div>
            <div className={`space-y-3 ${!notifSettings.notificationsEnabled ? 'opacity-50 pointer-events-none' : ''}`}>
              <div className="flex items-center justify-between bg-gray-50 rounded-xl border border-gray-100 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Task Reminders</h3>
                  <p className="text-xs text-gray-500">Notify when tasks are created or due</p>
                </div>
                <ToggleSwitch value={notifSettings.taskReminders} onChange={() => handleNotifToggle('taskReminders')} />
              </div>
              <div className="flex items-center justify-between bg-gray-50 rounded-xl border border-gray-100 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Weekly Report Digest</h3>
                  <p className="text-xs text-gray-500">Track weekly productivity preference</p>
                </div>
                <ToggleSwitch value={notifSettings.weeklyReport} onChange={() => handleNotifToggle('weeklyReport')} />
              </div>
              <div className="flex items-center justify-between bg-gray-50 rounded-xl border border-gray-100 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Email Summaries</h3>
                  <p className="text-xs text-gray-500">Save preference for email summary delivery</p>
                </div>
                <ToggleSwitch value={notifSettings.emailNotifications} onChange={() => handleNotifToggle('emailNotifications')} />
              </div>
            </div>
          </motion.div>
        )}

        {activeSection === 'appearance' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Appearance</h2>
            <p className="text-xs text-gray-500">Choose your interface theme. Changes apply immediately and save to your account.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { value: 'light', title: 'Light Mode', desc: 'Clean bright productivity canvas' },
                { value: 'dark', title: 'Dark Mode', desc: 'Low-glare dark workspace' },
              ].map((opt) => {
                const active = appSettings.theme === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex items-start justify-between cursor-pointer rounded-xl border-2 p-4 transition-all ${
                      active ? 'border-purple-600 bg-purple-50/60' : 'border-gray-200 hover:border-purple-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="theme"
                      value={opt.value}
                      checked={active}
                      onChange={handleAppSettingChange}
                      className="sr-only"
                    />
                    <div>
                      <p className="text-sm font-bold text-gray-900">{opt.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{opt.desc}</p>
                    </div>
                    {active && <CheckCircle2 className="w-5 h-5 text-purple-600 flex-shrink-0" />}
                  </label>
                );
              })}
            </div>
          </motion.div>
        )}

        {activeSection === 'region' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Region & Time</h2>
            <p className="text-xs text-gray-500">Your timezone determines how &quot;Today&quot; and task completion checks are calculated on the server.</p>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Timezone</label>
              <select
                name="timezone"
                value={appSettings.timezone}
                onChange={handleAppSettingChange}
                className="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25"
              >
                <option value="UTC">UTC</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                <option value="Europe/London">Europe/London (GMT/BST)</option>
                <option value="Europe/Paris">Europe/Paris (CET/CEST)</option>
                <option value="America/New_York">America/New_York (ET)</option>
                <option value="America/Chicago">America/Chicago (CT)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                <option value="Australia/Sydney">Australia/Sydney (AEST)</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Date Format</label>
                <select
                  name="dateFormat"
                  value={appSettings.dateFormat}
                  onChange={handleAppSettingChange}
                  className="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                >
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Time Format</label>
                <select
                  name="timeFormat"
                  value={appSettings.timeFormat}
                  onChange={handleAppSettingChange}
                  className="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                >
                  <option value="12h">12-hour (1:00 PM)</option>
                  <option value="24h">24-hour (13:00)</option>
                </select>
              </div>
            </div>
          </motion.div>
        )}

        {activeSection === 'data' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Export Your Data</h2>
            <p className="text-xs sm:text-sm text-gray-500">
              Download live snapshots of your tasks, year goals, and categories directly from MongoDB.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportTasksCSV}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 disabled:opacity-50"
              >
                {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Tasks CSV
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportGoalsCSV}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 disabled:opacity-50"
              >
                {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Goals CSV
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportJSON}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm disabled:opacity-50"
              >
                {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Full JSON
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
