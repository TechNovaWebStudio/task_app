'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, CheckSquare, CheckCircle2, AlertCircle, Target, BarChart3 } from 'lucide-react';

export default function LoginPage() {
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm();

  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, authLoading, router]);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    setLoginError('');
    try {
      await login({ email: data.email, password: data.password });
      router.push('/dashboard');
    } catch (error) {
      setLoginError(error.response?.data?.message || 'Invalid email or password');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg)]">
        <div className="h-10 w-10 animate-spin rounded-full border-3 border-purple-200 border-t-purple-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-white">
      {/* Left branding panel */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-800 text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-indigo-400/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-10 mt-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-white/15 rounded-xl backdrop-blur-md border border-white/20 flex items-center justify-center">
              <CheckSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-2xl font-extrabold tracking-tight block leading-none">TodoApp</span>
              <span className="text-xs text-purple-200">Productivity Platform</span>
            </div>
          </div>

          <div className="space-y-4 max-w-md">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
              Plan your year. Master every day.
            </h1>
            <p className="text-base text-indigo-100 leading-relaxed">
              Manage multi-date tasks, schedule with precision, track annual goals, and measure real progress with live analytics.
            </p>
          </div>

          <div className="space-y-3 max-w-md">
            {[
              { icon: CheckCircle2, text: 'Multi-date task scheduling with per-date completion' },
              { icon: Target, text: 'Year Goals linked directly to daily tasks' },
              { icon: BarChart3, text: 'Daily, weekly, monthly & yearly analytics' },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-3 text-sm text-indigo-50 bg-white/10 px-4 py-3 rounded-xl border border-white/10 backdrop-blur-sm"
              >
                <item.icon className="w-5 h-5 text-purple-200 flex-shrink-0" />
                <span className="font-medium">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-indigo-200/70 relative z-10">
          © {new Date().getFullYear()} TodoApp. Built for focused execution.
        </p>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex flex-col justify-center px-5 sm:px-8 lg:px-16 py-10 bg-white min-w-0">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-sm mx-auto"
        >
          <div className="lg:hidden flex items-center gap-2.5 mb-8 justify-center">
            <div className="w-9 h-9 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
              <CheckSquare className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-extrabold text-gray-900 tracking-tight">TodoApp</span>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              Sign in to access your tasks, calendar, and year goals.
            </p>
          </div>

          <div className="mt-8">
            <AnimatePresence>
              {loginError && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  className="rounded-xl bg-red-50 p-3.5 border border-red-100 overflow-hidden"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                    <p className="text-xs sm:text-sm font-medium text-red-800">{loginError}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none ${errors.email ? 'text-red-400' : 'text-gray-400'}`} />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    {...register('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address',
                      },
                    })}
                    className={`block w-full pl-10 pr-4 py-3 text-sm rounded-xl border outline-none transition-all ${
                      errors.email
                        ? 'border-red-300 bg-red-50/40 focus:ring-2 focus:ring-red-200'
                        : 'border-gray-200 bg-gray-50/60 focus:bg-white focus:border-purple-400 focus:ring-2 focus:ring-purple-500/20'
                    }`}
                    placeholder="you@example.com"
                  />
                </div>
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none ${errors.password ? 'text-red-400' : 'text-gray-400'}`} />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 6, message: 'Password must be at least 6 characters' },
                    })}
                    className={`block w-full pl-10 pr-11 py-3 text-sm rounded-xl border outline-none transition-all ${
                      errors.password
                        ? 'border-red-300 bg-red-50/40 focus:ring-2 focus:ring-red-200'
                        : 'border-gray-200 bg-gray-50/60 focus:bg-white focus:border-purple-400 focus:ring-2 focus:ring-purple-500/20'
                    }`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center items-center py-3 px-4 rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-65 transition-all mt-2"
              >
                {isSubmitting ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-gray-500">
              Need access or a password reset? Contact your workspace administrator.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
