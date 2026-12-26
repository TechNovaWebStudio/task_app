/**
 * Client-side CSV and JSON download helpers for real database exports.
 */

const csvEscape = (value) => {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
};

const triggerDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const exportTasksToCSV = (tasks = [], filename = 'tasks-report.csv') => {
  const headers = ['Title', 'Date', 'Time', 'Category', 'Priority', 'Status', 'Tags', 'Linked Goal', 'Description'];
  const rows = tasks.map((t) => [
    csvEscape(t.title),
    csvEscape(t.date),
    csvEscape(t.time || ''),
    csvEscape(t.category || ''),
    csvEscape(t.priority || 'medium'),
    csvEscape(t.status === 'completed' ? 'Completed' : 'Pending'),
    csvEscape(Array.isArray(t.tags) ? t.tags.join('; ') : ''),
    csvEscape(typeof t.goalId === 'object' && t.goalId ? t.goalId.title : ''),
    csvEscape(t.description || ''),
  ].join(','));

  const content = [headers.join(','), ...rows].join('\n');
  triggerDownload(new Blob([content], { type: 'text/csv;charset=utf-8;' }), filename);
};

export const exportGoalsToCSV = (goals = [], filename = 'year-goals.csv') => {
  const headers = ['Title', 'Year', 'Category', 'Priority', 'Status', 'Progress (%)', 'Start Date', 'Target Date', 'Auto Progress', 'Linked Tasks', 'Description'];
  const rows = goals.map((g) => [
    csvEscape(g.title),
    csvEscape(g.year),
    csvEscape(g.category || ''),
    csvEscape(g.priority || 'medium'),
    csvEscape(g.status),
    csvEscape(g.progress ?? 0),
    csvEscape(g.startDate || ''),
    csvEscape(g.targetDate || ''),
    csvEscape(g.autoProgress ? 'Yes' : 'No'),
    csvEscape(g.linkedTaskStats ? `${g.linkedTaskStats.completed}/${g.linkedTaskStats.total}` : '0/0'),
    csvEscape(g.description || ''),
  ].join(','));

  const content = [headers.join(','), ...rows].join('\n');
  triggerDownload(new Blob([content], { type: 'text/csv;charset=utf-8;' }), filename);
};

export const exportDataToJSON = (payload, filename = 'todoapp-backup.json') => {
  const content = JSON.stringify(payload, null, 2);
  triggerDownload(new Blob([content], { type: 'application/json;charset=utf-8;' }), filename);
};
