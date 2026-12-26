'use client';

import { Search, X, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_GOAL_CATEGORIES, GOAL_STATUS_OPTIONS, PRIORITY_OPTIONS } from '@/utils/goalUtils';

const SCOPE_TABS = [
  { key: 'current', label: 'Current Year' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'previous', label: 'Previous' },
  { key: 'all', label: 'All Goals' },
];

export default function GoalFilters({
  scope,
  onScopeChange,
  selectedYear,
  onYearChange,
  availableYears = [],
  filters,
  onFilterChange,
  search,
  onSearchChange,
  onReset,
  categories = DEFAULT_GOAL_CATEGORIES,
}) {
  const activeCount = [filters.status, filters.category, filters.priority].filter(Boolean).length + (search ? 1 : 0);

  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 space-y-3.5">
      {/* Scope tabs + year switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scroll-x pb-0.5">
          {SCOPE_TABS.map((tab) => {
            const active = scope === tab.key && (!selectedYear || selectedYear === 'auto');
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onScopeChange(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                  active
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                    : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <label htmlFor="goal-year-select" className="text-xs font-semibold text-gray-500 whitespace-nowrap">
            Year:
          </label>
          <select
            id="goal-year-select"
            value={selectedYear}
            onChange={(e) => onYearChange(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 cursor-pointer"
          >
            <option value="auto">By Tab</option>
            {availableYears.map((yr) => (
              <option key={yr} value={String(yr)}>{yr}</option>
            ))}
            <option value="all">All Years</option>
          </select>
        </div>
      </div>

      {/* Search & dropdown filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-3 border-t border-gray-100">
        <div className="relative sm:col-span-2 lg:col-span-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search goals by title, notes..."
            className="w-full pl-9 pr-8 py-2 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="lg:col-span-3">
          <select
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm bg-white text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 cursor-pointer"
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            {GOAL_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <select
            value={filters.category}
            onChange={(e) => onFilterChange('category', e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm bg-white text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 cursor-pointer"
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-2 flex gap-2">
          <select
            value={filters.priority}
            onChange={(e) => onFilterChange('priority', e.target.value)}
            className="flex-1 min-w-0 px-3 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm bg-white text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-400 cursor-pointer"
            aria-label="Filter by priority"
          >
            <option value="">Priority</option>
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="px-2.5 py-2 rounded-xl border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 text-xs font-semibold flex items-center gap-1 flex-shrink-0 transition-colors"
              title="Clear filters"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {activeCount > 0 && (
        <div className="flex items-center gap-1.5 text-[11px] text-purple-700 font-medium">
          <SlidersHorizontal className="w-3 h-3" />
          <span>{activeCount} active filter{activeCount !== 1 ? 's' : ''}</span>
        </div>
      )}
    </div>
  );
}
