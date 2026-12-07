import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Trash2 } from 'lucide-react';
import { SavingsLoanItem } from '../data/familyData';

interface SavingsLoanModalProps {
  item: SavingsLoanItem | null;
  onClose: () => void;
  onSave: (item: SavingsLoanItem) => void;
  onDelete?: (id: string) => void;
}

export const SavingsLoanModal: React.FC<SavingsLoanModalProps> = ({ item, onClose, onSave, onDelete }) => {
  const [kind, setKind] = useState<'savings' | 'loan'>(item?.kind || 'savings');
  const [title, setTitle] = useState(item?.title || '');
  const [institution, setInstitution] = useState(item?.institution || '');
  const [targetAmount, setTargetAmount] = useState(item ? String(item.targetAmount) : '');
  const [currentAmount, setCurrentAmount] = useState(item ? String(item.currentAmount) : '0');
  const [dueDate, setDueDate] = useState(item?.dueDate || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: item?.id || `sl_${Date.now()}`,
      kind,
      title: title.trim(),
      institution: institution.trim() || 'Bank',
      targetAmount: Math.max(0, Number(targetAmount) || 0),
      currentAmount: Math.max(0, Number(currentAmount) || 0),
      dueDate: dueDate.trim() || 'Ongoing',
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
        className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold">
            {item ? `Edit ${kind === 'savings' ? 'Savings' : 'Loan'}` : 'Add Savings / Loan'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['savings', 'loan'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`py-2 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
                kind === k
                  ? k === 'savings'
                    ? 'bg-[#2ECC71] text-white'
                    : 'bg-[#F59E0B] text-white'
                  : 'bg-[#F6F8F7] dark:bg-[#0F1629] text-slate-600 dark:text-slate-300'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={kind === 'savings' ? 'Savings Goal (e.g. Emergency DPS)' : 'Loan Title (e.g. Home Loan / EMI)'}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <input
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            placeholder="Bank / Person"
            className="px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
          />
          <input
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            placeholder="Target Date (Dec 2027)"
            className="px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-500">
              {kind === 'savings' ? 'Saved So Far (৳)' : 'Paid So Far (৳)'}
            </label>
            <input
              type="number"
              min="0"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">
              {kind === 'savings' ? 'Goal Amount (৳)' : 'Total Loan (৳)'}
            </label>
            <input
              required
              type="number"
              min="1"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
            />
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          {item && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-xl bg-[#0F5132] dark:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            Save
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
};
