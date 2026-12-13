import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Settings2, Check, Trash2 } from 'lucide-react';
import { FamilyMember, FinanceCategory, Transaction } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';

interface TransactionModalProps {
  members: FamilyMember[];
  categories: FinanceCategory[];
  defaultMemberId?: string;
  initialTx?: Transaction | null;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
  onDelete?: (id: string) => void;
  onOpenCategories: () => void;
}

const METHODS: Transaction['method'][] = ['bKash', 'Bank', 'Cash', 'Nagad'];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  members,
  categories,
  defaultMemberId,
  initialTx,
  onClose,
  onSave,
  onDelete,
  onOpenCategories,
}) => {
  const [type, setType] = useState<'expense' | 'income'>(initialTx?.type || 'expense');
  const [title, setTitle] = useState(initialTx?.title || '');
  const [amount, setAmount] = useState(initialTx ? String(initialTx.amount) : '');
  const [category, setCategory] = useState(initialTx?.category || categories[0]?.name || 'Household');
  const [method, setMethod] = useState<Transaction['method']>(
    initialTx?.method === ('City Bank' as Transaction['method']) ? 'Bank' : initialTx?.method || 'bKash'
  );
  const fallbackMemberId = defaultMemberId || members[0]?.id;
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(
    initialTx?.memberIds?.length ? initialTx.memberIds : fallbackMemberId ? [fallbackMemberId] : []
  );

  const toggleMember = (id: string) => {
    setSelectedMemberIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((m) => m !== id) : prev; // keep at least 1 member tagged
      }
      return [...prev, id];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !num) return;
    onSave({
      id: initialTx?.id || `tx_${Date.now()}`,
      title: title.trim(),
      amount: num,
      type,
      category,
      method,
      date: initialTx?.date || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      memberIds: selectedMemberIds.length ? selectedMemberIds : fallbackMemberId ? [fallbackMemberId] : [],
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
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold">
            {initialTx ? 'Edit BDT Transaction' : 'Add BDT Transaction'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Type Switch */}
        <div className="grid grid-cols-2 gap-2">
          {(['expense', 'income'] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setType(tp)}
              className={`py-2 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
                type === tp
                  ? tp === 'income'
                    ? 'bg-[#2ECC71] text-white'
                    : 'bg-[#0F5132] text-white'
                  : 'bg-[#F6F8F7] dark:bg-[#0F1629] text-slate-600 dark:text-slate-300'
              }`}
            >
              {tp}
            </button>
          ))}
        </div>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (e.g. Shwapno Groceries, Salary)"
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <input
            required
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (৳ BDT)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
          />
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as Transaction['method'])}
            className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs font-semibold outline-none"
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {/* Category Picker + Manage button */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-semibold text-slate-500">Category</label>
            <button
              type="button"
              onClick={onOpenCategories}
              className="text-[11px] font-semibold text-[#0F5132] dark:text-emerald-400 flex items-center gap-1 cursor-pointer"
            >
              <Settings2 className="w-3 h-3" /> Add / Edit Categories
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = category === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-all ${
                    active
                      ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                      : 'bg-[#F6F8F7] dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: active ? '#FFFFFF' : cat.color }} />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-select Family Member Tags */}
        <div>
          <label className="text-[11px] font-semibold text-slate-500 block mb-1.5">
            Tag Family Members (1 or more)
          </label>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => {
              const selected = selectedMemberIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMember(m.id)}
                  className={`pl-1.5 pr-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-all ${
                    selected
                      ? 'bg-emerald-50 dark:bg-emerald-500/20 border-[#2ECC71] text-[#0F5132] dark:text-emerald-300'
                      : 'bg-[#F6F8F7] dark:bg-[#0F1629] border-slate-200 dark:border-white/10 text-slate-500'
                  }`}
                >
                  <PortraitAvatar memberKey={m.key} photoUrl={m.photoUrl} size={22} ringColor={selected ? '#2ECC71' : '#CBD5E1'} />
                  <span>{m.name.split(' ')[0]}</span>
                  {selected && <Check className="w-3 h-3 text-[#2ECC71]" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          {initialTx && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(initialTx.id)}
              className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-xl bg-[#2ECC71] text-white text-sm font-bold cursor-pointer shadow-sm"
          >
            {initialTx ? 'Update Transaction' : 'Save Transaction'}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
};
