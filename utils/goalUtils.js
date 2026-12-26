export const DEFAULT_GOAL_CATEGORIES = [
  'Personal Development',
  'Career',
  'Education',
  'Business',
  'Financial',
  'Health & Fitness',
  'Technology',
  'Travel',
  'Other',
];

export const GOAL_STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200', dotClass: 'bg-slate-400', color: '#94A3B8' },
  { value: 'in_progress', label: 'In Progress', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200', dotClass: 'bg-sky-500', color: '#0EA5E9' },
  { value: 'completed', label: 'Completed', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', dotClass: 'bg-emerald-500', color: '#10B981' },
];

export const PRIORITY_OPTIONS = [
  { value: 'high', label: 'High', badgeClass: 'bg-red-50 text-red-700 border-red-200', dotClass: 'bg-red-500' },
  { value: 'medium', label: 'Medium', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200', dotClass: 'bg-amber-500' },
  { value: 'low', label: 'Low', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', dotClass: 'bg-emerald-500' },
];

export const getGoalStatusMeta = (status) => {
  return GOAL_STATUS_OPTIONS.find((s) => s.value === status) || GOAL_STATUS_OPTIONS[0];
};

export const getPriorityMeta = (priority) => {
  return PRIORITY_OPTIONS.find((p) => p.value === priority) || PRIORITY_OPTIONS[1];
};

export const deriveStatusFromProgress = (progress) => {
  const num = Number(progress) || 0;
  if (num <= 0) return 'not_started';
  if (num >= 100) return 'completed';
  return 'in_progress';
};

export const formatGoalDate = (dateStr) => {
  if (!dateStr) return 'Not set';
  const parts = String(dateStr).split('T')[0].split('-');
  if (parts.length !== 3) return String(dateStr);
  const dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  if (Number.isNaN(dt.getTime())) return String(dateStr);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export const getCategoryAccent = (category) => {
  const palette = {
    'Personal Development': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', hex: '#8B16F9' },
    Career: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', hex: '#5635F5' },
    Education: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', hex: '#3B82F6' },
    Business: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200', hex: '#7C3AED' },
    Financial: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', hex: '#10B981' },
    'Health & Fitness': { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', hex: '#F43F5E' },
    Technology: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', hex: '#06B6D4' },
    Travel: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', hex: '#F59E0B' },
    Other: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200', hex: '#64748B' },
  };
  return palette[category] || palette.Other;
};
