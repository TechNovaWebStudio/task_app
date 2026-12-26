'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { profileApi } from '@/services/profileApi';
import { activityApi } from '@/services/activityApi';
import { Mail, Calendar, Clock, CheckCircle, Target, Lock, X } from 'lucide-react';
import { motion } from 'framer-motion';
import GoalProgressBar from '@/components/goals/GoalProgressBar';
import LoadingSkeleton from '@/components/LoadingSkeleton';

export default function ProfilePage() {
  const { updateAdminState } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');

  const { register: registerProfile, handleSubmit: handleProfileSubmit, reset: resetProfile, formState: { errors: profileErrors } } = useForm();
  const { register: registerPassword, handleSubmit: handlePasswordSubmit, reset: resetPassword, formState: { errors: passwordErrors }, watch } = useForm();
  const newPassword = watch('newPassword');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [profileRes, actRes] = await Promise.all([
          profileApi.getProfile(),
          activityApi.getActivity({ limit: 10 }),
        ]);

        if (profileRes.data?.data) {
          setProfile(profileRes.data.data.admin);
          setStats(profileRes.data.data.stats);
          resetProfile({
            name: profileRes.data.data.admin.name,
            email: profileRes.data.data.admin.email,
            avatar: profileRes.data.data.admin.avatar || '',
          });
        }
        setRecentActivity(actRes.data?.data || []);
      } catch {
        toast.error('Failed to load profile data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [resetProfile]);

  const onProfileSubmit = async (data) => {
    try {
      const res = await profileApi.updateProfile(data);
      const updatedAdmin = res.data?.data || { ...profile, ...data };
      setProfile(updatedAdmin);
      updateAdminState(updatedAdmin);
      setEditMode(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    }
  };

  const onPasswordSubmit = async (data) => {
    try {
      await profileApi.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      setShowPasswordModal(false);
      resetPassword();
      toast.success('Password changed successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    }
  };

  if (loading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
        <LoadingSkeleton type="page" />
      </div>
    );
  }

  if (!profile) return null;

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const completionRate = stats?.completionRate ?? 0;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-6xl mx-auto space-y-5 w-full min-w-0">
      <div className="flex items-center gap-2.5">
        <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full" />
        <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">My Profile</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Card */}
        <div className="lg:col-span-4 bg-white rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] border border-gray-200/80 overflow-hidden">
          <div className="h-24 bg-gradient-to-br from-purple-600 via-indigo-600 to-purple-800" />
          <div className="px-5 pb-5">
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-full ring-4 ring-white shadow-md bg-purple-100 flex items-center justify-center text-2xl font-extrabold text-purple-700 -mt-10 overflow-hidden">
                {profile.avatar ? (
                  <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
                ) : (
                  profile.name?.charAt(0)?.toUpperCase() || 'U'
                )}
              </div>
            </div>

            <div className="text-center mt-3">
              <h2 className="text-lg font-bold text-gray-900 truncate">{profile.name}</h2>
              <span className="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-100 capitalize">
                {profile.role || 'User'}
              </span>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-gray-100 pt-4 text-xs sm:text-sm text-gray-600">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-purple-500 flex-shrink-0" />
                <span className="truncate">{profile.email}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-purple-500 flex-shrink-0" />
                <span>Joined {formatDate(profile.createdAt)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-purple-500 flex-shrink-0" />
                <span>Last login: {profile.lastLogin ? new Date(profile.lastLogin).toLocaleDateString() : 'Unknown'}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => { setActiveTab('personal'); setEditMode(true); }}
              className="mt-5 w-full py-2.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:opacity-95 text-sm font-semibold shadow-sm"
            >
              Edit Profile
            </button>
          </div>
        </div>

        {/* Right Tabs Panel */}
        <div className="lg:col-span-8 bg-white rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] border border-gray-200/80 overflow-hidden min-w-0">
          <div className="flex border-b border-gray-200 overflow-x-auto scroll-x">
            {[
              { id: 'personal', label: 'Personal Info' },
              { id: 'summary', label: 'Summary' },
              { id: 'activity', label: 'Recent Activity' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 whitespace-nowrap py-3.5 px-4 text-xs sm:text-sm font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'text-purple-700 border-b-2 border-purple-600 bg-purple-50/40'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5 sm:p-6">
            {activeTab === 'personal' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-bold text-gray-900">Account Details</h3>
                  {!editMode && (
                    <button type="button" onClick={() => setEditMode(true)} className="text-xs font-semibold text-purple-600 hover:underline">
                      Edit
                    </button>
                  )}
                </div>

                {editMode ? (
                  <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Email</label>
                        <input
                          type="email"
                          {...registerProfile('email', { required: 'Email is required', pattern: { value: /^\S+@\S+$/i, message: 'Invalid email' } })}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                        />
                        {profileErrors.email && <p className="mt-1 text-xs text-red-600">{profileErrors.email.message}</p>}
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">Avatar URL (optional)</label>
                        <input
                          type="text"
                          {...registerProfile('avatar')}
                          placeholder="https://example.com/avatar.jpg"
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditMode(false);
                          resetProfile({ name: profile.name, email: profile.email, avatar: profile.avatar || '' });
                        }}
                        className="px-4 py-2 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 text-xs sm:text-sm font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-[11px] text-gray-400 font-semibold uppercase">Full Name</p>
                      <p className="text-sm font-semibold text-gray-900 mt-1">{profile.name}</p>
                    </div>
                    <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-[11px] text-gray-400 font-semibold uppercase">Email</p>
                      <p className="text-sm font-semibold text-gray-900 mt-1 break-all">{profile.email}</p>
                    </div>
                    <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-[11px] text-gray-400 font-semibold uppercase">Role</p>
                      <p className="text-sm font-semibold text-gray-900 mt-1 capitalize">{profile.role || 'User'}</p>
                    </div>
                    <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-[11px] text-gray-400 font-semibold uppercase">Status</p>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 mt-1">
                        Active
                      </span>
                    </div>
                  </div>
                )}

                <div className="pt-5 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-purple-600" /> Password & Security
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">Update your password periodically to protect your account.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(true)}
                    className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 text-xs sm:text-sm font-semibold w-fit"
                  >
                    Change Password
                  </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'summary' && stats && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 bg-purple-50 rounded-xl border border-purple-100 text-center">
                    <CheckCircle className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                    <p className="text-2xl font-extrabold text-purple-700 tabular-nums">{stats.totalTasks || 0}</p>
                    <p className="text-[10px] font-bold text-purple-600 uppercase">Total Tasks</p>
                  </div>
                  <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-100 text-center">
                    <CheckCircle className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                    <p className="text-2xl font-extrabold text-emerald-700 tabular-nums">{stats.completedTasks || 0}</p>
                    <p className="text-[10px] font-bold text-emerald-600 uppercase">Completed</p>
                  </div>
                  <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-100 text-center">
                    <Clock className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                    <p className="text-2xl font-extrabold text-amber-700 tabular-nums">{stats.pendingTasks || 0}</p>
                    <p className="text-[10px] font-bold text-amber-600 uppercase">Pending</p>
                  </div>
                  <Link href="/goals" className="p-3.5 bg-indigo-50 rounded-xl border border-indigo-100 text-center hover:bg-indigo-100/70 transition-colors">
                    <Target className="w-5 h-5 text-indigo-600 mx-auto mb-1" />
                    <p className="text-2xl font-extrabold text-indigo-700 tabular-nums">{stats.completedGoals || 0}/{stats.totalGoals || 0}</p>
                    <p className="text-[10px] font-bold text-indigo-600 uppercase">{stats.currentYear} Goals</p>
                  </Link>
                </div>
                <GoalProgressBar progress={completionRate} status={completionRate === 100 && stats.totalTasks > 0 ? 'completed' : 'in_progress'} height="h-2.5" showLabel />
              </motion.div>
            )}

            {activeTab === 'activity' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                {recentActivity.length > 0 ? (
                  recentActivity.map((act) => (
                    <div key={act._id} className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <p className="text-xs sm:text-sm text-gray-800">{act.description}</p>
                      <span className="text-[10px] text-gray-400 mt-1 block">{new Date(act.createdAt).toLocaleString()}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-500 text-center py-8">No recent activity found.</p>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-purple-600 to-indigo-600">
              <h3 className="text-base font-bold text-white">Change Password</h3>
              <button type="button" onClick={() => setShowPasswordModal(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Current Password</label>
                <input
                  type="password"
                  {...registerPassword('currentPassword', { required: 'Current password is required' })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                />
                {passwordErrors.currentPassword && <p className="mt-1 text-xs text-red-600">{passwordErrors.currentPassword.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">New Password</label>
                <input
                  type="password"
                  {...registerPassword('newPassword', { required: 'Required', minLength: { value: 6, message: 'At least 6 characters' } })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                />
                {passwordErrors.newPassword && <p className="mt-1 text-xs text-red-600">{passwordErrors.newPassword.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Confirm Password</label>
                <input
                  type="password"
                  {...registerPassword('confirmPassword', { required: 'Required', validate: (v) => v === newPassword || 'Passwords do not match' })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/25 outline-none"
                />
                {passwordErrors.confirmPassword && <p className="mt-1 text-xs text-red-600">{passwordErrors.confirmPassword.message}</p>}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowPasswordModal(false)} className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold">
                  Update Password
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
