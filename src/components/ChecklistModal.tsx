import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Trash2, Home } from 'lucide-react';
import { ChecklistItem, FamilyMember } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';

interface ChecklistModalProps {
  item: ChecklistItem;
  members: FamilyMember[];
  onClose: () => void;
  onSave: (updated: ChecklistItem) => void;
  onDelete: (id: number) => void;
}

export const ChecklistModal: React.FC<ChecklistModalProps> = ({ item, members, onClose, onSave, onDelete }) => {
  const [title, setTitle] = useState(item.title);
  const [category, setCategory] = useState<string>(item.category);
  const [price, setPrice] = useState(String(item.price));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      ...item,
      title: title.trim(),
      category,
      price: Math.max(0, Number(price) || 0),
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.form
        initial={{ scale: 0.95, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 12 }}
        onSubmit={handleSubmit}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold">Edit Checklist Item</h3>
          <button type="button" onClick={onClose} className="cursor-pointer p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label className="text-[11px] font-semibold text-slate-500">Item Name</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Est. Price (৳)</label>
            <input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-500 block mb-2">
            For Whom? (Select Family Member or Household)
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('Household')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-all ${
                category === 'Household'
                  ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                  : 'bg-[#F6F8F7] dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
              }`}
            >
              <Home className="w-3.5 h-3.5" /> Household
            </button>
            {members.map((m) => {
              const active = category === m.name;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCategory(m.name)}
                  className={`pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-all ${
                    active
                      ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                      : 'bg-[#F6F8F7] dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                  }`}
                >
                  <PortraitAvatar memberKey={m.key} photoUrl={m.photoUrl} size={20} ringColor="#2ECC71" />
                  <span>{m.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-xl bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold cursor-pointer"
          >
            Save Item
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
};
