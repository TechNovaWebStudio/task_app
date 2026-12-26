'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { taskApi } from '@/services/taskApi';
import { Tag, Search, Hash, Layers, Star } from 'lucide-react';
import StatsCard from '@/components/StatsCard';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';

const TAG_COLORS = [
  { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', bar: 'bg-purple-500' },
  { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', bar: 'bg-blue-500' },
  { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', bar: 'bg-emerald-500' },
  { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', bar: 'bg-amber-500' },
  { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', bar: 'bg-rose-500' },
  { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', bar: 'bg-cyan-500' },
  { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', bar: 'bg-indigo-500' },
  { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', bar: 'bg-teal-500' },
];

export default function TagsPage() {
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tags, setTags] = useState([]);

  useEffect(() => {
    const fetchAllTags = async () => {
      try {
        setLoading(true);
        const firstRes = await taskApi.getTasks({ limit: 100, page: 1 });
        let allTasks = firstRes.data?.data || [];
        const totalPages = Math.min(firstRes.data?.meta?.totalPages || 1, 10);

        if (totalPages > 1) {
          const rest = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              taskApi.getTasks({ limit: 100, page: i + 2 })
            )
          );
          allTasks = [...allTasks, ...rest.flatMap((r) => r.data?.data || [])];
        }

        const tagMap = new Map();
        allTasks.forEach((task) => {
          if (Array.isArray(task.tags)) {
            task.tags.forEach((tag) => {
              const name = String(tag || '').trim();
              if (!name) return;
              const key = name.toLowerCase();
              if (!tagMap.has(key)) {
                tagMap.set(key, { name, count: 1, tasks: [task.title] });
              } else {
                const entry = tagMap.get(key);
                entry.count += 1;
                if (entry.tasks.length < 3 && !entry.tasks.includes(task.title)) {
                  entry.tasks.push(task.title);
                }
              }
            });
          }
        });

        setTags(Array.from(tagMap.values()).sort((a, b) => b.count - a.count));
      } catch {
        // Silently degrade to empty list
      } finally {
        setLoading(false);
      }
    };
    fetchAllTags();
  }, []);

  const filteredTags = useMemo(() => {
    if (!search.trim()) return tags;
    const q = search.toLowerCase();
    return tags.filter((t) => t.name.toLowerCase().includes(q));
  }, [tags, search]);

  const totalTagRefs = tags.reduce((sum, t) => sum + t.count, 0);
  const mostUsedTag = tags.length > 0 ? tags[0] : null;

  if (loading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto space-y-5">
        <LoadingSkeleton type="stats" />
        <LoadingSkeleton type="cards" />
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-7xl mx-auto space-y-5 w-full min-w-0">
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full" />
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Tags</h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 ml-3.5">Explore all tags across your tasks.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tags..."
              className="pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/25 w-full"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatsCard title="Total Tags" value={tags.length} icon={Hash} color="purple" />
        <StatsCard title="Total References" value={totalTagRefs} icon={Layers} color="blue" />
        <StatsCard title="Most Used" value={mostUsedTag ? `#${mostUsedTag.name}` : '—'} icon={Star} color="orange" />
      </div>

      {filteredTags.length === 0 ? (
        <EmptyState
          icon={Tag}
          title={search ? 'No matching tags' : 'No tags yet'}
          description={search ? 'Try a different search query.' : 'Add tags when creating or editing tasks to group related work.'}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTags.map((tag, idx) => {
            const color = TAG_COLORS[idx % TAG_COLORS.length];
            const maxCount = tags[0]?.count || 1;
            const barWidth = Math.round((tag.count / maxCount) * 100);

            return (
              <Link
                key={tag.name}
                href={`/tasks?tags=${encodeURIComponent(tag.name)}`}
                className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-purple-200 hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)] transition-all p-4 space-y-3 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${color.bg} ${color.text} ${color.border} truncate max-w-[70%]`}>
                    <Hash className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{tag.name}</span>
                  </span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums flex-shrink-0 ${color.bg} ${color.text}`}>
                    {tag.count}
                  </span>
                </div>
                <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${color.bar}`} style={{ width: `${barWidth}%` }} />
                </div>
                <div className="space-y-1">
                  {tag.tasks.map((title, i) => (
                    <p key={i} className="text-xs text-gray-500 truncate">• {title}</p>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
