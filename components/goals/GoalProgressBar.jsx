'use client';

export default function GoalProgressBar({ progress = 0, status = 'not_started', height = 'h-2', showLabel = false }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));

  const barClass =
    status === 'completed' || pct === 100
      ? 'bg-emerald-500'
      : status === 'in_progress' || pct > 0
      ? 'bg-gradient-to-r from-purple-600 to-indigo-600'
      : 'bg-slate-300';

  return (
    <div className="w-full min-w-0">
      {showLabel && (
        <div className="flex items-center justify-between mb-1.5 text-xs">
          <span className="font-medium text-gray-500">Progress</span>
          <span className={`font-bold tabular-nums ${pct === 100 ? 'text-emerald-600' : 'text-purple-700'}`}>
            {pct}%
          </span>
        </div>
      )}
      <div className={`w-full ${height} bg-gray-100 rounded-full overflow-hidden`}>
        <div
          className={`h-full rounded-full transition-all duration-500 ${barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
