import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Pencil, Trash2, Check } from 'lucide-react';
import { FinanceCategory } from '../data/familyData';

interface CategoryModalProps {
  categories: FinanceCategory[];
  onClose: () => void;
  onSaveCategories: (updated: FinanceCategory[]) => void;
}

const COLORS = ['#0F5132', '#2ECC71', '#F59E0B', '#EF4444', '#0EA5E9', '#8B5CF6', '#EC4899'];

export const CategoryModal: React.FC<CategoryModalProps> = ({ categories, onClose, onSaveCategories }) => {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(COLORS[0]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onSaveCategories([
      ...categories,
      { id: `cat_${Date.now()}`, name: newName.trim(), color: newColor },
    ]);
    setNewName('');
  };

  const startEdit = (cat: FinanceCategory) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditColor(cat.color);
  };

  const saveEdit = (id: string) => {
    if (!editName.trim()) return;
    onSaveCategories(
      categories.map((c) => (c.id === id ? { ...c, name: editName.trim(), color: editColor } : c))
    );
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    if (categories.length <= 1) return;
    onSaveCategories(categories.filter((c) => c.id !== id));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 12 }}
        className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold">Manage Finance Categories</h3>
          <button type="button" onClick={onClose} className="cursor-pointer p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Add New Category */}
        <form onSubmit={handleAdd} className="rounded-2xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 p-3 space-y-2.5">
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New category (e.g. Education, Rent)"
              className="flex-1 bg-white dark:bg-[#111827] px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs outline-none"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#2ECC71] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500">Color:</span>
            {COLORS.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setNewColor(col)}
                className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                  newColor === col ? 'scale-125 ring-2 ring-offset-1 ring-slate-400' : ''
                }`}
                style={{ backgroundColor: col }}
              />
            ))}
          </div>
        </form>

        {/* Existing Categories */}
        <div className="space-y-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200/80 dark:border-white/10 px-3 py-2.5 flex items-center gap-2.5"
            >
              {editingId === cat.id ? (
                <>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 bg-white dark:bg-[#111827] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs outline-none"
                  />
                  <div className="flex gap-1">
                    {COLORS.slice(0, 5).map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setEditColor(col)}
                        className={`w-4 h-4 rounded-full cursor-pointer ${
                          editColor === col ? 'ring-2 ring-slate-500' : ''
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => saveEdit(cat.id)}
                    className="p-1.5 rounded-lg bg-[#2ECC71] text-white cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                  <span className="flex-1 text-xs font-semibold">{cat.name}</span>
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {categories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDelete(cat.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};
