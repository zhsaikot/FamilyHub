import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';
import { FamilyMember, Transaction, formatBDT, getMemberFinanceStats } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';

interface BalanceCardSliderProps {
  lang: 'en' | 'bn';
  members: FamilyMember[];
  transactions: Transaction[];
  netBalance: number;
  totalIncome: number;
  totalExpense: number;
  currentMonthKey: string;
  currentMonthLabel: string;
  getTxMonthKey: (dateStr: string) => string;
  onEditMainBalance: () => void;
}

interface SlideData {
  id: string;
  isAll: boolean;
  label: string;
  member?: FamilyMember;
  balance: number;
  income: number;
  expense: number;
  monthNet: number;
  gradientClass: string;
}

const SLIDE_GRADIENTS = [
  'from-[#0B3D26] via-[#0F5132] to-[#082E1D] dark:from-[#111827] dark:via-[#0D211B] dark:to-[#0B1324]',
  'from-[#0E4438] via-[#0F5132] to-[#0A2F2A] dark:from-[#0E1E2B] dark:via-[#0D2520] dark:to-[#0B1324]',
  'from-[#1E3A2F] via-[#0F4C3A] to-[#122620] dark:from-[#1A162B] dark:via-[#111F28] dark:to-[#0B1324]',
];

export const BalanceCardSlider: React.FC<BalanceCardSliderProps> = ({
  lang,
  members,
  transactions,
  netBalance,
  totalIncome,
  totalExpense,
  currentMonthKey,
  currentMonthLabel,
  getTxMonthKey,
  onEditMainBalance,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const slides: SlideData[] = useMemo(() => {
    const cmAllTx = transactions.filter((t) => getTxMonthKey(t.date) === currentMonthKey);
    const allMonthNet =
      cmAllTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0) -
      cmAllTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    const list: SlideData[] = [
      {
        id: 'all',
        isAll: true,
        label: lang === 'en' ? 'Net Family Balance' : 'পরিবারের মোট ব্যালেন্স',
        balance: netBalance,
        income: totalIncome,
        expense: totalExpense,
        monthNet: allMonthNet,
        gradientClass: SLIDE_GRADIENTS[0],
      },
    ];

    let idx = 1;
    for (const member of members) {
      const stats = getMemberFinanceStats(member.id, transactions);
      // Skip members with zero activity/balance
      if (stats.income === 0 && stats.expense === 0) continue;

      const memberMonthStats = getMemberFinanceStats(member.id, cmAllTx);
      const memberNet = stats.income - stats.expense;
      const memberMonthNet = memberMonthStats.income - memberMonthStats.expense;

      list.push({
        id: member.id,
        isAll: false,
        label: `${member.name.split(' ')[0]}'s Balance`,
        member,
        balance: memberNet,
        income: stats.income,
        expense: stats.expense,
        monthNet: memberMonthNet,
        gradientClass: SLIDE_GRADIENTS[idx % SLIDE_GRADIENTS.length],
      });
      idx += 1;
    }

    return list;
  }, [lang, members, transactions, netBalance, totalIncome, totalExpense, currentMonthKey, getTxMonthKey]);

  const safeIndex = activeIndex >= slides.length ? 0 : activeIndex;
  const current = slides[safeIndex];
  const canSlide = slides.length > 1;

  const goTo = (nextIdx: number) => {
    const wrapped = (nextIdx + slides.length) % slides.length;
    setDirection(nextIdx >= safeIndex ? 1 : -1);
    setActiveIndex(wrapped);
  };

  return (
    <div className="lg:col-span-7 relative pt-2.5 select-none">
      <div className="mx-4 h-6 rounded-t-[18px] bg-[#F59E0B]" />
      <div
        className={`-mt-3 rounded-[24px] bg-gradient-to-br ${current.gradientClass} border border-emerald-900/30 dark:border-emerald-500/35 p-5 text-white emerald-card-shadow overflow-hidden transition-colors duration-300`}
      >
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            initial={{ opacity: 0, x: direction > 0 ? 32 : -32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -32 : 32 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            drag={canSlide ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={(_e, info) => {
              if (!canSlide) return;
              if (info.offset.x < -50) goTo(safeIndex + 1);
              else if (info.offset.x > 50) goTo(safeIndex - 1);
            }}
            className={canSlide ? 'cursor-grab active:cursor-grabbing' : ''}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {current.member && (
                  <PortraitAvatar
                    memberKey={current.member.key}
                    photoUrl={current.member.photoUrl}
                    size={24}
                    ringColor="#2ECC71"
                  />
                )}
                <span className="text-xs font-semibold text-emerald-50 truncate">
                  {current.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold tabular-nums">
                  {currentMonthLabel}: {current.monthNet >= 0 ? '+' : '-'}
                  {formatBDT(Math.abs(current.monthNet))}
                </span>
                {current.isAll && (
                  <button
                    type="button"
                    onClick={onEditMainBalance}
                    className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer"
                    title="Edit Main Balance"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="font-display tabular-nums text-3xl lg:text-4xl font-extrabold mt-1.5 mb-4">
              {current.balance < 0 ? '- ' : ''}
              {formatBDT(Math.abs(current.balance))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white dark:bg-emerald-500/10 p-3 flex items-center gap-2.5 text-slate-900 dark:text-white">
                <div className="w-8 h-8 rounded-full bg-[#2ECC71] text-white flex items-center justify-center shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-display tabular-nums text-sm font-bold truncate">
                    {formatBDT(current.income)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-300 truncate">
                    {current.isAll ? 'All-Time Income' : 'Personal Income'}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-white dark:bg-amber-500/10 p-3 flex items-center gap-2.5 text-slate-900 dark:text-white">
                <div className="w-8 h-8 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                  <ArrowDownRight className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-display tabular-nums text-sm font-bold truncate">
                    {formatBDT(current.expense)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-300 truncate">
                    {current.isAll ? 'All-Time Expense' : 'Personal Expense'}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Slider Controls: Arrows + Dots */}
        {canSlide && (
          <div className="flex items-center justify-between mt-3.5 pt-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1)}
              className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Previous balance card"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goTo(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === safeIndex ? 'w-5 bg-[#2ECC71]' : 'w-1.5 bg-white/35 hover:bg-white/60'
                  }`}
                  title={s.label}
                  aria-label={`Show ${s.label}`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Next balance card"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
