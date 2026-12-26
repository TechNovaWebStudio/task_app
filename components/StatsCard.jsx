'use client';

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';

const colorConfig = {
  purple: { iconBg: 'bg-purple-50 text-purple-600 border-purple-100', bar: 'from-purple-600 to-indigo-600' },
  green: { iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100', bar: 'from-emerald-500 to-teal-500' },
  orange: { iconBg: 'bg-amber-50 text-amber-600 border-amber-100', bar: 'from-amber-400 to-orange-500' },
  red: { iconBg: 'bg-red-50 text-red-600 border-red-100', bar: 'from-red-500 to-rose-500' },
  blue: { iconBg: 'bg-sky-50 text-sky-600 border-sky-100', bar: 'from-sky-500 to-indigo-500' },
};

export default function StatsCard({ title, value, icon: Icon, color = 'purple', subtitle, trend, trendValue, trendLabel }) {
  const cfg = colorConfig[color] || colorConfig.purple;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/75 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)] transition-shadow min-w-0"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wide truncate">
            {title}
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight mt-1.5 tabular-nums">
            {value}
          </h3>
          {subtitle && (
            <p className="text-[11px] text-gray-400 font-medium mt-1 truncate">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${cfg.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {trendValue !== undefined && (
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
              trend === 'up' ? 'text-emerald-700 bg-emerald-50' : 'text-red-700 bg-red-50'
            }`}
          >
            {trend === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {trendValue}
          </span>
          {trendLabel && <span className="text-[11px] text-gray-400 font-medium">{trendLabel}</span>}
        </div>
      )}
    </motion.div>
  );
}
