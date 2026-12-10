import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Wallet, ArrowDownRight } from 'lucide-react';
import { SavingsLoanItem, Transaction, formatBDT } from '../data/familyData';

interface InstallmentModalProps {
  item: SavingsLoanItem;
  netBalance: number;
  onClose: () => void;
  onConfirm: (amount: number, deductFromMain: boolean, method: Transaction['method']) => void;
}

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];
const PAYMENT_METHODS: Transaction['method'][] = ['Bank', 'bKash', 'Nagad', 'Cash'];

export const InstallmentModal: React.FC<InstallmentModalProps> = ({
  item,
  netBalance,
  onClose,
  onConfirm,
}) => {
  const [amountInput, setAmountInput] = useState('500');
  const [deductFromMain, setDeductFromMain] = useState(true);
  const [method, setMethod] = useState<Transaction['method']>('Bank');

  const isSavings = item.kind === 'savings';
  const amount = Math.max(0, Number(amountInput) || 0);
  const remaining = Math.max(0, item.targetAmount - item.currentAmount);
  const insufficientBalance = deductFromMain && amount > netBalance;
  const isValid = amount > 0 && !insufficientBalance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onConfirm(amount, deductFromMain, method);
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
        className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                isSavings
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-400'
                  : 'bg-amber-50 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-400'
              }`}
            >
              {isSavings ? 'Savings Installment' : 'Loan Installment'}
            </span>
            <h3 className="font-display text-base font-bold mt-1">{item.title}</h3>
            <p className="text-xs text-slate-500">
              {isSavings ? 'Saved' : 'Paid'}: {formatBDT(item.currentAmount)} · Remaining: {formatBDT(remaining)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-500">Installment Amount (৳ BDT)</label>
          <input
            required
            type="number"
            min="1"
            step="any"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="e.g. 500 or 1000"
            className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-base font-bold outline-none focus:border-[#2ECC71]"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {QUICK_AMOUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmountInput(String(preset))}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                  Number(amountInput) === preset
                    ? 'bg-[#0F5132] dark:bg-emerald-500 text-white'
                    : 'bg-[#F6F8F7] dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                }`}
              >
                +৳{preset.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 p-3 space-y-2.5">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={deductFromMain}
              onChange={(e) => setDeductFromMain(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#0F5132] dark:accent-emerald-500 rounded cursor-pointer"
            />
            <div className="flex-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Wallet className="w-3.5 h-3.5 text-[#0F5132] dark:text-emerald-400" />
                Deduct from Main Balance
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                Current Main Balance: <span className="font-semibold text-slate-700 dark:text-slate-200">{formatBDT(netBalance)}</span>
                {deductFromMain && amount > 0 && !insufficientBalance && (
                  <> → <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatBDT(netBalance - amount)}</span></>
                )}
              </p>
            </div>
          </label>

          {deductFromMain && (
            <div className="pt-1 border-t border-slate-200/70 dark:border-white/10">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Payment Method
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      method === m
                        ? 'bg-[#0F5132] dark:bg-emerald-500 text-white'
                        : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {insufficientBalance && (
          <p className="text-xs font-medium text-rose-500">
            Installment exceeds your Main Balance ({formatBDT(netBalance)}). Lower the amount or uncheck "Deduct from Main Balance".
          </p>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid}
            className="flex-1 py-2.5 rounded-xl bg-[#0F5132] hover:bg-[#0B3D26] dark:bg-emerald-500 dark:hover:bg-emerald-600 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowDownRight className="w-4 h-4" />
            Add {amount > 0 ? formatBDT(amount) : 'Installment'}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
};
