'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, X, Tag, CheckCircle2, FolderOpen, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '@/services/categoryApi';
import StatsCard from '@/components/StatsCard';
import GoalProgressBar from '@/components/goals/GoalProgressBar';
import DeleteModal from '@/components/DeleteModal';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import ErrorState from '@/components/ErrorState';
import EmptyState from '@/components/EmptyState';

const PRESET_COLORS = [
  '#7C3AED', '#10B981', '#F59E0B', '#EF4444', '#3B82F6',
  '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16',
];

const CATEGORY_ICONS = ['📚', '💼', '🏥', '💪', '🏠', '⭐', '🛒', '💰', '👨‍👩‍👧', '📝', '🎯', '🔔', '🌱', '✈️', '🎨'];

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ name: '', color: PRESET_COLORS[0], icon: '', description: '' });
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState(null);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      // Single aggregated query instead of 2 * N requests
      const { data } = await categoryApi.getCategories({ includeStats: 'true' });
      setCategories(data?.data || []);
    } catch {
      setError('Failed to load categories. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const openAddModal = () => {
    setEditId(null);
    setFormData({ name: '', color: PRESET_COLORS[0], icon: '', description: '' });
    setShowModal(true);
  };

  const openEditModal = (cat) => {
    setEditId(cat._id);
    setFormData({
      name: cat.name || '',
      color: cat.color || PRESET_COLORS[0],
      icon: cat.icon || '',
      description: cat.description || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Category name is required');
      return;
    }
    setSaving(true);
    try {
      if (editId) {
        await categoryApi.updateCategory(editId, formData);
        toast.success('Category updated successfully');
      } else {
        await categoryApi.createCategory(formData);
        toast.success('Category created successfully');
      }
      setShowModal(false);
      window.dispatchEvent(new Event('categories-changed'));
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await categoryApi.deleteCategory(deleteId);
      toast.success('Category deleted');
      setDeleteId(null);
      window.dispatchEvent(new Event('categories-changed'));
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete category');
    }
  };

  const totalTasks = categories.reduce((sum, c) => sum + (c.taskStats?.total || 0), 0);
  const catsWithTasks = categories.filter((c) => (c.taskStats?.total || 0) > 0).length;

  if (loading && categories.length === 0) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto space-y-5">
        <LoadingSkeleton type="stats" />
        <LoadingSkeleton type="cards" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
        <ErrorState message={error} onRetry={fetchCategories} />
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-7xl mx-auto space-y-5 w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-1 h-7 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-full" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Categories</h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 ml-3.5">Organize your tasks into structured categories.</p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs sm:text-sm font-bold hover:from-purple-700 hover:to-indigo-700 shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatsCard title="Total Categories" value={categories.length} icon={Layers} color="purple" />
        <StatsCard title="Active Categories" value={catsWithTasks} icon={FolderOpen} color="green" />
        <StatsCard title="Total Tasks" value={totalTasks} icon={CheckCircle2} color="blue" />
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No categories yet"
          description="Create categories to organize your tasks and reports."
          actionLabel="Add Category"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat, idx) => {
            const st = cat.taskStats || { total: 0, completed: 0, pending: 0, completionRate: 0 };
            const catColor = cat.color || PRESET_COLORS[idx % PRESET_COLORS.length];

            return (
              <motion.div
                key={cat._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)] overflow-hidden transition-all"
              >
                <div className="h-1.5 w-full" style={{ background: catColor }} />
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                        style={{ background: `${catColor}20`, border: `1px solid ${catColor}35` }}
                      >
                        {cat.icon || '📁'}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-gray-900 truncate text-sm sm:text-base">{cat.name}</h3>
                        {cat.description && (
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{cat.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(cat)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit category"
                        aria-label="Edit category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {!cat.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDeleteId(cat._id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete category"
                          aria-label="Delete category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                    <div className="bg-gray-50 rounded-xl py-2 border border-gray-100">
                      <p className="text-[10px] text-gray-400 font-semibold uppercase">Total</p>
                      <p className="text-base font-extrabold text-gray-900">{st.total}</p>
                    </div>
                    <div className="bg-emerald-50 rounded-xl py-2 border border-emerald-100">
                      <p className="text-[10px] text-emerald-600 font-semibold uppercase">Done</p>
                      <p className="text-base font-extrabold text-emerald-700">{st.completed}</p>
                    </div>
                    <div className="bg-amber-50 rounded-xl py-2 border border-amber-100">
                      <p className="text-[10px] text-amber-600 font-semibold uppercase">Left</p>
                      <p className="text-base font-extrabold text-amber-700">{st.pending}</p>
                    </div>
                  </div>

                  {st.total > 0 && (
                    <GoalProgressBar progress={st.completionRate} status={st.completionRate === 100 ? 'completed' : 'in_progress'} height="h-1.5" showLabel />
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
              onClick={() => setShowModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.98 }}
              className="relative w-full sm:max-w-lg bg-white sm:rounded-2xl rounded-t-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h2 className="text-base font-bold text-gray-900">{editId ? 'Edit Category' : 'Add Category'}</h2>
                <button type="button" onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto pb-safe">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Work, Health, Study..."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">Description</label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Optional description..."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wide">Icon</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {CATEGORY_ICONS.map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, icon }))}
                        className={`w-9 h-9 flex items-center justify-center text-lg rounded-xl border-2 transition-all ${
                          formData.icon === icon ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wide">Color</label>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, color }))}
                        className={`w-8 h-8 rounded-xl border-2 transition-all ${
                          formData.color === color ? 'scale-110 border-gray-800 shadow-sm' : 'border-transparent'
                        }`}
                        style={{ background: color }}
                        aria-label={`Select color ${color}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="hidden sm:flex flex-1 justify-center py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 sm:flex-[2] py-2.5 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editId ? 'Update Category' : 'Create Category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <DeleteModal
        isOpen={Boolean(deleteId)}
        title="Delete Category"
        message="Are you sure you want to delete this category? Tasks using it will remain intact."
        onConfirm={handleDelete}
        onClose={() => setDeleteId(null)}
      />
    </div>
  );
}
